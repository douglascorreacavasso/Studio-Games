"""Extract reference-conditioned materials. PBR values are estimates, never scans."""
import numpy as np, cv2

def extract(rgb, size=512, rough=.8, metallic=0., relief=.12, repeat=True):
    a=np.asarray(rgb,np.float32)/255
    if a.ndim!=3 or a.shape[2]!=3 or min(a.shape[:2])<12 or size not in (128,256,512,1024):raise ValueError('Invalid patch')
    if not (0<=rough<=1 and 0<=metallic<=1 and 0<=relief<=.5):raise ValueError('Invalid material parameters')
    h,w=a.shape[:2]; lin=a**2.2; gray=lin@np.array([.2126,.7152,.0722],np.float32)
    log=np.log(np.maximum(gray,.006)); low=cv2.GaussianBlur(log,(0,0),max(2,min(h,w)/5)); mid=log-low
    # Mild de-lighting. Avoid replacing material color with a grayscale texture.
    color=np.clip(lin*np.exp(np.clip(.65*(np.median(low)-low),-.55,.55))[...,None],0,1)**(1/2.2)
    # Reflection is not measured relief. Suppress its influence for metal.
    fine=log-cv2.GaussianBlur(log,(0,0),1.0); signal=.65*mid+.35*fine
    norm=max(float(np.percentile(abs(signal),95)),.025)
    height=np.clip(.5+relief*(1-.70*metallic)*np.tanh(signal/norm),0,1)
    def resize(v):
        if repeat:
            v=np.concatenate([v,v[:,::-1]],1);v=np.concatenate([v,v[::-1]],0)
        q=cv2.resize(v,(size,size),interpolation=cv2.INTER_CUBIC)
        if repeat:
            q[-1]=q[0];q[:,-1]=q[:,0]
        return np.clip(q,0,1).astype(np.float32)
    col=resize(color);z=resize(height)
    if repeat:
        dx=(np.roll(z,-1,1)-np.roll(z,1,1))*size*.035;dy=(np.roll(z,-1,0)-np.roll(z,1,0))*size*.035
    else:dy,dx=np.gradient(z);dx*=size*.07;dy*=size*.07
    n=np.stack([-dx,dy,np.ones_like(z)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
    rr=np.clip(rough+.08*np.tanh((z-.5)*10),0,1);mm=np.full_like(z,metallic);ao=np.clip(.94-.5*np.maximum(cv2.GaussianBlur(z,(0,0),2)-z,0),0,1)
    return dict(albedo=col,normal=n*.5+.5,roughness=rr,metallic=mm,ao=ao,height=z)

def audit(maps,repeat=True):
    n=maps['normal']*2-1
    return {'finite':all(np.isfinite(v).all() for v in maps.values()),'normal_max_error':float(np.max(abs(np.linalg.norm(n,axis=-1)-1))), 'albedo_seam_mae':float(max(np.mean(abs(maps['albedo'][0]-maps['albedo'][-1])),np.mean(abs(maps['albedo'][:,0]-maps['albedo'][:,-1])))) if repeat else None}
