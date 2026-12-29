# Grantor V8: 2004, büyük V8 kupe. Uzun kaput, yatık arka cam, kalçalı yan yüz, kaş altında derin farlar.
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..'))
from arac import *

c = Car('grantor', 2.27, -2.27, 1.32, -1.40, .345, .845); c.meta['wheelZ'] = [.838, .858]
top = curve([(-2.27, .985), (-2.0, 1.003), (-1.5, 1.003), (-.6, .962), (.5, .952), (1.3, .938), (2.0, .895), (2.27, .850)], 1)
# kaputta ortadan geçen geniş sırt ve iki yanında oluk
def H(x, z):
    k = smooth((x - .50) / .35) * smooth((2.25 - x) / .5); a = abs(z); return top(x) + .026 * (1 - (z / .95) ** 2) + k * (.020 * (1 - smooth((a - .20) / .13)) - .006 * bump(a, .37, .06))
half = curve([(-2.27, .850), (-1.95, .915), (-1.45, .945), (-.75, .900), (0, .886), (.7, .892), (1.32, .925), (1.95, .905), (2.27, .865)], 1)
arch = lambda x, y: sum(w * smooth(1 - max(0, math.hypot(x - q, y - .345) - .400) / .20) for q, w in ((1.32, .034), (-1.40, .040))) * smooth((y - .14) / .2)
ys = lambda x: top(x) - .055
line = curve([(-2.27, .800), (-1.40, .800), (-.75, .735), (.6, .700), (2.27, .700)], 1)     # arka kalçaya yükselen karakter çizgisi
def body(nose, tail, y0=.160, inn=.045):
    return Shell(half, [(y0, inn, False), (.27, .020, False), (.44, .026, False), (lambda x: line(x) - .10, .008, False), (line, .0, True), (lambda x: line(x) + .014, .012, False), (ys, .040, False)], nose, tail, H, corner=(.42, .40), sq=(5, 5), r=.050, extra=arch, cols=(32, 8, 8), rows=2, top=6, arc=3)
NOSE = [(.16, 2.19), (.30, 2.225), (.50, 2.245), (.70, 2.275), (.80, 2.262), (.90, 2.235)]; TAIL = [(.16, -2.17), (.30, -2.245), (.50, -2.262), (.70, -2.255), (.86, -2.262), (.99, -2.285)]
S = body(NOSE, TAIL); b = c.body; S.build(b); c.keep_source(b)
# kabin
roof = lambda x, z: 1.366 - .085 * ((x + .46) / .75) ** 2 - .030 * (z / .6) ** 2
belt = lambda x: H(x, .72) - .012
G = Shell(.800, [(belt, .0, False), (lambda x: 1.13, .075, False), (lambda x: 1.312, .190, False)], [(.945, .70), (1.06, .435), (1.18, .190), (1.312, -.045)], [(.98, -1.93), (1.06, -1.68), (1.18, -1.32), (1.312, -.93)], roof, corner=(.34, .34), sq=(4, 4), r=.030, cols=(20, 8, 8), rows=3, top=5, arc=3)
cab = Part('kabin'); G.build(cab); P = lambda f: f.material_index == 0
c.window(SIDE, rounded([(-.78, 1.010), (.345, .995), (.02, 1.250), (-.70, 1.262)], [.02, .03, .07, .02]), cab)
c.window(SIDE, rounded([(-1.22, 1.030), (-.850, 1.015), (-.772, 1.255), (-.90, 1.245)], [.03, .02, .02, .06]), cab)
c.window(FRONT(), rounded([(-.2, .985), (.700, .985), (.540, 1.282), (-.2, 1.300)], [0, .06, .07, 0]), cab, keep=lambda f: P(f) and f.normal.x > .30)
c.window(REAR(), rounded([(-.2, 1.035), (.640, 1.035), (.520, 1.268), (-.2, 1.288)], [0, .06, .07, 0]), cab, keep=lambda f: P(f) and f.normal.x < -.22)
c.join(cab)
c.arches(b)
c.panel(1, SIDE, rounded([(-.80, .235), (.47, .235), (.53, .32), (.55, 1.0), (-.84, 1.0)], [.03, .03, .03, 0, 0]))
c.panel(2, TOP, [(.72, -.1), (2.10, -.1), (2.13, .40), (2.08, .74), (.72, .80)], keep=lambda f: P(f) and f.calc_center_median().x > .65)
c.panel(3, TOP, [(-2.215, -.1), (-1.93, -.1), (-1.90, .77), (-2.215, .77)], keep=lambda f: P(f) and f.normal.y > .5)
c.panel(4, SIDE, circle(-1.62, .865, .062, 16))
c.seams(); FS, RS = .545, .575
# ön yüz: ortada geniş altıgen ızgara, dışta gövdeye gömülü tek projektörlü yamuk farlar
f = region(b, FRONT(), rounded([(-.05, .590), (.40, .590), (.475, .690), (.440, .800), (-.05, .800)], [0, .02, .03, .02, 0])); recess(b, f, .075, (-1, 0, 0), 'black', 'mesh', None, .012, 'chrome', flat=.6)
b.box((.030, .016, .90), (2.236, .725, 0), 'chrome', .005); b.box((.030, .016, .86), (2.232, .655, 0), 'trim', .005)
for z in (.0, .22): b.box((.022, .20, .012), (2.212, .695, z), 'trim', .003)
LAMP = rounded([(.535, .640), (.800, .612), (.838, .735), (.520, .775)], [.02, .03, .03, .02])
f = region(b, FRONT(), LAMP); recess(b, f, .085, (-1, 0, -.05), 'black', 'black', 'cover', .008, 'trim', shrink=.10)
c.round_lamp(b, FRONT(), .610, .700, .052, sink=.030, tilt=.1); c.round_lamp(b, FRONT(), .722, .692, .040, sink=.036, tilt=.1)
c.inlay(b, FRONT(), [(.530, .752), (.822, .717), (.826, .731), (.527, .767)], .012, 'drl'); c.inlay(b, FRONT(), [(.785, .640), (.808, .637), (.822, .700), (.800, .704)], .020, 'amber')
# arka: üst üste iki uzun stop çizgisi, arada plaka yuvası
for y0, y1 in ((.795, .872), (.690, .767)):
    f = region(b, REAR(), rounded([(.330, y0), (.800, y0 + .006), (.812, y1 - .004), (.345, y1)], [.015, .025, .025, .015])); recess(b, f, .045, (1, 0, 0), 'black', 'tail', 'cover', .006, 'trim', flat=.0)
    for u in (.462, .552, .642) + ((.732, .372) if y0 > .75 else ()): c.inlay(b, REAR(), [(u - .012, y0 + .016), (u + .062, y0 + .017), (u + .070, y1 - .018), (u - .004, y1 - .017)], .014, 'tailOn', .016)
c.inlay(b, REAR(), [(.355, .705), (.440, .705), (.448, .753), (.366, .753)], .012, 'rev'); c.inlay(b, REAR(), [(.725, .705), (.795, .705), (.795, .753), (.725, .753)], .012, 'amber')
f = region(b, REAR(), rounded([(-.05, .640), (.285, .640), (.300, .800), (-.05, .800)], [0, .02, .02, 0])); recess(b, f, .030, (1, 0, 0), 'black', 'black', None, .008, 'trim')
b.box((.02, .014, .62), (-2.268, .822, 0), 'chrome', .004)
# yan: çamurluk arkası solungaç, kol, ayna, silecek
f = region(b, SIDE, rounded([(.665, .560), (.800, .560), (.775, .690), (.640, .690)], .012)); recess(b, f, .035, (0, 0, -1), 'black', 'black', None, .007, 'trim')
for i in range(3): b.box((.115, .008, .026), (.720 - i * .008, .592 + i * .034, .880), 'chrome', .002, (0, .10, 0))
c.handle(-.66, .845, mat='paint'); c.mirror_unit(.40, .985, .770, (.12, .125, .20), 'paint', .55)
for z, l in ((.20, .54), (-.40, .54)): b.box((l, .012, .016), (.665, .982, z), 'black', .003, (0, math.pi / 2 - .12, 0))
b.box((.034, .128, .53), (2.253, .482, 0), 'black', .005); c.interior(.255, .955, -1.55, .80, .80, seat_x=-.30, dash=.40, roof=1.34)

def bump_f(k):
    n = [NOSE, [(.12, 2.235), (.16, 2.262), (.30, 2.272), (.46, 2.258), (.545, 2.250), (.70, 2.275), (.90, 2.235)], [(.08, 2.27), (.12, 2.298), (.30, 2.300), (.44, 2.268), (.545, 2.250), (.70, 2.275), (.90, 2.235)]][k]
    sh = body(n, TAIL, [.160, .120, .085][k], [.045, .018, .006][k]); p = c.bumper(f'front{k}', sh, FS)
    if k == 0:
        c.cut_bumper(FS); f = region(p, FRONT(), rounded([(-.05, .215), (.56, .215), (.50, .375), (-.05, .375)], [0, .03, .04, 0])); recess(p, f, .08, (-1, 0, 0), 'black', 'mesh', None, .008, 'trim')
        p.box((.03, .022, 1.02), (2.205, .295, 0), 'trim', .006); recess(p, region(p, FRONT(), circle(.690, .300, .056, 18)), .05, (-1, 0, -.1), 'black', 'black', 'cover', .007, 'trim'); c.round_lamp(p, FRONT(), .690, .300, .046, sink=.022, tilt=.3)
        c.strip(p, FRONT(), rounded([(-.05, .425), (.80, .425), (.80, .447), (-.05, .447)], .005), .006, 'chrome')
    if k == 1:                                                  # iki yanda dikey hava perdesi, ortada tek ağız
        f = region(p, FRONT(), rounded([(-.05, .165), (.44, .165), (.52, .440), (-.05, .440)], [0, .03, .05, 0])); recess(p, f, .11, (-1, 0, 0), 'black', 'mesh', None, .010, 'black')
        for y in (.255, .345): p.box((.022, .014, .92), (2.232, y, 0), 'black', .004)
        f = region(p, FRONT(), rounded([(.600, .180), (.780, .200), (.770, .420), (.640, .440)], .025)); recess(p, f, .08, (-1, 0, -.1), 'black', 'black', None, .008, 'black')
        for y in (.255, .345): p.lathe([(.040, .0), (.038, .008), (.030, -.012)], (2.165, y, .705), 'chrome', 'x', 14); p.ball(.030, (2.158, y, .705), 'lamp', (.5, 1, 1), 10)
        c.lip_along(p, sh, .098, .126, .050, 'black')
    if k == 2:                                                  # boydan boya açık ağız, kanatçık, karbon splitter
        f = region(p, FRONT(), rounded([(-.05, .130), (.74, .130), (.80, .260), (.56, .470), (-.05, .470)], [0, .03, .05, .06, 0])); recess(p, f, .15, (-1, 0, -.05), 'black', 'mesh', None, .012, 'paint')
        p.box((.03, .20, 1.00), (2.165, .315, 0), 'chrome', .01); p.box((.06, .012, 1.40), (2.215, .205, 0), 'carbon', .004)
        for z in (.56,): p.plate([(2.255, .140, z), (2.15, .140, z), (2.15, .44, z), (2.225, .44, z)], 'black', .012, (0, 0, 1))
        c.lip_along(p, sh, .055, .073, lambda q: .095 + .02 * smooth((q - 1) * 2), 'carbon', .985, 2.0)
        for y, x in ((.22, 2.00), (.34, 1.99)): z = S.side(x, y) - .02; p.plate([(x - .13, y - .01, z + .02), (x + .12, y - .03, z - .02), (x + .13, y - .03, z + .085), (x - .11, y + .035, z + .115)], 'carbon', .008)
        p.tube([(2.30, .070, .36), (2.262, .19, .36)], .005, 'chrome', 5)

def bump_r(k):
    n = [TAIL, [(.14, -2.21), (.20, -2.285), (.52, -2.280), (.575, -2.260), (.86, -2.262), (.99, -2.285)], [(.12, -2.20), (.22, -2.312), (.50, -2.300), (.575, -2.260), (.86, -2.262), (.99, -2.285)]][k]
    sh = body(NOSE, n, [.160, .140, .120][k], [.045, .018, .006][k]); p = c.bumper(f'rear{k}', sh, RS, False)
    if k == 0:
        c.cut_bumper(RS, False); f = region(p, REAR(), rounded([(-.05, .05), (.66, .05), (.62, .235), (-.05, .235)], [0, 0, .04, 0])); recess(p, f, .06, (1, 0, 0), 'black', 'black', None)
        c.strip(p, REAR(), rounded([(-.05, .425), (.80, .425), (.80, .447), (-.05, .447)], .005), .006, 'chrome'); c.strip(p, REAR(), rounded([(.60, .345), (.78, .345), (.78, .375), (.60, .375)], .006), .004, 'tail')
    if k == 1:
        f = region(p, REAR(), rounded([(-.05, .05), (.62, .05), (.54, .320), (-.05, .320)], [0, 0, .06, 0])); recess(p, f, .10, (1, 0, 0), 'black', 'black', None, .010, 'black')
        for z in (.12, .30): p.plate([(-2.27, .15, z), (-2.12, .15, z), (-2.12, .30, z), (-2.25, .30, z)], 'black', .010, (0, 0, 1))
        f = region(p, REAR(), rounded([(.670, .270), (.790, .270), (.790, .470), (.690, .470)], .02)); recess(p, f, .04, (1, 0, 0), 'black', 'black', None, .006, 'black')
    if k == 2:
        f = region(p, REAR(), rounded([(-.05, .03), (.74, .03), (.66, .360), (-.05, .360)], [0, 0, .07, 0])); recess(p, f, .18, (1, 0, 0), 'carbon', 'black', None, .012, 'carbon')
        for z in (.0, .20, .40, .58): p.plate([(-2.37, .085, z), (-2.00, .100, z), (-2.05, .33, z), (-2.28, .30, z)], 'carbon', .010, (0, 0, 1))
        p.box((.42, .012, 1.34), (-2.17, .100, 0), 'carbon', .004, (0, 0, -.10)); c.strip(p, REAR(), [(-.05, .455), (.10, .455), (.10, .485), (-.05, .485)], .008, 'tail')
for k in range(3): bump_f(k); bump_r(k)
exec(open(os.path.join(HERE, '..', 'ekler.py')).read())
ekler(c, S, H, half, top, sill=.160, hood=(.78, 2.05, .72), deck=(-2.215, -1.93, .77), roof=(roof, -.95, .58), spoilers=(1, 2, 3))
c.pipe(0, -2.29, .205, [-.50], .034); c.pipe(1, -2.31, .205, [-.52, .52], .046); c.pipe(2, -2.35, .225, [-.095, .095], .058)
c.plates_at(.482, .720, 2.262, -2.262)
c.finish()
