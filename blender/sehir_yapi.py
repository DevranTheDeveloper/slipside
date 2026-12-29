"""Uzaktan görünen yapılar: taş kule ve küçük cami. İkisi de kendi çizimimiz."""
import math
from mathutils import Matrix
from sehir_ortak import Model, yer, rot, PI

def yap():
    m = Model('kule', aci=25, menzil=1.6, ao=.9); r = m.r; T = ['#8d8270', '#7d7361', '#988d78', '#83785f']; dk = '#5f5747'
    N = 24; h = 1.53; S = 22
    R = lambda y: 6.62 - .030 * y / 1.0 * .8 + .35 * max(0, 1 - y / 2.2) ** 2
    m.torna([(R(0) + .5, 0), (R(0) + .5, .5), (R(.6) + .28, .9), (R(1), 1.0)], [T[1], T[2], T[0]], N)
    for j in range(S):  # taş sıraları: her blok ayrı ton, aralarda derz payı
        y = 1 + j * h * .985; o = (j % 2) * .5; a = lambda i: (i + o) / 24 * 2 * PI
        k = [T[(i * 7 + j * 13 + (i * j) % 5) % 4] for i in range(24)]
        V = [(math.cos(a(i)) * R(y + d), y + d, math.sin(a(i)) * R(y + d)) for i in range(25) for d in (0, h * .985)]
        m.ekle(V, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(24)], k)
    m.torna([(6.30, 11.0), (6.52, 11.1), (6.52, 11.4), (6.28, 11.5)], T[2], N); m.torna([(6.05, 22.0), (6.28, 22.1), (6.28, 22.4), (6.0, 22.5)], T[2], N)
    def pencere(a, y, w, hh, R, isik):
        """Kemerli taş çerçeve, içerlek cam."""
        M = rot(ry=-a) @ Matrix.Translation((R, y, 0)) @ rot(ry=PI / 2); k = [(-w / 2, 0), (w / 2, 0)] + [(math.cos(t) * w / 2, hh + math.sin(t) * w / 2) for t in (i / 5 * PI for i in range(5))]
        dis = [(x * 1.42 if abs(x) > .01 else x, (q - hh) * 1.38 + hh if q > hh else q - .14 if q == 0 else q) for x, q in k]; n = len(k)
        V = [(x, q, .16) for x, q in dis] + [(x, q, .16) for x, q in k] + [(x, q, -.12) for x, q in k] + [(x, q, -.3) for x, q in dis]
        m.ekle(V, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [(n + i, n + (i + 1) % n, 2 * n + (i + 1) % n, 2 * n + i) for i in range(n)] + [(3 * n + i, 3 * n + (i + 1) % n, (i + 1) % n, i) for i in range(n)], T[2], M=M)
        m.ekle([(x, q, .03) for x, q in k], [tuple(range(n))], isik or '#15130f', 'isik' if isik else 'v', M)
    for f, y in enumerate((4.6, 9.2, 14.6, 25.0, 29.4)):
        for i in range(5): pencere(i / 5 * 2 * PI + f * .42, y, .62, 1.05, R(y + .5) - .02, '#ffb566' if r.random() < .72 else None)
    pencere(0, 1.0, 1.7, 2.3, R(2) + .02, None)
    y0 = 1 + S * h * .985  # seyir balkonu altı: konsollar
    m.torna([(R(y0), y0 - .1), (R(y0) + .25, y0 + .1), (R(y0) + .3, y0 + .5), (7.35, y0 + 1.1), (7.65, y0 + 1.15), (7.65, y0 + 1.45), (5.4, y0 + 1.5)], [T[2], T[0], dk, T[2], T[2], dk], N)
    for i in range(24): a = i / 24 * 2 * PI; m.prizma([(5.9, -.75), (6.6, -.3), (7.35, .55), (7.35, .75), (5.9, .75)], .30, 0, T[i % 4], 0, M=rot(ry=-a) @ Matrix.Translation((0, y0 + .42, 0)))
    b = y0 + 1.45
    for i in range(28): a = i / 28 * 2 * PI; m.boru([(math.cos(a) * 7.5, b, math.sin(a) * 7.5), (math.cos(a) * 7.5, b + 1.08, math.sin(a) * 7.5)], .035, '#23211f', 3, uc=False)
    m.simit(7.5, .05, 0, b + 1.1, 0, '#23211f', 36, 4); m.simit(7.5, .03, 0, b + .55, 0, '#23211f', 36, 3)
    m.torna([(5.35, b), (5.35, b + 4.6), (5.75, b + 4.8), (6.15, b + 5.1), (6.25, b + 5.3), (6.25, b + 5.45), (5.9, b + 5.5)], [T[0], T[2], T[2], dk, T[2], dk], N)
    for i in range(14): pencere((i + .5) / 14 * 2 * PI, b + .5, 1.15, 2.2, 5.36, '#ffbd72' if i % 5 else None)
    for i in range(14): a = i / 14 * 2 * PI; m.kutu(.34, 4.5, .42, math.cos(a) * 5.42, b + 2.25, math.sin(a) * 5.42, T[i % 4], ry=-a)
    k0 = b + 5.45; P = [(6.15, 0), (5.2, 1.3), (3.55, 4.0), (1.75, 7.1), (.30, 9.9), (0, 10.1)]; K = ['#4a5358', '#434b50', '#4d575c', '#444d52', '#4a5358']
    m.torna([(p, k0 + q) for p, q in P], K, N)
    for i in range(16): a = i / 16 * 2 * PI; m.boru([(math.cos(a) * p, k0 + q + .03, math.sin(a) * p) for p, q in P[:-1]], .05, '#38404a', 3, uc=False)
    for i in range(8): a = (i + .5) / 8 * 2 * PI; m.prizma([(-.45, 0), (.45, 0), (.45, .7), (0, 1.15), (-.45, .7)], 1.3, 0, '#565f64', 0, M=rot(ry=-a) @ Matrix.Translation((4.35, k0 + 1.5, 0)) @ rot(ry=PI / 2)); m.ekle([(-.28, .15, .66), (.28, .15, .66), (.28, .65, .66), (-.28, .65, .66)], [(0, 1, 2, 3)], '#ffb566' if i % 3 else '#15130f', 'isik', rot(ry=-a) @ Matrix.Translation((4.35, k0 + 1.5, 0)) @ rot(ry=PI / 2))
    m.torna([(.28, k0 + 9.8), (.34, k0 + 10.1), (.10, k0 + 10.4), (.22, k0 + 10.7), (.08, k0 + 11.0), (.13, k0 + 11.25), (.03, k0 + 11.5), (0, k0 + 12.6)], '#b89a52', 8)

    # --- cami: kare taban, kasnaklı ana kubbe, dört yarım kubbe, son cemaat yeri, tek minare. Ön +z ---
    m = Model('cami', aci=30, menzil=2.5); c, c2, L, L2 = '#9a9382', '#857e6d', '#566066', '#4a5358'
    m.kutu(15.6, .7, 15.6, 0, .35, 0, c2); m.kutu(15, 7.4, 15, 0, 4.2, 0, c, 0)
    for y, w in ((3.9, 15.3), (7.9, 15.7)): m.kutu(w, .34, w, 0, y, 0, c2, .06)
    KB = lambda R, n=7, y=.86, uc=0: [(math.cos(i / n * PI / 2) * R, math.sin(i / n * PI / 2) * R * y) for i in range(n + 1)]
    def kubbe(x, y, z, R, n=20, k=6):
        m.torna([(p, y + q) for p, q in KB(R, k)], [L if i % 2 else L2 for i in range(k)], n, x, 0, z); m.torna([(R * 1.05, y - R * .06), (R * 1.05, y + .02), (R * .98, y + .06)], c2, n, x, 0, z); t = y + R * .86; m.torna([(.05 * R + .04, t - .05), (.09 * R + .03, t + .16 * R ** .5), (.03, t + .3 * R ** .5), (.06, t + .42 * R ** .5), (0, t + .8 * R ** .5)], '#b89a52', 6, x, 0, z)
    m.torna([(6.5, 8.0), (6.5, 8.5), (5.9, 8.6), (5.9, 10.4), (6.15, 10.5), (6.15, 10.7), (5.8, 10.75)], [c2, c2, c, c2, c2, c2], 28)
    for i in range(20):
        a = (i + .5) / 20 * 2 * PI; m.kutu(.34, 1.9, .5, math.cos(a) * 6.0, 9.5, math.sin(a) * 6.0, c, ry=-a); b_ = i / 20 * 2 * PI; m.kutu(.06, 1.05, .62, math.cos(b_) * 5.9, 9.55, math.sin(b_) * 5.9, '#c98f4c' if i % 4 else '#2a241a', ry=-b_, m='isik')
    kubbe(0, 10.75, 0, 5.75, 24, 7)
    for s in (0, 1, 2, 3):  # yarım kubbeler
        M = rot(ry=s * PI / 2); m.kure(3.0, *(M @ Matrix.Translation((4.7, 8.0, 0))).translation, L, (1, .82, 1), 14, 4, t0=PI / 2)
    for x in (-6.1, 6.1):
        for z in (-6.1, 6.1): m.torna([(1.15, 8), (1.15, 9.2), (1.25, 9.25), (1.25, 9.45)], c, 10, x, 0, z); kubbe(x, 9.45, z, 1.12, 10, 4)
    def kemer(x, y, z, w, h, ry, renk, mal):  # sivri kemerli pencere
        k = [(-w / 2, 0), (w / 2, 0), (w / 2, h * .62), (w * .36, h * .84), (0, h), (-w * .36, h * .84), (-w / 2, h * .62)]; M = yer(x, y, z, ry=ry); n = len(k); d = [(p * 1.35, (q - h * .5) * 1.16 + h * .5) for p, q in k]
        m.ekle([(p, q, .10) for p, q in d] + [(p, q, .10) for p, q in k] + [(p, q, .02) for p, q in k] + [(p, q, -.05) for p, q in d], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [(n + i, n + (i + 1) % n, 2 * n + (i + 1) % n, 2 * n + i) for i in range(n)] + [(3 * n + i, 3 * n + (i + 1) % n, (i + 1) % n, i) for i in range(n)], c2, M=M); m.ekle([(p, q, .025) for p, q in k], [tuple(range(n))], renk, mal, M)
    for s in range(4):
        for i in range(5):
            q = -5.4 + i * 2.7; kemer(math.cos(s * PI / 2) * q + math.sin(s * PI / 2) * 7.5, 4.6, -math.sin(s * PI / 2) * q + math.cos(s * PI / 2) * 7.5, 1.15, 2.5, s * PI / 2, '#c98f4c' if (i + s) % 4 else '#241f17', 'isik' if (i + s) % 4 else 'v')
    # son cemaat yeri: altı sütun, beş kubbe
    m.kutu(15, .5, 3.4, 0, .45, 9.1, c2); m.kutu(15.4, .7, .5, 0, 4.15, 10.4, c); m.kutu(15.4, .25, 3.2, 0, 4.55, 9.05, c2)
    for i in range(6): m.torna([(.34, .7), (.34, .95), (.24, 1.05), (.22, 3.1), (.36, 3.35), (.42, 3.8)], c, 8, -7.1 + i * 2.84, 0, 10.4)
    for i in range(5):
        x = -5.68 + i * 2.84; kubbe(x, 4.75, 9.0, 1.18, 12, 4)
        m.ekle([(x - 1.42, 3.85, 10.2), (x - 1.05, 3.2, 10.2), (x - 1.42, 3.2, 10.2)], [(0, 2, 1)], c); m.ekle([(x + 1.42, 3.85, 10.2), (x + 1.42, 3.2, 10.2), (x + 1.05, 3.2, 10.2)], [(0, 2, 1)], c)
    kemer(0, .7, 7.5, 2.1, 3.0, 0, '#3a2a1a', 'v'); m.kutu(1.2, .12, .12, 0, 3.1, 9.0, '#ffcf8e', m='isik')
    # minare
    x, z = 9.0, 5.0; m.kutu(2.5, 6.4, 2.5, x, 3.2, z, c, .05); m.kutu(2.7, .3, 2.7, x, 6.5, z, c2, .06)
    m.torna([(1.45, 6.6), (.98, 8.6), (.95, 8.7), (.90, 19.0), (1.0, 19.1), (1.1, 19.5), (1.35, 19.9), (1.62, 20.4), (1.62, 20.6), (.76, 20.62), (.74, 25.2), (.92, 25.35), (.92, 25.55), (.80, 25.6), (.40, 28.6), (.05, 31.0), (.13, 31.3), (.03, 31.6), (.09, 31.8), (0, 32.8)], [c, c2, '#a39c8a', c2, c, c2, c, c2, c2, '#a39c8a', c2, c2, L2, L, L2, '#b89a52', '#b89a52', '#b89a52', '#b89a52'], 12, x, 0, z)
    m.torna([(1.60, 20.6), (1.60, 21.5), (1.52, 21.5), (1.52, 20.6)], c, 12, x, 0, z); m.torna([(1.64, 20.55), (1.68, 20.62), (1.64, 20.7)], '#ffcf8e', 12, x, 0, z, m='isik'); m.kutu(.1, 1.5, .55, x + .73, 21.6, z, '#1c1814')
    m.torna([(.9, 12.5), (1.0, 12.6), (1.0, 12.75), (.9, 12.85)], c2, 12, x, 0, z)
