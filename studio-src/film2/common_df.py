"""Shared helpers for the UBLDA film v2 Blender scenes D, E and F
(scene_d_landscape.py, scene_e_same_case.py, scene_f_mark.py). Separate from common.py,
which belongs to scenes A to C.

Provides: argument parsing, factory reset, EEVEE / Cycles render setup (1920x1080, 24 fps,
motion blur, AgX), brand palette in linear RGB, material builders, a bloom compositor,
easing curves, linear keyframe helper and a still / animation render entry point.
"""
import bpy, math, os, sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)  # studio-src
PALATINO = "/System/Library/Fonts/Palatino.ttc"
HELVETICA = "/System/Library/Fonts/HelveticaNeue.ttc"


def args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []

    def arg(name, default):
        if name in argv:
            v = argv[argv.index(name) + 1]
            return type(default)(v) if default is not None else v
        return default
    return argv, arg


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


NAVY = srgb("0a3658")
DEEP = srgb("06213c")
TEAL = srgb("216762")
TEAL2 = srgb("347579")
GOLD = srgb("ac8048")
GOLD2 = srgb("886528")
CREAM = srgb("f3efe7")
LOGO_TEAL = srgb("67B8B3")
LOGO_NAVY = srgb("0E3A5E")
LOGO_GOLD = srgb("D9A64E")


def reset(frames, engine="EEVEE", samples=64, scale=100, fps=24):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = fps
    scene.frame_start, scene.frame_end = 1, frames
    scene.render.resolution_x, scene.render.resolution_y = 1920, 1080
    scene.render.resolution_percentage = scale
    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 0.5
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    scene.render.image_settings.file_format = "PNG"
    if engine == "EEVEE":
        scene.render.engine = "BLENDER_EEVEE"
        e = scene.eevee
        e.taa_render_samples = samples
        e.use_raytracing = True
        try:
            e.ray_tracing_options.resolution_scale = "1"
            e.ray_tracing_options.use_denoise = True
        except Exception:
            pass
        e.use_shadows = True
        e.use_fast_gi = True
        e.motion_blur_steps = 1
        e.bokeh_max_size = 60
    else:
        import addon_utils
        addon_utils.enable("cycles", default_set=True)
        scene.render.engine = "CYCLES"
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "METAL"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == "METAL"
        scene.cycles.device = "GPU"
        scene.cycles.samples = samples
        scene.cycles.use_denoising = True
    return scene


def world(color, strength=1.0):
    w = bpy.data.worlds.new("world")
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (*color, 1)
    bg.inputs["Strength"].default_value = strength
    return w


def principled(name, color, rough=0.5, metal=0.0, coat=0.0, emit=None, emit_strength=0.0, spec=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.08
    try:
        b.inputs["Specular IOR Level"].default_value = spec
    except Exception:
        pass
    if emit is not None:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = emit_strength
    return m


def emission(name, color, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*color, 1)
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs[0], out.inputs[0])
    return m, em


def fade_emission(name, color, strength):
    """Emission mixed with transparency; returns (material, fac socket, emission node)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*color, 1)
    e.inputs["Strength"].default_value = strength
    t = nt.nodes.new("ShaderNodeBsdfTransparent")
    mx = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(t.outputs[0], mx.inputs[1])
    nt.links.new(e.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], o.inputs[0])
    return m, mx.inputs[0], e


def area(name, energy, size, loc, color=(1, 1, 1), target=(0, 0, 0), shape="SQUARE", size_y=None, visible=False):
    l = bpy.data.lights.new(name, "AREA")
    l.energy, l.size, l.color = energy, size, color
    l.shape = shape
    if size_y is not None:
        l.size_y = size_y
    ob = bpy.data.objects.new(name, l)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    d = Vector(target) - Vector(loc)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    ob.visible_camera = visible
    return ob


def camera(lens=50, fstop=2.8):
    cd = bpy.data.cameras.new("cam")
    cd.lens = lens
    cd.sensor_width = 36
    cd.dof.use_dof = True
    cd.dof.aperture_fstop = fstop
    cam = bpy.data.objects.new("cam", cd)
    bpy.context.scene.collection.objects.link(cam)
    bpy.context.scene.camera = cam
    focus = bpy.data.objects.new("focus", None)
    bpy.context.scene.collection.objects.link(focus)
    cd.dof.focus_object = focus
    tgt = bpy.data.objects.new("target", None)
    bpy.context.scene.collection.objects.link(tgt)
    c = cam.constraints.new("TRACK_TO")
    c.target = tgt
    c.track_axis = "TRACK_NEGATIVE_Z"
    c.up_axis = "UP_Y"
    return cam, cd, focus, tgt


def compositor(glare_threshold=0.9, strength=0.55, size=0.6):
    """Soft bloom via the Glare node. Best effort across API versions."""
    scene = bpy.context.scene
    try:
        ng = bpy.data.node_groups.new("comp", "CompositorNodeTree")
        scene.compositing_node_group = ng
        nodes, links = ng.nodes, ng.links
        rl = nodes.new("CompositorNodeRLayers")
        out = nodes.new("NodeGroupOutput")
        ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        g = nodes.new("CompositorNodeGlare")
        try:
            g.inputs["Type"].default_value = "Bloom"
        except Exception:
            try:
                g.glare_type = "BLOOM"
            except Exception:
                pass
        for n, v in (("Threshold", glare_threshold), ("Strength", strength), ("Size", size)):
            if n in g.inputs:
                g.inputs[n].default_value = v
        links.new(rl.outputs["Image"], g.inputs["Image"])
        links.new(g.outputs[0], out.inputs[0])
        return True
    except Exception as ex:
        print("COMPOSITOR SKIPPED", ex)
        return False


def clamp01(t):
    return max(0.0, min(1.0, t))


def smooth(t):
    t = clamp01(t)
    return t * t * (3 - 2 * t)


def ease_out_expo(t):
    t = clamp01(t)
    return 1.0 if t >= 1 else 1 - 2 ** (-10 * t)


def ease_in_out_expo(t):
    t = clamp01(t)
    if t <= 0 or t >= 1:
        return t
    return 2 ** (20 * t - 10) / 2 if t < 0.5 else (2 - 2 ** (-20 * t + 10)) / 2


def ease_in_cubic(t):
    t = clamp01(t)
    return t ** 3


def ease_out_back(t, s=1.4):
    t = clamp01(t) - 1
    return t * t * ((s + 1) * t + s) + 1


def spring(t, freq=2.0, damp=7.0):
    """0 -> 1 with damped overshoot; t in seconds."""
    if t <= 0:
        return 0.0
    return 1 - math.exp(-damp * t) * math.cos(freq * 2 * math.pi * t)


def lerp(a, b, t):
    return a + (b - a) * t


def vlerp(a, b, t):
    return tuple(lerp(x, y, t) for x, y in zip(a, b))


def _fcurves(ad):
    try:
        return list(ad.action.fcurves)
    except Exception:
        out = []
        for layer in ad.action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    out.extend(bag.fcurves)
        return out


def linearize(idb):
    ad = getattr(idb, "animation_data", None)
    if not ad or not ad.action:
        return
    for fc in _fcurves(ad):
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"


def render(scene, out_dir, argv, arg, tag):
    """--still N renders frame N to out_dir/still_<tag>_N.png; --stills a,b,c several;
    --render renders the animation to out_dir/frames/<tag>_####.png."""
    os.makedirs(out_dir, exist_ok=True)
    stills = []
    if arg("--still", -1) >= 0:
        stills = [arg("--still", -1)]
    if "--stills" in argv:
        stills = [int(s) for s in arg("--stills", "").split(",") if s]
    for s in stills:
        scene.frame_set(s)
        scene.render.filepath = os.path.join(out_dir, f"still_{tag}_{s:04d}.png")
        bpy.ops.render.render(write_still=True)
    if "--render" in argv:
        scene.frame_start = arg("--start", scene.frame_start)
        scene.frame_end = arg("--end", scene.frame_end)
        scene.render.filepath = os.path.join(out_dir, "frames", f"{tag}_")
        bpy.ops.render.render(animation=True)
