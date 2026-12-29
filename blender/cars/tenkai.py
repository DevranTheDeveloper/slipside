# Tenkai RS: 1998, uzun burunlu 2+2 kupe. Akışkan omuz, şişkin çamurluklar, badem farlar, arkada boydan füme pano içinde çift halka stop.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from arac import *

c = Car('tenkai', 2.06, -2.18, 1.27, -1.28, .34, .785); c.soft = True; c.sade = 1.2
top = curve([(-2.18, .885), (-2.05, .885), (-1.6, .893), (-1.0, .890), (0, .870), (.8, .862), (1.3, .828), (1.7, .752), (1.95, .672), (2.06, .630)])
half = curve([(-2.18, .800), (-1.9, .855), (-1.28, .895), (-.45, .862), (.2, .858), (1.27, .890), (1.7, .868), (2.06, .820)])
def H(x, z):
    q = abs(z) / .85; f = .040 * bump(abs(z), .69, .15) * bump(x, 1.22, .48) + .032 * bump(abs(z), .70, .15) * bump(x, -1.30, .42)      # çamurluk tepeleri
    p = .020 * smooth((.33 - abs(z)) / .10) * smooth((x - .75) / .25) * smooth((1.95 - x) / .5)                                       # kaput sırtı
    return top(x) + .026 * (1 - q * q) + f + p
arch = lambda x, y: sum(.034 * smooth(1 - max(0, math.hypot(x - q, y - .34) - .39) / .20) for q in (1.27, -1.28)) * smooth((y - .14) / .22)
R_ = .075; ys = lambda x: H(x, half(x) - .05) - R_ * .95
def body(nose, tail, y0=.160, inn=.045):
    return Shell(half, [(y0, inn, False), (.27, .006, False), (.42, .022, False), (.56, .004, False), (lambda x: ys(x) - .07, .010, False), (ys, .040, False)], nose, tail, H, corner=(.66, .46), sq=(2.7, 3.1), r=R_, extra=arch, cols=(24, 11, 9), rows=3, top=5, arc=4)
NOSE = [(.15, 2.00), (.24, 2.052), (.38, 2.065), (.50, 2.045), (.60, 1.985), (.68, 1.90)]; TAIL = [(.15, -2.07), (.28, -2.165), (.46, -2.175), (.52, -2.145), (.66, -2.150), (.80, -2.135), (.92, -2.10)]
S = body(curve(NOSE), curve(TAIL)); b = c.body; S.build(b); c.soften('body', b); c.keep_source(b)
# kabin: alçak tavan, uzun arka cam
roof = lambda x, z: 1.262 - .064 * ((x + .40) / .56) ** 2 - .050 * (z / .6) ** 2
G = Shell(.792, [(.835, .0, False), (1.03, .055, False), (1.185, .165, False)], [(.84, 1.02), (.95, .78), (1.08, .47), (1.19, .175)], [(.86, -1.84), (.95, -1.55), (1.07, -1.24), (1.185, -.93)], roof, corner=(.42, .46), sq=(3.0, 3.0), r=.060, cols=(18, 9, 9), rows=3, top=6, arc=4)
cab = Part('kabin'); G.build(cab); c.soften('body', cab); P = lambda f: f.material_index == 0
c.window(SIDE, rounded([(-.60, .925), (.64, .905), (.22, 1.105), (-.06, 1.166), (-.60, 1.160)], [.02, .05, .10, .10, .02]), cab)
c.window(SIDE, rounded([(-1.22, .945), (-.67, .927), (-.67, 1.157), (-.86, 1.130)], [.07, .02, .02, .08]), cab)
c.window(FRONT(), rounded([(-.2, .880), (.690, .880), (.545, 1.140), (.32, 1.205), (-.2, 1.215)], [0, .06, .10, .1, 0]), cab, keep=lambda f: P(f) and f.normal.x > .16)
c.window(REAR(), rounded([(-.2, .950), (.60, .950), (.490, 1.140), (.30, 1.185), (-.2, 1.195)], [0, .08, .10, .1, 0]), cab, keep=lambda f: P(f) and f.normal.x < -.25)
c.join(cab)
c.arches(b)
bmesh.ops.delete(b.bm, geom=region(b, TOP, [(-1.05, -.1), (.47, -.1), (.44, .66), (-1.05, .66)], lambda f: P(f) and f.calc_center_median().y < .97, facing=.5), context='FACES')      # kabinin içi açık
# paneller
FS, RS = .505, .500
c.panel(1, SIDE, rounded([(-.66, .215), (.66, .215), (.76, .33), (.745, 1.0), (-.63, 1.0), (-.74, .50)], [.05, .06, .05, 0, 0, .1]))
c.panel(2, TOP, rounded([(.90, -.1), (1.86, -.1), (1.80, .34), (1.62, .60), (.84, .705)], [0, 0, .12, .10, .02]), keep=lambda f: P(f) and f.normal.y > .5 and f.calc_center_median().x > .78)
c.panel(3, TOP, rounded([(-2.115, -.1), (-1.74, -.1), (-1.68, .62), (-1.98, .66), (-2.10, .45)], [0, 0, .04, .10, .15]), keep=lambda f: P(f) and f.normal.y > .5)
c.panel(4, SIDE, circle(-1.44, .835, .058, 14), keep=lambda f: P(f) and f.normal.z > .3)
c.seams()
# farlar: badem oyuk, iki mercek, altta ince gündüz ışığı
FL = FRONT(.55, 2.05)
f = region(b, FL, rounded([(.555, .550), (.800, .575), (.985, .655), (.960, .705), (.780, .690), (.575, .610)], [.03, .08, .03, .03, .10, .03]), P)
recess(b, f, .060, (-.80, -.05, -.45), 'black', 'black', 'cover', .006, flat=.2)
for u, v, r in ((.665, .598, .036), (.775, .632, .040)): c.round_lamp(b, FL, u, v, r, sink=.022, tilt=.5, seg=16)
c.round_lamp(b, FL, .885, .664, .026, sink=.018, mat='amber', tilt=.6, seg=12)
c.strip(b, FL, rounded([(.580, .556), (.80, .584), (.955, .650), (.950, .658), (.80, .594), (.580, .567)], .003), -.012, 'drl', False)
# burun çizgisi: ince hava yarığı
f = region(b, FRONT(), rounded([(-.05, .548), (.30, .548), (.30, .580), (-.05, .580)], 0), P); recess(b, f, .05, (-1, 0, 0), 'black', 'mesh', None)
# arka: füme pano, her yanda iki halka stop
f = region(b, REAR(.0), rounded([(-.05, .655), (.700, .655), (.735, .700), (.715, .800), (-.05, .800)], [0, .04, .04, .04, 0]), P); recess(b, f, .030, (1, 0, 0), 'black', 'black', None, .007, 'trim', flat=.2)
for u, r in ((.585, .060), (.425, .052)):
    c.round_lamp(b, REAR(), u, .728, r, sink=.018, mat='tailOn', ring='trim', tilt=.6, seg=16)
for v0, v1, m in ((.735, .775, 'amber'), (.680, .720, 'rev')): c.strip(b, REAR(), rounded([(.265, v0), (.345, v0), (.345, v1), (.265, v1)], .008), -.018, m, False)
c.handle(-.50, .735, flush=True); c.mirror_unit(.52, .905, .745, (.13, .115, .19), 'paint', .12)
for z in (.10, -.44): b.box((.50, .010, .014), (.86, .905, z + .17), 'black', .003, (0, 1.22, .30))
c.interior(.24, .87, -1.35, .92, .78, seat_x=-.20, dash=.52, roof=1.235); b.box((.02, .62, 1.36), (-1.06, .56, 0), 'seat', 0)      # bagaj perdesi
# tamponlar
def cooler(p, x, y, h, w):
    """Ön soğutucu: koyu gövde, yatay parlak kanallar, yan depolar."""
    p.box((.03, h, w), (x, y, 0), 'trim', 0)
    for i in range(6): p.box((.008, h * .06, w * .84), (x + .017, y + h * (i / 5 - .5) * .84, 0), 'chrome', 0)
    p.box((.04, h * 1.02, w * .07), (x + .004, y, w * .465), 'chrome', .008)
NF = [NOSE, [(.115, 2.02), (.17, 2.075), (.34, 2.085), (.48, 2.052), (.60, 1.985), (.68, 1.90)], [(.085, 2.03), (.14, 2.115), (.30, 2.115), (.46, 2.062), (.60, 1.985), (.68, 1.90)]]
def bump_f(k):
    sh = body(curve(NF[k]), curve(TAIL), [.160, .125, .095][k], [.045, .020, .004][k]); p = c.bumper(f'front{k}', sh, FS); FR = FRONT()
    if k == 0:
        c.cut_bumper(FS)
        f = region(p, FR, rounded([(-.05, .215), (.40, .215), (.47, .270), (.40, .345), (-.05, .345)], [0, .03, .05, .04, 0])); recess(p, f, .08, (-1, 0, 0), 'black', 'mesh', None, .008)
        f = region(p, FRONT(.35, 2.05), rounded([(.615, .255), (.745, .255), (.755, .320), (.625, .320)], .03)); recess(p, f, .04, (-1, 0, -.3), 'black', 'reflect', 'cover', .005); c.round_lamp(p, FRONT(.35, 2.05), .685, .287, .026, sink=.014, tilt=.4, seg=14)
        c.strip(p, SIDE, rounded([(1.70, .425), (1.80, .420), (1.80, .445), (1.70, .450)], .006), .004, 'amber')
    if k == 1:
        f = region(p, FR, rounded([(-.05, .175), (.42, .175), (.52, .260), (.44, .400), (-.05, .400)], [0, .04, .08, .06, 0])); recess(p, f, .11, (-1, 0, 0), 'black', 'mesh', None, .010, 'paint'); cooler(p, 1.985, .29, .10, .80)
        f = region(p, FRONT(.4, 2.07), rounded([(.63, .190), (.82, .215), (.80, .370), (.66, .345)], .035)); recess(p, f, .07, (-1, 0, -.3), 'black', 'black', None, .008); c.round_lamp(p, FRONT(.4, 2.07), .725, .280, .034, sink=.03, tilt=.3)
        c.lip_along(p, sh, .105, .135, .040, 'black', 1.0, 2.0)
    if k == 2:
        for q0, q1, q2, q3 in ((-.05, .30, .34, -.05), (.375, .600, .560, .415)):
            f = region(p, FR, rounded([(q0, .140), (q1, .140), (q2, .425 if q0 < 0 else .395), (q3, .430 if q0 < 0 else .420)], [0 if q0 < 0 else .03, .03, .04, 0 if q0 < 0 else .03])); recess(p, f, .13, (-1, 0, 0), 'black', 'mesh', None, .009, 'paint')
        cooler(p, 1.955, .28, .18, 1.0)
        f = region(p, FRONT(.6, 2.09), rounded([(.80, .150), (.93, .170), (.93, .400), (.83, .420)], .02)); recess(p, f, .08, (-1, 0, -.6), 'black', 'black', None, .006)
        c.lip_along(p, sh, .066, .084, lambda q: .080, 'carbon', .985, 2.0)
        for y in (.23, .34): p.plate([(1.72, y - .01, .868), (1.90, y - .025, .775), (1.93, y - .025, .86), (1.70, y + .03, .955)], 'carbon', .007)
def bump_r(k):
    n = [TAIL, [(.13, -2.09), (.20, -2.185), (.46, -2.185), (.52, -2.145), (.66, -2.150), (.80, -2.135), (.92, -2.10)], [(.12, -2.08), (.22, -2.205), (.44, -2.20), (.52, -2.145), (.66, -2.150), (.80, -2.135), (.92, -2.10)]][k]
    sh = body(curve(NOSE), curve(n), [.160, .140, .125][k], [.045, .018, .004][k]); p = c.bumper(f'rear{k}', sh, RS, False); R = REAR()
    if k == 0:
        c.cut_bumper(RS, False)
        f = region(p, R, rounded([(-.05, .05), (.50, .05), (.46, .235), (-.05, .235)], [0, 0, .05, 0])); recess(p, f, .06, (1, 0, 0), 'black', 'black', None, .006)
        c.strip(p, R, rounded([(.50, .345), (.66, .345), (.66, .372), (.50, .372)], .008), .004, 'tail')
    if k == 1:
        f = region(p, R, rounded([(-.05, .05), (.56, .05), (.62, .16), (.52, .285), (-.05, .285)], [0, 0, .03, .06, 0])); recess(p, f, .10, (1, 0, 0), 'black', 'black', None, .008)
        f = region(p, REAR(.4, -2.18), rounded([(.63, .30), (.78, .32), (.76, .41), (.64, .40)], .02)); recess(p, f, .04, (.9, 0, -.4), 'black', 'mesh', None, .006)
        for z in (.0, .22, .44): p.plate([(-2.17, .145, z), (-1.98, .15, z), (-2.02, .27, z), (-2.12, .25, z)], 'black', .010, (0, 0, 1))
    if k == 2:
        f = region(p, R, rounded([(-.05, .05), (.62, .05), (.56, .335), (-.05, .335)], [0, 0, .07, 0])); recess(p, f, .18, (1, 0, 0), 'carbon', 'black', None, .010, 'carbon')
        for z in (.0, .16, .32, .48): p.plate([(-2.27, .095, z), (-1.90, .115, z), (-1.94, .31, z), (-2.17, .28, z)], 'carbon', .009, (0, 0, 1))
        p.box((.42, .012, 1.14), (-2.07, .110, 0), 'carbon', .004, (0, 0, -.08)); c.lip_along(p, sh, .115, .135, .045, 'carbon', -.55, .01)
for k in range(3): bump_f(k); bump_r(k)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ekler.py')).read())
ekler(c, S, H, half, top, sill=.160, hood=(.95, 1.78, .60), deck=(-2.11, -1.72, .70), roof=(roof, -.95, .55), spoilers=(1, 2, 3))
c.pipe(0, -2.155, .205, [-.40], .036); c.pipe(1, -2.21, .205, [-.44, .44], .044); c.pipe(2, -2.22, .225, [-.080, .080], .055)
c.plates_at(.455, .728, 2.082, -2.150)
c.finish()
