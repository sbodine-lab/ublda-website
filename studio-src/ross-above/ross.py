"""The Ross complex in the building frame (u east, v north, turned 1.05 degrees), sizes solved
from the aerial photo (camera fitted to about 70 corners), the floor plans and the footprints."""
import math,random
from geo import *
rnd=random.Random(3)
def hatch(u,v,z,s=1.1,m='whitecap'):bx(u-s/2,u+s/2,v-s/2,v+s/2,z,z+.35,m,m)
def vent(u,v,z,r=.18,h=.6):disc(W(u,v),r,z,z+h,'metal','metal',10)
def fan(u,v,z,s=1.5,h=1.3,twin=True):
    bx(u-s/2,u+s/2,v-s/2,v+s/2,z,z+h,'whitecap','whitecap')
    disc(W(u,v),s*.40,z+h,z+h+.28,'darkmetal','whitecap',18);disc(W(u,v),s*.13,z+h+.28,z+h+.33,'metal','metal',10)
    for a in(0,math.pi/2):
        c,q=W(u,v),s*.40;beam((c[0]-q*math.cos(a),c[1]-q*math.sin(a),z+h+.3),(c[0]+q*math.cos(a),c[1]+q*math.sin(a),z+h+.3),.06,.05,'metal')
def ahu(u0,u1,v0,v1,z,h,m='whitecap',louv=True,fans=0):
    bx(u0,u1,v0,v1,z,z+h,m,m)
    if louv:bx(u0+.25,u1-.25,v0+.3,v0+(v1-v0)*.42,z+h,z+h+.08,'louvre','metal')
    for i in range(fans):
        a=(i+.5)/fans;disc(W(u0+(u1-u0)*a,v0+(v1-v0)*.72),min((u1-u0)/fans,(v1-v0)*.5)*.40,z+h,z+h+.2,'darkmetal','metal',18)
def pipe(pts,z,m='yellowpipe',w=.13):
    for a,b in zip(pts,pts[1:]):beam((*W(*a),z),(*W(*b),z),w,w,m)
def rail(pts,z,h=1.,every=1.8):
    for a,b in zip(pts,pts[1:]):
        beam((*W(*a),z+h),(*W(*b),z+h),.05,.05,'metal');n=max(1,int(math.dist(a,b)/every))
        for i in range(n+1):
            t=i/n;p=W(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);beam((*p,z),(*p,z+h),.05,.05,'metal')
def pads(pts,z,w=.75):
    "walkway pads laid on a roof"
    prism(unary_union([R(min(a,c)-w/2,max(a,c)+w/2,min(b,d)-w/2,max(b,d)+w/2) for (a,b),(c,d) in zip(pts,pts[1:])]),z,z+.03,'roofpad','roofpad')
def drains(ps,z):
    for u,v in ps:disc(W(u,v),.45,z,z+.015,'drain','drain',14);disc(W(u,v),.14,z+.015,z+.05,'darkmetal','darkmetal',10)
def clutter(u0,u1,v0,v1,z,n):
    for _ in range(n):
        u,v=rnd.uniform(u0,u1),rnd.uniform(v0,v1);k=rnd.random()
        if k<.5:vent(u,v,z,rnd.uniform(.1,.2),rnd.uniform(.3,.7))
        elif k<.75:hatch(u,v,z,rnd.uniform(.5,.9),'metal')
        else:vent(u,v,z,.12,.35)

def auditorium():
    for a,b,c,d in[(15.4,52.8,14.2,34.3)]:
        bx(a,b,c,d,0,3.3,None,'stone');bx(a,b,c,d,3.3,10.1,None,'red',e='whitecap')
    bx(52.8,55.9,33.7,34.3,0,3.3,None,'stone');bx(52.8,55.9,33.7,34.3,3.3,10.1,'redcap','red')
    flat('membrane',R(15.7,52.5,14.5,34),9.3);brim(15.4,52.8,14.2,34.3,.5,9.3,10.1,'whitecap','whitecap','whitecap')
    bx(15.4,16.7,14.2,34.3,9.3,10.35,'redcap','red')                                   # red west parapet
    bx(16.7,19.4,14.7,33.8,9.32,9.4,'bluedeep','bluedeep');bx(19.4,19.8,14.7,33.8,9.3,10.0,'whitecap','whitecap')
    for v in(18.5,23,27.6,31.2):beam((*W(16.7,v),9.55),(*W(19.4,v),9.55),.12,.2,'whitecap')
    bx(20.2,43.9,15.,33.2,9.3,9.62,'sedum','whitecap');bx(47.2,52.2,15.,33.2,9.3,9.62,'sedum','whitecap')
    bx(44.9,46.4,17.4,29.4,9.3,9.95,'whitecap','whitecap');bx(45.05,46.25,17.6,29.2,9.95,10.0,'pyrglass','whitecap');bx(44.2,44.8,17.4,29.4,9.3,9.34,'darkmetal','darkmetal')
    for u,v in[(50.8,18.4),(50.8,28.6),(37,18.4),(37,28.6),(23.8,18.4),(23.8,28.6)]:hatch(u,v,9.6)
    bx(52.8,55.5,14.2,33.7,0,8.9,'whitecap','glasswall');bx(54.9,55.5,14.2,33.7,8.9,9.3,'whitecap','whitecap')
    for u0,n in((47.4,6),(18.4,3)):                                                      # slit windows in the north wall
        for i in range(n):bx(u0+i*.78,u0+i*.78+.36,34.3,34.34,.4,6.6,None,'darkglass')
def canopy():
    for a,b,c,d in[(-2.9,15.4,14.35,36.5),(-2.9,4.4,-1.5,14.35)]:bx(a,b,c,d,9.72,9.8,'cglass','glasswall')
    for u in[-2.8+i*1.55 for i in range(12)]:beam((*W(u,-1.4 if u<4.4 else 14.4),9.62),(*W(u,36.4),9.62),.07,.14,'whitecap')
    for i in range(9):
        v=-1+i*4.62;b=15.2 if v>14.3 else 4.3;beam((*W(-2.8,v),9.42),(*W(b,v),9.42),.22,.42,'metal')
        for u in(1.3,2.6):bx(u-.36,u+.36,v-.5,v+.5,0,9.3,None,'stone')
        if v>16:
            for u in(9.4,):bx(u-.3,u+.3,v-.3,v+.3,0,9.3,None,'metal')
    bx(1.0,1.2,-1.5,36.5,9.8,9.83,'darkmetal','darkmetal')
def garden():
    bx(4.5,15.4,-2.8,14.3,0,14.4,'wglass','glasswall');bx(15.4,34.5,-47.5,14.9,0,14.4,'wglass','glasswall');flat('wglass',R(4.5,15.4,-2.8,14.3),14.41)
    bx(15.3,15.52,-1.7,14.9,14.4,14.44,'darkmetal','darkmetal')
    for a,b,c,d in[(4.5,15.4,14.0,14.3),(4.5,4.8,-2.8,14.3),(15.4,34.5,14.6,14.9)]:bx(a,b,c,d,14.4,14.52,'metal','metal')
    for v in range(-44,12,12):bx(17.6,34.5,v,v+.12,14.4,14.45,'metal','metal')
def westwing():
    bx(4.6,17.6,-47.5,-4.6,0,15.6,None,'red');flat('darkpaver',R(5,16.4,-47.5,-5.8),13.6)
    bx(16.2,17.6,-47.5,-4.6,13.6,15.6,'redcap','red');bx(4.6,16.2,-6,-4.6,13.6,15.6,'redcap','red')
    v=[-6.9,-16.2,-26.,-35.9,-46.9];bx(6.9,15.9,-47.4,-6.2,13.6,13.95,'palepaver','whitecap')
    for a,b in zip(v,v[1:]):bx(7.1,14.9,b+.18,a-.18,13.95,14.15,'sedum','whitecap')
    for i,a in enumerate((-11.6,-21.3,-31.,-41.3)):hatch(10.6,a,14.1,1.)
    for a in(-17.4,-26.9,-37.3):
        bx(12.8,16.,a-1.9,a+1.7,13.95,14.2,'palepaver','palepaver')
        for d in(-.8,.85):fan(14.6,a+d,14.2,1.45,1.05)
        bx(12.9,13.7,a-.6,a+.6,14.2,14.8,'metal','metal')
    bx(4.3,5.,-47.5,-5.9,13.6,15.5,'whitecap','whitecap');bx(4.28,4.6,-47.5,-4.7,11,15.3,None,'glasswall');bx(4.2,4.34,-47.5,-4.7,11,11.35,'whitecap','whitecap')
    bx(-.5,4.6,-47.5,-4.6,3.3,12,None,'red');bx(-.5,4.6,-47.5,-4.6,0,3.3,None,'stone');flat('darkpaver',R(-.1,4.3,-47.4,-4.9),11.);brim(-.5,4.7,-47.5,-4.6,.5,11,12.05,'redcap','red')
    for a,b in((-21.1,-10.1),(-37.3,-27.2)):bx(.5,1.6,a,b,11,11.45,'lawn','metal')
    for a,b in((-9.3,-5.4),(-26.6,-20.3),(-45.2,-37.2)):bx(2.8,4.2,a,b,11,11.2,'palepaver','palepaver')
    for a in(-17.2,-33.4,-49.4,-70.6):pier(a)
def pier(v,z=9.9):
    "sandstone fin with a glass bay on its north side"
    bx(-4.2,-.3,v-1.5,v+1.2,0,z,None,'stone');brim(-4.2,-.3,v-1.5,v+1.2,.42,z-.8,z,'stonecap','stone');bx(-3.8,-.7,v-1.1,v+.8,z-.85,z-.6,'bluedeep','bluedeep')
    bx(-2.6,-.3,v+1.2,v+3.4,0,z-.6,'boxglass','glasswall')
def eastwing():
    bx(34.6,55,-32.8,14.2,0,26,None,'redwin',n='red');bx(34.6,45.6,-47.5,-32.8,0,26.3,None,'redwin')
    bx(42,58.9,-32.8,14.2,20.6,28.4,None,'red');bx(48.8,58.95,-19,14.25,21.1,28.35,None,None,n='glasswall',e='glasswall')
    flat('membrane',R(42.3,58.6,-32.5,13.9),28.);brim(42,58.9,-32.8,14.2,.35,28,28.42,'redcap','red');bx(48.8,58.95,13.6,14.25,28.,28.44,'metal','glasswall');bx(58.4,58.95,-19,14.2,28.,28.44,'metal','glasswall')
    flat('membrane',R(38.3,42,-47.5,14.),26.05);bx(38.3,42,14,14.3,26,26.4,'redcap','red')
    bx(34,38.4,-38.5,16.4,20.3,26.8,'boxglass','glasswall');pipe([(40.4,12),(40.4,-30),(41.3,-30),(41.3,-46),(40,-52)],26.25);pipe([(50.7,-30),(50.7,-24),(46.4,-24),(46.4,-6)],28.15)
    flat('membrane',R(34.6,45.6,-47.5,-32.8),26.32);bx(45.2,45.6,-47.5,-32.8,26.3,26.7,'redcap','red')
    for u,v in[(47,5.7),(48.2,4.9),(46.4,3.6),(50.7,-23.3),(51.6,-21.9),(49.6,-22.6),(55,-9),(45,-15)]:vent(u,v,28,.24,.75)
    for a,b,c,d in[(49.5,51.3,-4.,-2.6),(49.5,51.3,-.9,.5)]:bx(a,b,c,d,28,28.7,'metal','metal')
    clutter(43,57.5,-31,12,28,16)
def southbar():
    bx(-.5,44,-66,-47.5,0,26.6,None,'redwin',s='redwin',w='red',e='red');bx(-.55,3.2,-50,-47.45,9,26.6,None,'red');flat('membrane',R(-.2,44,-65.7,-47.7),26.3);brim(-.5,44.1,-66,-47.5,.3,26.3,26.62,'whitecap','red')
    bx(-5.4,31.2,-50.8,-45.7,20.9,26.8,'boxglass','glasswall');pipe([(1,-55.6),(8,-56.2),(8,-58.8),(43,-58.8),(43,-72),(38,-76)],26.45)
    ahu(2.6,6.8,-60.4,-56,26.3,1.8,'palepaver',True);bx(2.55,2.6,-60,-56.4,26.5,27.9,None,'darkmetal');bx(8.2,12.4,-60,-57,26.3,26.75,'metal','metal')
    for u,v in[(16,-55),(23,-61.5),(27,-54.6),(34,-62.6),(38.6,-54),(12,-63.4)]:vent(u,v,26.3,.2,.5)
    clutter(9,42,-64.5,-52,26.3,14)
    bx(44,47.9,-59.1,-40.5,0,31.3,None,'red');flat('membrane',R(44.3,47.6,-58.8,-40.8),30.8);brim(44,47.9,-59.1,-40.5,.35,30.8,31.32,'redcap','red')
    bx(-8.75,-.5,-61.3,-57.3,0,1.1,None,'stone');bx(-8.6,-.5,-61.2,-57.4,1.1,26.1,'boxglass','glasswall');brim(-8.75,-.5,-61.3,-57.3,.25,26,26.3,'metal','glasswall')
    # south leg with the planted well, then the glass stair
    bx(34.7,43.9,-79,-66,0,26.4,None,'redwin');flat('membrane',R(35,43.6,-78.7,-66),26.1);brim(34.7,43.9,-79,-66,.3,26.1,26.45,'redcap','red')
    bx(36,42.6,-78.2,-74.4,26.1,26.9,None,'metal');brim(36,42.6,-78.2,-74.4,.3,26.1,26.9,'metal','metal');flat('soil',R(36.3,42.3,-77.9,-74.7),26.3);ahu(37.2,41.2,-77.5,-75.2,26.3,1.,'metal',True,2)
    bx(34.9,43.7,-83,-79,0,30,'boxglass','glasswall');brim(34.9,43.7,-83,-79,.25,29.9,30.2,'metal','glasswall')
    # two-storey southwest block: its roof is hidden in every photo, so the layout up here is a guess
    bx(-.3,34.7,-79,-66,0,3.3,None,'stone');bx(-.3,34.7,-79,-66,3.3,10,None,'red',s='redwin');flat('membrane',R(0,34.7,-78.7,-66),9.2);brim(-.3,34.7,-79,-66,.45,9.2,10.02,'whitecap','red')
    bx(3,20,-76.6,-68.4,9.2,9.5,'sedum','whitecap');bx(19,23,-84.3,-79,0,5.2,'membrane','stone');brim(19,23,-84.3,-79,.3,5,5.4,'whitecap','stone')
    for u in(7,15.6):hatch(u,-72.5,9.5)
    ahu(24.4,29.6,-75,-70.2,9.2,1.9,'metal',True,2);clutter(23.5,33.5,-77.5,-67.5,9.2,7)
def link():
    "glass roofs between Ross and Kresge, as on the plans"
    for a,b,c,d in[(59.1,63.7,-32.2,14.2),(45.8,67.2,-38.6,-33)]:
        bx(a,b,c,d,4.9,5.05,'linkglass','glasswall');brim(a,b,c,d,.2,4.9,5.12,'metal','metal')
def kresge():
    p=Polygon([W(*q) for q in[(63.8,-27.5),(104.8,-27.5),(104.8,14),(66.8,14),(63.8,11.4)]])
    prism(p,0,18.2,None,lambda a,b:'glasswall' if (a[1]+b[1])/2>8 else('w_brick' if abs(a[0]-b[0])>1 else 'glasswall'));flat('palepaver',p,17.5);rim(p,.75,17.5,18.25,'whitecap','glasswall')
    prism(p.buffer(-1.5,join_style=2),17.5,17.8,'sedum','whitecap')
    for u in(95.2,86.,76.9):
        c=W(u,-7.6);bx(u-2.6,u+2.6,-10.2,-5.,17.8,18.05,'palepaver','whitecap');q=[W(u-2,-9.6),W(u+2,-9.6),W(u+2,-5.6),W(u-2,-5.6)]
        for i in range(4):face('pyrglass',[(*q[i],18.05),(*q[(i+1)%4],18.05),(*c,20.6)]);beam((*q[i],18.07),(*c,20.62),.1,.1,'whitecap')
    pass
def blau():
    bx(82,87.6,14,34.5,0,29.7,None,'glasswall',n='red',s='red');bx(81.9,87.7,33.2,34.6,3.3,29.7,None,'red');bx(81.9,87.7,33.2,34.62,0,3.3,None,'stone');bx(81.9,87.7,13.9,15,3.3,29.7,None,'red')
    flat('membrane',R(82.3,87.3,14.3,34.2),29.2);brim(81.9,87.7,13.9,34.6,.45,29.2,29.72,'redcap','red')
    bx(87.6,157,28.7,33.8,0,3.5,None,'stone');bx(87.6,157,28.6,33.8,3.5,10.1,None,'red');flat('membrane',R(87.6,156.6,28.7,33.4),9.6);bx(87.6,157,33.3,33.8,9.6,10.12,'redcap','red');bx(156.5,157,26,33.8,9.6,10.12,'redcap','red')
    for u in(91.4,98.3,105.5,112.1,118.9,125.8,132.8,139.4,146.2):bx(u-1.05,u+1.05,33.8,34.5,.3,8.2,'boxglass','glasswall')
    bx(151,157,5,28.7,0,10.1,'membrane','red')
    bx(87.6,151,5,28.7,0,23.4,None,'redwin');flat('membrane',R(87.7,150.7,5.3,28.5),23.1);brim(87.6,151,5,28.7,.35,23.1,23.5,'whitecap','red')
    bx(102,155,26,30.7,17.9,24.7,'whitecap','glasswall');bx(102,155,29.5,30.75,24.7,24.76,'boxglass','glasswall')
    bx(105.8,152.9,12.2,24.7,23.1,26.1,None,'red');flat('membrane',R(116.8,152.5,12.6,24.3),25.8);brim(105.8,152.9,12.2,24.7,.4,25.0,26.12,'redcap','red');flat('darkroof',R(106.2,116.8,12.6,24.3),25.);bx(116.5,116.9,12.6,24.3,25,26.1,'redcap','red')
    for a,b in((13.2,17.6),(19,23.6)):bx(107,116,a,b,25.,26.3,'louvre','metal')
    clutter(89,101,7,26,23.1,8);clutter(118,151,13.4,23.6,25.8,12);clutter(108,149,6,11.6,23.1,9);ahu(120,127,6.6,10.6,23.1,1.8,'metal',True,3)
    bx(157,160.4,24.4,32,3.7,4.1,'membrane','metal')
def residence():
    a,b=139,152.5;bx(a,b,-80,3.4,0,21.6,None,'w_exec');flat('membrane',R(a+.4,b-.4,-28,3),21.1);brim(a,b,-28,3.4,.4,21.1,21.65,'chimney','w_exec')
    bx(a+.3,b-.2,-80,-28,21.6,26.1,None,'red');brim(a+.3,b-.2,-80,-28,.45,23,26.12,'redcap','red')
    flat('membrane',R(a+.7,b-.6,-32.4,-28.4),25.5);bx(a+.7,b-.6,-32.8,-32.4,23,25.9,'whitecap','red');flat('darkroof',R(a+.7,b-.6,-56,-32.8),23.);bx(a+.7,b-.6,-56.4,-56,23,25.9,'whitecap','red')
    flat('membrane',R(a+.7,b-1.6,-79.5,-56.4),25.6);bx(b-1.6,b-.6,-79.5,-56.4,23,25.1,'darkroof','red')
    for v0,n in((-38.6,2),(-47.6,3)):                                                    # cooling towers
        bx(141.2,150.6,v0-.6,v0+n*2.5,23,25.,'metal','whitecap')
        for i in range(n):
            for u in(143.6,148.2):
                c=W(u,v0+i*2.5+.95);disc(c,1.12,25,26.3,None,'whitecap',24);disc(c,1.05,25,25.7,'darkmetal','darkmetal',24);disc(c,.3,25.7,25.95,'metal','metal',12)
                for k in range(3):
                    t=k*math.pi/3+.3;beam((c[0]-1.1*math.cos(t),c[1]-1.1*math.sin(t),26.25),(c[0]+1.1*math.cos(t),c[1]+1.1*math.sin(t),26.25),.07,.07,'whitecap')
    ahu(142,149.6,-54.6,-49.6,23,2.3,'metal',True,2);clutter(141,150.5,-26,1.5,21.1,9);clutter(141,149.5,-78,-58,25.6,7);hatch(146,-12,21.1,1.6);ahu(143,147,-22.6,-19.4,21.1,1.4,'metal',True,2)
    bx(b,154.6,-29.4,-24.6,0,26.8,'boxglass','glasswall');bx(138.2,139,-35,-32.6,0,24,'metal','metal')
def wyly():
    bx(130,139,-77.4,-42,0,14,None,'w_exec',n='red');flat('membrane',R(130.4,139,-77,-42.4),13.4);brim(130,139.2,-77.4,-42,.4,13.4,14.02,'chimney','w_exec')
    p=Polygon([W(*q) for q in[(152.5,-79),(155,-79),(155,-76),(158.6,-76),(158.6,-72),(161.6,-72),(161.6,-38),(152.5,-38)]]);prism(p,0,14,None,'w_exec');flat('membrane',p.buffer(-.4,join_style=2),13.4);rim(p,.4,13.4,14.02,'chimney','w_exec')
    bx(152.5,158,-32,-3,0,9.4,'membrane','w_exec');brim(152.5,158,-32,-3,.4,9.3,9.8,'chimney','w_exec');bx(130,139,-42,-39,0,8,'membrane','red')
    clutter(131,138,-75,-44,13.4,8);clutter(153.5,160,-70,-40,13.4,8);ahu(154,158.4,-60,-53,13.4,1.7,'metal',True,2);ahu(132,136.4,-66,-61,13.4,1.5,'metal',True,2)
def garage():
    p=Polygon([W(*q) for q in[(52.2,-77.6),(56,-77.6),(56,-81.6),(130,-81.6),(130,-44.4),(56,-45.4),(56,-49),(52.2,-49)]])
    prism(p,0,11.6,None,'w_brick');flat('deck',p,11.6);rim(p,.35,11.6,12.6,'chimney','w_brick')
    prism(R(52.2,130,-81.8,-81.2),9,12.7,'redcap','red')
    bx(114.4,119.9,-46.2,-43,0,14.6,'membrane','red');brim(114.4,119.9,-46.2,-43,.25,14.5,14.9,'redcap','red');bx(53,58.6,-80,-75.4,0,14.8,'membrane','red');brim(53,58.6,-80,-75.4,.25,14.7,15.1,'redcap','red')
    for u in(76,97,116):
        bx(u-.4,u+.4,-63.7,-62.9,11.6,12.4,'palepaver','concrete');c=W(u,-63.3);beam((*c,12.3),(*c,18.5),.14,.14,'metal')
        for d in(-1,1):beam((*c,18.4),(*W(u,-63.3+d*1.3),18.5),.2,.12,'metal')
    # ramp opening along the middle of the deck
    bx(84,110.5,-62.6,-62.3,11.6,12.5,'concrete','concrete');bx(84,110.5,-64.4,-64.1,11.6,12.5,'concrete','concrete')
STALLS=[]
def stalls():
    "bays on the deck: four rows, 2.6 m apart, 5.4 m deep; returns places for cars"
    for v,d,u0,u1 in((-80.9,1,60.4,127.5),(-57.,-1,84,127.5),(-55.6,1,60.4,127.5),(-46.4,-1,60.4,112.5),(-69.6,-1,62,127.5),(-68.4,1,62,82)):
        n=int((u1-u0)/2.62)
        for i in range(n+1):
            u=u0+i*2.62;a,b=(v,v+d*5.2);bx(u-.06,u+.06,min(a,b),max(a,b),11.6,11.612,'paintdeck','paintdeck')
            if i<n:STALLS.append((u+1.31,v+d*2.65,0 if d>0 else math.pi))
def grounds():
    "walls, planters, steps and benches"
    flat('plaza',R(-7.2,17.6,-62,-1.5),.139)
    st=lambda a,b,c,d,h:bx(a,b,c,d,0,h,'stonecap','stone')
    st(-12.4,-11.9,-57.8,-3.7,1.);st(-12.4,-4.4,-4.2,-3.7,1.);st(-12.4,-7,-58,-57.5,.8);st(-7.4,-7.1,-57.6,-4.2,.4);st(-11.6,-.6,-1.6,-1.1,.55)
    st(-12.4,-11.9,-83.6,-62,.95);st(-12.4,-.6,-84,-83.5,.95);st(-12.4,-8.8,-62.4,-61.9,.8)
    bx(16.8,51.2,44.2,44.7,0,.62,'stonecap','stone')
    for i in range(6):bx(-7.6+i*.42,-3.,4.4,17.2,0,.12+.12*i,'plaza','kerb')           # broad steps up to the entrance
    bx(-3.2,4.5,-1.5,36.5,0,.84,'plaza','stone')
    bx(-12.2,-10.6,14.8,17,0,1.1,'stonecap','stone')
    for u in(24,31,38,45):bx(u-1.2,u+1.2,43.4,43.95,.1,.55,'wood','darkmetal')
    for a,b,c,d in((66.6,70.6,24,40.6),):
        bx(a,b,c,d,0,.75,None,'stone');brim(a,b,c,d,.3,.4,.76,'palepaver','stone');flat('soil',R(a+.3,b-.3,c+.3,d-.3),.6);bx(b+.5,b+1.1,c,d,0,.5,'pyrglass','metal')
    bx(15.6,19.6,40.8,45.2,.1,.2,'soil','metal')
    rail([(-.2,36.6),(14,36.6)],.84)
def roofwork():
    pads([(44.6,-31),(44.6,11.6),(56.6,11.6)],28.);pads([(52.4,-31),(52.4,11.)],28.);drains([(48.6,-26),(48.6,-12),(48.6,1),(55.6,-26),(55.6,-5),(55.6,9)],28.)
    pads([(1.6,-64),(42,-64),(42,-51)],26.3);drains([(10,-53.6),(20,-53.6),(30,-53.6),(39.6,-57)],26.3);pads([(39.4,-46),(39.4,12.6)],26.05,.6)
    pads([(89.4,6.6),(103.6,6.6),(103.6,25.4)],23.1);pads([(104.2,10.6),(149.6,10.6)],23.1);drains([(93,12),(93,22),(99,17),(114,8.6),(131,8.6),(145,8.6)],23.1);pads([(119,18.4),(150,18.4)],25.8);drains([(124,15),(136,15),(147,21)],25.8)
    pads([(141,1),(141,-26.6)],21.1);drains([(148.4,-3),(148.4,-16)],21.1);pads([(141.6,-58),(141.6,-78)],25.6);drains([(146,-64),(146,-73)],25.6);pads([(132.4,-75.6),(132.4,-44)],13.4);drains([(136.4,-50),(136.4,-70)],13.4)
    pads([(1.6,-67.4),(33,-67.4)],9.2);drains([(28,-77),(12,-77.6)],9.2);drains([(94,31),(110,31),(126,31),(142,31)],9.6)
def build():
    for f in(roofwork,auditorium,canopy,garden,westwing,eastwing,southbar,link,kresge,blau,residence,wyly,garage,stalls,grounds):f()
