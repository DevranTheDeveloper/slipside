// Bastion XL: yüksek burunlu, beş kapılı, iki hacimli büyük SUV
export default {
  name: 'Bastion XL', year: 2005, tag: 'Büyük lüks SUV', drive: 'AWD',
  desc: 'Ağır ama güçlü. Dört çeker, düz yolda hız kaybetmez.',
  a: 1.43, b: 1.46, mass: 2150, torque: 490, grip: .93, redline: 6000, final: 3.5, hcg: .62, engine: '5.6 V8 atmosferik',
  defaults: { paint: '#15181c', rim: 1, rimSize: 1, rimColor: '#6f767b', finish: 1 }, spoilers: [0, 4, 5],
  body: { era: 0, hoodEnd: .10, plates: [.575, .062, .755, .02], crease: .42, smooth: .35, W: .97, front: 2.26, rear: -2.36, sill: .24, r: .05, bulgeF: .07, bulgeR: .04,
    top: [[-2.36,1.045],[-2.30,1.085],[-1.4,1.095],[0,1.075],[1.0,1.060],[1.75,1.025],[2.14,.985],[2.26,.945]],
    half: [[-2.36,.875],[-2.15,.930],[-1.45,.965],[0,.950],[1.40,.965],[2.0,.930],[2.26,.865]],
    roof: [[-2.30,1.090],[-2.12,1.52],[-2.00,1.700],[-1.2,1.768],[-.2,1.775],[.22,1.750],[.36,1.700],[1.00,1.058]],
    roofHalf: .71, glassX: [-1.76,.80], pillars: [-.14,-1.18], doors: [.92,-.14,-1.14], nose: [[.24,-.05],[.45,.01],[.65,.02],[.85,.01],[.97,-.02]], wheelR: .40, seat: .06 },
  face({ S, b, B, bins, patch, bar, round, slab, xh, grid, box, lerp, F, Rr, xf, xr, R, top }) {
    const two = (f, k, s0, s1, y0, y1, o) => { bar(f, k, s0, s1, y0, y1, o, 6); bar(f, k, -s1, -s0, y0, y1, o, 6); };
    const frame = (f, k, s0, s1, y0, y1, ts, ty, o) => { two(f, k, s0, s1, y0, y0 + ty, o); two(f, k, s0, s1, y1 - ty, y1, o); two(f, k, s0, s0 + ts, y0 + ty, y1 - ty, o); two(f, k, s1 - ts, s1, y0 + ty, y1 - ty, o); };
    const rect = (f, k, s0, s1, y0, y1, o, sym = true, n = 10) => patch(f, k, [[s0, y0], [s1, y0], [s1, y1], [s0, y1]], o, sym, n);
    // uçları gövdeye eriyerek biten hacimli tampon: kesit [y, çıkıntı] noktalarıyla verilir
    const vol = (f, k, s1, prof, n = 44) => bins.add(k, grid(n, prof.length - 1, (u, v, i, j) => { const s = s1 <= 1 ? lerp(-s1, s1, u) : i < 9 ? lerp(-s1, -1, i / 8) : i > n - 9 ? lerp(s1, 1, (n - i) / 8) : lerp(-1, 1, (i - 8) / (n - 16)), a = Math.abs(s), t = a < 1.02 ? 1 : Math.max(0, 1 - ((a - 1.02) / (s1 - 1.02)) ** 1.6), [y, o] = prof[j]; return S.face(f, s, y, o < 0 ? o : o * t - .004 * (1 - t)); }));
    // davlumbaz: çamurluk ağzından içeri kapanır, gövdenin içi görünmez
    for (const q of [xf, xr]) bins.both('black', grid(30, 1, (u, v, i) => { const a = Math.min(1, Math.max(0, (i - 1) / 28)) * Math.PI, x = q - Math.cos(a) * (R - .001), y = i === 0 || i === 30 ? S.B.sill + .01 : S.bot(x); return [x, y, S.side(x, y) - .004 - v * .34]; }));
    // ön: yüksek ızgara, iki kalın yatay çubuk, üst üste kare farlar
    rect(1, 'black', -.62, .62, .665, .925, .006, false, 24); rect(1, 'mesh', -.60, .60, .675, .915, .010, false, 24);
    bar(1, 'chrome', -.64, .64, .915, .932, .050, 24); bar(1, 'chrome', -.64, .64, .660, .674, .050, 24); two(1, 'chrome', .622, .64, .674, .915, .050);
    for (const y of [.728, .822]) { bar(1, 'trim', -.62, .62, y - .006, y + .046, .030, 24); bar(1, 'chrome', -.62, .62, y, y + .040, .040, 24); }
    rect(1, 'black', .68, 1.02, .665, .930, .006); patch(1, 'amber', [[1.12, .745], [1.30, .745], [1.30, .780], [1.12, .780]], .008);
    for (const y of [.678, .804]) { frame(1, 'trim', .70, .99, y, y + .114, .014, .009, .034); rect(1, 'reflect', .715, .975, y + .009, y + .105, .012); rect(1, 'lamp', .785, .905, y + .030, y + .084, .026); frame(1, 'drl', .740, .950, y + .016, y + .098, .012, .006, .024); }
    vol(1, 'paint', 1.50, [[.470, -.002], [.505, .044], [.610, .056], [.634, .050], [.650, .0]]); bar(1, 'chrome', -1.0, 1.0, .616, .626, .060, 34);
    if (!b.front) { rect(1, 'black', .72, 1.0, .335, .445, .008); round(1, .86, .390, .038, 'lamp', .014); bar(1, 'trim', -.60, .60, .300, .325, .04, 20); }
    // arka: köşelerde yüksek ışık sütunları, bagaj kapağı, krom şerit
    rect(0, 'black', .82, 1.10, .640, 1.015, .006); rect(0, 'tail', .835, 1.085, .652, 1.003, .012); two(0, 'tailOn', .865, .905, .665, .990, .026); for (const y of [.730, .815, .900]) two(0, 'black', .835, 1.085, y, y + .008, .020); rect(0, 'rev', .935, 1.06, .660, .722, .016); rect(0, 'amber', .935, 1.06, .745, .808, .016);
    vol(0, 'paint', 1.50, [[.400, -.002], [.440, .044], [.580, .056], [.606, .050], [.622, .0]]); bar(0, 'trim', -.72, .72, .586, .608, .062, 30); bar(0, 'chrome', -.42, .42, .845, .872, .030, 16); rect(0, 'line', .775, .782, .62, 1.01, .004, true, 1);
    // krom cam çizgisi ve tavan rayları
    const gb = .80, cab = (x, y, o) => [x, y, S.cab(x, y) + o];
    bins.both('chrome', grid(40, 1, (u, v) => { const x = lerp(-2.20, gb + .16, u); return cab(x, top(x) + .006 + v * .021, .010); }));
    const rail = (x0, x1) => bins.both('chrome', grid(26, 4, (u, v, i, j) => { const x = lerp(x0, x1, u), e = Math.min(1, Math.min(u, 1 - u) * 14), y = S.roof(x) + .012 + .040 * e, z = B.roofHalf - .075; return [x, y + [0, .020, .020, 0, 0][j], z + [-.014, -.012, .012, .014, -.014][j]]; }));
    rail(-1.85, .02);
    if (!b.skirt) bins.both('trim', box(xf - xr - 2 * R - .08, .035, .10, (xf + xr) / 2, .235, S.side(0, .26) + .005));
    xh(.40, xr + R + .10, xf - R - .06, .010);
  }
};
