"""Phép đo dùng kho tạm, cùng mẫu và đủ bốn thế ghế."""
import csv
import io
import json
import os
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import patch

import draw_options as draw
import draw_report as report


class DrawOptionsTests(unittest.TestCase):
    def test_only_26_activations_change(self):
        self.assertEqual(len(set(draw.free)), 26)
        for once, clan in draw.plans.values():
            rows = [json.loads(line) for line in draw.variant(once, clan).splitlines()]
            for r in rows:
                if r['code'] not in draw.free:
                    continue
                fx, = r['fx']
                if once:
                    self.assertEqual(fx.pop('limit'), {'activate': 1})
                if clan:
                    of = {'side': 'mine', 'class': 'monster', 'face': 'up'}
                    if r['theme'] != draw.neutral:
                        of['theme'] = r['theme']
                    self.assertEqual(fx.pop('if'), [{'have': {'of': of}}])
            self.assertEqual(rows, draw.rows)

    def test_controls(self):
        samples = dict(line.split('=', 1) for line in draw.decks())
        old, new = (set(samples[k].split()) for k in ('ten-khac', 'ten-chu-dong'))
        self.assertEqual((len(old), len(new)), (40, 40))
        self.assertEqual(old - new, {'BD4', 'F1-12'})
        self.assertEqual(new - old, {'SV-14', 'MM-16'})
        seek = samples['tim-tron'].split()
        self.assertEqual(40, len(seek))
        self.assertTrue(set(draw.pieces.split()) <= set(seek))
        self.assertTrue(set(draw.free).isdisjoint(seek))

    def test_separate_process_and_pool_per_variant(self):
        args = SimpleNamespace(study='burn', seed=0, openings=1, rounds=1, jobs=1, level=1)
        pools = []

        def invoke(command, **kwargs):
            self.assertIn('--ignored', command)
            pool = Path(kwargs['env']['MEME_POOL'])
            self.assertTrue(pool.is_file())
            pools.append(pool)
            return SimpleNamespace(returncode=0)

        with TemporaryDirectory() as t, patch.dict(os.environ, MEME_POOL='stale'), \
                patch.object(draw, 'test_exe', return_value='probe') as build, \
                patch.object(draw.subprocess, 'run', invoke), patch.object(report, 'report'):
            draw.run(args, Path(t), Path(t))
            self.assertEqual(4, len(set(pools)))
            self.assertEqual(os.environ['MEME_POOL'], 'stale')
            self.assertNotIn('MEME_POOL', build.call_args.args[0])

    def test_matched_pairs(self):
        keys = list(report.schedule(3, 7, 2))
        self.assertEqual(keys[:3], [(7, 0, 1), (8, 0, 2), (9, 1, 2)])
        self.assertEqual(keys[-1], (12, 1, 2))
        games = [dict(swap=s, first=f, reason='lp', winner=int(s))
                 for s in (False, True) for f in (0, 1)]
        a = [*keys[0], games]
        b = [*keys[0], [g | {'winner': -1} for g in games]]
        paired = report.match(keys[0], a, b)
        for side, delta in [(0, -50), (1, 50), (None, 0)]:
            group = report.Score()
            group.add((0, 1), paired, side)
            self.assertEqual(group.row('a')['delta_pp'], delta)
        with self.assertRaises(ValueError):
            report.match(keys[1], a, b)
        with self.assertRaises(ValueError):
            report.match(keys[0], a, [*keys[0], games[::-1]])
        self.assertIsNone(report.paired_se([[0], [1]]))
        self.assertAlmostEqual(.5, report.paired_se([[1, -1], [0, 0]]))

    def test_control_may_change_only_with_imagined_hands(self):
        a = dict(activated=[[], []], moves=[1])
        b = dict(activated=[[], []], moves=[0])
        key = (20261269, 1, 6)
        for level in (1, 2, 3):
            report.check_control(level, key, [(a, a)])
            with self.assertRaises(ValueError):
                report.check_control(level, key, [(a, b | {'activated': [['PK2'], []]})])
            if level == 2:
                report.check_control(level, key, [(a, b)])
            else:
                with self.assertRaises(ValueError):
                    report.check_control(level, key, [(a, b)])

    def test_openings_matched_by_seed_and_response(self):
        def case(won):
            return dict(cases=1, ends={'thắng Lp' if won else 'dừng': 1}, open=0, answer=1, activations=2)

        args = SimpleNamespace(study='burn', seed=12, openings=2)
        runs = [[12, [case(b) for b in (1, 0, 1, 0)]], [13, [case(b) for b in (0, 1, 0, 1)]]]
        with TemporaryDirectory() as t, redirect_stdout(io.StringIO()):
            with self.assertRaises(ValueError):
                report.openings(args, Path(t), {'base': runs, 'both': runs[::-1]})
            report.openings(args, Path(t), {'base': runs})
            with (Path(t) / 'burn.csv').open(encoding='utf-8-sig') as f:
                row = list(csv.DictReader(f))[1]
        self.assertEqual((row['prevented'], row['helped'], row['wins']), ('1', '1', '1'))
        self.assertLess(0, report.wilson(0, 1950)[1])
        args.openings = 1
        with TemporaryDirectory() as t, redirect_stdout(io.StringIO()):
            report.openings(args, Path(t), {'base': runs[:1]})
            with (Path(t) / 'burn.csv').open(encoding='utf-8-sig') as f:
                row = next(csv.DictReader(f))
        self.assertEqual((row['wins'], row['stopped']), ('1', '0'))


if __name__ == '__main__':
    unittest.main()
