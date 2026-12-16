"""Reusable UV materials from reviewed surface samples. Maps are estimated, not measured PBR."""
import cv2
import numpy as np


def rectify(rgb, quad, size):
    q=np.asarray(quad,np.float32);w,h=map(int,size)
    if rgb.dtype!=np.uint8 or rgb.ndim!=3 or rgb.shape[2]!=3 or q.shape!=(4,2) or not np.isfinite(q).all() or min(w,h)<8 or max(w,h)>1024 or np.any(q<0) or np.any(q[:,0]>=rgb.shape[1]) or np.any(q[:,1]>=rgb.shape[0]) or not cv2.isContourConvex(q):raise ValueError('reviewed convex quad required')
    H=cv2.getPerspectiveTransform(q,np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]]))
    return cv2.warpPerspective(rgb,H,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)


def cylinder_patch(rgb, center, radius, y0, y1, size=(96,192)):
    w,h=size
    if radius<=0 or not 0<=y0<y1<rgb.shape[0] or center-radius<0 or center+radius>=rgb.shape[1]:raise ValueError('invalid cylinder prior')
    a,y=np.meshgrid(np.linspace(-1.12,1.12,w),np.linspace(y0,y1,h))
    return cv2.remap(rgb,(center+radius*np.sin(a)).astype(np.float32),y.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)


def material(patch, roughness=.75, metallic=0., relief=.012, seed=42, variation=0.):
    if patch.dtype!=np.uint8 or patch.ndim!=3 or patch.shape[2]!=3 or min(patch.shape[:2])<8 or not 0<=variation<=1 or not 0<=roughness<=1 or not 0<=metallic<=1 or relief<0:raise ValueError('invalid material')
    a=patch.astype(np.float32)/255;g=a@np.array([.2126,.7152,.0722],np.float32)
    # Attenuate broad illumination only; source pigment and relief are not uniquely identifiable.
    blur=cv2.GaussianBlur(g,(0,0),max(2,min(g.shape)*.17));gain=np.clip((np.median(blur)+.04)/(blur+.04),.60,1.65)**.7
    a=np.clip(a*gain[...,None],0,1)
    if variation:
        rng=np.random.default_rng(seed);base=cv2.GaussianBlur(a,(0,0),1.5);res=a-base;phase=np.angle(np.fft.fft2(rng.normal(size=g.shape)))[:,:,None];new=np.fft.ifft2(abs(np.fft.fft2(res,axes=(0,1)))*np.exp(1j*phase),axes=(0,1)).real
        a=np.clip(base+(1-variation)*res+variation*new,0,1).astype(np.float32)
    # Mirror periodization avoids a hard UV seam, but introduces artificial symmetry.
    a=np.concatenate([a,a[:,::-1]],axis=1);a=np.concatenate([a,a[::-1]],axis=0)
    a=cv2.resize(a,(512,512),interpolation=cv2.INTER_CUBIC).clip(0,1).astype(np.float32)
    g=a@np.array([.2126,.7152,.0722],np.float32);res=g-cv2.GaussianBlur(g,(0,0),6);height=np.clip(.5+res/max(float(np.percentile(abs(res),95)),.03)*.30,0,1).astype(np.float32)
    dy,dx=np.gradient(height);normal=np.stack([-dx*3,-dy*3,np.ones_like(dx)],-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
    rough=np.clip(roughness+.12*(.5-height),.03,1).astype(np.float32)
    return dict(color=a,height=height,normal=normal,roughness=rough,metallic=np.full_like(height,metallic),relief=float(relief))


def sample(m,u,v,repeat=(1,1),angle=0,tint=(1,1,1)):
    u,v=np.broadcast_arrays(np.asarray(u,float),np.asarray(v,float));t=np.deg2rad(angle);x=(u*np.cos(t)-v*np.sin(t))*repeat[0];y=(u*np.sin(t)+v*np.cos(t))*repeat[1]
    shape=x.shape;px=((x%1)*512-.5).astype(np.float32).reshape(-1,1);py=((y%1)*512-.5).astype(np.float32).reshape(-1,1)
    # Chunk to avoid OpenCV's signed-short dimension limit.
    def read(a):
        result=[cv2.remap(a,px[i:i+16000],py[i:i+16000],cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP) for i in range(0,len(px),16000)]
        return np.concatenate(result).reshape(shape+a.shape[2:])
    return np.clip(read(m['color'])*tint,0,1).astype(np.float32),(read(m['height'])-.5)*m['relief']
