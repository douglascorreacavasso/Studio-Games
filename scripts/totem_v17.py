"""Reference-conditioned multiscale materials and CPU totem benchmark (not a scan).
UV v is vertical, six wood courses run horizontally. Material light is never baked.
"""
import numpy as np
import cv2
from pathlib import Path
from PIL import Image
import argparse,json,math

RES=(0,256,512,1024,2048,2048,4096,4096,8192,8192)
SEG=(8,12,16,24,32,48,64,96,160,256)
ROWS=(18,24,32,48,64,96,128,192,320,512)
FAMILIES=('wood','stone','fire','ice')

def profile(level):
    if type(level)!=int or not 1<=level<=10:raise ValueError('Invalid level')
    return dict(level=level,resolution=RES[level-1],segments=SEG[level-1],rings=ROWS[level-1],micro=level>=6,displacement=level>=8,finish=level>=9)

def fract(x):return x-np.floor(x)
def smooth(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def sample(a,u,v):
    h,w=a.shape[:2];sh=u.shape
    return cv2.remap(a,((u%1)*(w-1)).astype('float32').reshape(sh),((v%1)*(h-1)).astype('float32').reshape(sh),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)

def wood_uv(u,v):
    # Six courses, not six repeats on each face. Sample one intact grain strip.
    row=np.floor(np.clip(v,0,.999999)*6);t=fract(v*6)
    return u,.055+.135*t,row,t

def material(kind,u,v,level,source,finish='natural'):
    """sRGB pigment, height, roughness, metallic, emissive RGB; deterministic UV."""
    p=profile(level);u=np.asarray(u,np.float32);v=np.asarray(v,np.float32)
    grain=np.sin(2*np.pi*(v*37+.62*np.sin(u*19)+.18*np.sin(u*53)+.12*np.sin(u*113+v*23)))
    fine=np.sin(2*np.pi*(v*119+.8*np.sin(u*31+v*7)+.22*np.sin(u*97)+.12*np.sin(u*173+v*11)))
    nano=np.sin(2*np.pi*(v*(703 if level==10 else 331)+.75*np.sin(u*87+v*19)+.2*np.sin(u*251)))
    macro=np.sin(2*np.pi*u*5)*np.sin(2*np.pi*v*7)
    h=np.full(u.shape,.5,np.float32);r=h.copy();metal=np.zeros_like(h);em=np.zeros((*u.shape,3),np.float32)
    if kind=='wood':
        su,sv,row,t=wood_uv(u,v);base=sample(source,su,sv)
        seam=smooth(np.minimum(t,1-t)/.023);b=base*(.92+.12*np.sin(row*2.37))[...,None]
        b*= (.52+.48*seam)[...,None];h=.5-.22*(1-seam)+.024*grain;r=np.full_like(h,.74)
        if level>=6:
            # Directional short fissures, bounded by grain and sparse length envelope.
            line=fract(v*89+.08*np.sin(u*41));crack=np.exp(-((line-.5)/.027)**2)*smooth((np.sin(u*113+row*5)-.63)/.37)
            h+=.005*fine-.052*crack;b*= (1-.16*crack+.035*fine)[...,None]
        if level>=9:
            splinter=np.exp(-((t-.04-.009*np.sin(u*211))/.012)**2)*smooth((np.sin(u*431)-.55)/.45)
            h+=.0015*nano+.022*splinter;b*= (1+.018*nano+.05*splinter)[...,None]
            r=np.clip((.29 if finish=='oiled' else .79 if finish=='dry' else .53)+.08*grain+.08*macro,.12,.96)
    elif kind=='stone':
        b=sample(source,u*2,v*2);r=np.full_like(h,.86)
        cell=np.minimum(fract(v*12),1-fract(v*12));groove=np.exp(-(cell/.035)**2)
        h=.51+.055*macro-.08*groove;b*= (1-.15*groove)[...,None]
        if level>=6:
            pores=np.maximum(0,np.sin(u*307)*np.sin(v*389)-.75)*4;h+=.022*fine-.035*pores;b*= (1-.10*pores)[...,None]
        if level>=9:h+=.003*nano*np.sin(u*123+v*111);r=np.clip(.83+.08*macro+.035*nano,.45,1)
    elif kind=='fire':
        b=sample(source,u*2,v*2)*.29; r=np.full_like(h,.65)
        a=fract(u*7+.16*np.sin(v*35)+.05*np.sin(v*113));c=fract(v*9+.12*np.sin(u*39));f=np.exp(-(np.minimum(a,1-a)/.052)**2)+.7*np.exp(-(np.minimum(c,1-c)/.045)**2)
        f=np.clip(f,0,1);h=.52-.14*f
        # Emission is separate from pigment and does not enter opaque height as light.
        em=f[...,None]*np.array([1.,.28,.025],np.float32)*(.8 if level>=5 else .25)
        if level>=6:h+=.012*macro+.008*fine*np.sin(u*71+v*33);em*= (1+.12*grain)[...,None]
        if level>=9:h+=.003*nano*np.sin(u*211+v*89);r=np.clip(.60+.12*macro,.2,.9)
    elif kind=='ice':
        b=np.stack([.26+.07*macro,.58+.08*macro,.72+.09*macro],-1);r=np.full_like(h,.31)
        crack=np.exp(-((fract(u*9+v*4+.06*np.sin(v*73))-.5)/.024)**2)
        h=.5-.07*crack;b+=crack[...,None]*.13
        if level>=6:h+=.014*fine;b+=.024*fine[...,None]
        if level>=9:h+=.002*nano;r=np.clip(.17+.12*macro+.045*fine,.07,.5)
    else:raise ValueError('Unknown family')
    if level==1:b=np.broadcast_to(np.mean(source,axis=(0,1)) if kind in ('wood','stone') else [.25,.20,.19] if kind=='fire' else [.26,.58,.72],b.shape).copy();h[:]=.5;em[:]=0
    if level<4:h[:]=.5
    return np.clip(b,0,1).astype('float32'),np.clip(h,0,1).astype('float32'),r,metal,em

def mesh(kind,level,source):
    p=profile(level);ns,nr=p['segments'],p['rings'];v,u=np.meshgrid(np.linspace(0,1,nr+1),np.linspace(0,1,ns+1),indexing='ij');a=u*2*np.pi
    # Profile with base, collar, shaft, shoulders and crown.
    yy=[0,.045,.075,.12,.16,.20,.76,.80,.85,.90,.96,1]
    rr={'wood':[.57,.62,.62,.48,.48,.38,.36,.48,.48,.60,.53,.38],'stone':[.68,.68,.58,.55,.43,.43,.40,.46,.56,.62,.62,.47],'fire':[.60,.60,.48,.45,.39,.47,.38,.49,.35,.49,.35,.13],'ice':[.62,.63,.50,.42,.37,.44,.43,.35,.48,.33,.23,.015]}[kind]
    radius=np.interp(v,yy,rr);flute={'wood':.025,'stone':.035,'fire':.055,'ice':.095}[kind]
    radius+=flute*np.cos(a*(8 if kind in ('wood','stone') else 5))*np.sin(np.pi*v)**2
    if p['displacement']:
        _,height,*_=material(kind,u.astype('float32'),(1-v).astype('float32'),level,source);radius+=.07*(height-.5)*np.sin(np.pi*v)
    radius[:,-1]=radius[:,0]
    verts=np.stack([radius*np.cos(a),v*2.85,radius*np.sin(a)],-1).astype('float32');uv=np.stack([u,1-v],-1).astype('float32')
    # Shared ring grid; duplicated UV seam by design. Add flat caps, exported mesh closed after welding.
    ids=np.arange((ns+1)*(nr+1)).reshape(nr+1,ns+1);a0=ids[:-1,:-1].ravel();b0=ids[:-1,1:].ravel();c0=ids[1:,:-1].ravel();d0=ids[1:,1:].ravel()
    faces=np.concatenate([np.stack([a0,c0,b0],1),np.stack([b0,c0,d0],1)]).astype('int32');vv=verts.reshape(-1,3);uv=uv.reshape(-1,2)
    bot,top=len(vv),len(vv)+1;vv=np.vstack([vv,[[0,0,0],[0,2.85,0]]]).astype('float32');uv=np.vstack([uv,[[.5,1],[.5,0]]]).astype('float32')
    faces=np.vstack([faces,np.stack([np.full(ns,bot),ids[0,:-1],ids[0,1:]],1),np.stack([np.full(ns,top),ids[-1,1:],ids[-1,:-1]],1)]).astype('int32')
    return vv,faces,uv

def bake(kind,level,source,out,finish='natural',size=None):
    """Strip-wise bake; six maps plus emission, 16-bit height. Memory bounded by row strip + output channel arrays."""
    size=size or profile(level)['resolution'];out=Path(out);out.mkdir(parents=True,exist_ok=True)
    if size not in (128,256,512,1024,2048,4096,8192):raise ValueError('Invalid resolution')
    # Separate output maps on disk via memmap, avoiding multi-gigabyte RAM at 8K.
    paths={};maps={}
    for k,ch,dtype in [('albedo',3,'uint8'),('height',1,'uint16'),('roughness',1,'uint8'),('metallic',1,'uint8'),('ao',1,'uint8'),('emission',3,'uint8'),('normal',3,'uint8')]:
        paths[k]=out/(k+'.raw');maps[k]=np.memmap(paths[k],mode='w+',dtype=dtype,shape=(size,size,3) if ch==3 else (size,size))
    for y in range(0,size,64):
        end=min(y+64,size);v,u=np.meshgrid((np.arange(y,end,dtype=np.float32)+.5)/size,(np.arange(size,dtype=np.float32)+.5)/size,indexing='ij');c,h,r,m,e=material(kind,u,v,level,source,finish)
        for k,a in [('albedo',c),('height',h),('roughness',r),('metallic',m),('emission',e)]:maps[k][y:end]=np.clip(a,0,1)*(65535 if k=='height' else 255)+.5
        maps['ao'][y:end]=255
    for y in range(0,size,64):
        end=min(y+64,size);q=maps['height'][np.arange(y-1,end+1)%size].astype('float32')/65535;dx=(np.roll(q[1:-1],-1,1)-np.roll(q[1:-1],1,1))*size*.012;dy=(q[2:]-q[:-2])*size*.012;n=np.stack([-dx,dy,np.ones_like(dx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);maps['normal'][y:end]=np.uint8((n*.5+.5)*255+.5)
    for k,a in maps.items():
        a.flush();Image.fromarray(a).save(out/(k+'.png'),compress_level=1)
    maps.clear();del a
    for path in paths.values():path.unlink()
    info=dict(kind=kind,level=level,resolution=size,finish=finish,source='reference-conditioned' if kind in ('wood','stone') else 'procedural hybrid' if kind=='fire' else 'procedural',detail='synthetic; not recovered from photograph',height_bits=16,maps={k:k+'.png' for k in paths});(out/'material.json').write_text(json.dumps(info,indent=2));return info

if __name__=='__main__':
    cv2.setNumThreads(1)
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('kind',choices=FAMILIES);ap.add_argument('source',type=Path);ap.add_argument('output',type=Path);ap.add_argument('--level',type=int,default=10);ap.add_argument('--finish',choices=['natural','dry','oiled'],default='natural');ap.add_argument('--size',type=int);a=ap.parse_args();src=np.array(Image.open(a.source).convert('RGB'),np.float32)/255;print(json.dumps(bake(a.kind,a.level,src,a.output,a.finish,a.size),indent=2))
