"""Scene B, "One in six" (4 s, 96 frames @ 24 fps, 1920x1080).

A field of 1,200 simple figures (tapered body, shoulders, head) stands on a dark navy reflective
floor. We open at eye level among them, framed on one gold figure at frame center; a ripple
travels out from that figure and every sixth figure (exactly 200 of 1,200, spread evenly at
random) lights warm gold as the front passes. The camera cranes up and back to reveal the whole
field, and the cream serif "1 in 6" drops in and lands in 3D space above the field with a small
overshoot, then holds.

All figures are one mesh with two point attributes: "d" (distance from the ripple origin) and
"lit" (1 for every sixth figure). The material compares "d" to an animated radius, so the ripple
costs nothing to render.

  blender -b -P scene_b_one_in_six.py -- --stills 1,40,96 --samples 16 --out DIR
  blender -b -P scene_b_one_in_six.py -- --anim --samples 64 --out DIR

Key hits: ripple starts frame 12; text starts falling frame 60, lands (first contact) frame 68,
settles frame 74, holds stable 74 to 96.
"""
import bpy, bmesh, math, os, random, sys
import numpy as np
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

FRAMES = 96
RIPPLE = 12
T_FALL, T_LAND, T_SET = 60, 68, 74
OUT = arg("--out", "/tmp/scene_b")
SAMPLES = arg("--samples", 64)
sc = reset(FRAMES, SAMPLES)
random.seed(11)
world(sc, srgb("040f1d"), strength=1.0)

# ---------------------------------------------------------------- one figure
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=0.21, radius2=0.165, depth=1.0,
                      matrix=Matrix.Translation((0, 0, 0.5)))
bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=0.165,
                          matrix=Matrix.Translation((0, 0, 1.0)) @ Matrix.Diagonal((1, 1, 0.62, 1)))
bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=0.125,
                          matrix=Matrix.Translation((0, 0, 1.39)))
fv = np.array([v.co[:] for v in bm.verts], dtype=np.float32)
ff = [[v.index for v in f.verts] for f in bm.faces]
bm.free()

# ---------------------------------------------------------------- the field
NX, NY, SP = 40, 31, 1.25
ORIGIN = Vector((0.0, -11.0))
pts = []
for j in range(NY):
    for i in range(NX):
        x = (i - (NX - 1) / 2) * SP + (SP / 2 if j % 2 else 0) + random.uniform(-0.18, 0.18)
        y = (j - (NY - 1) / 2) * SP * 0.9 + random.uniform(-0.15, 0.15)
        pts.append([x, y])
pts = np.array(pts)
# snap the nearest figure onto the ripple origin
k0 = int(np.argmin(((pts - np.array(ORIGIN)) ** 2).sum(1)))
pts[k0] = ORIGIN
# keep the opening lens clear
cam0 = np.array([0.35, -15.2])
keep = ((pts - cam0) ** 2).sum(1) > 1.4 ** 2
keep[k0] = True
idx = np.where(keep)[0][:1200]
pts = pts[idx]
k0 = int(np.where(idx == k0)[0][0])
N = len(pts)
order = list(range(N))
random.shuffle(order)
lit = np.zeros(N)
# stratified: one lit figure in every consecutive group of six (shuffled), so exactly N/6
for g in range(0, N - N % 6, 6):
    lit[order[g + random.randrange(6)]] = 1
lit[k0] = 1
dist = np.sqrt(((pts - np.array(ORIGIN)) ** 2).sum(1))
print("figures", N, "lit", int(lit.sum()))

nv = len(fv)
verts = np.zeros((N * nv, 3), dtype=np.float32)
dattr = np.zeros(N * nv, dtype=np.float32)
lattr = np.zeros(N * nv, dtype=np.float32)
faces = []
for n, (x, y) in enumerate(pts):
    h = random.uniform(0.92, 1.07) if n != k0 else 1.0
    v = fv.copy()
    v[:, 2] *= h
    v[:, 0] += x
    v[:, 1] += y
    verts[n * nv:(n + 1) * nv] = v
    dattr[n * nv:(n + 1) * nv] = dist[n]
    lattr[n * nv:(n + 1) * nv] = lit[n]
    o = n * nv
    faces.extend([[i + o for i in f] for f in ff])
me = bpy.data.meshes.new("field")
me.from_pydata(verts.tolist(), [], faces)
me.shade_smooth()
for name, arr in (("d", dattr), ("lit", lattr)):
    at = me.attributes.new(name, "FLOAT", "POINT")
    at.data.foreach_set("value", arr)
field = link(bpy.data.objects.new("field", me))

# ---------------------------------------------------------------- figure material
fm = bpy.data.materials.new("figures")
fm.use_nodes = True
nt = fm.node_tree
N_ = nt.nodes
L = nt.links.new
bsdf = N_["Principled BSDF"]
bsdf.inputs["Roughness"].default_value = 0.42
bsdf.inputs["Sheen Weight"].default_value = 0.3
ad = N_.new("ShaderNodeAttribute"); ad.attribute_name = "d"
al = N_.new("ShaderNodeAttribute"); al.attribute_name = "lit"
rad = N_.new("ShaderNodeValue"); rad.name = "radius"; rad.outputs[0].default_value = 0.6
sub = N_.new("ShaderNodeMath"); sub.operation = "SUBTRACT"
L(rad.outputs[0], sub.inputs[0]); L(ad.outputs["Fac"], sub.inputs[1])
on = N_.new("ShaderNodeMapRange")       # 0 before the front, 1 a little after it
on.inputs["From Min"].default_value = 0.0
on.inputs["From Max"].default_value = 1.8
on.interpolation_type = "SMOOTHSTEP"
L(sub.outputs[0], on.inputs["Value"])
litf = N_.new("ShaderNodeMath"); litf.operation = "MULTIPLY"
L(on.outputs["Result"], litf.inputs[0]); L(al.outputs["Fac"], litf.inputs[1])
# flash at the front: gaussian of (R - d)
fl1 = N_.new("ShaderNodeMath"); fl1.operation = "SUBTRACT"; fl1.inputs[1].default_value = 1.2
L(sub.outputs[0], fl1.inputs[0])
fl2 = N_.new("ShaderNodeMath"); fl2.operation = "MULTIPLY"
L(fl1.outputs[0], fl2.inputs[0]); L(fl1.outputs[0], fl2.inputs[1])
fl3 = N_.new("ShaderNodeMath"); fl3.operation = "MULTIPLY"; fl3.inputs[1].default_value = -0.9
L(fl2.outputs[0], fl3.inputs[0])
fl4 = N_.new("ShaderNodeMath"); fl4.operation = "EXPONENT"
L(fl3.outputs[0], fl4.inputs[0])
fl5 = N_.new("ShaderNodeMath"); fl5.operation = "MULTIPLY"
L(fl4.outputs[0], fl5.inputs[0]); L(al.outputs["Fac"], fl5.inputs[1])
estr = N_.new("ShaderNodeMath"); estr.operation = "MULTIPLY_ADD"
estr.inputs[1].default_value = 3.0
L(fl5.outputs[0], estr.inputs[0]); L(litf.outputs[0], estr.inputs[2])
estr2 = N_.new("ShaderNodeMath"); estr2.operation = "MULTIPLY"; estr2.inputs[1].default_value = 0.7
L(estr.outputs[0], estr2.inputs[0])
col = N_.new("ShaderNodeMix"); col.data_type = "RGBA"
col.inputs[6].default_value = (*srgb("22405c"), 1)
col.inputs[7].default_value = (*srgb("b8853f"), 1)
L(litf.outputs[0], col.inputs["Factor"])
L(col.outputs[2], bsdf.inputs["Base Color"])
L(estr2.outputs[0], bsdf.inputs["Emission Strength"])
bsdf.inputs["Emission Color"].default_value = (1.0, 0.5, 0.16, 1)
met = N_.new("ShaderNodeMath"); met.operation = "MULTIPLY"; met.inputs[1].default_value = 0.6
L(litf.outputs[0], met.inputs[0]); L(met.outputs[0], bsdf.inputs["Metallic"])
me.materials.append(fm)

def ramp_radius(frame, value, interp="BEZIER", easing="AUTO"):
    rad.outputs[0].default_value = value
    rad.outputs[0].keyframe_insert("default_value", frame=frame)
    for fc in fcurves(nt.animation_data):
        for kp in fc.keyframe_points:
            if abs(kp.co[0] - frame) < 1e-4:
                kp.interpolation, kp.easing = interp, easing

ramp_radius(1, 0.9)
ramp_radius(RIPPLE, 0.9)
ramp_radius(FRAMES - 8, 48.0)
for fc in fcurves(nt.animation_data):
    kps = fc.keyframe_points
    kps[1].interpolation = "SINE"
    kps[1].easing = "EASE_IN"

# ---------------------------------------------------------------- floor
floor = mat("floor", srgb("061a2e"), rough=0.26, spec=0.6, bump=0.03, bump_scale=8)
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, 0))
bpy.context.active_object.data.materials.append(floor)

# ---------------------------------------------------------------- lights
area_light("key", (-14, -26, 22), (0, -4, 0), 9000, 14, color=(0.92, 0.94, 1.0))
area_light("rim", (8, 30, 8), (0, -6, 1), 14000, 18, color=(0.55, 0.7, 1.0))
area_light("low", (0, -40, 3), (0, -10, 1), 1200, 30, color=(0.7, 0.78, 0.95))

# ---------------------------------------------------------------- the type
cream = mat("cream", TYPE_CREAM, rough=0.4, coat=0.3, spec=0.5)
txt = text_obj("one_in_six", "1 in 6", SERIF, size=1.0, extrude=0.09, bevel=0.012, material=cream)
txt.data.space_word = 1.5
bpy.context.view_layer.update()
w = txt.dimensions.x
S = 19.0 / w
txt.scale = (S, S, S)
REST = Vector((0, -6.5, 6.2))
CAM1 = Vector((0, -45.5, 23.0))
look = (CAM1 - REST).normalized()
txt.rotation_euler = (-look).to_track_quat("-Z", "Y").to_euler()
# keep letters upright: face camera by rotating around X only
ang = math.atan2(CAM1.z - REST.z, -(CAM1.y - REST.y))
txt.rotation_euler = (math.radians(90) - ang, 0, 0)
up = Vector((0, -math.sin(ang), math.cos(ang))) * 0  # unused
drop = Vector((0, 0, 17))
key(txt, "location", 1, REST + drop, interp="CONSTANT")
key(txt, "location", T_FALL, REST + drop, interp="QUAD", easing="EASE_IN")
key(txt, "location", T_LAND, REST + Vector((0, 0, -0.45)), interp="SINE", easing="EASE_OUT")
key(txt, "location", T_LAND + 3, REST + Vector((0, 0, 0.12)), interp="SINE", easing="EASE_IN_OUT")
key(txt, "location", T_SET, REST, interp="BEZIER")
key(txt, "location", FRAMES, REST)
txt.hide_render = True
txt.keyframe_insert("hide_render", frame=1)
txt.hide_render = False
txt.keyframe_insert("hide_render", frame=T_FALL)
# a soft light that lives with the type so it reads crisp against the field
tl = area_light("typekey", REST + Vector((-6, -10, 9)), REST, 2200, 5, color=(1.0, 0.95, 0.88))
tl.data.use_shadow = False

# ---------------------------------------------------------------- camera
cam = camera(lens=35, fstop=1.8)
tgt = empty("tgt", (0, -11.0, 1.05))
track(cam, tgt)
key(cam, "location", 1, Vector((0.35, -15.2, 1.45)))
key(cam, "location", 18, Vector((0.3, -16.0, 1.7)))
key(cam, "location", 54, Vector((0.1, -30.0, 11.0)))
key(cam, "location", 80, Vector((0, -44.0, 21.8)))
key(cam, "location", FRAMES, CAM1)
key(tgt, "location", 1, Vector((0, -11.0, 1.05)))
key(tgt, "location", 18, Vector((0, -10.5, 1.0)))
key(tgt, "location", 60, Vector((0, -6.0, 2.5)))
key(tgt, "location", FRAMES, REST + Vector((0, 0, -0.6)))
dof = cam.data.dof
key(dof, "focus_distance", 1, 4.25)
key(dof, "focus_distance", 18, 5.6)
key(dof, "focus_distance", 54, 24.0)
key(dof, "focus_distance", T_LAND, (CAM1 - REST).length + 1.0)
key(dof, "focus_distance", FRAMES, (CAM1 - REST).length)
key(cam.data, "dof.aperture_fstop" if False else "lens", 1, 35)
key(cam.data, "lens", FRAMES, 38)
cam.data.dof.aperture_fstop = 1.8
key(cam.data.dof, "aperture_fstop", 1, 1.8)
key(cam.data.dof, "aperture_fstop", 54, 3.5)
key(cam.data.dof, "aperture_fstop", FRAMES, 4.5)

compositor(sc, bloom=0.5, threshold=0.85, dispersion=0.004, vignette=0.32)

if "--stills" in argv:
    render_stills(sc, [int(x) for x in arg("--stills", "1").split(",")], OUT, "b")
if "--anim" in argv:
    render_anim(sc, OUT)
