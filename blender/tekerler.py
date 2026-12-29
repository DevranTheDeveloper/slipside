# Jant, lastik, disk, kaliper. Jantlar .25 m dudak yarıçapında çizilir, oyun ölçekler. Teker ekseni z, dış yüz +z.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from arac import *
W, H = .215, .1075; RR = .25; L = RR - .016
c = Car('tekerler', 1, -1, .5, -.5, .3, 0); c.parts.clear(); c.body = Part('bos'); c.body.poly([(0, 0, 0), (.001, 0, 0), (0, .001, 0)], 'line'); c.parts['body'] = c.body
def P(n): p = c.part(n); p.solo = True; return p
def barrel(p, lip=.0, seg=40):
    p.lathe([(RR + .004, -H), (RR - .012, -H + .012), (RR - .030, -H + .05), (RR - .034, .0), (RR - .026, H - .045 - lip), (RR - .014, H - .022), (RR - .010, H - .006), (RR - .002, H + .004), (RR + .005, H - .002)], (0, 0, 0), 'rim', 'z', seg)
def hub(p, z, r=.040, nuts=5):
    p.lathe([(r, z - .02), (r, z - .002), (r - .006, z + .004), (.024, z + .002)], (0, 0, 0), 'rim', 'z', 20); p.lathe([(.024, z + .001), (.022, z + .009), (0, z + .011)], (0, 0, 0), 'chrome', 'z', 16)
    for i in range(nuts): a = (i + .5) / nuts * math.tau; p.cyl(.0065, .014, (math.cos(a) * .0325, math.sin(a) * .0325, z + .006), 'chrome', seg=6)
def spoke(p, a0, prof, twist=0, mat='rim', back=.028, n=6):
    """prof: [(r oranı 0-1, yarım genişlik, z)]: üstü hafif bombeli, yanları pahlı kol."""
    rows = []; f = [curve([(q[0], q[k]) for q in prof]) for k in (1, 2)]
    for i in range(n + 1):
        t = i / n; r = lerp(.030, L + .004, t); w, z = f[0](t), f[1](t); a = a0 + twist * t; ca, sa = math.cos(a), math.sin(a); rows.append([V((ca * r - sa * y, sa * r + ca * y, h)) for y, h in ((-w, z - back), (-w, z - .006), (-w * .72, z), (w * .72, z), (w, z - .006), (w, z - back))])
    p.grid(rows, mat)
Z = H - .018
# 0 klasik 15 delik: bombeli kapak yüz, çift sıra yuvarlak delik
p = P('rim0'); barrel(p); p.lathe([(.036, Z - .006), (.075, Z - .004), (.115, Z - .010), (.150, Z - .016)], (0, 0, 0), 'rim', 'z', 45)
n = 15
for i in range(n):
    a = i / n * math.tau; d = math.tau / n / 2; r0, r1 = .150, .212; hole = [(.181 + .0215 * math.cos(q), .0215 * math.sin(q)) for q in [k / 12 * math.tau for k in range(12)]]; R = lambda x, y, z=0: V((math.cos(a) * x - math.sin(a) * y, math.sin(a) * x + math.cos(a) * y, Z - .016 + z))
    out = []                                                      # delik çevresinden dilimin kenarına ışınsal dörtgenler
    for x, y in hole:
        u, v = x - .181, y; k = 1e9
        for lim, val in ((r1 - .181, u), (.181 - r0, -u)): k = min(k, lim / val) if val > 1e-6 else k
        for sg in (1, -1):
            den = sg * v - math.tan(d) * u
            if den > 1e-6: k = min(k, math.tan(d) * .181 / den)
        out.append((.181 + u * k, v * k))
    for k in range(12): m = (k + 1) % 12; p.poly([R(*hole[k]), R(*out[k]), R(*out[m]), R(*hole[m])], 'rim'); p.poly([R(*hole[m]), R(*hole[m], -.022), R(*hole[k], -.022), R(*hole[k])], 'rim')
p.lathe([(.210, Z - .016), (.222, Z - .012), (L + .006, Z - .004)], (0, 0, 0), 'rim', 'z', 45); hub(p, Z - .002)
# 1 beş kol: kalın, ortası oluklu
p = P('rim1'); barrel(p)
for i in range(5): spoke(p, i / 5 * math.tau, [(0, .036, Z - .012), (.35, .029, Z - .006), (1, .036, Z)]); spoke(p, i / 5 * math.tau, [(0, .008, Z - .0115), (.35, .010, Z - .0052), (1, .013, Z + .0008)], mat='black', back=.003)
hub(p, Z - .008)
# 2 örgü: çapraz teller, cilalı dudak, perçin
p = P('rim2'); barrel(p, seg=44); p.lathe([(L - .012, Z - .012), (L + .006, Z - .002), (RR - .004, H + .003)], (0, 0, 0), 'chrome', 'z', 44)
for i in range(12):
    a = i / 12 * math.tau
    for s_ in (.36, -.36): spoke(p, a, [(0, .010, Z - .018), (.5, .0065, Z - .013), (1, .0065, Z - .010)], s_, back=.016, n=4)
for i in range(24): a = i / 24 * math.tau; p.cyl(.0035, .006, (math.cos(a) * (L - .004), math.sin(a) * (L - .004), Z - .003), 'chrome', seg=6)
hub(p, Z - .010, .046)
# 3 derin tabak: geniş krom basamak, içeride beş kısa kol
p = P('rim3'); barrel(p, .03, 44); p.lathe([(RR - .062, Z - .072), (RR - .056, Z - .070), (RR - .030, Z - .062), (RR - .022, Z - .02), (RR - .010, H - .002), (RR - .001, H + .005)], (0, 0, 0), 'chrome', 'z', 44); LL = L; L = RR - .058
for i in range(5): spoke(p, i / 5 * math.tau, [(0, .034, Z - .056), (.5, .030, Z - .060), (1, .046, Z - .070)], back=.02)
for i in range(20): a = i / 20 * math.tau; p.cyl(.004, .006, (math.cos(a) * (RR - .050), math.sin(a) * (RR - .050), Z - .066), 'chrome', seg=6)
L = LL; hub(p, Z - .052)
# 4 çift beş kol
p = P('rim4'); barrel(p)
for i in range(5):
    for s_ in (.17, -.17): spoke(p, i / 5 * math.tau + s_, [(0, .015, Z - .016), (.4, .0115, Z - .008), (1, .0135, Z)], s_ * .45)
hub(p, Z - .010)
# 5 türbin: yönlü kanatlar
p = P('rim5'); barrel(p)
for i in range(10): spoke(p, i / 10 * math.tau, [(0, .010, Z - .016), (.4, .013, Z - .008), (1, .024, Z - .001)], .62, back=.020, n=7)
hub(p, Z - .010, .048)
# lastik: üç yanak yüksekliği, sırt olukları
for k, sw in enumerate((.108, .080, .052)):
    p = P(f'tyre{k}'); R = .34; rr = R - sw; b = .006 + sw * .10
    prof = [(rr - .004, -H + .004), (rr + .006, -H - .004), (rr + sw * .45, -H - b), (R - .020, -H - b * .4), (R - .006, -H + .014)]
    for g in (-.036, .036): prof += [(R, g - .010), (R - .007, g - .007), (R - .007, g + .007), (R, g + .010)]
    prof += [(a, -h) for a, h in prof[4::-1]]; p.lathe(prof, (0, 0, 0), 'tyre', 'z', 36)
    p.lathe([(rr + sw * .45, H + b + .0005), (rr + sw * .55, H + b + .002), (rr + sw * .62, H + b - .0008)], (0, 0, 0), 'black', 'z', 24)
# disk (yarıçap 1), kaliper
p = P('disc'); p.lathe([(.42, .010), (.44, .012), (1, .012), (1, -.012), (.44, -.012)], (0, 0, 0), 'disc', 'z', 32); p.lathe([(.44, .012), (.40, .05), (.0, .052)], (0, 0, 0), 'black', 'z', 20)
for i in range(16):
    a = i / 16 * math.tau
    for r, o in ((.62, 0), (.76, .1), (.90, .2)): p.poly([(math.cos(a + o) * r + math.cos(q) * .022, math.sin(a + o) * r + math.sin(q) * .022, .0135) for q in [j / 6 * math.tau for j in range(6)]], 'black')
p = P('caliper'); rows = []
for i in range(9):
    a = lerp(2.25, 3.35, i / 8); e = .80 + .20 * math.sin(i / 8 * math.pi) ** .4; q = lambda r, z: V((math.cos(a) * r, math.sin(a) * r, z * e)); rows.append([q(.66, .014), q(.66, .036), q(.74, .046), q(.95, .046), q(1.05, .034), q(1.07, -.02), q(1.0, -.03)])
p.grid(rows, 'caliper'); p.poly(rows[0], 'caliper'); p.poly(rows[-1][::-1], 'caliper')
c.finish(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site/models/tekerler.glb'), 38)
