"""Offline OCROTA -> MRC -> Studio Games reference material pack."""
import argparse,json,sys,importlib.util
from pathlib import Path
import cv2,numpy as np
from PIL import Image
from reference_surface import synthesize,render

def load(path,name):
    spec=importlib.util.spec_from_file_location(name,path)
    if spec is None or spec.loader is None:raise ValueError('Missing module '+str(path))
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('reference',type=Path);p.add_argument('--ocrota-root',type=Path,required=True);p.add_argument('--mrc-root',type=Path,required=True)
    p.add_argument('--material',choices=['wood','brick','concrete','metal','fabric','stone','soil','tile'],required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--size',type=int,choices=[256,512,1024,2048],default=1024);a=p.parse_args()
    cv2.setNumThreads(1)
    observe=load(a.ocrota_root/'programa/motores/material_curvature.py','ocrota_curvature').observe
    patterns=load(a.mrc_root/'programa/ferramentas/padroes_textura.py','mrc_patterns').patterns
    rgb=np.array(Image.open(a.reference).convert('RGB'));obs=observe(rgb);pat=patterns(obs['patch']);m=synthesize(obs,pat,a.material,a.size)
    a.out.mkdir(parents=True,exist_ok=False);Image.fromarray(obs['patch']).save(a.out/'observed.png')
    for k in ['albedo','height','normal','roughness','metallic','ao']:
        v=m[k];v=(v+1)*.5 if k=='normal' else v;Image.fromarray(np.uint8(np.clip(v,0,1)*255+.5)).save(a.out/(k+'.png'))
    for label,rotation,disp in [('front',0,None),('flat',0,0),('side',.7,None)]:
        image,z=render(m,rotation=rotation,displacement=disp);Image.fromarray(image).save(a.out/(label+'.png'));np.save(a.out/(label+'-depth.npy'),z)
    (a.out/'material.json').write_text(json.dumps(dict(source=m['source'],resolution=a.size,normalConvention='OpenGL +Y',angular_span=m['angular_span'],pattern=pat,depth_kind=obs['depth_kind'],maps={k:k+'.png' for k in ['albedo','height','normal','roughness','metallic','ao']},approved=False),indent=2),encoding='utf-8')
if __name__=='__main__':main()
