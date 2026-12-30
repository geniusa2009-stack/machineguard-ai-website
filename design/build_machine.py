"""Original MachineGuard engineering visual, built parametrically in Blender.
Run: blender -b -t 8 -P design/build_machine.py -- assets/machine
The geometry is illustrative, not a measurement or a certified machine design.
"""
import bpy, math, sys, os
from mathutils import Vector
from math import sin, cos, pi
from pathlib import Path
OUT=Path(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'assets/machine').resolve()
OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for block in list(bpy.data.materials): bpy.data.materials.remove(block)

def mat(name,color,metal=0,rough=.42):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
    return m
navy=mat('Machine enamel / graphite navy',(.055,.105,.145),.55,.33)
steel=mat('Machined stainless steel',(.46,.52,.55),.78,.26)
alloy=mat('Cast grey steel',(.27,.30,.32),.65,.4)
black=mat('Blackened steel / rubber',(.028,.034,.039),.3,.48)
copper=mat('Copper rotor conductor',(.49,.20,.07),.72,.28)
cyan=mat('MachineGuard sensor enamel',(.015,.35,.43),.40,.36)
ivory=mat('Instrument label',(.8,.84,.83),.05,.54)

def root(name):
    o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o);return o
base=root('BASE');pump=root('PUMP');coupling=root('COUPLING');housing=root('MOTOR_HOUSING')
front=root('FRONT_END_BELL');rotor=root('ROTOR');rear=root('REAR_BELL');fan=root('FAN_COWL')
groups=[base,pump,coupling,housing,front,rotor,rear,fan]

def apply(obj,name,material,group,bevel=0.0,smooth=False):
    obj.name=name;obj.data.materials.append(material)
    if group: obj.parent=group
    if bevel:
        mod=obj.modifiers.new('Machined edge radii','BEVEL');mod.width=bevel;mod.segments=2
        mod=obj.modifiers.new('Weighted surface normals','WEIGHTED_NORMAL');mod.keep_sharp=True;mod.weight=40
    if smooth:
        for poly in obj.data.polygons:poly.use_smooth=True
    return obj

def box(name,size,loc,material,group=None,bevel=.035,rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if rot:o.rotation_euler=rot
    return apply(o,name,material,group,bevel)
def cyl(name,r,depth,loc,material,group=None,axis='X',verts=48,bevel=.014,r2=None):
    if r2 is None:bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=depth,location=loc)
    else:bpy.ops.mesh.primitive_cone_add(vertices=verts,radius1=r,radius2=r2,depth=depth,location=loc)
    o=bpy.context.object
    if axis=='X':o.rotation_euler[1]=pi/2
    elif axis=='Y':o.rotation_euler[0]=pi/2
    return apply(o,name,material,group,bevel,True)
def ring(name,outer,inner,depth,x,z,material,group=None,y=0,segments=64,axis='X',bevel=.012):
    # Hollow turned ring, with open bore and four connected radial surfaces.
    v=[];f=[]
    for k in range(4):
        r=outer if k in (0,1) else inner;a=-depth/2 if k in (0,3) else depth/2
        for i in range(segments):
            t=2*pi*i/segments
            v.append((a,r*cos(t),r*sin(t)) if axis=='X' else (r*cos(t),r*sin(t),a))
    for k in range(4):
        n=(k+1)%4
        for i in range(segments):j=(i+1)%segments;f.append((k*segments+i,k*segments+j,n*segments+j,n*segments+i))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(v,[],f);mesh.update()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj);obj.location=(x,y,z)
    return apply(obj,name,material,group,bevel,True)
def bolts(name,x,z,r,n,group,axis='X',y=0,scale=1):
    for i in range(n):
        a=2*pi*i/n
        loc=(x,r*cos(a)+y,z+r*sin(a)) if axis=='X' else (x+r*cos(a),y+r*sin(a),z)
        cyl(name+' · '+str(i+1),.059*scale,.066*scale,loc,steel,group,axis,verts=6,bevel=.007)
def curve(name,pts,material,group,r=.038):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=16;c.bevel_depth=r;c.bevel_resolution=3
    s=c.splines.new('BEZIER');s.bezier_points.add(len(pts)-1)
    for p,co in zip(s.bezier_points,pts):p.co=co;p.handle_left_type='AUTO';p.handle_right_type='AUTO'
    o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);o.data.materials.append(material);o.parent=group;return o

Z=1.27
# Heavy welded equipment skid, mounting pads, isolated feet and fasteners.
box('Welded machine skid',(6.35,2.45,.22),(0,0,.22),navy,base,.055)
box('Top mounting plate',(6.04,2.28,.075),(0,0,.365),alloy,base,.026)
for x in (-2.4,2.4):
    for y in (-.89,.89):
        box('Mounting pad',(.51,.36,.13),(x,y,.08),black,base,.027)
        cyl('Foundation bolt washer',.115,.045,(x,y,.43),steel,base,'Z',24)
        cyl('Foundation bolt',.083,.095,(x,y,.49),steel,base,'Z',6)
# Pump cast circular volute, inlet throat / outlet, visible machined flanges.
box('Pump mounting foot',(1.45,1.54,.16),(-2.02,0,.48),navy,pump)
for y in (-.55,.55):box('Pump pedestal',(.62,.33,.62),(-1.95,y,.77),navy,pump,.055)
cyl('Pump volute casing',.83,.75,(-2.03,0,Z),navy,pump,r2=.72)
ring('Pump front flange',.81,.34,.12,-2.48,Z,alloy,pump)
ring('Pump inlet tube',.40,.28,.57,-2.75,Z,steel,pump)
ring('Suction flange',.50,.28,.115,-3.06,Z,steel,pump)
ring('Inlet gasket',.43,.28,.035,-3.13,Z,black,pump)
bolts('Pump casing bolt',-2.55,Z,.69,10,pump)
bolts('Suction flange bolt',-3.13,Z,.42,6,pump,scale=.86)
cyl('Pump bearing extension',.43,.35,(-1.52,0,Z),alloy,pump)
ring('Bearing flange',.47,.20,.13,-1.30,Z,steel,pump)
bolts('Bearing housing bolt',-1.22,Z,.38,6,pump,scale=.7)
# Vertical discharge neck, realistic hollow bore and pipe coupling.
cyl('Discharge neck',.34,.61,(-2.05,0,2.09),navy,pump,'Z',r2=.30)
ring('Discharge top flange',.43,.23,.14,-2.05,2.43,steel,pump,axis='Z')
ring('Discharge bore',.30,.23,.20,-2.05,2.56,alloy,pump,axis='Z')
bolts('Discharge flange bolt',-2.05,2.52,.35,6,pump,'Z',scale=.75)
# Exposed coupling stub and jaw coupling (assembly visual, not a real diagnostic part).
cyl('Shaft coupling',.18,1.3,(-.74,0,Z),steel,coupling)
cyl('Pump-side coupling hub',.39,.29,(-1.0,0,Z),alloy,coupling)
cyl('Motor-side coupling hub',.39,.29,(-.54,0,Z),alloy,coupling)
cyl('Flexible coupling element',.33,.15,(-.77,0,Z),black,coupling)
for x in (-1.18,-.38):bolts('Coupling face screw',x,Z,.30,6,coupling,scale=.7)
# Housing — open bore reveals rotor in exploded pose. Cooling fins follow the long axis.
ring('Cast motor stator body',.79,.63,2.28,1.11,Z,navy,housing,segments=80)
for i in range(32):
    a=2*pi*i/32
    if abs(sin(a))<.30 and cos(a)>0: pass
    fin=box('Longitudinal cooling fin '+str(i+1),(2.16,.095,.16),(1.11,.83*cos(a),Z+.83*sin(a)),navy,housing,.021,(a-pi/2,0,0))
for x in (.0,2.24):ring('Stator end lip',.91,.64,.18,x,Z,alloy,housing,segments=72)
# Motor feet and terminal enclosure.
for x in (.43,1.71):
    for y in (-.59,.59):
        box('Motor foot',(.54,.44,.18),(x,y,.48),navy,housing,.03)
        box('Motor support web',(.35,.25,.48),(x,y,.76),navy,housing,.04)
        cyl('Motor anchor bolt',.063,.08,(x,y,.60),steel,housing,'Z',6)
box('Terminal enclosure',(.91,.66,.37),(1.06,0,2.25),navy,housing,.035)
box('Terminal enclosure lid',(.99,.72,.09),(1.06,0,2.47),alloy,housing,.025)
for x in (.68,1.44):
    for y in (-.25,.25):cyl('Terminal cover screw',.035,.025,(x,y,2.532),steel,housing,'Z',6)
# Small terminal connector and neutral nameplate.
cyl('Cable gland',.105,.22,(1.55,-.25,2.31),black,housing)
curve('Electrical conduit',[(1.65,-.26,2.31),(1.9,-.43,2.24),(1.97,-.67,1.91),(1.97,-.8,1.48)],black,housing,.049)
box('Metal data plate',(.52,.026,.21),(1.04,-.884,1.41),steel,housing,.008)
for x in (.83,1.25):cyl('Data plate rivet',.025,.025,(x,-.905,1.41),alloy,housing,'Y',10)
# Front and rear end shields, rotor and fan.
cyl('Front end shield',.83,.28,(-.16,0,Z),navy,front,r2=.70)
ring('Drive-end bearing seat',.42,.17,.19,-.34,Z,steel,front)
bolts('Drive-end cap bolt',-.33,Z,.70,8,front)
cyl('Rotor shaft',.16,3.0,(1.12,0,Z),steel,rotor,bevel=.009)
cyl('Laminated rotor core',.565,1.74,(1.11,0,Z),alloy,rotor,verts=72)
for x in (.22,2.00):ring('Rotor end ring',.58,.21,.14,x,Z,copper,rotor)
for i in range(28):
    a=2*pi*i/28
    box('Rotor cage conductor '+str(i+1),(1.76,.035,.06),(1.11,.556*cos(a),Z+.556*sin(a)),copper,rotor,.007,(a-pi/2,0,0))
cyl('Rear end bell',.83,.25,(2.39,0,Z),navy,rear,r2=.71)
ring('Rear bearing cover',.38,.18,.12,2.56,Z,steel,rear)
bolts('Rear cap bolt',2.55,Z,.69,8,rear)
# Fan cowl with steel radial finger guard.
ring('Fan cowl shell',.80,.72,.36,2.72,Z,navy,fan)
ring('Fan guard outer rim',.81,.67,.09,2.94,Z,alloy,fan)
ring('Fan guard inner ring',.33,.28,.065,2.97,Z,alloy,fan)
cyl('Fan hub',.18,.20,(2.94,0,Z),black,fan)
for i in range(20):
    a=2*pi*i/20
    box('Fan grille strut '+str(i+1),(.055,.035,.68),(2.98,.34*cos(a),Z+.34*sin(a)),steel,fan,.006,(a-pi/2,0,0))
for i in range(7):
    a=2*pi*i/7
    box('Cooling fan blade '+str(i+1),(.08,.13,.49),(2.77,.35*cos(a),Z+.35*sin(a)),black,fan,.018,(a-pi/2,0,0))
# Actual modeled industrial sensor housings; restrained cyan paint.
def sensor(name,x,y,z,group):
    cyl(name+' / threaded base',.14,.10,(x,y,z),steel,group,'Z',6)
    cyl(name+' / sensing body',.108,.12,(x,y,z+.105),cyan,group,'Z',24)
    cyl(name+' / metal cap',.09,.035,(x,y,z+.18),steel,group,'Z',32)
    return (x,y,z+.19)
sensor('Point 01 - bearing vibration',-1.53,-.25,1.76,pump)
sensor('Point 02 - radial vibration',.15,-.18,2.17,housing)
sensor('Point 03 - temperature',1.85,-.23,2.18,housing)
curve('Bearing sensor cable',[(-1.53,-.25,1.95),(-1.48,-.55,1.97),(-1.35,-.69,1.61),(-1.31,-.72,.54)],black,pump,.026)
curve('Vibration sensor cable',[(.15,-.18,2.36),(.34,-.34,2.43),(.54,-.37,2.36),(.61,-.30,2.31)],black,housing,.025)
curve('Thermal sensor cable',[(1.85,-.23,2.37),(1.81,-.44,2.42),(1.65,-.52,2.30),(1.44,-.30,2.25)],black,housing,.025)

# Render engine and camera. One real studio setup, same exact geometry in every view.
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=48;scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED';scene.render.threads=8
scene.render.resolution_x=1120;scene.render.resolution_y=840;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=True
scene.view_settings.view_transform='AgX'
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.59,.63,.67,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.65
def point(obj,target):obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def area(name,loc,energy,size,color):
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;o.data.color=color;point(o,(0,0,1))
area('Large studio key',(-4,-6,7),1850,7,(1,.96,.9))
area('Broad fill',(3,-2,6),1250,5,(.84,.93,1))
area('Edge softbox',(2,5,5),2300,6,(1,1,1))
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.01));plane=bpy.context.object;plane.name='STUDIO_SHADOW';plane.is_shadow_catcher=True
plane.data.materials.append(mat('Studio neutral',(.74,.76,.75),0,.75))
bpy.ops.object.camera_add();camera=bpy.context.object;camera.name='Studio camera';camera.data.type='ORTHO';scene.camera=camera
# A single articulated asset. Frame 1 assembled, 2 measurement, 3 mid-disassembly, 4 separated, 5 returned to assembled.
def pose(explosion,view):
    base.location=(0,0,0);pump.location=(-.6*explosion,0,0);coupling.location=(-.19*explosion,0,0)
    front.location=(-.35*explosion,0,0);housing.location=(.14*explosion,0,0)
    rotor.location=(2.15*explosion,0,0);rear.location=(3.10*explosion,0,0);fan.location=(3.65*explosion,0,0)
    loc,target,scale=view;camera.location=loc;point(camera,target);camera.data.ortho_scale=scale
views=[
 ('assembled',0,((4.8,-10.5,6.3),(0,0,1.25),7.6)),
 ('sense',0,((1.9,-10.5,5.9),(-.52,0,1.50),6.1)),
 ('inspect',.52,((2,-12.5,6.1),(.70,0,1.33),9.1)),
 ('exploded',1,((1.4,-14,6.1),(1.35,0,1.3),10.95)),
 ('decision',0,((5.5,-10,5.5),(.0,0,1.30),7.5))
]
# Persist parametric source scene with assembled model. The project script also regenerates every asset.
pose(0,views[0][2])
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'machine-source.blend'),compress=True)
# Compact animated glTF export: group transforms are animated on one timeline.
for frame,ex in [(1,0),(36,0),(66,.52),(96,1),(132,0)]:
    scene.frame_set(frame);pose(ex,views[0][2])
    for g in groups:g.keyframe_insert(data_path='location',frame=frame)
scene.frame_start=1;scene.frame_end=132;scene.frame_set(1)
# Convert cables to mesh for reliable portable glTF. Exclude studio lights/camera/plane.
bpy.ops.object.select_all(action='DESELECT')
for o in list(bpy.data.objects):
    if o.type=='CURVE':
        bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o.select_set(False)
for o in bpy.data.objects:
    if o in groups or (o.parent in groups and o.type=='MESH'):o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'machine.glb'),export_format='GLB',use_selection=True,export_animations=True,export_apply=True,export_animation_mode='SCENE',export_yup=True)
# Render five stills from the actual Blender model, with alpha and contact shadows.
for name,ex,view in views:
    scene.frame_set(1);pose(ex,view)
    # frame_set precedes pose, so direct transforms are used for every render.
    scene.render.filepath=str(OUT/(name+'.png'));bpy.ops.render.render(write_still=True)
    print('RENDER DONE:',name,flush=True)
