"""Trees with real leaf geometry: folded leaves gathered in clumps over a lobed crown."""
import bpy,math,json,os,numpy as np
from mats import M
def crown(seed,r,leaf,n,tall=.95,open_=.0,gap=.72,conic=0):
    "leaves for a crown of radius r centred on the origin; returns verts, lv"
    g=np.random.default_rng(seed);K=max(14,int(26*(r/2.2)**1.35))
    lob=g.normal(size=(7,3));lob/=np.linalg.norm(lob,axis=1)[:,None];amp=g.uniform(-.16,.20,7)
    d=g.normal(size=(K*3,3));d[:,2]=d[:,2]*.9+.28;d/=np.linalg.norm(d,axis=1)[:,None];d=d[d[:,2]>-.42][:K];K=len(d)
    R=1+(np.maximum(0,d@lob.T)**3@amp);inner=g.random(K)<.24;rad=np.where(inner,g.uniform(.25,.6,K),g.uniform(.72,.93,K))*R
    if conic:rad*=1-.55*np.clip(d[:,2],0,1)*0
    c=d*rad[:,None]*r;c[:,2]*=tall;cr=g.uniform(.16,.30,K)*r**.62*1.25
    w=cr**2*np.where(inner,.5,1);w/=w.sum();k=g.choice(K,n,p=w)
    q=g.normal(size=(n,3));q[:,2]+=.35;q/=np.linalg.norm(q,axis=1)[:,None];s=cr[k]*(g.random(n)**.38)*(1+.25*g.normal(size=n)*.6)
    P=c[k]+q*s[:,None]*np.array([1,1,.62]);out=P/np.maximum(np.linalg.norm(P,axis=1),1e-6)[:,None]
    nrm=q*.55+out*.35+np.array([0,0,.75])+g.normal(size=(n,3))*.42;nrm/=np.linalg.norm(nrm,axis=1)[:,None]
    a=np.cross(nrm,g.normal(size=(n,3)));a/=np.linalg.norm(a,axis=1)[:,None];b=np.cross(nrm,a);L=leaf*g.uniform(.7,1.3,n)[:,None];w2=L*g.uniform(.26,.36,n)[:,None];f=nrm*L*.12
    V=np.stack([P-a*L*.5,P-b*w2+f+a*L*.04,P+a*L*.5,P+b*w2+f+a*L*.04],1)
    lv=np.clip(.5+.32*q[:,2]*s/cr[k]+.18*g.normal(size=n)+(g.random(K)[k]-.5)*.5,0,1)
    return V,lv
def mesh(name,V,lv,trunk=None):
    n=len(V);co=V.reshape(-1,3);tv=np.zeros((0,3));tf=[]
    if trunk:
        r0,zb,limbs=trunk;vs=[];fs=[]
        def tube(a,b,ra,rb,m=7):
            a,b=np.array(a,float),np.array(b,float);d=(b-a)/np.linalg.norm(b-a);x=np.cross(d,[.3,.9,.1]);x/=np.linalg.norm(x);y=np.cross(d,x);o=len(vs)
            for p,rr in((a,ra),(b,rb)):
                for i in range(m):t=2*math.pi*i/m;vs.append(p+(x*math.cos(t)+y*math.sin(t))*rr)
            for i in range(m):fs.append((o+i,o+(i+1)%m,o+m+(i+1)%m,o+m+i))
        tube((0,0,zb),(0,0,zb*.25),r0,r0*.7)
        for l in limbs:tube((0,0,zb*(.25+.2*abs(l[0]%1))),l,r0*.5,r0*.12,5)
        tv=np.array(vs);tf=np.array(fs)
    me=bpy.data.meshes.new(name);N=len(co)+len(tv);me.vertices.add(N);me.vertices.foreach_set('co',np.concatenate([co,tv]).astype(np.float32).ravel())
    fi=np.arange(n*4,dtype=np.int32);
    if len(tf):fi=np.concatenate([fi,(tf+n*4).astype(np.int32).ravel()])
    F=len(fi)//4;me.loops.add(len(fi));me.loops.foreach_set('vertex_index',fi);me.polygons.add(F);me.polygons.foreach_set('loop_start',np.arange(F,dtype=np.int32)*4)
    mi=np.zeros(F,np.int32);mi[n:]=1;me.materials.append(M('leaf_a'));me.materials.append(M('bark'));me.polygons.foreach_set('material_index',mi)
    a=me.attributes.new('lv','FLOAT','POINT');v=np.full(N,.5,np.float32);v[:n*4]=np.repeat(lv,4);a.data.foreach_set('value',v);me.update(calc_edges=True);return me
def library():
    lib={}
    def make(key,seeds,r,leaf,n,**k):
        lib[key]=[]
        for s in seeds:
            V,lv=crown(s,r,leaf,n,**k);g=np.random.default_rng(s);limbs=[(*(g.normal(size=2)*r*.32),g.uniform(-.1,.35)*r) for _ in range(6)]
            lib[key].append((mesh(f'{key}{s}',V,lv,(r*.045+.05,-r*1.75,limbs)),r))
    make('xl',(1,2,3),7.4,.36,60000,tall=.9);make('l',(11,12,13,14),5.4,.33,34000,tall=.95);make('m',(21,22,23,24,25),4.2,.30,21000);make('s',(31,32,33,34),3.,.27,11000);make('y',(41,42,43),1.6,.2,1900,tall=1.15)
    lib['sh']=[(mesh(f'sh{s}',*crown(s,1.,.17,900,tall=.75)),1.) for s in(51,52,53)];return lib
def plant(D,col):
    lib=library();g=np.random.default_rng(5)
    def put(me,r0,x,y,r,z,mt,sz):
        o=bpy.data.objects.new('t',me);o.location=(x,y,z);k=r/r0;o.scale=(k*g.uniform(.94,1.06),k*g.uniform(.94,1.06),k*sz);o.rotation_euler=(g.normal()*.05,g.normal()*.05,g.uniform(0,6.283));o.material_slots[0].link='OBJECT';o.material_slots[0].material=M(mt);col.objects.link(o)
    for x,y,r,h,k in D['trees']:
        key='y' if k=='y' else 'xl' if r>6.2 else 'l' if r>4.7 else 'm' if r>3.6 else 's';me,r0=lib[key][g.integers(len(lib[key]))]
        mt='leaf_y' if k=='y' else 'leaf_r' if g.random()<.03 and (x<-60 or y<-112) else 'leaf_'+k;z=h-r*.95 if k!='y' else h-r*1.05;put(me,r0,x,y,r,max(z,r*.75),mt,g.uniform(.9,1.12))
    for x,y,r in D['shrubs']:me,r0=lib['sh'][g.integers(3)];put(me,r0,x,y,r,r*.55,['leaf_s','leaf_c','leaf_e','leaf_s','leaf_d'][g.integers(5)],g.uniform(.7,1.1))
