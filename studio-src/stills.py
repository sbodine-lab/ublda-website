"""Blender still lifes of club objects carrying the original UBLDA mark.
Used for menu thumbnails, chapter images and the partnership cards.

  blender -b -P stills.py -- --object pin --out DIR [--cpu] [--samples 96] [--size 1200]

Objects: pin, card, ticket, folio, report.  Textures come from make_textures.py,
mark shapes from mark_polys.json.
"""
import bpy, json, math, os, sys
from mathutils import Vector, Euler

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default

OBJ = arg("--object", "pin")
OUT = arg("--out", "/tmp/stills")
SAMPLES = arg("--samples", 96)
SIZE = arg("--size", 1200)
HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, "textures")
POLYS = json.load(open(os.path.join(HERE, "mark_polys.json")))

bpy.ops.wm.read_factory_settings(use_empty=True)
import addon_utils
addon_utils.enable("cycles", default_set=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
if "--cpu" in argv:
    sc.cycles.device = "CPU"
else:
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "METAL"
    pr.get_devices()
    for d in pr.devices:
        d.use = d.type == "METAL"
    sc.cycles.device = "GPU"
sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.render.resolution_x = sc.render.resolution_y = SIZE
sc.render.image_settings.file_format = "PNG"

def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)

def mat(name, color, rough=0.5, metal=0.0, coat=0.0, image=None, bump=0.02, bump_scale=200, sss=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.08
    b.inputs["Subsurface Weight"].default_value = sss
    if image:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(os.path.join(TEX, image))
        t.interpolation = "Cubic"
        nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    if bump:
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = bump_scale
        n.inputs["Detail"].default_value = 8
        bp = nt.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = bump
        nt.links.new(n.outputs["Fac"], bp.inputs["Height"])
        nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m

def add(prim, **kw):
    getattr(bpy.ops.mesh, "primitive_" + prim + "_add")(**kw)
    return bpy.context.active_object

def bevel(ob, w=0.004, seg=3):
    m = ob.modifiers.new("b", "BEVEL")
    m.width, m.segments = w, seg
    return ob

def printed_slab(name, w, h, t, image, side, rough=0.45, coat=0.0, loc=(0, 0, 0), rot=0.0):
    """A thin board with a printed top face."""
    root = bpy.data.objects.new(name, None)
    sc.collection.objects.link(root)
    body = add("cube", size=1)
    body.scale = (w, h, t)
    body.location = (0, 0, t / 2)
    bevel(body, min(0.006, t / 3)).data.materials.append(side)
    body.parent = root
    face = add("plane", size=1)
    face.scale = (w - 0.002, h - 0.002, 1)
    face.location = (0, 0, t + 0.0004)
    face.data.materials.append(mat(name + "_print", (1, 1, 1), rough, coat=coat, image=image, bump=0.01))
    face.parent = root
    root.location = loc
    root.rotation_euler = (0, 0, rot)
    return root

def mark_piece(name, polys, depth, z, material, scale=0.36):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    cu.extrude = depth / 2
    cu.bevel_depth = min(0.006, depth / 2.5)
    cu.bevel_resolution = 3
    for poly in polys:
        sp = cu.splines.new("POLY")
        sp.points.add(len(poly) - 1)
        for i, (px, py) in enumerate(poly):
            sp.points[i].co = ((px - 500) / 500 * scale, (500 - py) / 500 * scale, 0, 1)
        sp.use_cyclic_u = True
    ob = bpy.data.objects.new(name, cu)
    sc.collection.objects.link(ob)
    ob.location = (0, 0, z)
    ob.data.materials.append(material)
    return ob

# --------------------------------------------------------------- set
SETS = {  # surface color, object
    "pin": "C9D3CF", "card": "D3DADD", "ticket": "CFDEDB", "folio": "D8D3CA", "report": "DCDAD3",
}
surface = mat("surface", srgb(SETS[OBJ]), 0.92, bump=0.12, bump_scale=600)
table = add("plane", size=30)
table.data.materials.append(surface)
w = bpy.data.worlds.new("w")
sc.world = w
w.use_nodes = True
w.node_tree.nodes["Background"].inputs["Color"].default_value = (*srgb("D9DFE2"), 1)
w.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.55

sun = bpy.data.lights.new("sun", "SUN")
sun.energy, sun.color, sun.angle = 4.2, (1.0, 0.9, 0.78), math.radians(1.5)
so = bpy.data.objects.new("sun", sun)
sc.collection.objects.link(so)
so.rotation_euler = Euler((math.radians(-40), math.radians(-38), math.radians(28)))
d = so.rotation_euler.to_matrix() @ Vector((0, 0, 1))
win = bpy.data.objects.new("window", None)
sc.collection.objects.link(win)
win.location = d * 6 + Vector((0.6, 0.2, 0))
win.rotation_euler = so.rotation_euler
def occ(sx, sy, x, y):
    o = add("cube", size=1)
    o.scale = (sx, sy, 0.02)
    o.parent = win
    o.location = (x, y, 0)
    o.visible_camera = o.visible_glossy = False
W, H = 2.0, 2.4
occ(40, 20, 0, H / 2 + 10); occ(40, 20, 0, -H / 2 - 10); occ(20, H, W / 2 + 10, 0); occ(20, H, -W / 2 - 10, 0)
for i in range(int(H / 0.2)):
    occ(W, 0.07, 0, -H / 2 + 0.1 + i * 0.2)
fill = bpy.data.lights.new("fill", "AREA")
fill.energy, fill.size, fill.color = 60, 3, (0.85, 0.9, 1.0)
fo = bpy.data.objects.new("fill", fill)
sc.collection.objects.link(fo)
fo.location = (-2, -2.5, 2.5)
fo.rotation_euler = (Vector((0, 0, 0)) - fo.location).to_track_quat("-Z", "Y").to_euler()
fo.visible_camera = False

# --------------------------------------------------------------- objects
paper_side = mat("paper_side", srgb("EFECE4"), 0.7, bump=0.02)
target = Vector((0, 0, 0.0))
if OBJ == "pin":
    gold = mat("goldmetal", srgb("C9A45C"), 0.22, metal=1.0, bump=0.003)
    enamel = {k: mat("en_" + k, srgb(c), 0.18, coat=1.0, bump=0.002) for k, c in
              (("teal", "67B8B3"), ("navy", "0E3A5E"), ("gold", "E2B158"))}
    root = bpy.data.objects.new("pin", None)
    sc.collection.objects.link(root)
    base = mark_piece("base", POLYS["outline"], 0.03, 0.015, gold)
    base.parent = root
    for k, z in (("teal", 0.034), ("gold", 0.037), ("navy", 0.04)):
        p = mark_piece(k, POLYS[k], 0.008, z, enamel[k], scale=0.36)
        p.parent = root
    root.rotation_euler = (0, 0, math.radians(-14))
    cam_loc, lens = Vector((0.12, -0.38, 1.3)), 80
    target = Vector((0, 0.02, 0.02))
elif OBJ == "card":
    printed_slab("card2", 0.856, 0.54, 0.008, "card.png", paper_side, loc=(0.22, 0.26, 0), rot=math.radians(18))
    printed_slab("card", 0.856, 0.54, 0.008, "card.png", paper_side, coat=0.3, loc=(-0.05, -0.08, 0.009), rot=math.radians(-12))
    cam_loc, lens = Vector((0.4, -1.25, 1.35)), 70
elif OBJ == "ticket":
    for i, (x, y, r) in enumerate(((0.12, 0.2, 14), (0.04, 0.06, 6), (-0.06, -0.1, -5))):
        printed_slab(f"ticket{i}", 0.9, 0.36, 0.004, "ticket.png", paper_side, loc=(x, y, i * 0.0045), rot=math.radians(r))
    cam_loc, lens = Vector((0.2, -1.25, 1.4)), 62
elif OBJ == "folio":
    navy_cloth = mat("cloth", srgb("12385A"), 0.75, bump=0.25, bump_scale=900)
    pages = mat("pages", srgb("EEE8DA"), 0.8, bump=0.3, bump_scale=2000)
    root = bpy.data.objects.new("book", None)
    sc.collection.objects.link(root)
    blk = add("cube", size=1)
    blk.scale = (0.96, 1.36, 0.1)
    blk.location = (0.01, 0, 0.065)
    blk.data.materials.append(pages)
    blk.parent = root
    for z in (0.008, 0.122):
        board = add("cube", size=1)
        board.scale = (1.0, 1.4, 0.016)
        board.location = (0, 0, z)
        bevel(board, 0.005).data.materials.append(navy_cloth)
        board.parent = root
    spine = add("cylinder", radius=0.065, depth=1.4, vertices=32)
    spine.rotation_euler = (math.radians(90), 0, 0)
    spine.scale = (0.5, 1, 1)
    spine.location = (-0.5, 0, 0.065)
    spine.data.materials.append(navy_cloth)
    spine.parent = root
    face = add("plane", size=1)
    face.scale = (0.99, 1.39, 1)
    face.location = (0, 0, 0.1305)
    m = mat("folio_print", (1, 1, 1), 0.7, image="folio.png", bump=0.25, bump_scale=900)
    face.data.materials.append(m)
    face.parent = root
    ribbon = add("plane", size=1)
    ribbon.scale = (0.035, 0.3, 1)
    ribbon.location = (0.2, -0.82, 0.002)
    ribbon.data.materials.append(mat("ribbon", srgb("C99A45"), 0.4, sss=0.2, bump=0.01))
    ribbon.parent = root
    root.rotation_euler = (0, 0, math.radians(-16))
    cam_loc, lens = Vector((0.55, -1.9, 2.0)), 62
elif OBJ == "report":
    printed_slab("under", 0.85, 1.1, 0.012, "report.png", paper_side, loc=(0.2, 0.18, 0), rot=math.radians(9))
    printed_slab("report", 0.85, 1.1, 0.012, "report.png", paper_side, loc=(-0.06, -0.05, 0.013), rot=math.radians(-8))
    cam_loc, lens = Vector((0.45, -1.6, 1.75)), 62

cd = bpy.data.cameras.new("cam")
cd.lens = lens
cd.dof.use_dof = True
cd.dof.aperture_fstop = 5.6
cam = bpy.data.objects.new("cam", cd)
sc.collection.objects.link(cam)
cam.location = cam_loc
cam.rotation_euler = (target - cam_loc).to_track_quat("-Z", "Y").to_euler()
foc = bpy.data.objects.new("focus", None)
sc.collection.objects.link(foc)
foc.location = target
cd.dof.focus_object = foc
sc.camera = cam

sc.render.filepath = os.path.join(OUT, OBJ + ".png")
bpy.ops.render.render(write_still=True)
