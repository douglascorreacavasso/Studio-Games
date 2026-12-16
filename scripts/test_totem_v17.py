import unittest,tempfile
from pathlib import Path
import numpy as np,cv2,trimesh
from PIL import Image
from totem_v17 import *
class Totem(unittest.TestCase):
 def setUp(self):
  cv2.setNumThreads(1);self.src=np.ones((64,64,3),np.float32)*.5
 def test_meshes(self):
  for kind in FAMILIES:
   for level in (1,5,10):
    v,f,uv=mesh(kind,level,self.src);m=trimesh.Trimesh(v,f,process=True);self.assertTrue(m.is_watertight and m.is_winding_consistent);self.assertGreater(m.volume,0);self.assertEqual(len(f),2*SEG[level-1]*(ROWS[level-1]+1))
 def test_finish(self):
  u,v=np.meshgrid(np.linspace(.1,.9,64,dtype=np.float32),np.linspace(.01,.99,100,dtype=np.float32));a,h,r,*_=material('wood',u,v,10,self.src,'dry');b,z,q,*_=material('wood',u,v,10,self.src,'oiled');self.assertTrue(np.array_equal(a,b) and np.array_equal(h,z));self.assertGreater(r.mean(),q.mean()+.2);self.assertEqual(len(np.unique(wood_uv(u,v)[2])),6)
 def test_bake(self):
  with tempfile.TemporaryDirectory() as d:
   p=bake('wood',10,self.src,d,'oiled',128);self.assertEqual(len(p['maps']),7)
   for k in p['maps']:
    with Image.open(Path(d)/(k+'.png')) as im:self.assertEqual(im.size,(128,128));im.load()
   self.assertEqual(cv2.imread(str(Path(d)/'height.png'),cv2.IMREAD_UNCHANGED).dtype,np.uint16)
if __name__=='__main__':unittest.main()
