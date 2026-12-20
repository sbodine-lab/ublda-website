"""Scene A, "The wall falls" (3.5 s, 84 frames @ 24 fps, 1920x1080).

A wall of matte cream stone bricks fills frame. Warm light leaks through its seams; on frame 24
two hidden kinematic rams hit it from behind and it collapses toward camera (Bullet rigid body,
bricks start deactivated so the wall stands perfectly still until the hit). Warm backlight pours
through the gap into volumetric haze, revealing deep navy space with a low gold horizon. Dust
drifts in the light; the camera pushes in through the hole.

  blender -b -P scene_a_wall.py -- --stills 1,30,60 --samples 16 --out DIR
  blender -b -P scene_a_wall.py -- --anim --samples 64 --out DIR

Key hits: rams touch the wall on frame 24 (first bricks move on 24/25); gap fully open ~frame 40.
"""
import bpy, math, os, random, sys
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

FRAMES = 84
HIT = 24
OUT = arg("--out", "/tmp/scene_a")
SAMPLES = arg("--samples", 64)
sc = reset(FRAMES, SAMPLES)
sc.eevee.volumetric_start, sc.eevee.volumetric_end = 0.5, 60
random.seed(7)

# ---------------------------------------------------------------- world, haze
world(sc, DEEP, strength=0.7)
# haze only on the camera side of the wall so the space behind stays clean navy
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -1.4, 4))
haze = bpy.context.active_object
haze.scale = (26, 3.4, 8)
hm = bpy.data.materials.new("haze")
hm.use_nodes = True
hmn = hm.node_tree
hmn.nodes.remove(hmn.nodes["Principled BSDF"])
vp = hmn.nodes.new("ShaderNodeVolumePrincipled")
vp.inputs["Density"].default_value = float(arg("--haze", 0.003))
vp.inputs["Anisotropy"].default_value = 0.45
vp.inputs["Color"].default_value = (0.8, 0.86, 0.95, 1)
hmn.links.new(vp.outputs[0], hmn.nodes["Material Output"].inputs["Volume"])
haze.data.materials.append(hm)

# ---------------------------------------------------------------- materials
stone = bpy.data.materials.new("stone")
stone.use_nodes = True
nt = stone.node_tree
b = nt.nodes["Principled BSDF"]
b.inputs["Roughness"].default_value = 0.88
b.inputs["Specular IOR Level"].default_value = 0.35
oi = nt.nodes.new("ShaderNodeObjectInfo")
ramp = nt.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].color = (*srgb("d9d1c1"), 1)
ramp.color_ramp.elements[1].color = (*srgb("f1ebdf"), 1)
noise = nt.nodes.new("ShaderNodeTexNoise")
noise.inputs["Scale"].default_value = 9
noise.inputs["Detail"].default_value = 12
mixc = nt.nodes.new("ShaderNodeMix")
mixc.data_type = "RGBA"
mixc.blend_type = "MULTIPLY"
mixc.inputs["Factor"].default_value = 0.18
nt.links.new(oi.outputs["Random"], ramp.inputs["Fac"])
nt.links.new(ramp.outputs["Color"], mixc.inputs[6])
nt.links.new(noise.outputs["Color"], mixc.inputs[7])
nt.links.new(mixc.outputs[2], b.inputs["Base Color"])
fine = nt.nodes.new("ShaderNodeTexNoise")
fine.inputs["Scale"].default_value = 140
fine.inputs["Detail"].default_value = 14
fine.inputs["Roughness"].default_value = 0.7
bp = nt.nodes.new("ShaderNodeBump")
bp.inputs["Strength"].default_value = 0.35
bp.inputs["Distance"].default_value = 0.004
nt.links.new(fine.outputs["Fac"], bp.inputs["Height"])
nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])

floor_m = mat("floor", srgb("0b2238"), rough=0.42, bump=0.08, bump_scale=30)
ram_m = mat("ram", (0, 0, 0))

# ---------------------------------------------------------------- floor + horizon
bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 60, 0))
fl = bpy.context.active_object
fl.data.materials.append(floor_m)

hz = bpy.data.materials.new("horizon")
hz.use_nodes = True
hn = hz.node_tree
em = hn.nodes.new("ShaderNodeEmission")
em.inputs["Color"].default_value = (1.0, 0.6, 0.26, 1)
geo_h = hn.nodes.new("ShaderNodeTexCoord")
sep = hn.nodes.new("ShaderNodeSeparateXYZ")
hn.links.new(geo_h.outputs["UV"], sep.inputs[0])
fall = hn.nodes.new("ShaderNodeMapRange")       # 1 at the floor, 0 at 3.5 m
fall.inputs["From Min"].default_value = 0.0
fall.inputs["From Min"].default_value = 0.5
fall.inputs["From Max"].default_value = 0.9
fall.inputs["To Min"].default_value = 1.0
fall.inputs["To Max"].default_value = 0.0
fall.interpolation_type = "SMOOTHERSTEP"
hn.links.new(sep.outputs["Y"], fall.inputs["Value"])
sq = hn.nodes.new("ShaderNodeMath"); sq.operation = "POWER"; sq.inputs[1].default_value = 2.0
hn.links.new(fall.outputs["Result"], sq.inputs[0])
st = hn.nodes.new("ShaderNodeMath"); st.operation = "MULTIPLY"; st.inputs[1].default_value = float(arg("--horizon", 6.0))
hn.links.new(sq.outputs[0], st.inputs[0])
hn.links.new(st.outputs[0], em.inputs["Strength"])
trh = hn.nodes.new("ShaderNodeBsdfTransparent")
ad_ = hn.nodes.new("ShaderNodeMixShader")
hn.links.new(sq.outputs[0], ad_.inputs[0])
hn.links.new(trh.outputs[0], ad_.inputs[1]); hn.links.new(em.outputs[0], ad_.inputs[2])
hn.links.new(ad_.outputs[0], hn.nodes["Material Output"].inputs["Surface"])
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 80, 0.0))
hp = bpy.context.active_object
hp.scale = (220, 12, 1)
hp.rotation_euler = (math.radians(90), 0, 0)
hp.data.materials.append(hz)
hp.hide_render = True  # kept for reference; the warm pool carries the gold instead

# ---------------------------------------------------------------- the wall
BW, BH, BD, GAP = 0.52, 0.22, 0.26, 0.008
COLS, ROWS = 22, 27
WALL_Y = 0.0
bricks = []
proto = bpy.data.meshes.new("brick")
import bmesh
bm = bmesh.new()
bmesh.ops.create_cube(bm, size=1.0)
bm.to_mesh(proto)
bm.free()
for r in range(ROWS):
    off = (BW + GAP) / 2 if r % 2 else 0.0
    for c in range(COLS + 1):
        x = (c - COLS / 2) * (BW + GAP) + off
        if abs(x) > (COLS / 2) * (BW + GAP) + 0.01:
            continue
        o = link(bpy.data.objects.new(f"b{r}_{c}", proto))
        o.scale = (BW, BD, BH)
        o.location = (x + random.uniform(-0.003, 0.003), WALL_Y + random.uniform(-0.006, 0.006), BH / 2 + r * BH)
        o.rotation_euler = (0, 0, random.uniform(-0.004, 0.004))
        bv = o.modifiers.new("bev", "BEVEL")
        bv.width, bv.segments = 0.012, 2
        bv.affect = "EDGES"
        bricks.append(o)
proto.materials.append(stone)
for o in bricks:
    o.select_set(True)
bpy.context.view_layer.objects.active = bricks[0]
bpy.ops.rigidbody.world_add()
rbw = sc.rigidbody_world
rbw.substeps_per_frame = 20
rbw.solver_iterations = 30
rbw.point_cache.frame_start, rbw.point_cache.frame_end = 1, FRAMES
bpy.ops.rigidbody.objects_add(type="ACTIVE")
for o in bricks:
    rb = o.rigid_body
    rb.collision_shape = "BOX"
    rb.mass = 18
    rb.friction = 0.7
    rb.restitution = 0.08
    rb.use_margin = True
    rb.collision_margin = 0.0
    rb.use_deactivation = True
    rb.use_start_deactivated = True
    rb.linear_damping = 0.05
    rb.angular_damping = 0.1
    o.select_set(False)

# floor as passive collider
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
fc = bpy.context.active_object
fc.hide_render = True
fc.hide_viewport = False
bpy.ops.rigidbody.object_add(type="PASSIVE")
fc.rigid_body.friction = 0.8
fc.rigid_body.collision_margin = 0.0

# rams: hidden kinematic spheres that punch through from behind
def ram(x, z, r, t0, speed):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, WALL_Y + BD / 2 + r + 0.02, z), segments=24, ring_count=12)
    o = bpy.context.active_object
    o.hide_render = True
    bpy.ops.rigidbody.object_add(type="ACTIVE")
    o.rigid_body.kinematic = True
    o.rigid_body.collision_shape = "SPHERE"
    o.rigid_body.mass = 500
    o.rigid_body.collision_margin = 0.0
    start = o.location.copy()
    key(o, "location", 1, start)
    key(o, "location", t0, start, interp="LINEAR")
    end = start + Vector((0, -speed * 12, -0.2))
    key(o, "location", t0 + 12, end, interp="LINEAR")
    return o

ram(-0.2, 2.5, 1.15, HIT - 1, 0.42)
ram(0.9, 1.4, 0.9, HIT + 2, 0.34)
ram(-1.2, 3.6, 0.75, HIT + 4, 0.3)

# ---------------------------------------------------------------- lights
# front: soft low-key cream wash from upper left
k1 = area_light("key", (-9.5, -2.2, 4.2), (0, 0, 2.0), 2600, 1.6, color=(1.0, 0.91, 0.8))
k2 = area_light("top", (0, -5, 9), (0, 0, 2), 260, 6, color=(0.85, 0.9, 1.0))
k3 = area_light("fillR", (7, -6, 1.5), (0, 0, 2), 60, 6, color=(0.6, 0.72, 1.0))
for k in (k1, k2, k3):
    k.data.volume_factor = 0.0
# behind: the warm light that pours through
back = area_light("back", (0.2, 5.0, 2.6), (0, -6, 2.2), 2000, 2.6, color=WARM, spread=60)
back.visible_camera = False
back.data.volume_factor = 0.3
sunb = bpy.data.materials.new("sunball")
sunb.use_nodes = True
sbn = sunb.node_tree
sbe = sbn.nodes.new("ShaderNodeEmission")
sbe.inputs["Color"].default_value = (1.0, 0.62, 0.28, 1)
sbe.inputs["Strength"].default_value = 4
sbn.links.new(sbe.outputs[0], sbn.nodes["Material Output"].inputs["Surface"])
bpy.ops.mesh.primitive_uv_sphere_add(radius=3.2, location=(0.4, 78, 1.2))
bpy.context.active_object.data.materials.append(sunb)
bpy.context.active_object.hide_render = True
bk2 = spot_light("backspot", (0.3, 30, 2.2), (0, -6, 2.0), 90000, 14, color=(1.0, 0.62, 0.3), radius=0.6, blend=0.8)
bk2.data.volume_factor = 0.6
# brightness ramps a little as the wall opens
for l, e0, e1 in ((back, 600, 1600), (bk2, 60000, 140000)):
    key(l.data, "energy", HIT, e0)
    key(l.data, "energy", HIT + 18, e1)

# ---------------------------------------------------------------- dust
def dust_mat():
    m = bpy.data.materials.new("dust")
    m.use_nodes = True
    n = m.node_tree
    e = n.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = (1.0, 0.85, 0.65, 1)
    e.inputs["Strength"].default_value = 3.0
    n.links.new(e.outputs[0], n.nodes["Material Output"].inputs["Surface"])
    return m

bpy.ops.mesh.primitive_ico_sphere_add(radius=1, subdivisions=1, location=(0, 0, -50))
mote = bpy.context.active_object
mote.data.materials.append(dust_mat())
mote.hide_render = True

def dust(name, loc, scale, count, start, end, vel, life, size, grav):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    e = bpy.context.active_object
    e.name = name
    e.scale = scale
    e.hide_render = True
    ps = e.modifiers.new(name, "PARTICLE_SYSTEM").particle_system
    s = ps.settings
    s.count = count
    s.frame_start, s.frame_end = start, end
    s.lifetime = life
    s.lifetime_random = 0.4
    s.emit_from = "VOLUME"
    s.normal_factor = 0
    s.object_align_factor = vel
    s.factor_random = 0.35
    s.brownian_factor = 0.05
    s.effector_weights.gravity = grav
    s.render_type = "OBJECT"
    s.instance_object = mote
    s.particle_size = size
    s.size_random = 0.7
    s.use_rotations = False
    s.show_unborn = False
    s.use_dead = False
    return e

dust("ambient", (0, -3.0, 2.4), (9, 6, 4.5), 700, -200, -199, (0, 0, 0.004), 600, 0.006, 0.0)
dust("burst", (0, -0.4, 2.4), (3.6, 0.6, 3.6), 2600, HIT + 1, HIT + 16, (0, -1.6, 0.35), 200, 0.008, 0.04)

# ---------------------------------------------------------------- camera
cam = camera(lens=30, fstop=2.2)
tgt = empty("camtgt", (0, 0, 2.5))
track(cam, tgt)
key(cam, "location", 1, Vector((0.35, -8.6, 2.05)))
key(cam, "location", HIT, Vector((0.25, -7.9, 2.1)), interp="BEZIER")
key(cam, "location", FRAMES, Vector((0.0, -4.4, 2.35)), interp="BEZIER")
key(tgt, "location", 1, Vector((0, 0, 2.45)))
key(tgt, "location", FRAMES, Vector((0, 8, 1.4)))
key(cam.data.dof, "focus_distance", 1, 8.6)
key(cam.data.dof, "focus_distance", HIT + 6, 7.4)
key(cam.data.dof, "focus_distance", FRAMES, 9.0)
# small impact jolt
ad = cam.animation_data
key(cam, "rotation_euler", 1, (0, 0, 0))
cam.constraints[0].influence = 1.0
cam.delta_rotation_euler = (0, 0, 0)
for f, d in ((HIT, 0.0), (HIT + 2, 0.006), (HIT + 4, -0.004), (HIT + 7, 0.002), (HIT + 11, 0.0)):
    cam.delta_rotation_euler = (d, -d * 0.6, d * 0.3)
    cam.keyframe_insert("delta_rotation_euler", frame=f)

compositor(sc, bloom=0.45, threshold=1.0, dispersion=0.006, vignette=0.3)

# ---------------------------------------------------------------- simulate, then render
def sim_to(f):
    for i in range(1, f + 1):
        sc.frame_set(i)

if "--blend" in argv:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "scene_a.blend"))
if "--stills" in argv:
    frames = [int(x) for x in arg("--stills", "1").split(",")]
    os.makedirs(OUT, exist_ok=True)
    sim_to(max(frames))
    for f in frames:
        sc.frame_set(f)
        sc.render.filepath = os.path.join(OUT, f"a_{f:03d}.png")
        bpy.ops.render.render(write_still=True)
if "--anim" in argv:
    sim_to(FRAMES)
    sc.frame_set(1)
    render_anim(sc, OUT)
