"""Scene C, "28%" (3 s, 72 frames @ 24 fps, 1920x1080).

A single gold line graph draws itself through a minimal navy space: a calm, slightly noisy run
that turns into a steep climb. The camera rides alongside the glowing tip in a fast dolly, then
eases back as the line peaks; "28%" (cream serif, extruded) arrives beside the peak with an
overshoot and the small sans label "more revenue" settles under it. A soft gold curtain under the
line, a faint receding floor grid and drifting motes give depth and speed.

  blender -b -P scene_c_28.py -- --stills 1,30,72 --samples 16 --out DIR
  blender -b -P scene_c_28.py -- --anim --samples 64 --out DIR

Key hits: line finishes drawing frame 40; "28%" starts frame 42, overshoot peak frame 47,
settles frame 51; "more revenue" settles frame 52; both hold stable to frame 72.
"""
import bpy, math, os, random, sys
import numpy as np
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

FRAMES = 72
DRAW_END = 40
T0, T_PEAK, T_SET = 42, 47, 51
OUT = arg("--out", "/tmp/scene_c")
SAMPLES = arg("--samples", 64)
sc = reset(FRAMES, SAMPLES)
random.seed(5)
world(sc, srgb("051628"), strength=1.0)

# ---------------------------------------------------------------- the data line
xs = np.arange(0, 26.01, 0.8)
pts = []
for x in xs:
    h = 1.2 + 0.04 * x + 0.32 * math.sin(x * 0.9) + 0.18 * math.sin(x * 2.3 + 1)
    if x > 13:
        h += 0.055 * (x - 13) ** 2.15
    h += random.uniform(-0.18, 0.18) if x < 25 else 0
    pts.append(Vector((x, 0, h)))
seg = [(pts[i + 1] - pts[i]).length for i in range(len(pts) - 1)]
cum = np.concatenate([[0], np.cumsum(seg)])
TOTAL = cum[-1]
TIP = pts[-1]

def at_len(l):
    l = max(0, min(TOTAL, l))
    i = int(np.searchsorted(cum, l, side="right") - 1)
    i = min(i, len(seg) - 1)
    t = (l - cum[i]) / seg[i]
    return pts[i].lerp(pts[i + 1], t)

cu = bpy.data.curves.new("line", "CURVE")
cu.dimensions = "3D"
cu.bevel_depth = 0.075
cu.bevel_resolution = 4
cu.use_fill_caps = True
cu.bevel_factor_mapping_end = "SPLINE"
sp = cu.splines.new("POLY")
sp.points.add(len(pts) - 1)
for i, p in enumerate(pts):
    sp.points[i].co = (*p, 1)
line = link(bpy.data.objects.new("line", cu))
gold = mat("gold", srgb("d2a35c"), rough=0.25, metal=0.85, emit=(1.0, 0.7, 0.36), emit_strength=2.2)
cu.materials.append(gold)

def ease(t):  # fast in the middle, soft at both ends, biased to finish quickly
    t = max(0.0, min(1.0, t))
    return 1 - (1 - t) ** 2.6 if t > 0.35 else 0.0 + (t / 0.35) ** 1.6 * (1 - (1 - 0.35) ** 2.6)

prog = {}
for f in range(1, FRAMES + 1):
    u = ease((f - 1) / (DRAW_END - 1))
    prog[f] = u
    cu.bevel_factor_end = max(0.004, u)
    cu.keyframe_insert("bevel_factor_end", frame=f)

# glowing head at the tip
head_m = bpy.data.materials.new("head")
head_m.use_nodes = True
hn = head_m.node_tree
he = hn.nodes.new("ShaderNodeEmission")
he.inputs["Color"].default_value = (1.0, 0.78, 0.5, 1)
he.inputs["Strength"].default_value = 18
hn.links.new(he.outputs[0], hn.nodes["Material Output"].inputs["Surface"])
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.11, segments=24, ring_count=12)
head = bpy.context.active_object
head.data.materials.append(head_m)
hl = bpy.data.lights.new("headlight", "POINT")
hl.energy, hl.color, hl.shadow_soft_size = 300, (1.0, 0.72, 0.4), 0.1
hlo = link(bpy.data.objects.new("headlight", hl))
hlo.parent = head
tips = {}
for f in range(1, FRAMES + 1):
    tips[f] = at_len(prog[f] * TOTAL)
    head.location = tips[f]
    head.keyframe_insert("location", frame=f)

# gold curtain under the line, revealed with the line
xs_d = np.linspace(0, 26, 400)
cv, cf = [], []
for i, x in enumerate(xs_d):
    # height on the polyline at x
    j = min(int(x / 0.8), len(pts) - 2)
    t = (x - pts[j].x) / (pts[j + 1].x - pts[j].x)
    z = pts[j].z + (pts[j + 1].z - pts[j].z) * t
    cv += [(x, 0.01, z - 0.03), (x, 0.01, max(-1.5, z - 2.6))]
    if i:
        a = 2 * (i - 1)
        cf.append((a, a + 2, a + 3, a + 1))
cme = bpy.data.meshes.new("curtain")
cme.from_pydata(cv, [], cf)
curtain = link(bpy.data.objects.new("curtain", cme))
cm = bpy.data.materials.new("curtain")
cm.use_nodes = True
cm.surface_render_method = "BLENDED"
nt = cm.node_tree
nt.nodes.remove(nt.nodes["Principled BSDF"])
em = nt.nodes.new("ShaderNodeEmission")
em.inputs["Color"].default_value = (1.0, 0.66, 0.3, 1)
em.inputs["Strength"].default_value = 1.0
tr = nt.nodes.new("ShaderNodeBsdfTransparent")
mix = nt.nodes.new("ShaderNodeMixShader")
geo = nt.nodes.new("ShaderNodeNewGeometry")
sep = nt.nodes.new("ShaderNodeSeparateXYZ")
nt.links.new(geo.outputs["Position"], sep.inputs[0])
# vertical fade: strongest just under the line, gone 3 m lower (use per-vertex V via z in object)
attr = nt.nodes.new("ShaderNodeTexCoord")
sep2 = nt.nodes.new("ShaderNodeSeparateXYZ")
nt.links.new(attr.outputs["UV"], sep2.inputs[0])
vz = nt.nodes.new("ShaderNodeMapRange")
nt.links.new(sep.outputs["Z"], vz.inputs["Value"])
# reveal: x < tip x
xv = nt.nodes.new("ShaderNodeValue")
xv.name = "revealx"
xm = nt.nodes.new("ShaderNodeMath"); xm.operation = "LESS_THAN"
nt.links.new(sep.outputs["X"], xm.inputs[0]); nt.links.new(xv.outputs[0], xm.inputs[1])
# alpha = 0.22 * fade(height above floor relative to line) * reveal
yy = nt.nodes.new("ShaderNodeAttribute"); yy.attribute_name = "fade"
a1 = nt.nodes.new("ShaderNodeMath"); a1.operation = "MULTIPLY"
nt.links.new(yy.outputs["Fac"], a1.inputs[0]); nt.links.new(xm.outputs[0], a1.inputs[1])
a2 = nt.nodes.new("ShaderNodeMath"); a2.operation = "MULTIPLY"; a2.inputs[1].default_value = 0.16
nt.links.new(a1.outputs[0], a2.inputs[0])
nt.links.new(a2.outputs[0], mix.inputs["Fac"])
nt.links.new(tr.outputs[0], mix.inputs[1])
nt.links.new(em.outputs[0], mix.inputs[2])
nt.links.new(mix.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
fade = cme.attributes.new("fade", "FLOAT", "POINT")
fvals = []
for i in range(len(xs_d)):
    fvals += [1.0, 0.0]

fade.data.foreach_set("value", fvals)
cme.materials.append(cm)
for f in range(1, FRAMES + 1):
    xv.outputs[0].default_value = tips[f].x
    xv.outputs[0].keyframe_insert("default_value", frame=f)

# ---------------------------------------------------------------- floor grid and motes
grid = bpy.data.materials.new("grid")
grid.use_nodes = True
g = grid.node_tree
g.nodes.remove(g.nodes["Principled BSDF"])
gp = g.nodes.new("ShaderNodeNewGeometry")
gsep = g.nodes.new("ShaderNodeSeparateXYZ")
g.links.new(gp.outputs["Position"], gsep.inputs[0])
def gridline(axis_out):
    m1 = g.nodes.new("ShaderNodeMath"); m1.operation = "PINGPONG"; m1.inputs[1].default_value = 1.0
    g.links.new(axis_out, m1.inputs[0])
    m2 = g.nodes.new("ShaderNodeMath"); m2.operation = "LESS_THAN"; m2.inputs[1].default_value = 0.025
    g.links.new(m1.outputs[0], m2.inputs[0])
    return m2
lx, ly = gridline(gsep.outputs["X"]), gridline(gsep.outputs["Y"])
gm = g.nodes.new("ShaderNodeMath"); gm.operation = "MAXIMUM"
g.links.new(lx.outputs[0], gm.inputs[0]); g.links.new(ly.outputs[0], gm.inputs[1])
ge = g.nodes.new("ShaderNodeEmission")
ge.inputs["Color"].default_value = (*srgb("6f8fa8"), 1)
cdat = g.nodes.new("ShaderNodeCameraData")
gfade = g.nodes.new("ShaderNodeMapRange")
gfade.inputs["From Min"].default_value = 4.0
gfade.inputs["From Max"].default_value = 45.0
gfade.inputs["To Min"].default_value = 0.12
gfade.inputs["To Max"].default_value = 0.0
g.links.new(cdat.outputs["View Distance"], gfade.inputs["Value"])
gstr = g.nodes.new("ShaderNodeMath"); gstr.operation = "MULTIPLY"
g.links.new(gm.outputs[0], gstr.inputs[0]); g.links.new(gfade.outputs["Result"], gstr.inputs[1])
g.links.new(gstr.outputs[0], ge.inputs["Strength"])
gb = g.nodes.new("ShaderNodeBsdfPrincipled")
gb.inputs["Base Color"].default_value = (*srgb("061a2e"), 1)
gb.inputs["Roughness"].default_value = 0.3
gadd = g.nodes.new("ShaderNodeAddShader")
g.links.new(gb.outputs[0], gadd.inputs[0]); g.links.new(ge.outputs[0], gadd.inputs[1])
g.links.new(gadd.outputs[0], g.nodes["Material Output"].inputs["Surface"])
bpy.ops.mesh.primitive_plane_add(size=300, location=(10, 0, -1.5))
bpy.context.active_object.data.materials.append(grid)

mote_m = bpy.data.materials.new("mote")
mote_m.use_nodes = True
mn = mote_m.node_tree
me_ = mn.nodes.new("ShaderNodeEmission")
me_.inputs["Color"].default_value = (1.0, 0.86, 0.66, 1)
me_.inputs["Strength"].default_value = 1.4
mn.links.new(me_.outputs[0], mn.nodes["Material Output"].inputs["Surface"])
mv, mf = [], []
import bmesh
bm = bmesh.new()
bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0)
iv = [v.co.copy() for v in bm.verts]
ifc = [[v.index for v in f.verts] for f in bm.faces]
bm.free()
for k in range(240):
    c = Vector((random.uniform(-6, 34), random.uniform(-14, 16), random.uniform(-1.2, 20)))
    r = random.uniform(0.006, 0.016)
    o = len(mv)
    mv += [c + v * r for v in iv]
    mf += [[i + o for i in f] for f in ifc]
mme = bpy.data.meshes.new("motes")
mme.from_pydata(mv, [], mf)
mme.materials.append(mote_m)
link(bpy.data.objects.new("motes", mme))

# ---------------------------------------------------------------- lights
area_light("key", (6, -18, 26), (14, 0, 6), 6000, 10, color=(0.95, 0.95, 1.0))
area_light("rim", (30, 20, 10), (14, 0, 6), 3000, 10, color=(0.6, 0.75, 1.0))

# ---------------------------------------------------------------- camera
cam = camera(lens=30, fstop=2.0)
tgt = empty("tgt")
track(cam, tgt)
CAM_END = Vector((19.8, -26.0, 11.2))
TGT_END = Vector((19.8, 0.0, 13.2))
for f in range(1, FRAMES + 1):
    tp = tips[min(f, DRAW_END)]
    ride = tp + Vector((-3.2, -6.2, 0.4))
    look = tp.copy()
    # blend from riding the tip to the wide end frame
    b = max(0.0, min(1.0, (f - 26) / (46 - 26)))
    b = b * b * (3 - 2 * b)
    cam.location = ride.lerp(CAM_END, b)
    tgt.location = look.lerp(TGT_END, b)
    if f > 46:  # slow push to keep it alive
        s = (f - 46) / (FRAMES - 46)
        cam.location = CAM_END + (TGT_END - CAM_END).normalized() * 1.2 * s
    cam.keyframe_insert("location", frame=f)
    tgt.keyframe_insert("location", frame=f)
    dist = (cam.location - (tp if b < 0.5 else TGT_END)).length
    cam.data.dof.focus_distance = dist
    cam.data.dof.keyframe_insert("focus_distance", frame=f)
    cam.data.lens = 26 + 10 * b
    cam.data.keyframe_insert("lens", frame=f)
for fc in fcurves(cam.animation_data) + fcurves(tgt.animation_data) + fcurves(cam.data.animation_data):
    for kp in fc.keyframe_points:
        kp.interpolation = "LINEAR"

# ---------------------------------------------------------------- type
cream = mat("cream", TYPE_CREAM, rough=0.4, coat=0.3, spec=0.5)
TXT_POS = Vector((17.7, -0.6, 12.8))
t28 = text_obj("t28", "28%", SERIF, size=1.0, extrude=0.08, bevel=0.012, material=cream, align="CENTER")
lab = text_obj("label", "more revenue", SANS, size=1.0, extrude=0.006, bevel=0.0, material=mat("lab", srgb("c9a86e"), rough=0.5), align="CENTER", spacing=1.08)
bpy.context.view_layer.update()
S28 = 4.3 / t28.dimensions.y
SL = 0.62 / lab.dimensions.y
face = (CAM_END - TXT_POS)
yaw = math.atan2(face.x, -face.y)
pitch = math.atan2(face.z, math.hypot(face.x, face.y))
rot = (math.radians(90) - pitch, 0, yaw)
for o, pos, s0, t0, tp_, ts in ((t28, TXT_POS, S28, T0, T_PEAK, T_SET),
                                (lab, TXT_POS + Vector((0.0, 0.0, -2.65)), SL, T0 + 1, T_PEAK + 1, T_SET + 1)):
    o.rotation_euler = rot
    key(o, "scale", 1, (0.001,) * 3, interp="CONSTANT")
    key(o, "scale", t0, (s0 * 0.35,) * 3, interp="QUART", easing="EASE_OUT")
    key(o, "scale", tp_, (s0 * 1.09,) * 3, interp="SINE", easing="EASE_IN_OUT")
    key(o, "scale", ts, (s0,) * 3)
    key(o, "scale", FRAMES, (s0,) * 3)
    key(o, "location", 1, pos + Vector((0, 0, -1.6)), interp="CONSTANT")
    key(o, "location", t0, pos + Vector((0, 0, -1.6)), interp="QUART", easing="EASE_OUT")
    key(o, "location", tp_, pos + Vector((0, 0, 0.12)), interp="SINE", easing="EASE_IN_OUT")
    key(o, "location", ts, pos)
    key(o, "location", FRAMES, pos)
    o.hide_render = True
    o.keyframe_insert("hide_render", frame=1)
    o.hide_render = False
    o.keyframe_insert("hide_render", frame=t0)
tk = area_light("typekey", TXT_POS + Vector((-5, -9, 6)), TXT_POS, 900, 4, color=(1.0, 0.95, 0.88))
tk.data.use_shadow = False

compositor(sc, bloom=0.5, threshold=0.9, dispersion=0.005, vignette=0.32)

if "--stills" in argv:
    render_stills(sc, [int(x) for x in arg("--stills", "1").split(",")], OUT, "c")
if "--anim" in argv:
    render_anim(sc, OUT)
