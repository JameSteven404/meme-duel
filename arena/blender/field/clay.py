"""Plain clay: checks that the rig lands on the measured places."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from rig import *
s = reset()
clay = material('Clay', color=(.62, .58, .5, 1)); slab = material('Slab', color=(.8, .76, .62, 1)); floor = material('Floor', color=(.2, .24, .1, 1)); dark = material('Dark', color=(.01, .01, .02, 1))
v, f = prism(box(0, 0, 80, 60), -1, FLOOR); pierce(add('Floor', v, f, floor, both=False))
tiles(clay, slab); wall(clay); plinths(clay); pits(clay, slab, dark); mate_base(clay, slab); seam(slab); sun(s)
out = sys.argv[sys.argv.index('--') + 1]
shoot(s, out, samples=24, size=.4)
print('PLACES', {k: tuple(round(q, 1) for q in seen(*p)) for k, p in dict(own=(0, -UNIT_ROW), back=(0, -BACK_ROW), far=(0, UNIT_ROW), grave=GRAVE, main=MAIN, mate=MATE).items()})
