"""Streets, walks, planting beds and the neighbouring buildings, from data.json."""
import json,os,random,math
from geo import *
from shapely.geometry import LineString,Point
from shapely.affinity import rotate
D=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'data.json')));rnd=random.Random(11)
P=lambda l:unary_union([Polygon(p[0],p[1:]).buffer(0) for p in l])
road,drive,walk=P(D['road']),P(D['drive']),P(D['walk'])
LINES={}
for s in D['lines']:
    if len(s['c'])>1:LINES[s['i']]=(LineString(s['c']),s['h'],s['name'])
def ribbon(m,g,o0,o1,z,s0,s1,uvflip=False):
    "strip between offsets o0<o1 (left positive) from s0 to s1 along g"
    n=max(1,int((s1-s0)/6));L=[]
    for i in range(n+1):
        s=s0+(s1-s0)*i/n;p,q=g.interpolate(max(0,s-.2)),g.interpolate(min(g.length,s+.2));d=math.hypot(q.x-p.x,q.y-p.y) or 1;nx,ny=-(q.y-p.y)/d,(q.x-p.x)/d;c=g.interpolate(s);L.append((s,c.x,c.y,nx,ny))
    for a,b in zip(L,L[1:]):
        w=(o1-o0)/2;face(m,[(a[1]+a[3]*o0,a[2]+a[4]*o0,z),(b[1]+b[3]*o0,b[2]+b[4]*o0,z),(b[1]+b[3]*o1,b[2]+b[4]*o1,z),(a[1]+a[3]*o1,a[2]+a[4]*o1,z)],[(a[0],-w),(b[0],-w),(b[0],w),(a[0],w)])
def ground():
    fr=box(-240,-200,240,170);solid=fr.difference(road)
    flat('asphalt',road.buffer(.3),0);k=road.buffer(.17,join_style=1).difference(road)
    gutter=road.difference(road.buffer(-.42));flat('kerb',gutter,.006)
    prism(k,0,.15,'kerb','kerb');flat('yard',solid.difference(k),.10)
    for n,z in(('drive',.115),('lawn',.12),('walk',.135),('plaza',.14),('north',.14),('gravel',.13),('court',.135),('patio',.13),('bed',.15)):flat({'drive':'oldasphalt','walk':'concrete','bed':'soil','court':'concrete','patio':'north'}.get(n,n),P(D[n]),z)
def zebra(g,s,half,wid=3.,m='paint'):
    "ladder crossing over the road g at distance s"
    n=int(half*2/1.2)
    for i in range(n):
        o=-half+.6+i*(half*2-1.2)/(n-1)-.3;ribbon(m,g,o,o+.6,.012,s-wid/2,s+wid/2)
def marks():
    C={i:LINES[i] for i in LINES};L=lambda i:C[i][0].length
    def dash(g,o,a,b,on,off,w=.12,m='paint'):
        s=a
        while s+on<b:ribbon(m,g,o-w/2,o+w/2,.011,s,s+on);s+=on+off
    # Tappan by Ross runs north to south; parking both sides
    g=C[132][0];n=L(132)
    ribbon('paintY',g,-.16,-.05,.011,12,n-13);ribbon('paintY',g,.05,.16,.011,12,n-13)
    zebra(g,7.4,5.1);zebra(g,n-9.6,5.1);ribbon('paint',g,-5,-.3,.012,10.6,11.1);ribbon('paint',g,.3,5,.012,n-13.6,n-13.1)
    for o in(-3.15,3.15):
        s=20
        while s<n-22:ribbon('paint',g,min(o,o+math.copysign(1.9,o)),max(o,o+math.copysign(1.9,o)),.011,s-.05,s+.05);s+=6.4
        dash(g,o,20,n-22,.9,5.5,.09)
    g=C[51][0];ribbon('paintY',g,-.16,-.05,.011,0,L(51)-9);ribbon('paintY',g,.05,.16,.011,0,L(51)-9);zebra(g,L(51)-6,5.1)
    # Hill: a bike lane on each side, parking on the south side
    for i,a,b in((171,9,L(171)-14),(215,20,L(215)-13),(174,0,L(174)-8),(205,9,L(205))):
        g=C[i][0];ribbon('paintY',g,.79,.90,.011,a,b);ribbon('paintY',g,1.0,1.11,.011,a,b);ribbon('paint',g,4.05,4.19,.011,a,b);ribbon('paint',g,-2.42,-2.28,.011,a,b);ribbon('paint',g,-3.54,-3.40,.011,a,b)
    zebra(C[215][0],L(215)-10.2,5.4);zebra(C[205][0],7,5.4);zebra(C[171][0],7,5.4);zebra(C[171][0],L(171)-9.6,5.4);zebra(C[174][0],L(174)-8,5.4);zebra(C[215][0],64,5.4)
    g=C[194][0];ribbon('paintY',g,-.16,-.05,.011,14,L(194));ribbon('paintY',g,.05,.16,.011,14,L(194));zebra(g,11,5.6)
    g=C[259][0];ribbon('paintY',g,-.16,-.05,.011,7,L(259)-12);ribbon('paintY',g,.05,.16,.011,7,L(259)-12);zebra(g,L(259)-9,5.1);zebra(g,96,5.1);ribbon('paint',g,.3,5,.012,L(259)-12.6,L(259)-12.1)
    g=C[201][0];ribbon('paintY',g,-.06,.06,.011,10,L(201));zebra(g,8.4,5.1)
    for i in(133,186,120,110):
        g=C[i][0]
        if i==133:zebra(g,L(133)-8.4,4.4);zebra(g,7.6,4.4)
        if i==120:zebra(g,L(120)-9,4.4);zebra(g,8,4.4)
    for i,os_ in((132,(-1.62,1.62)),(51,(-1.62,1.62)),(171,(2.5,-.75)),(215,(2.5,-.75)),(174,(2.5,-.75)),(212,(2.5,-.75)),(205,(2.5,-.75)),(259,(-1.7,1.7)),(201,(-1.7,1.7)),(194,(-1.7,1.7)),(133,(-1.6,1.6)),(120,(-1.6,1.6)),(110,(-1.6,1.6)),(186,(-1.6,1.6))):
        for o in os_:ribbon('track',C[i][0],o-1.6,o+1.6,.008,0,L(i))
    for x,y in((-24.4,-20),(-26.8,-61),(-23.9,20),(40,-98.4),(96,-97),(-60,-105.6),(-126.6,-40),(177.5,-20),(140,-96.6),(-24,-99),(176,40),(-90,46)):disc((x,y),.38,.0,.014,'ironcover','ironcover',18)
WALLS=['w_white','w_cream','w_blue','w_tan','w_red','w_grey','w_brick','w_white','w_brick'];ROOFS=['sh_brown','sh_char','sh_grey','sh_red','sh_brown','sh_char','sh_green','sh_tan']
def chimneys(tf,x,y,z):
    q=[tf(x+a,y+b) for a,b in((-.45,-.38),(.45,-.38),(.45,.38),(-.45,.38))];p=Polygon(q);prism(p,z-3.6,z+1.1,'chimney','chimney');prism(p.buffer(-.18),z+1.1,z+1.14,'darkmetal','darkmetal')
def house(b,p):
    i=b['i'];r=random.Random(i*7+1);a,q,tf=local(p);wm=r.choice(WALLS);rm=r.choice(ROOFS);kind='hip' if (b['roof'] or '') in('hipped','pyramidal') or r.random()<.28 else 'gable'
    fix={75:('w_green','sh_char','hip'),58:('w_brick','sh_brown','gable'),60:('w_brick','sh_red','gable'),40:('w_brick','sh_red','gable'),31:('w_brick','sh_red','gable'),32:('w_brick','sh_brown','gable'),29:('w_brick','sh_char','gable'),76:('w_cream','sh_brown','gable'),38:('w_white','sh_tan','gable'),39:('w_blue','sh_grey','gable')}.get(i)
    if fix:wm,rm,kind=fix
    ev={1:3.4,2:6.,3:7.6}.get(int(b['fl']) if (b['fl'] or 'None')!='None' else (1 if p.area<90 else 2),6.);prism(p,0,ev,'darkroof',wm)
    rs=sorted(cover(q),key=lambda b:-(b[2]-b[0])*(b[3]-b[1]));zt=0;sl=r.uniform(.62,.86)
    for k,c in enumerate(rs):
        w,d=c[2]-c[0],c[3]-c[1];s=sl if min(w,d)<12 else sl*.72
        z=pitched(rm,c,ev-(.0 if k==0 else .25),s,tf,kind if k==0 else r.choice([kind,'gable']),.45,wm,None,r.choice([rm,rm,rm,'darkmetal']))
        if k==0:zt=z;m=c
    x0,y0,x1,y1=m;X=(x1-x0)>=(y1-y0);l=(x1-x0) if X else (y1-y0);h=((y1-y0) if X else (x1-x0))/2
    for j in range(r.choice([1,1,2])):
        t=r.uniform(.18,.82);o=r.uniform(-.3,.3)*h;x,y=(x0+l*t,(y0+y1)/2+o) if X else ((x0+x1)/2+o,y0+l*t);chimneys(tf,x,y,zt-abs(o)*sl)
    for j in range(r.choice([0,1,2,2,3])):                                                 # dormers
        t=.2+.6*(j+.5)/3;sd=r.choice([-1,1]);wd=r.uniform(1.7,2.6);dz=ev+h*sl*.40;n=h*.30;f=h*.86
        if X:
            cx=x0+l*t;cy=(y0+y1)/2;b2=(cx-wd/2,min(cy+sd*n,cy+sd*f),cx+wd/2,max(cy+sd*n,cy+sd*f))
        else:
            cy=y0+l*t;cx=(x0+x1)/2;b2=(min(cx+sd*n,cx+sd*f),cy-wd/2,max(cx+sd*n,cx+sd*f),cy+wd/2)
        prism(Polygon([tf(*c) for c in((b2[0],b2[1]),(b2[2],b2[1]),(b2[2],b2[3]),(b2[0],b2[3]))]),dz-2,dz+.55,None,wm);pitched(rm,b2,dz+.55,.8,tf,'gable',.2,wm,'y' if X else 'x')
    for j in range(r.choice([1,2,3])):
        t=r.uniform(.1,.9);o=r.uniform(.2,.75)*h*r.choice([-1,1]);x,y=(x0+l*t,(y0+y1)/2+o) if X else ((x0+x1)/2+o,y0+l*t);disc(tf(x,y),.1,zt-abs(o)*sl-.1,zt-abs(o)*sl+.45,'metal','metal',8)
def flatroof(p,h,wm,rm='darkroof',cap='whitecap',n=.02,pt=.45):
    from shapely.prepared import prep
    prism(p,0,h,None,wm);flat(rm,p,h-.8);rim(p,pt,h-.8,h,cap,wm);x0,y0,x1,y1=p.bounds;q=prep(p.buffer(-2.6));k=0
    for _ in range(4000):
        if k>=p.area*n:break
        x,y=rnd.uniform(x0,x1),rnd.uniform(y0,y1)
        if not q.contains(Point(x,y)):continue
        k+=1;s=rnd.random()
        if s<.16 and p.area>250:
            w,d=rnd.uniform(1.6,4.2),rnd.uniform(1.4,2.6);b=rotate(box(x-w/2,y-d/2,x+w/2,y+d/2),rnd.choice([1,1,91]))
            if p.buffer(-1.4).contains(b):prism(b,h-.8,h+rnd.uniform(.2,1.2),'metal','metal');disc((x,y),d*.32,h,h+1.25,'darkmetal','metal',14)
        elif s<.3:prism(box(x-.6,y-.6,x+.6,y+.6),h-.8,h-.3,'whitecap','whitecap')
        else:disc((x,y),rnd.uniform(.09,.22),h-.8,h-rnd.uniform(-.1,.4),'metal','metal',8)
def mansard(full,h,run,rise,wm,rm,inner='darkroof'):
    "slate slopes round the edge of a deep building, flat roof within"
    prism(full,0,h,'metal',wm);p=full.buffer(2.6,join_style=2).buffer(-5.2,join_style=2).buffer(2.6,join_style=2).simplify(.4)   # drop buttresses and small jogs
    p=max(getattr(p,'geoms',[p]),key=lambda g:g.area).buffer(.5,join_style=2);h=h+.05
    E=[];k=math.hypot(run,rise)/run
    for r in[p.exterior,*p.interiors]:
        c=[q[:2] for q in r.coords];inward=1 if r.is_ccw==(r is p.exterior or r==p.exterior) else -1
        for a,b in zip(c,c[1:]):
            L=math.dist(a,b)
            if L>.2:E.append((a,b,(b[0]-a[0])/L,(b[1]-a[1])/L,-(b[1]-a[1])/L*inward,(b[0]-a[0])/L*inward,L))
    band=p.difference(p.buffer(-run,join_style=2));big=80
    for a,b,tx,ty,nx,ny,L in E:
        cell=band.intersection(Polygon([(a[0]-tx*run,a[1]-ty*run),(b[0]+tx*run,b[1]+ty*run),(b[0]+tx*run+nx*run,b[1]+ty*run+ny*run),(a[0]-tx*run+nx*run,a[1]-ty*run+ny*run)]))
        for c,sx,sy in((a,tx,ty),(b,-tx,-ty)):                                            # mitre against the neighbour at each end
            o=[e for e in E if (e[0]!=a or e[1]!=b) and min(math.dist(e[0],c),math.dist(e[1],c))<.05]
            if o and math.hypot(nx+o[0][4],ny+o[0][5])>.1:
                mx_,my_=nx+o[0][4],ny+o[0][5];q=[(c[0]-mx_*big,c[1]-my_*big),(c[0]+mx_*big,c[1]+my_*big),(c[0]+mx_*big+sx*big,c[1]+my_*big+sy*big),(c[0]-mx_*big+sx*big,c[1]-my_*big+sy*big)];cell=cell.intersection(Polygon(q).buffer(0))
        for g in getattr(cell,'geoms',[cell]):
            if g.geom_type!='Polygon' or g.area<.05 or g.distance(LineString([a,b]))>.1:continue
            for t in constrained_delaunay_triangles(g).geoms:
                c=[q[:2] for q in t.exterior.coords][:3];c=c if t.exterior.is_ccw else c[::-1];d=[(x-a[0])*nx+(y-a[1])*ny for x,y in c]
                face(rm,[(x,y,h+e*rise/run) for (x,y),e in zip(c,d)],[((x-a[0])*tx+(y-a[1])*ty,e*k) for (x,y),e in zip(c,d)])
    i=p.buffer(-run,join_style=2)
    if not i.is_empty:flat(inner,i,h+rise-.5);rim(i,.3,h+rise-.5,h+rise+.12,'metal','metal')
    return i
def lorch(p):
    "north bar and south wing under slate, tower at the inner corner"
    prism(p,0,14.6,'darkroof','w_lorch');a,q,tf=local(p);bs=cover(q,6)
    ew=max(bs,key=lambda b:b[2]-b[0]);g=q.difference(box(ew[0]-1,ew[1],ew[2]+1,ew[3]+20)).buffer(-1.5,join_style=2).buffer(1.5,join_style=2);ns=max(getattr(g,'geoms',[g]),key=lambda g:g.area).bounds
    pitched('slate',ew,14.6,.92,tf,'gable',.5,'w_lorch','x','metal')
    x0,y0,x1,y1=ns;m=Polygon([tf(*c) for c in((x0,y0),(x1,y0),(x1,ew[1]+4),(x0,ew[1]+4))]);mansard(m,14.6,5.2,4.6,'w_lorch','slate');i=m.buffer(-6.4)
    for v in(.16,.34,.52,.7,.86):
        c=tf((x0+x1)/2+rnd.uniform(-2,2),y0+(ew[1]-y0)*v);disc(c,.5,18.6,19.6,'metal','metal',12)
    for v in(.28,.62):
        c=tf((x0+x1)/2-1,y0+(ew[1]-y0)*v);prism(rotate(box(c[0]-1.6,c[1]-1,c[0]+1.6,c[1]+1),1.05),18.6,20,'metal','metal')
    n=9
    for j in range(n):                                                                    # arched dormers on the south slope of the bar
        x=ew[0]+4+j*4.6
        if x>x0-4:break
        c=(x-1.1,ew[1]+.3,x+1.1,ew[1]+4.2);prism(Polygon([tf(c[0],c[1]),tf(c[2],c[1]),tf(c[2],c[3]),tf(c[0],c[3])]),14.6,17.2,None,'w_lorch');pitched('greyslate',c,17.2,.5,tf,'gable',.15,'w_lorch','y')
    t=(x1-10.6,ew[1]-1.5,x1+.2,ew[1]+9.6);prism(Polygon([tf(t[0],t[1]),tf(t[2],t[1]),tf(t[2],t[3]),tf(t[0],t[3])]),0,25,'darkroof','w_lorch');pitched('slate',t,25,.85,tf,'hip',.7,None,None,'metal')
    for sx in(t[0],t[2]):
        for sy in(t[1],t[3]):
            c=tf(sx,sy);prism(Point(*c).buffer(.75,quad_segs=2),0,26.6,'stonecap','w_lorch')
def school(p):
    "School of Education: brick, stone-capped parapets, roofs at several levels"
    flatroof(p,13.4,'w_pink','darkroof','stonecap',.012,.6);x0,y0,x1,y1=p.bounds
    for a,b,c,d,h in((x0+1,x0+17,y0+1.2,y0+20,16.4),(x0+24,x0+60,y0+2,y0+14,15.6),(x1-17,x1-1,y0+4,y0+30,16.4),(x0+2,x0+14,y0+28,y0+60,15.8)):
        g=rotate(box(a,c,b,d),1.05).intersection(p.buffer(-.5));
        for k in getattr(g,'geoms',[g]):
            if k.area>20:flatroof(k,h,'w_pink',rnd.choice(['darkroof','gravelroof']),'stonecap',.03,.5)
def buildings():
    from shapely.geometry import MultiPolygon
    for b in D['buildings']:
        p=Polygon(b['p'][0],b['p'][1:]).buffer(0);i=b['i']
        if p.geom_type!='Polygon':p=max(p.geoms,key=lambda g:g.area)
        if i==82:flatroof(p,13.7,'w_brick','darkroof','stonecap',.004)
        elif i==99:lorch(p)
        elif i==95:school(p)
        elif i in(100,103,102,101,65):
            h={100:15.5,103:11.5,102:15,101:12,65:15.5}[i];inn=mansard(p,h,min(6.4,.42*math.sqrt(p.area)*.45),5.6,'w_lime','greyslate','gravelroof')
            for g in getattr(inn,'geoms',[inn]):
                if g.geom_type!='Polygon' or g.area<60:continue
                x0,y0,x1,y1=g.bounds
                for _ in range(int(g.area/55)):
                    x,y=rnd.uniform(x0+2,x1-2),rnd.uniform(y0+2,y1-2);w,d=rnd.uniform(1,3.6),rnd.uniform(1,2.4);k=box(x-w/2,y-d/2,x+w/2,y+d/2)
                    if g.contains(k.buffer(1)):prism(k,h+5,h+5.1+rnd.uniform(.5,1.8),rnd.choice(['metal','whitecap','boxglass']),'metal')
        elif i in(51,52):flatroof(p,17.5,'w_lime','gravelroof','stonecap',.02)
        elif p.area<16:prism(p,0,2.4,'darkroof','w_grey')
        elif i in(97,96,19,18,22,20,42,47) or (b['roof']=='flat'):flatroof(p,(b['h'] or 8),'w_brick' if i!=42 else 'w_tan','darkroof' if i%2 else 'gravelroof','whitecap',.025)
        elif i==58:
            house(b,p)
        else:house(b,p)
    # two small sheds that stand north of the garden walk in the aerial photo
    r=lambda x,y,w,d,t:rotate(box(x-w/2,y-d/2,x+w/2,y+d/2),t)
    a=r(29,75.5,9,18,1);prism(a,0,3.6,'darkroof','w_grey');q=local(a);pitched('sh_char',q[1].bounds,3.6,.36,q[2],'gable',.4,'w_grey',None,'darkmetal')
    a=r(19.8,73,6,15,1);prism(a,0,3.3,'membrane','w_white')
def furniture():
    for a,b in D['fences']:beam((*a,1.),(*b,1.),.07,1.7,'fence')
    for x,y in D['benches']:prism(box(x-.9,y-.25,x+.9,y+.25),.1,.55,'wood','darkmetal')
    for c in D['racks']:
        g=Polygon(c[0]);x0,y0,x1,y1=g.bounds;L=x1-x0>y1-y0;n=int((x1-x0 if L else y1-y0)/.85)
        for i in range(n):
            t=.5+i*.85;x,y=((x0+t,(y0+y1)/2) if L else ((x0+x1)/2,y0+t))
            if not g.contains(Point(x,y)):continue
            a,b=((x,y-.4),(x,y+.4)) if L else ((x-.4,y),(x+.4,y));beam((*a,.9),(*b,.9),.06,.06,'metal')
            if rnd.random()<.4:                                                           # a bicycle
                o=.18;a,b=((x+o,y-.85),(x+o,y+.85)) if L else ((x-.85,y+o),(x+.85,y+o));m=rnd.choice(['car_blue','car_red','car_silver','car_black','car_grey']);beam((*a,.55),(*b,.55),.07,.5,'tyre');beam((*a,.86),(*b,.86),.06,.08,m)
                k=((b[0]-.0,b[1]-.25) if L else (b[0]-.25,b[1]));beam((k[0]-(.26 if L else 0),k[1]-(0 if L else .26),1.),(k[0]+(.26 if L else 0),k[1]+(0 if L else .26),1.),.05,.05,'darkmetal')
    # street lamps
    for i,o,a,step_ in((132,6.6,14,27),(132,-6.4,26,27),(215,7.,24,31),(171,-7.2,14,31),(259,-7,16,29)):
        g=LINES[i][0];s=a
        while s<g.length-8:
            c=g.parallel_offset(abs(o),'left' if o>0 else 'right').interpolate(s);d=g.interpolate(s);v=((d.x-c.x)/abs(o),(d.y-c.y)/abs(o));beam((c.x,c.y,.1),(c.x,c.y,8.2),.16,.16,'darkmetal');beam((c.x,c.y,8.1),(c.x+v[0]*1.9,c.y+v[1]*1.9,8.4),.09,.09,'darkmetal');beam((c.x+v[0]*1.6,c.y+v[1]*1.6,8.38),(c.x+v[0]*2.3,c.y+v[1]*2.3,8.42),.3,.12,'metal');s+=step_
def build():
    ground();marks();buildings();furniture()
