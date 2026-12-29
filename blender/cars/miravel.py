# Miravel H4: 2012, tek yay tavanlı yuvarlak hatchback, 3 kapı. Damla far, dolgun çamurluk, yuvarlak ikiz stop.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from arac import *
import arac; arac.SADE = 1.6

c = Car('miravel', 2.02, -1.91, 1.25, -1.31, .345, .742)
top = curve([(-1.95, .965), (-1.6, .985), (-.8, .970), (.5, .955), (1.05, .925), (1.45, .865), (1.78, .775), (2.02, .665)])
H = lambda x, z: top(x) + .030 * (1 - (z / .85) ** 2) + (.014 * bump(abs(z), .60 - .10 * clamp((x - 1.0) / .9), .13) if x > .8 else 0)
arch = lambda x, y: sum(w * smooth(1 - max(0, math.hypot(x - q, y - .345) - .385) / .24) for q, w in ((1.25, .040), (-1.31, .050))) * smooth((y - .14) / .24)
half = curve([(-1.91, .800), (-1.5, .850), (-.9, .855), (.6, .855), (1.3, .850), (1.7, .825), (2.02, .780)])
ys = lambda x: top(x) - .075
def body(nose, tail, y0=.165, inn=.050):
    return Shell(half, [(y0, inn, False), (.29, .010, False), (.44, .020, False), (.62, -.006, False), (lambda x: ys(x) - .05, .014, False), (ys, .036, False)], nose, tail, H, corner=(.60, .44), sq=(2.6, 3.0), r=.085, extra=arch, cols=(28, 11, 9), rows=3, top=5, arc=4)
NOSE = [(.16, 1.930), (.28, 1.990), (.42, 2.015), (.54, 2.005), (.66, 1.950), (.80, 1.86)]; TAIL = [(.16, -1.83), (.30, -1.905), (.48, -1.910), (.62, -1.880), (.80, -1.850), (.96, -1.780)]
S = body(curve(NOSE), curve(TAIL)); b = c.body
S.build(b); c.soften_shell('body', S); c.keep_source(b)
rp = curve([(-1.50, 1.345), (-1.35, 1.385), (-1.0, 1.436), (-.55, 1.466), (-.20, 1.464), (.05, 1.436), (.20, 1.392), (.32, 1.345)])
roof = lambda x, z: rp(x) - .040 * (z / .6) ** 2
G = Shell(curve([(-1.75, .735), (-1.2, .775), (.4, .775), (1.0, .745)]), [(lambda x: H(x, .72) - .012, .0, False), (lambda x: 1.18, .060, False), (lambda x: rp(clamp(x, -1.38, .20)) - .062, .160, False)], [(.92, 1.10), (1.05, .86), (1.20, .57), (1.34, .28), (1.40, .20)], [(.95, -1.735), (1.10, -1.655), (1.25, -1.54), (1.34, -1.42)], roof, corner=(.42, .40), sq=(3.2, 3.2), r=.085, cols=(18, 8, 7), rows=3, top=5, arc=4)
cab = Part('kabin'); G.build(cab); c.soften_shell('body', G); P = lambda f: f.material_index == 0
c.window(SIDE, rounded([(-.42, 1.010), (.64, .985), (.62, 1.030), (.14, 1.310), (-.42, 1.350)], [.03, .03, .03, .10, .02]), cab, keep=lambda f: P(f) and f.normal.z > .3)
c.window(SIDE, rounded([(-1.24, 1.080), (-.50, 1.012), (-.50, 1.348), (-1.00, 1.305)], [.07, .02, .02, .08]), cab, keep=lambda f: P(f) and f.normal.z > .3)
c.window(FRONT(), rounded([(-.2, .965), (.690, .965), (.545, 1.318), (-.2, 1.366)], [0, .06, .08, 0]), cab, keep=lambda f: P(f) and f.normal.x > .3)
c.window(REAR(), rounded([(-.2, 1.060), (.585, 1.060), (.500, 1.300), (-.2, 1.338)], [0, .08, .08, 0]), cab, keep=lambda f: P(f) and f.normal.x < -.25)
c.join(cab)
c.arches(b)
c.panel(1, SIDE, rounded([(-.55, .225), (.70, .225), (.79, .34), (.79, 1.0), (-.55, 1.0)], [.05, .03, .03, 0, 0]), keep=lambda f: P(f) and f.normal.z > .2)
c.panel(2, TOP, rounded([(1.02, -.1), (1.80, -.1), (1.80, .10), (1.66, .60), (1.02, .735)], [0, 0, .5, .34, 0], 10), keep=lambda f: P(f) and f.normal.y > .3 and f.calc_center_median().x > .9 and f.calc_center_median().y < 1.0)
c.panel(3, REAR(), rounded([(-.1, .620), (.52, .620), (.60, .80), (.655, 1.0), (.55, 1.40), (-.1, 1.40)], [0, .08, .05, .05, .06, 0]), keep=lambda f: P(f) and f.normal.x < -.25)
c.panel(4, SIDE, circle(-1.33, .845, .068, 16)); c.seams(); FS, RS = .500, .520
# damla far: kaputa doğru sivrilen derin mercek, içinde iki projektör ve alt kenarı izleyen ışık şeridi
ya, x0 = .62, 2.0
f = region(b, FRONT(ya, x0), rounded([(.455, .525), (.620, .545), (.900, .690), (.945, .765), (.780, .755), (.530, .655)], [.04, .07, .05, .02, .09, .05]), P, facing=-.1)
recess(b, f, .055, (-.8, -.05, -.45), 'black', 'reflect', 'cover', .006, 'trim', shrink=.08)
for u, v, r in ((.575, .597, .042), (.700, .655, .036)): c.round_lamp(b, FRONT(ya, x0), u, v, r, sink=.018, tilt=.15)
# orta nefes: iki ucu yukarı kıvrılan ince gülümseme
f = region(b, FRONT(), rounded([(-.05, .528), (.24, .535), (.43, .585), (.40, .618), (.22, .580), (-.05, .572)], [0, .06, .01, .01, .06, 0]), P); recess(b, f, .04, (-1, 0, 0), 'black', 'mesh', None, .006, 'chrome')
P0, n0 = c.on(FRONT(), .002, .618); b.lathe([(.036, -.004), (.034, .008), (.024, .010), (.0, .008)], (P0.x, .618, 0), 'chrome', 'x', 18, (0, 0, .5))
c.strip(b, FRONT(ya, x0), rounded([(.50, .548), (.62, .566), (.86, .700), (.85, .708), (.61, .578), (.50, .558)], [0, .04, 0, 0, .04, 0]), -.012, 'drl', False)
# arka: üst üste iki yuvarlak stop, siyah damla yuvada
f = region(b, REAR(.55, -1.88), rounded([(.560, .620), (.760, .640), (.790, .880), (.690, .930), (.600, .820)], [.06, .06, .07, .04, .06]), P, facing=-.1)
recess(b, f, .030, (.85, 0, -.5), 'black', 'black', 'cover', .006, 'trim')
for u, v, r, m in ((.672, .703, .056, 'tailOn'), (.700, .825, .052, 'tailOn')): c.round_lamp(b, REAR(.55, -1.88), u, v, r, sink=.014, mat=m, tilt=.1)
c.round_lamp(b, REAR(.55, -1.88), .608, .765, .021, sink=.012, mat='rev', tilt=.1)
c.handle(-.40, .815); c.mirror_unit(.60, 1.000, .730, (.13, .135, .20), 'paint', .05)
b.box((.05, .018, .22), (-1.862, .715, 0), 'chrome', .006)
for z0, a in ((.10, .20), (-.50, .20)): b.box((.018, .010, .56), (1.035, .980, z0 + .14), 'black', .003, (0, a, 0))
b.box((.05, .045, .012), (-1.25, 1.402, 0), 'black', .005, (0, 0, -.5)); b.tube([(-1.26, 1.405, 0), (-1.42, 1.58, 0)], .004, 'black', 5)
c.interior(.27, .95, -1.45, 1.05, .71, seat_x=-.02, dash=.70, roof=1.40)
def bump_f(k):
    n = [NOSE, [(.12, 1.955), (.22, 2.02), (.40, 2.040), (.50, 2.012), (.66, 1.950), (.80, 1.86)], [(.09, 1.985), (.18, 2.050), (.36, 2.060), (.50, 2.012), (.66, 1.950), (.80, 1.86)]][k]
    sh = body(curve(n), curve(TAIL), [.165, .13, .095][k], [.050, .020, .008][k]); p = c.bumper(f'front{k}', sh, FS); c.soften_shell(f'front{k}', sh); c.cut_bumper(FS) if not k else None; R = (-1, 0, 0)
    if k == 0:
        f = region(p, FRONT(), rounded([(-.05, .200), (.46, .215), (.58, .290), (.44, .325), (-.05, .305)], [0, .05, .04, .05, 0])); recess(p, f, .06, R, 'black', 'mesh', None, .008)
        f = region(p, FRONT(.4, 2.0), circle(.700, .285, .044, 16)); recess(p, f, .03, (-.9, 0, -.35), 'black', 'black', None, .007, 'chrome'); c.round_lamp(p, FRONT(.4, 2.0), .700, .285, .032, sink=.012, tilt=.1)
    if k == 1:
        f = region(p, FRONT(), rounded([(-.05, .165), (.50, .165), (.42, .420), (-.05, .435)], [0, .07, .10, 0])); recess(p, f, .09, R, 'black', 'mesh', None, .012, 'chrome')
        p.box((.02, .018, .84), (2.012, .300, 0), 'black', .006)
        f = region(p, FRONT(.4, 2.02), rounded([(.600, .190), (.760, .215), (.740, .400), (.640, .350)], [.03, .05, .04, .05]), facing=-.1); recess(p, f, .05, (-.9, 0, -.35), 'black', 'black', None, .006); c.round_lamp(p, FRONT(.4, 2.02), .690, .285, .036, sink=.02, tilt=.1)
        c.lip_along(p, sh, .105, .135, .040, 'black', 1.0, 2.0)
    if k == 2:
        f = region(p, FRONT(), rounded([(-.05, .140), (.30, .140), (.36, .300), (.26, .440), (-.05, .455)], [0, .05, .08, .08, 0])); recess(p, f, .12, R, 'black', 'mesh', None, .010, 'paint')
        f = region(p, FRONT(.35, 2.03), rounded([(.440, .135), (.780, .165), (.760, .425), (.500, .330)], [.04, .04, .05, .07]), facing=-.1); recess(p, f, .10, (-.95, 0, -.25), 'black', 'mesh', None, .008, 'paint')
        p.box((.03, .24, .62), (1.955, .29, 0), 'chrome', .01)
        c.lip_along(p, sh, .070, .090, lambda t: .060 + .035 * smooth((t - 1) * 2), 'carbon', .985, 2.0)
        c.strip(p, FRONT(.35, 2.03), [(.47, .225), (.79, .262), (.79, .272), (.47, .236)], .010, 'paint')
def bump_r(k):
    n = [TAIL, [(.14, -1.86), (.24, -1.935), (.44, -1.935), (.60, -1.885), (.80, -1.850), (.96, -1.780)], [(.12, -1.86), (.22, -1.950), (.42, -1.945), (.60, -1.885), (.80, -1.850), (.96, -1.780)]][k]
    sh = body(curve(NOSE), curve(n), [.165, .145, .125][k], [.050, .020, .008][k]); p = c.bumper(f'rear{k}', sh, RS, False); c.soften_shell(f'rear{k}', sh); c.cut_bumper(RS, False) if not k else None; R = (1, 0, 0)
    if k == 0:
        f = region(p, REAR(), rounded([(-.05, .1), (.62, .1), (.52, .265), (-.05, .265)], [0, 0, .08, 0])); recess(p, f, .05, R, 'black', 'black', None, .006)
        c.strip(p, REAR(.5, -1.9), rounded([(.60, .335), (.74, .335), (.74, .365), (.60, .365)], .012), .006, 'tail')
    if k == 1:
        f = region(p, REAR(), rounded([(-.05, .1), (.66, .1), (.52, .300), (-.05, .300)], [0, 0, .10, 0])); recess(p, f, .08, R, 'black', 'mesh', None, .012, 'chrome')
        for u in (.70,): c.round_lamp(p, REAR(.4, -1.92), u, .345, .034, sink=.010, mat='tail', tilt=.1)
    if k == 2:
        f = region(p, REAR(), rounded([(-.05, .05), (.68, .05), (.56, .335), (-.05, .335)], [0, 0, .09, 0])); recess(p, f, .16, R, 'carbon', 'black', None, .010, 'carbon')
        for z in (0, .19, .38, .54): p.plate([(-2.00, .100, z), (-1.66, .115, z), (-1.70, .29, z), (-1.92, .27, z)], 'carbon', .009, (0, 0, 1))
        p.box((.38, .012, 1.20), (-1.83, .112, 0), 'carbon', .004, (0, 0, -.08))
        f = region(p, REAR(.5, -1.93), rounded([(.62, .30), (.76, .32), (.76, .45), (.66, .43)], .025), facing=-.1); recess(p, f, .04, (.85, 0, -.5), 'black', 'black', None, .005)
for k in range(3): bump_f(k); bump_r(k)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ekler.py')).read())
ekler(c, S, H, half, top, sill=.165, hood=(1.08, 1.74, .56), deck=None, roof=(roof, -1.27, .52), spoilers=(3, 4, 5))
c.pipe(0, -1.93, .195, [-.42], .027); c.pipe(1, -1.96, .205, [-.44, .44], .038); c.pipe(2, -1.985, .225, [-.085, .085], .050)
c.plates_at(.400, .575, 2.050, -1.905)
c.finish()
