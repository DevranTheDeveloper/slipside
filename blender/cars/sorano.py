# Sorano R4: 2002, dört kapılı ralli sedanı. Dik ve gergin; büyük köşeli çift gözlü farlar, altıgen ızgara, kaput kepçesi.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from arac import *

c = Car('sorano', 2.05, -2.20, 1.22, -1.31, .335, .765); c.soft = True; c.sade = 1.6
top = curve([(-2.20, 1.000), (-2.08, 1.002), (-1.5, .995), (0, .945), (.88, .925), (1.4, .888), (1.8, .826), (2.05, .765)])
half = curve([(-2.20, .800), (-1.9, .848), (-1.31, .868), (0, .858), (1.22, .868), (1.75, .848), (2.05, .802)])
def H(x, z):
    q = abs(z) / .86; return top(x) + .020 * (1 - q * q) + (.013 * smooth((abs(z) - .36) / .07) * smooth((x - .8) / .15) * smooth((2.0 - x) / .4) if x > .8 else 0)
def arch(x, y):                                                   # çamurluk: düz üstlü, belirgin kutu şişkinlik
    o = 0
    for q in (1.22, -1.31): d = math.hypot(x - q, y - .335); o += .040 * smooth((.545 - max(.39, d)) / .075)
    return o * smooth((y - .15) / .15)
R_ = .042; ys = lambda x: H(x, half(x) - .03) - R_ * .95; cz = lambda x: .800 - .030 * x
def body(nose, tail, y0=.165, inn=.040):
    return Shell(half, [(y0, inn, False), (.29, .010, False), (.55, .000, False), (cz, .010, True), (lambda x: cz(x) + .016, .022, True), (ys, .034, False)], nose, tail, H, corner=(.44, .34), sq=(4.2, 5.0), r=R_, extra=arch, cols=(36, 11, 10), rows=3, top=6, arc=3)
NOSE = [(.16, 2.01), (.28, 2.055), (.48, 2.060), (.500, 2.035), (.64, 2.035), (.76, 1.995)]; TAIL = [(.16, -2.12), (.30, -2.200), (.51, -2.205), (.53, -2.180), (.74, -2.190), (.97, -2.165)]
S = body(curve(NOSE, .6), curve(TAIL, .6)); b = c.body; S.build(b); c.soften('body', b); c.keep_source(b); P = lambda f: f.material_index == 0
roof = lambda x, z: 1.450 - .040 * ((x + .40) / .80) ** 2 - .035 * (z / .6) ** 2
G = Shell(.800, [(.890, .0, False), (1.12, .045, False), (1.375, .160, False)], [(.90, 1.03), (1.06, .78), (1.24, .505), (1.38, .30)], [(.96, -1.66), (1.10, -1.46), (1.26, -1.24), (1.38, -1.08)], roof, corner=(.32, .28), sq=(4.0, 4.2), r=.050, cols=(24, 9, 9), rows=4, top=6, arc=3)
cab = Part('kabin'); G.build(cab); c.soften('body', cab)
c.window(SIDE, rounded([(-.215, 1.000), (.66, .985), (.28, 1.306), (.15, 1.333), (-.215, 1.338)], [.02, .03, .05, .04, .02]), cab)
c.window(SIDE, rounded([(-.985, 1.020), (-.285, 1.003), (-.285, 1.338), (-.88, 1.328), (-.985, 1.25)], [.02, .02, .02, .04, .04]), cab)
c.window(SIDE, rounded([(-1.30, 1.045), (-1.040, 1.022), (-1.040, 1.235)], [.05, .02, .03]), cab)
c.window(FRONT(), rounded([(-.2, .965), (.690, .965), (.560, 1.350), (-.2, 1.372)], [0, .05, .06, 0]), cab, keep=lambda f: P(f) and f.normal.x > .28)
c.window(REAR(), rounded([(-.2, 1.040), (.665, 1.040), (.545, 1.340), (-.2, 1.360)], [0, .05, .06, 0]), cab, keep=lambda f: P(f) and f.normal.x < -.25)
c.join(cab)
c.arches(b, flat=.1)
bmesh.ops.delete(b.bm, geom=region(b, TOP, [(-1.22, -.1), (.57, -.1), (.54, .68), (-1.22, .68)], lambda f: P(f) and f.calc_center_median().y < 1.03, facing=.5), context='FACES')
# paneller: dört kapı
FS, RS = .492, .522
c.panel(1, SIDE, rounded([(-.250, .225), (.66, .225), (.755, .31), (.740, 1.366), (-.250, 1.366)], [.03, .05, .04, 0, 0]), keep=lambda f: P(f) and f.normal.y < .8)
c.panel(5, SIDE, rounded([(-.93, .60), (-.82, .225), (-.250, .225), (-.250, 1.366), (-1.012, 1.366), (-1.012, .78)], [.10, .05, .03, 0, 0, .10]), keep=lambda f: P(f) and f.normal.y < .8)
c.panel(2, TOP, rounded([(.88, -.1), (1.930, -.1), (1.915, .42), (1.885, .58), (1.82, .690), (.84, .750)], [0, 0, .1, .1, .05, .02]), keep=lambda f: P(f) and f.normal.y > .5 and f.calc_center_median().x > .8)
c.panel(3, TOP, rounded([(-2.125, -.1), (-1.70, -.1), (-1.68, .70), (-2.10, .70)], [0, 0, .03, .06]), keep=lambda f: P(f) and f.normal.y > .5)
c.panel(4, SIDE, rounded([(-1.62, .755), (-1.48, .755), (-1.48, .875), (-1.62, .875)], .025), keep=lambda f: P(f) and f.normal.z > .3)
c.seams()
# kaput kepçesi
rows = []; Z = [.27 * math.sin(j / 7 * math.pi / 2) for j in range(8)]; sc = lambda t, z: .058 * smooth(t * 1.1) * (1 - abs(z / .27) ** 6)
for i in range(9): t = i / 8; x = lerp(.94, 1.20, t); rows.append([V((x + .02 * (1 - (z / .27) ** 2) * t, H(x, z) + .002 + sc(t, z), z)) for z in Z])
b.grid(rows, 'paint', True); b.grid([[V((q.x - .004, H(1.19, q.z) + .002, q.z)) for q in rows[-1]], [q - V((.004, .004, 0)) for q in rows[-1]]], 'black'); b.tube([q + V((0, -.002, 0)) for q in rows[-1]], .005, 'paint', 6)
# farlar: köşeli büyük ünite, iki göz ve dışta turuncu sinyal
FL = FRONT(.38, 2.04)
f = region(b, FL, rounded([(.385, .560), (.900, .560), (1.000, .728), (.420, .702)], [.02, .02, .04, .03]), P)
recess(b, f, .060, (-.9, 0, -.3), 'reflect', 'black', 'cover', .007, flat=.4)
c.round_lamp(b, FL, .485, .632, .050, sink=.022, tilt=.2, seg=18); c.round_lamp(b, FL, .620, .636, .056, sink=.022, tilt=.25, seg=18)
c.strip(b, FL, rounded([(.725, .572), (.905, .567), (1.000, .726), (.735, .700)], .010), -.018, 'amber', False)
c.strip(b, FL, [(.704, .570), (.714, .570), (.718, .698), (.708, .698)], -.010, 'chrome', False)
# altıgen ızgara: üç kalın kanat, boyalı çerçeve
f = region(b, FRONT(), rounded([(-.05, .540), (.255, .540), (.325, .625), (.275, .700), (-.05, .700)], [0, .02, .02, .02, 0]), P); recess(b, f, .055, (-1, 0, 0), 'black', 'mesh', None, .010, 'chrome')
for y, w in ((.580, .54), (.622, .60), (.664, .56)): b.box((.026, .013, w), (2.010, y, 0), 'trim', .004)
# arka: dikdörtgen küme, yuvarlak geri vites
RL = REAR(.22, -2.18)
f = region(b, RL, rounded([(.405, .655), (.880, .655), (.900, .880), (.430, .880)], [.02, .03, .03, .03]), P); recess(b, f, .034, (.95, 0, -.2), 'black', 'tail', 'cover', .007, flat=.3)
c.strip(b, RL, rounded([(.440, .775), (.875, .775), (.885, .868), (.445, .868)], .012), -.012, 'tailOn', False)
c.strip(b, RL, [(.640, .660), (.652, .660), (.652, .876), (.640, .876)], -.008, 'black', False); c.strip(b, RL, [(.415, .758), (.880, .758), (.880, .768), (.415, .768)], -.008, 'black', False)
c.strip(b, RL, rounded([(.665, .668), (.868, .668), (.872, .748), (.665, .748)], .010), -.012, 'amber', False); c.strip(b, RL, circle(.530, .708, .036, 14), -.012, 'rev', False)
f = region(b, REAR(), rounded([(-.05, .640), (.320, .640), (.340, .775), (-.05, .775)], [0, .02, .02, 0]), P); recess(b, f, .026, (1, 0, 0), 'black', 'black', None, .006, 'paint', flat=.6); b.box((.020, .018, .62), (-2.196, .790, 0), 'chrome', .006)
for x0, x1 in ((-.243, .735), (-.86, -.257)): b.box((x1 - x0 - .010, .034, .012), ((x0 + x1) / 2, .455, S.side((x0 + x1) / 2, .455) + .001), 'black', .005)
c.handle(-.11, .845); c.handle(-.86, .860); c.mirror_unit(.60, 1.000, .755, (.12, .125, .19), 'paint', .55)
for z in (.12, -.42): b.box((.56, .012, .016), (.86, .985, z + .16), 'black', .003, (0, 1.22, .30))
b.tube([(-1.10, 1.415, -.35), (-1.42, 1.62, -.35)], .0035, 'black', 5); b.box((.06, .02, .04), (-1.09, 1.412, -.35), 'black', .006)
c.interior(.26, .94, -1.50, 1.00, .78, seat_x=.02, dash=.62, roof=1.415); b.box((.02, .72, 1.40), (-1.23, .62, 0), 'seat', 0); b.box((.38, .72, .02), (-1.05, .62, .69), 'seat', 0)      # bagaj perdesi
def cooler(p, x, y, h, w):
    """Ön soğutucu: koyu gövde, yatay parlak kanallar, yan depolar."""
    p.box((.03, h, w), (x, y, 0), 'trim', 0)
    for i in range(6): p.box((.008, h * .06, w * .84), (x + .017, y + h * (i / 5 - .5) * .84, 0), 'chrome', 0)
    p.box((.04, h * 1.02, w * .07), (x + .004, y, w * .465), 'chrome', .008)
NF = [NOSE, [(.13, 2.03), (.18, 2.075), (.46, 2.078), (.485, 2.045), (.500, 2.035), (.64, 2.035), (.76, 1.995)], [(.09, 2.03), (.14, 2.115), (.30, 2.115), (.46, 2.080), (.500, 2.035), (.64, 2.035), (.76, 1.995)]]
def bump_f(k):
    sh = body(curve(NF[k], .6), curve(TAIL, .6), [.165, .130, .095][k], [.040, .015, .002][k]); p = c.bumper(f'front{k}', sh, FS); FR = FRONT(); FY = FRONT(.2, 2.05)
    if k == 0:
        c.cut_bumper(FS)
        f = region(p, FR, rounded([(-.05, .210), (.430, .210), (.400, .335), (-.05, .335)], [0, .02, .03, 0])); recess(p, f, .07, (-1, 0, 0), 'black', 'mesh', None, .008); p.box((.016, .014, .78), (2.020, .272, 0), 'trim', .004)
        f = region(p, FY, rounded([(.510, .220), (.715, .220), (.700, .345), (.520, .345)], .025)); recess(p, f, .05, (-1, 0, -.15), 'black', 'black', None, .006); c.round_lamp(p, FY, .612, .283, .046, sink=.028, tilt=.2, seg=18)
    if k == 1:
        f = region(p, FR, rounded([(-.05, .165), (.420, .165), (.455, .285), (.405, .385), (-.05, .385)], [0, .03, .04, .04, 0])); recess(p, f, .10, (-1, 0, 0), 'black', 'mesh', None, .010, 'paint'); cooler(p, 1.975, .280, .12, .76)
        f = region(p, FY, rounded([(.515, .185), (.730, .195), (.720, .400), (.545, .400)], .035)); recess(p, f, .06, (-1, 0, -.15), 'black', 'black', None, .007)
        for y in (.250, .345): c.round_lamp(p, FY, .632, y, .038, sink=.032, tilt=.15, seg=16)
        c.lip_along(p, sh, .108, .138, .042, 'black', 1.0, 2.0)
    if k == 2:
        f = region(p, FR, rounded([(-.05, .140), (.500, .140), (.470, .425), (-.05, .425)], [0, .03, .05, 0])); recess(p, f, .13, (-1, 0, 0), 'black', 'mesh', None, .010, 'paint'); cooler(p, 1.965, .285, .20, .92); p.box((.03, .024, .98), (2.075, .395, 0), 'paint', .006)
        f = region(p, FY, rounded([(.560, .140), (.735, .155), (.720, .420), (.575, .420)], .025)); recess(p, f, .10, (-1, 0, -.15), 'black', 'black', None, .007, 'paint')
        for y in (.235, .320): p.box((.05, .008, .17), (2.010, y, .640), 'carbon', .002, (0, .25, -.15))
        c.lip_along(p, sh, .064, .082, lambda q: .085, 'carbon', .985, 2.0); p.tube([(2.12, .080, .32), (2.065, .165, .32)], .005, 'chrome', 5)
        for y in (.24, .36): p.plate([(1.75, y - .01, .840), (1.90, y - .025, .775), (1.92, y - .025, .865), (1.73, y + .03, .925)], 'carbon', .007)
def bump_r(k):
    n = [TAIL, [(.14, -2.13), (.20, -2.215), (.50, -2.218), (.53, -2.180), (.74, -2.190), (.97, -2.165)], [(.12, -2.12), (.22, -2.240), (.48, -2.230), (.53, -2.180), (.74, -2.190), (.97, -2.165)]][k]
    sh = body(curve(NOSE, .6), curve(n, .6), [.165, .140, .125][k], [.040, .015, .002][k]); p = c.bumper(f'rear{k}', sh, RS, False); R = REAR()
    if k == 0:
        c.cut_bumper(RS, False); c.strip(p, R, rounded([(-.05, .430), (.60, .430), (.60, .456), (-.05, .456)], [0, .006, .006, 0]), .010, 'black')
        f = region(p, R, rounded([(-.05, .05), (.52, .05), (.49, .245), (-.05, .245)], [0, 0, .04, 0])); recess(p, f, .06, (1, 0, 0), 'black', 'black', None)
        c.strip(p, R, rounded([(.560, .300), (.700, .300), (.700, .330), (.560, .330)], .008), .004, 'tail')
    if k == 1:
        f = region(p, R, rounded([(-.05, .05), (.58, .05), (.53, .290), (-.05, .290)], [0, 0, .05, 0])); recess(p, f, .09, (1, 0, 0), 'black', 'black', None, .008)
        f = region(p, R, rounded([(-.05, .345), (.38, .345), (.36, .410), (-.05, .410)], [0, .02, .02, 0])); recess(p, f, .04, (1, 0, 0), 'black', 'mesh', None, .006)
        c.strip(p, R, rounded([(.520, .365), (.700, .365), (.700, .395), (.520, .395)], .008), .005, 'tail')
    if k == 2:
        f = region(p, R, rounded([(-.05, .05), (.63, .05), (.57, .345), (-.05, .345)], [0, 0, .06, 0])); recess(p, f, .17, (1, 0, 0), 'carbon', 'black', None, .010, 'carbon')
        for z in (.0, .165, .33, .49): p.plate([(-2.300, .095, z), (-1.94, .115, z), (-1.98, .315, z), (-2.205, .285, z)], 'carbon', .009, (0, 0, 1))
        p.box((.42, .012, 1.14), (-2.10, .110, 0), 'carbon', .004, (0, 0, -.08)); c.lip_along(p, sh, .115, .135, .045, 'carbon', -.55, .01)
for k in range(3): bump_f(k); bump_r(k)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ekler.py')).read())
ekler(c, S, H, half, top, sill=.165, hood=(.90, 1.88, .66), deck=(-2.13, -1.70, .71), roof=(roof, -1.05, .60), spoilers=(1, 2, 3))
c.pipe(0, -2.190, .215, [-.44], .038); c.pipe(1, -2.225, .215, [-.48, .48], .044); c.pipe(2, -2.235, .235, [-.080, .080], .055)
c.plates_at(.425, .706, 2.084, -2.192)
c.finish()
