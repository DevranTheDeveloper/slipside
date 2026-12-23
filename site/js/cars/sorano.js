// Sorano R4: 2002, dik sedan. İçinde dikey ışık çubuğu olan yamuk far, üç eşit olmayan ızgara ağzı, üst üste üç bloklu stop.
// [s,y] düzleminde köşe listesiyle çizim: alan (dolu yüzey) ve çerçeve (dışa çıkan, iç duvarı olan kasnak)
function kit({ S, bins, grid, lerp }) {
  const at = (p, s) => { let i = 0; while (i < p.length - 2 && s > p[i + 1][0]) i++; const [a, b] = [p[i], p[i + 1]]; return lerp(a[1], b[1], b[0] === a[0] ? 0 : Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0])))); };
  const area = (f, key, lo, hi, out, sym = true, m = 4) => { const s0 = lo[0][0], s1 = lo.at(-1)[0], X = [...lo, ...hi].map(p => p[0]); for (let i = 1; i < 12; i++) X.push(lerp(s0, s1, i / 12)); const Q = [...new Set(X.map(v => +v.toFixed(4)))].sort((a, b) => a - b); bins[sym ? 'both' : 'add'](key, grid(Q.length - 1, m, (u, v, i) => S.face(f, Q[i], lerp(at(lo, Q[i]), at(hi, Q[i]), v), out))); };
  const inset = (P, w) => { const k = .8, n = P.length, A = P.reduce((t, p, i) => { const q = P[(i + 1) % n]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1, N = (p, q) => { const x = (q[0] - p[0]) * k, y = q[1] - p[1], l = Math.hypot(x, y); return [-y / l * A, x / l * A]; };
    return P.map((p, i) => { const a = N(P[(i + n - 1) % n], p), b = N(p, P[(i + 1) % n]), d = 1 + a[0] * b[0] + a[1] * b[1]; return [p[0] + (a[0] + b[0]) / d * w / k, p[1] + (a[1] + b[1]) / d * w]; }); };
  const frame = (f, key, P, w, out, base = 0, sym = true) => { const I = inset(P, w), n = P.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, L = (A, u) => [lerp(A[i][0], A[j][0], u), lerp(A[i][1], A[j][1], u)]; for (const [A, a, B, b] of [[P, -.01, P, out], [P, out, I, out], [I, out, I, base]]) bins[sym ? 'both' : 'add'](key, grid(6, 1, (u, v) => { const q = L(v ? B : A, u); return S.face(f, q[0], q[1], v ? b : a); })); } };
  return { area, frame, inset };
}
export default {
  name: 'Sorano R4', year: 2002, tag: 'Dört kapılı sedan', drive: 'AWD', desc: 'Dört çeker. Kalkışı en hızlı, son hızı orta.',
  a: 1.22, b: 1.31, mass: 1410, torque: 350, grip: 1.02, redline: 6700, final: 4.35, engine: '2.0 turbo beslemeli',
  defaults: { paint: '#12452f', rim: 4, rimColor: '#c3c8ca', spoiler: 1, finish: 1 }, spoilers: [0, 1, 2, 3],
  body: { era: 2, boot: 1, hoodEnd: .15, plates: [.415, .048, .700, .014], crease: .28, smooth: .45, W: .895, front: 2.05, rear: -2.20, sill: .165, r: .050, bulgeF: .12, bulgeR: .095,
    top: [[-2.20,.945],[-2.13,.995],[-1.55,1.005],[.86,.925],[1.55,.880],[1.93,.826],[2.05,.776]],
    half: [[-2.20,.775],[-2.14,.818],[-2.0,.862],[-1.31,.895],[0,.872],[1.22,.895],[1.74,.870],[1.92,.838],[2.01,.796],[2.05,.760]],
    roof: [[-1.52,.995],[-1.17,1.330],[-1.05,1.400],[-.30,1.450],[.16,1.435],[.31,1.390],[.90,.915]],
    roofHalf: .610, glassX: [-1.27,.66], pillars: [-1.00,-.24], doors: [.76,-.27,-1.02], nose: [[.16,-.03],[.32,.02],[.5,.03],[.79,-.03]], wheelR: .335 },
  face(h) {
    const { S, b, bins, grid, bar, patch, round, slab, xf, xr, R, lerp, lo, B, clamp } = h, { area, frame, inset } = kit(h), Len = S.F - S.Rr;
    // --- ön far: dıştan geniş yamuk; içte dikey ışık çubuğu, dışta tek mercek
    const L = [[.510, .585], [1.02, .560], [1.27, .612], [1.20, .737], [.585, .737]], top = P => [[P[0][0], P[0][1]], P[4], P[3], [P[2][0], P[2][1]]], fill = (P, k, o) => area(1, k, [P[0], P[1], P[2]], top(P), o);
    fill(L, 'black', .006); frame(1, 'trim', L, .009, .028, .006); patch(1, 'reflect', [[.755, .592], [1.04, .578], [1.03, .721], [.785, .721]], .010, true, 10, 5); frame(1, 'chrome', [[.755, .592], [1.04, .578], [1.03, .721], [.785, .721]], .006, .018, .010);
    patch(1, 'lamp', [[.620, .600], [.680, .598], [.710, .719], [.650, .719]], .020, true, 2, 4); round(1, .905, .652, .052, 'lamp', .020); patch(1, 'amber', [[1.075, .590], [1.20, .618], [1.165, .718], [1.07, .718]], .016);
    // --- ızgara: üç eşit olmayan ağız, alt kenarları basamaklı
    [[-.46, .015, .572, 2], [.058, .30, .600, 1], [.343, .46, .630, 0]].forEach(([a, e, y0, n]) => { const G = [[a + .012, y0], [e - .012, y0], [e, .724], [a, .724]]; patch(1, 'mesh', G, .005, false, 10, 3); frame(1, 'trim', G, .010, .026, .004, false); for (let i = 1; i <= n; i++) { const y = lerp(y0, .724, i / (n + 1)); bar(1, 'trim', a + .018, e - .018, y - .005, y + .005, .017, 8); } });
    // --- tampon
    slab(1, .330, .505, .036, 1.54); slab(1, .500, .508, .040, 1.54, 'black'); if (!b.front) { patch(1, 'black', [[.68, .225], [1.02, .235], [1.0, .345], [.74, .345]], .012); round(1, .84, .287, .038, 'lamp', .018); const M = [[-.50, .222], [.50, .222], [.56, .345], [-.56, .345]]; patch(1, 'mesh', M, .012, false, 20); frame(1, 'trim', M, .012, .030, .010, false); bar(1, 'paint', -.52, .52, .278, .292, .026); }
    slab(0, .345, .530, .036, 1.51); slab(0, .428, .442, .041, 1.51, 'black'); patch(0, 'tail', [[.72, .462], [.93, .462], [.93, .486], [.72, .486]], .044, true, 6, 1);
    // --- şişkin çamurluk: jant yuvası çevresinde düz omuzlu dudak
    if (!b.wide) for (const q of [xf, xr]) { const pr = [[-.002, -.05], [-.002, .031], [.020, .034], [.040, .034], [.064, .032], [.090, .027], [.116, .020], [.140, .012], [.152, -.014]]; bins.both('paint', grid(56, 8, (u, v, i, j) => { const a = lerp(.0, 1, u) * Math.PI, r = R + pr[j][0], x = q - Math.cos(a) * r, y = S.wy + Math.sin(a) * r, e0 = clamp(Math.sin(a) * 1.7, 0, 1), e = e0 * e0 * (3 - 2 * e0); const base = [-.06, -.03, 0, .03, .06].reduce((t, k) => t + S.side(x, y + k), 0) / 5; return [x, y, base + (pr[j][1] > 0 ? pr[j][1] * e : pr[j][1]), (x - S.Rr) / Len, .6 * y / 1.5]; })); }
    // --- kaput menfezi: alçak, geniş, önü ok biçimli, iki dikmeyle bölünmüş
    if (!b.hood) { const y = (x, z) => S.top(x) + S.crown(x, z, S.shoulder(x)), W = .40, e = z => 1.50 - .20 * (Math.abs(z) / W), H = z => .050 * (1 - (Math.abs(z) / W) ** 5), uv = (x, z) => [(x - S.Rr) / Len, .7 + .3 * (1 - Math.abs(z) / S.shoulder(x))];
      bins.add('paint', grid(8, 24, (u, v) => { const z = lerp(-W, W, v), x = lerp(e(z), 1.08, u); return [x, y(x, z) + .003 + H(z) * (1 - u ** 1.6), z, ...uv(x, z)]; }));
      bins.add('black', grid(1, 24, (u, v) => { const z = lerp(-W * .97, W * .97, v), x = e(z) - .012; return [x, y(x, z) + .003 + u * H(z) * .96, z]; }));
      for (const z of [-.11, .11]) bins.add('paint', grid(1, 1, (u, v) => { const x = e(z) - .01 + u * .012; return [x, y(x, z) + .003 + v * H(z), z + (u - .5) * .02]; })); }
    // --- arka: üst üste üç blok
    const blk = (y0, y1, o, key, on) => { const P = [[.76 + o, y0], [1.13, y0], [1.13, y1], [.76 + o, y1]], q = inset(P, .012); area(0, 'black', P.slice(0, 2), [P[3], P[2]], .006); frame(0, 'trim', P, .008, .028, .006); area(0, key, q.slice(0, 2), [q[3], q[2]], .012); if (on) { const t = inset(P, .030); area(0, 'tailOn', t.slice(0, 2), [t[3], t[2]], .017); } };
    blk(.812, .910, 0, 'tail', 1); blk(.704, .802, .03, 'tail', 1); blk(.596, .694, .06, 'rev', 0); patch(0, 'amber', [[.985, .612], [1.11, .612], [1.11, .678], [.985, .678]], .018, true, 6, 2);
    patch(0, 'black', [[-.42, .625], [.42, .625], [.46, .775], [-.46, .775]], .006, false, 18); bar(0, 'paint', -.48, .48, .775, .800, .026);
    for (const s of [-.70, .70]) bins.add('line', grid(1, 12, (u, v) => S.face(0, s + u * .007, lerp(.56, S.top(S.Rr) - .05, v), .004))); patch(0, 'line', [[-.70, .556], [.70, .556], [.70, .563], [-.70, .563]], .004, false, 20, 1);
  }
};
