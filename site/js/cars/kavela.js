// Kavela S2: kısa iki kişilik. Tekerler köşelerde, tavandan kuyruğa tek yay; burunda boydan boya ince ışık çizgisi, altta tek büyük ağız.
export default {
  name: 'Kavela S2', year: 2003, tag: 'İki kişilik spor kupe', drive: 'RWD', desc: 'Kısa ve dengeli. Virajda hızını en iyi korur.',
  a: 1.21, b: 1.24, mass: 1290, torque: 264, grip: 1.07, redline: 7600, final: 3.8, engine: '3.2 atmosferik V6', hcg: .38,
  defaults: { paint: '#7d421e', finish: 1, rim: 4, rimSize: 1, rimColor: '#8b9196' }, spoilers: [0, 1, 2, 3],
  body: { era: 2, boot: 1, two: 1, plates: [.512, .016, .610, .02], crease: .42, smooth: .9, hoodEnd: .26, W: .93, front: 1.93, rear: -1.86, sill: .145, r: .075, bulgeF: .15, bulgeR: .235,
    top: [[-1.86,.905],[-1.80,.945],[-1.66,.930],[-1.22,.930],[-.5,.895],[.2,.865],[.78,.850],[1.23,.835],[1.60,.778],[1.81,.718],[1.93,.675]],
    half: [[-1.86,.70],[-1.80,.780],[-1.72,.842],[-1.62,.888],[-1.22,.93],[-.4,.880],[.3,.868],[1.23,.915],[1.60,.864],[1.81,.790],[1.93,.700]],
    roof: [[-1.56,.934],[-1.30,1.000],[-.95,1.105],[-.55,1.195],[-.18,1.236],[.10,1.222],[.32,1.160],[.92,.848]],
    roofHalf: .52, glassX: [-.86,.62], pillars: [], doors: [.66,-.50], seat: -.02,
    nose: [[.145,-.05],[.26,.015],[.42,.030],[.56,.012],[.64,-.045]], wheelR: .35 },
  face({ S, B, F, Rr, xf, xr, R, b, bins, grid, box, clamp, lerp, round, xh, top }) {
    const M = .65, uv = p => [...p, clamp((p[0] - Rr) / (F - Rr), .005, .995), .4 * p[1]];
    // yüz noktası; dışa kayma köşede (s = 1) sıçramasın diye yönü yumuşak döndürülür
    const sf = (f, s, y, o) => { const p = S.face(f, s, y, 0), a = Math.abs(s), n = a < 1 ? .75 * a ** 3 : Math.min(1, .75 + (a - 1) * .9); return [p[0] + (f ? o : -o) * (1 - .85 * n), y, p[2] + o * n * (Math.sign(s) || 1)]; };
    // köşeleri yuvarlatılmış kapalı çevrit; s ekseni metreye M ile çevrilir
    const loop = (c, r) => { const o = [], n = c.length, D = (a, q) => Math.hypot((a[0] - q[0]) * M, a[1] - q[1]), to = (a, q, d) => { const t = Math.min(.48, d / D(a, q)); return [lerp(a[0], q[0], t), lerp(a[1], q[1], t)]; };
      for (let i = 0; i < n; i++) { const p = c[i], A = to(p, c[(i + n - 1) % n], r), Z = to(p, c[(i + 1) % n], r), N = to(c[(i + 1) % n], p, r); for (let k = 0; k <= 10; k++) { const t = k / 10; o.push([0, 1].map(q => (1 - t) ** 2 * A[q] + 2 * t * (1 - t) * p[q] + t * t * Z[q])); } const m = Math.ceil(D(Z, N) / .035); for (let k = 1; k < m; k++) o.push([lerp(Z[0], N[0], k / m), lerp(Z[1], N[1], k / m)]); } return o; };
    const put = (key, g, sym) => sym ? bins.both(key, g) : bins.add(key, g);
    // çevrit boyunca kesit süpür: prof = [dışa kayma, çıkıntı]
    const ring = (f, key, L, prof, sym) => { const n = L.length, ar = L.reduce((a, p, i) => { const q = L[(i + 1) % n]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1; put(key, grid(n, prof.length - 1, (u, v, i, j) => { const p = L[i % n], a = L[(i + n - 1) % n], q = L[(i + 1) % n], dx = (q[0] - a[0]) * M, dy = q[1] - a[1], l = Math.hypot(dx, dy) || 1, [w, o] = prof[j]; return uv(sf(f, p[0] + ar * dy / l * w / M, p[1] - ar * dx / l * w, o)); }), sym); };
    const fill = (f, key, L, o, dome = 0, sym) => { const n = L.length, c = [0, 1].map(k => L.reduce((a, p) => a + p[k], 0) / n); put(key, grid(n, 7, (u, v, i) => { const p = L[i % n]; return sf(f, lerp(p[0], c[0], v), lerp(p[1], c[1], v), o + dome * (1 - (1 - v) ** 2)); }), sym); };
    // bombeli çubuk (ışık borusu)
    const rod = (f, key, P, w, o, h, sym) => { const d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot((P[i][0] - P[i - 1][0]) * M, P[i][1] - P[i - 1][1])); const T = d.at(-1), at = t => { const x = clamp(t, 0, T); let i = 1; while (i < P.length - 1 && x > d[i]) i++; const k = (x - d[i - 1]) / (d[i] - d[i - 1]); return [lerp(P[i - 1][0], P[i][0], k), lerp(P[i - 1][1], P[i][1], k)]; }, n = Math.ceil(T / .016) + 6;
      put(key, grid(n, 6, (u, v) => { const t = T * (u - .13 * Math.sin(u * Math.PI * 2)), p = at(t), a = at(t - .012), q = at(t + .012), dx = (q[0] - a[0]) * M, dy = q[1] - a[1], l = Math.hypot(dx, dy) || 1, k = v * 2 - 1, g = clamp(1 - Math.min(t, T - t) / w, 0, 1), e = Math.sqrt(1 - g * g * .94); return sf(f, p[0] - dy / l * w * k * e / M, p[1] + dx / l * w * k * e, o + h * (1 - k * k)); }), sym); };

    // --- ön: boydan boya ışık çizgisi, uçlarında küçük yuvarlak projektör
    const band = Array.from({ length: 25 }, (_, i) => { const s = (i / 12 - 1) * 1.12; return [s, .598 + .020 * Math.abs(s) ** 2.5]; });
    rod(1, 'black', band, .021, -.004, .013); rod(1, 'drl', band.slice(1, -1).map(([s, y]) => [s * .94, y]), .0055, .010, .008);
    const eye = loop([[.97, .555], [1.26, .578], [1.44, .668], [1.02, .640]], .028); ring(1, 'black', eye, [[-.006, .004], [.003, .015], [.010, .000]], true); fill(1, 'lens', eye, .008, .004, true); round(1, 1.09, .606, .030, 'lamp', .020); round(1, 1.225, .622, .021, 'lamp', .020);
    { const p = sf(1, 0, .512, .016); bins.add('trim', box(.05, .116, .506, p[0] - .016, .512, 0)); }   // plaka yuvası
    if (!b.front) { // tek büyük ağız
      const m = loop([[-.62, .205], [.62, .205], [.86, .392], [-.86, .392]], .045); fill(1, 'mesh', m, .010); ring(1, 'paint', m, [[-.002, .004], [.003, .040], [.012, .044], [.030, .028], [.050, -.012]]); for (const y of [.255, .300, .345]) rod(1, 'trim', [[-.60 - (y - .2) * 1.0, y], [0, y], [.60 + (y - .2) * 1.0, y]], .006, .012, .014); }
    // --- arka: boydan boya ince stop bandı
    const tb = Array.from({ length: 33 }, (_, i) => { const s = (i / 16 - 1) * 1.30; return [s, .775 + .012 * Math.abs(s) ** 3]; });
    rod(0, 'black', tb, .034, -.004, .015); rod(0, 'tail', tb.map(([s, y]) => [s * .985, y]), .022, .008, .009); rod(0, 'tailOn', tb.map(([s, y]) => [s * .96, y]), .007, .016, .009);
    // tampon omzu
    bins.add('paint', grid(64, 14, (u, v) => { const s = lerp(-1.24, 1.24, u), y = lerp(.36, .545, v), e = clamp((1.24 - Math.abs(s)) / .34, 0, 1); return uv(sf(0, s, y, -.014 + e * (2 - e) * .052 * Math.sin(Math.PI * v) ** .6)); }));
    // tamponun ortasında tek parça kare geri vites lambası
    const sq = h => loop([[-h / M, .474 - h], [h / M, .474 - h], [h / M, .474 + h], [-h / M, .474 + h]], .010); fill(0, 'black', sq(.050), .040); ring(0, 'trim', sq(.050), [[-.010, .038], [-.004, .050], [.002, .048], [.006, .010]]); fill(0, 'rev', sq(.037), .043, .005);
    // arka teker önünde dikey hava girişi: koyu yuva ve gövde rengi bıçak
    const vent = (key, x0, x1, y0, y1, o, h) => bins.both(key, grid(8, 16, (u, v) => { const y = lerp(y0, y1, v), t = 1 - Math.sin(Math.PI * clamp(v, .001, .999)) ** .28, x = lerp(x0, x1, .5 + (u - .5) * (1 - t)) - .22 * (y - .5), z = S.side(x, y) + o + h * Math.sin(Math.PI * u); return [x, y, z, clamp((x - Rr) / (F - Rr), .005, .995), .4 * y]; }));
    if (b.wide < 2) { vent('black', -.745, -.580, .37, .715, .004, 0); vent('paint', -.660, -.550, .355, .73, -.006, .030); }
  }
};
