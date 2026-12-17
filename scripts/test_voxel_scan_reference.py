import unittest
from unittest.mock import patch
import io, hashlib, json, base64
from PIL import Image
import numpy as np
from voxel_scan_reference import *

class TestScan(unittest.TestCase):
    def fixture(self):
        low=Image.new('RGB',(48,48),(51,102,153))
        maps={k:Image.new('RGB',(2048,2048),(170,90,45)) for k in CHANNELS}
        maps['normal']=Image.new('RGB',(2048,2048),(128,128,255))
        return low,maps
    def test_endpoints(self):
        l,m=self.fixture()
        a=build(l,m,1);b=build(l,m,10)
        self.assertEqual(a['albedo'].getpixel((0,0)),(51,102,153))
        self.assertEqual(a['normal'].getpixel((0,0)),(128,128,255))
        self.assertEqual(a['height'].getpixel((0,0)),(128,128,128))
        for k in CHANNELS:self.assertEqual(b[k].tobytes(),m[k].tobytes())
    def test_levels(self):
        l,m=self.fixture()
        for i in range(1,11):
            a=build(l,m,i)
            self.assertEqual(set(a),set(CHANNELS))
            self.assertTrue(all(v.size==(SIZES[i-1],)*2 for v in a.values()))
    def test_pack(self):
        l,m=self.fixture()
        p=pack('dirt','Dirt','Terra','park_dirt',2,build(l,m,2))
        self.assertEqual(p['schema'],'studio.games.texture-pack/1')
        self.assertEqual(p['materials'][0]['id'],'CustomScanDirtN2')
        for s in p['materials'][0]['maps'].values():
            with Image.open(io.BytesIO(base64.b64decode(s))) as im:self.assertEqual(im.size,(128,128))
    def test_urls(self):
        self.assertTrue(allowed_url('https://dl.polyhaven.org/file/x'))
        for u in ['http://dl.polyhaven.org/a','https://evil.example/a','https://dl.polyhaven.org.evil.example/a','https://x@dl.polyhaven.org/a']:
            self.assertFalse(allowed_url(u))
    def test_checksum(self):
        b=io.BytesIO();Image.new('RGB',(2048,2048)).save(b,format='PNG');raw=b.getvalue()
        rec={'url':'https://dl.polyhaven.org/x','md5':hashlib.md5(raw).hexdigest(),'size':len(raw)}
        with patch('voxel_scan_reference.fetch',return_value=raw):
            im,proof=checked_image(rec);self.assertEqual(im.size,(2048,2048))
            self.assertEqual(proof['sha256'],hashlib.sha256(raw).hexdigest())
            with self.assertRaises(ValueError):checked_image(dict(rec,md5='0'*32))
    def test_provider_aliases(self):
        rec={'url':'https://dl.polyhaven.org/a'}
        tree={'Diffuse':{'2k':{'jpg':rec}},'Displacement':{'2K':{'PNG':rec}},'Rough':{'2048':{'png':rec}},'nor_gl':{'2k':{'png':rec}},'AO':{'2k':{'jpg':rec}}}
        for k in ('diff','disp','rough','nor_gl','ao'): self.assertEqual(choose(tree,k),rec)
        self.assertIsNone(choose({'nor_dx':{'2k':{'png':rec}}},'nor_gl'))
        self.assertIsNone(choose({'Diffuse':{'1k':{'jpg':rec}}},'diff'))
    def test_uint16_height_scaling(self):
        a=np.full((2048,2048),32768,dtype=np.uint16)
        b=io.BytesIO();Image.fromarray(a).save(b,format='PNG');raw=b.getvalue()
        rec={'url':'https://dl.polyhaven.org/x','md5':hashlib.md5(raw).hexdigest(),'size':len(raw)}
        with patch('voxel_scan_reference.fetch',return_value=raw):
            im,_=checked_image(rec);self.assertEqual(im.getpixel((0,0)),(128,128,128))
    def test_failure_does_not_abort_other_blocks(self):
        import tempfile
        from pathlib import Path
        with tempfile.TemporaryDirectory() as d, patch('voxel_scan_reference.acquire',side_effect=[ValueError('missing'),ValueError('second')]) as acq, patch('voxel_scan_reference.time.sleep'):
            self.assertFalse(run(Path(d),['oak_planks','dirt'],[1]))
            self.assertEqual(acq.call_count,2)
            self.assertEqual([x['status'] for x in json.loads((Path(d)/'report.json').read_text())],['failed','failed'])
    def test_high_entropy_2k_round_trip(self):
        a=np.random.default_rng(17).integers(0,256,(2048,2048,3),dtype=np.uint8)
        im=Image.fromarray(a)
        data=encode(im)
        self.assertGreater(len(data),12_000_000)
        self.assertLessEqual(len(data),24_000_000)
        with Image.open(io.BytesIO(base64.b64decode(data))) as back:
            self.assertEqual(back.tobytes(),im.tobytes())
    def test_eight_distinct_source_plans(self):
        self.assertEqual(len(ASSETS),8)
        self.assertEqual(len({v[0] for v in ASSETS.values()}),8)
        self.assertEqual(len({v[1] for v in ASSETS.values()}),8)
    def test_low_sources(self):
        for b in ASSETS:
            im,proof=low_image(b);self.assertEqual(im.size,(48,48));self.assertEqual(proof['license'],'CC0')
if __name__=='__main__':unittest.main()
