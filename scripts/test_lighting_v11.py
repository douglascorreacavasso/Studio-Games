import unittest
import numpy as np
from lighting_v11 import light

class Tests(unittest.TestCase):
    def test_receiver_and_reversal(self):
        z=np.zeros((96,96),np.float32); m=np.zeros_like(z,bool);m[20:76,45:50]=True;z[m]=.2
        a=light(z,m,[.8,0,.5],0,0)['receiver_shadow'];b=light(z,m,[-.8,0,.5],0,0)['receiver_shadow']
        self.assertGreater(a[30:65,30:42].mean(),.9);self.assertGreater(b[30:65,55:67].mean(),.9);self.assertEqual(a[30:65,55:67].max(),0)
        self.assertEqual(light(z,m,[.8,0,.5],0)['receiver_shadow'].max(),0)
    def test_constant_plane_with_hole(self):
        z=np.full((80,80),.2,np.float32); m=np.ones_like(z,bool);m[30:50,30:50]=False;z[~m]=999
        a=light(z,m,[.6,.2,.8]);self.assertEqual(a['shadow'].max(),0);self.assertTrue(np.allclose(a['ao'],1));self.assertEqual(a['shade'][~m].max(),0)
    def test_contact_and_softness(self):
        z=np.zeros((96,96),np.float32);m=np.ones_like(z,bool);z[:,45:51]=.15
        a=light(z,m,[.8,0,.5],0);b=light(z,m,[.8,0,.5],.15)
        self.assertLess(a['ao'][:,40:45].mean(),a['ao'][:,:20].mean());self.assertGreater(np.abs(a['shadow']-b['shadow']).mean(),.001)
        self.assertTrue(np.isfinite(b['shade']).all())
    def test_invalid_receiver(self):
        z=np.zeros((32,32),np.float32);m=np.ones_like(z,bool)
        with self.assertRaises(ValueError):light(z,m,[1,0,1],receiver=.1)
if __name__=='__main__':unittest.main()
