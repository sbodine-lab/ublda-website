"""Scene E: "Same case" kinetic type (3 s, 72 frames @ 24 fps).

Two lines of extruded Palatino slide in from opposite sides on a dark reflective floor:
  "The business case."  (from the left, upper line)
  "The moral case."     (from the right, lower line)
On the beat the two "case." words slam together into one, the two prefixes collapse into the
merge point and "Same" punches in, giving one line: "Same case." A light sweep then runs across
the letters (emissive sheen band + a travelling specular light). Cream / gold on deep navy.

Key frames: lines settled f17 | wind-up f30..36 | SNAP f38 | "Same" settled ~f46 | light sweep f42..60 | hold to f72.

Run:
  blender -b -P scene_e_same_case.py -- --out DIR [--stills 20,42,60] [--render] [--samples 64]
"""
import bpy, math, os, sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common_df as C

argv, arg = C.args()
OUT = arg("--out", "/tmp/scene_e")
FRAMES = 72
SNAP = 38
SWEEP0, SWEEP1 = 42, 60
scene = C.reset(FRAMES, samples=arg("--samples", 64), scale=arg("--scale", 100))
font = bpy.data.fonts.load(C.PALATINO)

SIZE = 1.0
EXTRUDE = 0.11
Z1, Z2, ZF = 1.55, 0.32, 0.62     # line 1, line 2, final line baselines


# ---------------------------------------------------------------- materials with sheen band
def sheen_material(name, color, rough, metal, coat):
    m = C.principled(name, color, rough=rough, metal=metal, coat=coat)
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    b = N["Principled BSDF"]
    geo = N.new("ShaderNodeNewGeometry")
    sep = N.new("ShaderNodeSeparateXYZ")
    L.new(geo.outputs["Position"], sep.inputs[0])
    # diagonal band: u = x + 0.35 z
    zz = N.new("ShaderNodeMath"); zz.operation = "MULTIPLY"; zz.inputs[1].default_value = 0.35
    L.new(sep.outputs["Z"], zz.inputs[0])
    u = N.new("ShaderNodeMath"); u.operation = "ADD"
    L.new(sep.outputs["X"], u.inputs[0]); L.new(zz.outputs[0], u.inputs[1])
    pos = N.new("ShaderNodeValue"); pos.name = "sweep"
    d = N.new("ShaderNodeMath"); d.operation = "SUBTRACT"
    L.new(u.outputs[0], d.inputs[0]); L.new(pos.outputs[0], d.inputs[1])
    a = N.new("ShaderNodeMath"); a.operation = "ABSOLUTE"
    L.new(d.outputs[0], a.inputs[0])
    band = N.new("ShaderNodeMapRange"); band.interpolation_type = "SMOOTHSTEP"
    L.new(a.outputs[0], band.inputs["Value"])
    band.inputs["From Min"].default_value = 0.55
    band.inputs["From Max"].default_value = 0.0
    k = N.new("ShaderNodeMath"); k.operation = "MULTIPLY"; k.inputs[1].default_value = 2.6
    L.new(band.outputs[0], k.inputs[0])
    b.inputs["Emission Color"].default_value = (*C.srgb("fff1d2"), 1)
    L.new(k.outputs[0], b.inputs["Emission Strength"])
    return m, pos.outputs[0]


CREAM_M, cream_sweep = sheen_material("cream", C.srgb("f3efe7"), 0.34, 0.0, 0.5)
GOLD_M, gold_sweep = sheen_material("gold", C.srgb("e0ae5c"), 0.26, 0.4, 0.3)
for sock in (cream_sweep, gold_sweep):
    for f in range(1, FRAMES + 1):
        t = (f - SWEEP0) / (SWEEP1 - SWEEP0)
        sock.default_value = C.lerp(-6.0, 7.0, C.smooth(t)) if f >= SWEEP0 else -20.0
        sock.keyframe_insert("default_value", frame=f)


def word(name, body, mat):
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = body
    cu.font = font
    cu.size = SIZE
    cu.extrude = EXTRUDE
    cu.bevel_depth = 0.012
    cu.bevel_resolution = 3
    cu.align_x = "LEFT"
    cu.resolution_u = 6
    ob = bpy.data.objects.new(name, cu)
    scene.collection.objects.link(ob)
    ob.data.materials.append(mat)
    ob.rotation_euler = (math.radians(90), 0, 0)
    return ob


def width(ob):
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = ob.evaluated_get(dg).to_mesh()
    xs = [v.co.x for v in me.vertices]
    ob.evaluated_get(dg).to_mesh_clear()
    return min(xs), max(xs)


tb = word("the_business", "The business", CREAM_M)
case1 = word("case1", "case.", GOLD_M)
tm = word("the_moral", "The moral", CREAM_M)
case2 = word("case2", "case.", GOLD_M)
same = word("same", "Same", CREAM_M)

wtb = width(tb)[1]
wtm = width(tm)[1]
wc = width(case1)[1]
ws = width(same)[1]
SP = 0.2 * SIZE
L1 = wtb + SP + wc
L2 = wtm + SP + wc
LF = ws + SP + wc
print("WIDTHS", wtb, wtm, wc, ws, L1, L2, LF)

# final positions (x of each word's left edge)
x_tb, x_c1 = -L1 / 2, -L1 / 2 + wtb + SP
x_tm, x_c2 = -L2 / 2, -L2 / 2 + wtm + SP
x_same, x_cf = -LF / 2, -LF / 2 + ws + SP


def setk(ob, f, loc=None, rot=None, scale=None):
    if loc is not None:
        ob.location = loc
        ob.keyframe_insert("location", frame=f)
    if rot is not None:
        ob.rotation_euler = (math.radians(90 + rot[0]), math.radians(rot[1]), math.radians(rot[2]))
        ob.keyframe_insert("rotation_euler", frame=f)
    if scale is not None:
        ob.scale = (scale, scale, scale)
        ob.keyframe_insert("scale", frame=f)


IN0, IN1 = 1, 17
for f in range(1, FRAMES + 1):
    tin = C.ease_out_expo((f - IN0) / (IN1 - IN0))
    # slow drift toward each other while settled (keeps the hold alive)
    drift = 0.08 * C.smooth((f - IN1) / (30 - IN1))
    # wind-up: lines lean back out a touch before the snap
    wind = 0.16 * C.ease_in_cubic((f - 30) / (SNAP - 2 - 30)) if f < SNAP - 1 else 0.16
    # snap progress: fast exponential collapse over 3 frames
    sn = C.ease_in_cubic((f - (SNAP - 3)) / 3.0)
    off1 = (1 - tin) * -9.0 + drift - wind
    off2 = (1 - tin) * 9.0 - drift + wind
    yaw1 = (1 - tin) * 28.0
    yaw2 = (1 - tin) * -28.0
    # line 1
    p_tb = (x_tb + off1, (1 - tin) * 1.5, Z1)
    p_c1 = (x_c1 + off1, (1 - tin) * 1.5, Z1)
    p_tm = (x_tm + off2, (1 - tin) * 1.5, Z2)
    p_c2 = (x_c2 + off2, (1 - tin) * 1.5, Z2)
    if f >= SNAP - 3:
        # case words converge to the final slot; prefixes are sucked into the merge point
        p_c1 = C.vlerp(p_c1, (x_cf, 0, ZF), sn)
        p_c2 = C.vlerp(p_c2, (x_cf, 0, ZF), sn)
        mp = (x_same + 0.1, 0, ZF + 0.3)
        p_tb = C.vlerp(p_tb, mp, sn)
        p_tm = C.vlerp(p_tm, mp, sn)
    pre_scale = 1 - sn
    setk(tb, f, loc=p_tb, rot=(0, 0, yaw1), scale=max(pre_scale, 0.001))
    setk(case1, f, loc=p_c1, rot=(0, 0, yaw1 * (1 - sn)))
    setk(tm, f, loc=p_tm, rot=(0, 0, yaw2), scale=max(pre_scale, 0.001))
    setk(case2, f, loc=p_c2, rot=(0, 0, yaw2 * (1 - sn)))
    # "Same": punches in with a damped spring after the snap
    if f < SNAP:
        sc = 0.001
        ps = (x_same, -0.6, ZF)
    else:
        tt = (f - SNAP) / 24.0
        sc = max(0.001, C.spring(tt, freq=1.6, damp=9.0))
        ps = (x_same, -0.6 * (1 - C.ease_out_expo(tt * 3)), ZF)
    setk(same, f, loc=ps, scale=sc)
    # on impact the merged "case." gets a tiny recoil along y (depth punch)
    if f >= SNAP:
        tt = (f - SNAP) / 24.0
        rec = 0.18 * math.exp(-9 * tt) * math.sin(2 * math.pi * 1.6 * tt)
        setk(case1, f, loc=(x_cf, rec, ZF))
for ob in (tb, case1, tm, case2, same):
    C.linearize(ob)
# hide the duplicate case word once merged
case2.hide_render = False
case2.keyframe_insert("hide_render", frame=SNAP - 1)
case2.hide_render = True
case2.keyframe_insert("hide_render", frame=SNAP)
for ob in (tb, tm):
    ob.hide_render = False
    ob.keyframe_insert("hide_render", frame=SNAP - 1)
    ob.hide_render = True
    ob.keyframe_insert("hide_render", frame=SNAP)

# ---------------------------------------------------------------- set
bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, 0))
floor = bpy.context.active_object
fm = C.principled("floor", C.srgb("071b30"), rough=0.16, spec=0.6)
# subtle roughness variation so the reflection is not a perfect mirror
nt = fm.node_tree
nz = nt.nodes.new("ShaderNodeTexNoise")
nz.inputs["Scale"].default_value = 3.0
mr = nt.nodes.new("ShaderNodeMapRange")
mr.inputs["To Min"].default_value = 0.05
mr.inputs["To Max"].default_value = 0.14
nt.links.new(nz.outputs["Fac"], mr.inputs["Value"])
nt.links.new(mr.outputs[0], nt.nodes["Principled BSDF"].inputs["Roughness"])
floor.data.materials.append(fm)

# backdrop: big curved navy wall far behind, softly lit to give a horizon gradient
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 22, 8))
wall = bpy.context.active_object
wall.scale = (90, 30, 1)
wall.rotation_euler = (math.radians(90), 0, 0)
wall.data.materials.append(C.principled("wall", C.srgb("0a2d4d"), rough=0.9))

C.world(C.srgb("030b16"), 1.0)
C.area("key", 520, 4, (-4, -7, 7), (1.0, 0.93, 0.84), target=(0, 0, 1.0))
C.area("fill", 160, 8, (6, -6, 2), (0.7, 0.82, 1.0), target=(0, 0, 1.0))
C.area("back", 2500, 14, (0, 14, 6), C.srgb("5b8fc0"), target=(0, 22, 2))
C.area("top", 260, 6, (0, -1, 9), (1, 1, 1), target=(0, 0, 0))
# travelling specular strip for the sweep (visible in the gold as a moving highlight)
strip = C.area("strip", 0, 0.3, (-8, -4, 2.2), (1.0, 0.95, 0.85), target=(0, 0, 1.0), shape="RECTANGLE", size_y=6)
for f in range(1, FRAMES + 1):
    t = (f - SWEEP0) / (SWEEP1 - SWEEP0)
    strip.location = (C.lerp(-6, 6, C.smooth(t)), -3, 3.2)
    strip.data.energy = 500 * math.sin(math.pi * C.clamp01(t)) if 0 <= t <= 1 else 0
    strip.keyframe_insert("location", frame=f)
    strip.data.keyframe_insert("energy", frame=f)
C.linearize(strip)
C.linearize(strip.data)
# impact flash on SNAP: short burst from a light behind camera
flash = C.area("flash", 0, 6, (0, -8, 1.2), (1.0, 0.92, 0.78), target=(0, 0, 0.8))
for f, v in [(1, 0), (SNAP - 1, 0), (SNAP, 700), (SNAP + 2, 250), (SNAP + 8, 0)]:
    flash.data.energy = v
    flash.data.keyframe_insert("energy", frame=f)

# ---------------------------------------------------------------- camera
cam, cd, focus, tgt = C.camera(lens=40, fstop=2.2)
for f in range(1, FRAMES + 1):
    t = (f - 1) / (FRAMES - 1)
    # low, slow orbit + push in; after the snap a faster push to the merged line
    orbit = C.lerp(-10, 5, C.smooth(t))
    push = C.lerp(8.6, 7.6, C.smooth(min(1, f / SNAP)))
    if f >= SNAP:
        tt = (f - SNAP) / (FRAMES - SNAP)
        push = C.lerp(7.6, 6.4, C.ease_out_expo(tt * 1.4))
    h = C.lerp(0.75, 0.95, t)
    a = math.radians(orbit)
    cl = Vector((math.sin(a) * push, -math.cos(a) * push, h))
    tz = C.lerp(1.15, ZF + 0.36, C.smooth((f - SNAP + 4) / 10))
    tl = Vector((0, 0, tz))
    # impact shake (decays in ~8 frames)
    if f >= SNAP:
        k = f - SNAP
        amp = 0.035 * math.exp(-k / 2.6)
        cl += Vector((amp * math.sin(k * 2.7), 0, amp * math.cos(k * 3.9)))
    cam.location = cl
    tgt.location = tl
    focus.location = (0, 0, tz)
    cam.keyframe_insert("location", frame=f)
    tgt.keyframe_insert("location", frame=f)
    focus.keyframe_insert("location", frame=f)
for o in (cam, tgt, focus):
    C.linearize(o)

C.compositor(glare_threshold=1.0, strength=0.45, size=0.55)
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "scene_e.blend"))
C.render(scene, OUT, argv, arg, "E")
