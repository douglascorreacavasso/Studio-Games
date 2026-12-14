"""Install curated CC0 PBR packs into a local library; no runtime network needed.
python scripts/texture_library.py --resolution 2 --out assets/pbr
"""
import argparse, hashlib, json, re, tempfile, urllib.request, zipfile, shutil
from pathlib import Path
CATALOG={'Bricks063':'Parede de pedra','Bricks099':'Alvenaria medieval','Planks011':'Tábuas com pregos','PaintedMetal015':'Metal pintado oxidado','PaintedMetal006':'Metal verde oxidado','Fabric001':'Tecido','Ground037':'Solo com musgo','Rock030':'Rocha'}
CHANNELS={'Color':'albedo','NormalGL':'normal','NormalDX':'normal_dx','Roughness':'roughness','Metalness':'metallic','Metallic':'metallic','AmbientOcclusion':'ao','Displacement':'height','Opacity':'opacity'}
def unpack(source, dest, asset, resolution):
    dest=Path(dest); dest.mkdir(parents=True,exist_ok=True)
    maps={}
    with zipfile.ZipFile(source) as z:
        if sum(i.file_size for i in z.infolist())>2_000_000_000: raise ValueError('Arquivo expandido excede limite')
        for i in z.infolist():
            m=re.fullmatch(r'.*_(Color|NormalGL|NormalDX|Roughness|Metalness|Metallic|AmbientOcclusion|Displacement|Opacity)\.(png|jpg|jpeg)',Path(i.filename).name,re.I)
            if not m or i.is_dir():continue
            channel=next(v for k,v in CHANNELS.items() if k.lower()==m[1].lower())
            if channel in maps:raise ValueError('Canal duplicado: '+channel)
            name=channel+'.'+m[2].lower()
            with z.open(i) as f, (dest/name).open('wb') as o:shutil.copyfileobj(f,o)
            maps[channel]=name
    if not {'albedo','normal','roughness'}<=maps.keys():raise ValueError('Conjunto incompleto (albedo, NormalGL e roughness obrigatórios)')
    manifest={'id':asset,'name':CATALOG[asset],'source':'https://ambientcg.com/view?id='+asset,'license':'CC0-1.0','resolution':resolution*1024,'maps':maps}
    (dest/'material.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')
    return manifest
def install(asset,resolution,root):
    fmt='JPG' if asset=='Fabric001' else 'PNG'
    url=f'https://ambientcg.com/get?file={asset}_{resolution}K-{fmt}.zip'
    root.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=root) as t:
        t=Path(t); archive=t/'pack.zip'
        req=urllib.request.Request(url,headers={'User-Agent':'StudioGamesMaterialLibrary/1.0'})
        with urllib.request.urlopen(req,timeout=120) as f,archive.open('wb') as o:
            total=0
            while chunk:=f.read(1024*1024):
                total+=len(chunk)
                if total>400_000_000:raise ValueError('Download excede limite')
                o.write(chunk)
        pack=t/'material';m=unpack(archive,pack,asset,resolution)
        with archive.open('rb') as f:m['archive_sha256']=hashlib.file_digest(f,'sha256').hexdigest()
        m['format']=fmt
        (pack/'material.json').write_text(json.dumps(m,ensure_ascii=False,indent=2),encoding='utf8')
        target=root/asset/str(resolution*1024);target.parent.mkdir(parents=True,exist_ok=True)
        if target.exists():raise FileExistsError(str(target)+' já existe; preserve ou remova manualmente')
        pack.rename(target)
        print(asset,sorted(m['maps']),target,flush=True)
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--resolution',type=int,choices=[1,2,4],default=2);ap.add_argument('--out',type=Path,default=Path('assets/pbr'));ap.add_argument('--asset',choices=CATALOG,action='append');args=ap.parse_args()
    for asset in args.asset or CATALOG:
        if (args.out/asset/str(args.resolution*1024)/'material.json').is_file():
            print(asset,'já instalado; preservado');continue
        install(asset,args.resolution,args.out)
if __name__=='__main__':main()
