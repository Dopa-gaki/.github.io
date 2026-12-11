"""Offline tests; synthetic fixtures are not astronomical observations."""
import io,json,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
from urllib.parse import urlparse,parse_qs
import numpy as np
from PIL import Image
import survey_cutout_batch as m

def png(array):
    f=io.BytesIO()
    Image.fromarray(array).save(f,format="PNG")
    return f.getvalue()

class TestBatch(unittest.TestCase):
    def setUp(self):
        self.target={"id":1,"png":"rp123","name":"<test>","ra":266.4051,"dec":-28.936175,"major":100}
        y,x=np.indices((m.SIZE,m.SIZE))
        self.valid=png(((x+y)%150+10).astype(np.uint8))
    def test_geometry(self):
        self.assertEqual(list(m.candidates(self.target,False)),["vphas"])
        t=dict(self.target,ra=192.85948,dec=27.12825)
        self.assertEqual(list(m.candidates(t,False)),[])
        self.assertEqual(list(m.candidates(t,True)),["nsns"])
    def test_iphas_opt_in(self):
        # Galactic l=90, b=0: known ICRS coordinate near RA 318.0044, Dec 48.3296.
        target=dict(self.target,ra=318.0044,dec=48.3296)
        self.assertEqual(list(m.candidates(target,False,True)),["iphas"])
        self.assertNotIn("iphas",list(m.candidates(target,False)))
        self.assertEqual(list(m.candidates(self.target,False,True)),[])
        url,_=m.request_url(target,"iphas")
        self.assertEqual(parse_qs(urlparse(url).query)["hips"],["CDS/P/IPHAS/DR2/halpha"])
    def test_url(self):
        url,fov=m.request_url(self.target,"vphas")
        q=parse_qs(urlparse(url).query)
        self.assertAlmostEqual(fov,100*2.6/3600)
        self.assertEqual(q["ra"],["266.4051000"])
        self.assertEqual(q["format"],["png"])
        self.assertEqual(q["width"],["640"])
    def test_quality(self):
        self.assertEqual(m.inspect(self.valid)["opaque_fraction"],1)
        for a in [np.zeros((640,640),dtype=np.uint8),
                  np.zeros((640,640,4),dtype=np.uint8),
                  np.ones((32,32),dtype=np.uint8)]:
            with self.assertRaises(ValueError):m.inspect(png(a))
    def test_plan(self):
        with tempfile.TemporaryDirectory() as d,patch.object(m,"fetch",side_effect=AssertionError("network called")):
            r=m.process(self.target,"vphas",Path(d),True)
            self.assertEqual(r["state"],"planned")
            self.assertEqual(list(Path(d).iterdir()),[])
    def test_review(self):
        with tempfile.TemporaryDirectory() as d,patch.object(m,"fetch",return_value=self.valid):
            p=Path(d)
            r=m.process(self.target,"vphas",p)
            self.assertEqual(r["state"],"review_pending")
            self.assertTrue(r["review_required"])
            self.assertEqual((p/r["image"]).read_bytes(),self.valid)
            m.write_review(p,[r])
            self.assertIn("&lt;test&gt;",(p/"review.html").read_text())
            self.assertIn("NOT approved",(p/"review.html").read_text())
            m.write_contact_sheets(p,[r])
            with Image.open(p/"contact-01.jpg") as sheet:
                self.assertEqual(sheet.size,(960,365))
            self.assertEqual((p/r["image"]).read_bytes(),self.valid)
            m.write_contact_sheets(p,[])
            self.assertFalse((p/"contact-01.jpg").exists())
    def test_select_jobs(self):
        jobs = list(range(500))
        self.assertEqual(m.select_jobs(jobs, 100, 198, [13,18]), [13,18]+list(range(100,298)))
        for offset,limit,extras in [(100,201,[]),(100,200,[13]),(100,10,[101]),(100,10,[13,13]),(490,20,[]),(100,10,[-1])]:
            with self.assertRaises(ValueError):m.select_jobs(jobs,offset,limit,extras)
    def test_candidate_profiles(self):
        with tempfile.TemporaryDirectory() as d,patch.object(m,"fetch",return_value=self.valid):
            p=Path(d)
            r=m.process(self.target,"vphas",p)
            m.write_candidate_profiles(p,[r])
            manifest=json.loads((p/"candidate-profiles.json").read_text())
            self.assertEqual(manifest["status"],"PENDING_MANUAL_REVIEW_NOT_APPROVED")
            entry=manifest["candidates"]["1:vphas"]
            self.assertTrue(entry["review_required"])
            self.assertEqual(entry["profile"]["releases"][0]["url"],r["url"])
            self.assertEqual(entry["profile"]["releases"][0]["reviewedSha256"],r["quality"]["sha256"])
            self.assertIn("ODbL",entry["profile"]["releases"][0]["credit"])
    def test_failed(self):
        with tempfile.TemporaryDirectory() as d,patch.object(m,"fetch",side_effect=OSError("offline")):
            r=m.process(self.target,"vphas",Path(d))
            self.assertEqual(r["state"],"failed")
            self.assertEqual(list(Path(d).iterdir()),[])
if __name__=="__main__":unittest.main(verbosity=2)
