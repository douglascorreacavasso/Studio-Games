"""Compare reference and render using the OTA material appearance module.
Use a local checkout of OTA, no remote services or hidden fallback."""
import argparse,json,sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--ota-root',type=Path,required=True)
    p.add_argument('original',type=Path);p.add_argument('render',type=Path)
    p.add_argument('--out',type=Path,required=True)
    a=p.parse_args()
    sys.path.insert(0,str(a.ota_root.resolve()))
    from ota.material_appearance import inspect,compare
    cv2.setNumThreads(1)
    def profile(f):
        rgb=np.array(Image.open(f).convert('RGB'))
        rgb=cv2.resize(rgb,(116,116),interpolation=cv2.INTER_AREA)
        return inspect(rgb,(4,4,108,108),sphere=True)[0]
    reference=profile(a.original);reproduction=profile(a.render)
    a.out.write_text(json.dumps({'reference':reference,'reproduction':reproduction,'errors':compare(reference,reproduction),'status':'unapproved','scope':'sphere crops only; no inference of intrinsic PBR or physical depth'},indent=2),encoding='utf-8')
if __name__=='__main__':main()
