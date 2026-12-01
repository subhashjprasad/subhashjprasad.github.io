"""Rebuild Stripe's connection engine with Blender in background mode."""
from pathlib import Path
import math
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

def material(name, color):
    rgb = [int(color[i:i+2], 16)/255 for i in (0,2,4)]
    linear = [v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4 for v in rgb]
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*linear,1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*linear,1)
    shader.inputs['Roughness'].default_value = .7
    return mat

purple = material('Stripe violet','635BFF')
lavender = material('Lilac','AC9FFF')
pearl = material('Porcelain','F4F1FF')
indigo = material('Deep indigo','292451')
cyan = material('Connection cyan','65DDE2')

def empty(name, position=(0,0,0), parent=None):
    obj = bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = position
    return obj

fixed = empty('StripeStatic')

def block(name, position, size, mat, parent=fixed, bevel=.05):
    bpy.ops.mesh.primitive_cube_add(size=1)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    mod = obj.modifiers.new('Faceted edges','BEVEL')
    mod.width = bevel
    mod.segments = 1
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(mat)
    obj.parent = parent
    obj.location = position
    return obj

def beam(name,a,b,width,mat):
    a,b = Vector(a),Vector(b)
    obj = block(name,(a+b)/2,(width,width,(b-a).length),mat,bevel=.025)
    obj.rotation_euler = (b-a).to_track_quat('Z','Y').to_euler()

block('Floating plinth',(0,0,.15),(4.4,3.3,.3),indigo,bevel=.12)
block('Violet reveal',(0,0,.34),(4.2,3.1,.12),purple)
block('Porcelain terrace',(0,0,.48),(4.05,2.95,.16),pearl)
block('Front step',(0,-1.77,.13),(2.4,.4,.26),lavender)

# Two skewed, chamfered portals; packets follow their closed perimeters.
# This is an artistic service-mesh motif, not a literal infrastructure diagram.
routes = []
for lane, (depth,offset,mat) in enumerate([(.48,.2,purple),(-.35,-.15,lavender)]):
    points = [(-1.45,.95),(-1.65,1.2),(-.95,3.55),(-.65,3.8),
              (1.2,3.8),(1.45,3.55),(.75,1.2),(.45,.95)]
    route = [Vector((x+offset,depth,z)) for x,z in points]
    routes.append(route)
    for i,a in enumerate(route):
        beam(f'Portal {lane} segment {i}',a,route[(i+1)%len(route)],.19,mat)
    block(f'Portal foot {lane}',(-.5+offset,depth,.74),(2.25,.5,.36),mat)

hub = empty('StripeRouter',(0,-.05,2.15))
for i in range(3):
    tile = block(f'Routing tile {i}',(0,0,(i-1)*.31),(1.0,1.0,.17),
                 [purple,cyan,pearl][i],hub,.07)
    tile.rotation_euler.z = math.pi/4 + i*.18
beam('Router spindle',(0,-.05,.6),(0,-.05,1.7),.18,indigo)
block('Router socket',(0,-.05,.65),(.6,.6,.18),purple)

packets = []
for lane,route in enumerate(routes):
    for j in range(2):
        packet = empty(f'StripePacket{lane*2+j}')
        block('Connection packet',(0,0,0),(.3,.32,.3),cyan if j else pearl,packet)
        packets.append((packet,route,j*.5+lane*.15))

endpoints = []
for i,x in enumerate([-1.55,1.55]):
    block(f'Endpoint pedestal {i}',(x,-.87,.8),(.5,.5,.5),indigo)
    node = empty(f'StripeEndpoint{i}',(x,-.87,1.3))
    block('Pooled endpoint',(0,0,0),(.42,.42,.42),cyan if i else purple,node,.08)
    endpoints.append(node)

block('Stripe plaque',(0,-1.49,.84),(2.35,.15,.56),purple)
bpy.ops.object.text_add()
label = bpy.context.object
label.name = 'Stripe lettering'
label.data.body = 'stripe'
label.data.align_x = 'CENTER'
label.data.size = .48
label.data.extrude = .012
label.data.resolution_u = 4
label.data.materials.append(pearl)
label.rotation_euler.x = math.pi/2
label.location = (0,-1.58,.69)
label.parent = fixed
bpy.ops.object.convert(target='MESH')

static = [o for o in bpy.context.scene.objects if o.type=='MESH' and o.parent==fixed]
bpy.ops.object.select_all(action='DESELECT')
for obj in static: obj.select_set(True)
bpy.context.view_layer.objects.active = static[0]
bpy.ops.object.join()
bpy.context.object.name = 'StripeArchitecture'

scene = bpy.context.scene
scene.render.fps = 30
scene.frame_start = 0
scene.frame_end = 240
for frame in range(0,241,30):
    hub.rotation_euler.z = frame/240*math.tau
    hub.keyframe_insert(data_path='rotation_euler',frame=frame)
hub.animation_data.action.name = 'StripeRouterLoop'

def along_route(route,t):
    lengths = [(route[(i+1)%len(route)]-a).length for i,a in enumerate(route)]
    remaining = (t%1)*sum(lengths)
    for i,length in enumerate(lengths):
        if remaining <= length:
            return route[i].lerp(route[(i+1)%len(route)],remaining/length)
        remaining -= length
    return route[0]

for obj,route,phase in packets:
    for frame in range(241):
        obj.location = along_route(route,frame/240+phase)
        obj.keyframe_insert(data_path='location',frame=frame)
    obj.animation_data.action.name = obj.name+'Loop'
for i,obj in enumerate(endpoints):
    for frame in range(0,241,5):
        obj.location.z = 1.35+.16*math.sin(frame/240*math.tau*2+i*math.pi)
        obj.keyframe_insert(data_path='location',frame=frame)
    obj.animation_data.action.name = obj.name+'Loop'
for action in bpy.data.actions:
    for layer in action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for curve in bag.fcurves:
                    for key in curve.keyframe_points: key.interpolation='LINEAR'
                    curve.modifiers.new('CYCLES')
scene.frame_set(0)
bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/models/stripe-connection-engine.glb'),
    export_format='GLB',export_animations=True,export_force_sampling=True,
    export_animation_mode='ACTIONS',export_frame_range=True)

bpy.ops.object.camera_add(location=(7,-13,8))
camera = bpy.context.object
camera.rotation_euler = (Vector((0,0,1.8))-camera.location).to_track_quat('-Z','Y').to_euler()
camera.data.type='ORTHO'
camera.data.ortho_scale=6.1
scene.camera=camera
for pos,energy,size in [((2,-6,9),1300,7),((-5,-2,6),950,5),((0,6,8),1500,5)]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    light=bpy.context.object
    light.data.energy=energy
    light.data.size=size
    light.rotation_euler=(Vector((0,0,2))-light.location).to_track_quat('-Z','Y').to_euler()
scene.world.color=(.16,.18,.25)
scene.render.engine='CYCLES'
scene.cycles.samples=32
scene.view_settings.view_transform='Standard'
scene.view_settings.exposure=-.3
scene.render.resolution_x=900
scene.render.resolution_y=900
scene.render.resolution_percentage=100
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).parent/'stripe-connection-engine.blend'))
scene.frame_set(35)
scene.render.filepath='/tmp/stripe-connection-engine.png'
bpy.ops.render.render(write_still=True)
