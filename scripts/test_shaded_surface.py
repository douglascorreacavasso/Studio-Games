import unittest
import numpy as np
from curved_surface import curves
from shadow_patterns import pattern
from shaded_surface import shade, clipped_mesh, reconstruct

class V9(unittest.TestCase):
    def test_curved_boundary_hole_and_intersection(self):
        y,x=np.indices((96,96));r=np.hypot(x-47.5,y-47.5);mask=(r<39)&(r>18);rgb=np.repeat(np.uint8(mask*150)[...,None],3,axis=2)
        c=curves(rgb,mask);self.assertEqual(c['alpha'].shape,(192,192));self.assertEqual(c['alpha'][96,96],0);self.assertTrue(np.any((c['alpha']>0)&(c['alpha']<1)))
        field=c['field'][::2,::2];v,f,_=clipped_mesh(np.zeros(mask.shape),field,rgb/255.)
        self.assertTrue(np.any(abs(v[:,0]*96+47.5-np.rint(v[:,0]*96+47.5))>1e-4));self.assertTrue(np.all(np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=1)>1e-12))
    def test_directional_occlusion(self):
        z=np.zeros((96,96),np.float32);z[:,45:50]=.13;mask=np.ones_like(z,bool);a,oa,*_=shade(z,mask,[.8,0,.5]);b,ob,*_=shade(z,mask,[-.8,0,.5]);_,off,*_=shade(z,mask,[.8,0,.5],shadows=False)
        self.assertGreater(oa[:,33:44].mean(),oa[:,51:62].mean());self.assertGreater(ob[:,51:62].mean(),ob[:,33:44].mean());self.assertEqual(off.max(),0);self.assertGreater(np.mean(abs(a-b)),.01)
    def test_pattern_and_relight_are_finite(self):
        y,x=np.indices((80,80));mask=(x-40)**2+(y-40)**2<33**2;g=np.uint8(100+40*np.sin(x/4));rgb=np.repeat(g[...,None],3,axis=2);z=np.sqrt(np.maximum(0,1-((x-40)**2+(y-40)**2)/33**2))*.3;c=curves(rgb,mask);p=pattern(rgb,mask,c);r=reconstruct(rgb,mask,z.astype(np.float32),c,p)
        self.assertTrue(np.isfinite(r['albedo']).all());self.assertTrue(np.isfinite(r['normal']).all());self.assertTrue(np.allclose(np.linalg.norm(r['normal'],axis=-1),1,atol=1e-5));self.assertTrue(np.all(r['z'][~mask]==0))
if __name__=='__main__':unittest.main()
