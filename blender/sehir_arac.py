"""Trafikteki ve park hâlindeki araçlar, tramvay, vapur, kayık. Gövde rengi 'boya' malzemesinde beyazdır, oyunda verilir."""
import math
from mathutils import Matrix
from sehir_ortak import Model, yer, rot, PI

CAM, SIYAH, PL, KROM = '#10161a', '#141516', '#1d1f20', '#a9ada9'

def egri(p):
    """Monoton yumuşak eğri."""
    n = len(p); m = []
    for i in range(n):
        a, b, c = p[max(0, i - 1)], p[min(n - 1, i + 1)], p[i]
        m.append(0 if 0 < i < n - 1 and (c[1] - a[1]) * (b[1] - c[1]) <= 0 else (b[1] - a[1]) / (b[0] - a[0]))
    def f(x):
        if x <= p[0][0]: return p[0][1]
        if x >= p[-1][0]: return p[-1][1]
        i = 0
        while x > p[i + 1][0]: i += 1
        h = p[i + 1][0] - p[i][0]; t = (x - p[i][0]) / h
        return (2 * t ** 3 - 3 * t * t + 1) * p[i][1] + (t ** 3 - 2 * t * t + t) * h * m[i] + (3 * t * t - 2 * t ** 3) * p[i + 1][1] + (t ** 3 - t * t) * h * m[i + 1]
    return f
kis = lambda v, a, b: max(a, min(b, v))

def teker(m, x, z, R=.315, W=.20, jant='#7d8180', ikiz=False, kol=5):
    s = 1 if z > 0 else -1; M = rot(ry=0 if s > 0 else PI); n = 12; h = W / 2; r = R * .66
    m.torna([(R * .94, -h), (R, -h * .6), (R, h * .6), (R * .94, h), (r, h)], '#111213', n, x, R, z, 'z', M=M)
    if ikiz: m.torna([(r, h - .02), (r * .8, h - .09), (r * .35, h - .09), (r * .35, h + .02), (r * .2, h + .03), (0, h + .03)], [jant, '#55595a', jant, jant, jant], 12, x, R, z, 'z', M=M); return
    m.torna([(r, h), (r * .90, h - .02), (0, h - .06)], [jant, '#1a1c1d'], n, x, R, z, 'z', M=M)
    T = Matrix.Translation((x, R, z)) @ M
    for i in range(kol): m.ekle([(-.03, .02, h), (.03, .02, h), (.042, r * .94, h - .012), (-.042, r * .94, h - .012), (-.03, .02, h - .05), (.03, .02, h - .05), (.042, r * .94, h - .05), (-.042, r * .94, h - .05)], [(0, 1, 2, 3), (0, 3, 7, 4), (1, 5, 6, 2)], jant, M=T @ rot(rz=i * 2 * PI / kol))
    m.torna([(r * .24, h - .03), (0, h + .012)], jant, 6, x, R, z, 'z', M=M)

def otomobil(ad, d):
    """d: ust (kaput-omuz-bagaj çizgisi), tavan, yari (yarım genişlik), aks, direk (yan cam aralıkları), on/arka cam aralığı."""
    m = Model(ad, aci=32, ao=.9, menzil=.9); B = '#ffffff'
    x0, x1 = d['ust'][0][0], d['ust'][-1][0]; ust, yari, tavan = egri(d['ust']), egri(d['yari']), egri(d['tavan']); Ra, wy, esik = d['R'] + .055, d['R'], d.get('esik', .20); bel = d.get('bel', .72)
    def alt(x):
        for q in d['aks']:
            if abs(x - q) < Ra: return max(esik, wy + math.sqrt(Ra * Ra - (x - q) ** 2))
        return esik + (.05 * kis((x - x1 + .35) / .35, 0, 1) + .08 * kis((x0 + .4 - x) / .4, 0, 1))
    def yan(x, y):
        """Yan yüzey: eşikten bele hafif şişer, bel çizgisinde kırılır, omuza daralır; çamurluklar taşar."""
        w = yari(x); yu = ust(x); t = kis((y - esik) / max(.05, bel - esik), 0, 1)
        k = 1 - .055 * (1 - t) ** 2 if y <= bel else 1 - .012 - .07 * (y - bel) / max(.06, yu - bel)
        for q in d['aks']:
            r = math.hypot(x - q, y - wy) - Ra
            if -.02 < r < .10: k += .020 * (1 - max(0, r) / .10)
        return w * k
    # --- alt gövde: yanlar ve üst tek yüzey ---
    X = {round(x0 + (x1 - x0) * i / 6, 3) for i in range(7)} | {round(p[0], 3) for p in d['ust']}
    X = [x for x in X if all(abs(x - q) > Ra + .06 for q in d['aks'])]
    for q in d['aks']: X += [q - Ra - .07, q + Ra + .07, q - Ra - .001, q + Ra + .001] + [q - Ra * math.cos(i / 7 * PI) for i in range(1, 7)]
    X = sorted(x for x in X if x0 <= x <= x1); X = [x for i, x in enumerate(X) if not i or x - X[i - 1] > .0009]
    for s in (1, -1):
        def P(i, j):
            x = X[i]; a, yu = alt(x), ust(x); r = min(.045, (yu - a) * .3); bl = kis(bel, a + .01, yu - r - .01)
            y = [a, a + (bl - a) * .5, bl, yu - r, yu][j] if j < 5 else yu + .022 * (1 - ((8 - j) / 4) ** 2) * kis(min(x1 - x, x - x0) * 3, 0, 1)
            w = yan(x, y) if j < 4 else (yan(x, yu - r) - r) * [1, .72, .36, 0][j - 4]
            return (x, y, s * w)
        m.izgara(len(X) - 1, 7, P, B, 'boya', ters=s < 0)
        # ön ve arka yüz: köşeleri dönen perde
        for f in (0, 1):
            e = X[-1] if f else X[0]; bm = d['burun'][f]; i0 = len(X) - 1 if f else 0
            def Q(i, j):
                p = P(i0, min(j, 4)); a = i / 4; return (e + (1 if f else -1) * bm * (1 - a ** 2.4) * (1 if j < 4 else .72), p[1], p[2] * a)
            m.izgara(4, 4, Q, B, 'boya', ters=(s > 0) == bool(f))
            m.izgara(4, 1, lambda i, j: Q(i, 4) if j == 0 else (e, P(i0, 4)[1] + .02 * (1 - i / 4), Q(i, 4)[2]), B, 'boya', ters=(s > 0) == bool(f))
        for q in d['aks']:  # çamurluk içi
            m.izgara(7, 1, lambda i, j: (q - Ra * math.cos(i / 7 * PI), max(esik, wy + Ra * math.sin(i / 7 * PI)), s * (yari(q) - .02 - j * .34)), '#0a0a0b', ters=s > 0)
    yz = lambda f, a, y: ((x1 if f else x0) + (1 if f else -1) * d['burun'][f] * (1 - abs(a) ** 2.4), y, a * yan(x1 if f else x0, y))  # yüz üzerindeki nokta
    m.kutu(x1 - x0 - .5, .12, yari(0) * 1.6, (x0 + x1) / 2, esik + .05, 0, '#0b0b0c')
    # --- kabin: direkler gövde renginde, camlar arada ---
    kx0, kx1 = d['tavan'][0][0], d['tavan'][-1][0]; tw = d['tavan_yari']; yt = max(p[1] for p in d['tavan'])
    def kab(x, y): yb = ust(x); return (yan(x, yb - .045) - .075) + (tw - yan(x, yb - .045) + .075) * kis((y - yb) / (yt - yb), 0, 1) ** 1.1
    KX = {round(kx0 + (kx1 - kx0) * i / 6, 3) for i in range(7)} | {a for w in d['yan'] for a in w} | set(d['oncam']) | set(d['arkacam']) | {p[0] for p in d['tavan']}
    KX = sorted(KX); KX = [x for i, x in enumerate(KX) if not i or x - KX[i - 1] > .012 or x == kx1]
    ic = lambda x, w: w[0] <= x <= w[1]
    for s in (1, -1):
        def P(i, j):
            x = KX[i]; yb = ust(x) - .01; yr = max(tavan(x), yb + .004); h = yr - yb; r = min(.05, h * .4); lo = min(yb + .035, yr - r); hi = max(lo, yr - max(.055, r))
            if j < 4: y = [yb, lo, hi, yr - r][j]; return (x, y, s * kab(x, y))
            w = kab(x, yr - r) - r; k = [1, .9, .45, 0][j - 4]; return (x, yr + .03 * (1 - (k * w / tw) ** 2) * min(1, h * 4), s * w * k)
        def C(i, j):
            a = (KX[i] + KX[i + 1]) / 2
            if j == 1 and any(ic(a, w) for w in d['yan']) and P(i, 2)[1] - P(i, 1)[1] + P(i + 1, 2)[1] - P(i + 1, 1)[1] > .02: return CAM
            if j >= 5 and (ic(a, d['oncam']) or ic(a, d['arkacam'])): return CAM
            return B
        m.izgara(len(KX) - 1, 7, P, lambda i, j: B if C(i, j) == B else None, 'boya', ters=s < 0)
        m.izgara(len(KX) - 1, 7, P, lambda i, j: CAM if C(i, j) == CAM else None, 'v', ters=s < 0)
        # cam altı fitili
        g = [x for x in KX if d['yan'][0][0] - .03 <= x <= d['yan'][-1][1] + .03]
        m.izgara(len(g) - 1, 1, lambda i, j: (g[i], ust(g[i]) + .012 + j * .018, s * (kab(g[i], ust(g[i]) + .02) + .006)), SIYAH, ters=s < 0)
        # kapı çizgileri, kol, yan çıta, ayna
        for x in d['kapi']: m.izgara(1, 4, lambda i, j: (x + (i - .5) * .009, max(alt(x), esik + .06) + (ust(x) - .05 - max(alt(x), esik + .06)) * j / 4, s * (yan(x, max(alt(x), esik + .06) + (ust(x) - .05 - max(alt(x), esik + .06)) * j / 4) + .003)), '#0c0c0c', ters=s < 0)
        for x in d['kol']: y = ust(x) - .13; m.kutu(.16, .026, .03, x, y, s * (yan(x, y) + .012), KROM if d.get('krom') else SIYAH)
        a, b = d['aks'][0] + Ra + .06, d['aks'][1] - Ra - .06; yc = d.get('cita', .50)
        m.izgara(6, 2, lambda i, j: (a + (b - a) * i / 6, yc + (j - 1) * .025, s * (yan(a + (b - a) * i / 6, yc) + (.016 if j == 1 else .001))), SIYAH, ters=s < 0)
        ax = d['yan'][-1][1] - .06; ay = ust(ax) + .09; az = kab(ax, ay); m.prizma([(-.05, -.055), (.05, -.05), (.055, .03), (.02, .06), (-.05, .06)], .15, 0, B, 0, 'boya', yer(ax + .02, ay, s * (az + .115))); m.kutu(.006, .085, .12, ax - .034, ay + .002, s * (az + .115), '#6b7478'); m.kutu(.05, .02, .07, ax + .02, ay - .045, s * (az + .02), SIYAH)
        # farlar ve stoplar: yüzeye oturan çerçeveli yama
        for f, l in ((1, d['far']), (0, d['stop'])):
            for a0, a1, y0, y1, c, o in l:
                def L(i, j): p = yz(f, s * min(1, a0 + (a1 - a0) * i / 3), y0 + (y1 - y0) * j); return (p[0] + (1 if f else -1) * (o - max(0, a0 + (a1 - a0) * i / 3 - .86) * .08), p[1], p[2] + s * .004)
                m.izgara(3, 1, L, c, 'isik' if c in ('#ffe9c4', '#c01810') else 'v', ters=(s > 0) == bool(f))
    # tamponlar, ızgara, plaka
    for f in (1, 0):
        y0, y1, c = d['tampon'][f]; D = 1 if f else -1
        def T(i, j):
            a = (i - 4) / 4; o = [.0, .05, .05, .0][j]; y = [y0, y0 + .02, y1 - .02, y1][j]
            if abs(a) == 1: e = x1 if f else x0; return (e - D * .30, y, a * (yan(e - D * .30, y) + (.012 if o else 0)))
            p = yz(f, a * 1.2 * .999, y); return (p[0] + D * o, p[1], p[2] + math.copysign(o * abs(a) ** 6, a))
        m.izgara(8, 3, T, B if c == 'boya' else c, 'boya' if c == 'boya' else 'v', ters=bool(f))
        p = yz(f, 0, (y0 + y1) / 2); m.kutu(.012, .11, .50, p[0] + D * .056, d['plaka'][f], 0, '#c4c2b6'); m.kutu(.004, .06, .36, p[0] + D * .064, d['plaka'][f], -.02, '#26282a')
    for a, y0, y1, n in d['izgara']:
        m.izgara(6, 1, lambda i, j: (lambda p: (p[0] + .006, p[1], p[2]))(yz(1, -a + 2 * a * i / 6, y0 + (y1 - y0) * j)), '#0c0d0e', ters=True)
        for k in range(n): y = y0 + (y1 - y0) * (k + .5) / n; m.izgara(6, 1, lambda i, j: (lambda p: (p[0] + .014, p[1], p[2]))(yz(1, -a + 2 * a * i / 6, y - .008 + .016 * j)), KROM if d.get('krom') else '#33373a', ters=True)
    ox = d['oncam'][1]; [m.boru([(ox + .02, ust(ox) + .03, z), (ox - .10, tavan(ox - .10) + .035, z + .42)], .008, SIYAH, 4) for z in (-.50, .05)]
    for z in (-.38,): m.silindir(.028, .10, x0 - .02, esik + .06, z, '#8d8f8c', n=8, ax='x')
    for q in d['aks']:
        for s in (1, -1): teker(m, q, s * (yari(q) - .115), d['R'], d.get('W', .19), d.get('jant', '#7d8180'), d.get('ikiz', False))
    m.yan, m.ust, m.kab, m.tavan, m.yz = yan, ust, kab, tavan, yz
    return m

def yap():
    BEY, KIR, TUR = '#ffe9c4', '#c01810', '#b0601a'
    otomobil('ab', dict(R=.30, burun=(.07, .13), esik=.19, bel=.68,
        ust=[(-1.87, .80), (-1.80, .90), (-1.2, .935), (.0, .915), (.95, .875), (1.55, .775), (1.80, .68), (1.86, .62)], yari=[(-1.87, .72), (-1.70, .80), (-1.2, .835), (0, .84), (1.2, .83), (1.6, .79), (1.86, .68)],
        tavan=[(-1.82, .92), (-1.60, 1.24), (-1.42, 1.38), (-1.0, 1.435), (-.35, 1.45), (.08, 1.40), (.32, 1.31), (1.02, .875)], tavan_yari=.555, aks=(-1.22, 1.22),
        yan=[(-1.44, -1.02), (-.95, -.12), (-.05, .72)], oncam=(.30, .97), arkacam=(-1.80, -1.50), kapi=(-.98, -.085, .80), kol=(-.80, .10),
        far=[(.50, .96, .60, .74, BEY, .012), (.88, .97, .615, .725, TUR, .016)], stop=[(.70, .98, .74, .90, KIR, .010), (.70, .98, .66, .73, TUR, .012)], tampon=((.30, .52, 'boya'), (.24, .47, 'boya')), plaka=(.62, .36), izgara=[(.40, .60, .70, 2), (.55, .27, .33, 1)]))
    sedan = dict(R=.31, burun=(.06, .10), esik=.19, bel=.68, krom=True,
        ust=[(-2.14, .84), (-2.06, .925), (-1.35, .955), (-.3, .925), (.9, .885), (1.65, .80), (1.93, .72), (1.98, .66)], yari=[(-2.14, .76), (-1.95, .815), (-1.3, .845), (0, .85), (1.26, .84), (1.75, .80), (1.98, .72)],
        tavan=[(-1.52, .945), (-1.02, 1.30), (-.80, 1.375), (-.35, 1.41), (.0, 1.40), (.22, 1.345), (.98, .88)], tavan_yari=.56, aks=(-1.30, 1.26),
        yan=[(-1.12, -.86), (-.80, -.06), (.01, .72)], oncam=(.24, .92), arkacam=(-1.46, -.98), kapi=(-.98, -.025, .82), kol=(-.72, .12),
        far=[(.48, .94, .63, .765, BEY, .012), (.90, .985, .64, .755, TUR, .014)], stop=[(.50, .98, .70, .84, KIR, .010), (.50, .72, .72, .82, '#b9bdb9', .014)], tampon=((.32, .55, PL), (.25, .50, PL)), plaka=(.76, .38), izgara=[(.42, .63, .75, 3)])
    otomobil('sedan', sedan)
    m = otomobil('taksi', {**sedan, 'krom': False, 'tampon': ((.32, .55, 'boya'), (.25, .50, 'boya')), 'jant': '#8d918f'})
    m.kutu(.17, .11, .52, -.35, m.tavan(-.35) + .085, 0, '#d7c069', .02, m='isik'); m.kutu(.06, .03, .5, -.35, m.tavan(-.35) + .025, 0, SIYAH)
    for s in (1, -1):  # dama şeridi
        for i in range(20):
            for j in (0, 1):
                if (i + j) % 2: x = -.82 + i * .08; m.izgara(1, 1, lambda a, b: (x + a * .08, .575 + (j + b) * .04, s * (m.yan(x + a * .08, .575 + (j + b) * .04) + .004)), '#121212', ters=s < 0)
    # panelvan ve minibüs
    van = dict(R=.33, W=.21, burun=(.03, .13), esik=.24, bel=.86, ikiz=True, jant='#8b8f8e',
        ust=[(-2.40, 1.10), (-1.5, 1.12), (0, 1.12), (1.45, 1.10), (1.95, .98), (2.22, .86), (2.30, .74)], yari=[(-2.40, .87), (-2.2, .895), (0, .90), (1.55, .90), (2.0, .86), (2.30, .74)],
        tavan=[(-2.38, 1.115), (-2.33, 1.90), (-2.20, 2.02), (-1.5, 2.06), (.4, 2.06), (.95, 2.0), (1.18, 1.90), (1.98, .99)], tavan_yari=.745, aks=(-1.5, 1.55),
        oncam=(1.14, 1.93), arkacam=(-2.375, -2.345), kapi=(-.16, .82, 1.72), kol=(-.02, .98), cita=.56,
        far=[(.52, .95, .70, .86, BEY, .012), (.90, .98, .71, .85, TUR, .016)], stop=[(.86, .99, .86, 1.05, KIR, .012), (.86, .99, .76, .85, TUR, .012)], tampon=((.36, .56, PL), (.30, .56, PL)), plaka=(.68, .43), izgara=[(.42, .68, .82, 3)])
    for ad, yan in (('van', [(.90, 1.56)]), ('minibus', [(-2.12, -1.28), (-1.20, -.24), (-.16, .80), (.90, 1.56)])):
        m = otomobil(ad, {**van, 'yan': yan})
        for z in (-.36, .36): m.kutu(.012, .46, .52, -2.365, 1.62, z, CAM, rz=-.06)  # arka cam
        m.kutu(.012, .85, .012, -2.42, 1.35, 0, '#0c0c0c')
        if ad == 'van':
            for s in (1, -1): m.izgara(1, 1, lambda i, j: (-2.1 + i * 2.6, 1.32 + j * .45, s * (m.kab(-1, 1.32 + j * .45) + .006)), '#5a2a20', ters=s < 0); m.izgara(1, 1, lambda i, j: (-1.75 + i * 1.9, 1.45 + j * .16, s * (m.kab(-1, 1.45 + j * .16) + .011)), '#c9bf9f', ters=s < 0); m.boru([(-2.2, 2.17, s * .6), (.6, 2.17, s * .6)], .016, '#2a2c2c', 4)
            for i in range(5): m.boru([(-2.0 + i * .62, 2.17, -.62), (-2.0 + i * .62, 2.17, .62)], .016, '#2a2c2c', 4)
            m.kutu(2.2, .05, .22, -.9, 2.215, .25, '#7a6142', .01); m.silindir(.05, 2.4, -.9, 2.24, -.2, '#8d918f', n=8, ax='x')
        else:
            for s in (1, -1): m.izgara(8, 1, lambda i, j: (-2.3 + i * .5, .93 + j * .09, s * (m.yan(-2.3 + i * .5, .93 + j * .09) + .018)), '#27486a', ters=s < 0)
            m.kutu(.9, .10, .7, -.8, 2.13, 0, '#a9ada9', .03); m.kutu(.05, .16, .85, 1.18, 1.90 + .13, 0, '#1a1a1a', .01); m.kutu(.008, .09, .7, 1.21, 2.03, 0, '#e8a030', m='isik')
    # midibüs: 7,2 m
    m = otomobil('otobus', dict(R=.42, W=.26, burun=(.04, .16), esik=.32, bel=1.0, ikiz=True, jant='#9a9e9c',
        ust=[(-3.52, 1.24), (-2, 1.25), (2, 1.25), (3.2, 1.24), (3.42, 1.20)], yari=[(-3.52, 1.04), (-3.2, 1.09), (0, 1.10), (3.0, 1.10), (3.42, 1.0)],
        tavan=[(-3.50, 1.26), (-3.46, 2.60), (-3.30, 2.78), (-2.5, 2.83), (2.6, 2.83), (3.05, 2.78), (3.22, 2.62), (3.44, 1.22)], tavan_yari=.95, aks=(-1.95, 2.05),
        yan=[(-3.36, -2.44), (-2.36, -1.36), (-1.28, -.28), (-.20, .80), (.88, 1.70), (1.78, 2.6), (2.68, 3.16)], oncam=(3.24, 3.43), arkacam=(-3.495, -3.465), kapi=(-.28, .60, 2.62), kol=(), cita=.62,
        far=[(.60, .94, .62, .78, BEY, .014), (.60, .94, .80, .86, TUR, .014)], stop=[(.80, .97, .80, 1.05, KIR, .012), (.80, .97, .70, .79, TUR, .012)], tampon=((.36, .58, PL), (.34, .58, PL)), plaka=(.66, .46), izgara=[(.50, .66, .84, 3)]))
    m.kutu(.05, .26, 1.5, 3.30, 2.62, 0, '#131313', .01); m.kutu(.01, .14, 1.1, 3.33, 2.62, 0, '#e8a030', m='isik'); m.kutu(1.5, .20, 1.3, -1.2, 2.92, 0, '#b5b8b4', .05); m.kutu(.02, .8, 1.5, -3.54, 1.95, 0, CAM, .01)
    for s in (1, -1): m.izgara(12, 1, lambda i, j: (-3.45 + i * .565, 1.03 + j * .13, s * (m.yan(-3.45 + i * .565, 1.03 + j * .13) + .014)), '#27486a', ters=s < 0); m.boru([(3.30, 2.35, s * .98), (3.62, 2.30, s * 1.10), (3.62, 2.10, s * 1.12)], .018, SIYAH, 4); m.kutu(.07, .34, .20, 3.61, 1.95, s * 1.12, SIYAH, .02)

    # --- tramvay: uç (burun +x) ve orta vagon ---
    for ad in ('tram_uc', 'tram_orta'):
        uc = ad == 'tram_uc'; m = Model(ad, aci=32, menzil=1.0); K, F, k = '#7d2219', '#b3b1a4', '#141617'
        U = [(0, .30), (1.17, .30), (1.22, .42), (1.22, 1.30), (1.22, 1.42), (1.20, 1.50), (1.17, 2.72), (1.15, 2.80), (1.08, 3.12), (.85, 3.28), (0, 3.36)]
        renk = [k, k, K, F, K, None, F, F, '#55585a', '#55585a']; X = [-4.3, -3.95, -2.55, -2.45, -1.05, -.95, .45, .55, 1.95, 2.05, 3.45, 3.55] + ([4.05, 4.45, 4.72] if uc else [4.3])
        gir = lambda x: (kis((x - 4.05) / .67, 0, 1) ** 2) if uc else 0
        kapi = [(-1.05, .45)] if uc else [(-2.55, -.95), (.45, 2.05)]
        for s in (1, -1):
            def P(i, j): x = X[i]; z, y = U[j]; g = gir(x); return (x - (max(0, y - 1.5) * .30 * g), y, s * z * (1 - .20 * g))
            def C(i, j):
                a, b = X[i], X[i + 1]
                if j == 5: return '#1a1f22' if b - a > .2 else F
                if s > 0 and 2 <= j <= 4 and any(c - .02 <= a and b <= e + .02 for c, e in kapi): return '#a5a89f' if j != 3 else k
                return renk[j]
            ic = lambda i, j: j == 5 and X[i + 1] - X[i] > .2  # içeriden aydınlık pencere
            m.izgara(len(X) - 1, len(U) - 1, P, lambda i, j: None if ic(i, j) else C(i, j), ters=s < 0); m.izgara(len(X) - 1, len(U) - 1, P, lambda i, j: ('#c9a468' if i % 4 else '#b08a52') if ic(i, j) else None, 'isik', ters=s < 0)
            for i in range(len(X) - 1):  # koltuk ve yolcu gölgesi
                if ic(i, 5) and X[i + 1] < 4 and i % 3: x = (X[i] + X[i + 1]) / 2; y = lambda q: 1.20 + (q - 1.50) * -.0246; m.ekle([(x + a, q, s * (y(q) + .004)) for a, q in ((-.26, 1.52), (.26, 1.52), (.23, 1.84), (.07, 1.91), (.115, 2.03), (.06, 2.15), (-.06, 2.15), (-.115, 2.03), (-.07, 1.91), (-.23, 1.84))], [tuple(range(10))[::s]], '#2a2118')
            m.ekle([P(0, j) for j in range(len(U))], [tuple(range(len(U)))[::s]], '#1b1c1d')
            if not uc: m.ekle([P(len(X) - 1, j) for j in range(len(U))], [tuple(range(len(U)))[::-s]], '#1b1c1d')
            for c, e in kapi:
                if s > 0: m.kutu(.02, 2.2, .02, (c + e) / 2, 1.55, 1.225, k); [m.boru([(q, 1.0, 1.24), (q, 1.7, 1.23)], .014, '#c9a227', 4) for q in ((c + e) / 2 - .12, (c + e) / 2 + .12)]
        if uc:  # yüz
            E = len(X) - 1
            def Y(i, j): z, y = U[j]; g = 1; return (4.72 - max(0, y - 1.5) * .30 + .12 * (1 - (i / 3 - 1) ** 2), y, (i / 3 - 1) * z * .80)
            m.izgara(6, len(U) - 1, Y, lambda i, j: k if j < 2 else K if j < 3 else F if j == 3 else K if j == 4 else CAM if j == 5 else F, ters=True)
            m.kutu(.05, .22, 1.3, 4.36, 2.86, 0, '#111111', .01); m.kutu(.01, .13, 1.0, 4.42, 2.86, 0, '#e8952a', m='isik'); m.kutu(.30, .26, 1.5, 4.72, .32, 0, k, .05); m.boru([(4.80, 1.55, -.3), (4.60, 2.2, .15)], .014, k, 4)
            for z in (-.72, .72): m.torna([(0, .02), (.12, .02), (.14, -.02)], '#ffe9c4', 10, 4.79, .92, z, 'x', 'isik'); m.simit(.135, .02, 4.78, .92, z, KROM, 10, 4, rot(rz=PI / 2)); m.kutu(.05, .10, .22, 4.77, .66, z, '#8a1810', .01)
        else:  # pantograf
            m.kutu(1.4, .16, 1.3, .2, 3.42, 0, '#3f4446', .03)
            for z in (-.45, .45): m.boru([(-.9, 3.5, z), (.2, 4.6, z * .7), (-.7, 5.85, z * .4)], .028, '#22262a', 5)
            m.boru([(-.7, 5.88, -.85), (-.7, 5.92, -.6), (-.7, 5.92, .6), (-.7, 5.88, .85)], .03, '#22262a', 5); m.boru([(.2, 4.6, -.32), (.2, 4.6, .32)], .02, '#22262a', 4)
        m.kutu(2.2, .20, 1.4, -1.6, 3.42, 0, '#7f8380', .05); m.kutu(.3, 2.2, 1.9, -4.42, 1.75, 0, '#101112', .04)
        for x in (-2.8, 2.8):
            m.kutu(2.1, .26, 2.2, x, .34, 0, '#17191a', .04)
            for a in (-.62, .62):
                for z in (-1.02, 1.02): m.silindir(.30, .10, x + a, .31, z, '#3a3d3e', n=12, ax='z', b=.02)

    # --- kayık: oyunda suya oturur, y=0 küpeşte altı ---
    m = Model('kayik', aci=40, zemin=False, menzil=.8); B = '#ffffff'
    H = [(-2.5, .60, -.05), (-2.2, .78, -.0), (-1.0, .92, -.06), (.4, .90, -.05), (1.5, .68, .04), (2.3, .32, .17), (2.75, .03, .30)]
    for s in (1, -1):
        def P(i, j): x, w, y = H[i]; return [(x * .93, -.95, 0), (x * .95, -.80, s * w * .55), (x, -.42, s * w * .93), (x, y - .10, s * w), (x + .02, y, s * (w + .05)), (x, y, s * max(0, w - .07)), (x, -.45, s * max(0, w - .14))][j]
        m.izgara(6, 6, P, lambda i, j: '#6a2a20' if j == 0 else B if j < 3 else '#b8b2a0' if j < 5 else '#6a553d', "boya", ters=s < 0)
        m.ekle([P(0, j) for j in range(7)], [tuple(range(7))], '#8a8474')
    m.kutu(4.4, .03, 1.3, -.2, -.46, 0, '#6a553d'); [m.kutu(.26, .04, 1.5, x, -.16, 0, '#8a6a40', .008) for x in (-1.9, .7, 1.5)]
    m.kutu(1.25, .85, 1.05, -.9, .0, 0, '#c4c0b2', .03); m.kutu(1.5, .06, 1.25, -.85, .56, 0, '#8a4a2c', .02); m.kutu(.012, .28, .85, -.27, .30, 0, CAM); [m.kutu(.8, .26, .012, -.9, .30, s * .528, CAM) for s in (1, -1)]
    m.boru([(.35, -.4, 0), (.35, 1.75, 0)], .03, '#5f462f', 5, r1=.018); m.boru([(.35, 1.6, 0), (2.7, .32, 0)], .005, '#8d8a80', 3); m.boru([(-.2, .60, .2), (.35, 1.2, 0)], .01, '#8d8a80', 3)
    for x, s in ((-1.6, 1), (-.2, 1), (1.1, 1), (-1.6, -1), (.2, -1)): m.simit(.15, .055, x, -.28, s * .98, '#17181a', 10, 5, rot(PI / 2))
    for i in range(5): m.topak(.16, .2 + i * .1, -.36, -.25 + (i % 3) * .2, '#3f5a50', (1.2, .5, 1), 1, .2)
    m.kutu(.4, .24, .3, 1.1, -.32, .15, '#2f5a7a', .01)

    # --- vapur ---
    m = Model('vapur', aci=35, zemin=False, menzil=3.0); W, G, k = '#c4c1b2', '#9a978a', '#1d2226'
    H = [(-20, 2.6), (-19, 3.6), (-15, 4.2), (0, 4.35), (9, 4.2), (14, 3.4), (17.5, 2.0), (20, .12)]
    for s in (1, -1):
        def P(i, j): x, w = H[i]; f = kis((x - 9) / 11, 0, 1) ** 2; return [(x - 1.2 * f, -1.4, s * w * .72), (x - .6 * f, -.3, s * w * .92), (x, .75, s * w), (x, 1.10, s * (w + .06)), (x + .1 * f, 1.35 + .7 * f, s * w), (x + .1 * f, 2.05 + .9 * f, s * w), (x + .1 * f, 2.05 + .9 * f, s * max(0, w - .12)), (x, 1.2, s * max(0, w - .12)), (x, 1.2, 0)][j]
        m.izgara(7, 8, P, lambda i, j: k if j < 2 else '#8a1f16' if j == 2 else k if j == 3 else W if j < 7 else '#6a5a44', ters=s < 0); m.ekle([P(0, j) for j in range(9)], [tuple(range(9))], k)
    def kat(x0, x1, w, y0, y1, n, kose=1.2):
        """Köşesi kırık kamara; pencere yuvaları koyu çerçeve, ışık ayrı."""
        for s in (1, -1):
            U = [(x0, 0), (x0, w - kose * .5), (x0 + kose * .5, w), (x1 - kose, w), (x1, w - kose), (x1, 0)]
            m.izgara(5, 1, lambda i, j: (U[i][0], y0 + (y1 - y0) * j, s * U[i][1]), W, ters=s < 0)
            L = x1 - x0 - kose * 1.5; q = L / n
            for i in range(n):
                X = x0 + kose * .5 + (i + .5) * q; h = (y1 - y0) * .46; y = y0 + (y1 - y0) * .60; m.kutu(q * .80, h + .14, .05, X, y, s * (w + .01), '#5f5a4c', alt=False)
                m.ekle([(X - q * .33, y - h / 2, s * (w + .045)), (X + q * .33, y - h / 2, s * (w + .045)), (X + q * .33, y + h / 2, s * (w + .045)), (X - q * .33, y + h / 2, s * (w + .045))], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], '#d9a25c' if (i * 7 + s) % 5 else '#3a2c1a', 'isik')
        for z in (-w * .5, 0, w * .5): m.kutu(.05, (y1 - y0) * .46, w * .34, x1 + .02, y0 + (y1 - y0) * .6, z, '#14191c')
        for z in (-w * .55, w * .55): m.kutu(.05, (y1 - y0) * .46, w * .40, x0 - .02, y0 + (y1 - y0) * .6, z, '#14191c')
        m.kutu(.06, (y1 - y0) * .80, 1.0, x0 - .02, y0 + (y1 - y0) * .42, 0, '#6a4a2c'); m.kutu(.05, (y1 - y0) * .26, .6, x0 - .06, y0 + (y1 - y0) * .60, 0, '#d9a25c', m='isik')
    def korkuluk(x0, x1, w, y, n):
        for s in (1, -1):
            for h in (.55, 1.0): m.boru([(x0, y + h, s * w), (x1, y + h, s * w)], .03, '#d0ccbc', 3, uc=False)
            for i in range(n + 1): m.boru([(x0 + (x1 - x0) * i / n, y, s * w), (x0 + (x1 - x0) * i / n, y + 1, s * w)], .03, '#d0ccbc', 3, uc=False)
    kat(-17.5, 13, 3.75, 1.2, 3.65, 17); m.prizma([(-19, -4.2), (11, -4.2), (15, -2.2), (15, 2.2), (11, 4.2), (-19, 4.2)], .16, 3.72, G, 0, M=Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
    kat(-13.5, 8.5, 3.1, 3.8, 6.0, 12); m.prizma([(-17, -3.9), (8.5, -3.9), (11, -2.2), (11, 2.2), (8.5, 3.9), (-17, 3.9)], .16, 6.08, G, 0, M=Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
    korkuluk(-18.6, 10.8, 4.1, 3.8, 14); korkuluk(-16.6, 8.2, 3.8, 6.16, 12)
    m.prizma([(4.2, 6.1), (7.6, 6.1), (8.4, 7.4), (7.9, 8.3), (4.2, 8.3)], 4.4, 0, W, .06); m.kutu(3.0, .7, 4.44, 6.2, 7.55, 0, CAM); m.ekle([(8.45, 7.30, -1.9), (8.45, 7.30, 1.9), (8.05, 8.05, 1.9), (8.05, 8.05, -1.9)], [(0, 3, 2, 1)], CAM); m.kutu(4.8, .12, 5.2, 6.1, 8.38, 0, G, .03)
    m.torna([(1.45, 0), (1.35, .5), (1.18, 3.0), (1.18, 3.7), (1.22, 4.4), (.95, 4.4), (.9, 4.0)], ['#a8801e', '#a8801e', '#a8801e', k, k, '#0c0c0c'], 16, -3, 6.1, 0, M=Matrix.Diagonal((1.35, 1, .85, 1)) @ rot(rz=.06)); m.torna([(1.27, 2.0), (1.24, 2.7)], '#c4c0b2', 16, -3, 6.1, 0, M=Matrix.Diagonal((1.35, 1, .85, 1)) @ rot(rz=.06))
    m.boru([(5.2, 8.4, 0), (4.9, 13, 0)], .09, '#4a4c49', 5, r1=.04); m.boru([(5, 11.4, -1), (5, 11.4, 1)], .04, '#4a4c49', 4); m.kutu(.2, .12, 1.4, 5.1, 9.6, 0, '#c4c0b2'); m.boru([(-17.8, 2, 0), (-18.6, 5.2, 0)], .05, '#4a4c49', 4); m.kutu(1.1, .7, .02, -18.95, 4.8, 0, '#a5231a')
    for x in (-10.5, -7.5):  # filikalar
        for s in (1, -1): m.kure(1.0, x, 6.95, s * 3.2, '#c2561c', (1.3, .48, .55), 8, 5); m.boru([(x - .9, 6.1, s * 3.2), (x - .9, 7.5, s * 3.3), (x - .9, 7.6, s * 2.6)], .05, W, 4); m.boru([(x + .9, 6.1, s * 3.2), (x + .9, 7.5, s * 3.3), (x + .9, 7.6, s * 2.6)], .05, W, 4)
    for x in (-14, -6, 2, 8): m.simit(.42, .16, x, .55, 4.55, '#151617', 10, 5, rot(PI / 2)); m.simit(.42, .16, x, .55, -4.55, '#151617', 10, 5, rot(PI / 2))
    for i in range(5): m.kutu(.5, .06, 2.4, -16.5 + i * .9, 4.2, 0, '#7a5532'); m.kutu(.06, .4, 2.4, -16.75 + i * .9, 4.0, 0, '#7a5532')
    m.kutu(.3, .3, .3, 4.9, 13.1, 0, '#ffffff', m='isik'); m.kutu(.2, .3, .3, 15.2, 3.4, -2.6, '#30ff50', m='isik'); m.kutu(.2, .3, .3, 15.2, 3.4, 2.6, '#ff3020', m='isik')
