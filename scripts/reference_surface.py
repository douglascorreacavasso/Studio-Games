"""Reference-conditioned material synthesis and radial displacement preview.
Visible samples are reused; unobserved geometry and PBR properties are estimates."""
import cv2
import numpy as np

LIGHT=np.array([-.12,.72,.68]); LIGHT/=np.linalg.norm(LIGHT)
def norm(x):return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-8)
def synthesize(obs,pattern,material,size=1024):
    if size not in (256,512,1024,2048):raise ValueError('Unsupported map size')
    patch=obs['patch'].astype(np.float32)/255
    n=len(patch);lon,lat=np.meshgrid(np.linspace(-.88,.88,n),np.linspace(.86,-.86,n))
    normals=np.stack([np.sin(lon)*np.cos(lat),np.sin(lat),np.cos(lon)*np.cos(lat)],-1)
    lighting=.26+.74*np.maximum(0,normals@LIGHT)
    base=np.clip(patch/lighting[...,None],0,1)
    gray=cv2.cvtColor(base.astype(np.float32),cv2.COLOR_RGB2GRAY)
    residual=gray-cv2.GaussianBlur(gray,(0,0),8)
    scale=max(float(np.percentile(abs(residual),95)),.025)
    # Relief hypothesis, never infer measured height from a single lit image.
    relief=np.clip(.5+.32*residual/scale,0,1)
    relief=cv2.GaussianBlur(relief,(0,0),.65)
    # Repeat an integer number of detected periods, otherwise mirror the observed patch.
    def extent(axis):
        q=pattern[axis]; p=q['period_px']
        return int(p*max(1, int((n-12)/p))) if p and q['confidence']>.25 else n
    w,h=extent('horizontal'),extent('vertical'); x=(n-w)//2;y=(n-h)//2
    def tile(a):
        a=a[y:y+h,x:x+w];a=np.concatenate([a,a[:,::-1]],axis=1);a=np.concatenate([a,a[::-1]],axis=0)
        return cv2.resize(a,(size,size),interpolation=cv2.INTER_LINEAR)
    color=tile(base);height=tile(relief).astype(np.float32)
    dy,dx=np.gradient(height);normal=norm(np.stack([-dx*size*.045,dy*size*.045,np.ones_like(dx)],-1))
    roughness=np.full_like(height,{'metal':.33,'tile':.42,'wood':.78,'fabric':.94}.get(material,.86))
    metallic=np.full_like(height,.9 if material=='metal' else 0)
    ao=np.clip(.83+.17*height,0,1)
    return dict(albedo=color,height=height,normal=normal,roughness=roughness,metallic=metallic,ao=ao,material=material,angular_span=[2*1.76*w/(n-1),2*1.72*h/(n-1)],source='reference_conditioned_estimate')

def render(m,size=240,rotation=0.,displacement=None):
    if displacement is None:displacement={'wood':.006,'brick':.012,'concrete':.003,'metal':.005,'fabric':.003,'stone':.016,'soil':.008,'tile':.004}[m['material']]
    if not 0<=displacement<=.1:raise ValueError('Displacement out of range')
    yy,xx=np.indices((size,size),dtype=np.float32);x=(xx+.5-size/2)/(size*.475);y=-(yy+.5-size/2)/(size*.475)
    r2=x*x+y*y; s=m['height'].shape[0]; ax,ay=m['angular_span']
    def coords(z):
        rr=np.sqrt(np.maximum(x*x+y*y+z*z,1e-8));lon=np.arctan2(x,z)+rotation;lat=np.arcsin(np.clip(y/rr,-1,1));return ((lon/ax+.25)*s-.5).astype(np.float32),((.25-lat/ay)*s-.5).astype(np.float32)
    def sample(a,z):
        u,v=coords(z);return cv2.remap(a,u,v,cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
    # Ray crossing of radial height field, not simply a normal map.
    outer=np.sqrt(np.maximum((1+displacement)**2-r2,0));inner=np.sqrt(np.maximum((1-displacement)**2-r2,0));z=outer.copy();hit=np.zeros(x.shape,bool)
    previous=outer.copy()
    for t in np.linspace(0,1,25):
        cur=outer*(1-t)+inner*t; rad=1+displacement*(sample(m['height'],cur)*2-1)
        inside=(r2+cur*cur<=rad*rad)&(r2<=(1+displacement)**2)
        first=inside&~hit;z[first]=(cur[first]+previous[first])*.5;hit|=inside;previous=cur
    # Exact sphere when displacement disabled; support independent angular render.
    if displacement==0:hit=r2<=1;z=np.sqrt(np.maximum(1-r2,0))
    N=norm(np.stack([x,y,z],-1));T=norm(np.stack([z,np.zeros_like(z),-x],-1));B=norm(np.cross(N,T))
    nn=sample(m['normal'],z);strength={'wood':.10,'brick':.14,'concrete':.06,'metal':.09,'fabric':.11,'stone':.15,'soil':.11,'tile':.05}[m['material']];n=norm(N*nn[...,2:3]+strength*T*nn[...,0:1]+strength*B*nn[...,1:2]);diff=np.maximum(0,n@LIGHT)
    color=sample(m['albedo'],z);rough=sample(m['roughness'],z);metal=sample(m['metallic'],z);ao=sample(m['ao'],z)
    H=norm(LIGHT+np.array([0,0,1]));spec=np.maximum(0,n@H)**(12+70*(1-rough))
    lit=color*(.26+.74*diff)[...,None]*(.93+.07*ao[...,None])+spec[...,None]*(.025+.16*metal[...,None])
    bg=np.array([15,22,25])/255;out=np.where(hit[...,None],np.clip(lit,0,1),bg)
    return np.uint8(out*255+.5),np.where(hit,z,np.nan)
