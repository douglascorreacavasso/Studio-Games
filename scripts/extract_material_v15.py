"""Create an importable six-channel pack from a user-selected local material crop."""
import argparse,json,base64
from pathlib import Path
import cv2,numpy as np
from PIL import Image
from materials_v15 import extract,audit
from io import BytesIO
def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('source',type=Path);p.add_argument('--id',required=True);p.add_argument('--label',required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--size',type=int,choices=[128,256,512,1024],default=512);p.add_argument('--roughness',type=float,default=.8);p.add_argument('--metallic',type=float,default=0);p.add_argument('--relief',type=float,default=.12);p.add_argument('--unique',action='store_true');a=p.parse_args()
 import re
 if not re.fullmatch(r'Custom[A-Za-z0-9]{1,30}',a.id):p.error('Use Custom + letras/números')
 cv2.setNumThreads(1);rgb=np.array(Image.open(a.source).convert('RGB'));m=extract(rgb,a.size,a.roughness,a.metallic,a.relief,not a.unique);maps={}
 for k,v in m.items():
  b=BytesIO();Image.fromarray(np.uint8(np.clip(v,0,1)*255+.5)).save(b,format='PNG');maps[k]=base64.b64encode(b.getvalue()).decode()
 q={'schema':'studio.games.texture-pack/1','materials':[dict(id=a.id,label=a.label,tileable=not a.unique,provenance=a.source.name,maps=maps)]}
 a.out.write_text(json.dumps(q),encoding='utf-8');print(json.dumps(audit(m,not a.unique)))
if __name__=='__main__':main()
