# Her araca oturan ortak modifiye parçaları: marşpiyel, çamurluk, kaput, spoyler. Araç dosyasından çağrılır.
def ekler(c, S, H, half, top, sill, hood, deck, roof, spoilers, hatch=None, skirts=(1, 2)):
    """hood=(arka x, ön x, yarım genişlik); deck=(arka x, ön x, yarım genişlik); roof=(yükseklik(x,z), arka kenar x, yarım genişlik)."""
    A = c.arch; x0, x1 = c.xr + A + .02, c.xf - A - .02; w = lambda x: S.side(x, sill + .06)
    # marşpiyel
    for k in skirts:
        p = c.part(f'skirt{k}'); o, dy, m = ((.030, .030, 'paint'), (.070, .055, 'carbon'))[k - 1]; rows = []
        for i in range(17):
            t = i / 16; x = lerp(x0, x1, t); z = w(x); q = o * (1 if k == 1 else lerp(1.35, .8, t)) * smooth(min(t, 1 - t) * 9 + .35); yb = sill - dy
            rows.append([V((x, yb, z - .10)), V((x, yb, z + q - .006)), V((x, yb + .008, z + q)), V((x, yb + (.05 if k == 1 else .016), z + q * (.9 if k == 1 else 1))), V((x, sill + (.055 if k == 1 else -.018), z + .004)), V((x, sill + .075, z - .004))])
        p.grid(rows, m, True); p.poly(rows[0], m); p.poly(rows[-1][::-1], m)
        if k == 2:
            p.plate([(x0, sill - .05, w(x0) + .02), (x0 + .20, sill - .05, w(x0) + .02), (x0 + .16, sill + .035, w(x0) + .055), (x0, sill + .075, w(x0) + .055)], 'carbon', .008, (0, 0, 1))
            for t in (.3, .6): p.box((.012, .04, .05), (lerp(x0, x1, t), sill - .03, w(x0) + .02), 'carbon', .002)
    # çamurluk: 1 perçinli siyah ek, 2 gövde renginde şişkin geniş gövde
    for k in (1, 2):
        p = c.part(f'wide{k}'); mt = 'black' if k == 1 else 'paint'; ow, oh = ((.034, .058), (.062, .125))[k - 1]
        for q in (c.xf, c.xr):
            rows = []; n = 26
            for i in range(n + 1):
                a = lerp(-.42, math.pi + .42, i / n); cs, sn = math.cos(a), math.sin(a); y0 = c.wr + sn * A
                if y0 < sill - .02: cs = math.copysign(math.sqrt(max(0, 1 - ((sill - .02 - c.wr) / A) ** 2)), cs); sn = (sill - .02 - c.wr) / A
                P = lambda r: (q + cs * r, max(sill - .02, c.wr + sn * r)); g = lambda r: S.skin(*P(r)); e = smooth((sn + .55) / .5); hh = oh * (1 if k == 1 else (.75 + .45 * smooth(-cs * (1 if q > 0 else 1) * .5 + .5)))
                # kısa çıkıntılı burun ve kuyrukta ek, köşenin dönüşünü aşmadan incelir
                if cs * q > .05: end = (S.nose if q > 0 else S.tail)(P(A)[1]); lim = abs(end) - .10; hh = max(.016, min(hh, (lim - abs(q)) / abs(cs) - A)); tt = clamp((abs(P(A)[0]) - abs(end) + S.corner[0 if q > 0 else 1]) / S.corner[0 if q > 0 else 1]); w1 = ow * (1 - .75 * tt ** 3)
                else: w1 = ow
                X = lambda r, z: V((*P(r), z)); s0 = g(A + .004)
                if k == 1: rows.append([X(A - .012, s0 - .035), X(A - .012, s0 + w1), X(A - .004, s0 + w1 + .004), X(A + hh * .8, g(A + hh * .8) + w1 * .72), X(A + hh, g(A + hh) + .010), X(A + hh + .002, g(A + hh) - .004)])
                else:
                    R = lambda t: A + hh * t; rows.append([X(A - .010, s0 - .05), X(A - .010, s0 + w1 * .92), X(A - .002, s0 + w1)] + [X(R(t), g(R(t)) + w1 * (1 - smooth(t)) ** .9 - .001 * t) for t in (.18, .36, .55, .74, .9, 1)])
            p.grid(rows, mt)
            if k == 1:
                for i in range(7): a = lerp(.12, .88, i / 6) * math.pi; r = A + .034; X_ = q + math.cos(a) * r; Y_ = c.wr + math.sin(a) * r; p.cyl(.008, .010, (X_, Y_, S.skin(X_, Y_) + ow * .92), 'chrome', r2=.005, seg=6)
    # kaput
    hx0, hx1, hw = hood; L = hx1 - hx0
    p = c.part('hood1'); a, e, zw = hx0 + L * .30, hx0 + L * .66, min(.27, hw * .42); rows = []
    for i in range(13):
        t = i / 12; x = lerp(a, e, t); rows.append([V((x, H(x, z) + .003 + .072 * smooth(t * 1.15) * (1 - abs(z / zw) ** 5), z)) for z in [zw * math.sin(j / 7 * math.pi / 2) for j in range(8)]])
    p.grid(rows, 'paint', True); x = e; p.grid([[V((x, H(x, z) + .003, z)), V((x, H(x, z) + .003 + .072 * (1 - abs(z / zw) ** 5), z))] for z in [zw * math.sin(j / 7 * math.pi / 2) for j in range(8)]], 'black'); p.tube([(e + .001, H(e, z) + .003 + .072 * (1 - abs(z / zw) ** 5), z) for z in [zw * math.sin(j / 7 * math.pi / 2) for j in range(8)]], .006, 'paint', 6)
    p = c.part('hood2'); zs = [hw * j / 12 for j in range(13)]; rows = [[V((x, H(x, z) + .008 * smooth(min((x - hx0) / .03, (hx1 - x) / .03, (hw - z) / .03)), z)) for z in zs] for x in [lerp(hx0, hx1, i / 18) for i in range(19)]]; p.grid(rows, 'carbon', True)
    for i in range(4):
        x = hx0 + L * (.40 + i * .10); q = [(x, .16), (x - .035, hw * .62)]; b0 = [V((X, H(X, z) + .010, z)) for X, z in q]; up = V((0, .022, 0)); fw = V((L * .072, 0, 0)); p.grid([[b0[0], b0[1]], [b0[0] - fw * .15 + up, b0[1] - fw * .15 + up], [b0[0] - fw + V((0, .004, 0)), b0[1] - fw + V((0, .004, 0))]], 'carbon'); p.grid([[b0[0] + V((.004, 0, 0)), b0[1] + V((.004, 0, 0))], [b0[0] - fw * .13 + up * .9, b0[1] - fw * .13 + up * .9]], 'black')
    # spoyler
    rf, rx, rw = roof
    def foil(p, x, y, w, ch, mat='carbon', tilt=.16, tk=.024, ends=.10):
        """Kanat kesiti: üst bombeli, uçta plaka."""
        pr = [(0, 0), (.06, .42), (.25, .85), (.55, .80), (.85, .35), (1, .02), (.85, -.02), (.5, -.15), (.2, -.30), (.04, -.25), (0, 0)]; T = lambda u, v, z: V((x + (.5 - u) * ch * math.cos(tilt) - v * tk * math.sin(tilt), y - (.5 - u) * ch * math.sin(tilt) + v * tk, z)); p.grid([[T(u, v, z) for u, v in pr] for z in (0, w * .6, w)], mat)
        if ends: p.plate([(x + ch * .62, y - ends * .6, w), (x + ch * .60, y + ends * .10, w), (x - ch * .55, y + ends * .52, w), (x - ch * .68, y + ends * .42, w), (x - ch * .62, y - ends * .75, w)], mat, .008, (0, 0, -1))
    dx0, dx1, dw = deck if deck else (0, 0, 0)
    if 1 in spoilers:
        p = c.part('spoiler1'); rows = []
        for j in range(11): z = dw * math.sin(j / 10 * math.pi / 2); e = 1 - (z / dw) ** 6 * .75; x = dx0 + .045 + .02 * (z / dw) ** 2; rows.append([V((x + .11, H(x + .11, z) + .001, z)), V((x + .05, H(x + .05, z) + .012 * e + .002, z)), V((x - .012, H(x, z) + .042 * e, z)), V((x - .020, H(x, z) + .040 * e, z)), V((x - .012, H(x, z) + .001, z))])
        p.grid(rows, 'paint')
    if 2 in spoilers:
        p = c.part('spoiler2'); rows = []
        for j in range(13): z = dw * math.sin(j / 12 * math.pi / 2); e = 1 - (z / dw) ** 5 * .7; x = dx0 + .02; rows.append([V((x + .26 - u * .33, H(max(dx0, x + .26 - u * .33), z) + .002 + .135 * e * u ** 1.9, z)) for u in (0, .2, .4, .6, .8, .95, 1)] + [V((x - .078, H(dx0, z) + .125 * e, z)), V((x - .03, H(dx0, z) + .055 * e, z)), V((x + .02, H(dx0, z) + .001, z))])
        p.grid(rows, 'paint')
    if 3 in spoilers:
        p = c.part('spoiler3')
        if deck: x, y, g, w = dx0 + .06, H(dx0 + .2, 0) + .29, .36, dw * .98
        else: x, y, g, w = rx + .06, rf(rx + .1, 0) + .17, .34, rw * 1.12
        foil(p, x, y, w, .27); base = (lambda X: H(X, g)) if deck else (lambda X: rf(X, g)); a, b_ = x + .20, x + .04
        p.plate([(a, base(a) + .004, g), (b_, base(b_) + .004, g), (x - .05, y - .012, g), (x + .04, y - .004, g)], 'black', .012, (0, 0, 1)); p.box((.22, .008, .05), ((a + b_) / 2 + .01, (base(a) + base(b_)) / 2 + .005, g), 'black', .002, (0, 0, math.atan2(base(a) - base(b_), a - b_)))
    if 4 in spoilers or 5 in spoilers:
        for k, m in ((4, 'paint'), (5, 'carbon')):
            if k not in spoilers: continue
            p = c.part(f'spoiler{k}'); rows = []
            for j in range(12): z = rw * math.sin(j / 11 * math.pi / 2); e = 1 - (z / rw) ** 6 * .5; y = lambda X: rf(max(X, rx), z); rows.append([V((rx + .16, y(rx + .16) + .002, z)), V((rx + .06, y(rx + .06) + .012, z)), V((rx - .16 * e, y(rx) + .004, z)), V((rx - .20 * e, y(rx) - .006, z)), V((rx - .19 * e, y(rx) - .018, z)), V((rx - .02, y(rx) - .030, z))])
            p.grid(rows, m)
            if k == 5: foil(p, rx - .09, rf(rx, 0) + .115, rw * .97, .19, 'carbon', .20, .020, .07); g = .30; p.plate([(rx + .05, rf(rx + .05, g) + .006, g), (rx - .10, rf(rx, g) + .002, g), (rx - .13, rf(rx, 0) + .105, g), (rx - .05, rf(rx, 0) + .112, g)], 'black', .010, (0, 0, 1))
