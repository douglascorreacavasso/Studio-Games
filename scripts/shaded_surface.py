"""Studio Games V9: curve-aware front relief and independent lighting layers."""
import cv2
import numpy as np

def normalize(a):return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-8)
def normals(z, mask):
    # One-sided differences along boundaries, no artificial cliff to zero outside.
    z=np.asarray(z,np.float32); m=np.asarray(mask,bool); s=max(z.shape)
    zz=np.pad(z,1,mode='edge'); mm=np.pad(m,1,mode='edge'); c=zz[1:-1,1:-1]
    l=np.where(mm[1:-1,:-2],zz[1:-1,:-2],c); r=np.where(mm[1:-1,2:],zz[1:-1,2:],c)
    u=np.where(mm[:-2,1:-1],zz[:-2,1:-1],c); d=np.where(mm[2:,1:-1],zz[2:,1:-1],c)
    dx=(r-l)*s/np.maximum(mm[1:-1,:-2].astype(float)+mm[1:-1,2:],1); dy=(d-u)*s/np.maximum(mm[:-2,1:-1].astype(float)+mm[2:,1:-1],1)
    return normalize(np.stack([-dx,dy,np.ones_like(dx)],-1)).astype(np.float32)

def shade(z,mask,direction,ambient=.38,shadows=True):
    L=normalize(np.asarray(direction,np.float32)); N=normals(z,mask); h,w=z.shape; s=max(h,w)
    if L[2]<=0 or not 0<ambient<1:raise ValueError('Light must face surface')
    diff=np.maximum(0,N@L); yy,xx=np.indices(z.shape,dtype=np.float32); occ=np.zeros_like(z,np.float32)
    if shadows:
        # Height-field ray tests: cast/self shadows for observed front relief only.
        xy=max(float(np.hypot(L[0],L[1])),1e-6)
        if xy>1e-4:
            for t in (1,2,3,5,8,12,18,26,38):
                px=xx+t*L[0]/xy;py=yy-t*L[1]/xy
                other=cv2.remap(z.astype(np.float32),px,py,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=-1)
                valid=cv2.remap(mask.astype(np.uint8),px,py,cv2.INTER_NEAREST,borderMode=cv2.BORDER_CONSTANT,borderValue=0)>0
                ray=z+t/s*L[2]/xy
                occ=np.maximum(occ,np.where(valid,np.clip((other-ray-.001)*s/.8,0,1),0))
    occ=cv2.GaussianBlur(occ,(0,0),.7)*mask
    # Approximate local ambient occlusion from surrounding relief.
    local=cv2.GaussianBlur(z,(0,0),2); ao=np.clip(1-3*np.maximum(local-z,0),.78,1)
    return np.clip(ambient*ao+(1-ambient)*diff*(1-.8*occ),.05,1).astype(np.float32),occ,ao,N

def reconstruct(rgb,mask,old_z,curve,pat):
    h,w=mask.shape; shape=(w,h); alpha=curve['alpha']; field=cv2.resize(curve['field'],shape,interpolation=cv2.INTER_LINEAR)
    # First pass: preserve old macro volume, remove grid stair steps only across non-edge regions.
    taper=np.clip(field/3,0,1)*mask
    ridge=pat['curve_weight']; smooth=cv2.bilateralFilter(old_z.astype(np.float32),5,.015,2)
    z1=(ridge*old_z+(1-ridge)*smooth)*mask
    # Second pass: coherent curvilinear relief, weighted down where likely luminance-only shadow.
    mid=pat['middle']; fine=pat['fine']; avoid=1-.8*np.clip(pat['shadow_cue']/.35,0,1)
    correction=(.006*np.tanh(mid/.12)+.0015*np.tanh(fine/.1))*ridge*avoid*taper
    z2=np.maximum(0,z1+correction)*mask
    # Third pass: independent light fit, retain uncertainty of inverse lighting.
    target=(rgb.astype(np.float32)/255)**2.2; g=target@np.array([.2126,.7152,.0722],np.float32)
    # Robust choice over candidate light directions; compare blurred local luminance, not raw RGB.
    valid=mask&(field>2); valid=valid if valid.sum()>24 else mask
    def corr(a,b):
        a=a[valid];b=b[valid];return float(np.corrcoef(a,b)[0,1]) if min(a.std(),b.std())>1e-6 else 0.
    best=(-np.inf,None,None)
    for x,y in [(-.75,.5),(-.35,.7),(0,.8),(.35,.7),(.75,.5),(-.7,-.35),(.7,-.35),(0,0)]:
        L=[x,y,.65]; sh,*_=shade(z2,mask,L,shadows=False); score=corr(cv2.GaussianBlur(sh,(0,0),2),cv2.GaussianBlur(g,(0,0),2))
        if score>best[0]:best=(score,L,sh)
    L=best[1]; sh,occ,ao,N=shade(z2,mask,L)
    # Bounded inverse lighting: retain some reference illumination when unidentifiable.
    # Not a measured intrinsic albedo; use separate dynamic shading for new renders.
    albedo=np.clip(target/np.maximum(sh[...,None],.16),0,1)
    return dict(z=z2,z1=z1,albedo=albedo,shade=sh,shadow=occ,ao=ao,normal=N,light=L,fit=best[0],alpha=alpha)

def image(albedo,shade):return np.uint8(np.clip(albedo*shade[...,None],0,1)**(1/2.2)*255+.5)

def clipped_mesh(z,field,albedo):
    """Clip grid triangles to signed-distance zero, sharing edge intersections."""
    h,w=z.shape;s=max(h,w); yy,xx=np.indices((h,w));v=np.stack([(xx-(w-1)/2)/s,((h-1)/2-yy)/s,z],-1).reshape(-1,3)
    c=albedo.reshape(-1,3);dist=field.ravel();ids=np.arange(h*w).reshape(h,w)
    a,b,d,e=ids[:-1,:-1].ravel(),ids[:-1,1:].ravel(),ids[1:,:-1].ravel(),ids[1:,1:].ravel()
    faces=np.concatenate([np.stack([a,d,b],1),np.stack([b,d,e],1)]);inside=dist[faces]>=0;keep=inside.all(1); mixed=faces[inside.any(1)&~keep];out=faces[keep].tolist();extra=[];colors=[];cache={}
    def cross(i,j):
        key=tuple(sorted((int(i),int(j))))
        if key not in cache:
            t=dist[i]/(dist[i]-dist[j]);cache[key]=len(v)+len(extra);extra.append(v[i]*(1-t)+v[j]*t);colors.append(c[i]*(1-t)+c[j]*t)
        return cache[key]
    for face in mixed:
        poly=[]
        for i,j in zip(face,np.roll(face,-1)):
            if dist[i]>=0:poly.append(int(i))
            if (dist[i]>=0)!=(dist[j]>=0):poly.append(cross(i,j))
        for k in range(1,len(poly)-1):out.append([poly[0],poly[k],poly[k+1]])
    if extra:v=np.vstack([v,extra]);c=np.vstack([c,colors])
    f=np.asarray(out,dtype=np.int64);used=np.unique(f);lookup=np.full(len(v),-1);lookup[used]=np.arange(len(used))
    return v[used],lookup[f],c[used]
