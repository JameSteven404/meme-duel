import json, os, sys, tempfile, unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).parent))
import find, store
from test_store import picture


class Find(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dir = Path(self.tmp.name)
        os.environ.update(MEME_INBOX=str(self.dir / 'inbox'), MEME_STORE=str(self.dir / 'kho'))

    def tearDown(self):
        del os.environ['MEME_INBOX'], os.environ['MEME_STORE']
        self.tmp.cleanup()

    def test_giphy_keeps_only_family_ratings(self):
        gif = lambda i, r: rf'{{\"type\":\"gif\",\"id\":\"{i}\",\"username\":\"u\",\"title\":\"T\",\"rating\":\"{r}\"}}'
        rows = find.read_giphy('x' + gif('Aa1', 'g') + gif('Bb2', 'r') + gif('Cc3', 'pg-13'))
        self.assertEqual([r['page'] for r in rows], ['https://giphy.com/gifs/Aa1'])
        self.assertEqual(rows[0]['author'], 'u')

    def test_imgflip_takes_the_full_picture(self):
        page = '<div class="mt-box"><h3><a title="Doge &amp; Co Meme" href="/meme/Doge">D</a></h3><img src="//i.imgflip.com/4/4t0m5.jpg"></div>'
        self.assertEqual(find.read_imgflip(page)[0]['source'], 'https://i.imgflip.com/4t0m5.jpg')
        self.assertEqual(find.read_imgflip(page)[0]['title'], 'Doge & Co Meme')

    def test_tenor_takes_the_full_gif(self):
        page = '<figure><a href="/view/pop-cat-gif-1"><img src="https://media.tenor.com/_1hMqyFC4LEAAAAM/pop-cat.gif" alt="a cat"></a></figure>'
        self.assertEqual(find.read_tenor(page), [{'source': 'https://media.tenor.com/_1hMqyFC4LEAAAAC/pop-cat.gif',
                                                  'page': 'https://tenor.com/view/pop-cat-gif-1', 'author': '', 'title': 'a cat'}])

    def test_a_folder_saved_by_hand_goes_to_the_store(self):
        folder = self.dir / 'tu-tay'
        folder.mkdir()
        picture(folder / 'Đỉnh Nóc (Kịch Trần).png', 1)
        (folder / 'ghi chú.txt').write_text('x', encoding='utf8')
        with mock.patch.object(store, 'read_list', dict), mock.patch.object(store, 'write_list') as wrote, mock.patch('builtins.print') as said:
            find.drop(folder)
        row = wrote.call_args[0][0]['dinh-noc-kich-tran']
        self.assertEqual((row['name'], row['source']), ('Đỉnh Nóc (Kịch Trần)', 'tay'))
        self.assertTrue(any('ghi chú.txt' in str(a) for a in said.call_args[0]))
        self.assertTrue((folder / 'Đỉnh Nóc (Kịch Trần).png').exists())

    def test_only_listed_sites_over_https(self):
        for url in ('http://i.giphy.com/a', 'https://i.giphy.com.evil.net/a', 'https://evil@127.0.0.1/a', 'file:///c:/a', 'https://i.giphy.com:8443/a'):
            self.assertFalse(find.allowed(url), url)
        self.assertTrue(find.allowed('https://i.giphy.com/media/a/giphy.gif'))

    def test_one_bad_meme_does_not_stop_the_batch(self):
        def one(item):
            if item['id'] == 'hong':
                raise RuntimeError('chữ lạ')
            return {**item, 'found': [], 'notes': []}
        items = [{'id': i, 'name': i, 'queries': ['q'], 'flags': []} for i in ('a', 'hong', 'b')]
        with mock.patch.object(find, 'search', one):
            rows = [find.safely(i) for i in items]
        self.assertEqual([r['id'] for r in rows], ['a', 'hong', 'b'])
        self.assertIn('chữ lạ', rows[1]['notes'][0])

    def test_odd_letters_from_youtube_are_read(self):
        out = b'ID\tK\xeanh\tT\xf9\tC:/x.mp4\n'
        with mock.patch.object(find.subprocess, 'run', return_value=mock.Mock(stdout=out, stderr=b'')):
            rows, why = find.videos('q', self.dir)
        self.assertEqual((rows[0]['file'], why), ('C:/x.mp4', ''))

    def test_youtube_covers_become_still_candidates(self):
        listing = 'abc_-123XYZ\tKênh\tĐỉnh nóc\nhỏng\n'.encode()
        with mock.patch.object(find.subprocess, 'run', return_value=mock.Mock(stdout=listing, stderr=b'')):
            rows = find.covers('đỉnh nóc')
        self.assertEqual([(r['source'], r['author']) for r in rows], [('https://i.ytimg.com/vi/abc_-123XYZ/hq720.jpg', 'Kênh')])

    def test_a_busy_site_is_asked_again_after_the_wait_it_named(self):
        busy = find.urllib.error.HTTPError('u', 429, 'Too Many', {'Retry-After': '7'}, None)
        page = mock.MagicMock()
        page.read.return_value = b'ok'
        with mock.patch.object(find.web, 'open', side_effect=[busy, page]), mock.patch.object(find.time, 'sleep') as slept:
            self.assertEqual(find.get('https://commons.wikimedia.org/x'), b'ok')
        self.assertIn(mock.call(7), slept.call_args_list)

    def test_a_dropped_connection_is_tried_again_but_not_forever(self):
        drop, page = find.urllib.error.URLError('EOF occurred'), mock.MagicMock()
        page.read.return_value = b'ok'
        with mock.patch.object(find.time, 'sleep'):
            with mock.patch.object(find.web, 'open', side_effect=[drop, drop, page]):
                self.assertEqual(find.get('https://tenor.com/x'), b'ok')
            with mock.patch.object(find.web, 'open', side_effect=drop) as asked, self.assertRaises(OSError):
                find.get('https://tenor.com/x')
        self.assertEqual(asked.call_count, 3)
        with mock.patch.object(find.web, 'open', side_effect=find.urllib.error.HTTPError('u', 403, 'No', {}, None)) as asked, self.assertRaises(OSError):
            find.get('https://tenor.com/x')
        self.assertEqual(asked.call_count, 1)

    def test_search_to_sheet_to_store(self):
        a, b = picture(self.dir / 'a.png', 1), picture(self.dir / 'b.gif', 9, (300, 300), 5)
        box = '<div class="mt-box"><a title="T" href="/meme/T"></a><img src="//i.imgflip.com/4/{}">'
        web = {'tenor.com/search': b'', 'giphy.com/search': b'', 'imgflip.com/memesearch': (box.format('a.jpg') + box.format('same.jpg') + box.format('b.jpg')).encode(),
               'commons': b'{}', 'i.imgflip.com/a.jpg': Path(a).read_bytes(), 'i.imgflip.com/same.jpg': Path(a).read_bytes(), 'i.imgflip.com/b.jpg': Path(b).read_bytes()}
        (self.dir / 'd.tsv').write_text('meo\tMèo\tcat\t\n', encoding='utf8')
        items = find.read_items(self.dir / 'd.tsv')
        with mock.patch.object(find, 'get', lambda url, limit=0: next(v for k, v in web.items() if k in url)):
            row = find.search(items[0])
        self.assertEqual([r['source'][-5:] for r in row['found']], ['a.jpg', 'b.jpg'])
        find.sheet([row], self.dir / 's.jpg')
        self.assertGreater((self.dir / 's.jpg').stat().st_size, 3000)
        (self.dir / 'c.txt').write_text('meo 2\nmeo 9\nkhac -\n', encoding='utf8')
        with mock.patch.object(store, 'read_list', dict), mock.patch.object(store, 'write_list') as wrote, mock.patch('builtins.print') as said:
            find.take(self.dir / 'c.txt')
        self.assertTrue(wrote.call_args[0][0]['meo']['moving'])
        self.assertIn('meo: không có số này trên tấm chọn', said.call_args[0])


if __name__ == '__main__':
    unittest.main()
