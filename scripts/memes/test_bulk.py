import io, json, os, sys, tempfile, unittest
from pathlib import Path
from unittest import mock

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).parent))
import bulk


def drawing(seed=1, size=(640, 640)):
    r = np.random.default_rng(seed)
    im = Image.new('RGB', size, tuple(int(v) for v in r.integers(0, 255, 3)))
    d = ImageDraw.Draw(im)
    for _ in range(25):
        x, y, w = (int(v) for v in r.integers(20, 500, 3))
        d.rectangle((x, y, x + w // 3 + 9, y + w // 4 + 9), fill=tuple(int(v) for v in r.integers(0, 255, 3)))
    return im


class Bulk(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dir = Path(self.tmp.name)
        os.environ['MEME_RESERVE'] = str(self.dir)

    def tearDown(self):
        del os.environ['MEME_RESERVE']
        self.tmp.cleanup()

    def why(self, im):
        im.save(self.dir / 'x.png')
        try:
            bulk.judge(self.dir / 'x.png')
        except ValueError as e:
            return str(e)

    def test_quality(self):
        im = drawing()
        self.assertIsNone(self.why(im))
        self.assertEqual(self.why(im.filter(ImageFilter.GaussianBlur(12))), 'mờ')
        noisy = np.asarray(im, float) + np.random.default_rng(2).normal(0, 45, (640, 640, 3))
        self.assertEqual(self.why(Image.fromarray(noisy.clip(0, 255).astype('uint8'))), 'nhiễu')
        self.assertEqual(self.why(drawing(size=(450, 450))), 'nhỏ')

    def test_get_skips_twins_and_resumes(self):
        art = {}
        for k in range(3):
            b = io.BytesIO()
            drawing(k).save(b, 'PNG')
            art[f'https://i.imgflip.com/{k}.png'] = b.getvalue()
        art['https://i.imgflip.com/9.png'] = art['https://i.imgflip.com/0.png']
        listing = self.dir / 'l.tsv'
        listing.write_text('a\tx\n', encoding='utf8')
        found = [{'source': u, 'page': u, 'author': '', 'title': ''} for u in art]
        with mock.patch.object(bulk.find, 'pages', lambda q, s: [('imgflip', lambda t: found, 'p', 3)]), \
             mock.patch.object(bulk.find, 'get', lambda u, m=0: art.get(u, b'')), mock.patch('builtins.print'):
            bulk.get(listing, 2)
            self.assertEqual(len(bulk.rows()), 2)
            bulk.get(listing, 10)
            self.assertEqual([r['id'] for r in bulk.rows()], [1, 2, 3])
            bulk.reject({2})
        self.assertTrue((self.dir / 'loai/00002.png').exists())


if __name__ == '__main__':
    unittest.main()
