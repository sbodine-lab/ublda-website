"""UBLDA editorial film, built in Blender. Five short still-life scenes on
disability and business, then the mark (rendered by mark_film.py).

  blender -b -P editorial_film.py -- --scene keys --out DIR/ [--still N] [--samples 40] [--scale 100]

Scenes: keys (typewriter, early 1800s), curb (curb cuts), grip (OXO Good Grips
peeler, 1990), captions (open captions, 1972), field (1 in 6 people).
Everything is modelled procedurally here; textures are drawn with PIL.
"""
import bpy, math, os, sys, random
from mathutils import Vector, Euler

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default

SCENE = arg("--scene", "keys")
OUT = arg("--out", "/tmp/editorial/")
STILL = arg("--still", -1)
SAMPLES = arg("--samples", 40)
SCALE = arg("--scale", 100)
FRAMES = arg("--frames", 120)
HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, "textures")
os.makedirs(TEX, exist_ok=True)
random.seed(7)

# ------------------------------------------------------------------ setup
bpy.ops.wm.read_factory_settings(use_empty=True)
import addon_utils
addon_utils.enable("cycles", default_set=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
pr = bpy.context.preferences.addons["cycles"].preferences
pr.compute_device_type = "METAL"
pr.get_devices()
for d in pr.devices:
    d.use = d.type == "METAL"
sc.cycles.device = "GPU"
sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
sc.cycles.denoiser = "OPENIMAGEDENOISE"
sc.render.fps = 24
sc.frame_start, sc.frame_end = 1, FRAMES
sc.render.use_motion_blur = True
sc.render.motion_blur_shutter = 0.5
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.render.resolution_x, sc.render.resolution_y = 1440, 810
sc.render.resolution_percentage = SCALE
sc.render.filepath = OUT
sc.render.image_settings.file_format = "PNG"

def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)

def mat(name, color, rough=0.5, metal=0.0, coat=0.0, transmission=0.0, bump=0.02,
        bump_scale=160, image=None, emission=None, emission_strength=0.0, sss=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1) if len(color) == 3 else color
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Transmission Weight"].default_value = transmission
    b.inputs["Subsurface Weight"].default_value = sss
    if image:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(image)
        tex.extension = "CLIP"
        nt.links.new(tex.outputs["Color"], b.inputs["Base Color"])
        if emission:
            nt.links.new(tex.outputs["Color"], b.inputs["Emission Color"])
            b.inputs["Emission Strength"].default_value = emission_strength
    if bump:
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = bump_scale
        n.inputs["Detail"].default_value = 8
        bp = nt.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = bump
        nt.links.new(n.outputs["Fac"], bp.inputs["Height"])
        nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m

def mottle(m, scale=6, amount=0.18):
    """Mix a large soft noise into the base color so surfaces are uneven."""
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    base = tuple(b.inputs["Base Color"].default_value)
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = scale
    n.inputs["Detail"].default_value = 10
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = tuple(c * (1 - amount) for c in base[:3]) + (1,)
    ramp.color_ramp.elements[1].color = tuple(min(1, c * (1 + amount)) for c in base[:3]) + (1,)
    nt.links.new(n.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m

def link(ob):
    if ob.name not in sc.collection.objects:
        sc.collection.objects.link(ob)
    return ob

def add(prim, **kw):
    getattr(bpy.ops.mesh, "primitive_" + prim + "_add")(**kw)
    return bpy.context.active_object

def bevel(ob, width=0.01, segments=3):
    m = ob.modifiers.new("bevel", "BEVEL")
    m.width, m.segments = width, segments
    m.limit_method = "ANGLE"
    return ob

def smooth(ob):
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob

def world(color, strength=1.0):
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = (*color, 1)
    w.node_tree.nodes["Background"].inputs["Strength"].default_value = strength

def hide(ob):
    ob.visible_camera = ob.visible_glossy = ob.visible_transmission = False
    return ob

def sun_through_window(rot_deg, energy=5, color=(1, 0.86, 0.68), angle=1.2,
                       W=4.6, H=5.2, slat=0.36, drift=(0.2, -0.3, 0), dist=9):
    s = bpy.data.lights.new("sun", "SUN")
    s.energy, s.color, s.angle = energy, color, math.radians(angle)
    so = link(bpy.data.objects.new("sun", s))
    so.rotation_euler = Euler([math.radians(a) for a in rot_deg])
    d = so.rotation_euler.to_matrix() @ Vector((0, 0, 1))
    win = link(bpy.data.objects.new("window", None))
    win.location = d * dist
    win.rotation_euler = so.rotation_euler
    def occ(sx, sy, x, y):
        o = hide(add("cube", size=1))
        o.scale = (sx, sy, 0.02)
        o.parent = win
        o.location = (x, y, 0)
    occ(60, 30, 0, H / 2 + 15)
    occ(60, 30, 0, -H / 2 - 15)
    occ(30, H, W / 2 + 15, 0)
    occ(30, H, -W / 2 - 15, 0)
    occ(0.08, H, 0.35, 0)
    if slat:
        for i in range(int(H / slat)):
            occ(W, slat * 0.38, 0, -H / 2 + slat / 2 + i * slat)
    win.keyframe_insert("location", frame=1)
    win.location = d * dist + Vector(drift)
    win.keyframe_insert("location", frame=FRAMES)
    return so

def area(name, energy, size, loc, color=(1, 1, 1), target=(0, 0, 0)):
    l = bpy.data.lights.new(name, "AREA")
    l.energy, l.size, l.color = energy, size, color
    ob = link(bpy.data.objects.new(name, l))
    ob.location = loc
    ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    ob.visible_camera = False
    return ob

def camera(keys, lens=50, fstop=2.8, focus_keys=None):
    """keys: list of (frame, location, target)"""
    cd = bpy.data.cameras.new("cam")
    cd.lens = lens
    cd.dof.use_dof = True
    cd.dof.aperture_fstop = fstop
    cam = link(bpy.data.objects.new("cam", cd))
    sc.camera = cam
    tgt = link(bpy.data.objects.new("target", None))
    c = cam.constraints.new("TRACK_TO")
    c.target, c.track_axis, c.up_axis = tgt, "TRACK_NEGATIVE_Z", "UP_Y"
    foc = link(bpy.data.objects.new("focus", None))
    cd.dof.focus_object = foc
    for f, loc, t in keys:
        cam.location = loc
        cam.keyframe_insert("location", frame=f)
        tgt.location = t
        tgt.keyframe_insert("location", frame=f)
    for f, loc in (focus_keys or [(k[0], k[2]) for k in keys]):
        foc.location = loc
        foc.keyframe_insert("location", frame=f)
    return cam, cd

def ease_all():
    for ob in list(bpy.data.objects) + list(bpy.data.cameras):
        ad = getattr(ob, "animation_data", None)
        if not ad or not ad.action:
            continue
        for fc in getattr(ad.action, "fcurves", []):
            for kp in fc.keyframe_points:
                kp.interpolation = "BEZIER"
                kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"

# ------------------------------------------------------------------ textures
# textures are drawn by make_textures.py (system Python with PIL)
def key_texture(ch):
    return os.path.join(TEX, f"key_{ord(ch)}.png")

# ------------------------------------------------------------------ scenes
def scene_keys():
    """Rows of round typewriter keys. The camera glides low across them and
    one key presses down."""
    world(srgb("1A2228"), 1.0)
    base = add("cube", size=1, location=(0, 0, -0.06))
    base.scale = (6, 4, 0.1)
    bevel(base, 0.02)
    base.data.materials.append(mat("base", srgb("1C2621"), 0.35, metal=0.6, coat=0.5, bump=0.01))
    chrome = mat("chrome", (0.8, 0.8, 0.8), 0.18, metal=1.0, bump=0.005)
    stemm = mat("stem", (0.05, 0.05, 0.05), 0.4, metal=0.8)
    rows = ["1234567890", "QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM,."]
    pressed = None
    for r, row in enumerate(rows):
        for i, ch in enumerate(row):
            x = -1.35 + i * 0.3 + r * 0.12
            y = 0.62 - r * 0.32
            z = 0.32 + r * 0.06
            key = link(bpy.data.objects.new("key_" + ch, None))
            key.location = (x, y, z)
            top = add("cylinder", radius=0.115, depth=0.035, vertices=48)
            top.parent = key
            top.location = (0, 0, 0)
            smooth(bevel(top, 0.006))
            # top face: glass over printed paper; use paper texture on the top only
            m = mat("k" + ch, srgb("ECE7DA"), 0.12, coat=1.0, image=key_texture(ch), bump=0.004)
            top.data.materials.append(m)
            top.data.uv_layers.new()
            # simple planar UVs from x/y
            for loop in top.data.loops:
                v = top.data.vertices[loop.vertex_index].co
                top.data.uv_layers[0].data[loop.index].uv = (0.5 + v.x / 0.23, 0.5 + v.y / 0.23)
            ring = add("torus", major_radius=0.118, minor_radius=0.012, major_segments=64)
            ring.parent = key
            ring.location = (0, 0, 0.012)
            smooth(ring).data.materials.append(chrome)
            stem = add("cylinder", radius=0.014, depth=0.45, vertices=16)
            stem.parent = key
            stem.location = (0, 0, -0.24)
            stem.rotation_euler = (math.radians(-12), 0, 0)
            stem.data.materials.append(stemm)
            if ch == "A":
                pressed = key
    # the A key presses and releases
    pz = pressed.location.z
    for f, dz in ((44, 0), (50, -0.07), (58, -0.07), (66, 0)):
        pressed.location.z = pz + dz
        pressed.keyframe_insert("location", frame=f)
    sun_through_window((-38, -52, 20), energy=6.5, slat=0.42)
    area("fill", 160, 5, (2, -4, 4), (0.75, 0.85, 1.0))
    area("rim", 220, 2, (-2, 3, 1.4), (0.9, 0.95, 1.0))
    camera([(1, (-1.5, -1.7, 1.25), (-0.6, 0.15, 0.33)),
            (FRAMES, (0.2, -1.45, 1.4), (0.1, 0.25, 0.33))], lens=60, fstop=1.8,
           focus_keys=[(1, (-0.8, 0.0, 0.38)), (40, pressed.location.copy()), (FRAMES, pressed.location.copy())])

def scene_curb():
    """Concrete steps beside a long ramp with a steel handrail, in low evening
    sun. The camera drifts up the ramp."""
    world(srgb("5E6E7C"), 0.35)
    concrete = mottle(mat("concrete", srgb("B5AEA2"), 0.85, bump=0.35, bump_scale=70), 4, 0.25)
    wallm = mottle(mat("wallc", srgb("8F8A82"), 0.9, bump=0.3, bump_scale=40), 3, 0.3)
    steel = mat("rail", (0.75, 0.76, 0.78), 0.25, metal=1.0, bump=0.003)
    ground = add("plane", size=60)
    ground.data.materials.append(concrete)
    rise, run, n = 0.15, 0.32, 8
    top = rise * n
    # steps on the left, landing at the back
    for i in range(n):
        st = add("cube", size=1)
        st.scale = (2.2, run * (n - i), rise)
        st.location = (-2.0, -run * (n - i) / 2 + run * n / 2 - run * n / 2 + 1.3 - run * 0 , rise * i + rise / 2)
        st.location.y = 1.3 + run * n / 2 - run * (n - i) / 2 - run * n / 2 + run * i / 2 + 0.0
        bevel(st, 0.01).data.materials.append(concrete)
    land = add("cube", size=1, location=(0, 2.9, top / 2))
    land.scale = (8, 2.4, top)
    land.data.materials.append(concrete)
    # ramp on the right: long gentle slope (1:12) rising toward the landing
    L = top * 12 * 0.5
    ramp = add("cube", size=1)
    ramp.scale = (1.8, L, 0.12)
    ang = math.atan2(top, L)
    ramp.rotation_euler = (ang, 0, 0)
    ramp.location = (1.2, 1.7 - L / 2 * math.cos(ang), top / 2)
    ramp.data.materials.append(concrete)
    side = add("cube", size=1)
    side.scale = (0.16, L, top)
    side.location = (2.2, ramp.location.y, top / 2)
    for v in side.data.vertices:
        if v.co.y < 0 and v.co.z > 0:
            v.co.z = -0.5
    side.data.materials.append(wallm)
    # handrails: posts and a sloped rail on both sides of the ramp
    for x in (0.32, 2.1):
        for k in range(5):
            t = k / 4
            y = ramp.location.y - L / 2 + t * L
            z0 = t * top
            post = add("cylinder", radius=0.025, depth=0.9, vertices=16, location=(x, y, z0 + 0.45))
            smooth(post).data.materials.append(steel)
        rail = add("cylinder", radius=0.025, depth=math.hypot(L, top) + 0.4, vertices=16)
        rail.rotation_euler = (math.radians(90) - ang, 0, 0)
        rail.location = (x, ramp.location.y, top / 2 + 0.9)
        smooth(rail).data.materials.append(steel)
    back = add("cube", size=1, location=(0, 4.4, 2.2))
    back.scale = (14, 0.3, 4.4)
    back.data.materials.append(wallm)
    sun_through_window((-72, 0, -62), energy=6.5, slat=0, W=40, H=40, color=(1.0, 0.74, 0.5), angle=0.5)
    area("sky", 60, 12, (-2, -8, 8), (0.55, 0.68, 0.95))
    camera([(1, (2.4, -6.2, 1.1), (0.1, 1.2, 0.55)),
            (FRAMES, (1.7, -5.0, 1.25), (0.1, 1.3, 0.6))], lens=40, fstop=5.6,
           focus_keys=[(1, (1.2, 0.0, 0.4)), (FRAMES, (1.2, 0.8, 0.7))])

def scene_grip():
    """A swivel peeler with a fat ribbed handle on linen; the camera orbits."""
    world(srgb("D9D6CF"), 0.5)
    linen = mottle(mat("linen", srgb("DCD5C7"), 0.95, bump=0.2, bump_scale=420), 5, 0.08)
    table = add("plane", size=20)
    table.data.materials.append(linen)
    rubber = mat("rubber", srgb("1E1F1F"), 0.62, bump=0.03)
    steel = mat("steel", (0.85, 0.85, 0.86), 0.22, metal=1.0, bump=0.004)
    rig = link(bpy.data.objects.new("peeler", None))
    rig.rotation_euler = (0, 0, math.radians(25))
    # handle: an oval bar with soft fins along both sides
    h = add("cylinder", radius=0.16, depth=1.25, vertices=64)
    h.rotation_euler = (0, math.radians(90), 0)
    h.scale = (1, 1.0, 0.72)
    h.location = (-0.15, 0, 0.12)
    h.parent = rig
    smooth(bevel(h, 0.06, 6)).data.materials.append(rubber)
    for i in range(9):
        r = add("torus", major_radius=0.135, minor_radius=0.03, major_segments=64,
                location=(-0.05 + i * 0.065, 0, 0.12))
        r.rotation_euler = (0, math.radians(90), 0)
        r.scale = (0.72, 1.0, 1.0)
        r.parent = rig
        smooth(r).data.materials.append(rubber)
    hole = add("torus", major_radius=0.05, minor_radius=0.014, location=(-0.68, 0, 0.235))
    hole.parent = rig
    smooth(hole).data.materials.append(steel)
    # neck and the U-frame holding the blade
    neck = add("cylinder", radius=0.05, depth=0.3, vertices=32, location=(0.56, 0, 0.12))
    neck.rotation_euler = (0, math.radians(90), 0)
    neck.parent = rig
    smooth(neck).data.materials.append(steel)
    for s in (-1, 1):
        arm = add("cylinder", radius=0.022, depth=0.55, vertices=24)
        arm.location = (0.9, s * 0.16, 0.12)
        arm.rotation_euler = (0, math.radians(90), 0)
        arm.parent = rig
        smooth(arm).data.materials.append(steel)
    cross = add("cylinder", radius=0.022, depth=0.34, vertices=24, location=(0.66, 0, 0.12))
    cross.rotation_euler = (math.radians(90), 0, 0)
    cross.parent = rig
    smooth(cross).data.materials.append(steel)
    blade = add("cube", size=1, location=(0.92, 0, 0.12))
    blade.scale = (0.46, 0.2, 0.012)
    blade.rotation_euler = (math.radians(18), 0, 0)
    blade.parent = rig
    bevel(blade, 0.004).data.materials.append(steel)
    slot = add("cube", size=1, location=(0.92, 0, 0.132))
    slot.scale = (0.36, 0.025, 0.012)
    slot.rotation_euler = (math.radians(18), 0, 0)
    slot.parent = rig
    slot.data.materials.append(mat("slot", (0.02, 0.02, 0.02), 0.3))
    # two apples, one with a long peel curl beside it
    apple = mat("apple", srgb("B8322A"), 0.35, coat=0.6, sss=0.1, bump=0.01)
    a = add("uv_sphere", radius=0.3, location=(-1.3, 1.3, 0.27))
    a.scale = (1, 1, 0.9)
    smooth(a).data.materials.append(apple)
    sun_through_window((-48, -40, 30), energy=4.6, slat=0.5)
    area("fill", 80, 5, (-3, -3, 3), (0.85, 0.9, 1.0))
    camera([(1, (-0.6, -2.1, 0.8), (0.3, 0.05, 0.12)),
            (FRAMES, (0.9, -1.9, 0.95), (0.15, 0.1, 0.12))], lens=55, fstop=2.0,
           focus_keys=[(1, (0.15, -0.1, 0.15)), (FRAMES, (0.15, -0.1, 0.15))])

def captions_texture():
    return os.path.join(TEX, "screen_captions.png")

def scene_captions():
    """A phone stands on a dark desk playing a clip from our December panel,
    with captions on. The camera pushes in until the captions fill the frame."""
    world(srgb("0C1116"), 0.5)
    desk = add("plane", size=20)
    desk.data.materials.append(mat("desk", srgb("2A2522"), 0.42, coat=0.3, bump=0.06, bump_scale=30))
    body = add("cube", size=1, location=(0.4, 0, 0.98))
    body.scale = (0.9, 0.06, 1.95)
    body.rotation_euler = (math.radians(-8), 0, math.radians(-12))
    smooth(bevel(body, 0.1, 8)).data.materials.append(mat("phone", srgb("2B3036"), 0.25, metal=0.9))
    scr = add("plane", size=1)
    scr.scale = (0.84, 1.88, 1)
    scr.parent = body
    scr.location = (0, -0.51, 0)
    scr.rotation_euler = (math.radians(90), 0, 0)
    scr.scale = (0.92, 0.96, 1)
    m = mat("screen", (0, 0, 0), 0.08, coat=1.0, image=captions_texture(), emission=True,
            emission_strength=1.6, bump=0)
    scr.data.materials.append(m)
    stand = add("cube", size=1, location=(0.4, 0.28, 0.25))
    stand.scale = (0.5, 0.5, 0.5)
    stand.rotation_euler = (math.radians(-8), 0, math.radians(-12))
    stand.data.materials.append(mat("stand", srgb("6E7A82"), 0.3, metal=1.0))
    mug = add("cylinder", radius=0.22, depth=0.5, vertices=48, location=(-0.9, 0.5, 0.25))
    smooth(bevel(mug, 0.02)).data.materials.append(mat("mug", srgb("E9E4DA"), 0.3, coat=0.5))
    sun_through_window((-60, -35, 50), energy=2.2, slat=0.38, color=(1, 0.82, 0.6))
    area("practical", 30, 1.2, (-1.6, -1.2, 2.6), (1, 0.78, 0.55))
    area("rim", 120, 2, (1.8, 2.2, 2.4), (0.75, 0.85, 1.0))
    camera([(1, (0.95, -4.4, 1.25), (0.35, 0, 1.0)),
            (FRAMES, (0.55, -2.35, 0.85), (0.32, 0, 0.62))], lens=50, fstop=2.0,
           focus_keys=[(1, (0.35, -0.12, 0.9)), (FRAMES, (0.33, -0.12, 0.62))])

def scene_field():
    """Thousands of small pawns on a pale table. One in six is in color.
    The camera starts on one of them and pulls back to show the whole field."""
    world(srgb("C7CCCF"), 0.6)
    table = add("plane", size=80)
    table.data.materials.append(mat("table", srgb("DCDDD8"), 0.8, bump=0.08, bump_scale=80))
    # pawn mesh: body + head, joined
    body = add("cylinder", radius=0.07, depth=0.16, vertices=32, location=(0, 0, 0.08))
    smooth(bevel(body, 0.03, 4))
    head = add("uv_sphere", radius=0.05, location=(0, 0, 0.22))
    smooth(head)
    bpy.ops.object.select_all(action="DESELECT")
    body.select_set(True)
    head.select_set(True)
    bpy.context.view_layer.objects.active = body
    for o in (body, head):
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier="bevel") if o.modifiers else None
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    pawn_mesh = body.data
    bpy.data.objects.remove(body)
    pawn_mesh.materials.append(None)
    neutral = mat("neutral", srgb("F1EFEA"), 0.55, sss=0.15, bump=0.01)
    colors = [mat("teal", srgb("67B8B3"), 0.45, coat=0.3), mat("navy", srgb("0E3A5E"), 0.4, coat=0.4),
              mat("gold", srgb("D9A84E"), 0.4, coat=0.3)]
    hero = None
    n = 0
    for i in range(-36, 37):
        for j in range(-22, 26):
            x = i * 0.24 + (0.12 if j % 2 else 0) + random.uniform(-0.02, 0.02)
            y = j * 0.22 + random.uniform(-0.02, 0.02)
            ob = link(bpy.data.objects.new(f"p{n}", pawn_mesh))
            ob.location = (x, y, 0)
            ob.rotation_euler.z = random.uniform(0, 6.28)
            colored = random.random() < 1 / 6
            ob.material_slots[0].link = "OBJECT"
            ob.material_slots[0].material = random.choice(colors) if colored else neutral
            if (i, j) == (2, 0):
                hero = ob
                ob.material_slots[0].material = colors[0]
            n += 1
    sun_through_window((-42, -30, 40), energy=4.2, slat=0, W=60, H=60, color=(1, 0.9, 0.78), angle=2.5)
    area("fill", 300, 20, (-6, -10, 12), (0.85, 0.9, 1.0))
    hx, hy = hero.location.x, hero.location.y
    camera([(1, (hx + 0.25, hy - 0.62, 0.32), (hx, hy, 0.15)),
            (int(FRAMES * 0.35), (hx + 0.5, hy - 1.6, 0.9), (hx, hy + 0.2, 0.1)),
            (FRAMES, (hx + 1.6, hy - 6.4, 4.6), (hx - 0.2, hy + 1.6, 0.0))], lens=45, fstop=2.4,
           focus_keys=[(1, (hx, hy, 0.15)), (FRAMES, (hx, hy, 0.15))])

{"keys": scene_keys, "curb": scene_curb, "grip": scene_grip,
 "captions": scene_captions, "field": scene_field}[SCENE]()
ease_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "blend", f"editorial_{SCENE}.blend"))

if STILL >= 0:
    sc.frame_set(STILL)
    sc.render.filepath = os.path.join(OUT, f"{SCENE}_{STILL:04d}.png")
    bpy.ops.render.render(write_still=True)
elif "--render" in argv:
    bpy.ops.render.render(animation=True)
