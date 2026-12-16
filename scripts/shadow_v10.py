"""Resolution-aware height-field shadow sampling. Geometry is not changed."""
import cv2
import numpy as np

def shadow(z,mask,direction,softness=0.06):
    z=np.asarray(z,np.float32); mask=np.asarray(mask,bool)
    L=np.asarray(direction,float)
    if z.ndim!=2 or mask.shape!=z.shape or not mask.any() or not np.isfinite(z[mask]).all() or L.shape!=(3,) or not np.isfinite(L).all() or L[2]<=0 or not 0<=softness<=.2: raise ValueError('Invalid shadow input')
    h,w=z.shape;s=max(h,w); yy,xx=np.indices(z.shape,dtype=np.float32)
    depth=float(np.ptp(z[mask])); total=np.zeros_like(z)
    # Angular samples approximate finite light extent; hard shadows use one ray.
    offsets=[0.] if softness==0 else [-softness,0.,softness]
    for a in offsets:
        lx=L[0]*np.cos(a)-L[1]*np.sin(a);ly=L[0]*np.sin(a)+L[1]*np.cos(a)
        xy=float(np.hypot(lx,ly)); occ=np.zeros_like(z)
        if xy>1e-8:
            # World-space distance bound from maximum possible occluder height.
            reach=min(np.hypot(h,w),depth*s*xy/L[2]+2)
            for t in np.arange(1.,reach+1.,1.):
                px=xx+np.float32(t*lx/xy);py=yy-np.float32(t*ly/xy)
                other=cv2.remap(z,px,py,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=-1)
                valid=cv2.remap(mask.astype(np.uint8),px,py,cv2.INTER_NEAREST,borderMode=cv2.BORDER_CONSTANT,borderValue=0)>0
                ray=z+np.float32(t/s*L[2]/xy)
                occ=np.maximum(occ,np.where(valid,np.clip((other-ray-.001)*s/.8,0,1),0))
        total+=occ
    return total/len(offsets)*mask

def checkpoint(before,after,required,tolerance=0.):
    """All supplied metrics are loss (lower is better). Unknown blocks promotion."""
    if not required or not np.isfinite(tolerance) or tolerance<0:raise ValueError('Invalid gate')
    missing=[k for k in required if k not in before or k not in after or before[k] is None or after[k] is None or not np.isfinite([before[k],after[k]]).all()]
    regressions=[k for k in required if k not in missing and after[k]>before[k]+tolerance]
    return {'accepted':not missing and not regressions,'missing':missing,'regressions':regressions}
