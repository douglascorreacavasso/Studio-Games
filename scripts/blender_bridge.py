"""Export a Studio Games scene to an editable .blend using Blender 4.2+.
Run: blender -b --python scripts/blender_bridge.py -- project.json output.blend [--render image.png] [--rig] [--physics]
No scripts or paths from project JSON are executed. Coordinate conversion: Y-up -> Z-up.
"""
import argparse, json, math, sys, re, shutil, subprocess
from pathlib import Path
import bpy
from mathutils import Vector
ap=argparse.ArgumentParser()
ap.add_argument('project',type=Path);ap.add_argument('output',type=Path)
ap.add_argument('--level');ap.add_argument('--render',type=Path);ap.add_argument('--rig',action='store_true');ap.add_argument('--physics',action='store_true')
ap.add_argument('--texture-root',type=Path,default=Path(__file__).resolve().parent.parent/'assets'/'pbr');ap.add_argument('--strict-textures',action='store_true');ap.add_argument('--texture-resolution',type=int,choices=[1024,2048,4096]);ap.add_argument('--closeup',action='store_true');ap.add_argument('--test-resolution',type=int,choices=[640,960,1280]);
ap.add_argument('--procedural-root',type=Path,default=Path(__file__).resolve().parent.parent/'assets'/'procedural-pbr');ap.add_argument('--generate-procedural',action='store_true',help='Generate missing known recipes locally using Node, at up to 2048 px')
a=ap.parse_args(sys.argv[sys.argv.index('--')+1:])
if a.project.stat().st_size>15_000_000: raise ValueError('Arquivo excessivo')
raw=json.loads(a.project.read_text(encoding='utf8'))
p=next(l['scene'] for l in raw['levels'] if l['id']==(a.level or raw['active'])) if raw['schema']=='studio.games.workspace/1' else raw
if p['schema']!='studio.games/1' or len(p['entities'])>2000: raise ValueError('Cena inválida')
style=p.get('render',{}).get('style','flat')
quality=p.get('render',{}).get('quality','low')
level=p.get('render',{}).get('level')
if level is not None and (type(level)!=int or not 1<=level<=10):raise ValueError('Nível inválido')
res,samples={'low':(720,16),'medium':(1080,32),'high':(1440,64),'ultra':(2160,128),'cinema':(3840,256)}[quality]
if level is not None:
    res,samples=[(720,16),(720,16),(1080,32),(1080,32),(1440,64),(1920,64),(2160,96),(2160,128),(3840,192),(3840,256)][level-1]
opts=p.get('render',{}).get('settings',{})
def setting(key,default,lo,hi):
    v=opts.get(key,default)
    if type(v) not in (int,float) or not math.isfinite(v) or not lo<=v<=hi:raise ValueError('Parâmetro inválido: '+key)
    return v
if level==10:samples=int(setting('samples',256,16,512))
if a.test_resolution:res=a.test_resolution
if style not in ('flat','arcade','painted','realistic'): raise ValueError('Estilo inválido')
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES' if (level is not None and level>=7) or (level is None and quality in ('ultra','cinema')) else 'BLENDER_EEVEE_NEXT'
sc.render.resolution_x=res;sc.render.resolution_y=round(res*9/16);sc.render.resolution_percentage=100
if sc.render.engine=='CYCLES': sc.cycles.samples=samples;sc.cycles.use_denoising=True
def xyz(v): return (v[0],-v[2],v[1])
def rgb(c): return tuple((int(c[i:i+2],16)/255)**2.2 for i in (1,3,5))
sc.gravity=xyz(p['gravity']);sc.render.fps=30
sc.world=bpy.data.worlds.new('Atmosfera');sc.world.use_nodes=True
sc.world.node_tree.nodes['Background'].inputs['Color'].default_value=(*rgb(p['environment']['sky']),1)
sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.6
texture_cache={}
def image_map(asset,channel,path):
    key=(asset,channel,str(path))
    if key not in texture_cache:
        img=bpy.data.images.load(str(path),check_existing=True)
        img.colorspace_settings.name='sRGB' if channel=='albedo' else 'Non-Color'
        img.pack();texture_cache[key]=img
    return texture_cache[key]
PROCEDURAL_IDS={'Bricks063','Bricks099','Planks011','PaintedMetal015','PaintedMetal006','Fabric001','Ground037','Rock030','StudioWeatheredWood','StudioRedBrick','StudioConcrete','StudioDiamondPlate','StudioNeutralFabric','StudioCobblestone','StudioGravel','StudioCeramicTile','RefWood','RefBrick','RefConcrete','RefMetal','RefFabric','RefStone','RefSoil','RefTile'}
DEFAULT_ASSETS={'stone':'Rock030','wood':'Planks011','metal':'PaintedMetal015','fabric':'Fabric001','ground':'Ground037'}
pack_cache={}
def resolve_pack(asset,seed=None):
    if not isinstance(asset,str) or not re.fullmatch(r'[A-Za-z0-9]{1,40}',asset):raise ValueError('ID de textura inválido')
    if seed is not None and (asset not in PROCEDURAL_IDS or type(seed)!=int or not 0<=seed<=1000000):raise ValueError('Semente procedural inválida')
    preferred=a.texture_resolution or (4096 if quality in ('ultra','cinema') else 2048 if quality=='high' else 1024)
    key=(asset,seed,preferred)
    if key in pack_cache:return pack_cache[key]
    order=[preferred]+[v for v in (2048,1024,4096) if v!=preferred]
    def read_pack(root,size,procedural=False):
        d=root/asset/str(size);f=d/'material.json'
        if not f.is_file():return None
        pack=json.loads(f.read_text(encoding='utf8'));maps=pack['maps']
        if pack.get('id')!=asset or pack.get('resolution')!=size:raise ValueError('Manifesto incompatível: '+asset)
        if procedural and pack.get('seed')!=(seed if seed is not None else 0):raise ValueError('Semente do pacote incompatível: '+asset)
        if not {'albedo','normal','roughness'}<=maps.keys():raise ValueError('PBR incompleto: '+asset)
        result={}
        for channel,file in maps.items():
            if not isinstance(file,str) or not re.fullmatch(r'[a-z_]+\.(png|jpg|jpeg)',file):raise ValueError('Nome de mapa inválido')
            path=(d/file).resolve()
            if path.parent!=d.resolve() or not path.is_file():raise ValueError('Mapa ausente: '+str(path))
            result[channel]=path
        print('PBR',asset,'procedural' if procedural else 'biblioteca instalada',size,'px',flush=True)
        if size!=preferred:print('AVISO: resolução solicitada',preferred,'não atendida; usando',size,flush=True)
        return result
    if seed is None:
        for size in order:
            if a.strict_textures and size!=preferred:continue
            result=read_pack(a.texture_root,size)
            if result is not None:pack_cache[key]=result;return result
        if a.strict_textures:raise FileNotFoundError('Textura de biblioteca não instalada: '+asset+' / '+str(preferred))
    if asset in PROCEDURAL_IDS:
        root=a.procedural_root if seed is None else a.procedural_root/('seed-'+str(seed))
        for size in order:
            if a.strict_textures and size!=preferred:continue
            result=read_pack(root,size,True)
            if result is not None:pack_cache[key]=result;return result
        if a.generate_procedural:
            size=min(preferred,2048)
            if a.strict_textures and size!=preferred:raise ValueError('Gerador procedural limitado a 2048 px; resolução estrita não atendida')
            node=shutil.which('node')
            if not node:raise RuntimeError('Node.js necessário para gerar mapas procedurais locais')
            script=Path(__file__).resolve().parent/'generate-texture.cjs'
            subprocess.run([node,str(script),asset,str(size),str(root),str(seed or 0)],check=True,timeout=180)
            result=read_pack(root,size,True)
            if result is None:raise RuntimeError('Gerador não produziu manifesto')
            pack_cache[key]=result;return result
    if seed is not None:raise FileNotFoundError('Receita com semente explícita não instalada; use --generate-procedural: '+asset+' / '+str(seed))
    print('AVISO: mapas ausentes; material simples, nível de textura não certificado:',asset,flush=True)
    pack_cache[key]=None;return None
def add_pbr(m,bs,surface,asset,maps):
    n=m.node_tree.nodes;l=m.node_tree.links
    coord=n.new('ShaderNodeTexCoord');coord.label='UV da malha'
    mapping=n.new('ShaderNodeMapping');mapping.inputs['Scale'].default_value=(surface.get('scale',1)*(setting('tiling',1,.1,16) if level is not None and level>=3 else 1),)*3;l.new(coord.outputs['UV'],mapping.inputs['Vector'])
    nodes={}
    for channel,path in maps.items():
        if channel not in ('albedo','normal','roughness','metallic','ao','height','opacity'):continue
        tex=n.new('ShaderNodeTexImage');tex.label=channel;tex.image=image_map(asset,channel,path);tex.extension='REPEAT';l.new(mapping.outputs['Vector'],tex.inputs['Vector']);nodes[channel]=tex
    l.new(nodes['albedo'].outputs['Color'],bs.inputs['Base Color'])
    l.new(nodes['roughness'].outputs['Color'],bs.inputs['Roughness'])
    if level is not None and level<=3:
        bs.inputs['Roughness'].default_value=1;bs.inputs['Metallic'].default_value=0
        l.remove(bs.inputs['Roughness'].links[0]);return
    if level is not None and level==4:
        l.remove(bs.inputs['Roughness'].links[0]);bs.inputs['Roughness'].default_value=.7;bs.inputs['Metallic'].default_value=0
    if 'metallic' in nodes and (level is None or level>=5):l.new(nodes['metallic'].outputs['Color'],bs.inputs['Metallic'])
    normal=n.new('ShaderNodeNormalMap');normal.space='TANGENT';normal.inputs['Strength'].default_value=setting('normalStrength',1,0,2) if level is not None and level>=4 else 1;l.new(nodes['normal'].outputs['Color'],normal.inputs['Color'])
    if 'height' in nodes and (level is None or level>=5):
        bump=n.new('ShaderNodeBump');bump.inputs['Distance'].default_value=.035;bump.inputs['Strength'].default_value=.4
        l.new(nodes['height'].outputs['Color'],bump.inputs['Height']);l.new(normal.outputs['Normal'],bump.inputs['Normal']);l.new(bump.outputs['Normal'],bs.inputs['Normal'])
    else:l.new(normal.outputs['Normal'],bs.inputs['Normal'])
    if level is not None and level>=6:
        micro=n.new('ShaderNodeTexNoise');micro.label='Microdetalhe';micro.inputs['Scale'].default_value=85;micro.inputs['Detail'].default_value=3
        l.new(coord.outputs['Object'],micro.inputs['Vector']);b=n.new('ShaderNodeBump');b.label='Micro-normal';b.inputs['Strength'].default_value=setting('microStrength',.22,0,1);b.inputs['Distance'].default_value=.012
        prior=bs.inputs['Normal'].links[0].from_socket;l.new(prior,b.inputs['Normal']);l.new(micro.outputs['Fac'],b.inputs['Height']);l.new(b.outputs['Normal'],bs.inputs['Normal'])
    if level is not None and level>=7 and not surface.get('layer'):
        mask=n.new('ShaderNodeTexNoise');mask.label='Máscara procedural de umidade';mask.inputs['Scale'].default_value=2.5;l.new(coord.outputs['Object'],mask.inputs['Vector'])
        ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.48;ramp.color_ramp.elements[1].position=.72;l.new(mask.outputs['Fac'],ramp.inputs['Fac'])
        mix=n.new('ShaderNodeMixRGB');mix.label='Blend base + camada úmida';mix.blend_type='MULTIPLY';mix.inputs[2].default_value=(.48,.62,.44,1);factor=n.new('ShaderNodeMath');factor.operation='MULTIPLY';factor.inputs[1].default_value=setting('blend',.65,0,1);l.new(ramp.outputs['Color'],factor.inputs[0]);l.new(factor.outputs[0],mix.inputs[0]);l.new(nodes['albedo'].outputs['Color'],mix.inputs[1]);l.new(mix.outputs['Color'],bs.inputs['Base Color'])
    if level is not None and level>=7 and surface.get('layer'):
        layer=surface['layer'];overlay=resolve_pack(layer['asset'])
        if overlay:
            uv=n.new('ShaderNodeMapping');uv.label='UV camada secundária';uv.inputs['Scale'].default_value=(layer['scale'],)*3
            l.new(mapping.outputs['Vector'],uv.inputs['Vector'])
            texnodes={}
            for channel in ('albedo','normal','roughness'):
                node=n.new('ShaderNodeTexImage');node.label='Camada '+channel;node.image=image_map(layer['asset'],channel,overlay[channel]);node.extension='REPEAT'
                l.new(uv.outputs['Vector'],node.inputs['Vector']);texnodes[channel]=node
            noise=n.new('ShaderNodeTexNoise');noise.label='Máscara da camada';noise.inputs['Scale'].default_value=2;noise.inputs['Detail'].default_value=2
            l.new(mapping.outputs['Vector'],noise.inputs['Vector'])
            ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.35;ramp.color_ramp.elements[1].position=.7
            l.new(noise.outputs['Fac'],ramp.inputs['Fac'])
            factor=n.new('ShaderNodeMath');factor.operation='MULTIPLY';factor.inputs[1].default_value=layer['amount'];l.new(ramp.outputs['Color'],factor.inputs[0])
            def mix_channel(label,base,over):
                mix=n.new('ShaderNodeMixRGB');mix.label=label;mix.blend_type='MIX';l.new(factor.outputs[0],mix.inputs[0]);l.new(base,mix.inputs[1]);l.new(over,mix.inputs[2]);return mix.outputs['Color']
            l.new(mix_channel('Albedo em camadas',nodes['albedo'].outputs['Color'],texnodes['albedo'].outputs['Color']),bs.inputs['Base Color'])
            l.new(mix_channel('Rugosidade em camadas',nodes['roughness'].outputs['Color'],texnodes['roughness'].outputs['Color']),bs.inputs['Roughness'])
            mixed_normal=mix_channel('Normal em camadas',nodes['normal'].outputs['Color'],texnodes['normal'].outputs['Color'])
            l.new(mixed_normal,normal.inputs['Color'])
            base_metal=n.new('ShaderNodeValue');base_metal.outputs[0].default_value=surface.get('metallic',0)
            layer_metal=n.new('ShaderNodeValue');layer_metal.outputs[0].default_value=layer['metallic']
            l.new(mix_channel('Metalicidade em camadas',nodes['metallic'].outputs['Color'] if 'metallic' in nodes else base_metal.outputs[0],layer_metal.outputs[0]),bs.inputs['Metallic'])
            m['studio_layer']=layer['asset']
    # AO is retained in the material as a separate map, not baked into the albedo.
    # Physical render already accounts for occlusion; use the AO map for game export.
    if 'opacity' in nodes:l.new(nodes['opacity'].outputs['Color'],bs.inputs['Alpha'])
    m['studio_asset']=asset;m['studio_texture_seed']=surface.get('textureSeed',-1);m['studio_channels']=','.join(nodes.keys())
    m['studio_mapping']='UV'
def material(name,color,surface):
    m=bpy.data.materials.new(name);m.use_nodes=True
    n=m.node_tree.nodes;l=m.node_tree.links;bs=n.get('Principled BSDF');c=rgb(color)
    bs.inputs['Base Color'].default_value=(*c,1);bs.inputs['Roughness'].default_value=surface.get('roughness',.65)
    bs.inputs['Metallic'].default_value=surface.get('metallic',0)
    kind=surface.get('kind','stone')
    asset=surface.get('asset');maps=resolve_pack(asset,surface.get('textureSeed')) if asset and level!=1 else None
    if maps:add_pbr(m,bs,surface,asset,maps)
    elif style in ('painted','realistic') and kind!='solid' and level!=1:
        tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=surface.get('scale',4);tex.inputs['Detail'].default_value=2 if style=='painted' else 5
        coord=n.new('ShaderNodeTexCoord');mapping=n.new('ShaderNodeVectorMath');mapping.operation='MULTIPLY'
        mapping.inputs[1].default_value=(7,.4,1) if kind=='wood' else (1,1,1)
        l.new(coord.outputs['Object'],mapping.inputs[0]);l.new(mapping.outputs['Vector'],tex.inputs['Vector'])
        ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(*(v*.45 for v in c),1);ramp.color_ramp.elements[1].color=(*(min(1,v*1.45) for v in c),1)
        if style=='painted': ramp.color_ramp.interpolation='CONSTANT';ramp.color_ramp.elements.new(.48).color=(*c,1)
        l.new(tex.outputs['Fac'],ramp.inputs[0]);l.new(ramp.outputs['Color'],bs.inputs['Base Color'])
        bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.25;bump.inputs['Distance'].default_value=.07;l.new(tex.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs['Normal'],bs.inputs['Normal'])
    m.diffuse_color=(*c,1);return m
def rigid(o,e):
    bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.rigidbody.object_add()
    r=o.rigid_body;r.type='ACTIVE' if e.get('body')=='dynamic' else 'PASSIVE';r.mass=e.get('mass',1);r.friction=e.get('friction',.5);r.restitution=e.get('restitution',.2);r.collision_shape='CONVEX_HULL' if r.type=='ACTIVE' else 'MESH';o.select_set(False)
objects={}
for e in p['entities']:
    w,h,d=e['size'];x,y,z=xyz(e['position']);shape=e['shape']
    loc=(x,y,z+h/2)
    if e.get('mesh'):
        data=e['mesh'];verts=[(v[0]*w,-v[2]*d,(v[1]-.5)*h) for v in data['vertices']];mesh=bpy.data.meshes.new(e['name']);mesh.from_pydata(verts,[],data['faces']);mesh.update();o=bpy.data.objects.new(e['name'],mesh);sc.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.location=loc
    elif shape=='sphere': bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=loc)
    elif shape=='cylinder': bpy.ops.mesh.primitive_cylinder_add(vertices=32,location=loc)
    elif shape=='cone': bpy.ops.mesh.primitive_cone_add(vertices=32,location=loc)
    elif shape=='ramp':
        mesh=bpy.data.meshes.new(e['name']);mesh.from_pydata([(-.5,-.5,-.5),(.5,-.5,-.5),(.5,.5,-.5),(-.5,.5,-.5),(-.5,.5,.5),(.5,.5,.5)],[],[(0,3,2,1),(0,1,5,4),(0,4,3),(1,2,5),(2,3,4,5)]);mesh.update()
        o=bpy.data.objects.new(e['name'],mesh);sc.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.location=loc
    else: bpy.ops.mesh.primitive_cube_add(size=2,location=loc)
    o=bpy.context.object;o.name=e['name'];o['studio_id']=e['id'];o.rotation_euler[2]=math.radians(e['rotationY']);o.scale=(1,1,1) if e.get('mesh') else (w,d,h) if shape=='ramp' else (w/2,d/2,h/2)
    bpy.context.view_layer.objects.active=o;bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    surface=dict(e.get('surface',{}))
    if surface.get('kind','auto')=='auto':surface['kind']=('wood' if shape=='cylinder' else 'ground') if e['role']=='environment' else 'metal' if e['role']=='item' else 'fabric' if e['role'] in ('character','npc') else 'stone'
    if style in ('painted','realistic') and not surface.get('asset') and surface['kind'] in DEFAULT_ASSETS and (a.generate_procedural or not a.strict_textures):surface['asset']=DEFAULT_ASSETS[surface['kind']]
    if surface.get('asset'):
        # Reproject imported primitives after applying scale, so texel scale follows actual geometry.
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.cube_project(cube_size=2.0);bpy.ops.object.mode_set(mode='OBJECT')
    o.data.materials.append(material(o.name,e['color'],surface))
    if shape in ('sphere','cylinder','cone'):
        for poly in o.data.polygons:poly.use_smooth=len(poly.vertices)<=4
    if quality!='low' and shape in ('box','slab') and not e.get('mesh'):
        mod=o.modifiers.new('Bordas físicas','BEVEL');mod.width=min(w,h,d)*.035;mod.segments=3
    if level is not None and level>=8 and surface.get('asset'):
        maps=resolve_pack(surface['asset'],surface.get('textureSeed'))
        if a.physics and e.get('collision','solid')!='decoration':
            print('AVISO: deslocamento visual N8 desativado no sólido físico',e['id'],flush=True)
        elif maps and 'height' in maps:
            sub=o.modifiers.new('Subdivisão para relevo','SUBSURF');sub.subdivision_type='SIMPLE';requested=int(setting('subdivision',3,0,5));safe=max(0,min(requested,int(math.log(max(1,200000/max(1,len(o.data.polygons))),4))));sub.levels=min(2,safe);sub.render_levels=safe
            tex=bpy.data.textures.new('Altura '+surface['asset'],type='IMAGE');tex.image=image_map(surface['asset'],'height',maps['height'])
            dis=o.modifiers.new('Deslocamento geométrico','DISPLACE');dis.texture=tex;dis.texture_coords='UV';dis.strength=min(setting('displacement',.035,0,.2),min(w,h,d)*.12);dis.mid_level=.5
    objects[e['id']]=o
    if a.physics and e['body']!='kinematic':rigid(o,e)
# Terrain matches the original valley height function; Z-up.
n=64;area=p['area'];verts=[]
for j in range(n+1):
    for i in range(n+1):
        x=-area/2+i*area/n;z=-area/2+j*area/n;r=max(0,(max(abs(x),abs(z))-area*.27)/max(1,area*.23))
        y=r*r*(2.4+1.5*math.sin(x*.21+z*.15)**2) if p['environment']['biome']=='valley' else 0
        verts.append((x,-z,y-.015))
faces=[(j*(n+1)+i,j*(n+1)+i+n+1,j*(n+1)+i+n+2,j*(n+1)+i+1) for j in range(n) for i in range(n)]
mesh=bpy.data.meshes.new('Terreno');mesh.from_pydata(verts,[],faces);mesh.update();floor=bpy.data.objects.new('Terreno',mesh);sc.collection.objects.link(floor);mesh.materials.append(material('Solo',p['environment']['ground'],{'kind':'ground','scale':3}))
if a.physics:rigid(floor,{'body':'static'})
# Keyframes for direct clip targets; group motion and game NPC logic remain in Studio Games.
for c in p['clips']:
    o=objects[c['target']];e=next(e for e in p['entities'] if e['id']==c['target'])
    for k in c['keys']:
        x,y,z=xyz(k['position']);o.location=(x,y,z+e['size'][1]/2);o.rotation_euler[2]=math.radians(k['rotationY']);f=round(k['t']*30)+1;o.keyframe_insert(data_path='location',frame=f);o.keyframe_insert(data_path='rotation_euler',frame=f)
    sc.frame_end=max(sc.frame_end,round(c['duration']*30)+1)
# A humanoid armature template per actor, editable in Blender. No skinning or motion-capture claims.
if a.rig:
    for actor in p['actors']:
        e=next(e for e in p['entities'] if e['id']==actor['id']);height=e['size'][1]
        arm=bpy.data.armatures.new('Esqueleto humanoide');rig=bpy.data.objects.new('Rig '+e['name'],arm);sc.collection.objects.link(rig);rig.location=xyz(e['position']);rig.show_in_front=True
        bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig;bpy.ops.object.mode_set(mode='EDIT')
        def bone(name,head,tail,parent=None):
            b=arm.edit_bones.new(name);b.head=Vector(head)*height;b.tail=Vector(tail)*height
            if parent:b.parent=arm.edit_bones[parent]
        bone('pelvis',(0,0,.48),(0,0,.57));bone('spine',(0,0,.57),(0,0,.76),'pelvis');bone('neck',(0,0,.76),(0,0,.84),'spine');bone('head',(0,0,.84),(0,0,.98),'neck')
        for side,k in [('L',1),('R',-1)]:
            bone('upper_arm.'+side,(k*.1,0,.76),(k*.28,0,.65),'spine');bone('forearm.'+side,(k*.28,0,.65),(k*.43,0,.56),'upper_arm.'+side);bone('hand.'+side,(k*.43,0,.56),(k*.49,0,.55),'forearm.'+side)
            bone('thigh.'+side,(k*.09,0,.48),(k*.1,-.015,.26),'pelvis');bone('shin.'+side,(k*.1,-.015,.26),(k*.1,0,.05),'thigh.'+side);bone('foot.'+side,(k*.1,0,.05),(k*.1,-.09,.03),'shin.'+side)
        bpy.ops.object.mode_set(mode='OBJECT')
sc.frame_set(1)
bpy.ops.object.camera_add(location=(area*.72,-area*.84,area*.65) if not a.closeup else (5,-9,3.6));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,1.8 if a.closeup else 1))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=42 if a.closeup else 45;sc.camera=cam
if level is not None and level>=9:
    cam.data.dof.use_dof=True;cam.data.dof.focus_distance=(cam.location-Vector((0,0,1.8 if a.closeup else 1))).length;cam.data.dof.aperture_fstop=setting('fstop',8,1.4,22);cam.data.lens=setting('lens',45,18,100)
for name,loc,power,size in [('Principal',(area*.2,-area*.3,area*.75),area*area*18,area*.4),('Preenchimento',(-area*.4,area*.15,area*.4),area*area*8,area*.5)]:
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power*p['environment']['light']*(setting('exposure',1,.1,3) if level is not None and level>=5 else 1);o.data.shape='DISK';o.data.size=size;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
# Point sources use the same positions and colors; Blender's physical falloff is not the preview attenuation.
if level is None or level>=5:
    for light in p['environment'].get('lights',[])[:4]:
        if not light['enabled'] or light['intensity']<=0:continue
        bpy.ops.object.light_add(type='POINT',location=xyz(light['position']))
        o=bpy.context.object;o.name=light['name'];o.data.color=rgb(light['color'])
        o.data.energy=light['intensity']*100;o.data.shadow_soft_size=.15
        o.data.use_custom_distance=True;o.data.cutoff_distance=light['range']
        o['studio_light_id']=light['id']
a.output.parent.mkdir(parents=True,exist_ok=True);bpy.ops.wm.save_as_mainfile(filepath=str(a.output.resolve()))
if a.render:
    a.render.parent.mkdir(parents=True,exist_ok=True);sc.render.filepath=str(a.render.resolve());sc.render.image_settings.file_format='PNG';bpy.ops.render.render(write_still=True)
