"""Height-field lighting with masked sampling and a separate receiver plane."""
import cv2
import numpy as np
from shaded_surface import normals


def light(z, mask, direction, softness=.07, receiver=None):
    z=np.asarray(z,np.float32); m=np.asarray(mask,bool); L=np.asarray(direction,float)
    if z.ndim!=2 or m.shape!=z.shape or not m.any() or not np.isfinite(z[m]).all() or L.shape!=(3,) or not np.isfinite(L).all() or L[2]<=0 or not 0<=softness<=.2: raise ValueError('Invalid lighting input')
    if receiver is not None and (not np.isfinite(receiver) or receiver>float(z[m].min())): raise ValueError('Receiver must be behind surface')
    h,w=z.shape; s=max(h,w); yy,xx=np.indices(z.shape,dtype=np.float32)
    data=np.where(m,z,0).astype(np.float32); coverage=m.astype(np.float32)
    base=np.where(m,z,0 if receiver is None else receiver); target=m if receiver is None else np.ones_like(m)
    N=normals(data,m); total=np.zeros_like(z); direct=np.zeros_like(z)
    L=L/np.linalg.norm(L); axis=np.cross(L,[0,1,0]); axis/=np.linalg.norm(axis); second=np.cross(L,axis)
    rays=[L] if softness==0 else [L,L+softness*axis,L-softness*axis,L+softness*second,L-softness*second]
    def sample(dx,dy):
        px=xx+np.float32(dx); py=yy+np.float32(dy)
        weight=cv2.remap(coverage,px,py,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=0)
        value=cv2.remap(data,px,py,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=0)
        return np.divide(value,np.maximum(weight,1e-6)),weight>=.5
    for ray in rays:
        ray=ray/np.linalg.norm(ray); xy=float(np.hypot(*ray[:2])); occ=np.zeros_like(z)
        if ray[2]<=0: raise ValueError('Area light crosses horizon')
        if xy>1e-7:
            reach=min(np.hypot(h,w),(float(z[m].max())-float(base[target].min()))*s*xy/ray[2]+2)
            for t in range(1,int(np.ceil(reach))+1):
                other,valid=sample(t*ray[0]/xy,-t*ray[1]/xy)
                gap=other-base-t/s*ray[2]/xy
                occ=np.maximum(occ,np.where(valid,np.clip((gap-.001)*s/.8,0,1),0))
        total+=occ; direct+=np.maximum(0,N@ray)*(1-occ)
    # Local horizon proxy, sampled at normalized world radii, ignoring missing data.
    ao=np.zeros_like(z)
    for a in np.arange(8)*np.pi/4:
        horizon=np.zeros_like(z)
        for r in (.012,.025,.05):
            other,valid=sample(r*s*np.cos(a),r*s*np.sin(a))
            horizon=np.maximum(horizon,np.where(valid,np.clip((other-z)/r,0,2),0))
        ao+=horizon/(1+horizon)
    ao=np.clip(1-.55*ao/8,0,1)
    return dict(shade=(.38*ao+.62*direct/len(rays))*m,shadow=total/len(rays)*m,ao=np.where(m,ao,1),receiver_shadow=total/len(rays)*(target&~m))
