# Ardeno GT5: 2017, keskin kama fastback, 3 kapı. İkiye bölünmüş far (üstte bıçak, altta projektör kulesi), boydan boya stop.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from arac import *
import arac; arac.SADE = 1.2

c = Car('ardeno', 2.04, -1.97, 1.27, -1.33, .355, .762)
top = curve([(-2.0, .985), (-1.75, 1.000), (-1.0, .985), (.4, .945), (.95, .905), (1.5, .835), (1.9, .745), (2.04, .700)])
def H(x, z):
    q = abs(z); h = top(x) + .020 * (1 - (z / .85) ** 2)
    return h + (.020 * smooth((q - (.30 + .06 * (2 - x))) / .035) * (1 - smooth((q - .56) / .12)) * smooth((x - .85) / .2) * (1 - smooth((x - 1.45) / .35)) if x > .85 else 0)      # kaputta iki kırık omurga
arch = lambda x, y: sum(w * smooth(1 - max(0, math.hypot(x - q, y - .355) - .395) / .17) for q, w in ((1.27, .042), (-1.33, .052))) * smooth((y - .13) / .2)
half = curve([(-1.97, .800), (-1.5, .858), (-.9, .862), (.6, .860), (1.35, .858), (1.75, .838), (2.04, .790)])
ys = lambda x: top(x) - .050
def body(nose, tail, y0=.155, inn=.040):
    return Shell(half, [(y0, inn, False), (.280, .004, False), (.470, .026, False), (lambda x: .700 - .035 * x - .05 * smooth((x - 1.2) / .8), -.006, True), (ys, .050, False)], nose, tail, H, corner=(.52, .40), sq=(3.0, 3.6), r=.048, extra=arch, cols=(26, 9, 8), rows=4, top=4, arc=3)
NOSE = [(.155, 1.965), (.27, 2.030), (.46, 2.040), (.60, 2.020), (.70, 1.950), (.80, 1.90)]; TAIL = [(.155, -1.86), (.30, -1.950), (.50, -1.965), (.68, -1.915), (.72, -1.915), (.82, -1.945), (1.0, -1.900)]
S = body(curve(NOSE, .6), curve(TAIL, .5)); b = c.body
S.build(b); c.soften_shell('body', S); c.keep_source(b); c.plates_at(.375, .590, 2.060, -1.952)
rp = curve([(-1.40, 1.195), (-1.15, 1.265), (-.80, 1.332), (-.45, 1.364), (-.12, 1.356), (.06, 1.318), (.20, 1.262)])
roof = lambda x, z: rp(x) - .034 * (z / .58) ** 2
G = Shell(curve([(-1.80, .700), (-1.2, .770), (.4, .780), (1.0, .755)]), [(lambda x: H(x, .72) - .012, .0, False), (lambda x: lerp(H(x, .7), rp(clamp(x, -1.1, .05)), .55), .080, False), (lambda x: rp(clamp(x, -1.12, .05)) - .042, .175, False)], [(.90, 1.045), (1.05, .72), (1.18, .42), (1.29, .15), (1.34, .04)], [(.98, -1.780), (1.08, -1.585), (1.18, -1.36), (1.26, -1.15), (1.32, -1.0)], roof, corner=(.36, .34), sq=(4.0, 4.0), r=.050, cols=(16, 7, 7), rows=3, top=4, arc=3)
cab = Part('kabin'); G.build(cab); c.soften_shell('body', G); P = lambda f: f.material_index == 0
c.window(SIDE, rounded([(-.44, 1.005), (.64, .970), (.61, 1.010), (.06, 1.250), (-.44, 1.282)], [.015, .02, .02, .06, .015]), cab, keep=lambda f: P(f) and f.normal.z > .3)
c.window(SIDE, rounded([(-1.28, 1.105), (-1.10, 1.030), (-.50, 1.008), (-.50, 1.280), (-.84, 1.262)], [.015, .03, .015, .015, .05]), cab, keep=lambda f: P(f) and f.normal.z > .3)
c.window(FRONT(), rounded([(-.2, .945), (.680, .945), (.535, 1.252), (-.2, 1.292)], [0, .04, .05, 0]), cab, keep=lambda f: P(f) and f.normal.x > .3)
c.window(REAR(), rounded([(-.2, 1.022), (.590, 1.022), (.500, 1.222), (-.2, 1.262)], [0, .04, .05, 0]), cab, keep=lambda f: P(f) and f.normal.x < -.12 and f.calc_center_median().x < -.9)
c.join(cab)
c.arches(b)
c.panel(1, SIDE, rounded([(-.56, .215), (.66, .215), (.78, .36), (.72, 1.0), (-.56, 1.0)], [.03, .03, .05, 0, 0]), keep=lambda f: P(f) and f.normal.z > .2)
c.panel(2, TOP, rounded([(1.0, -.1), (1.80, -.1), (1.77, .40), (1.58, .640), (1.0, .755)], [0, 0, .08, .1, 0]), keep=lambda f: P(f) and f.normal.y > .05 and f.calc_center_median().x > .9 and f.calc_center_median().y < 1.0)
c.panel(3, REAR(), [(-.1, .660), (.56, .660), (.64, .84), (.655, .99), (.545, 1.288), (-.1, 1.300)], keep=lambda f: P(f) and f.calc_center_median().x < -.8)
c.panel(4, SIDE, [(-1.42, .790), (-1.29, .800), (-1.29, .915), (-1.40, .905)]); c.seams(); FS, RS = .490, .520
R1, R2 = (-1, 0, 0), (1, 0, 0); ya, x0 = .62, 2.03
# burun altı ince siyah çizgi ve iki yanda bıçak far
f = region(b, FRONT(), [(-.05, .578), (.40, .588), (.40, .612), (-.05, .600)], P); recess(b, f, .03, R1, 'black', 'black', None, .004)
f = region(b, FRONT(ya, x0), rounded([(.375, .565), (.600, .580), (.980, .668), (.960, .706), (.600, .634), (.360, .618)], [.01, .03, .01, .01, .04, .01]), P, facing=-.2)
recess(b, f, .035, (-.82, 0, -.45), 'black', 'black', 'cover', .005)
c.strip(b, FRONT(ya, x0), [(.390, .572), (.600, .587), (.955, .668), (.950, .678), (.600, .598), (.390, .584)], -.012, 'drl', False)
for u, v in ((.480, .604), (.565, .611), (.650, .622)): c.round_lamp(b, FRONT(ya, x0), u, v, .013, sink=.014, tilt=.1, seg=8)
c.strip(b, FRONT(ya, x0), [(.760, .640), (.900, .668), (.900, .684), (.760, .655)], -.014, 'amber', False)
P0, n0 = c.on(FRONT(), .002, .652); b.plate([(P0.x + .004, .668, 0), (P0.x + .008, .640, -.052), (P0.x + .010, .632, -.030), (P0.x + .008, .646, 0), (P0.x + .010, .632, .030), (P0.x + .008, .640, .052)], 'chrome', .008, (1, 0, 0), 0)
# arka: siyah oyuk şerit, içinde boydan boya ışık çizgisi ve yanlarda açılı bloklar
f = region(b, REAR(), rounded([(-.05, .735), (.735, .735), (.780, .840), (-.05, .820)], [0, .015, .02, 0]), P); recess(b, f, .035, R2, 'black', 'black', 'cover', .006)
c.strip(b, REAR(), [(-.05, .792), (.745, .806), (.750, .822), (-.05, .806)], -.014, 'tailOn', False)
for u in (.46, .55, .64): c.strip(b, REAR(), [(u, .746), (u + .055, .746), (u + .078, .790), (u + .023, .790)], -.016, 'tail', False)
c.strip(b, REAR(), [(.35, .748), (.43, .748), (.44, .785), (.36, .785)], -.016, 'rev', False)
c.handle(-.42, .800, True); c.mirror_unit(.56, .975, .735, (.12, .120, .20), 'paint', .45)
for z0 in (.12, -.46): b.box((.018, .010, .54), (.985, .962, z0 + .12), 'black', .003, (0, .18, 0))
b.plate([(-.93, 1.302, .011), (-1.075, 1.345, .011), (-1.10, 1.345, .011), (-1.09, 1.272, .011)], 'black', .022, (0, 0, 1), .004)
c.interior(.255, .94, -1.40, .98, .76, seat_x=-.06, dash=.64, roof=1.30)
def canard(p, sh, x0, x1, y, up=.03, w=.065):                        # yüzeye oturan küçük kanatçık
    p.plate([(x0, y + up, sh.skin(x0, y) - .015), (x1, y - .01, sh.skin(x1, y) - .015), (x1 + (.02 if x1 > 0 else -.02), y - .01, sh.skin(x1, y) + w * .5), (x0, y + up * 1.7, sh.skin(x0, y) + w)], 'carbon', .007)
def bump_f(k):
    n = [NOSE, [(.115, 1.985), (.20, 2.050), (.42, 2.058), (.49, 2.036), (.60, 2.020), (.70, 1.950), (.80, 1.90)], [(.085, 2.010), (.16, 2.075), (.38, 2.072), (.49, 2.036), (.60, 2.020), (.70, 1.950), (.80, 1.90)]][k]
    sh = body(curve(n, .6), curve(TAIL, .5), [.155, .120, .085][k], [.040, .012, .0][k]); p = c.bumper(f'front{k}', sh, FS); c.soften_shell(f'front{k}', sh); c.cut_bumper(FS) if not k else None; FY = FRONT(.35, 2.03)
    def tower(u, y0, y1, w, lean, rs):                           # dikey projektör kulesi
        f = region(p, FY, rounded([(u - w, y0), (u + w * .8, y0 + .01), (u + w + lean, y1), (u - w * .7 + lean, y1)], .018), facing=-.1); recess(p, f, .05, (-.95, 0, -.3), 'black', 'black', 'cover', .006)
        for r, t in rs: c.round_lamp(p, FY, u + lean * t, lerp(y0, y1, t), r, sink=.02, tilt=.1, seg=10)
    if k == 0:
        f = region(p, FRONT(), rounded([(-.05, .200), (.42, .200), (.52, .330), (.44, .450), (-.05, .450)], [0, .02, .02, .02, 0])); recess(p, f, .07, R1, 'black', 'mesh', None, .010, 'trim')
        for y in (.262, .325): p.box((.02, .010, .92 if y > .3 else .84), (1.995, y, 0), 'trim', .003)
        tower(.690, .275, .445, .060, .015, ((.036, .30), (.030, .76)))
    if k == 1:
        f = region(p, FRONT(), rounded([(-.05, .160), (.48, .160), (.55, .265), (.40, .455), (-.05, .455)], [0, .02, .02, .02, 0])); recess(p, f, .10, R1, 'black', 'mesh', None, .012, 'chrome')
        p.box((.02, .016, .98), (2.010, .262, 0), 'black', .004); tower(.715, .300, .450, .055, .015, ((.034, .28), (.028, .76)))
        f = region(p, FY, rounded([(.60, .165), (.78, .180), (.77, .262), (.64, .255)], .012), facing=-.1); recess(p, f, .06, (-.95, 0, -.3), 'black', 'black', None, .006)
        c.lip_along(p, sh, .095, .122, .042, 'black', 1.0, 2.0)
    if k == 2:
        f = region(p, FRONT(), rounded([(-.05, .125), (.54, .125), (.50, .270), (.33, .460), (-.05, .460)], [0, .02, .03, .03, 0])); recess(p, f, .13, R1, 'black', 'mesh', None, .010, 'carbon')
        p.box((.03, .22, .90), (1.960, .28, 0), 'chrome', .008); tower(.700, .335, .455, .060, .018, ((.032, .26), (.026, .78)))
        f = region(p, FY, rounded([(.595, .125), (.800, .145), (.775, .305), (.61, .290)], .015), facing=-.1); recess(p, f, .12, (-.95, 0, -.3), 'black', 'mesh', None, .008, 'carbon')
        c.lip_along(p, sh, .058, .078, lambda t: .070 + .045 * smooth((t - 1.35) * 4), 'carbon', .985, 2.0)
        for y in (.20, .30): canard(p, sh, 1.72, 1.86, y + .02)
def bump_r(k):
    n = [TAIL, [(.13, -1.87), (.24, -1.980), (.46, -1.985), (.52, -1.962), (.68, -1.915), (.72, -1.915), (.82, -1.945), (1.0, -1.900)], [(.11, -1.87), (.22, -1.995), (.44, -1.995), (.52, -1.962), (.68, -1.915), (.72, -1.915), (.82, -1.945), (1.0, -1.900)]][k]
    sh = body(curve(NOSE, .6), curve(n, .5), [.155, .135, .115][k], [.040, .012, .0][k]); p = c.bumper(f'rear{k}', sh, RS, False); c.soften_shell(f'rear{k}', sh); c.cut_bumper(RS, False) if not k else None
    if k == 0:
        f = region(p, REAR(), rounded([(-.05, .1), (.64, .1), (.70, .225), (.58, .315), (-.05, .315)], [0, 0, .02, .03, 0])); recess(p, f, .05, R2, 'black', 'black', None, .006)
        c.strip(p, REAR(.4, -1.95), [(.60, .385), (.77, .385), (.77, .402), (.60, .402)], .005, 'tail')
    if k == 1:
        f = region(p, REAR(), rounded([(-.05, .08), (.66, .08), (.72, .250), (.50, .350), (-.05, .350)], [0, 0, .02, .03, 0])); recess(p, f, .09, R2, 'black', 'mesh', None, .012, 'chrome')
        f = region(p, REAR(.4, -1.96), [(.70, .375), (.79, .375), (.79, .475), (.735, .475)], facing=-.1); recess(p, f, .04, (.92, 0, -.4), 'black', 'tail', None, .005)
        for z in (.16, .34): p.plate([(-1.985, .150, z), (-1.80, .165, z), (-1.82, .26, z), (-1.95, .25, z)], 'black', .010, (0, 0, 1))
    if k == 2:
        f = region(p, REAR(), rounded([(-.05, .05), (.70, .05), (.74, .260), (.42, .390), (-.05, .390)], [0, 0, .02, .04, 0])); recess(p, f, .17, R2, 'carbon', 'black', None, .010, 'carbon')
        for z in (.14, .30, .46, .60): p.plate([(-2.05, .085, z), (-1.68, .105, z), (-1.72, .31 - z * .1, z), (-1.98, .30 - z * .12, z)], 'carbon', .009, (0, 0, 1))
        p.box((.42, .012, 1.30), (-1.88, .100, 0), 'carbon', .004, (0, 0, -.08)); p.box((.03, .05, .05), (-1.99, .20, 0), 'tail', .01)
        for y in (.30, .39): canard(p, sh, -1.76, -1.88, y)
for k in range(3): bump_f(k); bump_r(k)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ekler.py')).read())
ekler(c, S, H, half, top, sill=.155, hood=(1.06, 1.80, .58), deck=None, roof=(roof, -1.05, .53), spoilers=(3, 4, 5))
c.pipe(0, -1.975, .205, [-.50], .030); c.pipe(1, -2.005, .215, [-.54, .54], .040); c.pipe(2, -2.03, .245, [-.075, .075], .050)
c.finish(angle=26)
