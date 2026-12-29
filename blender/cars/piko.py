# Piko 16: 1986, küçük kutu hatchback. Dik arka, geniş cam alanı, iri dikdörtgen farlar, siyah plastik tamponlar.
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..'))
from arac import *

c = Car('piko', 1.82, -1.81, 1.10, -1.21, .30, .676)
top = curve([(-1.81, .905), (-1.2, .915), (.7, .885), (1.35, .835), (1.82, .752)], .9)
H = lambda x, z: top(x) + .020 * (1 - (z / .78) ** 2) - (.010 * smooth((abs(z) - .24) / .03) * smooth((.46 - abs(z)) / .03) * smooth((x - .85) / .08) * smooth((1.68 - x) / .08) if x > .8 else 0)   # kaputta iki sığ çöküntü
half = curve([(-1.81, .745), (-1.5, .772), (-1.0, .780), (.8, .780), (1.45, .768), (1.82, .728)])
arch = lambda x, y: sum(.026 * smooth(1 - max(0, math.hypot(x - q, y - .30) - .350) / .085) for q in (1.10, -1.21)) * smooth((y - .15) / .2)
ys = lambda x: top(x) - .032
def body(nose, tail, y0=.190, inn=.030):
    return Shell(half, [(y0, inn, False), (.31, .008, False), (.500, .004, True), (.512, .012, True), (.655, .0, True), (.668, .008, True), (ys, .030, False)], nose, tail, H, corner=(.26, .22), sq=(8, 9), r=.032, extra=arch, cols=(34, 9, 9), rows=2, top=6, arc=3)
NOSE = [(.19, 1.765), (.30, 1.800), (.49, 1.800), (.52, 1.772), (.72, 1.752), (.80, 1.735)]; TAIL = [(.19, -1.745), (.30, -1.800), (.49, -1.800), (.52, -1.775), (.70, -1.778), (.92, -1.760)]
S = body(curve(NOSE, .3), curve(TAIL, .3)); b = c.body; S.build(b); c.keep_source(b); P = lambda f: f.material_index == 0
# kabin: ince direkler, neredeyse dik arka
roof = lambda x, z: 1.440 - .040 * ((x + .68) / .85) ** 2 - .022 * (z / .6) ** 2
belt = lambda x: H(x, .66) - .010
G = Shell(.728, [(belt, .0, False), (lambda x: 1.15, .045, False), (lambda x: 1.392, .118, False)], [(.880, .860), (1.05, .625), (1.22, .395), (1.392, .165)], [(.90, -1.742), (1.10, -1.690), (1.392, -1.555)], roof, corner=(.26, .18), sq=(6, 8), r=.030, cols=(20, 8, 8), rows=3, top=5, arc=3)
cab = Part('kabin'); G.build(cab)
c.window(SIDE, rounded([(-.520, .952), (.520, .932), (.090, 1.322), (-.520, 1.340)], [.02, .03, .04, .02]), cab, seal=.018)
c.window(SIDE, rounded([(-1.500, .968), (-.600, .954), (-.600, 1.340), (-1.400, 1.330)], [.05, .02, .02, .05]), cab, seal=.018)
c.window(FRONT(), rounded([(-.2, .925), (.655, .925), (.572, 1.352), (-.2, 1.366)], [0, .05, .05, 0]), cab, keep=lambda f: P(f) and f.normal.x > .35, seal=.018)
c.window(REAR(), rounded([(-.2, 1.000), (.570, 1.000), (.510, 1.335), (-.2, 1.348)], [0, .06, .06, 0]), cab, keep=lambda f: P(f) and f.normal.x < -.4, seal=.018)
c.join(cab); c.arches(b, flat=.10)
c.panel(1, SIDE, rounded([(-.58, .245), (.52, .245), (.575, .32), (.585, .96), (-.58, .96)], [.02, .03, .03, 0, 0]))
c.panel(2, TOP, [(.90, -.1), (1.665, -.1), (1.665, .672), (.90, .700)], keep=lambda f: P(f) and f.calc_center_median().x > .86)
c.panel(3, REAR(), rounded([(-.1, .555), (.560, .555), (.585, .70), (.625, .97), (.560, 1.372), (-.1, 1.385)], [0, .03, 0, 0, .05, 0]))
c.panel(4, SIDE, rounded([(-1.50, .725), (-1.37, .725), (-1.37, .845), (-1.50, .845)], .015))
c.seams(); FS, RS = .506, .506
# ön yüz: gövde renginde panel, üç yatay yarık, iri köşeli far ve yanında dönen sinyal
for y in (.575, .620, .665):
    f = region(b, FRONT(), rounded([(-.05, y), (.345, y), (.345, y + .026), (-.05, y + .026)], [0, .012, .012, 0])); recess(b, f, .05, (-1, 0, 0), 'black', 'black', None, .0)
L = rounded([(.390, .553), (.622, .553), (.622, .712), (.390, .712)], .018)
f = region(b, FRONT(), L); recess(b, f, .060, (-1, 0, 0), 'reflect', 'reflect', 'cover', .012, 'black', shrink=.10, flat=.7)
c.round_lamp(b, FRONT(), .506, .633, .056, sink=.030, tilt=.0)
for u in (.424, .588): c.inlay(b, FRONT(), [(u - .003, .562), (u + .003, .562), (u + .003, .704), (u - .003, .704)], .010, 'reflect', .04)
f = region(b, FRONT(.8, 1.75), rounded([(.470, .556), (.605, .556), (.605, .709), (.470, .709)], .010)); recess(b, f, .018, (-.7, 0, -.7), 'black', 'amber', 'cover', .006, 'black')
# arka: köşede dikey stoplar, plaka tamponun üstünde
R_ = rounded([(.605, .560), (.725, .560), (.720, .845), (.632, .845)], [.012, .02, .02, .012])
f = region(b, REAR(), R_); recess(b, f, .036, (1, 0, 0), 'black', 'tail', 'cover', .007, 'black', flat=.2)
for y0, y1, m in ((.758, .834, 'amber'), (.660, .748, 'tailOn'), (.572, .650, 'rev')): c.inlay(b, REAR(), [(.624 if y0 < .75 else .640, y0), (.712, y0), (.710, y1), (.630 if y0 < .75 else .644, y1)], .010, m, .018)
f = region(b, REAR(), rounded([(-.05, .575), (.300, .575), (.300, .735), (-.05, .735)], [0, .015, .015, 0])); recess(b, f, .016, (1, 0, 0), 'black', 'black', None, .0)
b.box((.030, .022, .30), (-1.786, .765, 0), 'black', .006); b.box((.012, .012, .05), (-1.800, .762, 0), 'chrome', .003)
# siyah yan bant, kollar, ayna, silecekler, anten
for x0, x1 in ((-.565, .565), (.60, .740), (-.845, -.60)): b.box((x1 - x0 - .008, .060, .014), ((x0 + x1) / 2, .583, .784), 'black', .005)
c.handle(-.44, .800, mat='black'); c.mirror_unit(.470, .925, .705, (.10, .115, .17), 'black', .85)
for z, l in ((.18, .46), (-.36, .46)): b.box((l, .011, .015), (.828, .912, z), 'black', .003, (0, math.pi / 2 - .14, 0))
b.tube([(.06, 1.405, -.50), (-.16, 1.73, -.50)], .003, 'black', 5); b.ball(.012, (.06, 1.408, -.50), 'black', seg=8)
rx = lambda y: G.tail(y) - .010
b.box((.010, .015, .40), (rx(1.03), 1.030, .16), 'black', .003, (.10, 0, 0)); b.cyl(.016, .03, (rx(1.0), .995, 0), 'black', 'x', seg=8)
c.interior(.285, .900, -1.62, .82, .715, seat_x=-.06, dash=.525, roof=1.41)

def bump_f(k):
    n = [NOSE, [(.13, 1.785), (.18, 1.815), (.48, 1.810), (.506, 1.775), (.80, 1.735)], [(.09, 1.800), (.14, 1.850), (.34, 1.848), (.47, 1.812), (.506, 1.775), (.80, 1.735)]][k]
    sh = body(curve(n, .3), curve(TAIL, .3), [.190, .140, .100][k], [.030, .008, .0][k]); p = c.bumper(f'front{k}', sh, FS); c.cut_bumper(FS) if not k else None
    if k == 0:                                                  # boyasız siyah tampon, ince krom çizgi, asılı sis farları
        for f in p.bm.faces: f.material_index = M['black']
        c.strip(p, FRONT(), [(-.05, .425), (.74, .425), (.74, .439), (-.05, .439)], .005, 'chrome')
        c.strip(p, FRONT(), rounded([(-.05, .215), (.40, .215), (.40, .262), (-.05, .262)], [0, .01, .01, 0]), .004, 'line')
        for y in (.30,): p.box((.05, .085, .150), (1.812, y, .500), 'black', .010); p.box((.006, .064, .126), (1.838, y, .500), 'reflect', .004); p.box((.008, .036, .060), (1.840, y, .500), 'lamp', .006)
    if k == 1:
        f = region(p, FRONT(), rounded([(-.05, .175), (.40, .175), (.40, .285), (-.05, .285)], [0, .02, .02, 0])); recess(p, f, .08, (-1, 0, 0), 'black', 'mesh', None, .009, 'black')
        f = region(p, FRONT(), rounded([(-.05, .325), (.24, .325), (.24, .385), (-.05, .385)], [0, .012, .012, 0])); recess(p, f, .06, (-1, 0, 0), 'black', 'black', None, .006, 'black')
        for z in (.500, .615): recess(p, region(p, FRONT(), circle(z, .285, .052, 18)), .05, (-1, 0, 0), 'black', 'black', 'cover', .007, 'black'); c.round_lamp(p, FRONT(), z, .285, .043, sink=.020, tilt=.1)
        c.lip_along(p, sh, .115, .143, .040, 'black')
    if k == 2:
        f = region(p, FRONT(), rounded([(-.05, .150), (.500, .150), (.440, .425), (-.05, .425)], [0, .03, .06, 0])); recess(p, f, .13, (-1, 0, 0), 'black', 'mesh', None, .010, 'black')
        p.box((.03, .17, .82), (1.725, .275, 0), 'chrome', .008)
        for z in (.12, .30): p.plate([(1.845, .150, z), (1.76, .150, z), (1.76, .42, z), (1.822, .42, z)], 'black', .010, (0, 0, 1))
        f = region(p, FRONT(), rounded([(.555, .165), (.672, .175), (.660, .400), (.575, .420)], .02)); recess(p, f, .09, (-1, 0, -.1), 'black', 'black', None, .006, 'black')
        c.lip_along(p, sh, .070, .087, lambda q: .080 + .02 * smooth((q - 1) * 2), 'carbon', .985, 2.0)
        for y in (.21, .32): z = S.side(1.60, y) - .01; p.plate([(1.50, y - .01, z + .01), (1.70, y - .03, z - .03), (1.71, y - .03, z + .06), (1.52, y + .03, z + .10)], 'carbon', .007)
        p.tube([(1.86, .085, .27), (1.81, .19, .27)], .0045, 'chrome', 5)

def bump_r(k):
    n = [TAIL, [(.15, -1.780), (.20, -1.812), (.48, -1.806), (.506, -1.777), (.92, -1.760)], [(.13, -1.770), (.20, -1.842), (.46, -1.825), (.506, -1.777), (.92, -1.760)]][k]
    sh = body(curve(NOSE, .3), curve(n, .3), [.190, .155, .130][k], [.030, .008, .0][k]); p = c.bumper(f'rear{k}', sh, RS, False); c.cut_bumper(RS, False) if not k else None
    if k == 0:
        for f in p.bm.faces: f.material_index = M['black']
        c.strip(p, REAR(), [(-.05, .425), (.75, .425), (.75, .439), (-.05, .439)], .005, 'chrome'); p.box((.020, .034, .09), (-1.806, .315, .52), 'tail', .005)
    if k == 1:
        f = region(p, REAR(), rounded([(-.05, .05), (.54, .05), (.47, .275), (-.05, .275)], [0, 0, .05, 0])); recess(p, f, .09, (1, 0, 0), 'black', 'black', None, .008, 'black')
        c.strip(p, REAR(), rounded([(.54, .345), (.69, .345), (.69, .375), (.54, .375)], .006), .005, 'tail'); c.strip(p, REAR(), [(-.05, .425), (.75, .425), (.75, .452), (-.05, .452)], .008, 'black')
    if k == 2:
        f = region(p, REAR(), rounded([(-.05, .03), (.62, .03), (.54, .335), (-.05, .335)], [0, 0, .06, 0])); recess(p, f, .15, (1, 0, 0), 'carbon', 'black', None, .010, 'carbon')
        for z in (.0, .19, .37, .50): p.plate([(-1.885, .10, z), (-1.60, .11, z), (-1.62, .305, z), (-1.82, .275, z)], 'carbon', .009, (0, 0, 1))
        p.box((.34, .011, 1.12), (-1.73, .112, 0), 'carbon', .004, (0, 0, -.10))
for k in range(3): bump_f(k); bump_r(k)
exec(open(os.path.join(HERE, '..', 'ekler.py')).read())
ekler(c, S, H, half, top, sill=.190, hood=(.95, 1.635, .640), deck=None, roof=(roof, -1.545, .570), spoilers=(3, 4, 5))
c.pipe(0, -1.83, .200, [-.42], .024); c.pipe(1, -1.85, .200, [-.42, .42], .034); c.pipe(2, -1.88, .215, [-.070, .070], .046)
b.box((.030, .122, .53), (1.812, .372, 0), 'black', .005)
c.plates_at(.372, .655, 1.822, -1.768)
c.finish()
