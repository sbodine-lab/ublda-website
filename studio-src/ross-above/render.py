"""Builds the scene and renders it.
python render.py nadir|photo <width> <samples> <out.exr> [threads] [x0 x1 y0 y1 as fractions]
needs bpy 5.1, numpy, shapely and pillow. Order: prep.py (footprints to data.json), render.py, grade.py, ways.py.
COVER=1 writes a mask of everything taller than 2.3 m, so moving cars can pass under the trees.
The picture on the page: render.py nadir 3840 40 final.exr 3, then grade.py final.exr above.png"""
import sys,os,math,json,time
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
import bpy,numpy as np
from mathutils import Matrix
A=sys.argv[1:];view,width,spp,out=A[0],int(A[1]),int(A[2]),A[3];th=int(A[4]) if len(A)>4 else 2;T0=time.time()
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
import geo,ross,place,trees,cars
from mats import X,nd,put,op,vec,xyz,step,noise,mix,mul
ross.build();place.build();geo.flush()
cT=bpy.data.collections.new('trees');cC=bpy.data.collections.new('cars');S.collection.children.link(cT);S.collection.children.link(cC)
if os.environ.get('NOTREES')!='1':trees.plant(place.D,cT)
cars.park(cC,place.LINES,place.road,place.drive,place.D)
json.dump(cars.ways(place.LINES),open(os.path.join(os.path.dirname(os.path.abspath(out)),'lanes.json'),'w'))
# sun in the west, 38 degrees up; the photo was taken in the evening from the same side
el,az=math.radians(38),math.radians(270);d=np.array([math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),math.sin(el)])
if view=='photo':
    el,az=math.radians(27),math.radians(262);d=np.array([math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),math.sin(el)])
from mathutils import Vector
L=bpy.data.lights.new('sun','SUN');L.energy=4.9;L.angle=math.radians(.6);L.color=(1.,.93,.82);o=bpy.data.objects.new('sun',L);o.rotation_euler=Vector(d).to_track_quat('Z','Y').to_euler();S.collection.objects.link(o)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;X.nt=w.node_tree;X.nt.nodes.clear();v=X(nd('NewGeometry').outputs['Incoming']);x,y,z=xyz(X(nd('TexCoord').outputs['Generated']))
c=mix((.62,.74,.92),(.20,.38,.80),step(z,0.,.75));q=vec(x/(z+.12),y/(z+.12),0);cl=step(noise(q,1.6,6,.6,.3),.50,.72);c=mix(c,(.92,.94,.97),cl*.55);b=nd('Background');put(b.inputs[0],c);b.inputs[1].default_value=1.1;X.nt.links.new(b.outputs[0],nd('OutputWorld').inputs[0])
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co;cam.clip_end=3000;cam.sensor_width=36;cam.sensor_fit='HORIZONTAL';r=S.render
if view=='nadir':
    r.resolution_x,r.resolution_y=width,round(width*2678/3840);cam.lens=36;cam.shift_x=25/380;cam.shift_y=-27.5/380;co.location=(-25,10,380)
else:
    b=json.load(open(os.path.join(HERE,'camera.json')));p=b['cam'];ya,pi_,ro=[math.radians(a) for a in p[3:6]] if abs(p[3])>7 else p[3:6]
    M3=np.array(b['R']);r.resolution_x,r.resolution_y=width,round(width*573/755);cam.lens=36*p[6]/755;cam.shift_x=-(p[7]-377.5)/755;cam.shift_y=(p[8]-286.5)/755
    m=Matrix((( *M3[0],0),(*(-M3[1]),0),(*(-M3[2]),0),(0,0,0,1))).transposed();m=m.to_4x4();m.translation=p[:3];co.matrix_world=m
S.render.engine='CYCLES';k=S.cycles;k.device='CPU';k.samples=spp;k.use_adaptive_sampling=True;k.adaptive_threshold=.012;k.use_denoising=True;k.denoiser='OPENIMAGEDENOISE';k.max_bounces=6;k.diffuse_bounces=3;k.glossy_bounces=2;k.transmission_bounces=3;k.transparent_max_bounces=8;k.caustics_reflective=False;k.caustics_refractive=False;k.sample_clamp_indirect=4
if hasattr(k,'use_light_tree'):k.use_light_tree=False
r.threads_mode='FIXED';r.threads=th;r.use_persistent_data=False;r.image_settings.file_format='OPEN_EXR';r.image_settings.color_depth='16';r.image_settings.color_mode='RGB';S.view_settings.view_transform='Raw' if False else 'Standard';r.filepath=os.path.abspath(out)
if len(A)>8:r.use_border=True;r.use_crop_to_border=True;r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=map(float,A[5:9])
if os.environ.get('COVER')=='1':                                                       # white where a tree, lamp or building stands over the ground
    m=bpy.data.materials.new('cover');m.use_nodes=True;X.nt=m.node_tree;X.nt.nodes.clear();z=xyz(X(nd('NewGeometry').outputs['Position']))[2];e=nd('Emission');h=step(z,2.1,2.5);put(e.inputs[0],vec(h,h,h));X.nt.links.new(e.outputs[0],nd('OutputMaterial').inputs[0])
    S.view_layers[0].material_override=m;S.world=None;k.use_denoising=False;k.use_adaptive_sampling=False;k.max_bounces=0;L.energy=0
print('built',round(time.time()-T0,1),'s',len(bpy.data.objects),'objects',flush=True)
if os.environ.get('BLEND'):bpy.ops.wm.save_as_mainfile(filepath=os.environ['BLEND'],compress=True)
bpy.ops.render.render(write_still=True);print('done',round(time.time()-T0,1),flush=True)
