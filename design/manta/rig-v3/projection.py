"""Manta projection rig: approved artwork on a closed, deforming volume.

The source illustration remains the identity and surface master. Fins, tail,
body depth and eyelid shells are authored geometry, with one shared rig across
all event clips. This is a limited-view production rig, not a 360-degree sculpt.
Run in Blender 5.2, --background --factory-startup --python this_file.
Append -- --clips to render all transparent event sequences.
"""
import bpy, math, os, sys, collections, json, struct, base64, hashlib
from mathutils import Vector

ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
OUT=os.path.join(ROOT,'.handoff','manta-projection-renders');os.makedirs(OUT,exist_ok=True)
SOURCE=os.path.join(ROOT,'.handoff','brand-assets','VolumeRail-Brand-Assets-v1','00-originals','manta-approved-transparent.png')
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
if os.path.exists(SOURCE):
    image=bpy.data.images.load(SOURCE);source_bytes=open(SOURCE,'rb').read()
else:
    master=os.path.join(os.path.dirname(__file__),'manta-approved-projection-rig.blend')
    with bpy.data.libraries.load(master,link=False) as (source,destination):
        destination.images=[name for name in source.images if 'manta-approved' in name]
    image=destination.images[0];source_bytes=bytes(image.packed_file.data)
image.pack();image.filepath='//manta-approved-source.png';pixels=list(image.pixels);W,H=image.size
def alpha(u,v):
    x=max(0,min(W-1,int(u*(W-1))));y=max(0,min(H-1,int((1-v)*(H-1))))
    return pixels[(y*W+x)*4+3]
def smooth(t):
    t=max(0,min(1,t));return t*t*(3-2*t)
def pulse(t,a,b,c):return smooth((t-a)/(b-a))*(1-smooth((t-b)/(c-b)))
def weights(u,v):
    return ((1-smooth((u-.12)/.31))*(1-smooth((v-.28)/.25)),smooth((u-.73)/.23)*smooth((v-.58)/.24),(1-smooth((u-.24)/.19))*smooth((v-.56)/.19))

def surface(name,back=False):
    mat=bpy.data.materials.new(name);mat.use_nodes=True
    nodes=mat.node_tree.nodes;links=mat.node_tree.links;nodes.clear()
    output=nodes.new('ShaderNodeOutputMaterial');texture=nodes.new('ShaderNodeTexImage');texture.image=image
    emission=nodes.new('ShaderNodeEmission');emission.inputs['Strength'].default_value=1
    if back:emission.inputs['Color'].default_value=(.56,.76,.004,1)
    else:links.new(texture.outputs['Color'],emission.inputs['Color'])
    transparent=nodes.new('ShaderNodeBsdfTransparent');mix=nodes.new('ShaderNodeMixShader')
    links.new(texture.outputs['Alpha'],mix.inputs[0]);links.new(transparent.outputs[0],mix.inputs[1]);links.new(emission.outputs[0],mix.inputs[2]);links.new(mix.outputs[0],output.inputs[0])
    return mat
front_mat=surface('Approved illustration / front');back_mat=surface('Lime underside / back',True)
eye_mat=bpy.data.materials.new('Warm cream / soft spherical eyes');eye_mat.use_nodes=True
nodes=eye_mat.node_tree.nodes;links=eye_mat.node_tree.links;nodes.clear()
out=nodes.new('ShaderNodeOutputMaterial');emission=nodes.new('ShaderNodeEmission')
tex=nodes.new('ShaderNodeTexImage');tex.image=image
coordinate=nodes.new('ShaderNodeCombineXYZ');coordinate.inputs[0].default_value=.59;coordinate.inputs[1].default_value=1-.47
links.new(coordinate.outputs[0],tex.inputs[0])
layer=nodes.new('ShaderNodeLayerWeight');mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
ramp=nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(1.0,1.0,1.0,1);ramp.color_ramp.elements[1].color=(.53,.53,.53,1)
links.new(layer.outputs['Facing'],ramp.inputs[0]);links.new(tex.outputs['Color'],mix.inputs[1]);links.new(ramp.outputs[0],mix.inputs[2]);links.new(mix.outputs[0],emission.inputs[0]);links.new(emission.outputs[0],out.inputs[0])
pupil_mat=bpy.data.materials.new('Black glass pupils');pupil_mat.use_nodes=True
bsdf=pupil_mat.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Base Color'].default_value=(.001,.002,.001,1);bsdf.inputs['Roughness'].default_value=.055;bsdf.inputs['Coat Weight'].default_value=.55
lid_mat=bpy.data.materials.new('Graphite eyelids / sampled surface');lid_mat.use_nodes=True
nodes=lid_mat.node_tree.nodes;links=lid_mat.node_tree.links;nodes.clear()
out=nodes.new('ShaderNodeOutputMaterial');emission=nodes.new('ShaderNodeEmission')
noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=220;noise.inputs['Detail'].default_value=2
ramp=nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(.043,.047,.041,1);ramp.color_ramp.elements[1].color=(.063,.067,.060,1)
links.new(noise.outputs['Fac'],ramp.inputs[0]);links.new(ramp.outputs[0],emission.inputs[0]);links.new(emission.outputs[0],out.inputs[0])
glint_mat=bpy.data.materials.new('Warm white eye glints');glint_mat.use_nodes=True
n=glint_mat.node_tree.nodes;n.clear();a=n.new('ShaderNodeEmission');a.inputs[0].default_value=(1,1,.97,1);o=n.new('ShaderNodeOutputMaterial');glint_mat.node_tree.links.new(a.outputs[0],o.inputs[0])

N=72;stride=N+1;mask=[[alpha(x/N,y/N)>.15 for x in range(stride)] for y in range(stride)]
distance=[[999 for x in range(stride)] for y in range(stride)];queue=collections.deque()
for y in range(stride):
    for x in range(stride):
        if not mask[y][x]:distance[y][x]=0;queue.append((x,y))
while queue:
    x,y=queue.popleft()
    for xx,yy in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
        if 0<=xx<=N and 0<=yy<=N and distance[yy][xx]>distance[y][x]+1:
            distance[yy][xx]=distance[y][x]+1;queue.append((xx,yy))
def depth(u,v):
    x=max(0,min(N,round(u*N)));y=max(0,min(N,round(v*N)))
    wl,wr,wt=weights(u,v)
    thickness=.34*(1-.85*max(wl,wr,wt))*smooth(distance[y][x]/7)
    eye=.075*math.exp(-(((u-.545)/.095)**2+((v-.433)/.107)**2)*1.3)+.05*math.exp(-(((u-.789)/.061)**2+((v-.548)/.067)**2)*1.3)
    return thickness+eye
verts=[];uvs=[];faces=[];material_indices=[]
for side in (-1,1):
    for y in range(stride):
        for x in range(stride):
            u,v=x/N,y/N
            verts.append(((u-.5)*3.6,side*depth(u,v)*(1 if side<0 else .70),(.5-v)*3.6));uvs.append((u,1-v))
    offset=0 if side<0 else stride*stride
    for y in range(N):
        for x in range(N):
            if not (mask[y][x] or mask[y+1][x] or mask[y][x+1] or mask[y+1][x+1]):continue
            a=offset+y*stride+x;b=a+1;c=b+stride;d=a+stride
            faces.append((a,d,c,b) if side<0 else (a,b,c,d));material_indices.append(0 if side<0 else 1)
mesh=bpy.data.meshes.new('Manta / weighted volume');mesh.from_pydata(verts,[],faces);mesh.update()
body=bpy.data.objects.new('MANTA / approved projection mesh',mesh);bpy.context.collection.objects.link(body)
mesh.materials.append(front_mat);mesh.materials.append(back_mat)
uv=mesh.uv_layers.new(name='Approved artwork UV')
for poly,mat in zip(mesh.polygons,material_indices):
    poly.material_index=mat;poly.use_smooth=True
    for loop in poly.loop_indices:uv.data[loop].uv=uvs[mesh.loops[loop].vertex_index]
pose_root=bpy.data.objects.new('MANTA / event motion',None);bpy.context.collection.objects.link(pose_root)
portrait=bpy.data.objects.new('MANTA / fixed portrait orientation',None);bpy.context.collection.objects.link(portrait)
portrait.parent=pose_root;portrait.rotation_euler[1]=math.radians(-65);body.parent=portrait
body.shape_key_add(name='Basis');keys={}
for name,component,hinge,angle in [('Left fin',0,(.35,.33),.30),('Right fin / paper contact',1,(.76,.64),-.38),('Flexible tail',2,(.32,.64),.26)]:
    key=body.shape_key_add(name=name);keys[name]=key
    for i,(x,y,z) in enumerate(verts):
        u,v=uvs[i][0],1-uvs[i][1];weight=weights(u,v)[component]
        px,pz=(hinge[0]-.5)*3.6,(.5-hinge[1])*3.6;dx,dz=x-px,z-pz;a=angle*weight
        key.data[i].co=(px+math.cos(a)*dx+math.sin(a)*dz,y-.12*weight*weight*math.sin(angle),pz-math.sin(a)*dx+math.cos(a)*dz)

blink=[];seams=[];pupils=[]
for name,uc,vc,ru,rv in [('Large eye',.545,.433,.099,.111),('Small eye',.789,.548,.064,.071)]:
    eye_depth=depth(uc,vc)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,location=((uc-.5)*3.6,-eye_depth-.01,(.5-vc)*3.6))
    eye=bpy.context.object;eye.name=name+' / cream globe';eye.parent=portrait;eye.scale=(ru*3.6,.105,rv*3.6);eye.data.materials.append(eye_mat)
    for poly in eye.data.polygons:poly.use_smooth=True
    du=.029 if name=='Large eye' else .018;dv=.027 if name=='Large eye' else .016
    fraction=math.sqrt(max(.1,1-(du/ru)**2-(dv/rv)**2))
    center=((uc+du-.5)*3.6,-eye_depth-.01-.105*fraction+.007,(.5-vc-dv)*3.6)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=20,location=center)
    pupil=bpy.context.object;pupil.name=name+' / glossy moving pupil';pupil.parent=portrait;pupil.scale=(ru*3.6*.50,.026,rv*3.6*.59);pupil.data.materials.append(pupil_mat)
    for poly in pupil.data.polygons:poly.use_smooth=True
    pupils.append((pupil,Vector(center)))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,location=(center[0]-.042,center[1]-.027,center[2]+.062))
    glint=bpy.context.object;glint.name=name+' / key glint';glint.parent=portrait;glint.scale=(ru*.28,.009,rv*.34);glint.data.materials.append(glint_mat)
    pupils.append((glint,glint.location.copy()))
    for upper in (True,False):
        points=[];closed=[];lid_uv=[];lf=[];cols=32;rows=10
        for j in range(rows+1):
            s=j/rows
            open_lat=1.49+(math.pi/2-1.49)*s if upper else -math.pi/2+.08*s
            close_lat=-.026+(math.pi/2+.026)*s if upper else -math.pi/2+(math.pi/2+.026)*s
            for k in range(cols+1):
                lon=-math.pi/2+math.pi*k/cols
                def point(lat):
                    uu=uc+ru*1.035*math.cos(lat)*math.sin(lon);vv=vc-rv*1.035*math.sin(lat)
                    dd=depth(uc,vc)+.025+.210*math.cos(lat)*math.cos(lon)
                    return ((uu-.5)*3.6,-dd,(.5-vv)*3.6)
                points.append(point(open_lat));closed.append(point(close_lat))
                radial_x=math.cos(close_lat)*math.sin(lon);radial_y=-math.sin(close_lat)
                radius=max(.001,math.hypot(radial_x,radial_y))
                lid_uv.append((uc+ru*1.21*radial_x/radius,1-(vc+rv*1.21*radial_y/radius)))
                if j<rows and k<cols:
                    a=j*(cols+1)+k;lf.append((a,a+cols+1,a+cols+2,a+1))
        data=bpy.data.meshes.new(name+' lid');data.from_pydata(points,[],lf);data.update()
        obj=bpy.data.objects.new(name+(' / upper lid' if upper else ' / lower lid'),data);bpy.context.collection.objects.link(obj);obj.parent=portrait;data.materials.append(lid_mat)
        uv=data.uv_layers.new(name='Graphite surface sample')
        for poly in data.polygons:
            poly.use_smooth=True
            for loop in poly.loop_indices:uv.data[loop].uv=lid_uv[data.loops[loop].vertex_index]
        obj.shape_key_add(name='Basis');key=obj.shape_key_add(name='Blink')
        for vertex,co in zip(key.data,closed):vertex.co=co
        blink.append(key)

    seam_data=bpy.data.curves.new(name+' / closed lid seam','CURVE');seam_data.dimensions='3D';seam_data.resolution_u=16;seam_data.bevel_depth=.006;seam_data.bevel_resolution=3
    sp=seam_data.splines.new('BEZIER');sp.bezier_points.add(2)
    for p,co in zip(sp.bezier_points,[(-ru*3.6*.82,0,0),(0,-.012,-rv*3.6*.10),(ru*3.6*.82,0,0)]):p.co=co;p.handle_left_type='AUTO';p.handle_right_type='AUTO'
    seam=bpy.data.objects.new(name+' / lid line',seam_data);bpy.context.collection.objects.link(seam);seam.parent=portrait;seam.location=((uc-.5)*3.6,-eye_depth-.25,(.5-vc)*3.6)
    seam_mat=bpy.data.materials.get('Closed lid line')
    if not seam_mat:
        seam_mat=bpy.data.materials.new('Closed lid line');seam_mat.use_nodes=True;n=seam_mat.node_tree.nodes;n.clear();a=n.new('ShaderNodeEmission');a.inputs[0].default_value=(.009,.011,.008,1);o=n.new('ShaderNodeOutputMaterial');seam_mat.node_tree.links.new(a.outputs[0],o.inputs[0])
    seam_data.materials.append(seam_mat);seams.append(seam)

DURATIONS={'reveal':800,'explore':440,'brief_added':320,'attention':180,'enquiry_received':420}
def pose(action,t):
    left=right=tail=yaw=pitch=shift=close=gaze=0
    if action=='reveal':
        left=pulse(t,.06,.31,.72)*.75;right=pulse(t,.375,.5125,.775)*.62;tail=pulse(t,.18,.52,.91)*.65
        shift=1.60*(1-smooth(t/.375));yaw=-.16*(1-smooth(t/.375));close=pulse(t,.85,.9125,.9875)
    elif action=='explore':
        look=pulse(t,0,.38,1);left=look*.25;right=look*.15;tail=pulse(t,.12,.6,1)*.3;yaw=look*.11;gaze=look
    elif action=='brief_added':
        hand=pulse(t,0,.45,1);right=hand*.90;left=hand*.22;tail=pulse(t,.12,.67,1)*.55
    elif action=='attention':pitch=pulse(t,0,.45,1)*.06
    elif action=='enquiry_received':
        settle=pulse(t,0,.32,1);left=settle*.30;right=settle*.35;pitch=settle*.035;close=pulse(t,.55,.72,.94)
    keys['Left fin'].value=left;keys['Right fin / paper contact'].value=right;keys['Flexible tail'].value=tail
    pose_root.location=(shift,0,0);pose_root.rotation_euler=(pitch,0,yaw)
    for key in blink:key.value=close
    for seam in seams:seam.scale=(max(.00001,close**5),)*3
    for pupil,center in pupils:pupil.location=center+Vector((gaze*.016,0,-gaze*.016))

scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=8;scene.cycles.use_denoising=False
scene.render.resolution_x=512;scene.render.resolution_y=512;scene.render.resolution_percentage=100
scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='Standard';scene.render.fps=60
world=bpy.data.worlds.new('Transparent');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[1].default_value=0;scene.world=world
for name,location,energy,size in [('Eye softbox',(-3,-4,5),550,3),('Eye rim',(3,-2,2),120,2)]:
    light=bpy.data.lights.new(name,'AREA');light.energy=energy;light.shape='DISK';light.size=size
    obj=bpy.data.objects.new(name,light);bpy.context.collection.objects.link(obj);obj.location=location;obj.rotation_euler=(Vector((0,0,0))-obj.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-8,0));camera=bpy.context.object
camera.rotation_euler=(Vector((0,0,0))-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.type='ORTHO';camera.data.ortho_scale=4.10;scene.camera=camera
ranges={};cursor=1
for action,duration in DURATIONS.items():
    count=round(duration/1000*60)+1;ranges[action]={'start':cursor,'count':count,'durationMs':duration}
    scene.timeline_markers.new(action,frame=cursor)
    for n in range(count):
        frame=cursor+n;pose(action,n/(count-1))
        for key in keys.values():key.keyframe_insert('value',frame=frame)
        for key in blink:key.keyframe_insert('value',frame=frame)
        for seam in seams:seam.keyframe_insert('scale',frame=frame)
        for pupil,_ in pupils:pupil.keyframe_insert('location',frame=frame)
        pose_root.keyframe_insert('location',frame=frame);pose_root.keyframe_insert('rotation_euler',frame=frame)
    cursor+=count
scene.frame_start=1;scene.frame_end=cursor-1
scene.frame_set(ranges['reveal']['start']+ranges['reveal']['count']-1);pose('reveal',1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.dirname(__file__),'manta-approved-projection-rig.blend'))
with open(os.path.join(os.path.dirname(__file__),'clips.json'),'w') as f:json.dump(ranges,f,indent=2)
lod=48
lod_depth=[round(depth(x/lod,y/lod)*8192) for y in range(lod+1) for x in range(lod+1)]
lod_mask=[alpha(x/lod,y/lod)>.15 for y in range(lod+1) for x in range(lod+1)]
mask_bytes=bytearray((len(lod_mask)+7)//8)
for i,inside in enumerate(lod_mask):
    if inside:mask_bytes[i//8]|=1<<(i%8)
rig_data={'version':3,'kind':'limited-view projection volume','grid':lod,'depthScale':8192,
    'depth':base64.b64encode(struct.pack('<'+'H'*len(lod_depth),*lod_depth)).decode(),
    'mask':base64.b64encode(mask_bytes).decode(),'orthoScale':4.1,'portraitRadians':math.radians(65),
    'sourceArtworkSha256':hashlib.sha256(source_bytes).hexdigest(),
    'eyes':[{'u':uc,'v':vc,'ru':ru,'rv':rv,'depth':depth(uc,vc),'du':du,'dv':dv} for uc,vc,ru,rv,du,dv in [(.545,.433,.099,.111,.029,.027),(.789,.548,.064,.071,.018,.016)]]}
with open(os.path.join(ROOT,'lib','manta','rig.json'),'w') as f:json.dump(rig_data,f,separators=(',',':'))
for label,action,t in [('ready','reveal',1),('lift','reveal',.5125),('blink','reveal',.9125),('peek','reveal',0)]:
    scene.frame_set(ranges[action]['start']+round(t*(ranges[action]['count']-1)));pose(action,t)
    scene.render.filepath=os.path.join(OUT,label+'.png');bpy.ops.render.render(write_still=True)
if '--clips' in sys.argv:
    for action,record in ranges.items():
        folder=os.path.join(OUT,action);os.makedirs(folder,exist_ok=True)
        for n in range(record['count']):
            scene.frame_set(record['start']+n);pose(action,n/(record['count']-1))
            scene.render.filepath=os.path.join(folder,f'{n:03}.png');bpy.ops.render.render(write_still=True)
