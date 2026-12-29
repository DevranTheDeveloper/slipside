# Taviro 20T: 2013, beş kapılı dik hatchback. Siyah direkler üstünde yüzen tavan, üç kare LED'li far, C biçimli stop, dik kanatlı geniş ağız.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from arac import *
import arac; arac.SADE = 1.3

c = Car('taviro', 1.84, -1.83, 1.22, -1.36, .345, .745); c.meta['wheelZ'][1] = .725
top = curve([(-1.85, 1.015), (-1.5, 1.030), (-.6, 1.010), (.5, .985), (.95, .955), (1.35, .885), (1.65, .805), (1.84, .730)])
H = lambda x, z: top(x) + .024 * (1 - (z / .85) ** 2) + (.012 * smooth((abs(z) - .34) / .08) * (1 - smooth((abs(z) - .56) / .12)) * smooth((x - .85) / .2) * (1 - smooth((x - 1.3) / .3)) if x > .85 else 0)
arch = lambda x, y: sum(w * smooth(1 - max(0, math.hypot(x - q, y - .345) - .385) / .16) for q, w in ((1.22, .036), (-1.36, .044))) * smooth((y - .14) / .2)
half = curve([(-1.83, .790), (-1.5, .842), (-1.0, .850), (.6, .850), (1.25, .848), (1.6, .822), (1.84, .775)])
ys = lambda x: top(x) - .056
def body(nose, tail, y0=.165, inn=.040):
    return Shell(half, [(y0, inn, False), (.300, .004, False), (.500, .024, False), (lambda x: .775 - .030 * x - .06 * smooth((x - 1.1) / .7), -.004, True), (ys, .042, False)], nose, tail, H, corner=(.46, .30), sq=(3.2, 4.2), r=.055, extra=arch, cols=(26, 10, 9), rows=4, top=4, arc=3)
NOSE = [(.165, 1.770), (.30, 1.828), (.50, 1.840), (.64, 1.825), (.74, 1.775), (.86, 1.70)]; TAIL = [(.165, -1.74), (.30, -1.822), (.50, -1.830), (.64, -1.795), (.86, -1.785), (1.02, -1.735)]
S = body(curve(NOSE), curve(TAIL)); b = c.body
S.build(b); c.soften_shell('body', S); c.keep_source(b); c.plates_at(.480, .640, 1.862, -1.803)
rp = curve([(-1.52, 1.415), (-1.38, 1.446), (-1.0, 1.488), (-.55, 1.508), (-.15, 1.500), (.06, 1.460), (.18, 1.412), (.32, 1.350)])
roof = lambda x, z: rp(x) - .034 * (z / .6) ** 2
G = Shell(curve([(-1.70, .745), (-1.2, .775), (.4, .778), (.95, .755)]), [(lambda x: H(x, .72) - .012, .0, False), (1.22, .055, False), (lambda x: rp(clamp(x, -1.42, .16)) - .050, .150, False)], [(.95, 1.00), (1.08, .78), (1.24, .51), (1.37, .27), (1.45, .13)], [(1.00, -1.700), (1.15, -1.645), (1.30, -1.565), (1.42, -1.475)], roof, corner=(.36, .28), sq=(3.8, 4.2), r=.055, cols=(18, 8, 7), rows=3, top=4, arc=3)
cab = Part('kabin'); G.build(cab); c.soften_shell('body', G); P = lambda f: f.material_index == 0; YAN = lambda f: P(f) and f.normal.z > .3
c.window(SIDE, rounded([(-.215, 1.040), (.665, 1.012), (.640, 1.050), (.165, 1.345), (-.215, 1.392)], [.015, .02, .02, .07, .015]), cab, keep=YAN)
c.window(SIDE, rounded([(-.985, 1.055), (-.300, 1.042), (-.300, 1.394), (-.985, 1.382)], [.03, .015, .015, .03]), cab, keep=YAN)
c.window(SIDE, rounded([(-1.355, 1.085), (-1.055, 1.058), (-1.055, 1.378), (-1.250, 1.352)], [.03, .02, .02, .04]), cab, keep=YAN)
c.window(FRONT(), rounded([(-.2, .990), (.690, .990), (.565, 1.355), (-.2, 1.398)], [0, .04, .05, 0]), cab, keep=lambda f: P(f) and f.normal.x > .3)
c.window(REAR(), rounded([(-.2, 1.090), (.610, 1.090), (.545, 1.360), (-.2, 1.392)], [0, .05, .06, 0]), cab, keep=lambda f: P(f) and f.normal.x < -.3)
for f in region(cab, SIDE, [(-1.72, 1.052), (-.215, 1.045), (-.215, 1.400), (-1.58, 1.385)], P, facing=.12): f.material_index = M['trim']       # siyah direkler
for f in region(cab, REAR(), [(-.1, 1.052), (.9, 1.052), (.9, 1.388), (-.1, 1.398)], P, facing=.12): f.material_index = M['trim']
c.join(cab); c.arches(b)
yan = lambda f: P(f) and f.normal.z > .2
c.panel(1, SIDE, rounded([(-.250, .225), (.66, .225), (.76, .34), (.74, 1.04), (-.250, 1.04)], [.03, .03, .04, 0, 0]), keep=yan)
c.panel(5, SIDE, rounded([(-.250, .225), (-.900, .225), (-.985, .60), (-1.030, 1.04), (-.250, 1.04)], [0, .04, .12, 0, 0]), keep=yan)
c.panel(2, TOP, rounded([(.98, -.1), (1.62, -.1), (1.58, .42), (1.38, .655), (.98, .750)], [0, 0, .12, .08, 0]), keep=lambda f: P(f) and f.normal.y > .05 and f.calc_center_median().x > .9 and f.calc_center_median().y < 1.0)
c.panel(3, REAR(), rounded([(-.1, .575), (.54, .575), (.575, .72), (.640, 1.02), (.60, 1.42), (-.1, 1.42)], [0, .05, .04, .03, .05, 0]), keep=lambda f: P(f) and f.normal.x < -.25)
c.panel(4, SIDE, rounded([(-1.46, .855), (-1.33, .855), (-1.33, .965), (-1.46, .965)], .02)); c.seams(); FS, RS = .570, .520
R1, R2 = (-1, 0, 0), (1, 0, 0); FY, RY = FRONT(.62, 1.83), REAR(.45, -1.80)
# far: koyu kutu, üç kare LED modülü, altta gündüz ışığı
f = region(b, FY, rounded([(.405, .612), (.560, .608), (.850, .672), (.872, .752), (.700, .748), (.420, .690)], [.015, .02, .02, .015, .04, .02]), P, facing=-.2); recess(b, f, .050, (-.82, 0, -.45), 'black', 'black', 'cover', .006)
for i, (u, v) in enumerate(((.465, .650), (.550, .660), (.635, .675))):
    q = [(u - .031, v - .025), (u + .031, v - .022), (u + .031, v + .030), (u - .031, v + .022)]; c.inlay(b, FY, q, .020, 'chrome', .020); q2 = [(lerp(u, x, .70), lerp(v + .001, y, .68)) for x, y in q]; c.inlay(b, FY, q2, .017, 'lamp', .003)
c.inlay(b, FY, [(.690, .650), (.835, .682), (.842, .706), (.690, .676)], .018, 'amber', .012); c.inlay(b, FY, [(.690, .690), (.848, .722), (.852, .736), (.690, .706)], .014, 'drl', .012)
f = region(b, FRONT(), rounded([(-.05, .622), (.385, .622), (.395, .660), (-.05, .668)], [0, .01, .01, 0]), P); recess(b, f, .04, R1, 'black', 'mesh', None, .006, 'chrome')
P0, _ = c.on(FRONT(), .002, .645); b.box((.012, .050, .062), (P0.x + .001, .645, 0), 'chrome', .005); b.box((.006, .030, .040), (P0.x + .008, .645, 0), 'black', .002)
# stop: siyah yuvada C biçimli ışık
f = region(b, RY, rounded([(.560, .700), (.830, .700), (.850, .915), (.605, .915)], [.03, .02, .02, .03]), P, facing=-.2); recess(b, f, .040, (.88, 0, -.45), 'black', 'black', 'cover', .006)
for q, m in (([(.605, .722), (.805, .722), (.808, .750), (.640, .750)], 'tailOn'), ([(.645, .866), (.822, .866), (.826, .894), (.632, .894)], 'tailOn'), ([(.605, .722), (.640, .750), (.660, .866), (.632, .894)], 'tailOn'), ([(.675, .766), (.812, .766), (.814, .800), (.681, .800)], 'tail'), ([(.683, .814), (.745, .814), (.748, .850), (.689, .850)], 'rev'), ([(.757, .814), (.816, .814), (.819, .850), (.760, .850)], 'amber')): c.inlay(b, RY, q, .016, m, .012)
f = region(b, REAR(), rounded([(-.05, .590), (.300, .590), (.330, .700), (-.05, .700)], [0, .02, .03, 0]), P); recess(b, f, .018, R2, 'black', 'black', None, .004) ; b.box((.03, .016, .50), (-1.792, .722, 0), 'chrome', .005)
c.handle(-.110, .850, mat='chrome'); c.handle(-.880, .862, mat='chrome'); c.mirror_unit(.590, 1.020, .735, (.12, .135, .20), 'trim', .4)
for z0 in (.12, -.46): b.box((.018, .010, .56), (.985, 1.000, z0 + .12), 'black', .003, (0, .16, 0))
b.plate([(-1.20, 1.466, .011), (-1.335, 1.505, .011), (-1.36, 1.505, .011), (-1.35, 1.440, .011)], 'black', .022, (0, 0, 1), .004)
c.interior(.27, .98, -1.50, 1.00, .70, seat_x=.02, dash=.62, roof=1.44)
def bump_f(k):
    n = [NOSE, [(.125, 1.785), (.22, 1.850), (.46, 1.858), (.57, 1.838), (.64, 1.825), (.74, 1.775), (.86, 1.70)], [(.090, 1.80), (.17, 1.872), (.42, 1.868), (.57, 1.838), (.64, 1.825), (.74, 1.775), (.86, 1.70)]][k]
    sh = body(curve(n), curve(TAIL), [.165, .130, .095][k], [.040, .012, .0][k]); p = c.bumper(f'front{k}', sh, FS); c.soften_shell(f'front{k}', sh); c.cut_bumper(FS) if not k else None; F2 = FRONT(.40, 1.84)
    if k == 0:
        f = region(p, FRONT(), rounded([(-.05, .225), (.40, .225), (.50, .410), (-.05, .410)], [0, .05, .04, 0])); recess(p, f, .07, R1, 'black', 'mesh', None, .010, 'trim')
        for z in (.13, .27, .40): p.plate([(1.800 - .30 * z * z, .235, z), (1.74 - .3 * z * z, .235, z), (1.75 - .3 * z * z, .402, z), (1.812 - .30 * z * z, .402, z)], 'trim', .012, (0, 0, 1), .002)
        f = region(p, F2, rounded([(.595, .260), (.725, .275), (.725, .385), (.625, .385)], .02), facing=-.1); recess(p, f, .04, (-.92, 0, -.35), 'black', 'black', None, .006, 'chrome'); c.round_lamp(p, F2, .668, .325, .030, sink=.015, tilt=.1, seg=12)
    if k == 1:
        f = region(p, FRONT(), rounded([(-.05, .165), (.50, .165), (.53, .290), (.44, .445), (-.05, .445)], [0, .05, .04, .05, 0])); recess(p, f, .10, R1, 'black', 'mesh', None, .012, 'paint')
        p.box((.024, .030, .96), (1.822, .270, 0), 'paint', .008)
        f = region(p, F2, rounded([(.640, .190), (.735, .205), (.725, .455), (.665, .430)], .02), facing=-.1); recess(p, f, .05, (-.92, 0, -.35), 'black', 'black', 'cover', .006); c.inlay(p, F2, [(.690, .215), (.712, .218), (.705, .435), (.688, .428)], .012, 'drl', .010)
        c.lip_along(p, sh, .100, .128, .042, 'black', 1.0, 2.0, 16)
    if k == 2:
        f = region(p, FRONT(), rounded([(-.05, .140), (.55, .140), (.55, .330), (.36, .470), (-.05, .470)], [0, .03, .06, .05, 0])); recess(p, f, .13, R1, 'black', 'mesh', None, .010, 'carbon')
        p.box((.03, .24, .84), (1.752, .30, 0), 'chrome', .008); p.lathe([(.030 + .007 * math.cos(a), .007 * math.sin(a)) for a in [i / 6 * math.tau for i in range(7)]], (1.872, .225, .38), 'caliper', 'z', 12)
        for z in (.18, .55): p.plate([(1.845 - .25 * z * z, .145, z), (1.76 - .25 * z * z, .145, z), (1.77 - .25 * z * z, .335, z), (1.835 - .25 * z * z, .335, z)], 'carbon', .012, (0, 0, 1), .002)
        f = region(p, F2, rounded([(.555, .355), (.690, .370), (.680, .480), (.595, .480)], .015), facing=-.1); recess(p, f, .05, (-.92, 0, -.35), 'black', 'black', 'cover', .006); c.round_lamp(p, F2, .625, .420, .034, sink=.02, tilt=.1, seg=12)
        c.lip_along(p, sh, .064, .084, lambda t: .075 + .03 * smooth((t - 1) * 2), 'carbon', .985, 2.0, 16); p.tube([(1.90, .080, .40), (1.86, .19, .40)], .005, 'chrome', 5)
def bump_r(k):
    n = [TAIL, [(.14, -1.75), (.25, -1.852), (.46, -1.850), (.56, -1.812), (.64, -1.795), (.86, -1.785), (1.02, -1.735)], [(.12, -1.75), (.22, -1.868), (.44, -1.862), (.56, -1.812), (.64, -1.795), (.86, -1.785), (1.02, -1.735)]][k]
    sh = body(curve(NOSE), curve(n), [.165, .145, .120][k], [.040, .012, .0][k]); p = c.bumper(f'rear{k}', sh, RS, False); c.soften_shell(f'rear{k}', sh); c.cut_bumper(RS, False) if not k else None; B2 = REAR(.4, -1.82)
    if k == 0:
        f = region(p, REAR(), rounded([(-.05, .1), (.58, .1), (.54, .300), (-.05, .300)], [0, 0, .03, 0])); recess(p, f, .04, R2, 'black', 'black', None, .006)
        c.strip(p, B2, [(.46, .395), (.61, .395), (.61, .420), (.46, .420)], .005, 'tail')
    if k == 1:
        f = region(p, REAR(), rounded([(-.05, .1), (.42, .1), (.49, .330), (-.05, .330)], [0, 0, .05, 0])); recess(p, f, .08, R2, 'black', 'mesh', None, .012, 'chrome')
        f = region(p, B2, rounded([(.545, .230), (.605, .230), (.610, .440), (.560, .440)], .012), facing=-.1); recess(p, f, .03, (.92, 0, -.4), 'black', 'tail', 'cover', .005)
    if k == 2:
        f = region(p, REAR(), rounded([(-.05, .05), (.56, .05), (.58, .280), (.46, .370), (-.05, .370)], [0, 0, .03, .05, 0])); recess(p, f, .16, R2, 'carbon', 'black', None, .010, 'carbon')
        for z in (.15, .30, .44): p.plate([(-1.92, .095, z), (-1.56, .110, z), (-1.60, .31, z), (-1.85, .29, z)], 'carbon', .009, (0, 0, 1))
        p.box((.36, .012, 1.06), (-1.74, .108, 0), 'carbon', .004, (0, 0, -.08)); p.box((.03, .06, .035), (-1.865, .185, 0), 'tail', .008)
        f = region(p, B2, rounded([(.550, .350), (.615, .350), (.620, .475), (.565, .475)], .012), facing=-.1); recess(p, f, .05, (.92, 0, -.4), 'black', 'mesh', None, .005, 'carbon')
for k in range(3): bump_f(k); bump_r(k)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ekler.py')).read())
ekler(c, S, H, half, top, sill=.165, hood=(1.04, 1.54, .58), deck=None, roof=(roof, -1.42, .55), spoilers=(3, 4, 5))
c.pipe(0, -1.845, .200, [-.46], .028); c.pipe(1, -1.880, .215, [-.48, .48], .040); c.pipe(2, -1.900, .235, [-.075, .075], .050)
c.finish(angle=28)
