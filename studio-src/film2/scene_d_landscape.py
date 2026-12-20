"""Scene D: "Diverse teams find higher peaks" (4 s, 96 frames @ 24 fps).

Hong & Page (PNAS 2004) rugged fitness landscape. A matte navy terrain with glowing contour
lines. A cluster of identical pale agents climbs the nearest hill (local peak A) and stalls.
A team of differently colored agents (teal, gold, cream, light navy) fans out; the gold one
reaches the much higher peak B, which lights up: a beam rises and gold light runs down its
contour lines. Camera sweeps left to right and settles with peak B in the center third.
Small sans label "Hong & Page, 2004" at the end.

Key frames: pale cluster stalls f38 | gold agent summits f66 | peak lights f68 (beam + contour
wave f68..84) | label f76..86.

Run:
  blender -b -P scene_d_landscape.py -- --out DIR [--still N] [--render] [--samples 48] [--scale 100]
"""
import bpy, bmesh, math, os, sys, random
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common_df as C

argv, arg = C.args()
OUT = arg("--out", "/tmp/scene_d")
FRAMES = 96
scene = C.reset(FRAMES, samples=arg("--samples", 48), scale=arg("--scale", 100))

STALL, SUMMIT, LIGHT, LABEL = 38, 66, 68, 76

# ---------------------------------------------------------------- terrain function
PA = (-2.6, 0.9)     # local peak (pale cluster)
PB = (2.9, -0.2)     # global peak
rng = np.random.default_rng(7)
WAVES = [(rng.uniform(0.6, 2.6), rng.uniform(0, 2 * np.pi), rng.uniform(0, 2 * np.pi)) for _ in range(14)]


def H(x, y):
    x = np.asarray(x, dtype=float)
    y = np.asarray(y, dtype=float)
    h = 1.25 * np.exp(-(((x - PA[0]) / 1.25) ** 2 + ((y - PA[1]) / 1.1) ** 2))
    h += 2.55 * np.exp(-(((x - PB[0]) / 1.05) ** 2 + ((y - PB[1]) / 1.2) ** 2))
    h += 0.75 * np.exp(-(((x - 0.4) / 0.9) ** 2 + ((y - 2.6) / 0.8) ** 2))
    h += 0.65 * np.exp(-(((x - 0.2) / 0.8) ** 2 + ((y + 2.9) / 0.9) ** 2))
    h += 0.45 * np.exp(-(((x + 6.6) / 1.1) ** 2 + ((y - 3.6) / 1.0) ** 2))
    h += 0.5 * np.exp(-(((x - 6.4) / 1.4) ** 2 + ((y - 2.6) / 1.2) ** 2))
    # ruggedness: summed oriented waves (deterministic)
    r = np.zeros_like(x)
    for i, (f, a, p) in enumerate(WAVES):
        amp = 0.11 / (1 + 0.35 * i)
        r += amp * np.sin(f * 1.6 * (np.cos(a) * x + np.sin(a) * y) + p)
    return h + r


# ---------------------------------------------------------------- terrain mesh
NX, NY = 360, 240
X0, X1, Y0, Y1 = -9.0, 9.0, -6.0, 6.0
xs = np.linspace(X0, X1, NX)
ys = np.linspace(Y0, Y1, NY)
gx, gy = np.meshgrid(xs, ys)
gz = H(gx, gy)
verts = np.stack([gx.ravel(), gy.ravel(), gz.ravel()], 1)
faces = []
for j in range(NY - 1):
    for i in range(NX - 1):
        a = j * NX + i
        faces.append((a, a + 1, a + NX + 1, a + NX))
me = bpy.data.meshes.new("terrain")
me.from_pydata(verts.tolist(), [], faces)
me.update()
for p in me.polygons:
    p.use_smooth = True
terrain = bpy.data.objects.new("terrain", me)
scene.collection.objects.link(terrain)

# terrain material: matte navy, contour lines, gold wave from peak B
m = bpy.data.materials.new("terrain")
m.use_nodes = True
nt = m.node_tree
N, L = nt.nodes, nt.links
bsdf = N["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = (*C.srgb("0b2a46"), 1)
bsdf.inputs["Roughness"].default_value = 0.78
geo = N.new("ShaderNodeNewGeometry")
sep = N.new("ShaderNodeSeparateXYZ")
L.new(geo.outputs["Position"], sep.inputs[0])


def math_node(op, a=None, b=None, va=None, vb=None):
    n = N.new("ShaderNodeMath")
    n.operation = op
    if a is not None:
        L.new(a, n.inputs[0])
    elif va is not None:
        n.inputs[0].default_value = va
    if b is not None:
        L.new(b, n.inputs[1])
    elif vb is not None:
        n.inputs[1].default_value = vb
    return n


# slope (tan of surface angle) so contour lines keep a constant on-surface width:
# flat ground gets hairlines, steep slopes get crisp lines
nsep = N.new("ShaderNodeSeparateXYZ")
L.new(geo.outputs["Normal"], nsep.inputs[0])
nz = math_node("MAXIMUM", nsep.outputs["Z"], vb=0.08)
nz2 = math_node("MULTIPLY", nz.outputs[0], nz.outputs[0])
sin_ = math_node("SQRT", math_node("SUBTRACT", va=1.0, b=nz2.outputs[0]).outputs[0])
tan_ = math_node("DIVIDE", sin_.outputs[0], nz.outputs[0])


def contour(freq, xyw, wmax):
    zf = math_node("MULTIPLY", sep.outputs["Z"], vb=freq)
    fr = math_node("FRACT", zf.outputs[0])
    inv = math_node("SUBTRACT", va=1.0, b=fr.outputs[0])
    mn = math_node("MINIMUM", fr.outputs[0], inv.outputs[0])
    w = math_node("MINIMUM", math_node("MAXIMUM", math_node("MULTIPLY", tan_.outputs[0], vb=xyw * freq).outputs[0], vb=0.004).outputs[0], vb=wmax)
    ss = N.new("ShaderNodeMapRange")
    ss.interpolation_type = "SMOOTHSTEP"
    L.new(mn.outputs[0], ss.inputs["Value"])
    ss.inputs["From Min"].default_value = 0.0
    L.new(w.outputs[0], ss.inputs["From Max"])
    ss.inputs["To Min"].default_value = 1.0
    ss.inputs["To Max"].default_value = 0.0
    return ss.outputs[0]


fine = contour(9.0, 0.022, 0.16)
major = contour(9.0 / 5.0, 0.03, 0.05)
# distance from peak B in xy
dx = math_node("SUBTRACT", sep.outputs["X"], vb=PB[0])
dy = math_node("SUBTRACT", sep.outputs["Y"], vb=PB[1])
dx2 = math_node("MULTIPLY", dx.outputs[0], dx.outputs[0])
dy2 = math_node("MULTIPLY", dy.outputs[0], dy.outputs[0])
dist = math_node("SQRT", math_node("ADD", dx2.outputs[0], dy2.outputs[0]).outputs[0])
radius = N.new("ShaderNodeValue")
radius.name = "wave_radius"
rv = radius.outputs[0]
rv.default_value = 0.0
# gold where dist < radius, with soft edge and a brighter front
lit = N.new("ShaderNodeMapRange")
lit.interpolation_type = "SMOOTHSTEP"
dm = math_node("SUBTRACT", rv, dist.outputs[0])  # >0 inside
L.new(dm.outputs[0], lit.inputs["Value"])
lit.inputs["From Min"].default_value = -0.15
lit.inputs["From Max"].default_value = 0.35
front = N.new("ShaderNodeMapRange")
front.interpolation_type = "SMOOTHSTEP"
adm = math_node("ABSOLUTE", dm.outputs[0])
L.new(adm.outputs[0], front.inputs["Value"])
front.inputs["From Min"].default_value = 0.45
front.inputs["From Max"].default_value = 0.0
# also fade the whole contour net with distance from camera focus region (soft vignette on lines)
base_line = math_node("MAXIMUM", math_node("MULTIPLY", fine, vb=0.35).outputs[0],
                      math_node("MULTIPLY", major, vb=0.9).outputs[0])
mix_col = N.new("ShaderNodeMix")
mix_col.data_type = "RGBA"
mix_col.inputs["A"].default_value = (*C.srgb("4d9aa0"), 1)
mix_col.inputs["B"].default_value = (*C.srgb("e8b964"), 1)
L.new(lit.outputs[0], mix_col.inputs["Factor"])
strength = math_node("MULTIPLY", base_line.outputs[0],
                     math_node("ADD", math_node("MULTIPLY", lit.outputs[0], vb=5.0).outputs[0],
                               math_node("MULTIPLY", front.outputs[0], vb=10.0).outputs[0]).outputs[0])
strength_b = math_node("ADD", strength.outputs[0], math_node("MULTIPLY", base_line.outputs[0], vb=1.1).outputs[0])
L.new(mix_col.outputs["Result"], bsdf.inputs["Emission Color"])
L.new(strength_b.outputs[0], bsdf.inputs["Emission Strength"])
terrain.data.materials.append(m)
# drive wave radius by keyframes
rv.default_value = 0.0
rv.keyframe_insert("default_value", frame=LIGHT)
for f in range(LIGHT, FRAMES + 1):
    t = (f - LIGHT) / 16.0
    rv.default_value = 0.05 + 2.1 * C.ease_out_expo(t)
    rv.keyframe_insert("default_value", frame=f)
rv.default_value = 0.0
rv.keyframe_insert("default_value", frame=1)
rv.keyframe_insert("default_value", frame=LIGHT - 1)

# ---------------------------------------------------------------- agents
AR = 0.075


def zof(x, y):
    return float(H(x, y)) + AR * 0.9


def grad(x, y, e=0.02):
    return ((float(H(x + e, y)) - float(H(x - e, y))) / (2 * e),
            (float(H(x, y + e)) - float(H(x, y - e))) / (2 * e))


def ascend(x, y, steps=260, lr=0.03):
    pts = [(x, y)]
    for _ in range(steps):
        g = grad(x, y)
        n = math.hypot(*g)
        if n < 1e-3:
            break
        step = min(lr, lr * n * 2)
        x += g[0] / n * step
        y += g[1] / n * step
        pts.append((x, y))
    return pts


def resample(pts, n):
    """Evenly spaced points along a polyline (by arc length)."""
    d = [0.0]
    for a, b in zip(pts, pts[1:]):
        d.append(d[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    total = d[-1] or 1
    out, j = [], 0
    for k in range(n):
        s = total * k / (n - 1)
        while j < len(d) - 2 and d[j + 1] < s:
            j += 1
        seg = (d[j + 1] - d[j]) or 1
        t = (s - d[j]) / seg
        out.append((C.lerp(pts[j][0], pts[j + 1][0], t), C.lerp(pts[j][1], pts[j + 1][1], t)))
    return out


def bezier_path(p0, p1, bend, n=80):
    mx, my = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
    nx, ny = -(p1[1] - p0[1]), p1[0] - p0[0]
    cx, cy = mx + nx * bend, my + ny * bend
    pts = []
    for k in range(n):
        t = k / (n - 1)
        x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * cx + t * t * p1[0]
        y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * cy + t * t * p1[1]
        pts.append((x, y))
    return pts


def make_agent(name, color, strength, radius=AR):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, segments=24, ring_count=12)
    ob = bpy.context.active_object
    ob.name = name
    bpy.ops.object.shade_smooth()
    mat, _ = C.emission(name + "_m", color, strength)
    ob.data.materials.append(mat)
    return ob


def make_trail(name, pts3, color, strength):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = 0.011
    cu.bevel_resolution = 2
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts3) - 1)
    for i, p in enumerate(pts3):
        sp.points[i].co = (*p, 1)
    ob = bpy.data.objects.new(name, cu)
    scene.collection.objects.link(ob)
    mat, _ = C.emission(name + "_m", color, strength)
    ob.data.materials.append(mat)
    return ob


def animate(name, path2d, f0, f1, color, strength, ease=C.ease_out_expo, jitter_after=None, trail=True, seed=0):
    pts = resample(path2d, 200)
    pts3 = [(x, y, zof(x, y)) for x, y in pts]
    ob = make_agent(name, color, strength)
    tr = make_trail(name + "_trail", [(x, y, z - AR * 0.55) for x, y, z in pts3], color, strength * 0.35) if trail else None
    rnd = random.Random(seed)
    ph = rnd.uniform(0, 6.28)
    for f in range(1, FRAMES + 1):
        t = ease((f - f0) / (f1 - f0))
        idx = t * (len(pts3) - 1)
        i = min(int(idx), len(pts3) - 2)
        u = idx - i
        p = C.vlerp(pts3[i], pts3[i + 1], u)
        if jitter_after is not None and f > f1 - 4:
            # stalled: small restless circling on the summit
            k = (f - (f1 - 4)) / 24.0
            a = ph + k * 7.0
            jr = 0.11 * min(1, k * 3)
            x, y = p[0] + jr * math.cos(a), p[1] + jr * math.sin(a)
            p = (x, y, zof(x, y))
        ob.location = p
        ob.keyframe_insert("location", frame=f)
        if tr:
            tr.data.bevel_factor_end = max(0.0, min(1.0, t))
            tr.data.keyframe_insert("bevel_factor_end", frame=f)
    C.linearize(ob)
    if tr:
        C.linearize(tr.data)
    return ob


PALE = C.srgb("c9d2da")
# uniform team: tight cluster lower-left, all climb the nearest hill (A) and stall
pale_starts = [(-5.1 + 0.4 * math.cos(a), -1.6 + 0.34 * math.sin(a)) for a in np.linspace(0, 2 * np.pi, 7, endpoint=False)]
pale_starts.append((-5.1, -1.6))
for k, (sx, sy) in enumerate(pale_starts):
    # head for the nearest big hill (A), finish by true gradient ascent so they top out and stall
    path = bezier_path((sx, sy), (PA[0] - 0.25, PA[1] - 0.35), 0.12 * (1 if k % 2 else -1))
    path = path[:-6] + ascend(*path[-6])
    animate(f"pale{k}", path, 2 + k % 3, STALL, PALE, 1.6, ease=C.smooth, jitter_after=True, seed=k)

# diverse team: starts spread along the valley, fans out to different hills
TEAL_A = C.srgb("3fb3a8")
GOLD_A = C.srgb("f0b84f")
CREAM_A = C.srgb("f3efe7")
NAVYL_A = C.srgb("6f9ccc")
start = (-0.9, -0.9)
team = [
    ("teal0", TEAL_A, (0.35, 2.55), 0.25, 14, 52),
    ("teal1", TEAL_A, (-2.3, -3.2), -0.2, 16, 50),
    ("cream0", CREAM_A, (0.2, -2.85), 0.15, 12, 46),
    ("cream1", CREAM_A, (-1.6, 3.1), 0.3, 15, 54),
    ("navy0", NAVYL_A, (6.1, 2.5), -0.12, 18, 60),
    ("navy1", NAVYL_A, (4.6, -3.6), 0.18, 17, 58),
    ("gold0", GOLD_A, PB, -0.18, 14, SUMMIT),
]
for k, (name, col, end, bend, f0, f1) in enumerate(team):
    s = (start[0] + 0.25 * math.cos(k), start[1] + 0.2 * math.sin(k))
    path = bezier_path(s, end, bend)
    if name == "gold0":
        # finish the last stretch by real gradient ascent so it truly tops out
        path = path[:-8] + ascend(*path[-8])
    animate(name, path, f0, f1, col, 3.0 if name != "gold0" else 6.0, ease=C.ease_in_out_expo if name == "gold0" else C.ease_out_expo, seed=10 + k)

# ---------------------------------------------------------------- peak beacon
peak_z = zof(*PB)
bpy.ops.mesh.primitive_cylinder_add(radius=0.03, depth=6.0, location=(PB[0], PB[1], peak_z + 3.0), vertices=24)
beam = bpy.context.active_object
beam_m = bpy.data.materials.new("beam")
beam_m.use_nodes = True
bn = beam_m.node_tree.nodes
bl = beam_m.node_tree.links
bn.clear()
o = bn.new("ShaderNodeOutputMaterial")
em = bn.new("ShaderNodeEmission")
em.inputs["Color"].default_value = (*C.srgb("ffd890"), 1)
tc = bn.new("ShaderNodeTexCoord")
sx = bn.new("ShaderNodeSeparateXYZ")
bl.new(tc.outputs["Generated"], sx.inputs[0])
fade = bn.new("ShaderNodeMapRange")
bl.new(sx.outputs["Z"], fade.inputs["Value"])
fade.inputs["To Min"].default_value = 1.0
fade.inputs["To Max"].default_value = 0.0
pw = bn.new("ShaderNodeMath")
pw.operation = "POWER"
bl.new(fade.outputs[0], pw.inputs[0])
pw.inputs[1].default_value = 2.2
mul = bn.new("ShaderNodeMath")
mul.operation = "MULTIPLY"
bl.new(pw.outputs[0], mul.inputs[0])
mul.name = "beam_strength"
bl.new(mul.outputs[0], em.inputs["Strength"])
tr_ = bn.new("ShaderNodeBsdfTransparent")
mix = bn.new("ShaderNodeMixShader")
bl.new(pw.outputs[0], mix.inputs[0])
bl.new(tr_.outputs[0], mix.inputs[1])
bl.new(em.outputs[0], mix.inputs[2])
bl.new(mix.outputs[0], o.inputs[0])
beam.data.materials.append(beam_m)
bs = mul.inputs[1]
for f, v in [(1, 0.0), (LIGHT - 1, 0.0), (LIGHT, 60.0), (LIGHT + 3, 30.0), (LIGHT + 12, 14.0), (FRAMES, 11.0)]:
    bs.default_value = v
    bs.keyframe_insert("default_value", frame=f)
beam.scale = (1, 1, 0.001)
beam.keyframe_insert("scale", frame=LIGHT - 1)
for f in range(LIGHT, LIGHT + 10):
    beam.scale = (1, 1, max(0.001, C.ease_out_expo((f - LIGHT) / 9)))
    beam.location = (PB[0], PB[1], peak_z + 3.0 * beam.scale[2])
    beam.keyframe_insert("scale", frame=f)
    beam.keyframe_insert("location", frame=f)
beam.location = (PB[0], PB[1], peak_z)
beam.scale = (1, 1, 0.001)
beam.keyframe_insert("location", frame=1)
beam.keyframe_insert("location", frame=LIGHT - 1)
C.linearize(beam)

# point light at the summit that flares on the hit
pl = bpy.data.lights.new("summit", "POINT")
pl.color = C.srgb("ffcf7a")
pl.shadow_soft_size = 0.3
pl.volume_factor = 0.0  # no volumetric shafts: EEVEE froxels showed stair-step artifacts
plo = bpy.data.objects.new("summit", pl)
scene.collection.objects.link(plo)
plo.location = (PB[0], PB[1], peak_z + 0.35)
for f, v in [(1, 0), (LIGHT - 1, 0), (LIGHT, 900), (LIGHT + 4, 380), (LIGHT + 16, 220), (FRAMES, 200)]:
    pl.energy = v
    pl.keyframe_insert("energy", frame=f)

# ---------------------------------------------------------------- lighting / world
C.world(C.srgb("030c18"), 1.0)
key = C.area("key", 600, 10, (-6, 8, 9), (0.75, 0.85, 1.0), target=(0, 0, 0))
rim = C.area("rim", 900, 8, (4, 10, 3), (0.6, 0.75, 1.0), target=(1, 0, 1))
scene.eevee.use_volumetric_shadows = False
# thin atmospheric haze with a world volume
w = scene.world
vol = w.node_tree.nodes.new("ShaderNodeVolumePrincipled")
vol.inputs["Density"].default_value = 0.012
vol.inputs["Color"].default_value = (*C.srgb("6a8fb8"), 1)
w.node_tree.links.new(vol.outputs[0], w.node_tree.nodes["World Output"].inputs["Volume"])
scene.eevee.volumetric_end = 40

# ---------------------------------------------------------------- camera
cam, cd, focus, tgt = C.camera(lens=32, fstop=2.0)
keys = [
    # frame, cam loc, target, focus loc, lens
    (1, (-8.6, -8.4, 3.2), (-3.6, 0.0, 0.7), (-5.2, -1.6, 0.4), 30),
    (STALL, (-4.6, -8.8, 4.4), (-2.1, 0.5, 1.1), (-2.6, 0.9, 1.4), 31),
    (SUMMIT, (0.9, -9.2, 4.8), (2.0, 0.0, 1.5), (2.9, -0.2, 2.6), 33),
    (FRAMES, (2.0, -9.3, 5.1), (2.6, 0.1, 1.7), (2.9, -0.2, 2.6), 34),
]


def catmull(points, t):
    """Smooth path through keys; t in [0, len-1]."""
    i = min(int(t), len(points) - 2)
    u = t - i
    p0 = Vector(points[max(i - 1, 0)])
    p1 = Vector(points[i])
    p2 = Vector(points[i + 1])
    p3 = Vector(points[min(i + 2, len(points) - 1)])
    return 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3)


kf = [k[0] for k in keys]
for f in range(1, FRAMES + 1):
    # map frame to key-index space, then ease the whole move (fast start, gentle settle)
    g = C.smooth((f - 1) / (FRAMES - 1)) * 0.5 + ((f - 1) / (FRAMES - 1)) * 0.5
    ff = 1 + g * (FRAMES - 1)
    j = 0
    while j < len(kf) - 2 and ff > kf[j + 1]:
        j += 1
    t = j + (ff - kf[j]) / (kf[j + 1] - kf[j])
    cam.location = catmull([k[1] for k in keys], t)
    tgt.location = catmull([k[2] for k in keys], t)
    focus.location = catmull([k[3] for k in keys], t)
    cd.lens = C.lerp(keys[j][4], keys[j + 1][4], t - j)
    cam.keyframe_insert("location", frame=f)
    tgt.keyframe_insert("location", frame=f)
    focus.keyframe_insert("location", frame=f)
    cd.keyframe_insert("lens", frame=f)
for o in (cam, tgt, focus, cd):
    C.linearize(o)

# ---------------------------------------------------------------- label
LABEL_ON = '--label' in argv  # off by default: camera DOF blurs a camera-parented label; overlay in edit
if LABEL_ON:
  bpy.ops.object.text_add()
  lab = bpy.context.active_object
  lab.data.body = "Hong & Page, 2004"
  lab.data.font = bpy.data.fonts.load(C.HELVETICA)
  lab.data.align_x = "CENTER"
  lab.data.size = 0.022
  lab.parent = cam
  lab.location = (0, -0.235, -1.0)
  lab.rotation_euler = (0, 0, 0)
  lm = bpy.data.materials.new("label")
  lm.use_nodes = True
  ln = lm.node_tree.nodes
  ln.clear()
  lo = ln.new("ShaderNodeOutputMaterial")
  le = ln.new("ShaderNodeEmission")
  le.inputs["Color"].default_value = (*C.srgb("e9e3d6"), 1)
  le.inputs["Strength"].default_value = 1.0
  lt = ln.new("ShaderNodeBsdfTransparent")
  lmx = ln.new("ShaderNodeMixShader")
  lm.node_tree.links.new(lt.outputs[0], lmx.inputs[1])
  lm.node_tree.links.new(le.outputs[0], lmx.inputs[2])
  lm.node_tree.links.new(lmx.outputs[0], lo.inputs[0])
  lab.data.materials.append(lm)
  fac = lmx.inputs[0]
  for f, v in [(1, 0.0), (LABEL, 0.0), (LABEL + 10, 1.0), (FRAMES, 1.0)]:
      fac.default_value = v
      fac.keyframe_insert("default_value", frame=f)
  lab.visible_shadow = False

C.compositor(glare_threshold=0.8)
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "scene_d.blend"))
C.render(scene, OUT, argv, arg, "D")
