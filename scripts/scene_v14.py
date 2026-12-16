"""Studio Games: independent background receiver and finite-area shadow projection."""
import cv2
import numpy as np

def project(z,solid,direction,plane=0.,softness=.06):
    z=np.asarray(z,np.float32);m=np.asarray(solid,bool);L=np.asarray(direction,float)
    if z.shape!=m.shape or not m.any() or not np.isfinite(z[m]).all() or L.shape!=(3,) or not np.isfinite(L).all() or L[2]<=0 or plane>z[m].min() or not 0<=softness<=.2:raise ValueError('Invalid receiver')
    h,w=z.shape;s=max(h,w);y,x=np.indices(m.shape,dtype=np.float32);d=(z-plane)*s
    # Five samples of a finite source; projected opaque heightfield only.
    offsets=[(0,0)] if softness==0 else [(0,0),(softness,0),(-softness,0),(0,softness),(0,-softness)]
    out=np.zeros(m.shape,np.float32)
    # Rasterize projected surface cells, preserving gaps in opaque mask.
    cells=np.argwhere(m[:-1,:-1]&m[1:,:-1]&m[:-1,1:]&m[1:,1:])
    for dx,dy in offsets:
        px=x-d*(L[0]/L[2]+dx);py=y+d*(L[1]/L[2]+dy);pts=np.rint(np.stack([px,py],-1)*2).astype(np.int32)
        a=np.zeros((h*2,w*2),np.uint8)
        for j,i in cells:cv2.fillConvexPoly(a,np.array([pts[j,i],pts[j,i+1],pts[j+1,i+1],pts[j+1,i]]),255)
        # retain sub-cell components without bridging gaps
        q=pts[m];q=q[(q[:,0]>=0)&(q[:,0]<w*2)&(q[:,1]>=0)&(q[:,1]<h*2)];a[q[:,1],q[:,0]]=255
        out+=cv2.resize(a.astype(np.float32)/255,(w,h),interpolation=cv2.INTER_AREA)
    return cv2.GaussianBlur(out/len(offsets),(0,0),.7)

def composite(background,foreground,alpha,shadow,radiance=None,strength=.55):
    """Linear-light composition. Emission never contributes to opaque shadow."""
    a=np.asarray(alpha,np.float32)[...,None];b=np.asarray(background,np.float32);f=np.asarray(foreground,np.float32)
    out=b*(1-strength*np.clip(shadow,0,1)[...,None])*(1-a)+f*a
    if radiance is not None:out+=np.asarray(radiance,np.float32)*(1-a)
    return np.clip(out,0,1)
