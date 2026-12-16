"""Intrinsic color estimates, with explicit illumination evidence and uncertainty."""
import cv2
import numpy as np

def linear(a):
    a=np.asarray(a,dtype=np.float32)/255
    return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)

def srgb(a):
    a=np.clip(a,0,1)
    return np.where(a<=.0031308,12.92*a,1.055*a**(1/2.4)-.055)

def sphere_normals(shape):
    h,w=shape
    lon,lat=np.meshgrid(np.linspace(-.88,.88,w),np.linspace(.86,-.86,h))
    return np.stack([np.sin(lon)*np.cos(lat),np.sin(lat),np.cos(lon)*np.cos(lat)],-1).astype(np.float32)

def illumination(normals,direction,ambient):
    L=np.asarray(direction,np.float32);length=np.linalg.norm(L)
    if L.shape!=(3,) or not np.isfinite(L).all() or length<1e-8 or not .05<=ambient<=1:raise ValueError('Invalid lighting')
    return ambient+(1-ambient)*np.maximum(0,normals@(L/length))

def fit_shared_spheres(samples):
    """Fit common low-frequency shading across >=3 deprojected diffuse samples.
    Absolute intensity, material reflectance and unseen surfaces remain ambiguous.
    """
    if len(samples)<3:raise ValueError('At least three diffuse samples required')
    n=sphere_normals((64,64)); fields=[]
    for a in samples:
        a=cv2.resize(linear(a),(64,64),interpolation=cv2.INTER_AREA)
        g=np.log(np.maximum(a@np.array([.2126,.7152,.0722],np.float32),.004))
        g=cv2.GaussianBlur(g,(0,0),4);fields.append(g-np.median(g))
    target=np.median(fields,axis=0); base=float(np.median(abs(target-np.median(target))))
    scores=[]
    for az in range(0,360,15):
        for elev in (20,35,50,65,80,90):
            t,e=np.deg2rad([az,elev]);L=[np.cos(t)*np.cos(e),np.sin(t)*np.cos(e),np.sin(e)]
            for amb in (.18,.30,.45,.60,.75,.90):
                s=np.log(illumination(n,L,amb));s=cv2.GaussianBlur(s,(0,0),4);s-=np.median(s)
                loss=float(np.mean(np.minimum(abs(target-s),.6)))
                scores.append((loss,L,amb))
    loss,L,amb=min(scores,key=lambda x:x[0]);null=float(np.mean(np.minimum(abs(target),.6)))
    gain=1-loss/max(null,1e-8)
    return dict(direction=L,ambient=amb,loss=loss,baseline_loss=null,gain=gain,status='candidate' if gain>.12 and base>.012 else 'ambiguous',samples=len(samples))

def shared_shading(samples,fit,shape):
    """Blend geometry prior with common observed broad luminance field.
    The common field is empirical and relative, never a calibrated light probe.
    """
    fields=[]
    for rgb in samples:
        a=cv2.resize(linear(rgb),(64,64),interpolation=cv2.INTER_AREA)
        g=np.log(np.maximum(a@np.array([.2126,.7152,.0722],np.float32),.002))
        g=cv2.GaussianBlur(g,(0,0),5);fields.append(g-np.percentile(g,95))
    common=np.median(fields,axis=0)
    geo=np.log(illumination(sphere_normals((64,64)),fit['direction'],fit['ambient']));geo-=np.percentile(geo,95)
    field=np.exp(.85*common+.15*geo);field/=max(float(np.percentile(field,95)),1e-6)
    return np.clip(cv2.resize(field,(shape[1],shape[0]),interpolation=cv2.INTER_CUBIC),.045,1.2).astype(np.float32)

def remove(rgb,shade=None):
    """Known/estimated shading is separate; unknown illumination does not certify albedo."""
    a=linear(rgb)
    if a.ndim!=3 or a.shape[2]!=3 or min(a.shape[:2])<12:raise ValueError('Invalid RGB sample')
    if shade is None:
        # Only broad luminance correction; possible pigment gradient is preserved in part.
        g=np.log(np.maximum(a@np.array([.2126,.7152,.0722],np.float32),.004))
        low=cv2.GaussianBlur(g,(0,0),max(2,min(g.shape)/5));s=np.exp(np.clip(.80*(low-np.median(low)),-.8,.8));status='ambiguous_local_estimate'
    else:
        s=np.asarray(shade,np.float32)
        if s.shape!=a.shape[:2] or not np.isfinite(s).all() or np.any(s<=0):raise ValueError('Invalid shading field')
        status='geometry_conditioned_estimate'
    raw=a/np.maximum(s[...,None],.045);clipped=float(np.mean(raw>1));out=np.clip(raw,0,1)
    return out,s,dict(status=status,clipped_fraction=clipped,absolute_reflectance_known=False)

def maps_from_albedo(albedo,size=512,rough=.8,metal=.0,relief=.12,repeat=True):
    if size not in (128,256,512,1024) or not(0<=rough<=1 and 0<=metal<=1 and 0<=relief<=.5):raise ValueError('Invalid map settings')
    a=np.asarray(albedo,np.float32);g=np.log(np.maximum(a@np.array([.2126,.7152,.0722],np.float32),.004))
    # Only local material detail hypothesis; no macro illumination term enters height.
    d=g-cv2.GaussianBlur(g,(0,0),max(1,min(g.shape)/24));z=.5+relief*(1-.8*metal)*np.tanh(d/max(float(np.percentile(abs(d),95)),.025))
    def tile(v):
        q=np.clip(cv2.resize(v,(size,size),interpolation=cv2.INTER_CUBIC),0,1).astype(np.float32)
        if repeat:
            # Blend a narrow boundary band, not mirrored copies of the entire sample.
            band=max(2,size//16)
            for axis in (0,1):
                b=np.swapaxes(q,0,axis);target=(b[0]+b[-1])*.5
                for i in range(band):
                    t=(1-i/(band-1))**2;b[i]+=t*(target-b[i]);b[-1-i]+=t*(target-b[-1-i])
        return q
    color=srgb(tile(a));z=tile(z)
    if repeat:dx=(np.roll(z,-1,1)-np.roll(z,1,1))*size*.035;dy=(np.roll(z,-1,0)-np.roll(z,1,0))*size*.035
    else:dy,dx=np.gradient(z);dx*=size*.07;dy*=size*.07
    n=np.stack([-dx,dy,np.ones_like(z)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
    # No observed cast shadow baked into AO; unknown AO is neutral.
    return dict(albedo=color,normal=n*.5+.5,roughness=np.full_like(z,rough),metallic=np.full_like(z,metal),ao=np.ones_like(z),height=z)

def render_preview(maps,direction=None,size=192,shape='sphere'):
    """Independent local demonstration; not the Studio WebGL viewport."""
    y,x=np.indices((size,size),dtype=np.float32);X=(x+.5-size/2)/(size*.45);Y=-(y+.5-size/2)/(size*.45)
    if shape=='sphere':
        mask=X*X+Y*Y<=1;Z=np.sqrt(np.maximum(0,1-X*X-Y*Y));N=np.stack([X,Y,Z],-1);u=np.arctan2(X,Z)/(2*np.pi)+.5;v=.5-np.arcsin(np.clip(Y,-1,1))/np.pi
    elif shape=='plane':
        mask=(abs(X)<=1)&(abs(Y)<=1);N=np.zeros((size,size,3),np.float32);N[...,2]=1;u=(X+1)/2;v=(1-Y)/2
    else:raise ValueError('Unknown shape')
    s=maps['albedo'].shape[0]
    def sample(a):return cv2.remap(a,np.float32(u*(s-1)),np.float32(v*(s-1)),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
    a=linear(np.uint8(sample(maps['albedo'])*255+.5));bg=np.array([.045,.065,.085],np.float32)
    if direction is None:out=a
    else:
        nm=sample(maps['normal'])*2-1;T=np.stack([N[...,2],np.zeros_like(X),-N[...,0]],-1);T/=np.maximum(np.linalg.norm(T,axis=-1,keepdims=True),1e-6);B=np.cross(N,T);normal=N*nm[...,2:3]+T*nm[...,0:1]+B*nm[...,1:2];normal/=np.maximum(np.linalg.norm(normal,axis=-1,keepdims=True),1e-6)
        L=np.asarray(direction,np.float32);L/=np.linalg.norm(L);nl=np.maximum(0,normal@L);H=L+np.array([0,0,1]);H/=np.linalg.norm(H);rough=sample(maps['roughness']);metal=sample(maps['metallic']);spec=np.maximum(0,normal@H)**(6+80*(1-rough));out=a*(.22+.78*nl[...,None])+spec[...,None]*(.03+.22*metal[...,None])
    return np.uint8(srgb(np.where(mask[...,None],out,bg))*255+.5)
