# Bastion XL: 2005, büyük lüks SUV. Dik ve yüksek burun, iki krom bıçaklı ızgara, üst üste üç projektör, tavana uzanan stoplar.
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..'))
from arac import *

c = Car('bastion', 2.26, -2.36, 1.43, -1.46, .40, .852)
top = curve([(-2.36, 1.065), (-1.4, 1.090), (0, 1.080), (1.0, 1.072), (1.75, 1.045), (2.26, .985)], 1)
H = lambda x, z: top(x) + .028 * (1 - (z / .95) ** 2) + (.018 * smooth((x - 1.0) / .3) * (1 - smooth((abs(z) - .46) / .07)) if x > 1 else 0)
half = curve([(-2.36, .900), (-1.9, .938), (-1.2, .948), (.9, .948), (1.8, .935), (2.26, .885)])
arch = lambda x, y: sum(.036 * smooth(1 - max(0, math.hypot(x - q, y - .40) - .470) / .19) for q in (1.43, -1.46)) * smooth((y - .2) / .25)
ys = lambda x: top(x) - .060
def body(nose, tail, y0=.270, inn=.050):
    return Shell(half, [(y0, inn, False), (.40, .012, False), (.62, .016, False), (.835, .002, True), (.850, .012, True), (ys, .034, False)], nose, tail, H, corner=(.36, .28), sq=(7, 8), r=.055, extra=arch, cols=(34, 8, 8), rows=2, top=6, arc=3, dense=[q + d for q in (1.43, -1.46) for d in (-.60, -.50, .50, .60)])
NOSE = [(.27, 2.165), (.42, 2.235), (.60, 2.250), (.625, 2.232), (.95, 2.215), (1.02, 2.190)]; TAIL = [(.27, -2.275), (.42, -2.345), (.62, -2.350), (.645, -2.325), (1.08, -2.300)]
S = body(curve(NOSE, .4), curve(TAIL, .4)); b = c.body; S.build(b); c.keep_source(b); P = lambda f: f.material_index == 0
roof = lambda x, z: 1.790 - .052 * ((x + .85) / 1.25) ** 2 - .030 * (z / .7) ** 2
belt = lambda x: H(x, .82) - .014
G = Shell(.893, [(belt, .0, False), (lambda x: 1.38, .058, False), (lambda x: 1.712, .165, False)], [(1.075, 1.030), (1.30, .745), (1.50, .530), (1.712, .325)], [(1.08, -2.285), (1.40, -2.225), (1.712, -2.085)], roof, corner=(.34, .22), sq=(6, 8), r=.045, cols=(22, 8, 8), rows=3, top=5, arc=3)
cab = Part('kabin'); G.build(cab)
c.window(SIDE, rounded([(-.090, 1.140), (.735, 1.132), (.270, 1.628), (-.090, 1.640)], [.02, .04, .06, .02]), cab, seal=.018)
c.window(SIDE, rounded([(-1.090, 1.150), (-.175, 1.140), (-.175, 1.640), (-1.090, 1.640)], .02), cab, seal=.018)
c.window(SIDE, rounded([(-1.960, 1.162), (-1.175, 1.150), (-1.175, 1.640), (-1.860, 1.625)], [.06, .02, .02, .06]), cab, seal=.018)
c.window(FRONT(), rounded([(-.2, 1.130), (.800, 1.130), (.695, 1.655), (-.2, 1.676)], [0, .06, .07, 0]), cab, keep=lambda f: P(f) and f.normal.x > .35, seal=.018)
c.window(REAR(), rounded([(-.2, 1.175), (.690, 1.175), (.640, 1.625), (-.2, 1.645)], [0, .06, .06, 0]), cab, keep=lambda f: P(f) and f.normal.x < -.4, seal=.018)
c.join(cab); c.arches(b, flat=.18)
c.panel(1, SIDE, rounded([(-.135, .345), (.815, .345), (.905, .46), (.920, 1.16), (-.135, 1.16)], [0, .04, .04, 0, 0]))
c.panel(2, SIDE, rounded([(-1.135, .945), (-.945, .640), (-.905, .345), (-.135, .345), (-.135, 1.16), (-1.135, 1.16)], [.03, .10, .02, 0, 0, 0]))
c.panel(3, TOP, [(1.09, -.1), (2.135, -.1), (2.135, .790), (1.09, .835)], keep=lambda f: P(f) and f.calc_center_median().x > 1.05)
c.panel(4, REAR(), rounded([(-.1, .690), (.700, .690), (.742, .90), (.742, 1.10), (.690, 1.690), (-.1, 1.705)], [0, .03, 0, 0, .06, 0]))
c.panel(5, SIDE, rounded([(-1.80, .905), (-1.64, .905), (-1.64, 1.035), (-1.80, 1.035)], .025))
c.seams(); FS, RS = .612, .632
# ön yüz: dik ızgara, iki kalın krom bıçak; far kutusunda üst üste üç projektör ve dışta gündüz çizgisi
f = region(b, FRONT(), rounded([(-.05, .660), (.520, .660), (.560, .950), (-.05, .950)], [0, .03, .03, 0])); recess(b, f, .080, (-1, 0, 0), 'black', 'mesh', None, .018, 'chrome', flat=.6)
for y, w in ((.745, 1.075), (.860, 1.105)): b.box((.050, .042, w), (2.205, y, 0), 'chrome', .012, seg=2)
b.box((.030, .27, .030), (2.188, .805, 0), 'chrome', .006); b.box((.022, .060, .110), (2.236, .860, 0), 'trim', .008); b.box((.026, .030, .070), (2.240, .860, 0), 'chrome', .006)
f = region(b, FRONT(), rounded([(.606, .655), (.848, .665), (.842, .945), (.626, .945)], [.02, .035, .035, .02])); recess(b, f, .090, (-1, 0, -.05), 'black', 'black', 'cover', .010, 'chrome', shrink=.08)
for y in (.712, .800, .888): c.round_lamp(b, FRONT(), .690, y, .037, sink=.030, tilt=.1, seg=12)
c.inlay(b, FRONT(), rounded([(.752, .690), (.768, .690), (.768, .922), (.752, .922)], .006), .012, 'drl', .02)
c.inlay(b, FRONT(), rounded([(.785, .690), (.822, .700), (.822, .915), (.785, .922)], .008), .018, 'amber', .02)
# arka: alt gövdede geniş, D direğinde ince uzayan stop
f = region(b, REAR(), rounded([(.765, .700), (.880, .705), (.880, 1.010), (.765, 1.010)], [.015, .03, .03, .015])); recess(b, f, .040, (1, 0, -.1), 'black', 'tail', 'cover', .008, 'chrome')
for y0, y1, m in ((.905, .995, 'tailOn'), (.805, .893, 'tailOn'), (.716, .793, 'amber')): c.inlay(b, REAR(), [(.785, y0), (.862, y0), (.862, y1), (.785, y1)], .012, m, .02)
c.snapshot(b)
for y0, y1 in ((1.165, 1.28), (1.292, 1.407), (1.419, 1.534)):
    z0, z1 = [.893 - G.inset(-2.1, y) - .055 for y in (y0, y1)]; f = region(b, REAR(), [(z0 - .035, y0), (z0 + .022, y0), (z1 + .022, y1), (z1 - .035, y1)]); take(b, recess(b, f, .014, (1, 0, 0), 'black', 'tailOn', 'cover', .0), 'black', None, .006, (1, 0, 0))
f = region(b, REAR(), rounded([(-.05, .745), (.330, .745), (.330, .915), (-.05, .915)], [0, .02, .02, 0])); recess(b, f, .030, (1, 0, 0), 'black', 'black', None, .0)
b.box((.034, .034, .78), (-2.322, .945, 0), 'chrome', .008); b.box((.02, .05, .11), (-2.322, 1.04, 0), 'trim', .01)
# siyah alt kaplama, yan basamak, kollar, ayna, raylar
for f in region(b, SIDE, [(-.985, .1), (.955, .1), (.955, .430), (-.985, .430)], facing=-2): f.material_index = M['black']
b.box((1.72, .034, .115), (-.015, .292, .945), 'black', .012, seg=2); b.box((1.50, .006, .070), (-.015, .311, .955), 'chrome', .002)
for x0, x1 in ((-.125, .905), (-.90, -.145)): b.box((x1 - x0 - .02, .022, .012), ((x0 + x1) / 2, .520, .944), 'chrome', .004)
c.snapshot(b)
c.handle(.030, .935, mat='chrome'); c.handle(-.965, .940, mat='chrome'); c.mirror_unit(.690, 1.125, .838, (.14, .185, .23), 'paint', .7)
R_ = lambda x: V((x, roof(x, .655) + .048, .655)); b.tube([R_(.10) - V((-.06, .052, 0)), R_(.02), *[R_(x) for x in (-.4, -.8, -1.2, -1.6)], R_(-1.86), R_(-1.94) - V((.0, .058, 0))], .016, 'chrome', 5)
for x in (-.55, -1.25): b.box((.07, .05, .024), (x, roof(x, .655) + .020, .655), 'trim', .006)
for z in (.24, -.48): b.box((.62, .013, .017), (.995, 1.112, z), 'black', .003, (0, math.pi / 2 - .13, 0))
b.box((.010, .016, .50), (G.tail(1.21) - .012, 1.210, .20), 'black', .003, (.08, 0, 0)); b.plate([(-1.72, roof(-1.72, 0) - .004, .012), (-1.86, roof(-1.86, 0) - .004, .022), (-1.88, roof(-1.88, 0) + .055, .006), (-1.86, roof(-1.86, 0) + .055, -.006), (-1.88, roof(-1.88, 0) - .004, -.022)][:3], 'paint', .024, (0, 0, 1))
c.interior(.440, 1.080, -2.15, .98, .875, seat_x=.06, dash=.655, roof=1.755)

def bump_f(k):
    n = [NOSE, [(.22, 2.225), (.30, 2.268), (.58, 2.262), (.612, 2.233), (1.02, 2.190)], [(.17, 2.240), (.24, 2.302), (.45, 2.292), (.57, 2.258), (.612, 2.233), (1.02, 2.190)]][k]
    sh = body(curve(n, .4), curve(TAIL, .4), [.270, .220, .170][k], [.050, .016, .004][k]); p = c.bumper(f'front{k}', sh, FS); c.cut_bumper(FS) if not k else None
    if k == 0:                                                  # siyah alt kısım, metal koruma, yuvarlak sis
        for f in region(p, SIDE, [(1, .1), (3, .1), (3, .405), (1, .405)], facing=-2): f.material_index = M['black']
        f = region(p, FRONT(), rounded([(-.05, .440), (.56, .440), (.53, .490), (-.05, .490)], [0, .015, .015, 0])); recess(p, f, .06, (-1, 0, 0), 'black', 'mesh', None, .006, 'trim')
        c.strip(p, FRONT(), rounded([(-.05, .285), (.40, .285), (.36, .375), (-.05, .375)], [0, .01, .02, 0]), .012, 'chrome') if False else p.box((.05, .085, .74), (2.220, .325, 0), 'chrome', .014, (0, 0, -.35))
        recess(p, region(p, FRONT(), circle(.720, .480, .056, 18)), .05, (-1, 0, -.1), 'black', 'black', 'cover', .009, 'chrome'); c.round_lamp(p, FRONT(), .720, .480, .045, sink=.022, tilt=.3)
    if k == 1:
        f = region(p, FRONT(), rounded([(-.05, .285), (.52, .285), (.60, .505), (-.05, .505)], [0, .03, .04, 0])); recess(p, f, .10, (-1, 0, 0), 'black', 'mesh', None, .012, 'chrome')
        f = region(p, FRONT(), rounded([(.660, .300), (.800, .315), (.800, .520), (.720, .520)], .02)); recess(p, f, .06, (-1, 0, -.1), 'black', 'black', None, .008, 'black')
        c.inlay(p, FRONT(), [(.700, .470), (.792, .470), (.792, .488), (.707, .488)], .012, 'drl', .02); c.lip_along(p, sh, .195, .226, .045, 'black')
    if k == 2:
        f = region(p, FRONT(), rounded([(-.05, .230), (.76, .230), (.80, .340), (.60, .530), (-.05, .530)], [0, .03, .05, .06, 0])); recess(p, f, .14, (-1, 0, -.05), 'black', 'mesh', None, .014, 'black')
        p.box((.03, .20, 1.02), (2.150, .400, 0), 'chrome', .01)
        for z in (.33, .56): p.plate([(2.285, .235, z), (2.19, .235, z), (2.19, .52, z), (2.248, .52, z)], 'black', .014, (0, 0, 1))
        c.lip_along(p, sh, .135, .157, lambda q: .090 + .02 * smooth((q - 1) * 2), 'carbon', .985, 2.0)
        for y in (.33, .47): z = S.side(2.02, y) - .015; p.plate([(1.93, y - .01, z + .02), (2.14, y - .03, z - .025), (2.15, y - .03, z + .080), (1.95, y + .035, z + .115)], 'carbon', .009)

def bump_r(k):
    n = [TAIL, [(.23, -2.320), (.30, -2.372), (.60, -2.362), (.632, -2.326), (1.08, -2.300)], [(.20, -2.305), (.30, -2.398), (.57, -2.372), (.632, -2.326), (1.08, -2.300)]][k]
    sh = body(curve(NOSE, .4), curve(n, .4), [.270, .230, .200][k], [.050, .016, .004][k]); p = c.bumper(f'rear{k}', sh, RS, False); c.cut_bumper(RS, False) if not k else None
    if k == 0:
        for f in region(p, SIDE, [(-3, .1), (-1, .1), (-1, .405), (-3, .405)], facing=-2): f.material_index = M['black']
        p.box((.05, .080, .74), (-2.338, .335, 0), 'chrome', .014, (0, 0, .30)); p.box((.13, .010, 1.20), (-2.284, .640, 0), 'black', .003)
        c.strip(p, REAR(), rounded([(.62, .480), (.82, .480), (.82, .515), (.62, .515)], .008), .005, 'tail')
    if k == 1:
        f = region(p, REAR(), rounded([(-.05, .1), (.66, .1), (.58, .385), (-.05, .385)], [0, 0, .06, 0])); recess(p, f, .10, (1, 0, 0), 'black', 'black', None, .010, 'chrome')
        f = region(p, REAR(), rounded([(.700, .340), (.835, .340), (.835, .540), (.740, .540)], .02)); recess(p, f, .04, (1, 0, 0), 'black', 'black', None, .007, 'black'); p.box((.13, .010, 1.20), (-2.284, .640, 0), 'black', .003)
    if k == 2:
        f = region(p, REAR(), rounded([(-.05, .1), (.74, .1), (.64, .445), (-.05, .445)], [0, 0, .07, 0])); recess(p, f, .18, (1, 0, 0), 'carbon', 'black', None, .012, 'carbon')
        for z in (.0, .21, .42, .60): p.plate([(-2.450, .165, z), (-2.08, .180, z), (-2.12, .415, z), (-2.360, .385, z)], 'carbon', .010, (0, 0, 1))
        p.box((.42, .012, 1.40), (-2.25, .180, 0), 'carbon', .004, (0, 0, -.10)); c.strip(p, REAR(), [(-.05, .515), (.14, .515), (.14, .545), (-.05, .545)], .006, 'tail')
for k in range(3): bump_f(k); bump_r(k)
exec(open(os.path.join(HERE, '..', 'ekler.py')).read())
ekler(c, S, H, half, top, sill=.270, hood=(1.14, 2.10, .770), deck=None, roof=(roof, -2.075, .690), spoilers=(4, 5))
c.pipe(0, -2.38, .300, [-.55], .034); c.pipe(1, -2.40, .300, [-.56, .56], .048); c.pipe(2, -2.44, .320, [-.100, .100], .062)
b.box((.034, .128, .53), (2.246, .555, 0), 'black', .005)
c.plates_at(.555, .830, 2.258, -2.302)
c.finish()
