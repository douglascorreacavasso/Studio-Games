import unittest, numpy as np, cv2
from materials_v15 import extract,audit
class Materials(unittest.TestCase):
 def test_maps(self):
  y,x=np.indices((40,60));g=np.uint8(90+45*np.sin(x/3)+25*np.cos(y/5));rgb=np.stack([g,g//2,g//3],-1)
  m=extract(rgb,128,.8,0,.1,True);self.assertEqual(set(m),{'albedo','normal','roughness','metallic','ao','height'});a=audit(m);self.assertTrue(a['finite']);self.assertLess(a['normal_max_error'],1e-5);self.assertEqual(a['albedo_seam_mae'],0)
 def test_nonrepeat_metal_and_validation(self):
  y,x=np.indices((40,40));g=np.uint8(100+50*np.sin(x/3));rgb=np.repeat(g[...,None],3,2)
  a=extract(rgb,128,.4,1,.1,False);b=extract(rgb,128,.8,0,.1,False);self.assertTrue(np.all(a['metallic']==1));self.assertLess(a['height'].std(),b['height'].std());self.assertIsNone(audit(a,False)['albedo_seam_mae'])
  with self.assertRaises(ValueError):extract(rgb[:5])
if __name__=='__main__':cv2.setNumThreads(1);unittest.main()
