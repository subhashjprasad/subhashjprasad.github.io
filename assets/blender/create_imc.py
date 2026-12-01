"""Create the IMC market engine. Run with Blender 5.2 in background mode."""
from pathlib import Path
import math
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

def material(name, hex_color):
    rgb = [int(hex_color[i:i+2], 16) / 255 for i in (0, 2, 4)]
    linear = [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in rgb]
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*linear, 1)
    mat.use_nodes = True
    node = mat.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value = (*linear, 1)
    node.inputs['Roughness'].default_value = 0.72
    return mat

navy = material('Midnight navy', '163249')
teal = material('Petrol blue', '326675')
gold = material('IMC amber', 'FFB511')
cream = material('Warm ivory', 'FFF0CB')
orange = material('Signal coral', 'F36B3F')

def empty(name, position=(0, 0, 0), parent=None):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = position
    return obj

fixed = empty('IMCStatic')

def block(name, position, size, mat, parent=fixed, bevel=0.05):
    bpy.ops.mesh.primitive_cube_add(size=1)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    mod = obj.modifiers.new('Single facet bevel', 'BEVEL')
    mod.width = bevel
    mod.segments = 1
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(mat)
    obj.parent = parent
    obj.location = position
    return obj

def beam(name, start, end, width, mat, parent=fixed):
    a, b = Vector(start), Vector(end)
    obj = block(name, (a+b)/2, (width, width, (b-a).length), mat, parent, 0.025)
    obj.rotation_euler = (b-a).to_track_quat('Z', 'Y').to_euler()
    return obj

def ring(name, radius, thickness, mat, parent, position=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=radius, minor_radius=thickness,
                                   major_segments=32, minor_segments=6)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    obj.parent = parent
    obj.location = position
    return obj

block('Foundation', (0, 0, .16), (4.8, 3.6, .32), navy, bevel=.15)
block('Amber reveal', (0, 0, .34), (4.5, 3.3, .12), gold)
block('Terrace', (0, 0, .48), (4.3, 3.1, .2), teal, bevel=.1)
block('Front step', (0, -1.95, .12), (2.5, .55, .24), navy)
block('Step tread', (0, -1.95, .26), (2.3, .5, .06), gold, bevel=.015)

# Offset angular supports make the silhouette asymmetrical and sculptural.
for i, (a, b, mat) in enumerate([
    ((-1.75,.75,.55),(-1.75,.75,3.2),navy),
    ((-1.75,.75,3.2),(-.9,.75,3.95),gold),
    ((-.9,.75,3.95),(1.55,.75,3.95),gold),
    ((1.55,.75,3.95),(1.9,.75,3.5),gold),
    ((1.9,.75,3.5),(1.9,.75,2.65),navy),
]):
    beam(f'Portal {i}', a, b, .23, mat)

block('Core pedestal', (-.25, .1, .85), (.7,.7,.55), navy)
block('Core collar', (-.25,.1,1.15), (.85,.85,.16), gold)

# The orbit is tilted as a whole; packets rotate in its local XY plane.
orbit = empty('OrbitTilt', (-.25, .1, 2.48), fixed)
orbit.rotation_euler = (math.radians(64), math.radians(-18), 0)
ring('Gold orbit rail', 1.37, .075, gold, orbit)
ring('Inner navy rail', 1.22, .035, navy, orbit)
packets = empty('IMCPackets', parent=orbit)
for i in range(4):
    angle = i * math.pi / 2
    obj = block(f'Order packet {i}', (1.37*math.cos(angle),1.37*math.sin(angle),0),
                (.24,.24,.24), cream if i % 2 else orange, packets, .035)
    obj.rotation_euler.z = angle

core = empty('IMCCore', (-.25,.1,2.48))
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=.65)
obj = bpy.context.object
obj.name = 'Faceted engine'
obj.data.materials.append(gold)
obj.parent = core
obj.location = (0,0,0)
core_band = ring('Core equator', .72, .045, cream, core)
core_band.rotation_euler.x = math.radians(24)

# Three quote columns move vertically; they are decorative, above the terrace.
quotes = []
for i, (x, height, mat) in enumerate([(0.8,.85,cream),(1.35,1.3,gold),(1.9,1.05,orange)]):
    block(f'Quote socket {i}', (x,-.55,.66), (.43,.5,.16), navy)
    beam(f'Quote guide {i}', (x,-.55,.7), (x,-.55,2.35), .045, navy)
    quote = empty(f'IMCQuote{i}', (x,-.55,1.25+i*.2))
    block(f'Quote bar {i}', (0,0,0), (.3,.35,height), mat, quote, .035)
    block(f'Quote cap {i}', (0,0,height/2+.035), (.38,.43,.08), cream, quote, .015)
    quotes.append(quote)

# Large physical lettering identifies the landmark even before interacting.
block('Name plate', (-.45,-1.58,.82), (2.65,.17,.57), navy)
bpy.ops.object.text_add()
label = bpy.context.object
label.name = 'IMC lettering'
label.data.body = 'IMC Trading'
label.data.align_x = 'CENTER'
label.data.size = .33
label.data.extrude = .018
label.data.bevel_depth = .004
label.data.bevel_resolution = 0
label.data.resolution_u = 4
label.data.materials.append(cream)
label.rotation_euler.x = math.pi/2
label.location = (-.45,-1.69,.65)
label.parent = fixed
bpy.ops.object.convert(target='MESH')

# Merge static geometry by material at export to keep the landmark inexpensive.
# Keep the orbit hierarchy intact because its packets are animated separately.
static_meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.parent == fixed]
bpy.ops.object.select_all(action='DESELECT')
for obj in static_meshes:
    obj.select_set(True)
bpy.context.view_layer.objects.active = static_meshes[0]
bpy.ops.object.join()
bpy.context.object.name = 'IMCArchitecture'

scene = bpy.context.scene
scene.render.fps = 30
scene.frame_start = 0
scene.frame_end = 240
for obj, axis, direction in [(core,2,1),(packets,2,-1)]:
    for frame in range(0,241,30):
        obj.rotation_euler[axis] = direction * frame/240 * math.tau
        obj.keyframe_insert(data_path='rotation_euler', frame=frame)
    obj.animation_data.action.name = f'{obj.name}Loop'
for i,obj in enumerate(quotes):
    base = obj.location.z
    for frame in range(0,241,10):
        obj.location.z = base + .18*math.sin(frame/240*math.tau*2+i*1.6)
        obj.keyframe_insert(data_path='location', frame=frame)
    obj.animation_data.action.name = f'{obj.name}Loop'
for action in bpy.data.actions:
    for layer in action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for curve in bag.fcurves:
                    for key in curve.keyframe_points:
                        key.interpolation = 'LINEAR'
                    curve.modifiers.new('CYCLES')
scene.frame_set(0)
output = ROOT/'public'/'models'
output.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(output/'imc-market-engine.glb'), export_format='GLB',
    export_animations=True, export_force_sampling=True, export_animation_mode='ACTIONS', export_frame_range=True)

bpy.ops.object.camera_add(location=(8,-13,9))
camera = bpy.context.object
camera.rotation_euler = (Vector((0,0,1.9))-camera.location).to_track_quat('-Z','Y').to_euler()
camera.data.type = 'ORTHO'
camera.data.ortho_scale = 6.8
scene.camera = camera
for pos,energy,size in [((2,-6,9),1500,7),((-5,-2,6),1100,5),((0,6,8),1800,5)]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    light = bpy.context.object
    light.data.energy = energy
    light.data.shape = 'DISK'
    light.data.size = size
    light.rotation_euler = (Vector((0,0,2))-light.location).to_track_quat('-Z','Y').to_euler()
scene.world.color = (.16,.2,.25)
scene.render.engine = 'CYCLES'
scene.cycles.samples = 32
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_x = 900
scene.render.resolution_y = 900
scene.render.resolution_percentage = 100
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).parent/'imc-market-engine.blend'))
scene.frame_set(35)
scene.render.filepath = '/tmp/imc-market-engine.png'
bpy.ops.render.render(write_still=True)
