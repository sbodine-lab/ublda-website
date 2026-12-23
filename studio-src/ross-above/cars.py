"""Parked cars: lofted bodies in five shapes. The driving lanes stay empty."""
import bpy,math,random,numpy as np
from mats import M
from shapely.geometry import Point,Polygon
from shapely.affinity import rotate,translate
rnd=random.Random(21)
KIND=dict(  # length, width, belt height, roof height, glass base front/back, roof front/back
 sedan=(4.75,1.84,.92,1.44,.98,-1.62,.28,-.98),hatch=(4.3,1.80,.98,1.50,1.02,-1.98,.42,-1.55),suv=(4.75,1.92,1.08,1.72,1.02,-2.18,.46,-1.88),van=(5.1,1.98,1.10,1.78,1.5,-2.4,.86,-2.12),pickup=(5.7,1.98,1.12,1.84,1.16,-.92,.55,-.66))
def outline(xf,xb,w,e=4.6,n=28,nose=.0):
    o=[]
    for i in range(n):
        t=2*math.pi*(i+.5)/n;c,s=math.cos(t),math.sin(t);x=math.copysign(abs(c)**(2/e),c);y=math.copysign(abs(s)**(2/e),s);X=(xf+xb)/2+x*(xf-xb)/2;o.append((X,y*w*(1-nose*max(0,x)**3)))
    return o
def carmesh(kind,paint):
    L,Wd,hb,hr,gf,gb,rf,rb=KIND[kind];a,w=L/2,Wd/2;V=[];F=[];mi=[];sm=[];mats=[paint,'carglass','tyre','lamp','tail','darkmetal'];n=28
    def loft(rs,m,cap=None):
        o=len(V)
        for ol,z in rs:V.extend((x,y,z) for x,y in ol)
        for k in range(len(rs)-1):
            for i in range(n):j=(i+1)%n;F.append((o+k*n+i,o+k*n+j,o+k*n+n+j,o+k*n+n+i));mi.append(m);sm.append(True)
        if cap is not None:F.append(tuple(o+(len(rs)-1)*n+i for i in range(n)));mi.append(cap);sm.append(False)
    def quad(p,m):o=len(V);V.extend(p);F.append((o,o+1,o+2,o+3));mi.append(m);sm.append(False)
    O=outline
    loft([(O(a*.93,-a*.95,w*.93),.22),(O(a*.985,-a*.985,w*.985,nose=.05),.42),(O(a,-a,w,nose=.06),.62),(O(a*.985,-a*.99,w*.985,nose=.07),hb-.12),(O(a*.95,-a*.965,w*.93,nose=.08),hb-.03),(O(a*.90,-a*.93,w*.84,nose=.09),hb)],0,0)
    loft([(O(gf,gb,w*.86,6),hb-.01),(O((gf*.55+rf*.45),(gb*.55+rb*.45),w*.78,6),hb+(hr-hb)*.52),(O(rf+.05,rb-.05,w*.70,5.5),hr-.07)],1)
    loft([(O(rf+.05,rb-.05,w*.70,5.5),hr-.07),(O(rf-.04,rb+.04,w*.665,5),hr-.02),(O(rf-.2,rb+.2,w*.56,4.5),hr)],0,0)
    for s in(1,-1):                                                                       # pillars, lamps, mirrors, wheels
        for (x0,y0,z0),(x1,y1,z1) in[((gf-.05,w*.82,hb),(rf,w*.665,hr-.05)),((gb+.05,w*.82,hb),(rb,w*.665,hr-.05)),(((gf+gb)/2-.05,w*.865,hb),((rf+rb)/2,w*.70,hr-.06))]:
            t=.055;quad([(x0-t,s*y0,z0+.012),(x0+t,s*y0,z0+.012),(x1+t,s*y1,z1+.012),(x1-t,s*y1,z1+.012)][::s],0)
        quad([(a*.86,s*w*.88,hb-.035),(a*.86,s*w*.55,hb-.02),(a*.955,s*w*.52,hb-.10),(a*.95,s*w*.80,hb-.11)][::s],3);quad([(-a*.965,s*w*.86,hb-.05),(-a*.975,s*w*.55,hb-.05),(-a*.925,s*w*.55,hb+.006),(-a*.915,s*w*.80,hb+.004)][::s],4)
        x=gf-.12;quad([(x-.1,s*(w*.93),hb+.10),(x+.1,s*(w*.93),hb+.10),(x+.06,s*(w*1.10),hb+.12),(x-.1,s*(w*1.10),hb+.12)][::s],0)
        for cx in(a*.62,-a*.60):
            o=len(V);m=12
            for y in(w*.62,w*.965):V.extend((cx+.335*math.cos(2*math.pi*i/m),s*y,.335+.335*math.sin(2*math.pi*i/m)) for i in range(m))
            for i in range(m):F.append((o+i,o+(i+1)%m,o+m+(i+1)%m,o+m+i));mi.append(2);sm.append(False)
            F.append(tuple(range(o+m,o+2*m)));mi.append(5);sm.append(False)
    quad([(gf+.05,-w*.78,hb+.004),(gf+.09,-w*.78,hb+.004),(gf+.09,w*.78,hb+.004),(gf+.05,w*.78,hb+.004)],5)
    if kind in('sedan','hatch'):quad([(gb-.10,-w*.74,hb+.004),(gb-.07,-w*.74,hb+.004),(gb-.07,w*.74,hb+.004),(gb-.10,w*.74,hb+.004)],5)
    if kind=='pickup':quad([(-a*.92,-w*.78,hb+.01),(gb-.12,-w*.78,hb+.01),(gb-.12,w*.78,hb+.01),(-a*.92,w*.78,hb+.01)],5)
    if kind in('suv','van'):
        for s in(1,-1):quad([(rb+.15,s*w*.56-.025,hr+.03),(rf-.2,s*w*.56-.025,hr+.03),(rf-.2,s*w*.56+.025,hr+.03),(rb+.15,s*w*.56+.025,hr+.03)],5)
    me=bpy.data.meshes.new(kind);me.from_pydata(V,[],F)
    for m in mats:me.materials.append(M(m))
    me.polygons.foreach_set('material_index',mi);me.polygons.foreach_set('use_smooth',sm);me.update();return me
C_={}
def car(col,x,y,a,z=0.,kind=None,paint=None):
    k=kind or rnd.choices(list(KIND),(34,20,34,5,7))[0];p=paint or 'car_'+rnd.choices(['white','silver','grey','black','blue','red','navy','tan','green'],(20,16,20,18,7,7,6,4,2))[0]
    if (k,p) not in C_:C_[k,p]=carmesh(k,p)
    o=bpy.data.objects.new('car',C_[k,p]);o.location=(x,y,z);o.rotation_euler=(0,0,a);col.objects.link(o)
def park(col,L,road,drive,D):
    from place import P
    cross=[(-26,40),(-24.4,-93),(-26,54),(-125,-100),(-124,-117),(-15,-103),(-2,-111),(179,-85),(178,-102),(168,-94),(188,-93),(58,-99),(176,89),(-127,38),(-136,46),(-118,46),(177.4,-1)]
    def row(i,o,fill,s0=14,s1=12,pitch=6.4,face=None):
        g=L[i][0];s=s0
        while s<g.length-s1:
            p,q=g.interpolate(s),g.interpolate(s+.5);a=math.atan2(q.y-p.y,q.x-p.x);x,y=p.x-math.sin(a)*o,p.y+math.cos(a)*o;s+=pitch
            b=translate(rotate(Polygon([(-2.6,-1),(2.6,-1),(2.6,1),(-2.6,1)]),a,use_radians=True),x,y)
            if rnd.random()>fill or not road.contains(b) or min(math.dist((x,y),c) for c in cross)<8.5 or drive.distance(b)<1.6:continue
            car(col,x+rnd.gauss(0,.28)*math.cos(a),y+rnd.gauss(0,.28)*math.sin(a),a+(math.pi if (o>0)!=(face or 0) else 0)+rnd.gauss(0,.012),.02)
    # right-hand traffic: on the left side of a line cars face backwards along it
    row(132,4.2,.86,20,20);row(132,-4.2,.78,20,20);row(51,4.2,.7);row(51,-4.2,.7);row(171,-4.52,.74);row(215,-4.52,.72,24);row(174,-4.52,.7);row(205,-4.52,.7)
    row(259,4.2,.8);row(259,-4.2,.75);row(201,4.2,.7);row(201,-4.2,.7);row(194,4.6,.7,16);row(194,-4.6,.65,16);row(133,3.55,.8);row(133,-3.55,.72);row(186,3.55,.8);row(186,-3.55,.7);row(120,-3.55,.7);row(110,-3.55,.7)
    for l in D['lots']:                                                                    # surface lots: rows across the short side
        p=Polygon(l[0]);
        if p.area<120:continue
        r=p.minimum_rotated_rectangle;c=list(r.exterior.coords);e=max(zip(c,c[1:]),key=lambda s:math.dist(*s));a=math.atan2(e[1][1]-e[0][1],e[1][0]-e[0][0]);q=rotate(p,-a,origin=(0,0),use_radians=True);x0,y0,x1,y1=q.bounds;y=y0+2.9;k=0
        while y<y1-2:
            x=x0+1.5
            while x<x1-1:
                if q.contains(Point(x,y).buffer(1.6)) and rnd.random()<.72:car(col,x*math.cos(a)-y*math.sin(a),x*math.sin(a)+y*math.cos(a),a+math.pi/2*(1 if k%2 else -1)+rnd.gauss(0,.02),.12)
                x+=2.7
            y+=6. if k%2 else 11.4;k+=1
    from ross import STALLS;from geo import W,TH
    for u,v,f in STALLS:
        if rnd.random()<.46:x,y=W(u+rnd.gauss(0,.08),v+rnd.gauss(0,.12));car(col,x,y,TH+math.pi/2+(math.pi if rnd.random()<.8 and f==0 or f and rnd.random()<.2 else 0)+rnd.gauss(0,.015),11.61)
    for x,y,a in((-71.6,-57,1.57),(-62,-54,.05),(-66.5,-8.5,1.5),(-57,-6.2,.06),(-71,-76,1.55),(-111.6,57,1.6),(-48.6,-122,1.57),(-33.8,-128,1.57),(-10,-128,.9),(63.4,-118,1.6),(65,-131,1.6),(40,-88.,0)):
        if drive.contains(Point(x,y)):car(col,x,y,a+rnd.gauss(0,.03),.12)
def ways(L):
    "centre lines for traffic and walkers, in metres, in driving order"
    def off(i,o,rev=False,trim=(0,0)):
        g=L[i][0].parallel_offset(abs(o),'left' if o>0 else 'right') if o else L[i][0];n=max(2,int(g.length/8));c=[g.interpolate(trim[0]+(g.length-sum(trim))*k/n) for k in range(n+1)];c=[[round(p.x,2),round(p.y,2)] for p in c]
        a,b=L[i][0].coords[0],L[i][0].coords[-1];d=(b[0]-a[0])*(c[-1][0]-c[0][0])+(b[1]-a[1])*(c[-1][1]-c[0][1]);c=c if d>0 else c[::-1];return c[::-1] if rev else c
    J=lambda *p:sum(p,[]);w=lambda n,d,l,p:dict(street=n,direction=d,lane_width=l,points=p)
    return [w('Tappan','south',3.2,J(off(51,-1.62),off(132,-1.62))),w('Tappan','north',3.2,J(off(132,1.62,True),off(51,1.62,True))),
     w('Hill','east',3.2,J(off(174,-.75),off(171,-.75),off(212,-.75),off(215,-.75),off(205,-.75))),w('Hill','west',3.2,J(off(205,2.5,True),off(215,2.5,True),off(212,2.5,True),off(171,2.5,True),off(174,2.5,True))),
     w('East University','south',3.2,J(off(19,-1.7),off(259,-1.7),off(201,-1.7))),w('East University','north',3.2,J(off(201,1.7,True),off(259,1.7,True),off(19,1.7,True))),
     w('Tappan south of Hill','southeast',3.2,off(194,-1.7)),w('Tappan south of Hill','northwest',3.2,off(194,1.7,True))]
