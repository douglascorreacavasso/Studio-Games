"""Three sequential passes for visible relief; never asserts unseen geometry."""
import cv2
import numpy as np

def light(z):
    dy,dx=np.gradient(z.astype(np.float32)); s=max(z.shape)
    nx,ny=-dx*s,dy*s
    return np.clip(.72+.28*np.maximum(0,(-.25*nx+.45*ny+.86)/np.sqrt(1+nx*nx+ny*ny)),.72,1)

def layers(rgb,obs,pattern,mode='object'):
    mask=obs['mask']; prior=obs['prior']; gray=obs['gray']; fine=pattern['fine']; middle=pattern['middle']
    target=rgb.astype(np.float32)/255
    z1=(.17*prior if mode!='plane' else np.zeros_like(prior))*mask
    c1=np.clip(target/np.maximum(light(z1)[...,None],.8),0,1)
    r1=c1*light(z1)[...,None]
    residual=(target-r1).mean(2)*mask
    z2=np.maximum(0,z1+.026*np.tanh(middle/max(pattern['middle_std']*2,.015))+.008*np.tanh(residual/.08))*mask
    c2=np.clip(c1+.7*(target-c1*light(z2)[...,None]),0,1)
    r2=c2*light(z2)[...,None]
    taper=np.minimum(cv2.distanceTransform(mask.astype(np.uint8),cv2.DIST_L2,5)/4,1) if mode!='plane' else np.ones_like(prior)
    z3=np.maximum(0,z2+.006*np.tanh(fine/max(pattern['fine_std']*2,.012))*taper)*mask
    z3=(.75*z3+.25*cv2.GaussianBlur(z3,(0,0),.65))*mask
    c3=np.clip(c2+.65*(target-r2)+.35*(target-c2*light(z3)[...,None]),0,1)
    return [z1.astype(np.float32),z2.astype(np.float32),z3.astype(np.float32)],[c1,c2,c3]

def mesh(z,mask,rgb):
    h,w=z.shape;y,x=np.indices((h,w));v=np.stack([(x-(w-1)/2)/max(h,w),((h-1)/2-y)/max(h,w),z],-1).reshape(-1,3)
    ids=np.arange(h*w).reshape(h,w);a=ids[:-1,:-1].ravel();b=ids[:-1,1:].ravel();c=ids[1:,:-1].ravel();d=ids[1:,1:].ravel()
    f=np.concatenate([np.stack([a,c,b],1),np.stack([b,c,d],1)]);f=f[mask.ravel()[f].all(1)]
    used=np.unique(f);lookup=np.full(h*w,-1);lookup[used]=np.arange(len(used))
    return v[used],lookup[f],rgb.reshape(-1,3)[used]
