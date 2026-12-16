import unittest
import numpy as np
from shape_v14 import matte,side_surface,clean_rgb
from background_v14 import background
from emission_v14 import aura
from scene_v14 import project,composite
class V14(unittest.TestCase):
 def test_background(self):
  y,x=np.indices((80,100));f=np.repeat((.08+.1*x/99+.08*y/79)[...,None],3,2);m=(x-50)**2+(y-40)**2<20**2;f[m]=.9
  b=background(f,m)['rgb'];self.assertLess(abs(b[40,50,0]-(.08+.1*50/99+.08*40/79)),.004)
 def test_projection_and_reverse(self):
  m=np.zeros((60,80),bool);m[20:40,32:48]=True;z=m.astype(np.float32)*.15
  a=project(z,m,[1,0,1],0,0);b=project(z,m,[-1,0,1],0,0);self.assertGreater(a[:,15:31].sum(),b[:,15:31].sum());self.assertGreater(b[:,49:65].sum(),a[:,49:65].sum())
 def test_aura_no_shadow(self):
  b=np.full((40,40,3),.08,np.float32);f=b.copy();f[10,10]=[.8,.5,.1];f[12,10]=[.14,.09,.08];m=np.zeros((40,40),bool);m[20:30,20:30]=True
  a=aura(f,b,m,np.ones_like(m));self.assertGreater(a['confidence'][10,10],.5);self.assertGreater(a['confidence'][12,10],0);self.assertEqual(a['confidence'][25,25],0);self.assertEqual(a['confidence'][0,0],0)
  s=project(m.astype(np.float32)*.1,m,[1,0,1]);out=composite(b,f,m.astype(float),s,a['radiance']);self.assertGreater(out[10,10,0],b[10,10,0]);self.assertTrue(np.array_equal(s,project(m.astype(np.float32)*.1,m,[1,0,1])))
 def test_side_and_matte(self):
  m=np.zeros((50,50),bool);m[10:40,10:35]=True;z=m.astype(np.float32)*.2;o,q,band=side_surface(m,z,[(38,10),(38,25),(38,39)],[(34,10),(34,25),(34,39)]);self.assertTrue(o[25,38]);self.assertLess(q[25,38],q[25,34]);a,_=matte(o);self.assertTrue(np.any((a>0)&(a<1)));self.assertEqual(a[25,15],1)
 def test_color_core(self):
  a=np.zeros((12,12),np.float32);a[3:9,3:9]=1;a[3:9,2]=.5;b=np.full((12,12,3),.2,np.float32);f=b.copy();f[a==1]=.05;f[a==.5]=.125;q=clean_rgb(f,a,b);self.assertTrue(np.allclose(q[a==1],.05));self.assertTrue(np.allclose(q[a==.5],.05))
if __name__=='__main__':unittest.main()
