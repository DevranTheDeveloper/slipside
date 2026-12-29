# Volken 23 Kompakt: 1988, köşeli kupe. Dik burun, dörtlü yuvarlak far, ince direkler, üç hacim.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from arac import *

c = Car('volken', 2.05, -2.12, 1.24, -1.27, .325, .745)
top = curve([(-2.12, .925), (-1.95, .945), (-1.2, .955), (.75, .915), (1.5, .855), (2.0, .785)], .9)
H = lambda x, z: top(x) + .022 * (1 - (z / .85) ** 2) + (.012 * (1 - smooth((abs(z) - .40) / .05)) if x > .75 else 0)      # kaputta geniş, alçak kabarıklık
arch = lambda x, y: sum(.034 * smooth(1 - max(0, math.hypot(x - q, y - .325) - .375) / .13) for q in (1.24, -1.27)) * smooth((y - .15) / .2)
half = curve([(-2.12, .800), (-1.7, .838), (-1.0, .842), (.9, .842), (1.7, .828), (2.05, .795)])
ys = lambda x: top(x) - .035
def body(nose, tail, y0=.175, inn=.035):
    return Shell(half, [(y0, inn, False), (.30, .006, False), (.575, .0, True), (.590, .006, True), (lambda x: ys(x) - .06, .022, False), (ys, .034, False)], nose, tail, H, corner=(.34, .34), sq=(7, 7), r=.035, extra=arch, cols=(38, 10, 10), rows=3, top=5, arc=3)
NOSE = [(.17, 2.02), (.30, 2.065), (.50, 2.065), (.515, 2.045), (.60, 2.05), (.76, 2.015)]; TAIL = [(.17, -2.06), (.30, -2.13), (.50, -2.13), (.515, -2.11), (.70, -2.12), (.92, -2.07)]
S = body(curve(NOSE, .3), curve(TAIL, .3)); b = c.body
S.build(b); c.keep_source(b)
# kabin
roof = lambda x, z: 1.322 - .045 * ((x + .38) / .75) ** 2 - .030 * (z / .6) ** 2
belt = lambda x: H(x, .7) - .010
G = Shell(.775, [(belt, .0, False), (lambda x: 1.12, .075, False), (lambda x: 1.268, .165, False)], [(.93, .88), (1.05, .60), (1.18, .325), (1.27, .13)], [(.94, -1.56), (1.05, -1.36), (1.18, -1.13), (1.27, -.98)], roof, corner=(.30, .26), sq=(5, 5), r=.045, cols=(26, 10, 10), rows=4, top=6, arc=3)
cab = Part('kabin'); G.build(cab); c.cab = BVHTree.FromBMesh(cab.bm)
c.window(SIDE, rounded([(-.40, .985), (.53, .965), (.20, 1.215), (-.40, 1.235)], [.02, .03, .05, .02]), cab)
c.window(SIDE, rounded([(-1.22, 1.0), (-.47, .987), (-.47, 1.235), (-.93, 1.222)], [.05, .02, .02, .06]), cab)
c.window(FRONT(), rounded([(-.2, .955), (.665, .955), (.520, 1.245), (-.2, 1.262)], [0, .05, .06, 0]), cab, keep=lambda f: f.material_index == 0 and f.normal.x > .35)
c.window(REAR(), rounded([(-.2, .985), (.640, .985), (.515, 1.235), (-.2, 1.252)], [0, .05, .06, 0]), cab, keep=lambda f: f.material_index == 0 and f.normal.x < -.3)
c.join(cab)
c.arches(b, flat=.12)
# paneller: kapı, kaput, bagaj; alt eteği gövdede kalır
P = lambda f: f.material_index == 0
c.panel(1, SIDE, [(-.52, .235), (.68, .235), (.74, .30), (.74, 1.0), (-.52, 1.0)])
c.panel(2, TOP, [(.80, -.1), (1.93, -.1), (1.93, .735), (.80, .775)], keep=lambda f: P(f) and f.calc_center_median().x > .7)
c.panel(3, TOP, [(-2.02, -.1), (-1.60, -.1), (-1.60, .745), (-2.02, .745)], keep=lambda f: P(f) and f.normal.y > .5)
c.panel(4, SIDE, rounded([(-1.52, .72), (-1.36, .72), (-1.36, .86), (-1.52, .86)], .02))
c.seams(); FS, RS = .515, .505
# far bandı: siyah oyuk içinde dört yuvarlak far, ortada yatay ızgara
f = region(b, FRONT(), rounded([(-.05, .575), (.70, .575), (.70, .725), (-.05, .725)], [0, .012, .012, 0]))
recess(b, f, .05, (-1, 0, 0), 'black', 'black', None, .008, 'trim', flat=.6)
for z in (.615, .475): c.round_lamp(b, FRONT(), z, .650, .058 if z > .5 else .052, sink=.018)
for i in range(5): b.box((.030, .007, .76), (2.018, .598 + i * .026, 0), 'trim', .002)
b.box((.034, .118, .012), (2.02, .650, .405), 'chrome', .003); b.box((.036, .118, .10), (2.022, .650, 0), 'trim', .004); b.box((.03, .03, .055), (2.032, .650, 0), 'chrome', .004)
f = region(b, FRONT(.75, 2.05), [(.610, .580), (.790, .580), (.790, .720), (.610, .720)], P); recess(b, f, .02, (-.7, 0, -.7), 'black', 'amber', 'cover', .005)
# arka: iki yanda bölmeli stop, arada siyah pano
f = region(b, REAR(), rounded([(-.05, .600), (.36, .600), (.36, .800), (-.05, .800)], [0, .01, .01, 0]), P); recess(b, f, .018, (1, 0, 0), 'black', 'black', None, .0)
for u0, u1, v0, v1, m in ((.375, .485, .600, .800, 'rev'), (.495, .620, .705, .800, 'tailOn'), (.495, .620, .600, .697, 'tail'), (.630, .765, .705, .800, 'tail'), (.630, .765, .600, .697, 'amber')):
    f = region(b, REAR(), rounded([(u0, v0), (u1, v0), (u1, v1), (u0, v1)], .008), P); recess(b, f, .016, (1, 0, 0), 'black', m, 'cover', .004)
# krom ve lastik çıtalar, kollar, ayna
for x0, x1 in ((-.51, .73), (.75, .845), (-.875, -.535)): b.box((x1 - x0 - .008, .034, .016), ((x0 + x1) / 2, .583, .846), 'trim', .006)
c.handle(-.37, .80, mat='trim'); c.mirror_unit(.50, .965, .715, (.11, .115, .18), 'paint', .75)
b.tube([(x, 1.258, G.side(x, 1.258) + .002) for x in (.10, -.2, -.5, -.8, -.93)], .005, 'trim', 5)
for z in (.12, -.42): b.box((.52, .012, .016), (.80 - .06, .955, z + .16), 'black', .003, (0, 1.25, .25))
b.tube([(-1.75, .965, -.60), (-1.80, 1.28, -.60)], .0035, 'black', 5)
# iç mekân
c.interior(.27, .93, -1.45, .95, .76, seat_x=-.05, dash=.62, roof=1.30)
# tamponlar
def bump_f(k):
    n = [NOSE, [(.13, 2.06), (.17, 2.085), (.30, 2.085), (.50, 2.075), (.515, 2.045), (.76, 2.015)], [(.09, 2.09), (.13, 2.12), (.28, 2.115), (.42, 2.10), (.50, 2.075), (.515, 2.045), (.76, 2.015)]][k]
    p = c.bumper(f'front{k}', body(curve(n, .3), curve(TAIL, .3), [.175, .135, .095][k], [.035, .012, .002][k]), FS); c.cut_bumper(FS) if not k else None
    if k == 0:
        c.strip(p, FRONT(), [(-.05, .395), (1, .395), (1, .455), (-.05, .455)], .022, 'black'); c.strip(p, SIDE, [(1.60, .395), (1.78, .395), (1.78, .455), (1.60, .455)], .020, 'black')
        f = region(p, FRONT(), rounded([(-.05, .215), (.42, .215), (.40, .315), (-.05, .315)], [0, .02, .02, 0])); recess(p, f, .06, (-1, 0, 0), 'black', 'mesh', None, .006)
        f = region(p, FRONT(), rounded([(.50, .235), (.64, .235), (.64, .315), (.50, .315)], .012)); recess(p, f, .035, (-1, 0, 0), 'black', 'reflect', 'cover', .005); p.ball(.024, (2.045, .275, .57), 'lamp')
    if k == 1:
        f = region(p, FRONT(), rounded([(-.05, .175), (.50, .175), (.45, .400), (-.05, .400)], [0, .03, .04, 0])); recess(p, f, .09, (-1, 0, 0), 'black', 'mesh', None, .010, 'paint')
        for y in (.290,): p.box((.022, .016, .92), (2.080, y, 0), 'paint', .005)
        f = region(p, FRONT(), rounded([(.555, .200), (.70, .200), (.70, .360), (.575, .360)], .025)); recess(p, f, .06, (-1, 0, 0), 'black', 'black', None, .006); c_ = (2.052, .285, .632); p.lathe([(.040, .0), (.036, .006), (.030, -.012)], c_, 'chrome', 'x', 16); p.ball(.028, (2.045, .285, .632), 'lamp')
        c.lip_along(p, body(curve(n, .3), curve(TAIL, .3), .135, .012), .112, .140, .045, 'black', 1.0, 2.0)
    if k == 2:
        f = region(p, FRONT(), rounded([(-.05, .150), (.56, .150), (.50, .425), (-.05, .425)], [0, .03, .05, 0])); recess(p, f, .12, (-1, 0, 0), 'black', 'mesh', None, .010, 'paint')
        f = region(p, FRONT(.25, 2.1), rounded([(.60, .150), (.735, .165), (.715, .420), (.64, .425)], .02)); recess(p, f, .10, (-1, 0, -.1), 'black', 'black', None, .006)
        p.box((.03, .20, 1.04), (1.99, .29, 0), 'chrome', .01)
        c.lip_along(p, body(curve(n, .3), curve(TAIL, .3), .095, .002), .070, .088, lambda q: .085 + .02 * smooth((q - 1) * 2), 'carbon', .985, 2.0)
        for y, x in ((.24, 1.86), (.35, 1.87)): p.plate([(x - .10, y - .015, .80), (x + .12, y - .03, .765), (x + .13, y - .03, .86), (x - .10, y + .03, .915)], 'carbon', .007)
        for z in (.30,): p.tube([(2.10, .085, z), (2.035, .20, z)], .005, 'chrome', 5)
def bump_r(k):
    n = [TAIL, [(.15, -2.08), (.20, -2.145), (.49, -2.14), (.505, -2.11), (.92, -2.07)], [(.13, -2.06), (.20, -2.165), (.47, -2.155), (.505, -2.11), (.92, -2.07)]][k]
    sh = body(curve(NOSE, .3), curve(n, .3), [.175, .15, .13][k], [.035, .012, .002][k]); p = c.bumper(f'rear{k}', sh, RS, False); c.cut_bumper(RS, False) if not k else None
    if k == 0:
        c.strip(p, REAR(), [(-.05, .395), (1, .395), (1, .455), (-.05, .455)], .022, 'black'); c.strip(p, SIDE, [(-1.90, .395), (-1.62, .395), (-1.62, .455), (-1.90, .455)], .020, 'black')
        f = region(p, REAR(), rounded([(-.05, .1), (.60, .1), (.57, .245), (-.05, .245)], [0, 0, .03, 0])); recess(p, f, .05, (1, 0, 0), 'black', 'black', None)
    if k == 1:
        f = region(p, REAR(), rounded([(-.05, .1), (.62, .1), (.56, .285), (-.05, .285)], [0, 0, .05, 0])); recess(p, f, .08, (1, 0, 0), 'black', 'black', None, .008)
        c.strip(p, REAR(), rounded([(.50, .345), (.70, .345), (.70, .375), (.50, .375)], .006), .006, 'tail')
    if k == 2:
        f = region(p, REAR(), rounded([(-.05, .05), (.64, .05), (.58, .325), (-.05, .325)], [0, 0, .06, 0])); recess(p, f, .16, (1, 0, 0), 'carbon', 'black', None, .010, 'carbon')
        for z in (.0, .17, .34, .50): p.plate([(-2.21, .10, z), (-1.86, .115, z), (-1.90, .30, z), (-2.13, .27, z)], 'carbon', .009, (0, 0, 1))
        p.box((.40, .012, 1.16), (-2.02, .115, 0), 'carbon', .004, (0, 0, -.10)); c.lip_along(p, sh, .12, .14, .05, 'carbon', -.55, .01)
for k in range(3): bump_f(k); bump_r(k)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ekler.py')).read())
ekler(c, S, H, half, top, sill=.175, hood=(.86, 1.88, .70), deck=(-2.05, -1.62, .74), roof=(roof, -1.0, .58), spoilers=(1, 2, 3))
c.pipe(0, -2.15, .215, [-.46], .026); c.pipe(1, -2.17, .215, [-.50, .50], .038); c.pipe(2, -2.20, .235, [-.075, .075], .050)
c.plates_at(.360, .705, 2.09, -2.108)
c.finish()
