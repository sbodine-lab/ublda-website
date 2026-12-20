"""Scene F: "The mark" (4 s, 96 frames @ 24 fps).

The three UBLDA figures (shapes from ../mark_polys.json, logo colors teal / navy / gold) fly in
from three directions with fast, decelerating, slightly springy motion and lock together into
the logo: three quick seats (navy, gold, teal), a small impact pop and camera shake on the final
lock, then a glint on the teal apex and a light sweep. "Join UBLDA" in Palatino rises and fades
up below. The camera finishes front-on and is completely still from f72 to f96 (clean 1 s hold
that can loop or end the film).

Gold piece starts large and soft in the foreground near center at f1 (match-cut hook).
Key frames: navy seats f26 | gold seats f30 | teal seats = LOCK f34 | glint f36..46 |
sweep f38..56 | "Join UBLDA" fades f50..64 | camera still f72..96.

Run:
  blender -b -P scene_f_mark.py -- --out DIR [--stills 20,34,60,96] [--render] [--samples 64]
"""
import bpy, json, math, os, sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common_df as C

argv, arg = C.args()
OUT = arg("--out", "/tmp/scene_f")
FRAMES = 96
SEAT = {"navy": 26, "gold": 30, "teal": 34}
LOCK = 34
GLINT0 = 36
SWEEP0, SWEEP1 = 38, 56
TXT0, TXT1 = 50, 64
STILL_FROM = 72
scene = C.reset(FRAMES, samples=arg("--samples", 64), scale=arg("--scale", 100))
POLYS = json.load(open(os.path.join(C.ROOT, "mark_polys.json")))
MARK_UP = 0.42   # lift the mark so the wordmark fits below


# ---------------------------------------------------------------- materials (logo colors + sheen)
def piece_mat(name, color, rough, metal, coat):
    m = C.principled(name, color, rough=rough, metal=metal, coat=coat)
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    b = N["Principled BSDF"]
    geo = N.new("ShaderNodeNewGeometry")
    sep = N.new("ShaderNodeSeparateXYZ")
    L.new(geo.outputs["Position"], sep.inputs[0])
    zz = N.new("ShaderNodeMath"); zz.operation = "MULTIPLY"; zz.inputs[1].default_value = 0.6
    L.new(sep.outputs["Z"], zz.inputs[0])
    u = N.new("ShaderNodeMath"); u.operation = "ADD"
    L.new(sep.outputs["X"], u.inputs[0]); L.new(zz.outputs[0], u.inputs[1])
    pos = N.new("ShaderNodeValue")
    d = N.new("ShaderNodeMath"); d.operation = "SUBTRACT"
    L.new(u.outputs[0], d.inputs[0]); L.new(pos.outputs[0], d.inputs[1])
    a = N.new("ShaderNodeMath"); a.operation = "ABSOLUTE"
    L.new(d.outputs[0], a.inputs[0])
    band = N.new("ShaderNodeMapRange"); band.interpolation_type = "SMOOTHSTEP"
    L.new(a.outputs[0], band.inputs["Value"])
    band.inputs["From Min"].default_value = 0.22
    band.inputs["From Max"].default_value = 0.0
    k = N.new("ShaderNodeMath"); k.operation = "MULTIPLY"; k.inputs[1].default_value = 0.9
    L.new(band.outputs[0], k.inputs[0])
    b.inputs["Emission Color"].default_value = (*C.srgb("fff4dc"), 1)
    L.new(k.outputs[0], b.inputs["Emission Strength"])
    s = pos.outputs[0]
    for f in range(1, FRAMES + 1):
        t = (f - SWEEP0) / (SWEEP1 - SWEEP0)
        s.default_value = C.lerp(-2.2, 2.6, C.smooth(t)) if f >= SWEEP0 else -10
        s.keyframe_insert("default_value", frame=f)
    return m


MATS = {
    "teal": piece_mat("teal", C.LOGO_TEAL, 0.4, 0.0, 0.3),
    "navy": piece_mat("navy", C.LOGO_NAVY, 0.3, 0.0, 0.6),
    "gold": piece_mat("gold", C.LOGO_GOLD, 0.3, 0.25, 0.3),
}
DEPTH = {"teal": 0.0, "navy": -0.035, "gold": -0.07}   # toward camera (-y) = in front
THICK = 0.07


def make_piece(key):
    cu = bpy.data.curves.new(key, "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    cu.extrude = THICK / 2
    cu.bevel_depth = 0.01
    cu.bevel_resolution = 3
    cu.resolution_u = 2
    for poly in POLYS[key]:
        sp = cu.splines.new("POLY")
        sp.points.add(len(poly) - 1)
        for i, (px, py) in enumerate(poly):
            sp.points[i].co = ((px - 500) / 250, (515 - py) / 250, 0, 1)
        sp.use_cyclic_u = True
    ob = bpy.data.objects.new(key, cu)
    scene.collection.objects.link(ob)
    ob.data.materials.append(MATS[key])
    # pivot: an empty that carries the fly-in; the piece sits upright (curve XY -> world XZ)
    piv = bpy.data.objects.new(key + "_pivot", None)
    scene.collection.objects.link(piv)
    ob.parent = piv
    ob.rotation_euler = (math.radians(90), 0, 0)
    return ob, piv


pieces = {k: make_piece(k) for k in ("teal", "navy", "gold")}

# fly-in: start offsets (location, rotation in degrees) and durations
FLY = {
    "navy": ((-7.5, -1.5, 1.6), (25, -70, 40), 16),
    "gold": ((-1.2, -3.6, -0.3), (-20, 55, -25), 30),   # starts huge in the foreground, near center
    "teal": ((0.4, 3.0, -6.0), (-80, 10, 20), 18),
}


def arrive(t):
    """Fast travel that decelerates hard into place, then a tiny damped settle (overshoot ~1.5%)."""
    if t <= 0:
        return 0.0
    if t < 1:
        return 1 - (1 - t) ** 4
    return 1.0


for key, (ob, piv) in pieces.items():
    (ox, oy, oz), (rx, ry, rz), dur = FLY[key]
    seat = SEAT[key]
    f0 = seat - dur
    for f in range(1, FRAMES + 1):
        t = (f - f0) / dur
        e = arrive(t)
        loc = Vector((ox, oy, oz)) * (1 - e)
        rot = Vector((rx, ry, rz)) * (1 - e) ** 1.4
        # settle wobble after seating: small depth spring
        if f >= seat:
            tt = (f - seat) / 24.0
            loc.y += -0.05 * math.exp(-10 * tt) * math.sin(2 * math.pi * 2.2 * tt)
        piv.location = (loc.x, loc.y + DEPTH[key], loc.z + MARK_UP)
        piv.rotation_euler = tuple(math.radians(v) for v in rot)
        # lock pop: whole mark swells 3% on the final lock and springs back
        s = 1.0
        if f >= LOCK:
            tt = (f - LOCK) / 24.0
            s = 1 + 0.035 * math.exp(-9 * tt) * math.cos(2 * math.pi * 1.8 * tt)
        piv.scale = (s, s, s)
        piv.keyframe_insert("location", frame=f)
        piv.keyframe_insert("rotation_euler", frame=f)
        piv.keyframe_insert("scale", frame=f)
    C.linearize(piv)

# ---------------------------------------------------------------- glint on the teal apex
apex = Vector((0, -0.11, (515 - 310) / 250 + MARK_UP + 0.02))
gm, gfac, gem = C.fade_emission("glint", (1.0, 0.95, 0.85), 30.0)
glints = []
for ang, ln in ((0, 1.0), (90, 1.0), (45, 0.45), (-45, 0.45)):
    bpy.ops.mesh.primitive_plane_add(size=1, location=apex)
    g = bpy.context.active_object
    g.rotation_euler = (math.radians(90), math.radians(ang), 0)
    g.data.materials.append(gm)
    # taper the streak with a gradient: use object scale on a thin plane
    g.visible_shadow = False
    glints.append((g, ln))
# shape: streak alpha falls off from center via generated coords
nt = gm.node_tree
tc = nt.nodes.new("ShaderNodeTexCoord")
sx = nt.nodes.new("ShaderNodeSeparateXYZ")
nt.links.new(tc.outputs["Generated"], sx.inputs[0])
def falloff(sock_in):
    a = nt.nodes.new("ShaderNodeMath"); a.operation = "SUBTRACT"; a.inputs[1].default_value = 0.5
    nt.links.new(sock_in, a.inputs[0])
    b = nt.nodes.new("ShaderNodeMath"); b.operation = "ABSOLUTE"
    nt.links.new(a.outputs[0], b.inputs[0])
    c = nt.nodes.new("ShaderNodeMapRange")
    nt.links.new(b.outputs[0], c.inputs["Value"])
    c.inputs["From Max"].default_value = 0.5
    c.inputs["To Min"].default_value = 1.0
    c.inputs["To Max"].default_value = 0.0
    p = nt.nodes.new("ShaderNodeMath"); p.operation = "POWER"; p.inputs[1].default_value = 3.0
    nt.links.new(c.outputs[0], p.inputs[0])
    return p.outputs[0]
fx = falloff(sx.outputs["X"])
fy = falloff(sx.outputs["Y"])
prod = nt.nodes.new("ShaderNodeMath"); prod.operation = "MULTIPLY"
nt.links.new(fx, prod.inputs[0]); nt.links.new(fy, prod.inputs[1])
glob = nt.nodes.new("ShaderNodeMath"); glob.operation = "MULTIPLY"
nt.links.new(prod.outputs[0], glob.inputs[0])
mixnode = gfac.node
nt.links.new(glob.outputs[0], mixnode.inputs[0])
gk = glob.inputs[1]
for f in range(1, FRAMES + 1):
    t = (f - GLINT0) / 12.0
    v = math.sin(math.pi * C.clamp01(t)) ** 1.5 if 0 <= t <= 1 else 0.0
    gk.default_value = v
    gk.keyframe_insert("default_value", frame=f)
    for g, ln in glints:
        L_ = (0.15 + 1.25 * v) * ln
        g.scale = (L_, 0.018 + 0.02 * v, 1)
        g.rotation_euler[1] = g.rotation_euler[1] + 0.0  # static angle
        g.keyframe_insert("scale", frame=f)
for g, _ in glints:
    C.linearize(g)
C.linearize(gm.node_tree)

# ---------------------------------------------------------------- wordmark
cu = bpy.data.curves.new("join", "FONT")
cu.body = "Join UBLDA"
cu.font = bpy.data.fonts.load(C.PALATINO)
cu.size = 0.36
cu.align_x = "CENTER"
cu.extrude = 0.012
cu.bevel_depth = 0.003
cu.space_character = 1.06
txt = bpy.data.objects.new("join", cu)
scene.collection.objects.link(txt)
txt.rotation_euler = (math.radians(90), 0, 0)
tm = C.principled("join", C.CREAM, rough=0.4)
tm.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (*C.CREAM, 1)
tm.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.25
alpha = tm.node_tree.nodes["Principled BSDF"].inputs["Alpha"]
txt.data.materials.append(tm)
TZ = MARK_UP - 1.42
for f in range(1, FRAMES + 1):
    t = (f - TXT0) / (TXT1 - TXT0)
    e = C.ease_out_expo(t) if f >= TXT0 else 0
    alpha.default_value = C.smooth(t)
    alpha.keyframe_insert("default_value", frame=f)
    txt.location = (0, -0.02, TZ - 0.18 * (1 - e))
    txt.keyframe_insert("location", frame=f)
C.linearize(txt)
C.linearize(tm.node_tree)

# ---------------------------------------------------------------- set and light
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 7, 0))
wall = bpy.context.active_object
wall.scale = (60, 40, 1)
wall.rotation_euler = (math.radians(90), 0, 0)
wall.data.materials.append(C.principled("wall", C.srgb("0b2b4a"), rough=0.95))
C.world(C.srgb("020912"), 1.0)
# halo behind the mark on the wall
halo = C.area("halo", 700, 7, (0, 2.0, MARK_UP - 0.4), C.srgb("5d8fc4"), target=(0, 7, MARK_UP)).data
for f, v in [(1, 260), (LOCK - 1, 330), (LOCK, 900), (LOCK + 12, 520), (FRAMES, 480)]:
    halo.energy = v
    halo.keyframe_insert("energy", frame=f)
C.area("front", 70, 8, (0, -7, MARK_UP + 1.0), (1.0, 0.97, 0.92), target=(0, 0, MARK_UP))
C.area("key", 480, 5, (-3.5, -6, 4.5), (1.0, 0.95, 0.88), target=(0, 0, MARK_UP))
C.area("fill", 150, 6, (4, -5, 0), (0.75, 0.85, 1.0), target=(0, 0, MARK_UP))
C.area("rim", 420, 3, (2.5, 2.5, 3.5), (0.85, 0.92, 1.0), target=(0, 0, MARK_UP))

# ---------------------------------------------------------------- camera
cam, cd, focus, tgt = C.camera(lens=50, fstop=2.0)
END_LOC = Vector((0, -8.2, MARK_UP - 0.3))
for f in range(1, FRAMES + 1):
    t = C.clamp01((f - 1) / (STILL_FROM - 1))
    e = 1 - (1 - t) ** 3
    yaw = math.radians(C.lerp(-22, 0, e))
    dist = C.lerp(6.8, 8.2, e)
    h = C.lerp(-0.4, END_LOC.z, e)
    cl = Vector((math.sin(yaw) * dist, -math.cos(yaw) * dist, h))
    tl = Vector((0, 0, C.lerp(MARK_UP + 0.1, MARK_UP - 0.3, e)))
    if LOCK <= f < STILL_FROM:
        k = f - LOCK
        amp = 0.05 * math.exp(-k / 2.4)
        cl += Vector((amp * math.sin(k * 2.9), 0, amp * math.cos(k * 4.1)))
    if f >= STILL_FROM:
        cl, tl = END_LOC.copy(), Vector((0, 0, MARK_UP - 0.3))
    cam.location = cl
    tgt.location = tl
    focus.location = (0, -0.03, MARK_UP)
    cd.dof.aperture_fstop = C.lerp(1.8, 5.6, C.smooth((f - LOCK + 6) / 14))
    cam.keyframe_insert("location", frame=f)
    tgt.keyframe_insert("location", frame=f)
    cd.dof.keyframe_insert("aperture_fstop", frame=f)
focus.keyframe_insert("location", frame=1)
for o in (cam, tgt, cd):
    C.linearize(o)

C.compositor(glare_threshold=1.2, strength=0.5, size=0.6)
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "scene_f.blend"))
C.render(scene, OUT, argv, arg, "F")
