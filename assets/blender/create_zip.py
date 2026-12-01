"""Build Zip's playful document mill. Run with Blender in background mode."""
from pathlib import Path
import math
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

def material(name, color):
    rgb = [int(color[i:i+2],16)/255 for i in (0,2,4)]
    rgb = [v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4 for v in rgb]
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb,1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*rgb,1)
    shader.inputs['Roughness'].default_value = .75
    return mat

orange = material('Zip orange','FF6B35')
peach = material('Apricot','FFBF87')
cream = material('Paper ivory','FFF4DF')
ink = material('Aubergine ink','392D43')
mint = material('Processed mint','A8D8BD')

def empty(name, position=(0,0,0)):
    obj = bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(obj)
    obj.location = position
    return obj

fixed = empty('ZipStatic')

def block(name, position, size, mat, parent=fixed, bevel=.05):
    bpy.ops.mesh.primitive_cube_add(size=1)
    obj=bpy.context.object
    obj.name=name
    obj.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    mod=obj.modifiers.new('Broad facets','BEVEL')
    mod.width=bevel
    mod.segments=1
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(mat)
    obj.parent=parent
    obj.location=position
    return obj

def cylinder(name, position, radius, depth, mat, parent=fixed, vertices=12):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=radius,depth=depth)
    obj=bpy.context.object
    obj.name=name
    obj.data.materials.append(mat)
    obj.parent=parent
    obj.location=position
    return obj

block('Ink foundation',(0,0,.15),(4.4,3.5,.3),ink,bevel=.12)
block('Orange reveal',(0,0,.34),(4.2,3.3,.12),orange)
block('Paper terrace',(0,0,.48),(4.05,3.15,.16),cream)
block('Apricot step',(0,-1.9,.13),(2.4,.45,.26),peach)

# A chunky offset press housing frames a vertical document carousel.
block('Left press tower',(-1.55,.55,1.6),(.5,.7,2.1),orange)
block('Right press tower',(1.55,.55,1.6),(.5,.7,2.1),orange)
beam=block('Sloping header',(0,.55,2.98),(3.65,.72,.48),orange)
beam.rotation_euler.y=math.radians(-9)
for i in range(3):
    block(f'Header vent {i}',(-.7+i*.55,.175,3.04+i*.085),(.29,.035,.09),ink,bevel=.012)

# Rotate about Blender Y: the wheel faces the viewer, unlike the other landmarks.
wheel=empty('ZipCarousel',(0,.05,1.95))
hub=cylinder('Faceted hub',(0,0,0),.4,.32,orange,wheel)
hub.rotation_euler.x=math.pi/2
for i in range(6):
    angle=i*math.tau/6
    arm=block(f'Rotor spoke {i}',(.63*math.cos(angle),0,.63*math.sin(angle)),
              (1.15,.14,.12),ink,wheel,.025)
    arm.rotation_euler.y=-angle
    x,z=1.04*math.cos(angle),1.04*math.sin(angle)
    card=block(f'Document {i}',(x,-.13,z),(.55,.09,.7),cream if i%2 else peach,wheel,.025)
    # Raised ink marks keep the paper readable without any textures.
    for row in range(3):
        block(f'Document line {i} {row}',(x-.03,-.184,z+.16-row*.12),
              (.31 if row<2 else .19,.018,.035),ink,wheel,.005)

# A stamp head pumps above the output tray; a second stack lifts gently.
block('Output tray',(1.25,-.9,.69),(1.1,.8,.22),ink)
for i in range(3):
    sheet=block(f'Approved sheet {i}',(1.25,-.9,.85+i*.08),(.78,.61,.06),mint)
    sheet.rotation_euler.z=(i-1)*.09
stamp=empty('ZipStamp',(1.25,-.9,1.58))
block('Stamp pad',(0,0,0),(.74,.59,.17),orange,stamp)
block('Stamp handle',(0,0,.2),(.2,.2,.35),ink,stamp)
cylinder('Stamp knob',(0,0,.4),.22,.12,peach,stamp)
stack=empty('ZipInbox',(-1.3,-.95,1.04))
block('Inbox socket',(-1.3,-.95,.68),(.95,.8,.2),ink)
for i in range(3):
    sheet=block(f'Incoming sheet {i}',(0,0,i*.12),(.78,.6,.07),cream,stack)
    sheet.rotation_euler.z=(i-1)*.16

block('Zip plaque',(0,-1.58,.84),(1.65,.15,.57),orange)
bpy.ops.object.text_add()
label=bpy.context.object
label.name='Zip lettering'
label.data.body='zip'
label.data.align_x='CENTER'
label.data.size=.56
label.data.extrude=.012
label.data.resolution_u=4
label.data.materials.append(cream)
label.rotation_euler.x=math.pi/2
label.location=(0,-1.67,.69)
label.parent=fixed
bpy.ops.object.convert(target='MESH')

# Join each assembly independently, preserving pivots and animation transforms.
for parent in (fixed,wheel,stamp,stack):
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.parent==parent]
    bpy.ops.object.select_all(action='DESELECT')
    for obj in meshes: obj.select_set(True)
    bpy.context.view_layer.objects.active=meshes[0]
    bpy.ops.object.join()
    bpy.context.object.name=parent.name+'Geometry'

scene=bpy.context.scene
scene.render.fps=30
scene.frame_start=0
scene.frame_end=240
for frame in range(0,241,5):
    t=frame/240*math.tau
    wheel.rotation_euler.y=-t
    wheel.keyframe_insert(data_path='rotation_euler',frame=frame)
    stamp.location.z=1.47+.29*math.cos(t*2)
    stamp.keyframe_insert(data_path='location',frame=frame)
    stack.location.z=1.04+.1*math.sin(t*2)
    stack.keyframe_insert(data_path='location',frame=frame)
for obj in (wheel,stamp,stack): obj.animation_data.action.name=obj.name+'Loop'
for action in bpy.data.actions:
    for layer in action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for curve in bag.fcurves:
                    for key in curve.keyframe_points: key.interpolation='LINEAR'
                    curve.modifiers.new('CYCLES')
scene.frame_set(0)
bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/models/zip-document-mill.glb'),
    export_format='GLB',export_animations=True,export_force_sampling=True,
    export_animation_mode='ACTIONS',export_frame_range=True)

bpy.ops.object.camera_add(location=(7,-13,8))
camera=bpy.context.object
camera.rotation_euler=(Vector((0,0,1.7))-camera.location).to_track_quat('-Z','Y').to_euler()
camera.data.type='ORTHO'
camera.data.ortho_scale=6.1
scene.camera=camera
for pos,energy,size in [((2,-6,9),1300,7),((-5,-2,6),950,5),((0,6,8),1500,5)]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    light=bpy.context.object
    light.data.energy=energy
    light.data.size=size
    light.rotation_euler=(Vector((0,0,2))-light.location).to_track_quat('-Z','Y').to_euler()
scene.world.color=(.2,.17,.22)
scene.render.engine='CYCLES'
scene.cycles.samples=24
scene.view_settings.view_transform='Standard'
scene.view_settings.exposure=-.3
scene.render.resolution_x=900
scene.render.resolution_y=900
scene.render.resolution_percentage=100
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).parent/'zip-document-mill.blend'))
scene.frame_set(35)
scene.render.filepath='/tmp/zip-document-mill.png'
bpy.ops.render.render(write_still=True)
