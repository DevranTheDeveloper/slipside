// Tenkai RS: uzun burunlu 2+2 kupe. Basık füme far içinde iki yatay ışık çubuğu, ortada gövde rengi gaga, arkada kanca biçimli stop.
export default {
  name: 'Tenkai RS', year: 1998, tag: 'Uzun burunlu 2+2 kupe', drive: 'RWD', desc: 'Ağır ama güçlü. Uzun düzlükte arayı açar.',
  a: 1.27, b: 1.28, mass: 1420, torque: 312, redline: 7300, final: 3.55, hcg: .40, engine: '2.7 altı silindir, turbo',
  defaults: { paint: '#07595c', finish: 1, rim: 1, rimSize: 1, rimColor: '#c3c8cb' }, spoilers: [0, 1, 2, 3],
  body: { era: 1, boot: 1, plates: [.450, .018, .640, .02], crease: .9, smooth: 1, hoodEnd: .24, W: .915, front: 2.06, rear: -2.18, sill: .155, r: .115, bulgeF: .15, bulgeR: .22,
    top: [[-2.18,.850],[-2.08,.925],[-1.62,.938],[-1.0,.920],[0,.888],[.66,.875],[1.25,.850],[1.70,.790],[1.93,.728],[2.06,.680]],
    half: [[-2.18,.64],[-2.11,.735],[-1.98,.815],[-1.72,.875],[-1.28,.915],[-.55,.880],[.15,.865],[1.27,.905],[1.68,.862],[1.92,.790],[2.06,.700]],
    roof: [[-1.70,.944],[-1.32,1.075],[-.92,1.205],[-.42,1.272],[-.06,1.262],[.18,1.205],[.80,.878]],
    roofHalf: .54, glassX: [-1.18,.46], pillars: [-.62], doors: [.68,-.74], seat: -.16,
    nose: [[.155,-.05],[.28,.02],[.42,.035],[.54,.015],[.62,-.05]], wheelR: .34 },
  face({ S, B, F, Rr, xf, R, b, bins, grid, box, clamp, lerp, xh, round, top }) {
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

    // --- ön: füme mercek, iki yatay ışık çubuğu
    const lamp = loop([[.40, .518], [1.08, .548], [1.38, .652], [.98, .628], [.43, .588]], .022);
    ring(1, 'black', lamp, [[-.004, .003], [.004, .013], [.010, .002]], true); fill(1, 'lens', lamp, .005, .004, true);
    for (const [y, a, e] of [[.540, .47, 1.06], [.572, .50, 1.22]]) { const P = []; for (let i = 0; i <= 8; i++) { const s = lerp(a, e, i / 8); P.push([s, y + .030 * clamp((s - .45) / .6, 0, 2) ** 1.6]); } rod(1, 'chrome', P, .012, .008, .003, true); rod(1, 'drl', P, .0075, .011, .007, true); }
    // orta gaga: kaputtan ağza inen gövde rengi çıkıntı
    bins.add('paint', grid(24, 14, (u, v) => { const y = lerp(.485, .624, v), w = lerp(.40, .33, v), q = u * 2 - 1, k = Math.sin(Math.min(1, .25 + v * 1.7) * Math.PI / 2) * (1 - clamp((v - .55) / .45, 0, 1) ** 2); return uv(sf(1, q * w, y, -.008 + .085 * (1 - q * q) ** 1.5 * k)); }));
    { const p = sf(1, 0, .450, .018); bins.add('trim', box(.05, .120, .510, p[0] - .016, .450, 0)); }   // plaka yuvası
    // kaputta öne doğru daralan uzun kubbe
    if (!b.hood) bins.add('paint', grid(26, 20, (u, v) => { const x = lerp(.80, 1.80, u), w = lerp(.44, .27, u), q = v * 2 - 1, z = q * w, Y = top(x) + S.crown(x, z, S.shoulder(x)) - .003 + .026 * Math.sin(Math.PI * u ** .8) ** .7 * (1 - q ** 4) ** 1.2; return [S.deform(x, Y), Y, z, (x - Rr) / (F - Rr), .97]; }));
    // alçak geniş ağız: içeride ızgara, dışarı taşan dudak
    if (!b.front) { const m = loop([[-.80, .225], [.80, .225], [.70, .372], [-.70, .372]], .05); fill(1, 'mesh', m, .010); ring(1, 'paint', m, [[-.002, .004], [.004, .040], [.016, .050], [.040, .036], [.062, -.006]]); for (const y of [.275, .322]) rod(1, 'trim', [[-.74, y], [0, y], [.74, y]], .006, .012, .014);
      round(1, .985, .330, .034, 'lamp', .014); }
    // --- arka: kanca stop. Koyu yuva, içinde yanan L çubuğu
    const hook = [[.52, .640], [.80, .638], ...Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI / 2; return [1.0 + Math.sin(a) * .105, .708 - Math.cos(a) * .068]; }), [1.115, .800]], cut = (a, z) => hook.map(([s, y], i) => i === 0 ? [s + a, y] : i === hook.length - 1 ? [s, y - z] : [s, y]);
    rod(0, 'black', hook, .046, -.002, .016, true); rod(0, 'tail', cut(.01, .008), .034, .009, .010, true); rod(0, 'tailOn', cut(.17, .025), .0095, .0185, .009, true);
    rod(0, 'rev', [[.54, .640], [.64, .640]], .018, .0195, .004, true);
    // tampon omzu: gövdeden yumuşakça çıkan raf ve altındaki ek yeri
    bins.add('paint', grid(71, 14, (u, v) => { const s = lerp(-1.42, 1.42, u), y = lerp(.34, .565, v), e = clamp((1.42 - Math.abs(s)) / .40, 0, 1); return uv(sf(0, s, y, -.014 + e * (2 - e) * .054 * Math.sin(Math.PI * v) ** .8)); }));
    // bagaj kapağının arka kesiği
    rod(0, 'line', [[-.90, .578], [0, .578], [.90, .578]], .0035, .002, .002);
  }
};
