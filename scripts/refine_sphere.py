"""Three bounded, same-view residual passes over V7. Hidden surfaces are not validated."""
import cv2
import numpy as np
from reference_surface import render,norm

def refine(rgb,m):
    size=rgb.shape[0]
    if rgb.shape!=(size,size,3):raise ValueError('Square sphere crop required')
    yy,xx=np.indices((size,size));mask=(xx-size/2+.5)**2+(yy-size/2+.5)**2<(size*.38)**2
    n=m['height'].shape[0];ax,ay=m['angular_span']
    u,v=np.meshgrid((np.arange(n)+.5)/n,(np.arange(n)+.5)/n)
    lon=(u-.25)*ax;lat=(.25-v)*ay
    px=(size-1)/2+size*.475*np.sin(lon)*np.cos(lat);py=(size-1)/2-size*.475*np.sin(lat)
    valid=(abs(lon)<.83)&(abs(lat)<.82)
    taper=np.clip((.83-abs(lon))/.12,0,1)*np.clip((.82-abs(lat))/.12,0,1)*valid
    def score(a):return float(np.abs(a.astype(float)-rgb.astype(float))[mask].mean())
    previous,z=render(m,size=size);images=[previous];errors=[score(previous)]
    for k in range(1,4):
        res=(rgb.astype(np.float32)-previous.astype(np.float32))/255
        delta=cv2.remap(res,px.astype(np.float32),py.astype(np.float32),cv2.INTER_LINEAR)
        delta=cv2.GaussianBlur(delta,(0,0),[2.5,1.1,.45][k-1])
        candidate={**m,'albedo':np.clip(m['albedo']+delta*taper[...,None]*[.65,.55,.35][k-1],0,1).astype(np.float32)}
        if k==2:
            g=delta.mean(2);g-=cv2.GaussianBlur(g,(0,0),4)
            height=np.clip(m['height']+g*taper*.08,0,1)
            dy,dx=np.gradient(height)
            candidate.update(height=height,normal=norm(np.stack([-dx*n*.045,dy*n*.045,np.ones_like(dx)],-1)))
        a,z=render(candidate,size=size)
        if score(a)<=errors[-1]:m=candidate;previous=a
        errors.append(score(previous));images.append(previous)
    return m,images,errors
