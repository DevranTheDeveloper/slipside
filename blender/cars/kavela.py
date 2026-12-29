# Kavela S2: 2003, iki kişilik kısa spor kupe. Yay gibi tek parça tavan, kabarık arka omuz, dik bıçak farlar ve stoplar, geniş tek ağız.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from arac import *

c = Car('kavela', 1.93, -1.86, 1.21, -1.24, .35, .800); c.soft = True; c.sade = 2.0
top = curve([(-1.86, .862), (-1.72, .872), (-1.3, .880), (-.6, .868), (0, .848), (.8, .838), (1.2, .812), (1.6, .738), (1.82, .672), (1.93, .628)])
half = curve([(-1.86, .800), (-1.6, .870), (-1.24, .905), (-.5, .858), (.15, .850), (1.21, .892), (1.6, .872), (1.93, .815)])
def H(x, z):
    q = abs(z) / .87; f = .062 * bump(abs(z), .71, .13) * bump(x, 1.16, .46) + .058 * bump(abs(z), .73, .14) * bump(x, -1.18, .44)
    d = -.014 * smooth((.36 - abs(z)) / .10) * smooth((x - .75) / .25) * smooth((1.75 - x) / .3)                                         # kaputun ortası hafif çukur
    return top(x) + .022 * (1 - q * q) + f + d
arch = lambda x, y: sum(k * smooth(1 - max(0, math.hypot(x - q, y - .35) - .40) / .19) for q, k in ((1.21, .032), (-1.24, .038))) * smooth((y - .12) / .22)
R_ = .060; ys = lambda x: H(x, half(x) - .05) - R_ * .95
cz = lambda x: .455 - .085 * x                                    # önden arkaya yükselen keskin çizgi
def body(nose, tail, y0=.145, inn=.050):
    return Shell(half, [(y0, inn, False), (.25, .012, False), (cz, .000, True), (lambda x: cz(x) + .020, .016, True), (lambda x: lerp(cz(x), ys(x), .62), .012, False), (ys, .042, False)], nose, tail, H, corner=(.58, .40), sq=(3.0, 3.4), r=R_, extra=arch, cols=(30, 12, 10), rows=3, top=7, arc=4)
NOSE = [(.14, 1.88), (.22, 1.925), (.36, 1.935), (.50, 1.915), (.62, 1.865), (.70, 1.80)]; TAIL = [(.14, -1.74), (.28, -1.835), (.45, -1.850), (.50, -1.825), (.66, -1.805), (.80, -1.835), (.90, -1.845)]
S = body(curve(NOSE), curve(TAIL)); b = c.body; S.build(b); c.soften('body', b); c.keep_source(b); P = lambda f: f.material_index == 0
roof = lambda x, z: 1.232 - .060 * ((x + .21) / .40) ** 2 - .055 * (z / .6) ** 2
G = Shell(.775, [(.80, .0, False), (1.00, .055, False), (1.150, .165, False)], [(.82, 1.02), (.94, .73), (1.06, .44), (1.155, .19)], [(.86, -1.66), (.96, -1.35), (1.06, -1.00), (1.15, -.62)], roof, corner=(.42, .55), sq=(3.0, 2.8), r=.060, cols=(20, 10, 12), rows=4, top=6, arc=4)
cab = Part('kabin'); G.build(cab); c.soften('body', cab)
c.window(SIDE, rounded([(-.52, .925), (.63, .895), (.22, 1.075), (-.08, 1.135), (-.52, 1.120)], [.02, .04, .10, .10, .02]), cab)
c.window(SIDE, rounded([(-.98, .962), (-.585, .930), (-.585, 1.113), (-.70, 1.085)], [.05, .02, .02, .08]), cab)
c.window(FRONT(), rounded([(-.2, .860), (.675, .860), (.535, 1.105), (.31, 1.172), (-.2, 1.182)], [0, .06, .10, .1, 0]), cab, keep=lambda f: P(f) and f.normal.x > .16)
c.window(REAR(), rounded([(-.2, .925), (.545, .925), (.440, 1.090), (.26, 1.145), (-.2, 1.155)], [0, .08, .10, .1, 0]), cab, keep=lambda f: P(f) and f.normal.x < -.10 and f.normal.y > .2)
c.join(cab)
c.arches(b)
bmesh.ops.delete(b.bm, geom=region(b, TOP, [(-.80, -.1), (.47, -.1), (.44, .64), (-.80, .62)], lambda f: P(f) and f.calc_center_median().y < .94, facing=.5), context='FACES')
# paneller
FS, RS = .450, .470
c.panel(1, SIDE, rounded([(-.55, .205), (.60, .205), (.72, .33), (.700, 1.0), (-.55, 1.0), (-.64, .45)], [.05, .06, .05, 0, 0, .1]))
c.panel(2, TOP, rounded([(.86, -.1), (1.77, -.1), (1.70, .36), (1.50, .58), (.80, .670)], [0, 0, .10, .10, .02]), keep=lambda f: P(f) and f.normal.y > .5 and f.calc_center_median().x > .74)
c.panel(3, TOP, rounded([(-1.795, -.1), (-1.30, -.1), (-1.30, .40), (-1.60, .665), (-1.735, .63), (-1.785, .45)], [0, 0, 0, .05, .06, .15]), keep=lambda f: P(f) and f.normal.y > .5)
c.panel(4, SIDE, rounded([(-1.42, .80), (-1.30, .805), (-1.31, .885), (-1.41, .880)], .03), keep=lambda f: P(f) and f.normal.z > .3)
c.seams()
# farlar: dik, geriye yatan bıçak; iç içe iki küçük mercek, dış kenarda gündüz ışığı
FL = FRONT(.62, 1.93)
f = region(b, FL, rounded([(.590, .480), (.775, .500), (1.000, .735), (.930, .762), (.740, .660)], [.03, .06, .03, .03, .08]), P)
recess(b, f, .060, (-.75, -.1, -.5), 'black', 'black', 'cover', .006, flat=.15)
c.round_lamp(b, FL, .715, .555, .036, sink=.026, tilt=.4, seg=16); c.round_lamp(b, FL, .805, .635, .034, sink=.026, tilt=.4, seg=16)
c.strip(b, FL, rounded([(.905, .672), (.960, .728), (.935, .745), (.875, .700)], .008), -.016, 'amber', False)
c.strip(b, FL, rounded([(.600, .490), (.772, .510), (.985, .733), (.978, .738), (.766, .520), (.606, .500)], .003), -.012, 'drl', False)
# burunda iki eğik yarık
f = region(b, FRONT(), rounded([(.075, .520), (.330, .535), (.300, .585), (.090, .560)], .012), P); recess(b, f, .045, (-1, 0, 0), 'black', 'mesh', None)
# kapı arkası solungaç
f = region(b, SIDE, rounded([(-.765, .56), (-.700, .55), (-.690, .74), (-.735, .75)], .02), P); recess(b, f, .04, (.2, 0, -1), 'black', 'mesh', None, .005, 'trim')
# arka: köşede dik bıçak stop, ortada plaka çukuru
RL = REAR(.35, -1.84)
f = region(b, RL, rounded([(.655, .520), (.790, .540), (.865, .835), (.760, .840), (.690, .700)], [.02, .04, .03, .02, .06]), P); recess(b, f, .035, (.9, 0, -.35), 'black', 'tail', 'cover', .006)
c.strip(b, RL, rounded([(.735, .655), (.800, .655), (.845, .825), (.775, .825)], .012), -.014, 'tailOn', False)
c.strip(b, RL, rounded([(.690, .545), (.775, .555), (.785, .590), (.695, .582)], .008), -.014, 'rev', False); c.strip(b, RL, rounded([(.700, .600), (.788, .608), (.797, .640), (.715, .632)], .008), -.014, 'amber', False)
f = region(b, REAR(), rounded([(-.05, .535), (.325, .535), (.350, .690), (-.05, .690)], [0, .02, .03, 0]), P); recess(b, f, .030, (1, 0, 0), 'black', 'black', None, .006, 'paint', flat=.6)
c.strip(b, REAR(), rounded([(-.05, .775), (.24, .775), (.23, .789), (-.05, .789)], [0, .005, .005, 0]), .003, 'tailOn')
c.handle(-.42, .745, flush=True); c.mirror_unit(.50, .885, .738, (.13, .11, .19), 'paint', .25)
for z in (.10, -.42): b.box((.48, .010, .014), (.84, .885, z + .16), 'black', .003, (0, 1.22, .30))
c.interior(.22, .85, -.95, .90, .76, seat_x=-.06, two=True, dash=.52, roof=1.205)
b.box((.02, .62, 1.64), (-.80, .54, 0), 'seat', 0)                 # bagaj perdesi
def cooler(p, x, y, h, w):
    """Ön soğutucu: koyu gövde, yatay parlak kanallar, yan depolar."""
    p.box((.03, h, w), (x, y, 0), 'trim', 0)
    for i in range(6): p.box((.008, h * .06, w * .84), (x + .017, y + h * (i / 5 - .5) * .84, 0), 'chrome', 0)
    p.box((.04, h * 1.02, w * .07), (x + .004, y, w * .465), 'chrome', .008)
NF = [NOSE, [(.105, 1.90), (.16, 1.95), (.32, 1.955), (.45, 1.925), (.50, 1.915), (.62, 1.865), (.70, 1.80)], [(.075, 1.90), (.13, 1.985), (.28, 1.985), (.42, 1.935), (.50, 1.915), (.62, 1.865), (.70, 1.80)]]
def bump_f(k):
    sh = body(curve(NF[k]), curve(TAIL), [.145, .115, .085][k], [.050, .022, .004][k]); p = c.bumper(f'front{k}', sh, FS); FR = FRONT(); FY = FRONT(.45, 1.93)
    if k == 0:                                                    # geniş yamuk ağız, iki yatay bıçak
        c.cut_bumper(FS)
        f = region(p, FR, rounded([(-.05, .190), (.52, .190), (.44, .355), (-.05, .355)], [0, .03, .05, 0])); recess(p, f, .09, (-1, 0, 0), 'black', 'mesh', None, .009)
        p.box((.020, .010, .84), (1.885, .270, 0), 'chrome', .004)
        f = region(p, FY, rounded([(.735, .235), (.815, .245), (.825, .325), (.750, .315)], .025)); recess(p, f, .035, (-1, 0, -.45), 'black', 'black', 'cover', .005); c.round_lamp(p, FY, .782, .280, .026, sink=.012, tilt=.4, seg=14)
    if k == 1:                                                    # üç gözlü
        for q in ([(-.05, .165), (.335, .165), (.375, .345), (-.05, .345)], [(.430, .165), (.640, .185), (.600, .330), (.465, .345)]):
            z = q[0][0] < 0; f = region(p, FR, rounded(q, [0 if z else .03, .03, .05, 0 if z else .04])); recess(p, f, .10, (-1, 0, 0), 'black', 'mesh', None, .009, 'paint')
        c.round_lamp(p, FR, .530, .265, .036, sink=.045, tilt=.1, seg=16)
        c.lip_along(p, sh, .092, .122, .042, 'black', 1.0, 2.0)
    if k == 2:                                                    # tek dev ağız, yan bıçaklar
        f = region(p, FR, rounded([(-.05, .130), (.60, .130), (.655, .250), (.545, .395), (-.05, .405)], [0, .03, .05, .07, 0])); recess(p, f, .13, (-1, 0, 0), 'black', 'mesh', None, .010, 'paint'); cooler(p, 1.830, .265, .17, 1.0)
        for z in (.36,): p.plate([(1.975, .125, z), (1.84, .125, z), (1.84, .40, z), (1.925, .40, z)], 'carbon', .010, (0, 0, 1))
        c.lip_along(p, sh, .055, .073, lambda q: .078, 'carbon', .985, 2.0)
        for y in (.20, .30): p.plate([(1.665, y - .01, .872), (1.79, y - .025, .760), (1.83, y - .025, .840), (1.645, y + .03, .950)], 'carbon', .007)
def bump_r(k):
    n = [TAIL, [(.12, -1.76), (.20, -1.860), (.44, -1.865), (.50, -1.825), (.66, -1.805), (.80, -1.835), (.90, -1.845)], [(.11, -1.76), (.22, -1.885), (.42, -1.880), (.50, -1.825), (.66, -1.805), (.80, -1.835), (.90, -1.845)]][k]
    sh = body(curve(NOSE), curve(n), [.145, .130, .115][k], [.050, .020, .004][k]); p = c.bumper(f'rear{k}', sh, RS, False); R = REAR()
    if k == 0:
        c.cut_bumper(RS, False)
        f = region(p, R, rounded([(-.05, .05), (.56, .05), (.50, .250), (-.05, .250)], [0, 0, .05, 0])); recess(p, f, .07, (1, 0, 0), 'black', 'black', None, .006)
        c.strip(p, R, rounded([(.56, .350), (.69, .355), (.69, .378), (.56, .375)], .008), .004, 'tail')
    if k == 1:
        f = region(p, R, rounded([(-.05, .05), (.62, .05), (.54, .300), (-.05, .300)], [0, 0, .06, 0])); recess(p, f, .11, (1, 0, 0), 'black', 'mesh', None, .008)
        c.strip(p, R, rounded([(-.05, .345), (.10, .345), (.09, .375), (-.05, .375)], [0, .005, .005, 0]), .004, 'tail')
        for z in (.26, .50): p.plate([(-1.855, .135, z), (-1.70, .14, z), (-1.72, .28, z), (-1.80, .27, z)], 'black', .010, (0, 0, 1))
    if k == 2:
        f = region(p, R, rounded([(-.05, .05), (.67, .05), (.60, .345), (-.05, .345)], [0, 0, .07, 0])); recess(p, f, .16, (1, 0, 0), 'carbon', 'black', None, .010, 'carbon')
        for z in (.0, .17, .34, .51): p.plate([(-1.965, .085, z), (-1.62, .105, z), (-1.66, .31, z), (-1.86, .28, z)], 'carbon', .009, (0, 0, 1))
        p.box((.38, .012, 1.16), (-1.775, .100, 0), 'carbon', .004, (0, 0, -.08)); c.lip_along(p, sh, .105, .125, .045, 'carbon', -.55, .01)
for k in range(3): bump_f(k); bump_r(k)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ekler.py')).read())
ekler(c, S, H, half, top, sill=.145, hood=(.90, 1.68, .58), deck=(-1.81, -1.60, .70), roof=(roof, -.6, .52), spoilers=(1, 2, 3))
c.pipe(0, -1.830, .205, [-.44], .034); c.pipe(1, -1.875, .205, [-.47, .47], .044); c.pipe(2, -1.895, .215, [-.085, .085], .055)
c.plates_at(.415, .612, 1.952, -1.822)
c.finish()
