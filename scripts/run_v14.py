"""Reproduce V14 on V13 crops; explicit guided geometry and light assumptions."""
import argparse,json
from pathlib import Path
import cv2,numpy as np,trimesh
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import distance_transform_edt
from shape_v14 import matte,side_surface,clean_rgb
from background_v14 import background
from emission_v14 import aura
from scene_v14 import project,composite
from shaded_surface import clipped_mesh
from lighting_v11 import light

def run(src,out):
 cv2.setNumThreads(1);out.mkdir(parents=True,exist_ok=True);rows=[]
 for key,name,L in [('08','Escudo inclinado',[.65,.65,.85]),('09','Pilar',[.7,.65,.9]),('03','Insígnia em chamas',[0,.25,1]),('01','Disco celta',[-.55,.65,1])]:
  p=src/key;d=out/key;d.mkdir(exist_ok=True);rgb=np.array(Image.open(p/'original.png').convert('RGB'));z=np.load(p/'height.npy');m=z!=0;old=m.copy();h,w=m.shape;y,x=np.indices(m.shape);side=np.zeros_like(m);ex=np.zeros_like(m)
  if key=='08':
   # Guided arc based on the visible dark metal thickness, in the 174 x 200 crop.
   scale=np.array([(w-1)/173,(h-1)/199]);outer=np.array([(165,64),(170,82),(170,101),(166,117),(160,133),(151,149),(139,165),(125,178),(109,189),(95,192)])*scale
   inner=outer.copy()
   for k,(_,yy) in enumerate(outer):
    row=np.flatnonzero(m[int(round(yy))]);inner[k,0]=max(0,row[-1]-2) if len(row) else outer[k,0]-1
   z=np.where(m,.11+.18*(z-float(z[m].min())),0).astype(np.float32)
   m,z,side=side_surface(m,z,outer,inner,.025)
   ex=((x<.055*w)|(x>.94*w))&(abs(y/h-.49)<.06)
   ui=ex&(rgb.min(2)>85)&((rgb.max(2).astype(float)-rgb.min(2))<65)
   rgb=cv2.inpaint(rgb,ui.astype(np.uint8),3,cv2.INPAINT_TELEA)
  if key=='09':ex|=(x>.77*w)&(y<.18*h);ex|=y>.94*h
  if key=='01':
   # Suppress small cut burrs, not carved ring detail.
   m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3))).astype(bool)
   m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3))).astype(bool)
  roi=np.zeros_like(m)
  if key=='03':
   pts=np.array([[.15,.015],[.77,.015],[.88,.38],[.86,.65],[.75,.88],[.66,.985],[.28,.985],[.16,.8],[.10,.42]])*[w-1,h-1]
   a=np.zeros(m.shape,np.uint8);cv2.fillPoly(a,[np.rint(pts).astype(np.int32)],1);roi=a.astype(bool);ex|=x>.9*w
  # Fit background away from object, glow, UI and known floor shadow strip.
  lin=(rgb.astype(np.float32)/255)**2.2
  if key=='08':ex|=y>.91*h
  if key=='01':ex|=(y>.86*h)&(x>.32*w)&(x<.90*w)
  b=background(lin,m|roi,ex,margin=2 if key=='03' else 5);bg=b['rgb']
  if key=='09':
   # Only trim boundary pixels with weak background difference; retain dark interior.
   dist=distance_transform_edt(m);delta=np.linalg.norm(lin-bg,axis=-1)
   bad=(dist<=1.05)&m&(delta<.010)&(y>.72*h);m&=~bad
  # Alpha from signed-distance; anti-aliased on original grid.
  alpha,field=matte(m,.60 if key!='03' else .42);ind=distance_transform_edt(~m,return_distances=False,return_indices=True);z=np.where(m,z[tuple(ind)],0).astype(np.float32)
  fg=clean_rgb(lin,alpha,bg)
  sh=light(z,m,L,.05)['shade'];alb=np.clip(fg/np.maximum(sh[...,None],.23),0,1);lit=np.clip(alb*sh[...,None],0,1);lit=np.where(m[...,None],lit,fg)
  # Small contact geometry for emblem, full receiver projection for opaque objects.
  plane=0.0
  # Receiver distance is an independent scene hypothesis; the relief is not metric.
  gap={'08':(.012,.055),'09':(.008,.027),'03':(.006,.012),'01':(.009,.022)}[key]
  receiver_z=np.where(m,gap[0]+gap[1]*(z-float(z[m].min()))/max(float(np.ptp(z[m])),1e-6),0).astype(np.float32)
  if key=='03':
   shadow=.22*np.exp(-((x-w*.5)/(w*.14))**2-((y-h*.955)/(h*.024))**2);rad=aura(lin,bg,m,roi);radiance=rad['radiance'];strength=.52
  else:
   shadow=project(receiver_z,m,L,plane,.10);radiance=np.zeros_like(lin);rad={'confidence':np.zeros(m.shape),'sparks':np.zeros(m.shape)};strength={'08':.62,'09':.47,'01':.70}[key]
  front=composite(bg,lit,alpha,shadow,radiance,strength)
  clay=composite(bg,np.repeat((.56*sh)[...,None],3,2),alpha,shadow,None,strength)
  rev=project(receiver_z,m,[-L[0],-L[1],L[2]],plane,.10) if key!='03' else shadow
  diagnostic=np.zeros((h,w,3),np.uint8);diagnostic[old&m]=[66,136,164];diagnostic[m&~old]=[52,221,140];diagnostic[old&~m]=[234,102,82];diagnostic[side]=[175,117,255];diagnostic[rad['confidence']>.12]=[255,185,38]
  u=lambda a:np.uint8(np.clip(a,0,1)*255+.5);rgb8=lambda a:u(np.clip(a,0,1)**(1/2.2))
  def save(a,n):Image.fromarray(a).save(d/(n+'.png'))
  save(np.array(Image.open(p/'original.png')),'original');save(rgb8(front),'front');save(rgb8(bg),'background');save(rgb8(bg*(1-strength*shadow[...,None])),'receiver');save(rgb8(clay),'clay');save(u(shadow*(1-alpha)),'shadow');save(u(rev*(1-alpha)),'shadow_reverse');save(diagnostic,'diagnostic');save(u(alpha),'alpha');save(u(side),'side');save(rgb8(radiance),'radiance');save(u(rad['confidence']),'emission');save(u(rad['sparks']),'sparks');save(rgb8(fg),'clean_color');np.save(d/'height.npy',z)
  # Save front relief GLB and separate per-face side tags, not a closed shield.
  v,f,c=clipped_mesh(z,field,alb);colors=u(c);mesh=trimesh.Trimesh(vertices=v,faces=f,vertex_colors=colors,process=False);mesh.export(d/'surface.glb');loaded=trimesh.load(d/'surface.glb',force='mesh');s=max(h,w);vx=np.clip(np.rint(v[:,0]*s+(w-1)/2).astype(int),0,w-1);vy=np.clip(np.rint((h-1)/2-v[:,1]*s).astype(int),0,h-1);tags=side[vy,vx][f].sum(1)>=2;np.save(d/'side_face_tags.npy',tags)
  oldem=np.array(Image.open(p/'emission.png'))/255
  row=dict(id=key,name=name,source_size=[w,h],background_samples=b['sample_count'],background_median_residual=b['median_residual'],added=int((m&~old).sum()),removed=int((old&~m).sum()),side_pixels=int(side.sum()),side_faces=int(tags.sum()),shadow_pixels=int(((shadow*(1-alpha))>.10).sum()),old_emission_pixels=int((oldem>.12).sum()),emission_pixels=int((rad['confidence']>.12).sum()),triangles=len(loaded.faces),receiver_plane=plane,receiver_gap=gap,light_hypothesis=L,approved=False);rows.append(row)
  (d/'background_model.json').write_text(json.dumps({k:v for k,v in b.items() if k not in ('rgb','samples')},indent=2))
  sheet=Image.new('RGB',(1260,1000),'#142332');draw=ImageDraw.Draw(sheet);font=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n);draw.text((20,12),name+' | V14',font=font(30),fill='white');draw.text((20,52),'Fundo estimado, sombra separada, contorno refinado • hipóteses guiadas',font=font(18),fill='#a4d6e5')
  entries=[('Original',d/'original.png'),('V13',p/'front.png'),('V14 • cena',d/'front.png'),('Fundo sem objeto',d/'background.png'),('Fundo + sombra',d/'receiver.png'),('Aura / emissão' if key=='03' else 'Argila e sombra',d/('radiance.png' if key=='03' else 'clay.png'))]
  for i,(label,file) in enumerate(entries):
   xx=10+i%3*418;yy=90+i//3*450;draw.rounded_rectangle((xx,yy,xx+406,yy+438),radius=8,fill='#223748');draw.text((xx+12,yy+9),label,font=font(20),fill='white');im=Image.open(file).convert('RGB');sc=min(380/im.width,385/im.height);im=im.resize((round(im.width*sc),round(im.height*sc)),Image.Resampling.LANCZOS);sheet.paste(im,(xx+(406-im.width)//2,yy+40+(385-im.height)//2))
  sheet.save(out.parent/('Studio_Games_V14_'+key+'.png'))
 (out/'report.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2));return rows
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--source',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args();print(json.dumps(run(a.source,a.out),ensure_ascii=False,indent=2))
