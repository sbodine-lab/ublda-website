"""Mesh helpers. Faces are gathered per material and become one object each."""
import bpy,math,numpy as np
from collections import defaultdict
from shapely.geometry import Polygon,box
from shapely.ops import triangulate,unary_union
from shapely import constrained_delaunay_triangles
from mats import M,TH
F=defaultdict(lambda:([],[],[]))   # material -> verts, faces, uvs
C,S=math.cos(TH),math.sin(TH)
W=lambda u,v:(u*C-v*S,u*S+v*C)
def face(m,vs,uv=None):
    V,P,U=F[m];n=len(V);V.extend(vs);P.append(range(n,n+len(vs)));U.extend(uv or [(v[0],v[1]) for v in vs])
def wall(m,a,b,z0,z1,s=0):
    "vertical quad from a to b, outside on the right hand when walking a to b"
    L=math.dist(a,b);face(m,[(*a,z0),(*b,z0),(*b,z1),(*a,z1)],[(s,z0),(s+L,z0),(s+L,z1),(s,z1)]);return s+L
def flat(m,poly,z):
    "poly: shapely polygon, may have holes"
    for p in getattr(poly,'geoms',[poly]):
        if p.is_empty or p.geom_type!='Polygon':continue
        if not p.interiors and len(p.exterior.coords)<=5:
            q=list(p.exterior.coords)[:-1];q=q if p.exterior.is_ccw else q[::-1];face(m,[(x,y,z) for x,y,*_ in q]);continue
        for t in constrained_delaunay_triangles(p).geoms:
            q=list(t.exterior.coords)[:-1];q=q if t.exterior.is_ccw else q[::-1];face(m,[(x,y,z) for x,y,*_ in q])
def prism(poly,z0,z1,top,side,inner=None):
    for p in getattr(poly,'geoms',[poly]):
        if p.is_empty or p.geom_type!='Polygon':continue
        if top:flat(top,p,z1)
        ext=list(p.exterior.coords)[:-1];ext=ext if p.exterior.is_ccw else ext[::-1]
        hs=[(lambda q,r:q[::-1] if r.is_ccw else q)(list(r.coords)[:-1],r) for r in p.interiors]
        for k,q in enumerate([ext,*hs]):
            s=0;m=inner if k and inner else side
            if m:
                for a,b in zip(q,q[1:]+q[:1]):s=wall(m(a,b) if callable(m) else m,a[:2],b[:2],z0,z1,s)
R=lambda a,b,c,d:Polygon([W(a,c),W(b,c),W(b,d),W(a,d)])
def bx(u0,u1,v0,v1,z0,z1,top,side,**k):
    "box in the building frame; k may name another material for the walls n,s,e,w"
    p=[W(u0,v0),W(u1,v0),W(u1,v1),W(u0,v1)];names='senw'
    if top:face(top,[(*q,z1) for q in p])
    for i in range(4):
        m=k.get(names[i],side)
        if m:wall(m,p[i],p[(i+1)%4],z0,z1)
def rim(poly,t,z0,z1,cap,side,inner=None):
    "parapet: ring of width t inside poly"
    i=poly.buffer(-t,join_style=2);prism(poly.difference(i),z0,z1,cap,side,inner)
def brim(u0,u1,v0,v1,t,z0,z1,cap,side,inner=None):rim(R(u0,u1,v0,v1),t,z0,z1,cap,side,inner)
def beam(a,b,w,h,m):
    "square bar between two 3D points"
    a,b=np.array(a,float),np.array(b,float);d=b-a;L=np.linalg.norm(d);d/=L;up=np.array([0,0,1.]) if abs(d[2])<.95 else np.array([1.,0,0]);x=np.cross(d,up);x/=np.linalg.norm(x);y=np.cross(x,d)
    q=[x*w/2+y*h/2,-x*w/2+y*h/2,-x*w/2-y*h/2,x*w/2-y*h/2]
    for i in range(4):
        j=(i+1)%4;face(m,[tuple(a+q[i]),tuple(a+q[j]),tuple(b+q[j]),tuple(b+q[i])])
    face(m,[tuple(a+k) for k in q[::-1]]);face(m,[tuple(b+k) for k in q])
def disc(c,r,z0,z1,top,side,n=20):
    p=[(c[0]+r*math.cos(i*2*math.pi/n),c[1]+r*math.sin(i*2*math.pi/n)) for i in range(n)]
    if top:face(top,[(*q,z1) for q in p])
    for i in range(n):wall(side,p[i],p[(i+1)%n],z0,z1)
def flush():
    o=[]
    for m,(V,P,U) in F.items():
        me=bpy.data.meshes.new(m);nl=len(V);st=np.cumsum([0]+[len(p) for p in P])[:-1]
        me.vertices.add(nl);me.vertices.foreach_set('co',np.array(V,np.float32).ravel());me.loops.add(nl);me.loops.foreach_set('vertex_index',np.arange(nl,dtype=np.int32))
        me.polygons.add(len(P));me.polygons.foreach_set('loop_start',st.astype(np.int32));l=me.uv_layers.new(name='UVMap');l.data.foreach_set('uv',np.array(U,np.float32).ravel())
        me.materials.append(M(m));me.update(calc_edges=True);ob=bpy.data.objects.new(m,me);bpy.context.collection.objects.link(ob);o.append(ob)
    F.clear();return o
# roofs over arbitrary right-angled footprints
def local(poly):
    r=poly.minimum_rotated_rectangle;c=list(r.exterior.coords);e=max(zip(c,c[1:]),key=lambda s:math.dist(*s));a=math.atan2(e[1][1]-e[0][1],e[1][0]-e[0][0]);a=(a+math.pi/4)%(math.pi/2)-math.pi/4
    from shapely.affinity import rotate
    return a,rotate(poly,-math.degrees(a),origin=(0,0)),(lambda x,y,ca=math.cos(a),sa=math.sin(a):(x*ca-y*sa,x*sa+y*ca))
def cover(p,least=2.2,maxn=6):
    "largest rectangles that together cover a right-angled polygon"
    q=p.buffer(.02,join_style=2)
    def uniq(v):
        o=[]
        for x in sorted(v):
            if not o or x-o[-1]>.45:o.append(x)
        return o
    c=p.simplify(.3).exterior.coords;xs=uniq([a[0] for a in c]);ys=uniq([a[1] for a in c]);rs=[]
    if len(xs)>40 or len(ys)>40:return [p.bounds]
    g=np.array([[q.intersection(box(a,e,b,f)).area>.93*(b-a)*(f-e) for e,f in zip(ys,ys[1:])] for a,b in zip(xs,xs[1:])],int);I=np.zeros((len(xs),len(ys)),int);I[1:,1:]=g.cumsum(0).cumsum(1)
    for i in range(len(xs)):
        for k in range(i+1,len(xs)):
            for j in range(len(ys)):
                for l in range(j+1,len(ys)):
                    if xs[k]-xs[i]>=least and ys[l]-ys[j]>=least and I[k,l]-I[i,l]-I[k,j]+I[i,j]==(k-i)*(l-j):rs.append(box(xs[i],ys[j],xs[k],ys[l]))
    rs=sorted(rs,key=lambda r:-r.area)[:400]
    out=[];left=p
    while rs and len(out)<maxn:
        r=max(rs,key=lambda r:r.intersection(left).area+.02*r.area)
        if r.intersection(left).area<max(3,.03*p.area):break
        out.append(r.bounds);left=left.difference(r)
    return out or [p.bounds]
def pitched(m,b,z,s,tf,kind='gable',eave=.45,gablewall=None,axis=None,cap=None):
    "one gable or hip roof over bounds b in the local frame; returns ridge height"
    x0,y0,x1,y1=b;x=axis!='y' if axis else (x1-x0)>=(y1-y0);h=((y1-y0) if x else (x1-x0))/2;H=h*s;e=eave;ze=z-e*s
    T=lambda p:(*tf(p[0],p[1]),p[2]);G=lambda p,q:T((p,q,0)) 
    def P(l,w,zz):return (l,w,zz) if x else (w,l,zz)
    a0,a1,c0,c1=(x0,x1,y0,y1) if x else (y0,y1,x0,x1);mid=(c0+c1)/2;sl=math.hypot(1,s);i=min(h,(a1-a0)/2) if kind=='hip' else 0
    r0,r1=(a0+i,a1-i) if kind=='hip' else (a0-e*.7,a1+e*.7);l0,l1=(a0-e,a1+e) if kind=='hip' else (r0,r1);flip=not x
    def put(vs,uvs,mm=m):
        vs=[T(P(*v)) for v in vs]
        if flip:vs=vs[::-1];uvs=uvs[::-1]
        face(mm,vs,uvs)
    d=(h+e)*sl
    put([(l0,c0-e,ze),(l1,c0-e,ze),(r1,mid,z+H),(r0,mid,z+H)],[(l0,0),(l1,0),(r1,d),(r0,d)])
    put([(l1,c1+e,ze),(l0,c1+e,ze),(r0,mid,z+H),(r1,mid,z+H)],[(l1,0),(l0,0),(r0,d),(r1,d)])
    if kind=='hip':
        put([(l0,c1+e,ze),(l0,c0-e,ze),(r0,mid,z+H)],[(c1+e,0),(c0-e,0),(mid,d)]);put([(l1,c0-e,ze),(l1,c1+e,ze),(r1,mid,z+H)],[(c0-e,0),(c1+e,0),(mid,d)])
    elif gablewall:
        put([(a0,c1,z),(a0,c0,z),(a0,mid,z+H)],[(c1,0),(c0,0),(mid,H)],gablewall);put([(a1,c0,z),(a1,c1,z),(a1,mid,z+H)],[(c0,0),(c1,0),(mid,H)],gablewall)
    if cap:
        beam(T(P(r0,mid,z+H+.02)),T(P(r1,mid,z+H+.02)),.34,.09,cap)
        if kind=='hip':
            for l,r in((l0,r0),(l1,r1)):
                for c in(c0-e,c1+e):beam(T(P(l,c,ze+.03)),T(P(r,mid,z+H+.02)),.26,.07,cap)
    return z+H
