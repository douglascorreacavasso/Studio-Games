"""Acquire selected CC0 material endpoints and build portable N1–N10 packs.
Powered by Poly Haven — https://polyhaven.com. No secrets or local history in output.
"""
import argparse, base64, hashlib, io, json, re, time
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, urlopen
import numpy as np
from PIL import Image, ImageDraw

ROOT=Path(__file__).resolve().parents[1]
ASSETS={
 'oak_planks': ('oak_wood_planks','Oak','Carvalho envernizado'),
 'cobblestone': ('cobblestone_floor_001','Cobble','Calçamento'),
 'dirt': ('park_dirt','Dirt','Terra de parque'),
 'gravel': ('gravel_ground_01','Gravel','Cascalho'),
 'stone': ('rock_01','Stone','Rocha cinza'),
 'bricks': ('red_brick','Bricks','Tijolo vermelho e argamassa'),
 'sand': ('sand_01','Sand','Areia compactada'),
 'clay': ('dry_ground_01','Clay','Solo argiloso seco (equivalente visual)'),
}
CHANNELS=('albedo','normal','roughness','metallic','ao','height')
SIZES=(128,128,128,128,256,512,512,1024,1024,2048)
SAMPLES=(16,32,64,128,256,512,512,1024,1024,2048)
COLORS=(6,10,16,24,40,64,96,128,192,256)
UA='Studio-Games-voxel-reference/1.0 (github.com/douglascorreacavasso/Studio-Games)'
CAP=40_000_000

def allowed_url(url):
    p=urlparse(url)
    return p.scheme=='https' and p.hostname in {'api.polyhaven.com','dl.polyhaven.org','dl.polyhaven.com','cdn.polyhaven.com'} and not p.username and not p.password and p.port in (None,443)

def fetch(url,cap=CAP):
    if not allowed_url(url): raise ValueError('unexpected source: '+url)
    with urlopen(Request(url,headers={'User-Agent':UA}),timeout=90) as r:
        if not allowed_url(r.geturl()): raise ValueError('unexpected redirect')
        data=r.read(cap+1)
    if len(data)>cap: raise ValueError('file too large')
    return data

ALIASES={
    'diff': ('diff','diffuse','albedo','basecolor','base_color'),
    'nor_gl': ('nor_gl','normal_gl','normal_opengl','normal (gl)'),
    'rough': ('rough','roughness'),
    'disp': ('disp','displacement','height'),
    'ao': ('ao','ambient_occlusion','ambient occlusion'),
    'arm': ('arm','ao/rough/metal','ao_rough_metal'),
}

def norm(value):
    return re.sub(r'[^a-z0-9]','',str(value).lower())

def choose(tree,key):
    if not isinstance(tree,dict): return None
    aliases={norm(k) for k in ALIASES.get(key,(key,))}
    for k,group in tree.items():
        if norm(k) not in aliases or not isinstance(group,dict): continue
        for res,options in group.items():
            if norm(res) not in ('2k','2048','2048x2048') or not isinstance(options,dict): continue
            for ext in ('png','jpg','jpeg'):
                for fmt,rec in options.items():
                    if norm(fmt)==ext and isinstance(rec,dict) and isinstance(rec.get('url'),str):
                        return rec
    return None

def checked_image(record):
    if not record: raise ValueError('required 2k map missing')
    raw=fetch(record['url'])
    expected=record.get('md5')
    if not isinstance(expected,str) or hashlib.md5(raw).hexdigest()!=expected.lower() or record.get('size')!=len(raw):
        raise ValueError('provider checksum/size mismatch')
    with Image.open(io.BytesIO(raw)) as im:
        if im.size!=(2048,2048): raise ValueError(f'expected original 2048 square map, got {im.size}')
        # Pillow's direct I;16 -> RGB conversion clips instead of scaling.
        if im.mode.startswith('I;16') or im.mode=='I':
            a=np.asarray(im,dtype=np.float32)
            if a.min()<0 or a.max()>65535: raise ValueError('unsupported integer map range')
            image=Image.fromarray(np.uint8(np.rint(a/257))).convert('RGB')
        else:
            image=im.convert('RGB')
    return image,{'url':record['url'],'source_md5':expected,'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw)}

def acquire(asset):
    tree=json.loads(fetch('https://api.polyhaven.com/files/'+asset,2_000_000))
    if isinstance(tree,dict) and isinstance(tree.get('data'),dict): tree=tree['data']
    if not isinstance(tree,dict): raise ValueError('Unexpected API response')
    images,proof={},{}
    print(asset, 'API map keys:', ', '.join(tree),flush=True)
    for channel,key in [('albedo','diff'),('normal','nor_gl'),('roughness','rough'),('height','disp')]:
        rec=choose(tree,key)
        if not rec:
            raise ValueError(f'{asset}: missing {channel} ({key}) at 2K; available: {list(tree)}')
        images[channel],proof[channel]=checked_image(rec)
    if choose(tree,'ao'):
        images['ao'],proof['ao']=checked_image(choose(tree,'ao'))
    elif choose(tree,'arm'):
        arm,proof['ao']=checked_image(choose(tree,'arm'))
        images['ao']=arm.getchannel('R').convert('RGB')
        proof['ao']['derived']='ARM red channel'
    else:
        images['ao']=Image.new('RGB',(2048,2048),'white')
        proof['ao']={'derived':'neutral white; no source AO'}
    images['metallic']=Image.new('RGB',(2048,2048),'black')
    proof['metallic']={'derived':'nonmetal assumption'}
    return images,proof

def low_image(block):
    s=(ROOT/'assets/voxel/low-reference.js').read_text(encoding='utf-8')
    obj=json.loads(s.split('globalThis.SGVoxelLow=',1)[1].strip().rstrip(';'))
    rec=obj['minecraft:'+block]
    raw=base64.b64decode(rec['data'].split(',',1)[1],validate=True)
    with Image.open(io.BytesIO(raw)) as im: image=im.convert('RGB')
    return image,{'blob':rec['blob'],'source':rec['source'],'license':rec['license']}

def encode(im):
    b=io.BytesIO()
    # Store truly grayscale maps as L; keep albedo/normal RGB if channels differ.
    if im.mode=='RGB':
        a=np.asarray(im)
        if np.array_equal(a[:,:,0],a[:,:,1]) and np.array_equal(a[:,:,0],a[:,:,2]): im=im.getchannel('R')
    im.save(b,format='PNG',compress_level=6)
    encoded=base64.b64encode(b.getvalue()).decode('ascii')
    if len(encoded)>(24_000_000 if im.size==(2048,2048) else 12_000_000): raise ValueError('PNG exceeds library per-map limit')
    return encoded

def scaled(im,n,nearest=False):
    return np.asarray(im.resize((n,n),Image.Resampling.NEAREST if nearest else Image.Resampling.BOX),dtype=np.float32)

def build(low,maps,level):
    if not 1<=level<=10 or set(maps)!=set(CHANNELS): raise ValueError('invalid inputs')
    if level==10: return {k:maps[k].copy() for k in CHANNELS}
    n=SAMPLES[level-1]; size=SIZES[level-1]; t=((level-1)/9)**1.35
    strength=max(0,(level-3)/7); colors=COLORS[level-1]-1
    a=scaled(low,n,True)/255; b=scaled(maps['albedo'],n)/255
    # Preserve endpoint values; linear-light mixing is only an approximate aligned transition.
    mix=(a**2.2*(1-t)+b**2.2*t)**(1/2.2)
    out={'albedo':np.rint(np.rint(mix*colors)/colors*255)}
    for k,neutral in [('roughness',204),('metallic',0),('ao',255),('height',128)]:
        out[k]=neutral+(scaled(maps[k],n)-neutral)*strength
    v=scaled(maps['normal'],n)/127.5-1
    v[:,:,0:2]*=strength;v[:,:,2]=1+(v[:,:,2]-1)*strength
    v/=np.maximum(np.linalg.norm(v,axis=2,keepdims=True),1e-8)
    out['normal']=(v+1)*127.5
    return {k:Image.fromarray(np.uint8(np.clip(np.rint(a),0,255)),'RGB').resize((size,size),Image.Resampling.NEAREST) for k,a in out.items()}

def pack(block,code,label,asset,level,images):
    return {'schema':'studio.games.texture-pack/1','materials':[{
      'id':f'CustomScan{code}N{level}','label':f'{label} · N{level} referência experimental',
      'tileable':False,'provenance':f'Powered by Poly Haven CC0; {asset}; minecraft:{block}; N{level}; revisão visual pendente',
      'maps':{k:encode(images[k]) for k in CHANNELS}}]}

def write_atomic(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    temp=path.with_suffix('.tmp')
    temp.write_text(json.dumps(data,ensure_ascii=False),encoding='utf-8')
    temp.replace(path)

def contact_sheet(folder,block,levels):
    sheet=Image.new('RGB',(5*256,2*290),(25,31,39))
    draw=ImageDraw.Draw(sheet)
    for level in levels:
        x=((level-1)%5)*256;y=((level-1)//5)*290
        with Image.open(folder/f'N{level}-albedo.png') as im: sheet.paste(im,(x,y+26))
        draw.text((x+8,y+6),f'{block} / N{level}',fill='white')
    sheet.save(folder/'N1-N10-comparison.png')

def run(out,blocks,levels):
    report=[]
    for block in blocks:
        asset,code,label=ASSETS[block]
        folder=out/block
        done=[]
        try:
            low,lowproof=low_image(block)
            maps,proof=acquire(asset)
            # Preserve actual provenance even when later level encoding fails.
            write_atomic(folder/'provenance.json',{'schema':'studio.games.scan-provenance/1','block':'minecraft:'+block,'source':'https://polyhaven.com/a/'+asset,'license':'CC0','source_size':2048,'review':'pending','low':lowproof,'channels':proof,'analogue_note':'Solo argiloso natural, não argila pura' if block=='clay' else 'Face e escala precisam de revisão'})
            for level in levels:
                result=build(low,maps,level)
                write_atomic(folder/f'N{level}.json',pack(block,code,label,asset,level,result))
                result['albedo'].resize((256,256),Image.Resampling.NEAREST).save(folder/f'N{level}-albedo.png')
                done.append(level)
            contact_sheet(folder,block,done)
            report.append({'block':block,'status':'generated','levels':done})
        except Exception as exc:
            report.append({'block':block,'status':'failed','levels':done,'error':str(exc)})
            print(block,repr(exc),flush=True)
        write_atomic(out/'report.json',report)
        time.sleep(1)
    return all(x['status']=='generated' for x in report)

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--out',type=Path,default=ROOT/'local-voxel-research'/'scans')
    p.add_argument('--block',action='append',choices=list(ASSETS))
    p.add_argument('--level',action='append',type=int,choices=range(1,11))
    a=p.parse_args()
    if not run(a.out,list(dict.fromkeys(a.block or ASSETS)),list(dict.fromkeys(a.level or range(1,11)))): raise SystemExit(1)

if __name__=='__main__': main()
