"""Three original tabletops for the default-field review. Geometry in metres.

Run in Blender background with '-- <output> <scale> <samples> <key>'.
The shared rig owns the camera, two player cutouts and the relief grid.
Only positions beyond the playable area carry colour and small objects.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paint import Graph, rgb, plain
from rig import (reset, options, say, add, material, box, ring, prism, pierce, zones,
                 sun, shoot, COLUMN, MAIN, EXTRA, LEAN, PLINTH, FLOOR, LAND)

arg = sys.argv[sys.argv.index('--') + 1:]
key = arg[3]
keys = ('keystroke', 'roast', 'mixtape')
mode = keys.index(key)
out, size, samples, _ = options(key)
scene = reset(91 + mode)
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.render.threads_mode = 'FIXED'
scene.render.threads = 4
say(key)


def surface(name, deep, light, grain=13, stretch=(1, 1, 1), metal=.08, rough=.59, bump=.018):
    def build(tree, bsdf):
        g = Graph(tree)
        tone = g.noise(grain, detail=4, rough=.59, warp=.55, stretch=stretch)
        colour = g.mix(tone, rgb(deep), rgb(light))
        g.put(bsdf.inputs['Base Color'], colour)
        bsdf.inputs['Metallic'].default_value = metal
        g.bump(bsdf, g.noise(110, detail=2, stretch=stretch), strength=.18, distance=bump)
    return material(name, build, rough=rough)


# Desktop, plate, lane, back row, imprint, metal, rim light and second enamel.
palette = (
    (0x111926, 0x263852, 0x253042, 0x44566b, 0x37485f, 0x5e718a, 0xc7a47d, 0x6bcfbf, 0xe58f5d),
    (0x2e1e20, 0x885a37, 0x182e31, 0x345353, 0x294044, 0x566e65, 0xcd995d, 0xe4b272, 0x8ab499),
    (0x211d38, 0x423657, 0x2b2843, 0x504769, 0x413b5a, 0x726787, 0xa298aa, 0xe9978f, 0x81bfcd),
)[mode]
deep, light, plate, lane, back, mark, rail, highlight, enamel = palette
wood = mode == 1
desk = surface('Desktop', deep, light, 2.3 if wood else 8,
               (.26, 5.4, 1) if wood else (1, 1, 1), rough=.71 if wood else .55)
base = surface('Lining', deep, plate, 6)
recess = plain('Shadow', 0x0e1221, .86)
under = surface('Key bed', plate, plate, 23, metal=.18)
front = surface('Main row', lane, mark, 26, metal=.05, rough=.66)
rear = surface('Support row', back, lane, 19, metal=.05, rough=.73)
print_ink = plain('Deboss', mark, .63)
metal = surface('Fasteners', rail, highlight, 19, metal=.53, rough=.36, bump=.006)
edge = plain('Rim', rail, .4, .39)
first = plain('First enamel', highlight, .49, .1, .07)
other = plain('Second enamel', enamel, .48, .09)
cream = plain('Ivory', 0xe1d7bc, .47)
ink = plain('Black coffee', 0x151421, .72)
rim = surface('Case', deep, mark, 15, metal=.46, rough=.49, bump=.01)
rubber = surface('Gasket', 0x121220, 0x211f2c, 63, metal=.04, rough=.7)


def path(x, y, points, twist=0):
    c, d = math.cos(twist), math.sin(twist)
    return [(x + u*c - v*d, y + u*d + v*c) for u, v in points]


def rounded(w, h, r, n=4):
    r = min(r, min(w, h) * .499)
    return [(x*(w/2-r) + r*math.cos(math.pi*(a+j/n)*.5),
             y*(h/2-r) + r*math.sin(math.pi*(a+j/n)*.5))
            for a, (x, y) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1)))
            for j in range(n+1)]


def shape(name, loop, low, high, mat, bevel=0, inset=0, paired=True):
    # The rig leaves these world-space blocks at the specified height.
    verts, faces = prism(loop, low, high, inset)
    return add('Wall.' + name, verts, faces, mat, both=paired, bevel=bevel, segments=3)


def pad(x, y, w, h, z, thick, mat, r=.03, bevel=.007, turn=0, inset=0, paired=True):
    points = path(x, y, rounded(w, h, r), turn) if r > 0 else box(x, y, w, h, turn)
    return shape('Pad', points, z-thick, z, mat, bevel, inset, paired)


def disk(x, y, r, z, thick, mat, bevel=.006, paired=True):
    return shape('Disc', ring(x, y, r, r, 48), z-thick, z, mat, bevel, paired=paired)


def hollow(name, x, y, profile, mat, n=64, paired=True):
    vertices = [(x + r*math.cos(i*math.tau/n), y + r*math.sin(i*math.tau/n), z)
                for r, z in profile for i in range(n)]
    faces = []
    for j in range(len(profile)-1):
        a = j*n
        faces += [(a+i, a+(i+1)%n, a+n+(i+1)%n, a+n+i) for i in range(n)]
    return add('Wall.'+name, vertices, faces, mat, both=paired, smooth=True)


def stripe(a, b, z, width, mat, paired=True):
    x, y = a
    u, v = b
    pad((x+u)/2, (y+v)/2, math.hypot(u-x,v-y), width, z, .008, mat,
        width*.49, 0, math.atan2(v-y,u-x), paired=paired)


def symbol(x, y, z, grid, step, mat, turn=0, paired=True):
    # Orthogonal outlines, built from short strips of enamel. No typeface,
    # raster icons or textures from an external game.
    verts, faces = [], []
    for j, row in enumerate(grid):
        start = 0
        for end, char in enumerate(row + ' '):
            if char != '#':
                if end > start:
                    px, py = (start+end-len(row))*.5*step, ((len(grid)-1)*.5-j)*step
                    loop = path(x, y, box(px, py, (end-start)*step, .994*step), turn)
                    v, f = prism(loop, z-.006, z)
                    k = len(verts)
                    faces += [tuple(k+t for t in face) for face in f]
                    verts += v
                start = end + 1
    if verts:
        add('Wall.Enamel', verts, faces, mat, both=paired)


HEART = (' ## ## ', '#######', '#######', ' ##### ', '  ###  ', '   #   ')
CAT = ('#       #', '##     ##', '#########', '#       #', '# #   # #', '#   #   #', ' ####### ')
FACE = ('#         #', '#         #', '   #   #   ', '    ###    ')
GRIN = ('#### ####', ' ### ### ', '  #   #  ', '         ', '  #####  ')
PAW = ('  # #  ', '# # # #', '#     #', '  ###  ', ' ##### ', ' ## ## ')
CROWN = ('#  #  #', '## # ##', '#######', ' ##### ', ' ##### ')
CROSS = ('  ##  ', '  ##  ', '######', '######', '  ##  ', '  ##  ')


def slots():
    # Cards stay on a single plane, with an engraved mark under an empty slot.
    board = shape('Mat', box(0, 0, 12.36, 9.34, 0, .2), -.41, FLOOR, base, .025, paired=False)
    pierce(board)
    for kind, x, y, pw, ph, sw, sh in [*zones(), ('duo', COLUMN, 0, 1.56, 1.62, 1.20, 1.23)]:
        pad(x, y, pw-.032, ph-.028, -.061, .115, under, .09, .015)
        if kind == 'field':
            sw, sh = .92, 1.12
        elif kind == 'back':
            sw, sh = 1.20, 1.05
        else:
            sw, sh = 1.28, 1.27
        r = (.11, .19, .075)[mode]
        if kind == 'duo':
            r = .285
        pad(x, y, sw+.077, sh+.077, -.044, .038, recess, r+.02, .008)
        pad(x, y, sw+.036, sh+.036, -.022, .031, print_ink, r, .006)
        pad(x, y, sw, sh, -.003, .029, rear if kind=='back' else front, r, .008)
        if kind == 'duo':
            for dx in (-.089, .089):
                pad(x+dx, y, .265, .265, .001 if dx<0 else .002, .006, print_ink, .04, 0, math.pi/4)
        elif kind == 'unit':
            for dx in (-.092, .092):
                pad(x+dx, y+.035, .049, .11, .001, .006, print_ink, .021, 0)
            stripe((x-.065,y-.058), (x+.065,y-.058), .001, .023, print_ink)
        elif kind == 'field':
            symbol(x, y, .001, PAW, .044, print_ink)
        else:
            for dx in (-.062, .062):
                stripe((x+dx-.048,y-.085), (x+dx+.048,y+.085), .001, .035, print_ink)
    # Real, chamfered stack supports, aligned to each deck rotation.
    for at, side in ((MAIN, 1), (EXTRA, -1)):
        for w, h, z, thick, colour in ((1.42, 2.01, PLINTH-.072, .55, rubber),
                                         (1.37, 1.96, PLINTH-.048, .04, edge),
                                         (1.34, 1.93, PLINTH, .06, under)):
            pad(at.x, at.y, w, h, z, thick, colour, .12, .013, side*LEAN)
    for start, stop in ((-COLUMN+.803, COLUMN-.803), (COLUMN+.803, 5.80)):
        both = start > 0
        pad((start+stop)/2, 0, stop-start, .118, -.034, .103, rim, .035, .008, paired=both)
        pad((start+stop)/2, 0, stop-start-.12, .028, -.022, .015, edge, .011, .003, paired=both)
    disk(0, 0, .161, .004, .14, rim, .008, False)
    disk(0, 0, .098, .011, .012, metal, .004, False)
    disk(0, 0, .057, .016, .007, base, .001, False)


def desks():
    # One mitred surface around the tray. No coincident rectangles at the corners.
    outer = box(0, 0, 27.04, 20.7)
    inner = box(0, 0, 11.76, 8.78)
    add('Wall.Desktop', [(x, y, LAND) for x, y in outer+inner],
        [(i, (i+1)%4, (i+1)%4+4, i+4) for i in range(4)], desk, both=False)
    # Fill the last few millimetres beneath each raised lip at a grazing angle.
    pad(0, -4.37, 11.98, .32, -.015, .54, rubber, .06, .014)
    for sign in (-1, 1):
        x = sign*6.01
        pad(x, -2.18, .48, 4.35, .257, .62, rubber, .083, .022)
        pad(x, -2.18, .382, 4.29, .29, .08, metal if wood else rim, .059, .013)
        pad(x, -2.18, .312, 4.22, .31, .04, base, .05, .009)
        for y in (-.18, -4.16):
            disk(x,y,.063,.331,.026,metal)
            pad(x,y,.085,.016,.336,.006,recess,.008,.001,sign*.7)
    pad(0, -4.54, 8.54, .50, .258, .61, rubber, .103, .038)
    pad(0, -4.54, 8.42, .4, .29, .06, rim, .082, .014)
    for sign in (-1, 1):
        pad(sign*2.13,-4.54,3.62,.048,.30,.014,edge,.02,.004)
    symbol(0,-4.54,.307,HEART,.043,first)

def keycap(x, y, width, deep, z, turn, color, grid, symbolmat, size=.075):
    pad(x,y,width,deep,z+.113,.115,rubber,.11,.012,turn)
    pad(x,y,width-.05,deep-.05,z+.297,.217,color,.12,.038,turn,.11)
    pad(x,y,width-.195,deep-.195,z+.316,.034,color,.11,.016,turn)
    symbol(x,y,z+.325,grid,size,symbolmat,turn)


def arc(x,y,r,a,b,z,stroke,mat,n=40):
    v, f = [], []
    for i in range(n+1):
        t = a+(b-a)*i/n
        for j in range(10):
            p = j*math.tau/10
            q = r+stroke*math.cos(p)
            v.append((x+q*math.cos(t),y+q*math.sin(t),z+stroke*math.sin(p)))
        if i:
            for j in range(10):
                k = (i-1)*10
                f.append((k+j,k+(j+1)%10,k+10+(j+1)%10,k+10+j))
    add('Wall.Wire',v,f,mat,smooth=True)


def keystroke():
    # A low-profile, three-key macro pad and a loose ivory novelty key.
    # The deck lanes are separated by a single slim light pipe.
    for sign in (-1,1):
        for k in range(4):
            pad(sign*6.01,-.77-.93*k,.052,.68,.327,.021,first if k==0 else rim,.025,.007)
    x,y,tw=7.27,-2.47,-.24
    pad(x,y,1.97,2.02,.34,.15,rubber,.24,.04,tw)
    pad(x,y,1.89,1.94,.375,.10,metal,.2,.027,tw)
    pad(x,y,1.80,1.84,.425,.10,under,.185,.025,tw)
    for (at,bh,bw,mat,grid,label,step) in (
        ((0,.436),.78,1.59,first,GRIN,ink,.079),
        ((-.414,-.392),.78,.763,rim,CROSS,cream,.054),
        ((.414,-.392),.78,.763,other,HEART,ink,.061)):
        u,v=path(x,y,[at],tw)[0]
        keycap(u,v,bw,bh,.414,tw,mat,grid,label,step)
    # Coiled jacket and metal sleeve. Both descend below the companion.
    x,y=7.76,-.78
    for col,r,z in ((rubber,.067,.293),(rim,.039,.329)):
        arc(x,y,.53,-.49,2.96,z,r,col)
    # A loose plug, aligned with the last tangent of the coiled lead.
    pad(8.176,-1.122,.163,.26,.362,.154,rim,.038,.012,-.49)
    pad(8.09,-1.281,.129,.127,.337,.085,edge,.017,.005,-.49)
    pad(8.218,-1.048,.17,.055,.365,.155,metal,.022,.005,-.49)
    pad(7.27,-.837,.185,.46,.351,.19,rim,.045,.024,-.27)
    pad(7.308,-.694,.194,.103,.364,.196,metal,.029,.015,-.27)
    for j in range(4):
        pad(7.208-j*.018,-1.012-j*.066,.144,.033,.355,.133,rubber,.015,.009,-.27)
    pad(7.093,-1.325,.139,.265,.335,.133,rubber,.024,.01,-.27)
    keycap(-7.32,-3.51,1.21,1.25,LAND,.26,cream,CAT,ink,.081)
    keycap(-6.61,-4.59,.89,.89,LAND,-.08,other,FACE,ink,.043)
    for x in (6.67,6.99,7.31):
        pad(x,-4.13,.23,.08,.222,.023,first if x<6.9 else rim,.04,.006)
    # A recessed row of indicators, with the hot light at one end only.
    for j in range(10):
        pad(-4.02+j*.286,-5.39,.17,.063,.224,.032,rim if j>1 else first,.03,.004)


def roast():
    # Stitched felt, a coffee with a sleepy foam face and a biscuit with a paw.
    china = surface('Porcelain',0xd6c5ab,0xf4e5c5,18,metal=.04,rough=.27,bump=.003)
    cocoa = plain('Coffee',0x6c3722,.26)
    foam = plain('Foam',0xd69858,.63)
    cookie = surface('Biscuit',0x844227,0xe3a863,13,rough=.87,bump=.041)
    green = plain('Sage',0x536d61,.43)
    for sign in (-1,1):
        for i in range(19):
            pad(sign*6.012,-.37-i*.196,.034,.115,.321,.014,edge,.015,.003)
        for i in range(19):
            pad(sign*(.42+i*.194),-4.54,.103,.022,.307,.007,cream,.009,.002)
    x,y=7.26,-2.39
    disk(x,y,.965,.266,.081,rubber,.017)
    hollow('Saucer',x,y,[(.008,.255),(.68,.255),(.938,.314),(.947,.349),(.918,.369),(.661,.306),(.008,.306)],green)
    arc(x,y,.824,0,math.tau,.354,.009,metal,64)
    arc(x+.647,y,.288,-math.pi*.57,math.pi*.57,.644,.086,china)
    hollow('Cup',x,y,[(.001,.307),(.412,.307),(.487,.363),(.604,.597),(.65,.963),(.637,1.003),(.59,1.004),(.578,.949),(.505,.515),(.001,.41)],china,72)
    disk(x,y,.58,.94,.034,cocoa,.006)
    disk(x,y,.546,.946,.015,foam,.004)
    # A milk cat, from a little above, with an asymmetric wry smile.
    shape('Milk',path(x,y,[(-.343,.091),(-.365,.349),(-.11,.237),(.117,.237),(.367,.349),(.34,.055),(.36,-.081),(.292,-.23),(.108,-.31),(-.085,-.308),(-.295,-.249),(-.36,-.087)]),.941,.954,china,.003)
    for i in (-1,1):
        pad(x+i*.162,y+.022,.099,.036,.961,.013,cocoa,.016,.002,i*.11)
        for j in range(2):
            pad(x+i*.32,y-.075-j*.058,.117,.016,.962,.009,cocoa,.007,.001,i*(.22-j*.42))
        arc(x+i*.047,y-.052,.048,math.pi,math.tau,.964,.009,cocoa,12)
    disk(x,y-.029,.032,.963,.013,cocoa,.001)
    for side in (-1,1):
        for j in range(4):
            theta=(side*.26+j*.061)
            disk(x+.474*math.cos(theta),y+.474*math.sin(theta),.013,.958,.016,china,.001)
    x,y=-7.27,-3.61
    pad(x,y,1.56,1.7,.227,.033,green,.12,.007,-.26)
    pad(x-.11,y+.06,1.49,1.53,.244,.026,cream,.09,.006,-.13)
    for j in range(12):
        a=j*math.tau/12
        disk(x+.474*math.cos(a),y+.474*math.sin(a),.145,.427,.166,cookie,.035)
    disk(x,y,.537,.446,.194,cookie,.019)
    for dx,dy in ((-.254,.067),(-.101,.224),(.106,.222),(.254,.071)):
        disk(x+dx,y+dy,.081,.482,.05,cocoa,.016)
    disk(x,y-.115,.158,.495,.067,cocoa,.021)
    for side in (-1,1):
        disk(x+side*.102,y-.171,.112,.482,.047,cocoa,.016)
    for dx,dy,r in ((.69,.36,.06),(.82,.26,.031),(.59,.63,.048),(-.68,.58,.041)):
        disk(x+dx,y+dy,r,.297,.063,cookie,.017)
    # Two quiet scoring pegs, turned in brass.
    for j in range(2):
        x,y=6.78+.46*j,-3.89-j*.14
        disk(x,y,.167,.307,.112,metal,.027)
        disk(x,y,.113,.321,.023,green,.011)


def mixtape():
    # Side rails like two faders, a pocket player and a loose tape.
    slate = plain('Cassette body',0x444460,.39,.28)
    pink = plain('Punch',0xca7468,.48)
    indigo = plain('Shell',0x212343,.51)
    for sign in (-1,1):
        pad(sign*6.01,-2.16,.057,3.41,.32,.024,recess,.028,.005)
        for k in range(19):
            pad(sign*6.11,-.53-.18*k,.083 if k%4==0 else .052,.019,.322,.016,print_ink,.006,.002)
        pad(sign*6.01,-1.4-sign*.77,.266,.307,.417,.122,rim,.031,.022)
        pad(sign*6.01,-1.4-sign*.77,.212,.055,.436,.029,first if sign>0 else other,.021,.006)
    x,y=7.30,-2.38
    pad(x,y,1.83,2.09,.358,.171,rubber,.27,.045)
    pad(x,y,1.76,2,.483,.247,slate,.24,.055)
    pad(x,y+.32,1.44,.996,.512,.07,indigo,.145,.026)
    pad(x,y+.32,1.285,.816,.525,.043,recess,.119,.012)
    symbol(x,y+.32,.54,CAT,.087,other)
    disk(x+.441,y-.525,.232,.546,.09,rubber)
    disk(x+.441,y-.525,.187,.612,.088,pink,.024)
    symbol(x+.441,y-.525,.621,HEART,.035,cream)
    for w,h in ((.58,.20),(.20,.58)):
        pad(x-.41,y-.521,w,h,.583,.119,ink,.033,.018)
    for j in range(4):
        pad(x+.012,y-.43-j*.06,.107,.024,.502,.033,print_ink,.011,.003)
    x,y,tw=-7.23,-3.55,.25
    pad(x,y,1.68,1.17,.32,.126,indigo,.081,.034,tw)
    pad(x,y,1.6,1.09,.348,.063,slate,.073,.029,tw)
    ax,ay=path(x,y,[(0,.123)],tw)[0]
    pad(ax,ay,1.37,.71,.372,.048,cream,.06,.012,tw)
    ax,ay=path(x,y,[(0,.314)],tw)[0]
    pad(ax,ay,1.323,.164,.392,.039,pink,.03,.008,tw)
    for off in (-.36,.36):
        u,v=path(x,y,[(off,.026)],tw)[0]
        disk(u,v,.189,.397,.046,ink)
        disk(u,v,.115,.403,.018,cream)
        disk(u,v,.075,.415,.023,indigo)
    ax,ay=path(x,y,[(0,-.34)],tw)[0]
    pad(ax,ay,.91,.22,.372,.047,indigo,.026,.006,tw)
    for k in (-1,0,1):
        x=6.98+k*.364
        for j in range(1+abs(k+2)):
            pad(x,-4.22+j*.103,.23,.071,.224,.026,pink if j==3 else slate,.012,.005)


slots()
desks()
(keystroke, roast, mixtape)[mode]()
sun(scene, strength=(2.95, 3.32, 2.97)[mode], color=(1, .925 if wood else .97, .825 if wood else 1),
    sky=(.4,.52,.64) if not wood else (.52,.47,.44), sky_strength=.55, soft=12)
say('geometry')
shoot(scene, out, samples, size)
