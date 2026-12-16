import unittest
import numpy as np
import cv2
from contour_v13 import track
from emission_v13 import detect,strokes
from light_v13 import fit
class V13(unittest.TestCase):
 def test_dark_outline(self):
  y,x=np.indices((96,96));truth=((x-48)/28)**2+((y-48)/35)**2<=1;seed=((x-48)/26)**2+((y-48)/33)**2<=1
  rgb=np.full((96,96,3),12,np.uint8);rgb[truth]=35;rgb[truth&(x>48)]=150
  p=track(rgb,seed);self.assertTrue(p['accepted']);self.assertGreater((p['mask']&truth).sum()/(p['mask']|truth).sum(),(seed&truth).sum()/(seed|truth).sum())
 def test_flat_no_drift(self):
  m=np.zeros((64,64),bool);m[12:52,12:52]=True;rgb=np.full((64,64,3),40,np.uint8);p=track(rgb,m);self.assertFalse(p['accepted']);self.assertTrue(np.array_equal(p['mask'],m))
 def test_particles(self):
  a=np.zeros((64,64,3),np.uint8);a[:]=[55,40,25];m=np.zeros((64,64),bool);m[30:50,30:45]=True;a[10,10]=[255,220,70];a[35,35]=[255,220,70];p=detect(a,m,np.ones_like(m));self.assertGreater(p['alpha'][10,10],.5);self.assertEqual(p['alpha'][35,35],0);self.assertLess(p['alpha'][5,5],.02)
 def test_tensor(self):
  y,x=np.indices((64,64));g=np.uint8(120+60*np.sin(x/2));a=np.repeat(g[...,None],3,2);r=strokes(a,np.ones_like(g,bool));self.assertGreater(r['coherence'][8:-8,8:-8].mean(),.95);self.assertEqual(r['tensor'].shape,(64,64,2,2))
 def test_light(self):
  y,x=np.indices((96,96));xx=(x-48)/43;yy=(48-y)/43;r=xx**2+yy**2;m=r<.8;n=np.stack([xx,yy,np.sqrt(np.maximum(0,1-r))],-1);l=np.array([.7,0,.75]);l/=np.linalg.norm(l);g=np.uint8(np.clip((.2+.65*np.maximum(0,n@l))**(1/2.2)*255,0,255));rgb=np.repeat(g[...,None],3,2);a=fit(rgb,m,n);self.assertEqual(a['status'],'candidate');self.assertGreater(a['direction'][0],.5);self.assertEqual(fit(np.full_like(rgb,100),m,n)['status'],'ambiguous')
if __name__=='__main__':unittest.main()
