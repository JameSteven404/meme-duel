"""Phép thử nhanh cho bảng đọc được của bản nháp. Trình kiểm bằng Rust tự thử qua `python scripts/memes/draft.py test`."""
import unittest

from draft import render

NEW = 'popcat\tmới\tD1-046\tPopcat\tboss\tlink\t3\t2400\t0\tMèo Meme\tGIF\t\t\tMiệng há ra | ngậm lại\tRút 1 lá.'
OLD = 'banana-cat\tcó sẵn\tMM-06\tMèo Chuối Khóc\tcon\teffect\t2\t500\t600\tMèo Meme\tGIF\t\tCP31\tGIF nhưng lá là quái cấp 2\tRút 1 lá.'
SPELL = 'two-buttons\tmới\tD1-057\tHai Nút Bấm\t-\tquick\t0\t0\t0\tTrung lập\ttĩnh\t\t\tChọn một trong hai\tChọn một.'


class Render(unittest.TestCase):
    def test_new_and_existing_cards_go_to_their_own_tables(self):
        page = render('\n'.join([NEW, OLD, SPELL]), 'dot-1.thiet-ke.jsonl')
        self.assertIn('## Lá mới (2)', page)
        self.assertIn('## Meme đã có lá trong kho (1)', page)
        self.assertIn('| Mèo Meme | Popcat `D1-046` | boss | link | 3 | 2400/0 | GIF | Rút 1 lá. | Miệng há ra \\| ngậm lại |', page)
        self.assertIn('| banana-cat | Mèo Chuối Khóc `MM-06` | con | effect | Mèo Meme | GIF | CP31 | GIF nhưng lá là quái cấp 2 |', page)

    def test_spells_show_no_level_or_stats(self):
        page = render(SPELL, 'x.jsonl')
        self.assertIn('| Trung lập | Hai Nút Bấm `D1-057` | - | quick |   |   | tĩnh | Chọn một. | Chọn một trong hai |', page)


if __name__ == '__main__':
    unittest.main()
