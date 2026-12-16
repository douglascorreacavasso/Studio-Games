"""V13 offline subtool runner: four V12 reference cases, with explicit seed provenance."""
import argparse,json
from pathlib import Path
import cv2,numpy as np
from scipy.ndimage import distance_transform_edt
from PIL import Image,ImageDraw,ImageFont
from contour_v13 import track,track_ellipse
from emission_v13 import detect,strokes
from light_v13 import fit
from shaded_surface import normals,clipped_mesh
from lighting_v11 import light
from light_evidence_v12 import contact_shadow
from shape_v12 import polygon
import trimesh

def run(src,out):
 cv2.setNumThreads(1);out.mkdir(parents=True,exist_ok=True);rows=[]
 for key,name,direction in [('08','Escudo inclinado',[.65,.65,.85]),('09','Pilar',[.7,.65,.9]),('03','Insígnia em chamas',[0,.25,1]),('01','Disco celta',[-.55,.65,1])]:
  p=src/key;d=out/key;d.mkdir(exist_ok=True);rgb=np.array(Image.open(p/'original.png').convert('RGB'));z=np.load(p/'height.npy');m=z!=0;h,w=m.shape
  t=track_ellipse(rgb,m,4) if key in ('01','08') else (track(rgb,m,3) if key=='09' else None)
  mask=t['mask'] if t else m.copy();ind=distance_transform_edt(~m,return_distances=False,return_indices=True);z=np.where(mask,z[tuple(ind)],0).astype(np.float32)
  original=rgb.copy()
  if key=='08':
   yy,xx=np.indices((h,w));ui=mask & (((xx/w<.065)|(xx/w>.94)) & (abs(yy/h-.49)<.045)) & (rgb.min(2)>95) & ((rgb.max(2).astype(float)-rgb.min(2))<55)
   rgb=cv2.inpaint(rgb,ui.astype(np.uint8),3,cv2.INPAINT_TELEA)
  s=strokes(rgb,mask);# Store observed strokes separately; do not invent extra depth from them.
  normal=normals(z,mask);em=np.zeros(m.shape,np.float32);particles=em.copy()
  if key=='03':
   roi=polygon(m.shape,[(.22,.02),(.66,.02),(.88,.43),(.84,.68),(.68,.96),(.28,.96),(.11,.58),(.12,.29)])
   e=detect(rgb,mask,roi);legacy=np.array(Image.open(p/'emission.png'),np.float32)/255;em=np.maximum(e['alpha'],legacy*.95)*roi*~mask;particles=e['particles'];q={'status':'emissive_excluded','direction':None,'matrix':[]}
  else:q=fit(rgb,mask,normal)
  # Do not silently replace user-indicated light; report estimator separately.
  sh=light(z,mask,direction,.05)['shade'];target=(rgb.astype(np.float32)/255)**2.2;albedo=np.clip(target/np.maximum(sh[...,None],.25),0,1);lit=np.clip(albedo*sh[...,None],0,1)**(1/2.2)
  alpha=np.maximum(mask.astype(np.float32),em);bg=np.array([54,63,77],np.float32)/255
  lit=np.where(mask[...,None],lit,rgb/255.)
  contact=contact_shadow(mask,direction,.15) if key!='03' else np.zeros_like(em)
  if key=='03':
   yy,xx=np.indices(m.shape);contact=.10*np.exp(-((xx-w*.5)/(w*.13))**2-((yy-h*.95)/(h*.016))**2)*(~mask)*(1-em)
  front=lit*alpha[...,None]+bg*(1-contact[...,None])*(1-alpha[...,None]);clay=.72*sh[...,None]**(1/2.2)*mask[...,None]+bg*(~mask)[...,None]
  def save(a,n):Image.fromarray(a).save(d/(n+'.png'))
  def u(a):return np.uint8(np.clip(a,0,1)*255+.5)
  save(original,'original');save(u(front),'front');save(u(clay),'clay');save(u(alpha),'alpha');save(u(em),'emission');save(u(particles),'particles');save(u(s['coherence']),'coherence');save(u(sh),'lighting');save(u(contact),'contact');save(u(albedo),'albedo');save(u(normal*.5+.5),'normal');np.save(d/'height.npy',z);np.save(d/'tensor.npy',s['tensor']);
  change=np.zeros((h,w,3),np.uint8);change[m&mask]=[72,135,164];change[mask&~m]=[64,224,130];change[m&~mask]=[234,102,82];change[em>.12]=[255,184,40];save(change,'diagnostic')
  if t:np.save(d/'edge_matrix.npy',t['edge_matrix']);np.save(d/'contour_offsets.npy',t['offsets'])
  (d/'light_candidates.json').write_text(json.dumps(q,indent=2))
  field=cv2.distanceTransform(mask.astype(np.uint8),cv2.DIST_L2,5)-cv2.distanceTransform((~mask).astype(np.uint8),cv2.DIST_L2,5);v,f,c=clipped_mesh(z,field,albedo);mesh=trimesh.Trimesh(vertices=v,faces=f,vertex_colors=u(c),process=False);mesh.export(d/'surface.glb');loaded=trimesh.load(d/'surface.glb',force='mesh')
  row=dict(id=key,name=name,seed='V12 manual guide',tracker_accepted=t['accepted'] if t else None,edge_before=t['edge_before'] if t else None,edge_after=t['edge_after'] if t else None,added=int((mask&~m).sum()),removed=int((m&~mask).sum()),old_emission=int((np.array(Image.open(p/'emission.png'))>30).sum()),emission=int((em>.12).sum()),particle_candidates=int((particles>.12).sum()),light_status=q['status'],light_score=q.get('score'),triangles=len(loaded.faces),approved=False);rows.append(row)
  # One detailed comparison per asset; original and result both at identical scale.
  sheet=Image.new('RGB',(1200,900),'#142332');draw=ImageDraw.Draw(sheet);font=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
  draw.text((24,15),name+' | V13',font=font(29),fill='white');draw.text((24,55),'Original e reconstruções • geometria e evidência independentes',font=font(17),fill='#a4d6e5')
  entries=[('Original',d/'original.png'),('V12',p/'front.png'),('V13',d/'front.png'),('Argila',d/'clay.png'),('Contorno / emissão',d/'diagnostic.png'),('Partículas' if key=='03' else 'Coerência das linhas',d/('particles.png' if key=='03' else 'coherence.png'))]
  for i,(label,file) in enumerate(entries):
   x=12+(i%3)*396;y=91+(i//3)*395;draw.rounded_rectangle((x,y,x+384,y+381),radius=8,fill='#223748');draw.text((x+13,y+10),label,font=font(20),fill='white');im=Image.open(file).convert('RGB');sc=min(362/im.width,335/im.height);im=im.resize((round(im.width*sc),round(im.height*sc)),Image.Resampling.LANCZOS);sheet.paste(im,(x+(384-im.width)//2,y+38+(335-im.height)//2))
  sheet.save(out.parent/('Studio_Games_V13_'+key+'.png'))
 (out/'report.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2));return rows
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--source',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args();print(json.dumps(run(a.source,a.out),ensure_ascii=False,indent=2))
