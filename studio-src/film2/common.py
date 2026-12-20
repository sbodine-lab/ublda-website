"""Shared helpers for the film v2 Blender scenes (scene_a_wall.py, scene_b_one_in_six.py,
scene_c_28.py).  Imported by those scripts; not run on its own.

Gives: render setup (EEVEE, AgX, motion blur, DOF, 1920x1080 @ 24 fps), a compositor with soft
bloom + faint lens dispersion + vignette, brand palette, material/light/text/camera helpers and
easing-aware keyframing.
"""
import bpy, math, os, sys
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def arg(name, default):
    if name not in argv:
        return default
    v = argv[argv.index(name) + 1]
    return type(default)(v) if default is not None else v


def flag(name):
    return name in argv


SERIF = "/System/Library/Fonts/Palatino.ttc"
SANS = "/System/Library/Fonts/HelveticaNeue.ttc"


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


NAVY = srgb("0a3658")
DEEP = srgb("06213c")
TEAL = srgb("216762")
GOLD = srgb("ac8048")
GOLD_D = srgb("886528")
CREAM = srgb("f3efe7")
TYPE_CREAM = srgb("e9dcc4")  # cream that still reads cream after AgX under a key light
WARM = (1.0, 0.72, 0.42)


def reset(frames, samples=64):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
    sc.render.resolution_percentage = 100
    sc.render.fps = 24
    sc.frame_start, sc.frame_end = 1, frames
    sc.render.use_motion_blur = True
    sc.render.motion_blur_shutter = 0.5
    ee = sc.eevee
    ee.taa_render_samples = samples
    ee.use_raytracing = True
    ee.ray_tracing_options.resolution_scale = "2"
    ee.use_shadows = True
    ee.shadow_ray_count = 2
    ee.shadow_step_count = 8
    ee.motion_blur_steps = 1
    ee.use_volumetric_shadows = True
    ee.volumetric_tile_size = "4"
    ee.volumetric_samples = 64
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.render.film_transparent = False
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.render.image_settings.color_depth = "8"
    return sc


def compositor(sc, bloom=0.35, threshold=0.9, dispersion=0.004, vignette=0.28):
    ng = bpy.data.node_groups.new("comp", "CompositorNodeTree")
    sc.compositing_node_group = ng
    ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    N = ng.nodes
    rl = N.new("CompositorNodeRLayers")
    g = N.new("CompositorNodeGlare")
    g.inputs["Type"].default_value = "Bloom"
    g.inputs["Quality"].default_value = "High"
    g.inputs["Threshold"].default_value = threshold
    g.inputs["Strength"].default_value = bloom
    g.inputs["Size"].default_value = 0.8
    ld = N.new("CompositorNodeLensdist")
    ld.inputs["Dispersion"].default_value = dispersion
    ld.inputs["Distortion"].default_value = 0.0
    # vignette: soft ellipse mask multiplied into image
    em = N.new("CompositorNodeEllipseMask")
    em.inputs["Size"].default_value = (0.95, 0.95)
    bl = N.new("CompositorNodeBlur")
    bl.inputs["Size"].default_value = (300, 300)
    mx = N.new("ShaderNodeMix")
    mx.data_type = "RGBA"
    mx.blend_type = "MULTIPLY"
    out = N.new("NodeGroupOutput")
    L = ng.links.new
    L(rl.outputs["Image"], g.inputs["Image"])
    L(g.outputs["Image"], ld.inputs["Image"])
    L(em.outputs["Mask"], bl.inputs["Image"])
    # map mask 0..1 -> (1 - vignette)..1
    mr = N.new("ShaderNodeMapRange")
    mr.inputs["To Min"].default_value = 1 - vignette
    L(bl.outputs["Image"], mr.inputs["Value"])
    mx.inputs["Factor"].default_value = 1.0
    L(ld.outputs["Image"], mx.inputs[6])
    L(mr.outputs["Result"], mx.inputs[7])
    L(mx.outputs[2], out.inputs[0])
    return ng


def world(sc, color, strength=1.0, fog_density=0.0, fog_color=(1, 1, 1), anisotropy=0.3):
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes["Background"].inputs["Color"].default_value = (*color, 1)
    nt.nodes["Background"].inputs["Strength"].default_value = strength
    if fog_density > 0:
        vs = nt.nodes.new("ShaderNodeVolumePrincipled")
        vs.inputs["Density"].default_value = fog_density
        vs.inputs["Color"].default_value = (*fog_color, 1)
        vs.inputs["Anisotropy"].default_value = anisotropy
        nt.links.new(vs.outputs[0], nt.nodes["World Output"].inputs["Volume"])
    return w


def mat(name, color, rough=0.5, metal=0.0, coat=0.0, emit=None, emit_strength=0.0, spec=0.5,
        bump=0.0, bump_scale=60.0, sheen=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.1
    b.inputs["Specular IOR Level"].default_value = spec
    b.inputs["Sheen Weight"].default_value = sheen
    if emit is not None:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = emit_strength
    if bump:
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = bump_scale
        n.inputs["Detail"].default_value = 10
        n.inputs["Roughness"].default_value = 0.65
        bp = nt.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = bump
        nt.links.new(n.outputs["Fac"], bp.inputs["Height"])
        nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m


def link(ob, col=None):
    (col or bpy.context.scene.collection).objects.link(ob)
    return ob


def area_light(name, loc, target, energy, size, color=(1, 1, 1), size_y=None, spread=180, shadow=True):
    l = bpy.data.lights.new(name, "AREA")
    l.energy, l.color = energy, color
    if size_y:
        l.shape = "RECTANGLE"
        l.size, l.size_y = size, size_y
    else:
        l.size = size
    l.spread = math.radians(spread)
    l.use_shadow = shadow
    o = link(bpy.data.objects.new(name, l))
    o.location = loc
    o.visible_camera = False
    o.visible_glossy = False
    aim(o, target)
    return o


def spot_light(name, loc, target, energy, angle, color=(1, 1, 1), radius=0.2, blend=0.6):
    l = bpy.data.lights.new(name, "SPOT")
    l.energy, l.color = energy, color
    l.spot_size = math.radians(angle)
    l.spot_blend = blend
    l.shadow_soft_size = radius
    o = link(bpy.data.objects.new(name, l))
    o.location = loc
    aim(o, target)
    return o


def aim(o, target):
    d = Vector(target) - o.location
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def camera(lens=35, fstop=2.8, focus_obj=None, focus_dist=10.0, sensor=36):
    c = bpy.data.cameras.new("cam")
    c.lens = lens
    c.sensor_width = sensor
    c.dof.use_dof = True
    c.dof.aperture_fstop = fstop
    c.dof.aperture_blades = 9
    c.dof.aperture_rotation = math.radians(10)
    if focus_obj:
        c.dof.focus_object = focus_obj
    else:
        c.dof.focus_distance = focus_dist
    c.clip_start, c.clip_end = 0.05, 500
    o = link(bpy.data.objects.new("cam", c))
    bpy.context.scene.camera = o
    return o


def empty(name, loc=(0, 0, 0)):
    e = link(bpy.data.objects.new(name, None))
    e.location = loc
    return e


def track(o, target):
    t = o.constraints.new("TRACK_TO")
    t.target = target
    t.track_axis, t.up_axis = "TRACK_NEGATIVE_Z", "UP_Y"
    return t


def key(obj, path, frame, value, interp="BEZIER", easing="AUTO", index=-1):
    """Insert a keyframe with value and set interpolation/easing on that key."""
    if index >= 0:
        getattr(obj, path)[index] = value
    else:
        setattr(obj, path, value)
    obj.keyframe_insert(path, frame=frame, index=index)
    ad = obj.animation_data if hasattr(obj, "animation_data") else None
    if ad is None and hasattr(obj, "id_data"):
        ad = obj.id_data.animation_data
    for fc in fcurves(ad):
        if fc.data_path.endswith(path) and (index < 0 or fc.array_index == index):
            for kp in fc.keyframe_points:
                if abs(kp.co[0] - frame) < 1e-4:
                    kp.interpolation = interp
                    kp.easing = easing
    return obj


def fcurves(ad):
    """FCurves of an AnimData in Blender 4.4+/5 (layered actions) or older."""
    if ad is None or ad.action is None:
        return []
    act = ad.action
    if hasattr(act, "fcurves") and len(getattr(act, "fcurves", [])):
        return list(act.fcurves)
    out = []
    try:
        slot = ad.action_slot
        for layer in act.layers:
            for strip in layer.strips:
                cb = strip.channelbag(slot)
                if cb:
                    out.extend(cb.fcurves)
    except Exception:
        pass
    return out


def text_obj(name, body, font=SERIF, size=1.0, extrude=0.05, bevel=0.006, align="CENTER",
             material=None, spacing=1.0, resolution=24):
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = body
    cu.font = bpy.data.fonts.load(font, check_existing=True)
    cu.size = size
    cu.extrude = extrude
    cu.bevel_depth = bevel
    cu.bevel_resolution = 3
    cu.align_x = align
    cu.align_y = "CENTER"
    cu.space_character = spacing
    cu.resolution_u = resolution
    o = link(bpy.data.objects.new(name, cu))
    if material:
        cu.materials.append(material)
    return o


def render_stills(sc, frames, out_dir, prefix):
    os.makedirs(out_dir, exist_ok=True)
    for f in frames:
        sc.frame_set(f)
        sc.render.filepath = os.path.join(out_dir, f"{prefix}_{f:03d}.png")
        bpy.ops.render.render(write_still=True)


def render_anim(sc, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    sc.render.filepath = os.path.join(out_dir, "f_")
    bpy.ops.render.render(animation=True)
