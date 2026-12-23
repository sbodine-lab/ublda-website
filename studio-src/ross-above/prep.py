"""Turns the Overture extracts (buildings, roads, walks, land cover) into data.json.
Run with a Python that has shapely:  python prep.py <folder with the extracts>
World frame: metres, origin 42.2729 N 83.7379 W, x east, y north."""
import json,math,random,sys,os
SRC=os.path.abspath(sys.argv[1]);sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));os.chdir(SRC)
from overture import L
from shapely.geometry import box,LineString,Point,Polygon,MultiPolygon
from shapely.ops import unary_union,substring
HERE=sys.path[0]
F=box(-222,-178,214,142);rnd=random.Random(7)
A=math.radians(1.05);W=lambda u,v:(u*math.cos(A)-v*math.sin(A),u*math.sin(A)+v*math.cos(A))
rect=lambda a,b,c,d:Polygon([W(a,c),W(b,c),W(b,d),W(a,d)])
polys=lambda g:[] if g.is_empty else [p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>.3]
out=lambda g:[[[[round(x,2),round(y,2)] for x,y in r.coords[:-1]] for r in [p.exterior,*p.interiors]] for p in polys(g)]
B=L('building');S=L('segment');U=L('land_use')
ROSS={59,74,80,81,83,84,85};SKIP=ROSS|{73,72}
HALF={'Tappan':5.3,'Hill':5.6,'Packard':5.8,'University':5.3,'Oakland':4.6,'Monroe':4.6}
roads=[];walks=[];drives=[];lines=[]
for i,e in enumerate(S):
    g=e['m']
    if e['subtype']!='road' or not g.intersects(F):continue
    c=e['class'];n=e.get('names') or ''
    if c in('residential','tertiary','secondary'):
        h=next((v for k,v in HALF.items() if k in n),4.6);roads.append(g.buffer(h,cap_style=2));lines.append(dict(i=i,name=n,h=h,c=[[round(x,2),round(y,2)] for x,y in g.intersection(F).coords] if g.intersection(F).geom_type=='LineString' else []))
    elif c=='service':drives.append(g.buffer(1.7 if i not in(110,) else 3,cap_style=2))
    else:walks.append((i,e,g))
road=unary_union(roads).buffer(5).buffer(-5).intersection(F)
bld={i:e['m'] for i,e in enumerate(B) if e['m'].intersects(F) and i not in SKIP}
ross=unary_union([B[i]['m'] for i in ROSS]);allb=unary_union([ross,*bld.values()])
park=unary_union([e['m'] for e in L('infrastructure') if e['class']=='parking' and e['m'].geom_type=='Polygon' and e['m'].intersects(F) and not (80<e['m'].centroid.x<100)])
drive=unary_union([*drives,park]).intersection(F).difference(road).difference(allb)
wide={131:1.0,203:1.0,214:1.0,125:.9,236:1.7,240:1.5,227:1.1,217:1.2,229:1.8,233:1.3,234:1.2,230:3.4,231:3.4}
walk=unary_union([g.buffer(wide.get(i,.95),cap_style=2,join_style=2) for i,e,g in walks if i not in(237,218,238,14,212,143,130)])
tap=[s for s in lines if 'Tappan' in s['name']]
# the wide Tappan walk on the Ross side runs from the kerb to x = -16.4
walk=unary_union([walk,rect(-3.2,58,44.4,52),rect(-3.2,15.6,40.5,46),Polygon([(-20.8,47),(-16.3,47),(-16.6,-60),(-16.2,-92),(-19.5,-97),(-21.5,-97)])])
walk=walk.buffer(1.2).buffer(-1.2).intersection(F).difference(road).difference(allb).difference(drive)
# paved ground round Ross, in the building frame
plaza=unary_union([rect(-16.6,4.5,-3.4,17.6),rect(-3.2,15.4,14,40.5),rect(-7.2,0,-62,-3.4),rect(-16.5,-7,-61.5,-58)])
north=unary_union([rect(15.4,57,34.3,38.4),rect(53,58,14,36),rect(55,64,-31,14)])
gravel=rect(15.6,51,38.4,44.2)
court=unary_union([rect(104.8,108,-30,5),rect(105,139,-43,-34)])
bed=unary_union([rect(-12,-7.2,-57.6,-4.2),rect(-12,-.6,-83.4,-62.2)])
plaza,north,gravel,court,bed=[g.difference(ross).difference(road) for g in(plaza,north,gravel,court,bed)]
for a in(north,gravel,court,bed):plaza=plaza.difference(a)
gravel=gravel.difference(north);walk=walk.difference(unary_union([plaza,north,gravel,court,bed]))
lawn=unary_union([e['m'].buffer(0) for e in U if e['class']=='grass' and e['m'].intersects(F)]+[rect(56,81.8,14.2,45),rect(-16.4,-3.4,17.8,45),rect(-16.4,-12.2,-92,-3.6),rect(108,139,-34,5),rect(46,130,-93,-80),rect(0,46,-93,-80)])
hard=unary_union([road,walk,plaza,north,gravel,court,bed,drive,allb]);lawn=lawn.intersection(F).difference(hard)
paved=unary_union([road,walk,plaza,north,court,drive])

# a front path from each house to the nearest walk, a terrace behind some, fences between gardens
paths=[];patio=[];fences=[]
from shapely.ops import nearest_points
for i,b in bld.items():
    if not 85<b.area<760 or i in(73,72,71):continue
    q=nearest_points(b,walk)
    if q[0].distance(q[1])<24:
        c=b.centroid;t=nearest_points(b.exterior if b.geom_type=='Polygon' else b,Point(q[1].x,q[1].y))[0];paths.append(LineString([t,q[1]]).buffer(.62,cap_style=2))
    r=b.minimum_rotated_rectangle;k=list(r.exterior.coords);far=max(zip(k,k[1:]),key=lambda e:LineString(e).distance(walk));m=LineString(far)
    if rnd.random()<.6:patio.append(m.interpolate(rnd.uniform(.3,.7),normalized=True).buffer(rnd.uniform(1.8,3),cap_style=3))
    if rnd.random()<.7 and m.length>6:
        d=(far[1][0]-far[0][0])/m.length,(far[1][1]-far[0][1])/m.length;n=(d[1],-d[0]) if not b.contains(Point(m.centroid.x+d[1],m.centroid.y-d[0])) else (-d[1],d[0]);o=rnd.uniform(7,11);A_=[(p[0]+n[0]*o,p[1]+n[1]*o) for p in far];f=LineString([(far[0][0]+n[0]*2,far[0][1]+n[1]*2),A_[0],A_[1]])
        if not f.intersects(unary_union([road,walk,drive,allb])):fences+=[[list(map(lambda v:round(v,2),u)),list(map(lambda v:round(v,2),v))] for u,v in zip(f.coords,f.coords[1:])]
walk=unary_union([walk,unary_union(paths).difference(unary_union([road,allb,drive]))]);patio=unary_union(patio).difference(unary_union([road,walk,allb,drive])).intersection(F)
lawn=lawn.difference(walk);paved=unary_union([paved,walk])

# trees: x, y, crown radius, height, kind
T=[]
def tree(x,y,r,h,k=None):T.append([round(x,1),round(y,1),round(r,2),round(h,1),k or rnd.choice('aabbccde')])
# read off the aerial photo
for x,y,r,h in[(-6.8,46.8,8.6,18),(-15.4,71,7.2,15),(-12.6,57,7.4,17),(3.6,55.6,6.2,14),(30.4,61.6,5.8,12),(19.6,58.4,4.6,9.5),(4.4,76.5,6,11),(8.2,63.5,4.6,10),(-9.6,82,5.2,11),(15.4,86.5,4.8,10),(36.6,70,3.4,10),(-4.7,64.5,4.8,10.5),(12.5,53.6,3.6,8),
 (97.2,56,6.4,14),(88,52.5,6.2,14),(76.5,55.8,5.4,13),(117.3,50.9,5.4,12),(81.4,66,5,12),(107,55.5,5.6,13),(127.5,54.5,5.6,12),(137.5,52,5.2,12),(148.5,55,5.4,12),(157,51.5,4.8,11),(75.8,46.8,3.8,8.5),(72,66,4.8,12),(66,60,5,11),(74,79,5,12),(67,74,4.6,11),(76,93,5,12),(68,90,4.8,12),(64,104,4.6,11),(75,106,5,12),
 (122.6,-22.5,8.6,17),(114.5,-28,4.8,11),(130.5,-8,4,9),(113,-6,3.4,8),
 (-38.6,42.5,5.4,12),(-38.5,19.5,5.6,13),(-37.4,-8.2,5.8,14),(-37,3,5.2,13),(-39.5,29.5,4.6,11),(-39.8,52.4,4.8,11),(-37.6,-20,5.4,13),(-38.4,-33,5.6,13),(-37.4,-46,5.2,13),(-38.6,-58.5,5.4,13),(-37.2,-70,5,12),(-38.8,-83,5.4,13)]:tree(x,y,r,h)
# young trees in the Tappan verge, the garden walk and the Hill Street verge
for x,y in[(-14.2,-9),(-14.1,-16.3),(-14.3,-24),(-14.1,-31.5),(-14.3,-39.5),(-14.1,-47),(-14.2,-54.6),(-14,-68),(-14.1,-76),(-14,-84)]:tree(x,y,1.5+rnd.random()*.5,4.6+rnd.random(),'y')
for u in(20.5,27.6,34.6,41.6,48.3):tree(*W(u,41.4),1.25+rnd.random()*.3,4+rnd.random(),'y')
for u in(4,13,22,31,41,50,61,72,83,94,105,116,127,138,149):tree(*W(u+rnd.uniform(-1,1),-88.6+rnd.uniform(-.8,.8)),2.6+rnd.random()*1.4,7.5+rnd.random()*2)
for y in(40,31,22,12,2,-9,-20,-31,-43,-55,-67,-79):tree(169.6 if y>-40 else 168.6,y+rnd.uniform(-1,1),3.4+rnd.random()*1.3,9.5+rnd.random()*3)
for u,v in[(66,38.5),(60,22),(78,28)]:tree(*W(u,v),2.2,6,'y')
own=box(-17,-94,164,47)
keep=unary_union([own,box(-30,40,60,50)])
SHED=unary_union([box(23.4,65,34.6,86),box(15.8,64.5,23.6,82)])
def fill(area,n,gap,rr,hh,crown=.55,soft=.75):
    x0,y0,x1,y1=area.bounds
    for _ in range(n):
        x,y=rnd.uniform(x0,x1),rnd.uniform(y0,y1);p=Point(x,y);r=rnd.uniform(*rr)
        if not area.contains(p) or keep.contains(p) or paved.intersects(p.buffer(1.1)) or allb.distance(p)<r*crown+.8 or SHED.intersects(p.buffer(r*.7)):continue
        if any(math.hypot(x-t[0],y-t[1])<(r+t[2])*soft*gap for t in T):continue
        tree(x,y,r,rnd.uniform(*hh)*(.6+.4*r/rr[1]))
strip=lambda pts,w:LineString(pts).buffer(w,cap_style=2)
# street trees first, then gardens
for pts,o in[([(-33.4,45),(-31.4,-95)],1.4),([(-33,112),(-33.5,58)],1.6),([(-21,112),(-20,58)],1.6)]:fill(strip(pts,o),500,1.05,(3.8,5.4),(11,15),.4)
for s in lines:
    if len(s['c'])<2:continue
    g=LineString(s['c'])
    for side in(1,-1):
        o=g.parallel_offset(s['h']+1.6,'left' if side>0 else 'right')
        if o.geom_type=='LineString' and o.length>12:fill(o.buffer(1.1,cap_style=2),240,1.12,(3.4,5.6),(10,15),.4)
fill(box(-220,-178,-31,46),5200,.98,(2.6,6),(7,16));fill(box(-10,-178,212,-104),3200,1,(2.6,6),(7,16));fill(box(-220,48,-31,140),1500,1.25,(3.4,6.4),(10,17));fill(box(-19,48,166,140),2200,.98,(2.8,5.6),(8,15));fill(box(168,-100,212,140),900,1.05,(3,5.6),(9,15))
# shrubs
SH=[]
for i,b in bld.items():
    for p in polys(b):
        r=p.exterior.buffer(.9).exterior;d=0
        while d<r.length:
            q=r.interpolate(d);d+=rnd.choice([.9,1.1,1.3,2.8,5])
            if not paved.intersects(q.buffer(.5)) and not allb.contains(q) and F.contains(q):SH.append([round(q.x,1),round(q.y,1),round(rnd.uniform(.5,1.1),2)])
for p in polys(bed):
    x0,y0,x1,y1=p.bounds
    for _ in range(int(p.area*1.9)):
        q=Point(rnd.uniform(x0,x1),rnd.uniform(y0,y1))
        if p.buffer(-.4).contains(q):SH.append([round(q.x,1),round(q.y,1),round(rnd.uniform(.35,.9),2)])
D=dict(road=out(road),drive=out(drive.simplify(.05)),walk=out(walk.simplify(.05)),plaza=out(plaza),north=out(north),gravel=out(gravel),court=out(court),bed=out(bed),lawn=out(lawn.simplify(.08)),patio=out(patio),fences=fences,lines=lines,
 buildings=[dict(i=i,h=float(B[i]['h']) if B[i].get('h') not in(None,'None') else None,fl=B[i].get('fl'),roof=B[i].get('roof'),name=B[i].get('name'),p=out(g)[0]) for i,g in bld.items() if polys(g)],trees=T,shrubs=SH,
 benches=[[round(e['m'].x,1),round(e['m'].y,1)] for e in L('infrastructure') if e['class']=='bench' and F.contains(e['m'])],
 racks=[out(e['m'])[0] for e in L('infrastructure') if e['class']=='bicycle_parking' and e['m'].geom_type=='Polygon' and F.contains(e['m'])],
 lots=out(park))
json.dump(D,open(HERE+'/data.json','w'),separators=(',',':'))
print({k:len(v) for k,v in D.items()});print([(s['i'],s['name'],s['h'],s['c'][0],s['c'][-1]) for s in lines if s['c']])
import PIL.Image as I,PIL.ImageDraw as Dr
im=I.new('RGB',(1900,1325),'#6d8a4a');d=Dr.Draw(im);P=lambda c:((c[0]+190)*5,(115-c[1])*5)
for k,c in dict(lawn='#8fc060',road='#555',drive='#888',walk='#ddd',plaza='#99a',north='#aab',gravel='#ca9',court='#bbb',bed='#532').items():
    for p in D[k]:
        d.polygon([P(q) for q in p[0]],fill=c)
        for h in p[1:]:d.polygon([P(q) for q in h],fill='#6d8a4a')
for b in D['buildings']:d.polygon([P(q) for q in b['p'][0]],fill='#c96')
for p in polys(ross):d.polygon([P(q) for q in p.exterior.coords],fill='#e63')
for x,y,r,h,k in T:a,b=P((x,y));d.ellipse((a-r*5,b-r*5,a+r*5,b+r*5),outline='#040',width=2)
im.save(SRC+'/layout.png')
