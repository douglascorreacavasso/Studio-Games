from pathlib import Path
import argparse,json,cv2,numpy as np,trimesh
from PIL import Image,ImageDraw,ImageFont
from shape_v12 import disk,column,polygon
from pattern_v12 import details,emission
from light_evidence_v12 import estimate_light,contact_shadow
from lighting_v11 import light
from shaded_surface import clipped_mesh,normals
parser=argparse.ArgumentParser();parser.add_argument('--source',type=Path,required=True);parser.add_argument('--out',type=Path,required=True);args=parser.parse_args();src=args.source;root=args.out;out=root/'results';out.mkdir(parents=True,exist_ok=True)
# User-corrected silhouettes sampled against unmarked reference crops. Manual guides, not auto recognition.
guides={8:[(.51,.009),(.72,.05),(.90,.19),(.966,.42),(.87,.65),(.71,.85),(.45,.97),(.25,.97),(.09,.85),(.015,.65),(.035,.40),(.20,.17)],1:[(.50,.035),(.75,.10),(.90,.27),(.955,.50),(.88,.73),(.70,.89),(.50,.95),(.27,.89),(.11,.73),(.065,.50),(.13,.26),(.30,.10)],9:[(.15,.048),(.44,.005),(.74,.043),(.74,.095),(.68,.10),(.68,.15),(.63,.20),(.66,.216),(.65,.24),(.65,.69),(.68,.72),(.67,.745),(.73,.77),(.73,.79),(.87,.815),(.87,.904),(.45,.942),(.035,.906),(.015,.825),(.19,.797),(.20,.77),(.23,.74),(.28,.70),(.28,.24),(.25,.21),(.26,.18),(.18,.14),(.16,.095)],3:[(.33,.405),(.65,.40),(.73,.45),(.80,.51),(.70,.56),(.69,.85),(.54,.78),(.54,.94),(.46,.94),(.46,.78),(.30,.86),(.30,.58),(.20,.53),(.30,.47)]}
rows=[]; bg=np.array([54,63,77],np.float32)/255
for i,name in [(8,'Escudo inclinado'),(9,'Pilar'),(3,'Insígnia em chamas'),(1,'Disco celta')]:
 d=out/f'{i:02}';d.mkdir(exist_ok=True); p=src/f'obj_{i:02}'; rgb=np.array(Image.open(p/'original.png').convert('RGB')); h,w=rgb.shape[:2]; old=np.array(Image.open(p/'alpha.png').resize((w,h)))>127
 meta={}; solid=polygon((h,w),guides[i]);
 if i in (1,8):solid,z,r,meta=disk((h,w),guides[i]);
 elif i==9:solid,z=column((h,w),guides[i])
 else:z=(.06+.025*cv2.distanceTransform(solid.astype(np.uint8),cv2.DIST_L2,5)/max(h,w))*solid
 source=rgb.copy()
 if i==8:
  yy,xx=np.indices((h,w)); ui=solid & (((xx/w<.045)|(xx/w>.962)) & (abs(yy/h-.49)<.045)) & (rgb.min(2)>95) & ((rgb.max(2).astype(float)-rgb.min(2))<55)
  rgb=cv2.inpaint(rgb,ui.astype(np.uint8),3,cv2.INPAINT_TELEA)
 fine,mid,edge=details(rgb,solid);z=(z+.0035*np.tanh(mid/.045)+.001*np.tanh(fine/.025))*solid
 if i==8: # central boss as distinct volume
  yy,xx=np.indices((h,w)); rr=((xx/w-.405)/.135)**2+((yy/h-.458)/.12)**2;z+=.038*np.sqrt(np.maximum(0,1-rr))*solid
 direction={8:[.65,.65,.85],9:[.7,.65,.9],3:[0,.25,1],1:[-.55,.65,1]}[i]
 estimate=estimate_light(rgb,solid,normals(z,solid)) if i!=3 else {"status":"emissive_not_fitted","direction":None,"score":None,"margin":None}
 L=light(z,solid,direction,.05);sh=L['shade'];target=(rgb/255.)**2.2
 # Conservative inverse lighting; don't multiply an already shadowed texture again.
 albedo=np.clip(target/np.maximum(sh[...,None],.25),0,1); lit=np.clip(albedo*sh[...,None],0,1)**(1/2.2)
 alpha=solid.astype(np.float32); em=np.zeros((h,w),np.float32)
 if i==3:
  roi=polygon((h,w),[(.22,.02),(.66,.02),(.88,.43),(.84,.68),(.68,.96),(.28,.96),(.11,.58),(.12,.29)])
  em=emission(rgb,solid,roi);alpha=np.maximum(alpha,em);lit=np.where(solid[...,None],lit,rgb/255.); # emission layer is not a shadow caster
 contact=contact_shadow(solid,direction,.18) if i!=3 else np.zeros_like(alpha)
 if i==3:
  yy,xx=np.indices((h,w));contact=.12*np.exp(-((xx-w*.5)/(w*.13))**2-((yy-h*.95)/(h*.016))**2)*(~solid)*(1-em)
 result=lit*alpha[...,None]+bg*(1-contact[...,None])*(1-alpha[...,None]); clay=(.70*np.maximum(sh,0)**(1/2.2))[...,None]*solid[...,None]+bg*(~solid)[...,None]
 # Distinguish recovered coverage and prior retained coverage.
 recovered=solid&~old; coverage=np.zeros((h,w,3),np.uint8);coverage[old&solid]=[80,140,170];coverage[recovered]=[73,220,130];coverage[old&~solid]=[230,105,70];coverage[em>.12]=[255,180,40]
 def save(a,n):Image.fromarray(a).save(d/n)
 save(source,'original.png');save(np.uint8(contact*255),'contact.png');save(np.uint8(result*255+.5),'front.png');save(np.uint8(np.clip(clay,0,1)*255+.5),'clay.png');save(coverage,'coverage.png');save(np.uint8(alpha*255),'alpha.png');save(np.uint8(em*255),'emission.png');save(np.dstack([rgb,np.uint8(em*255)]),'emission_rgba.png');save(np.uint8(np.clip(edge*4,0,1)*255),'detail.png');save(np.uint8(np.clip(sh,0,1)*255),'lighting.png');np.save(d/'height.npy',z)
 # Signed distance boundary; only opaque component becomes geometry.
 field=cv2.distanceTransform(solid.astype(np.uint8),cv2.DIST_L2,5)-cv2.distanceTransform((~solid).astype(np.uint8),cv2.DIST_L2,5)
 v,f,c=clipped_mesh(z,field,albedo); mesh=trimesh.Trimesh(vertices=v,faces=f,vertex_colors=np.uint8(np.clip(c,0,1)*255),process=False);mesh.export(d/'surface.glb');loaded=trimesh.load(d/'surface.glb',force='mesh')
 rows.append(dict(id=i,name=name,old_pixels=int(old.sum()),new_solid_pixels=int(solid.sum()),recovered_pixels=int(recovered.sum()),excluded_old_pixels=int((old&~solid).sum()),emission_pixels=int((em>.12).sum()),triangles=len(loaded.faces),light_hypothesis=direction,light_fit=estimate,ellipse=meta,guide='manual',approved=False));print(rows[-1])
 # old front from actual V9, not regenerated
 Image.open(p/'front.png').save(d/'before.png')
(root/'report.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
font=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
W=1540; rh=345; sheet=Image.new('RGB',(W,100+rh*4),'#142332'); draw=ImageDraw.Draw(sheet);draw.text((18,14),'Studio Games V12 | Correção dirigida dos quatro casos',font=font(28),fill='white');draw.text((18,53),'Máscara guiada • geometria visível estimada • luz separada • partículas fora da malha',font=font(17),fill='#a4d6e5')
for j,label in enumerate(['Original','V9 anterior','V12 corrigida','Geometria sem cor','Cobertura recuperada']):draw.text((210+j*264,80),label,font=font(17),fill='white')
for k,row in enumerate(rows):
 y=100+k*rh;draw.rectangle((8,y,W-8,y+rh-5),fill='#203447');draw.text((16,y+18),row['name'],font=font(16),fill='white');draw.text((16,y+50),'Verde: recuperado',font=font(13),fill='#60df90');draw.text((16,y+72),'Laranja: emissão',font=font(13),fill='#ffb940');draw.text((16,y+94),'Vermelho: excluído',font=font(13),fill='#ff8060')
 for j,n in enumerate(['original','before','front','clay','coverage']):
  im=Image.open(out/f"{row['id']:02}"/(n+'.png')).convert('RGB'); im.thumbnail((250,310)); # enlarge small inputs with same interpolation for all columns
  sc=min(250/im.width,310/im.height);im=im.resize((round(im.width*sc),round(im.height*sc)),Image.Resampling.LANCZOS);sheet.paste(im,(210+j*264+(250-im.width)//2,y+12+(310-im.height)//2))
sheet.save(root/'comparison.png')
