import unittest
import numpy as np
from shape_v12 import disk,column,polygon
from pattern_v12 import details,emission
from light_evidence_v12 import estimate_light,contact_shadow
class V12(unittest.TestCase):
    def test_disk_ignores_brightness(self):
        theta=np.linspace(0,2*np.pi,16,endpoint=False);pts=np.column_stack([.5+.3*np.cos(theta),.5+.43*np.sin(theta)])
        m,z,r,meta=disk((100,100),pts);self.assertGreater(meta['tilt_deg'],35);self.assertTrue(m[50,25]);self.assertTrue(m[50,75]);self.assertTrue(np.isfinite(z).all())
    def test_column_dark_face(self):
        p=[(.1,.1),(.9,.1),(.9,.9),(.1,.9)];m,z=column((100,50),p);self.assertTrue(m[50,7]);self.assertTrue(m[80,42]);self.assertFalse(m[0,0])
    def test_emission_isolated_no_solid(self):
        rgb=np.zeros((80,80,3),np.uint8);rgb[12,14]=[255,200,40];rgb[41,41]=[255,200,40];solid=np.zeros((80,80),bool);solid[35:50,35:50]=True
        a=emission(rgb,solid,np.ones_like(solid));self.assertGreater(a[12,14],.5);self.assertEqual(a[41,41],0);self.assertEqual(a[0,0],0)
    def test_light_candidate_and_unknown(self):
        y,x=np.indices((96,96));xx=(x-48)/43;yy=(48-y)/43;r=xx**2+yy**2;m=r<.8;n=np.stack([xx,yy,np.sqrt(np.maximum(0,1-r))],-1);l=np.array([.7,0,.75]);l/=np.linalg.norm(l);rgb=np.uint8(np.clip((.2+.65*np.maximum(0,n@l))**(1/2.2)*255,0,255));rgb=np.repeat(rgb[...,None],3,axis=2);a=estimate_light(rgb,m,n);self.assertEqual(a['status'],'candidate');self.assertGreater(a['direction'][0],.5);self.assertEqual(estimate_light(np.full_like(rgb,100),m,n)['status'],'ambiguous')
    def test_contact_reversal(self):
        m=np.zeros((100,100),bool);m[20:80,35:65]=True;a=contact_shadow(m,[1,0,1]);b=contact_shadow(m,[-1,0,1]);self.assertGreater(a[:,:35].sum(),a[:,65:].sum());self.assertGreater(b[:,65:].sum(),b[:,:35].sum());self.assertEqual(a[m].max(),0)
if __name__=='__main__':unittest.main()
