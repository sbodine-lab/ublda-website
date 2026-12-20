"""UBLDA mark film: three pieces of the real mark float at different depths and
only line up into the logo from one point of view. The camera travels from an
oblique angle, where they read as separate shapes, to that point.

Run:  blender -b -P mark_film.py -- --variant desktop --out /path/frames/ [--still 288] [--samples 96]
Shapes come from mark_polys.json (traced from public/logo-1000.png by masks.py).
"""
import bpy, json, math, sys, os
from mathutils import Vector, Euler

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default

VARIANT = arg("--variant", "desktop")
OUT = arg("--out", "/tmp/markfilm/")
STILL = arg("--still", -1)
SAMPLES = arg("--samples", 96)
SCALE = arg("--scale", 100)
START = arg("--start", 1)
STOP = arg("--end", 0)
HERE = os.path.dirname(os.path.abspath(__file__))
POLYS = json.load(open(os.path.join(HERE, "mark_polys.json")))

FPS, END = 24, 288           # 12 s; the camera lands at ~9.2 s and holds
LAND = 220
DC = 7.0                     # final camera distance

# ---------------------------------------------------------------- reset
bpy.ops.wm.read_factory_settings(use_empty=True)
import addon_utils
addon_utils.enable("cycles", default_set=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "METAL"
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == "METAL"
scene.cycles.device = "GPU"
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.cycles.denoiser = "OPENIMAGEDENOISE"
scene.cycles.max_bounces = 8
scene.cycles.transmission_bounces = 8
scene.render.fps = FPS
scene.frame_start, scene.frame_end = 1, END
scene.render.use_motion_blur = True
scene.render.motion_blur_shutter = 0.5
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.render.film_transparent = False
if VARIANT == "desktop":
    scene.render.resolution_x, scene.render.resolution_y = 1440, 810
else:
    scene.render.resolution_x, scene.render.resolution_y = 720, 960
scene.render.resolution_percentage = SCALE
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = OUT

# ---------------------------------------------------------------- materials
def mat(name, color, rough, transmission=0.0, coat=0.0, sss=0.0, ior=1.49):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Transmission Weight"].default_value = transmission
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.12
    b.inputs["Subsurface Weight"].default_value = sss
    b.inputs["IOR"].default_value = ior
    # faint brushed micro texture so faces are never perfectly flat CG
    nt = m.node_tree
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 180
    noise.inputs["Detail"].default_value = 6
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.035
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m

def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)

M_TEAL = mat("teal", srgb("67B8B3"), 0.42, coat=0.25)
M_NAVY = mat("navy", srgb("0E3A5E"), 0.34, coat=0.4)
M_GOLD = mat("gold", srgb("E4B45C"), 0.26, transmission=0.4, sss=0.25)
M_WALL = mat("wall", srgb("384854"), 0.85)

# ---------------------------------------------------------------- pieces
# depth of each layer and its forced-perspective scale (aligned from z=DC)
LAYERS = {"teal": (-1.4, M_TEAL), "gold": (-0.15, M_GOLD), "navy": (0.95, M_NAVY)}
THICK = 0.075

def make_piece(name, polys, z, material):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    cu.extrude = THICK / 2
    cu.bevel_depth = 0.014
    cu.bevel_resolution = 4
    cu.resolution_u = 2
    for poly in polys:
        sp = cu.splines.new("POLY")
        sp.points.add(len(poly) - 1)
        for i, (px, py) in enumerate(poly):
            sp.points[i].co = ((px - 500) / 250, (500 - py) / 250 - 0.02, 0, 1)
        sp.use_cyclic_u = True
    ob = bpy.data.objects.new(name, cu)
    scene.collection.objects.link(ob)
    ob.data.materials.append(material)
    s = (DC - z) / DC
    pivot = bpy.data.objects.new(name + "_pivot", None)
    scene.collection.objects.link(pivot)
    pivot.location = (0, 0, z)
    pivot.scale = (s, s, 1)
    ob.parent = pivot
    return ob, pivot

pieces = {}
for key, (z, m) in LAYERS.items():
    pieces[key] = make_piece(key, POLYS[key], z, m)

# each piece wobbles a little while the camera travels and settles flat on landing
wobble = {"teal": (6, -9, 3), "gold": (-8, 12, -4), "navy": (10, 7, 5)}
for key, (ob, pivot) in pieces.items():
    rx, ry, rz = wobble[key]
    ob.rotation_euler = Euler((math.radians(rx), math.radians(ry), math.radians(rz)))
    ob.keyframe_insert("rotation_euler", frame=1)
    ob.rotation_euler = Euler((math.radians(rx * 0.45), math.radians(ry * 0.45), math.radians(rz * 0.4)))
    ob.keyframe_insert("rotation_euler", frame=int(LAND * 0.55))
    ob.rotation_euler = Euler((0, 0, 0))
    ob.keyframe_insert("rotation_euler", frame=LAND)

# ---------------------------------------------------------------- set
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -4.2))
wall = bpy.context.active_object
wall.data.materials.append(M_WALL)

world = bpy.data.worlds.new("world")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.020, 0.028, 0.040, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 1.0

# low warm sun through window blinds, raking across pieces and wall
sun = bpy.data.lights.new("sun", "SUN")
sun.energy = 5.2
sun.color = (1.0, 0.86, 0.68)
sun.angle = math.radians(1.4)
sun_ob = bpy.data.objects.new("sun", sun)
scene.collection.objects.link(sun_ob)
sun_ob.rotation_euler = Euler((math.radians(-32), math.radians(-48), math.radians(8)))

# a window with half-open blinds between the sun and the set, invisible to camera
sun_dir = sun_ob.rotation_euler.to_matrix() @ Vector((0, 0, 1))
window = bpy.data.objects.new("window", None)
scene.collection.objects.link(window)
window.location = sun_dir * 9
window.rotation_euler = sun_ob.rotation_euler
def occluder(sx, sy, x, y):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.active_object
    o.scale = (sx, sy, 0.02)
    o.parent = window
    o.location = (x, y, 0)
    o.visible_camera = o.visible_glossy = o.visible_transmission = False
    return o
W, H = 4.6, 5.2
occluder(40, 20, 0, H / 2 + 10)      # wall above the window
occluder(40, 20, 0, -H / 2 - 10)     # below
occluder(20, H, W / 2 + 10, 0)       # right
occluder(20, H, -W / 2 - 10, 0)      # left
occluder(0.08, H, 0.4, 0)            # mullion
for i in range(int(H / 0.36)):
    occluder(W, 0.13, 0, -H / 2 + 0.18 + i * 0.36)
window.keyframe_insert("location", frame=1)
window.location = sun_dir * 9 + Vector((0.25, -0.35, 0))
window.keyframe_insert("location", frame=END)

def area(name, energy, size, loc, color, target=(0, 0, 0)):
    l = bpy.data.lights.new(name, "AREA")
    l.energy, l.size, l.color = energy, size, color
    ob = bpy.data.objects.new(name, l)
    scene.collection.objects.link(ob)
    ob.location = loc
    d = Vector(target) - Vector(loc)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    ob.visible_camera = False
    return ob

area("fill", 120, 6, (5, -1, 6), (0.75, 0.85, 1.0))
area("rim", 420, 2.5, (-1.5, 3.5, -3.0), (0.85, 0.93, 1.0))
area("kick", 160, 1.5, (3.2, 2.6, -2.0), (1.0, 0.85, 0.7))

# ---------------------------------------------------------------- camera
cam_data = bpy.data.cameras.new("cam")
cam_data.lens = 50
cam_data.dof.use_dof = True
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
rig = bpy.data.objects.new("rig", None)
scene.collection.objects.link(rig)
cam.parent = rig
focus = bpy.data.objects.new("focus", None)
scene.collection.objects.link(focus)
cam_data.dof.focus_object = focus

LENS_END = 62 if VARIANT == "desktop" else 58
final_shift = -0.2 if VARIANT == "desktop" else 0.0
final_shift_y = -0.045 if VARIANT == "desktop" else -0.05

def key_cam(frame, yaw, pitch, dist, shift, fstop, focus_loc, lens=50, shift_y=0.0):
    rig.rotation_euler = Euler((math.radians(pitch), math.radians(yaw), 0))
    rig.keyframe_insert("rotation_euler", frame=frame)
    cam.location = (0, 0, dist)
    cam.keyframe_insert("location", frame=frame)
    cam_data.shift_x, cam_data.shift_y = shift, shift_y
    cam_data.keyframe_insert("shift_x", frame=frame)
    cam_data.keyframe_insert("shift_y", frame=frame)
    cam_data.dof.aperture_fstop = fstop
    cam_data.dof.keyframe_insert("aperture_fstop", frame=frame)
    cam_data.lens = lens
    cam_data.keyframe_insert("lens", frame=frame)
    focus.location = focus_loc
    focus.keyframe_insert("location", frame=frame)

# start: low and to the side, close on the gold edge; layers read as separate shapes
key_cam(1, -68, 9, 3.6, 0.0, 1.8, (0.35, 0.1, -0.15), lens=58)
key_cam(int(LAND * 0.5), -34, 5, 5.2, final_shift * 0.4, 2.8, (0.1, 0.0, -0.1), lens=54, shift_y=final_shift_y * 0.4)
key_cam(LAND, 0, 0, DC, final_shift, 5.6, (0, 0, -0.15), lens=LENS_END, shift_y=final_shift_y)
key_cam(END, 0, 0, DC + 0.12, final_shift, 5.6, (0, 0, -0.15), lens=LENS_END, shift_y=final_shift_y)

for ob in (rig, cam, cam_data, focus):
    ad = ob.animation_data
    if not ad or not ad.action:
        continue
    for fc in getattr(ad.action, "fcurves", []):
        for kp in fc.keyframe_points:
            kp.interpolation = "BEZIER"
            kp.easing = "AUTO"
            kp.handle_left_type = kp.handle_right_type = "AUTO_CLAMPED"
cam_data_ad = cam_data.animation_data

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, f"mark_film_{VARIANT}.blend"))

if STILL >= 0:
    scene.frame_set(STILL)
    scene.render.filepath = os.path.join(OUT, f"still_{VARIANT}_{STILL:04d}.png")
    bpy.ops.render.render(write_still=True)
elif "--render" in argv:
    scene.frame_start = START
    if STOP:
        scene.frame_end = STOP
    bpy.ops.render.render(animation=True)
