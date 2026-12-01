"""Build Verizon's network observatory. Run with Blender in background mode."""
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

red = material('Verizon red','CD040B')
coral = material('Signal red','FF4D55')
white = material('Porcelain white','F5F5F2')
ink = material('Graphite','242428')
gray = material('Cool gray','A6ADB8')

def empty(name, position=(0,0,0)):
    obj = bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(obj)
    obj.location = position
    return obj

fixed = empty('VerizonStatic')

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


def beam(name, a, b, width, mat, parent=fixed):
    a,b=Vector(a),Vector(b)
    obj=block(name,(a+b)/2,(width,width,(b-a).length),mat,parent,.02)
    obj.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
    return obj

def node(name, position, radius, mat, parent=fixed):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=radius)
    obj=bpy.context.object
    obj.name=name
    obj.parent=parent
    obj.location=position
    obj.data.materials.append(mat)
    return obj

block('Graphite foundation',(0,0,.15),(4.4,3.5,.3),ink,bevel=.12)
block('Scarlet reveal',(0,0,.34),(4.2,3.3,.12),red)
block('White terrace',(0,0,.48),(4.05,3.15,.16),white)
block('Front step',(0,-1.9,.13),(2.4,.45,.26),red)

# An asymmetric signal mast and a suspended, genuinely three-dimensional graph.
block('Mast foot',(-1.4,.55,.75),(.7,.7,.4),ink)
beam('Signal mast',(-1.4,.55,.8),(-1.4,.55,3.45),.22,red)
crown=empty('VerizonAntenna',(-1.4,.55,3.25))
for i in range(3):
    angle=i*math.tau/3
    panel=block(f'Antenna petal {i}',(.38*math.cos(angle),.38*math.sin(angle),0),
                (.15,.42,.7),white,crown)
    panel.rotation_euler.z=angle
node('Beacon',(0,0,.53),.16,red,crown)

positions=[(-.85,-.25,1.55),(.3,-.5,2.85),(1.48,-.05,1.95),
           (.6,.85,1.32),(.55,-.6,.95)]
edges=[(0,1),(1,2),(2,3),(3,0),(0,4),(4,2),(1,3)]
for i,(a,b) in enumerate(edges):
    beam(f'Network link {i}',positions[a],positions[b],.07,gray)
for i,p in enumerate(positions):
    node(f'Faceted endpoint {i}',p,.23,red if i%2==0 else ink)
beam('Graph pedestal',(.6,.85,.55),positions[3],.15,ink)
block('Graph socket',(.6,.85,.64),(.65,.65,.16),red)

# Three bright packets traverse distinct closed triangles without teleporting.
routes=[[positions[i] for i in ids] for ids in [(0,1,3),(1,2,3),(0,4,2,3)]]
packets=[]
for i,route in enumerate(routes):
    packet=empty(f'VerizonPacket{i}')
    node('Signal packet',(0,0,0),.105,coral,packet)
    packets.append((packet,route,i/3))

# A horizontal diagnostic sweep rotates above a low, octagonal console.
cylinder('Console base',(-.9,-.85,.68),.53,.24,ink)
cylinder('Console face',(-.9,-.85,.815),.46,.04,red)
sweep=empty('VerizonSweep',(-.9,-.85,.86))
beam('Sweep arm',(0,0,0),(.39,0,0),.055,white,sweep)
node('Sweep center',(0,0,0),.08,white,sweep)
for i in range(3):
    block(f'Status bar {i}',(.65+i*.3,-1.05,.74+i*.12),(.18,.28,.3+i*.24),red if i!=1 else ink)

block('Verizon plaque',(0,-1.58,.84),(2.6,.15,.57),ink)
bpy.ops.object.text_add()
label=bpy.context.object
label.name='Verizon lettering'
label.data.body='verizon'
label.data.align_x='CENTER'
label.data.size=.4
label.data.extrude=.012
label.data.resolution_u=4
label.data.materials.append(white)
label.rotation_euler.x=math.pi/2
label.location=(0,-1.67,.71)
label.parent=fixed
bpy.ops.object.convert(target='MESH')

for parent in (fixed,crown,sweep):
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
for frame in range(0,241,10):
    crown.rotation_euler.z=frame/240*math.tau
    crown.keyframe_insert(data_path='rotation_euler',frame=frame)
    sweep.rotation_euler.z=-frame/240*math.tau*2
    sweep.keyframe_insert(data_path='rotation_euler',frame=frame)
for obj in (crown,sweep): obj.animation_data.action.name=obj.name+'Loop'

def along_route(route,t):
    lengths=[(route[(i+1)%len(route)]-Vector(a)).length for i,a in enumerate(route)]
    remaining=(t%1)*sum(lengths)
    for i,length in enumerate(lengths):
        if remaining <= length:
            return Vector(route[i]).lerp(Vector(route[(i+1)%len(route)]),remaining/length)
        remaining-=length
    return Vector(route[0])

# Convert each route once so its sampling loop only works with vectors.
for obj,route,phase in packets:
    route=[Vector(p) for p in route]
    for frame in range(241):
        obj.location=along_route(route,frame/240+phase)
        obj.keyframe_insert(data_path='location',frame=frame)
    obj.animation_data.action.name=obj.name+'Loop'
for action in bpy.data.actions:
    for layer in action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for curve in bag.fcurves:
                    for key in curve.keyframe_points: key.interpolation='LINEAR'
                    curve.modifiers.new('CYCLES')
scene.frame_set(0)
bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/models/verizon-network-observatory.glb'),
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
bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).parent/'verizon-network-observatory.blend'))
scene.frame_set(35)
scene.render.filepath='/tmp/verizon-network-observatory.png'
bpy.ops.render.render(write_still=True)
