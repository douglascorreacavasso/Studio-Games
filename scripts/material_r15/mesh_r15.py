"""Material-space mesh builders. Geometry never uses screen-space silhouettes."""
import numpy as np
from material_r15 import sample


def patch(p,normal,u,v,mat,repeat=(1,1),angle=0,tint=(1,1,1)):
    c,h=sample(mat,u,v,repeat,angle,tint);p=(p+normal*h[...,None]).astype(np.float32);rows,cols=p.shape[:2];i=np.arange(rows*cols).reshape(rows,cols);a=i[:-1,:-1].ravel();b=i[1:,:-1].ravel();c0=i[:-1,1:].ravel();d=i[1:,1:].ravel();f=np.concatenate([np.stack([a,b,c0],1),np.stack([c0,b,d],1)])
    return p.reshape(-1,3),f.astype(np.int32),c.reshape(-1,3)


def combine(*meshes):
    v=[];f=[];c=[];offset=0
    for a,b,d in meshes:v.append(a);f.append(b+offset);c.append(d);offset+=len(a)
    return np.concatenate(v),np.concatenate(f),np.concatenate(c)


def box(center,size,mat,repeat=(1,1),angle=0,tint=(1,1,1),n=72):
    u,v=np.meshgrid(np.linspace(0,1,n),np.linspace(0,1,n));parts=[];size=np.asarray(size);center=np.asarray(center)
    for axis in range(3):
        for sign in (-1,1):
            j,k=(axis+1)%3,(axis+2)%3;p=np.zeros(u.shape+(3,));p[...,axis]=sign*.5;p[...,j]=u-.5;p[...,k]=v-.5;normal=np.zeros_like(p);normal[...,axis]=sign
            m=patch(p*size+center,normal,u,v,mat,repeat,angle,tint)
            if sign>0:m=(m[0],m[1][:,[0,2,1]],m[2])
            parts.append(m)
    return combine(*parts)


def lathe(profile,mat,repeat=(2,1),n=192,steps=120,center=(0,0,0),angle=0):
    profile=np.asarray(profile,float);ys=np.linspace(profile[0,0],profile[-1,0],steps);rs=np.interp(ys,profile[:,0],profile[:,1]);dr=np.gradient(rs,ys);t,y=np.meshgrid(np.linspace(0,2*np.pi,n+1),ys);r=rs[:,None]+np.zeros_like(t);p=np.stack([r*np.sin(t),y,r*np.cos(t)],-1)+center;normal=np.stack([np.sin(t),-dr[:,None]+np.zeros_like(t),np.cos(t)],-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True);m=patch(p,normal,t/(2*np.pi),(y-ys[0])/(ys[-1]-ys[0]),mat,repeat,angle)
    return (m[0],m[1][:,[0,2,1]],m[2])


def disc(radius,mat,z=.0,curve=.0,center=(0,0,0),repeat=(1,1),angle=0,reverse=False,n=192):
    t,r=np.meshgrid(np.linspace(0,2*np.pi,n+1),np.linspace(.00001,1,92));x=r*np.cos(t);y=r*np.sin(t);p=np.stack([radius*x,radius*y,z+curve*(1-r*r)],-1)+center;normal=np.stack([2*curve*x/radius,2*curve*y/radius,np.ones_like(x)],-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
    if reverse:normal=-normal
    m=patch(p,normal,(x+1)/2,(1-y)/2,mat,repeat,angle)
    if not reverse:m=(m[0],m[1][:,[0,2,1]],m[2])
    return (m[0],m[1][:,[0,2,1]],m[2])


def rim(radius,z0,z1,mat,width=.04,center=(0,0,0),n=192):
    t,a=np.meshgrid(np.linspace(0,2*np.pi,n+1),np.linspace(0,2*np.pi,24));r=radius+width*np.cos(a);z=(z0+z1)/2+(z1-z0)/2*np.sin(a);p=np.stack([r*np.cos(t),r*np.sin(t),z],-1)+center;normal=np.stack([np.cos(a)*np.cos(t),np.cos(a)*np.sin(t),np.sin(a)],-1);m=patch(p,normal,t/(2*np.pi),a/(2*np.pi),mat,(5,1));return m[0],m[1][:,[0,2,1]],m[2]


def sphere(radius,mat,center=(0,0,0),repeat=(2,1),angle=0,tint=(1,1,1)):
    t,a=np.meshgrid(np.linspace(0,2*np.pi,193),np.linspace(-np.pi/2+.00001,np.pi/2-.00001,129));normal=np.stack([np.sin(t)*np.cos(a),np.sin(a),np.cos(t)*np.cos(a)],-1);m=patch(normal*radius+center,normal,t/(2*np.pi),(a+np.pi/2)/np.pi,mat,repeat,angle,tint);return m[0],m[1][:,[0,2,1]],m[2]
