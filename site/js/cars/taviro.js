// Taviro 20T: 2013, beş kapılı küçük spor hatchback. İmzası merdiven: ön farda üç basamaklı ışık bloğu, arkada köşeye tırmanan kare hücreler.
// Burun gövde renginde kalır, tek hava yarığı ortadan kaçıktır; eşikte zıt renkte ince çizgi vardır.
export default {
  name: 'Taviro 20T', year: 2013, tag: 'Beş kapılı hatchback', drive: 'FWD', desc: 'Çevik ve affedici. Viraj çıkışında çabuk toparlar.',
  a: 1.22, b: 1.36, mass: 1210, torque: 268, grip: 1.05, redline: 6800, final: 3.95, engine: '1.6 turbo beslemeli', hcg: .48,
  defaults: { paint: '#86a10a', finish: 1, rim: 5, rimSize: 1, rimColor: '#7f8688', spoiler: 4 }, spoilers: [0, 4, 5, 3],
  body: { era: 2, hoodEnd: .13, plates: [.505, .018, .618, .02], crease: .42, smooth: .9, W: .90, front: 1.84, rear: -1.83, sill: .165, r: .078, bulgeF: .16, bulgeR: .175,
    top: [[-1.83,.985],[-1.77,1.030],[-1.30,1.030],[-.60,.982],[.20,.930],[.98,.905],[1.36,.872],[1.64,.822],[1.78,.782],[1.84,.750]],
    half: [[-1.83,.715],[-1.77,.795],[-1.64,.868],[-1.36,.900],[-1.0,.858],[-.4,.815],[.3,.812],[.85,.856],[1.22,.895],[1.50,.868],[1.68,.818],[1.78,.760],[1.84,.695]],
    roof: [[-1.78,1.012],[-1.63,1.225],[-1.36,1.368],[-1.10,1.402],[-.50,1.424],[-.02,1.415],[.20,1.362],[.62,1.150],[1.04,.902]],
    roofHalf: .55, glassX: [-1.27,.74], pillars: [-1.02,-.27], doors: [.76,-.30,-1.04],
    nose: [[.165,-.05],[.27,.012],[.44,.030],[.60,.008],[.75,-.05]], wheelR: .345 },
  face({ S, B, F, Rr, xf, xr, R, b, bins, bar, grid, box, clamp, lerp }) {
    const M = .65, uv = p => [...p, clamp((p[0] - Rr) / (F - Rr), .005, .995), .4 * p[1]];
    // yüz noktası. Karakter çizgisi yatay ölçüyü kırar; parça kenarları düz kalsın diye genişlik sabit yükseklikten alınır. Dışa kayma köşede yumuşak döner.
    const ref = [S.side(Rr, .66), S.side(F, .56)];
    const sf = (f, s, y, o) => { const a = Math.abs(s), g = Math.sign(s) || 1, k = ref[f] / S.side(f ? F : Rr, y), p = S.face(f, g * (a < 1 ? a * lerp(k, 1, a ** 5) : a), y, 0), n = a < 1 ? .75 * a ** 3 : Math.min(1, .75 + (a - 1) * .9); return [p[0] + (f ? o : -o) * (1 - .85 * n), y, p[2] + o * n * g]; };
    // hafif bombeli dörtgen cam
    const pane = (f, key, s0, s1, y0, y1, o, dome = .003, sym = true) => put(key, grid(6, 5, (u, v) => sf(f, lerp(s0, s1, u), lerp(y0, y1, v), o + dome * (1 - (2 * u - 1) ** 4) * (1 - (2 * v - 1) ** 4))), sym);
    // köşesi r yarıçapıyla yuvarlatılmış kapalı çevrit
    const loop = (c, r) => { const o = [], n = c.length, D = (a, q) => Math.hypot((a[0] - q[0]) * M, a[1] - q[1]), to = (a, q, d) => { const t = Math.min(.48, d / D(a, q)); return [lerp(a[0], q[0], t), lerp(a[1], q[1], t)]; };
      for (let i = 0; i < n; i++) { const p = c[i], A = to(p, c[(i + n - 1) % n], r), Z = to(p, c[(i + 1) % n], r), N = to(c[(i + 1) % n], p, r); for (let k = 0; k <= 5; k++) { const t = k / 5; o.push([0, 1].map(q => (1 - t) ** 2 * A[q] + 2 * t * (1 - t) * p[q] + t * t * Z[q])); } const m = Math.ceil(D(Z, N) / .04); for (let k = 1; k < m; k++) o.push([lerp(Z[0], N[0], k / m), lerp(Z[1], N[1], k / m)]); } return o; };
    const put = (key, g, sym) => sym ? bins.both(key, g) : bins.add(key, g);
    // çevrit boyunca kesit süpür: prof = [dışa kayma, çıkıntı]
    const ring = (f, key, L, prof, sym) => { const n = L.length, ar = L.reduce((a, p, i) => { const q = L[(i + 1) % n]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1; put(key, grid(n, prof.length - 1, (u, v, i, j) => { const p = L[i % n], a = L[(i + n - 1) % n], q = L[(i + 1) % n], dx = (q[0] - a[0]) * M, dy = q[1] - a[1], l = Math.hypot(dx, dy) || 1, [w, o] = prof[j]; return uv(sf(f, p[0] + ar * dy / l * w / M, p[1] - ar * dx / l * w, o)); }), sym); };
    const fill = (f, key, L, o, dome = 0, sym) => { const n = L.length, c = [0, 1].map(k => L.reduce((a, p) => a + p[k], 0) / n); put(key, grid(n, 6, (u, v, i) => { const p = L[i % n]; return sf(f, lerp(p[0], c[0], v), lerp(p[1], c[1], v), o + dome * (1 - (1 - v) ** 2)); }), sym); };
    const quad = (s0, s1, y0, y1, r = .006, k = 0) => loop([[s0, y0], [s1, y0], [s1 + k, y1], [s0 + k, y1]], r);
    // yan yüzeyde şerit: pr = [y, çıkıntı]
    const strip = (key, a, e, pr) => bins.both(key, grid(40, pr.length - 1, (u, v, i, j) => { const x = lerp(a, e, u), [y, o] = pr[j]; return uv([S.deform(x, y), y, S.side(x, y) + o]); }));

    // --- ön far: beş kenarlı dar yuva, içinde yükselen üç ışık bloğu
    const eye = loop([[.70, .588], [1.03, .588], [1.185, .652], [1.13, .742], [.76, .706]], .012);
    fill(1, 'black', eye, .014, 0, true); ring(1, 'trim', eye, [[.004, -.004], [.001, .029], [-.006, .028], [-.010, .014]], true);
    [[.752, .835, .634], [.848, .931, .666], [.944, 1.027, .698]].forEach(([s0, s1, y1]) => { pane(1, 'reflect', s0, s1, .603, y1, .018, 0); pane(1, 'lamp', s0 + .010, s1 - .010, .611, y1 - .008, .021); });
    fill(1, 'amber', loop([[1.055, .616], [1.130, .650], [1.108, .690], [1.055, .672]], .006), .019, .002, true);
    // --- burun: ortadan kaçık tek yarık
    const slot = loop([[.10, .650], [.50, .650], [.54, .690], [.14, .690]], .012); fill(1, 'black', slot, .009); ring(1, 'paint', slot, [[.016, -.004], [.008, .010], [.001, .013], [-.004, .004]]);
    { const p = sf(1, 0, .505, .016); bins.add('trim', box(.05, .116, .506, p[0] - .016, .505, 0)); }   // plaka yuvası
    if (!b.front) { // geniş alçak ağız, iki dik kanat
      const m = loop([[-.80, .215], [.80, .215], [.93, .315], [.84, .405], [-.84, .405], [-.93, .315]], .030); fill(1, 'mesh', m, .010); ring(1, 'paint', m, [[-.004, .008], [.002, .036], [.012, .042], [.030, .026], [.048, -.012]]);
      for (const s of [-.36, .36]) { const q = quad(s - .022, s + .022, .212, .408, .004, 0); ring(1, 'paint', q, [[0, .006], [-.002, .044], [-.0142, .048]]); } }
    if (!b.front) { // alt dudak: siyah bıçak, üstünde eşikle aynı açık renk çizgi
      const lipc = (key, y0, y1, o, e) => bins.add(key, grid(48, 3, (u, v, i, j) => { const s = lerp(-e, e, u); return sf(1, s, j < 2 ? y0 : y1, j === 0 || j === 3 ? -.02 : o); }));
      lipc('black', .168, .186, .062, 1.12); lipc('rev', .186, .194, .050, 1.10);
      { const P = loop([[1.015, .262], [1.115, .282], [1.085, .392], [1.030, .377]], .012); fill(1, 'black', P, .009, 0, true); ring(1, 'paint', P, [[.014, -.004], [.006, .014], [.001, .016], [-.005, .008]], true); } }
    // --- kaput: ortada hafif yüksek gergin panel
    if (!b.hood) bins.add('paint', grid(20, 24, (u, v) => { const x = lerp(.99, 1.64, u), q = 2 * v - 1, w = lerp(.44, .30, u), z = q * w, e = clamp((1 - Math.abs(q)) / .16, 0, 1) * clamp((1 - u) / .10, 0, 1); return uv([S.deform(x, S.top(x)), S.top(x) + S.crown(x, z, S.shoulder(x)) + .016 * e * e * (3 - 2 * e) - .001, z]); }));
    // --- arka: köşeye doğru tırmanan kare hücreler (1, 2, 3)
    const w = .098, hh = .064, s0 = .800, y0 = .700;
    [0, 1, 2].forEach(c => { const a = s0 + c * w * 1.02, L = quad(a - .006, a + w + .006, y0 - .006, y0 + (c + 1) * hh + .004, .008); fill(0, 'black', L, .008 + c * .0004, 0, true);
      for (let r = 0; r <= c; r++) { const key = r === c ? 'tailOn' : c === 2 && r === 0 ? 'rev' : c === 1 && r === 0 ? 'amber' : 'tail', q = [a + .007, a + w - .007, y0 + r * hh + .004, y0 + (r + 1) * hh - .005]; pane(0, 'tail', ...q, .012); if (key !== 'tail') pane(0, key, a + .020, a + w - .020, y0 + r * hh + .013, y0 + (r + 1) * hh - .014, .017); } });
    for (const g of [-1, 1]) bins.add('line', grid(24, 1, (u, v) => { const y = lerp(.565, S.top(Rr) - .034, u); return sf(0, g * (.745 + .03 * u + v * .008), y, .005); }));   // bagaj kapağı aralığı
    bar(0, 'trim', -.30, .30, .706, .722, .020, 14);
    { const L = loop([[-.50, .552], [.50, .552], [.55, .688], [-.55, .688]], .03); ring(0, 'paint', L, [[.030, -.006], [.014, .012], [.002, .018], [-.006, .012], [-.016, .002]]); }   // plaka çukuru
    bins.add('paint', grid(72, 12, (u, v) => { const y = lerp(.325, .562, v), m = 1 + (xr - Math.sqrt(R * R - (y - S.wy) ** 2) - Rr + .002) / .9, s = lerp(-m, m, u), e = clamp((1.10 - Math.abs(s)) / .30, 0, 1); return uv(sf(0, s, y, -.012 + (.42 + .58 * e * (2 - e)) * .050 * Math.sin(Math.PI * v) ** .5)); }));   // tampon omzu: teker yuvasına kadar
    if (!b.rear) { const D = loop([[-.88, .235], [.88, .235], [.76, .335], [-.76, .335]], .02); fill(0, 'black', D, .012); ring(0, 'trim', D, [[.004, -.004], [.001, .024], [-.010, .022], [-.014, .010]]); for (const q of [-.24, 0, .24]) fill(0, 'trim', quad(q - .012, q + .012, .238, .330, .003), .030); }
    // --- kabarık çamurluk: yuvayı saran yumuşak kas, dışa doğru gövdeye erir
    const pr = [[-.002, -.05], [-.002, .026], [.012, .031], [.035, .032], [.065, .029], [.095, .022], [.125, .012], [.155, .002], [.175, -.008]], W = .175, sm = k => k * k * (3 - 2 * k);
    // şeridin a açısındaki eni: tampon ucuna ve kaput kenarına sığacak kadar daralır
    const span = (q, a) => { const c = Math.cos(a) * (q === xf ? -1 : 1), lim = q === xf ? F - q : q - Rr; return Math.min(W, c > 0 ? (lim - .02) / c - R : W, (S.top(q - Math.cos(a) * (R + .1)) - .065 - S.wy) / Math.max(.2, Math.sin(a)) - R); };
    const gain = (q, a) => sm(clamp(Math.sin(a) * 1.5, 0, 1)) * span(q, a) / W;
    if (!b.wide) for (const q of [xf, xr]) bins.both('paint', grid(56, 8, (u, v, i, j) => { const a = u * Math.PI, [t, o] = pr[j], r = R + (t > 0 ? t * span(q, a) / W : t), x = q - Math.cos(a) * r, y = S.wy + Math.sin(a) * r; return uv([S.deform(x, y), y, S.side(x, y) + (o > 0 ? o * gain(q, a) : o)]); }));
    // kapı altındaki alçak kırım: gövde çizgisiyle aynı yönde akan tek temiz yüzey
    const low = x => .40 - .085 * x, crease = (x, d) => { const y = low(x), up = S.side(x, y + .10), dn = S.side(x, y - .035); return (d > 0 ? lerp(dn, up, sm(clamp(d / .10, 0, 1))) : lerp(dn, S.side(x, y + d), clamp(-d / .06, 0, 1))) + .004; }, cx = [xr + R + .012, xf - R - .012];
    const cd = [-.085, -.075, -.06, -.04, -.02, 0, .012, .025, .04, .055, .07, .085, .10, .112]; bins.both('paint', grid(48, 13, (u, v, i, j) => { const x = lerp(cx[0], cx[1], u), y = low(x) + cd[j]; return uv([x, y, crease(x, cd[j]) - (j === 13 ? .012 : j ? 0 : .006)]); }));
    // çizgiler bütün bu katmanların en üstünden geçer
    const skin = (x, y) => { let z = S.side(x, y); if (x > cx[0] && x < cx[1] && Math.abs(y - low(x) - .013) < .09) z = Math.max(z, crease(x, y - low(x))); if (!b.wide) for (const q of [xf, xr]) { const a = Math.atan2(y - S.wy, q - x), m = a > 0 ? span(q, a) : 0, t = (Math.hypot(x - q, y - S.wy) - R) * W / (m || 1); if (m > 0 && t > 0 && t < .155) { let j = 1; while (j < 7 && pr[j + 1][0] < t) j++; z = Math.max(z, S.side(x, y) + lerp(pr[j][1], pr[j + 1][1], (t - pr[j][0]) / (pr[j + 1][0] - pr[j][0])) * gain(q, a)); } } return z; };
    for (const X of B.doors) { const y0 = Math.max(.262, S.bot(X) + .006); bins.both('line', grid(70, 1, (u, v) => { const y = lerp(y0, S.top(X) - .05, u), x = X + (v - .5) * .008; return [x, y, skin(x, y) + .004]; })); }
    if (!b.wide) bins.both('line', grid(24, 1, (u, v) => { const a = -u * Math.PI, r = .065 + v * .006, x = xr + R * .3 + Math.cos(a) * r, y = S.wy + R + .15 + Math.sin(a) * r; return [x, y, skin(x, y) + .004]; }));   // depo kapağının çamurluk altında kalan yarısı
    // --- tavan spoylerinin altı ve yanakları: levha gibi durmasın
    if (b.spoiler === 4) { const rx = B.roof[2][0] + .06, ry = S.roof(rx) + .02, w = B.roofHalf - .04, up = u => ry - u * .02 + u * u * .02;
      const dn = u => Math.max(S.roof(rx - u * .29) - .01, up(u) - .012 - .034 * u);
      bins.both('paint', grid(8, 3, (u, v) => [rx - u * .29, lerp(dn(u), up(u), v), w + (1 - v) * .006]));
      bins.add('paint', grid(8, 14, (u, v) => { const z = lerp(-w, w, v); return [rx - u * .29, dn(u) + .001, z]; }), grid(1, 14, (u, v) => { const z = lerp(-w, w, v); return [rx - .29 + (1 - u) * .012, lerp(dn(1), up(1) + .018 * (1 - (z / w) ** 2), u), z]; }));
      bins.add('tailOn', box(.012, .011, .34, rx - .286, up(1) - .012, 0)); }
    // --- eşik: koyu şerit üstünde zıt renkte ince çizgi
    if (!b.skirt) { const a = xr + R + .03, e = xf - R - .03; strip('black', a, e, [[.163, -.02], [.163, .012], [.174, .014], [.232, .016], [.236, -.004]]); strip('rev', a, e, [[.232, -.004], [.234, .020], [.254, .018], [.256, -.004]]); }
  }
};
