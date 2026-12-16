import unittest
import numpy as np
from material_r15 import material,rectify,cylinder_patch,sample
from mesh_r15 import box,lathe,disc
class Tests(unittest.TestCase):
    def setUp(self):
        y,x=np.indices((64,96));a=np.uint8(105+45*np.sin(x*.4)+20*np.cos(y*.2));self.rgb=np.stack([a,a//2,a//3],-1);self.m=material(self.rgb)
    def test_rectify(self):
        self.assertEqual(rectify(self.rgb,[(0,0),(95,0),(95,63),(0,63)],(96,64)).shape,self.rgb.shape)
        with self.assertRaises(ValueError):rectify(self.rgb,[(0,0),(95,63),(95,0),(0,63)],(96,64))
    def test_cylinder(self):
        self.assertEqual(cylinder_patch(self.rgb,48,20,5,58).shape,(192,96,3))
    def test_periodic(self):
        u=np.linspace(0,1,97);v=np.linspace(0,1,97);a,h=sample(self.m,u,v);b,k=sample(self.m,u+1,v-1);np.testing.assert_allclose(a,b,atol=1e-6);np.testing.assert_allclose(h,k,atol=1e-6)
    def test_variants(self):
        u,v=np.meshgrid(np.linspace(0,1,97),np.linspace(0,1,97));a,_=sample(self.m,u,v);b,_=sample(self.m,u,v,angle=90);self.assertGreater(np.abs(a-b).mean(),.01)
        q=material(self.rgb,variation=.6,seed=42);r=material(self.rgb,variation=.6,seed=42);np.testing.assert_array_equal(q['color'],r['color']);self.assertFalse(np.array_equal(q['color'],self.m['color']))
    def test_maps(self):
        self.assertEqual(self.m['color'].shape,(512,512,3));np.testing.assert_allclose(np.linalg.norm(self.m['normal'],axis=-1),1,atol=1e-6)
        for k in ['color','height','roughness','metallic']:self.assertTrue(np.isfinite(self.m[k]).all() and self.m[k].min()>=0 and self.m[k].max()<=1)
    def test_same_material_front_back(self):
        a=disc(.4,self.m,z=.04);b=disc(.4,self.m,z=-.04,reverse=True);np.testing.assert_array_equal(a[2],b[2]);self.assertGreater(np.mean(a[0][:,2]-b[0][:,2]),.07)
    def test_rotation_preserves_geometry(self):
        a=box((0,0,0),(.6,.9,.6),self.m,n=32);v=a[0];t=np.deg2rad(45);R=np.array([[np.cos(t),0,np.sin(t)],[0,1,0],[-np.sin(t),0,np.cos(t)]]);np.testing.assert_allclose(np.linalg.norm(v[a[1][:,1]]-v[a[1][:,0]],axis=1),np.linalg.norm((v@R.T)[a[1][:,1]]-(v@R.T)[a[1][:,0]],axis=1),atol=1e-7)
    def test_lathe_cross_section(self):
        v,f,c=lathe([(-.4,.2),(.4,.2)],self.m,n=48,steps=16);r=np.linalg.norm(v[:,[0,2]],axis=1);self.assertLess(np.max(abs(r-.2)),.01)
if __name__=='__main__':unittest.main(verbosity=2)
