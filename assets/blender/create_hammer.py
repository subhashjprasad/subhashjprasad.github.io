"""Rebuild the low-poly hammer: Blender --background --python assets/blender/create_hammer.py."""
from pathlib import Path
import math
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

def material(name, color):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Roughness'].default_value = 0.85
    return mat

plum = material('Deep plum support', (0.075, 0.018, 0.045))
berry = material('Burgundy handle', (0.302, 0.001, 0.086))
coral = material('Coral hammer', (0.9, 0.105, 0.035))
gold = material('Golden end caps', (1.0, 0.49, 0.055))

def empty(name, location):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    return obj

support = empty('HammerSupport', (0, 0, 0))
rotor = empty('HammerRotor', (0, 0, 3.1))

def block(name, position, size, mat, parent, bevel=0.06):
    bpy.ops.mesh.primitive_cube_add(size=1)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = obj.modifiers.new('Broad single-step bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = 1
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(mat)
    obj.parent = parent
    obj.location = position
    return obj

block('Base', (0, 0, 0.12), (3.1, 1.4, 0.24), plum, support, 0.09)
for x in [-1.15, 1.15]:
    block('Upright', (x, 0, 1.68), (0.3, 0.4, 3.12), plum, support)
    block('Foot', (x, 0, 0.36), (0.5, 0.85, 0.3), berry, support)

def axle(name, position, radius, depth, mat, parent):
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=radius, depth=depth)
    obj = bpy.context.object
    obj.name = name
    obj.rotation_euler[1] = math.pi / 2
    obj.data.materials.append(mat)
    obj.parent = parent
    obj.location = position

axle('Axle', (0, 0, 3.1), 0.16, 2.8, gold, support)
axle('Hub', (0, 0, 0), 0.3, 0.5, berry, rotor)
block('Handle', (0, 0, -1.15), (0.24, 0.28, 2.3), berry, rotor, 0.04)
block('Collar', (0, 0, -1.82), (0.36, 0.4, 0.18), gold, rotor, 0.035)
block('Head', (0, 0, -2.3), (1.65, 0.9, 0.8), coral, rotor, 0.12)
for x in [-0.72, 0.72]:
    block('End cap', (x, 0, -2.3), (0.23, 0.94, 0.84), gold, rotor, 0.08)

# A complete, constant-speed revolution. The web physics controller uses the same
# 2.4-second period; exported animation is for Blender/GLB reuse and previews.
scene = bpy.context.scene
scene.render.fps = 30
scene.frame_start = 0
scene.frame_end = 72
rotor.rotation_mode = 'XYZ'
for frame, angle in [(0, 0), (18, math.pi / 2), (36, math.pi), (54, 3 * math.pi / 2), (72, 2 * math.pi)]:
    rotor.rotation_euler.x = angle
    rotor.keyframe_insert(data_path='rotation_euler', frame=frame)
action = rotor.animation_data.action
action.name = 'HammerSpin'
for layer in action.layers:
    for strip in layer.strips:
        for channelbag in strip.channelbags:
            for curve in channelbag.fcurves:
                for key in curve.keyframe_points:
                    key.interpolation = 'LINEAR'
                curve.modifiers.new('CYCLES')

scene.frame_set(0)
output = ROOT / 'public' / 'models'
output.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(output / 'swinging-hammer.glb'), export_format='GLB',
                          export_animations=True, export_force_sampling=True,
                          export_animation_mode='ACTIONS', export_frame_range=True)

# Studio camera and lights are in the editable source only, not the game asset.
bpy.ops.object.camera_add(location=(9, -13, 8))
camera = bpy.context.object
camera.rotation_euler = (Vector((0, 0, 2.8)) - camera.location).to_track_quat('-Z', 'Y').to_euler()
camera.data.type = 'ORTHO'
camera.data.ortho_scale = 8
scene.camera = camera
for location, energy, size in [((4, -6, 10), 1600, 6), ((-5, -1, 5), 800, 5)]:
    bpy.ops.object.light_add(type='AREA', location=location)
    light = bpy.context.object
    light.data.energy = energy
    light.data.shape = 'DISK'
    light.data.size = size
    light.rotation_euler = (Vector((0, 0, 2.5)) - light.location).to_track_quat('-Z', 'Y').to_euler()
scene.world.color = (0.16, 0.2, 0.23)
scene.render.engine = 'CYCLES'
scene.cycles.samples = 24
scene.render.resolution_x = 800
scene.render.resolution_y = 800
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'Standard'
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).parent / 'swinging-hammer.blend'))
scene.frame_set(10)
scene.render.filepath = '/tmp/swinging-hammer-preview.png'
bpy.ops.render.render(write_still=True)
