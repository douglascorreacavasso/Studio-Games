"""Acquire four selected CC0 material endpoints and build portable N1–N10 packs.
Powered by Poly Haven — https://polyhaven.com. No secrets or local history in output.
"""
import argparse, base64, hashlib, io, json, re, time
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, urlopen
import numpy as np
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
ASSETS={
 'oak_planks': ('oak_wood_planks','Oak','Carvalho envernizado'),
 'cobblestone': ('cobblestone_floor_001','Cobble','Calçamento'),
 'dirt': ('park_dirt','Dirt','Terra de parque'),
 'gravel': ('gravel_ground_01','Gravel','Cascalho'),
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

def choose(tree,key):
    options=tree.get(key,{}).get('2k',{})
    for ext in ('png','jpg','jpeg'):
        rec=options.get(ext)
        if isinstance(rec,dict) and isinstance(rec.get('url'),str): return rec
    return None

def checked_image(record):
    if not record: raise ValueError('required 2k map missing')
    raw=fetch(record['url'])
    expected=record.get('md5')
    if not isinstance(expected,str) or hashlib.md5(raw).hexdigest()!=expected.lower() or record.get('size')!=len(raw):
        raise ValueError('provider checksum/size mismatch')
    with Image.open(io.BytesIO(raw)) as im:
        if im.size!=(2048,2048): raise ValueError('expected original 2048 square map')
        image=im.convert('RGB')
    return image,{'url':record['url'],'source_md5':expected,'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw)}

def acquire(asset):
    tree=json.loads(fetch('https://api.polyhaven.com/files/'+asset,2_000_000))
    images,proof={},{}
    for channel,key in [('albedo','diff'),('normal','nor_gl'),('roughness','rough'),('height','disp')]:
        images[channel],proof[channel]=checked_image(choose(tree,key))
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
    b=io.BytesIO();im.save(b,format='PNG',compress_level=4)
    return base64.b64encode(b.getvalue()).decode('ascii')

def scaled(im,n,nearest=False):
    return np.asarray(im.resize((n,n),Image.Resampling.NEAREST if nearest else Image.Resampling.BOX),dtype=np.float32)

def build(low,maps,level):
    if not 1<=level<=10 or set(maps)!=set(CHANNELS): raise ValueError('invalid inputs')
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
    # N10 retains original reference pixels, including the supplied normal map.
    if level==10: return {k:maps[k].copy() for k in CHANNELS}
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

def run(out,blocks,levels):
    for block in blocks:
        asset,code,label=ASSETS[block]
        low,lowproof=low_image(block)
        maps,proof=acquire(asset)
        folder=out/block
        for level in levels:
            result=build(low,maps,level)
            write_atomic(folder/f'N{level}.json',pack(block,code,label,asset,level,result))
            folder.mkdir(parents=True,exist_ok=True)
            result['albedo'].resize((256,256),Image.Resampling.NEAREST).save(folder/f'N{level}-albedo.png')
        write_atomic(folder/'provenance.json',{'schema':'studio.games.scan-provenance/1','block':'minecraft:'+block,'source':'https://polyhaven.com/a/'+asset,'license':'CC0','source_size':2048,'levels':levels,'review':'pending','low':lowproof,'channels':proof})
        time.sleep(1)

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--out',type=Path,default=ROOT/'local-voxel-research'/'scans')
    p.add_argument('--block',action='append',choices=list(ASSETS))
    p.add_argument('--level',action='append',type=int,choices=range(1,11))
    a=p.parse_args()
    run(a.out,list(dict.fromkeys(a.block or ASSETS)),list(dict.fromkeys(a.level or range(1,11))))

if __name__=='__main__': main()
