import unittest
import numpy as np
from shadow_v10 import shadow,checkpoint
from shaded_surface import shade
class Tests(unittest.TestCase):
    def test_reach_and_reversal(self):
        z=np.zeros((192,192),np.float32);z[:,95:100]=.3;m=np.ones_like(z,bool)
        a=shadow(z,m,[.8,0,.5],0);b=shadow(z,m,[-.8,0,.5],0)
        _,old,*_=shade(z,m,[.8,0,.5]);self.assertGreater(a[:,30:45].mean(),.9);self.assertLess(old[:,30:45].mean(),.01);self.assertGreater(b[:,145:160].mean(),.9)
    def test_resolution(self):
        result=[]
        for n in (96,192,384):
            z=np.zeros((n,n),np.float32);z[:,int(n*.49):int(n*.52)]=.15;m=np.ones_like(z,bool)
            result.append(float(shadow(z,m,[.8,0,.5],0).mean()))
        self.assertLess(max(result)-min(result),.025)
    def test_gate(self):
        a={'rgb':5.,'curve':.1,'shadow':.1};b={'rgb':1.,'curve':.2,'shadow':.1}
        self.assertFalse(checkpoint(a,b,list(a))['accepted']);self.assertFalse(checkpoint(a,{'rgb':1},list(a))['accepted']);self.assertTrue(checkpoint(a,a,list(a))['accepted'])
if __name__=='__main__':unittest.main()
