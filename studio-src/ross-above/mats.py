"""Procedural materials. X wraps a node socket so that shader maths reads like Python.
World position is in metres, so every pattern below is at true size."""
import bpy,math
TH=math.radians(1.05)
class X:
    nt=None
    def __init__(s,o):s.o=o
    def __add__(a,b):return op('ADD',a,b)
    __radd__=__add__
    def __sub__(a,b):return op('SUBTRACT',a,b)
    def __rsub__(a,b):return op('SUBTRACT',b,a)
    def __mul__(a,b):return op('MULTIPLY',a,b)
    __rmul__=__mul__
    def __truediv__(a,b):return op('DIVIDE',a,b)
def nd(t,**k):
    n=X.nt.nodes.new('ShaderNode'+t)
    for a,b in k.items():setattr(n,a,b)
    return n
def put(s,v):
    if isinstance(v,X):X.nt.links.new(v.o,s)
    elif isinstance(v,(tuple,list)):s.default_value=(*v,1) if len(v)==3 and len(s.default_value)==4 else v
    else:s.default_value=v
def op(k,*a):
    n=nd('Math',operation=k)
    for i,v in enumerate(a):put(n.inputs[i],v)
    return X(n.outputs[0])
frac=lambda a:op('FRACT',a);floor=lambda a:op('FLOOR',a);absx=lambda a:op('ABSOLUTE',a);mn=lambda a,b:op('MINIMUM',a,b);mx=lambda a,b:op('MAXIMUM',a,b)
lt=lambda a,b:op('LESS_THAN',a,b);gt=lambda a,b:op('GREATER_THAN',a,b);sin=lambda a:op('SINE',a);pw=lambda a,b:op('POWER',a,b)
def vec(a,b,c=0):
    n=nd('CombineXYZ')
    for i,v in enumerate((a,b,c)):put(n.inputs[i],v)
    return X(n.outputs[0])
def xyz(v):
    n=nd('SeparateXYZ');put(n.inputs[0],v);return[X(o) for o in n.outputs]
def step(a,lo,hi):
    n=nd('MapRange',interpolation_type='SMOOTHSTEP');put(n.inputs[0],a);put(n.inputs[1],lo);put(n.inputs[2],hi);return X(n.outputs[0])
def noise(v,s,d=3,r=.55,dist=0):
    n=nd('TexNoise');put(n.inputs['Vector'],v);put(n.inputs['Scale'],s);put(n.inputs['Detail'],d);put(n.inputs['Roughness'],r);put(n.inputs['Distortion'],dist);return X(n.outputs[0])
def cells(v,s,feature='F1',out='Distance',rnd=1.):
    n=nd('TexVoronoi',feature=feature);put(n.inputs['Vector'],v);put(n.inputs['Scale'],s);put(n.inputs['Randomness'],rnd);return X(n.outputs[out])
def rand(a,b,c=0):
    n=nd('TexWhiteNoise',noise_dimensions='3D');put(n.inputs[0],vec(a,b,c));return X(n.outputs[0])
def mix(a,b,f):
    n=nd('Mix',data_type='RGBA');put(n.inputs[0],f);put(n.inputs[6],a);put(n.inputs[7],b);return X(n.outputs[2])
def mul(c,f):
    n=nd('Mix',data_type='RGBA',blend_type='MULTIPLY');put(n.inputs[0],1.);put(n.inputs[6],c);put(n.inputs[7],vec(f,f,f) if isinstance(f,X) else (f,f,f));return X(n.outputs[2])
def line(a,p,w):"1 on a joint w wide every p metres";return lt(frac(a/p),w/p)
def pos():return X(nd('NewGeometry').outputs['Position'])
def uv():
    v=xyz(X(nd('UVMap').outputs[0]));return v[0],v[1]
def bframe(p):
    x,y,z=xyz(p);c,s=math.cos(TH),math.sin(TH);return x*c+y*s,y*c-x*s,z
def attr(n,k='OBJECT_INFO'):return X(nd('ObjectInfo').outputs['Random'])
def mat(name,f):
    m=bpy.data.materials.new(name);m.use_nodes=True;X.nt=m.node_tree;X.nt.nodes.clear()
    d=f();out=nd('OutputMaterial')
    if 'shader' in d:X.nt.links.new(d['shader'],out.inputs[0]);return m
    b=principled(d)
    if 'clear' in d:
        t=nd('BsdfTransparent');put(t.inputs[0],d.get('tint',(1,1,1)));s=nd('MixShader');put(s.inputs[0],d['clear']);X.nt.links.new(b,s.inputs[1]);X.nt.links.new(t.outputs[0],s.inputs[2]);b=s.outputs[0]
    X.nt.links.new(b,out.inputs[0]);return m
def principled(d):
    b=nd('BsdfPrincipled');put(b.inputs['Base Color'],d['c']);put(b.inputs['Roughness'],d.get('r',.7));put(b.inputs['Metallic'],d.get('metal',0.));put(b.inputs['IOR'],d.get('ior',1.45))
    if 'coat' in d:put(b.inputs['Coat Weight'],d['coat']);put(b.inputs['Coat Roughness'],.04)
    if 'h' in d:
        n=nd('Bump');put(n.inputs['Height'],d['h']);put(n.inputs['Distance'],d.get('hd',.05));put(n.inputs['Strength'],d.get('hs',1.));X.nt.links.new(n.outputs[0],b.inputs['Normal'])
    return b.outputs[0]
MATS={}
def reg(f):MATS[f.__name__.strip('_')]=f;return f
grime=lambda p,a=.82,b=1.12:step(noise(p,.11,5,.62),.25,.75)*(b-a)+a

@reg
def sedum():
    p=pos();n1=noise(p,.16,4,.6);n2=noise(p,.9,4,.65);n3=noise(p,5,3,.7);v=cells(p,2.6)
    c=mix((.125,.15,.028),(.275,.245,.055),step(n1*.45+n2*.55,.38,.62));c=mix(c,(.27,.125,.055),step(noise(p,.55,5,.75)*.6+n3*.4,.50,.63)*.75);c=mix(c,(.07,.105,.022),step(v,.36,.05)*.6);c=mix(c,(.36,.33,.12),step(noise(p,2.2,4,.8),.60,.72)*.5)
    return dict(c=mul(c,n3*1.1+.45),r=.95,h=n3*.6+n2*.6,hd=.22)
@reg
def lawn():
    p=pos();n1=noise(p,.07,4,.6);n2=noise(p,.8,4,.6);n3=noise(p,7,3,.75);x,y,z=xyz(p)
    c=mix((.052,.105,.016),(.115,.17,.034),step(n1*.55+n2*.45,.36,.64));c=mix(c,(.19,.18,.07),step(n2,.62,.8)*.35);c=mul(c,sin(x*2.6)*.035+1)
    return dict(c=mul(c,n3*1.3+.35),r=.95,h=n3,hd=.12)
@reg
def yard():
    p=pos();n1=noise(p,.09,5,.6);n2=noise(p,.7,4,.6);n3=noise(p,6,3,.75)
    c=mix((.042,.082,.014),(.105,.145,.034),step(n1*.5+n2*.5,.36,.64));c=mix(c,(.115,.085,.052),step(n1*.35+n2*.65,.54,.68)*.75)
    return dict(c=mul(c,n3*1.3+.35),r=.97,h=n3,hd=.14)
@reg
def soil():
    p=pos();n2=noise(p,.7,4,.6);n3=noise(p,6,4,.75);c=mix((.055,.040,.026),(.10,.085,.05),n2);c=mix(c,(.05,.085,.02),step(noise(p,.45,4,.7),.45,.6)*.7);return dict(c=mul(c,n3*1.2+.4),r=.97,h=n3,hd=.1)
@reg
def asphalt():
    p=pos();n1=noise(p,.06,5,.6);n2=noise(p,.5,4,.6);n3=noise(p,14,2,.7);w=p
    e=cells(vec(xyz(p)[0]+n2*2.4,xyz(p)[1]+noise(p,.37,3)*2.6),.085,'DISTANCE_TO_EDGE');cr=step(e,.0035,.0012)*step(n1,.42,.55)
    pt=cells(p,.045,'F1','Color');pr=xyz(pt)[0]
    c=mix((.067,.069,.074),(.128,.128,.130),step(n1*.6+n2*.4,.34,.66));c=mix(c,(.05,.051,.055),gt(pr,.86)*.55);c=mix(c,(.024,.024,.026),cr*.8)
    return dict(c=mul(c,n3*.55+.74),r=.86,h=n3,hd=.012)
@reg
def oldasphalt():
    p=pos();n1=noise(p,.09,5,.6);n3=noise(p,11,3,.7);c=mix((.115,.114,.115),(.20,.196,.19),step(n1,.34,.66));return dict(c=mul(c,n3*.6+.7),r=.9,h=n3,hd=.012)
def slabs(base,a,bs,w,rot=True,var=.16,dirt=1.):
    p=pos();u,v,z=bframe(p) if rot else xyz(p);j=mx(line(u,a,w),line(v,bs,w));r=rand(floor(u/a),floor(v/bs));n=noise(p,.35,5,.62);f=noise(p,9,3,.7)
    c=mul(base,(r*var+1-var/2)*(step(n,.25,.75)*.26*dirt+.87)*(f*.22+.89));return mix(c,(.09,.085,.08),j*.62),j,f
@reg
def concrete():
    c,j,f=slabs((.44,.42,.385),1.55,1.55,.05);return dict(c=c,r=.88,h=f*.3-j,hd=.02)
@reg
def kerb():
    p=pos();return dict(c=mul((.42,.405,.375),grime(p)*(noise(p,6,3)*.4+.8)),r=.9)
@reg
def plaza():
    c,j,f=slabs((.155,.170,.185),.9,.45,.022,var=.34);return dict(c=c,r=.62,h=f*.3-j,hd=.01)
@reg
def north():
    c,j,f=slabs((.235,.24,.245),1.2,.6,.022,var=.26);return dict(c=c,r=.66,h=f*.3-j,hd=.01)
@reg
def gravel():
    p=pos();n=noise(p,.5,4);f=noise(p,9,3,.75);c=mix((.20,.20,.22),(.31,.30,.30),n);return dict(c=mul(c,f*1.1+.45),r=.95,h=f,hd=.06)
@reg
def deck():
    p=pos();u,v,z=bframe(p);n=noise(p,.10,6,.62);f=noise(p,5,4,.7);sv=noise(vec(u*.12,v*1.1,0),.9,4,.6);j=mx(line(u-52,9.1,.09),line(v+80,18.2,.09))
    c=mul((.30,.315,.34),(step(n,.26,.74)*.30+.84)*(f*.24+.88)*(sv*.24+.88));c=mix(c,(.10,.10,.11),step(noise(p,.6,5,.7),.63,.74)*.4);return dict(c=mix(c,(.07,.075,.09),j*.75),r=.85,h=f*.3-j,hd=.015)
@reg
def membrane():
    p=pos();u,v,z=bframe(p);n=noise(p,.16,6,.62);f=noise(p,3.2,4,.65);r=rand(floor(u/1.9),1);j=line(u,1.9,.05);pd=step(noise(p,.33,5,.7,1.2),.57,.72)
    b=mx(line(v+rand(floor(u/1.9),4)*9,12.2,.05),0.);st=step(noise(vec(u*.9,v*.13,0),.8,5,.7),.52,.74);ed=noise(p,.045,3,.5)
    c=mul((.475,.48,.48),(step(n,.25,.75)*.22+.85)*(f*.16+.92)*(r*.075+.96)*(ed*.24+.88));c=mix(c,(.30,.285,.255),pd*.40);c=mix(c,(.36,.35,.325),st*.26);return dict(c=mix(c,(.33,.335,.345),mx(j,b)*.62),r=.55)
@reg
def roofpad():
    c,j,f=slabs((.36,.37,.375),.75,.75,.04,var=.14);return dict(c=c,r=.8)
@reg
def drain():
    p=pos();return dict(c=mul((.24,.225,.20),noise(p,3,3)*.8+.6),r=.8)
@reg
def whitecap():
    p=pos();return dict(c=mul((.50,.505,.50),grime(p,.82,1.08)),r=.5)
@reg
def darkroof():
    p=pos();n=noise(p,.13,6,.62);f=noise(p,4,4,.7);u,v,z=bframe(p);j=line(v,1.0,.05);c=mix((.075,.078,.085),(.165,.163,.165),step(n,.3,.7));pd=step(noise(p,.4,5,.7,1.),.56,.7)
    c=mix(c,(.25,.24,.225),pd*.35);return dict(c=mul(c,(f*.5+.75)*(1-j*.22)),r=.85,h=f,hd=.02)
@reg
def gravelroof():
    p=pos();n=noise(p,.13,6,.62);f=noise(p,8,3,.8);c=mix((.24,.225,.205),(.37,.35,.32),step(n,.3,.7));c=mix(c,(.12,.115,.11),step(noise(p,.5,5,.7),.58,.7)*.4);return dict(c=mul(c,f*.9+.55),r=.93,h=f,hd=.05)
RED=(.50,.105,.058)
def along():
    p=pos();x,y,z=bframe(p);nn=nd('NewGeometry');gx,gy,gz=xyz(X(nn.outputs['Normal']));return p,mix2(y,x,gt(absx(gx),.7)),z
def mix2(a,b,f):"f=0 gives b-axis walls (normal along v) their u coordinate";return b*(1-f)+a*f
@reg
def red():
    p,s,z=along();r=rand(floor(s/.62),3);j=line(s,.62,.075);n=noise(p,.5,4)
    return dict(c=mul(RED,(r*.26+.87)*(n*.24+.88)*(1-j*.45)),r=.62,h=0-j,hd=.08)
@reg
def redcap():
    p=pos();n=noise(p,.7,4);u,v,z=bframe(p);j=mx(line(u,2.4,.03),line(v,2.4,.03));return dict(c=mul((.50,.115,.07),(n*.3+.85)*(1-j*.4)),r=.6)
@reg
def redwin():
    p,s,z=along();a=frac(s/1.18);fin=lt(a,.42);sp=gt(frac(z/4.4),.83);r=rand(floor(s/1.18),floor(z/4.4));lit=gt(r,.8)
    g=mix((.028,.033,.038),(.11,.105,.09),r*.6);c=mix(g,mul(RED,.92),mx(fin,sp*.75));return dict(c=c,r=mx(fin,sp)*.5+.12,ior=1.6,h=fin,hd=.22)
@reg
def stone():
    p,s,z=along();row=floor(z/.61);q=s+rand(row,5)*1.2;r=rand(floor(q/1.22),row);j=mx(line(q,1.22,.022),line(z,.61,.022));n=noise(p,1.2,5)
    c=mix((.56,.385,.29),(.66,.50,.40),r);return dict(c=mul(c,(n*.3+.85)*(1-j*.35)),r=.85)
@reg
def stonecap():
    p=pos();n=noise(p,1.,5);u,v,z=bframe(p);j=mx(line(u,1.22,.025),line(v,1.22,.025));return dict(c=mul((.60,.455,.365),(n*.34+.82)*(1-j*.4)),r=.85)
@reg
def glasswall():
    p,s,z=along();r=rand(floor(s/1.42),floor(z/1.1));j=mx(line(s,1.42,.06),line(z,1.1,.045));sl=gt(frac(z/4.4),.88)
    c=mix((.29,.40,.415),(.40,.50,.51),r);c=mix(c,(.22,.30,.32),sl*.45);return dict(c=mix(c,(.50,.56,.57),j*.6),r=.12,ior=1.75)
def glazing(a,b,base,hi,struct,sp,w=.05,**k):
    p=pos();u,v,z=bframe(p);cu,cv=floor(u/a),floor(v/b);r=rand(cu,cv);r2=rand(cu,cv,7);j=mx(line(u,a,w),line(v,b,w));n=noise(p,.13,5,.6);st=noise(p,2.5,4,.65)
    s=mx(step(absx(frac(u/sp)-.5),.035,.02),step(absx(frac(v/sp)-.5),.035,.02))
    c=mix(base,hi,r*.55+n*.5-.05);c=mix(c,struct,s*.40);c=mul(c,(st*.20+.90));c=mix(c,(.115,.145,.155),j*.62)
    return dict(c=c,r=.13+r2*.05,ior=1.7,h=u*(r-.5)*.012+v*(r2-.5)*.012,hd=1.,**k)
@reg
def wglass():return glazing(1.5,.95,(.175,.25,.28),(.27,.35,.375),(.11,.155,.17),6.)
@reg
def cglass():
    d=glazing(1.55,1.55,(.27,.385,.395),(.40,.52,.525),(.3,.4,.41),200.,.055);p=pos();u,v,z=bframe(p);d['clear']=.30;d['tint']=(.72,.86,.86);return d
@reg
def boxglass():return glazing(1.42,40.,(.175,.24,.27),(.235,.305,.335),(.2,.26,.29),200.,.09)
@reg
def bandglass():return glazing(40.,1.42,(.22,.33,.34),(.32,.44,.44),(.2,.26,.29),200.,.07)
@reg
def linkglass():return glazing(1.35,3.,(.17,.25,.275),(.26,.345,.36),(.1,.14,.16),200.,.06)
@reg
def pyrglass():return dict(c=(.29,.37,.42),r=.1,ior=1.8)
@reg
def darkglass():
    p,s,z=along();r=rand(floor(s/1.4),floor(z/2));return dict(c=mix((.02,.027,.033),(.07,.085,.09),r),r=.07,ior=1.65)
@reg
def bluedeep():return dict(c=(.035,.065,.105),r=.12,ior=1.7)
@reg
def metal():
    p=pos();return dict(c=mul((.46,.475,.485),grime(p,.8,1.1)),r=.42,metal=.45)
@reg
def darkmetal():return dict(c=(.045,.048,.052),r=.5,metal=.3)
@reg
def louvre():
    p=pos();u,v,z=bframe(p);return dict(c=mix((.05,.05,.052),(.20,.195,.19),step(absx(frac(v/.32)-.5),.12,.3)),r=.6,metal=.3)
@reg
def yellowpipe():return dict(c=(.56,.36,.10),r=.5)
@reg
def darkpaver():
    c,j,f=slabs((.115,.135,.15),.75,.75,.02,var=.3);return dict(c=c,r=.7)
@reg
def palepaver():
    c,j,f=slabs((.36,.36,.35),.6,.6,.02,var=.2);return dict(c=c,r=.8)
@reg
def wood():
    p=pos();return dict(c=mul((.22,.14,.085),noise(p,3,3)*.6+.7),r=.75)
def shingles(a,b,rowh=.145,tab=.33):
    def f():
        s,t=uv();p=pos();o=attr('');row=floor(t/rowh);r=rand(floor((s+rand(row,2)*tab)/tab),row);n=noise(p,.33,5,.6);k=frac(t/rowh)
        c=mix(a,b,r*.5+n*.6-.05);return dict(c=mul(c,(step(k,0.,.28)*.26+.74)*(noise(p,7,3)*.3+.85)),r=.92,h=k*.6+r*.2,hd=.03)
    return f
for n,a,b in[('sh_brown',(.085,.058,.043),(.17,.118,.086)),('sh_char',(.042,.044,.05),(.10,.10,.108)),('sh_grey',(.12,.12,.122),(.225,.22,.215)),('sh_red',(.12,.052,.038),(.215,.10,.072)),('sh_green',(.055,.072,.062),(.11,.135,.115)),('sh_tan',(.16,.125,.09),(.27,.215,.16))]:MATS[n]=shingles(a,b)
@reg
def slate():
    s,t=uv();p=pos();rh=.30;row=floor(t/rh);q=s+rand(row,2)*.4;r=rand(floor(q/.36),row);r2=rand(floor(q/.36),row,9);n=noise(p,.3,5,.6);k=frac(t/rh);j=line(q,.36,.03)
    c=mix((.15,.15,.16),(.265,.24,.22),step(r,.35,.8));c=mix(c,(.30,.165,.125),gt(r2,.88)*.6);c=mix(c,(.085,.085,.10),gt(.16,r2)*.7)
    return dict(c=mul(c,(step(k,0.,.2)*.3+.70)*(n*.5+.75)*(1-j*.3)),r=.7,h=k+r*.4,hd=.04)
@reg
def greyslate():
    s,t=uv();p=pos();rh=.28;row=floor(t/rh);q=s+rand(row,2)*.4;r=rand(floor(q/.34),row);n=noise(p,.3,5,.6);k=frac(t/rh);c=mix((.075,.08,.095),(.18,.18,.19),r*.8+n*.2);c=mix(c,(.17,.13,.12),gt(rand(floor(q/.34),row,4),.86)*.7);return dict(c=mul(c,(step(k,0.,.2)*.3+.7)*(n*.5+.75)),r=.62,h=k+r*.4,hd=.04)
def facade(wall,ww=1.1,pw_=2.6,fh=3.2,lo=.32,hi=.78,frame=(.55,.53,.49)):
    def f():
        s,t=uv();p=pos();a=frac(s/pw_);b=frac(t/fh);w=ww/pw_/2;x=absx(a-.5);win=lt(x,w)*gt(b,lo)*lt(b,hi);fr=lt(x,w+.035)*gt(b,lo-.03)*lt(b,hi+.03);r=rand(floor(s/pw_),floor(t/fh));n=noise(p,.9,4)
        c=mul(wall,n*.36+.82);c=mix(c,frame,fr*.9);return dict(c=mix(c,mix((.02,.025,.03),(.09,.09,.085),r),win),r=win*-.7+.85)
    return f
MATS['w_brick']=facade((.27,.115,.075));MATS['w_pink']=facade((.50,.33,.25),1.3,2.9,4.2,.25,.76,(.6,.5,.42));MATS['w_exec']=facade((.215,.10,.070),2.44,2.5,2.62,.42,.74,(.17,.08,.06));MATS['w_lorch']=facade((.55,.37,.275),1.3,2.7,4.2,.25,.78,(.62,.52,.42));MATS['w_lime']=facade((.40,.36,.30),1.2,2.6,4.,.25,.8,(.55,.51,.44))
for n,c in dict(w_white=(.66,.65,.62),w_cream=(.55,.49,.36),w_blue=(.22,.29,.36),w_green=(.05,.17,.13),w_tan=(.40,.32,.23),w_red=(.32,.12,.075),w_grey=(.33,.34,.34)).items():MATS[n]=facade(c,.95,2.7,2.9,.3,.8,(.72,.71,.68))
@reg
def fence():
    p=pos();return dict(c=mul((.30,.235,.165),noise(p,2,4)*.7+.6),r=.85)
@reg
def trim():
    p=pos();return dict(c=mul((.62,.61,.58),grime(p)),r=.6)
@reg
def chimney():
    p=pos();return dict(c=mul((.27,.115,.08),noise(p,3,3)*.7+.65),r=.9)
def paintmat(c):
    def f():
        p=pos();n=noise(p,1.3,5,.7);f2=noise(p,9,3,.7);return dict(c=mul(c,f2*.4+.75),r=.7,clear=step(n*.65+f2*.35,.50,.66)*.8+.08)
    return f
MATS['paint']=paintmat((.66,.66,.64));MATS['paintY']=paintmat((.62,.40,.06));MATS['paintdeck']=paintmat((.62,.62,.60))
@reg
def track():
    "wheel tracks and the oil line, laid over the asphalt; U runs along the lane, V across it from -1.6 to 1.6"
    s,t=uv();p=pos();n=noise(vec(s*.06,t*.7,0),1.4,5,.65);w=step(absx(absx(t)-.85),.42,.05);oil=step(absx(t),.4,.05)
    d=dict(c=mix((.15,.15,.15),(.035,.035,.037),oil),r=.8,clear=1-mx(w*.34,oil*.42)*step(n,.3,.7));return d
@reg
def ironcover():
    p=pos();return dict(c=mul((.07,.065,.06),noise(p,8,2)*.8+.6),r=.6,metal=.5)
def carpaint(c,metal=.3):return lambda:dict(c=c,r=.32,metal=metal,coat=1.)
CARS=dict(white=(.70,.70,.69),silver=(.42,.43,.44),grey=(.13,.135,.145),black=(.012,.012,.014),blue=(.035,.08,.21),red=(.36,.018,.018),navy=(.015,.028,.07),tan=(.34,.29,.22),green=(.03,.07,.05))
for n,c in CARS.items():MATS['car_'+n]=carpaint(c,.0 if n=='white' else .35)
MATS['carglass']=lambda:dict(c=(.012,.015,.018),r=.04,ior=1.6)
MATS['tyre']=lambda:dict(c=(.018,.018,.019),r=.85)
MATS['tail']=lambda:dict(c=(.28,.01,.01),r=.25)
MATS['lamp']=lambda:dict(c=(.7,.72,.74),r=.15)
@reg
def bark():
    p=pos();return dict(c=mul((.12,.09,.065),noise(p,5,3)*.8+.55),r=.95)
def leaf(a,b,back):
    def f():
        n=nd('Attribute',attribute_name='lv');r=X(n.outputs['Fac']);o=X(nd('ObjectInfo').outputs['Random']);p=pos()
        c=mix(a,b,step(r*.62+o*.38,.12,.9));c=mul(c,o*.42+.80);d=nd('BsdfPrincipled');put(d.inputs['Base Color'],c);put(d.inputs['Roughness'],.52)
        t=nd('BsdfTranslucent');put(t.inputs[0],mul(c,2.1));t2=mix(c,back,.6);put(t.inputs[0],mul(t2,1.35));s=nd('MixShader');put(s.inputs[0],.36);X.nt.links.new(d.outputs[0],s.inputs[1]);X.nt.links.new(t.outputs[0],s.inputs[2]);return dict(shader=s.outputs[0])
    return f
MATS['leaf_a']=leaf((0.062,0.136,0.025),(0.163,0.264,0.053),(0.264,0.388,0.046));MATS['leaf_b']=leaf((0.085,0.163,0.031),(0.225,0.310,0.065),(0.326,0.434,0.062));MATS['leaf_c']=leaf((0.043,0.105,0.028),(0.121,0.209,0.053),(0.186,0.310,0.046))
MATS['leaf_d']=leaf((0.116,0.178,0.028),(0.295,0.349,0.070),(0.403,0.465,0.062));MATS['leaf_e']=leaf((0.040,0.088,0.030),(0.098,0.170,0.055),(0.13,0.21,0.045));MATS['leaf_y']=leaf((0.147,0.217,0.025),(0.357,0.411,0.062),(0.465,0.527,0.062));MATS['leaf_r']=leaf((0.085,0.025,0.031),(0.186,0.054,0.054),(0.279,0.078,0.062))
MATS['leaf_s']=leaf((0.054,0.116,0.028),(0.147,0.232,0.054),(0.202,0.310,0.046))
_c={}
def M(n):
    if n not in _c:_c[n]=mat(n,MATS[n])
    return _c[n]
