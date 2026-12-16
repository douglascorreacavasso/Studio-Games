import unittest,numpy as np,cv2
from intrinsic_v16 import *
class Intrinsic(unittest.TestCase):
 def test_known_light_inversion(self):
  n=sphere_normals((96,96));y,x=np.indices(n.shape[:2]);a=np.stack([.25+.04*np.sin(x/5),.14+.025*np.cos(y/4),.08+.02*np.sin(x/5)],-1);s=illumination(n,[.6,.5,.7],.3);rgb=np.uint8(srgb(a*s[...,None])*255+.5);b,_,_=remove(rgb,s);self.assertLess(np.abs(a-b).mean(),.002)
 def test_shared_fit(self):
  n=sphere_normals((96,96));L=[.5,.5,.70710678];s=illumination(n,L,.45);y,x=np.indices(s.shape);samples=[np.uint8(srgb(np.ones((*s.shape,3))*c*s[...,None]*(1+.05*np.sin(x/(i+2)))[...,None])*255+.5) for i,c in enumerate([.15,.25,.35,.5,.65])];q=fit_shared_spheres(samples);self.assertEqual(q['status'],'candidate');self.assertGreater(np.dot(q['direction'],L),.90)
 def test_albedo_independent_and_relight(self):
  a=np.full((40,40,3),.2,np.float32);m=maps_from_albedo(a,128);before=m['albedo'].copy();l=render_preview(m,[.8,.3,.5]);r=render_preview(m,[-.8,.3,.5]);self.assertGreater(np.abs(l.astype(float)-r).mean(),10);self.assertTrue(np.array_equal(before,m['albedo']));self.assertTrue(np.all(m['ao']==1));self.assertTrue(np.allclose(np.linalg.norm(m['normal']*2-1,axis=-1),1))
 def test_unknown_not_certified(self):
  _,_,q=remove(np.full((20,20,3),120,np.uint8));self.assertEqual(q['status'],'ambiguous_local_estimate');self.assertFalse(q['absolute_reflectance_known'])
if __name__=='__main__':cv2.setNumThreads(1);unittest.main()
