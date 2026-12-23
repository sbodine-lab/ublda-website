"""Path traces one cloud to a transparent PNG.
python render.py name out.png [width] [samples]"""
import sys
import time
import numpy as np
import bpy
from density import cloud as shape

bpy.utils.expose_bundled_modules()
import openvdb as vdb  # noqa: E402

CLOUDS = {
    # seed, width, height, depth, towers, view
    "tower": (3, 2.2, 1.45, 1.2, 6, "side"),
    "bank": (12, 3.0, 1.0, 1.2, 11, "side"),
    "puff": (21, 1.5, .95, 1.0, 5, "side"),
    "ridge": (33, 2.7, 1.2, 1.2, 9, "side"),
    "top-a": (41, 2.4, .9, 2.0, 7, "top"),
    "top-b": (52, 2.8, .8, 1.8, 8, "top"),
}


def main(name, out, width=1024, samples=64, grid=440):
    seed, w, h, d, towers, view = CLOUDS[name]
    size = (w * 1.3, h * 1.3, d * 1.6)
    t = time.time()
    nx = grid
    den = shape(seed, w, h, d, towers, nx, size, spread=1.0 if view == "top" else 0.0)
    print("density", den.shape, round(time.time() - t, 1), "s", float((den > 0).mean()))
    g = vdb.FloatGrid()
    g.name = "density"
    g.copyFromArray(np.ascontiguousarray(np.swapaxes(den, 1, 2)[:, ::-1, :]).astype(np.float32))  # x, -z, y up
    g.transform = vdb.createLinearTransform(voxelSize=size[0] / nx)
    path = f"/tmp/bl/{name}.vdb"
    vdb.write(path, grids=[g])

    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    bpy.ops.object.volume_import(filepath=path)
    cloud = bpy.context.object
    cloud.location = (-size[0] / 2, -size[2] / 2, 0)
    m = bpy.data.materials.new("cloud")
    m.use_nodes = True
    n = m.node_tree.nodes
    n.clear()
    v = n.new("ShaderNodeVolumePrincipled")
    v.inputs["Density"].default_value = 60
    v.inputs["Anisotropy"].default_value = .45
    v.inputs["Color"].default_value = (.995, .995, .998, 1)
    o = n.new("ShaderNodeOutputMaterial")
    m.node_tree.links.new(v.outputs[0], o.inputs["Volume"])
    cloud.data.materials.append(m)

    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = 6.4
    sun.data.angle = .02
    sun.data.color = (1, .955, .89)
    sun.rotation_euler = (.82, -.78, -.2) if view == "side" else (.5, -.55, 0)
    s.collection.objects.link(sun)
    world = bpy.data.worlds.new("w")
    s.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (.36, .56, 1, 1)
    bg.inputs[1].default_value = .82

    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    s.collection.objects.link(cam)
    s.camera = cam
    cam.data.type = "ORTHO"
    tall = size[1] if view == "side" else size[2]
    cam.data.ortho_scale = max(size[0], tall)
    if view == "side":
        cam.location, cam.rotation_euler = (0, -8, size[1] / 2 - .3), (1.5708 + .0375, 0, 0)
    else:
        cam.location, cam.rotation_euler = (0, 0, 8), (0, 0, 0)

    s.render.engine = "CYCLES"
    c = s.cycles
    c.device = "CPU"
    c.samples = samples
    c.use_denoising = True
    c.volume_bounces = 40
    c.max_bounces = 40
    c.use_adaptive_sampling = True
    c.adaptive_threshold = .03
    s.render.film_transparent = True
    s.render.resolution_x = width
    s.render.resolution_y = int(width * tall / size[0])
    s.view_settings.view_transform = "Standard"
    s.view_settings.exposure = -.82
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    s.render.image_settings.color_depth = "16"
    s.render.filepath = out
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print("render", round(time.time() - t, 1), "s")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], *map(int, sys.argv[3:]))
