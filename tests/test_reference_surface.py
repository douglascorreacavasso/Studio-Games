import unittest,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
import numpy as np
from reference_surface import synthesize,render

class ReferenceSurface(unittest.TestCase):
    def test_depth_and_maps(self):
        y,x=np.indices((256,256));g=np.uint8(100+45*np.sin(x/6)+25*np.cos(y/9))
        obs={'patch':np.repeat(g[:,:,None],3,axis=2)}
        pat={k:{'period_px':None,'confidence':0} for k in ['horizontal','vertical']}
        m=synthesize(obs,pat,'stone',256)
        self.assertEqual(m['albedo'].shape,(256,256,3))
        self.assertTrue(np.isfinite(m['normal']).all())
        a,z=render(m,128);b,w=render(m,128,displacement=0)
        mask=np.isfinite(z)&np.isfinite(w)
        self.assertGreater(np.mean(abs(z[mask]-w[mask])),0)
        self.assertGreater(np.mean(abs(a.astype(float)-b.astype(float))),0)
        self.assertFalse(np.array_equal(a,render(m,128,rotation=.7)[0]))
