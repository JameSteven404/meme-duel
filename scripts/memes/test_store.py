import os, sys, tempfile, unittest
from argparse import Namespace
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import store


def picture(path, seed, size=(500, 500), frames=1):
    ims = []
    for f in range(frames):
        im = Image.effect_noise((9, 8), 120) if seed is None else Image.new('L', (9, 8))
        if seed is not None:
            im.putdata([(seed * 37 + i * i * (seed + 3) + f) % 256 for i in range(72)])
        ims.append(im.resize(size, Image.Resampling.NEAREST).convert('RGB'))
    ims[0].save(path, save_all=frames > 1, append_images=ims[1:], duration=80) if frames > 1 else ims[0].save(path)
    return str(path)


class Store(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dir = Path(self.tmp.name)
        os.environ['MEME_STORE'] = str(self.dir / 'kho')

    def tearDown(self):
        os.environ.pop('MEME_STORE')
        self.tmp.cleanup()

    def add(self, file, seen, id='meo', name='Mèo'):
        return store.add(Namespace(file=file, id=id, name=name, source='https://a/b.png', page='https://a', author='', sound=None, person=False), seen)

    def test_keeps_a_good_picture_and_notices_when_it_changes(self):
        row = self.add(picture(self.dir / 'a.png', 1), {})
        self.assertFalse(row['moving'])
        self.assertEqual(store.check({'meo': row}), [])
        (store.store() / row['file']).write_bytes(b'x')
        self.assertEqual(store.check({'meo': row}), ['meo: tệp đã đổi'])

    def test_a_failed_replacement_keeps_the_old_picture(self):
        row = self.add(picture(self.dir / 'a.png', 1), {})
        new = Namespace(file=picture(self.dir / 'b.png', 9), id='meo', name='Mèo', source='https://a/b.png', page='https://a',
                        author='', sound=str(self.dir / 'khong-co.wav'), person=False)
        with self.assertRaises(ValueError):
            store.add(new, {'meo': row})
        self.assertEqual(store.check({'meo': row}), [])

    def test_counts_every_frame_of_a_gif(self):
        row = self.add(picture(self.dir / 'a.gif', 1, (300, 300), 5), {})
        self.assertEqual((row['moving'], row['frames'], row['ms']), (True, 5, 400))

    def test_refuses_small_broken_and_cut_off_files(self):
        with self.assertRaisesRegex(ValueError, 'nhỏ hơn'):
            self.add(picture(self.dir / 's.png', 1, (200, 900)), {})
        (self.dir / 'b.png').write_bytes(b'<html>')
        with self.assertRaisesRegex(ValueError, 'không đọc được'):
            self.add(str(self.dir / 'b.png'), {})
        whole = Path(picture(self.dir / 'w.png', None)).read_bytes()
        (self.dir / 'c.png').write_bytes(whole[:len(whole) // 2])
        with self.assertRaisesRegex(ValueError, 'không đọc được'):
            self.add(str(self.dir / 'c.png'), {})

    def test_refuses_the_same_picture_or_name_twice(self):
        a = picture(self.dir / 'a.png', 1)
        seen = {'meo': self.add(a, {})}
        Image.open(a).resize((640, 640)).save(self.dir / 'big.jpg')
        with self.assertRaisesRegex(ValueError, 'trùng ảnh với meo'):
            self.add(str(self.dir / 'big.jpg'), seen, 'khac', 'Khác')
        with self.assertRaisesRegex(ValueError, 'trùng tên với meo'):
            self.add(picture(self.dir / 'n.png', 9), seen, 'khac', ' mèo ')
        self.assertFalse((store.store() / 'memes/khac').exists())

    def test_id_cannot_leave_the_store(self):
        with self.assertRaisesRegex(ValueError, 'id chỉ gồm'):
            self.add(picture(self.dir / 'a.png', 1), {}, '../ra-ngoai')


if __name__ == '__main__':
    unittest.main()
