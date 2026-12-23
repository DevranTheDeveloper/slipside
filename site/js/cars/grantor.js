// Grantor V8: uzun düz kaput, kısa kuyruk, geride duran basık kabin
export default {
  name: 'Grantor V8', year: 2004, tag: 'Büyük V8 kupe', drive: 'RWD',
  desc: 'Çok güçlü, ağır burun. Gazla arkası kolay kayar.',
  a: 1.32, b: 1.40, mass: 1620, torque: 440, grip: .96, redline: 6200, final: 3.3, engine: '5.0 V8 atmosferik',
  defaults: { paint: '#4a0914', finish: 1, rim: 4, rimSize: 1, rimColor: '#7d8489' }, spoilers: [0, 1, 2, 3],
  body: { era: 2, boot: 1, hoodEnd: .13, plates: [.475, .070, .50, .062], crease: .24, smooth: .45, W: .968, front: 2.27, rear: -2.27, sill: .16, r: .05, bulgeF: .085, bulgeR: .05,
    top: [[-2.27,.935],[-2.20,.975],[-1.62,.995],[-1.20,.985],[-.62,.935],[.42,.925],[1.30,.920],[2.10,.885],[2.27,.850]],
    half: [[-2.27,.845],[-2.05,.905],[-1.42,.968],[-.85,.905],[0,.878],[.75,.890],[1.32,.930],[1.95,.895],[2.27,.835]],
    roof: [[-1.78,.985],[-1.12,1.245],[-.92,1.290],[-.42,1.312],[-.22,1.300],[-.08,1.262],[.46,.915]],
    roofHalf: .555, glassX: [-1.10,.30], pillars: [-.72], doors: [.46,-.80], nose: [[.16,-.05],[.36,.01],[.52,.02],[.66,.015],[.84,.045]], wheelR: .345, seat: -.36, two: 1 },
  face({ S, b, bins, patch, bar, round, slab, xh, grid, box, lerp, F, Rr, xf, xr, R, top }) {
    const two = (f, k, s0, s1, y0, y1, o) => { bar(f, k, s0, s1, y0, y1, o, 6); bar(f, k, -s1, -s0, y0, y1, o, 6); };
    const frame = (f, k, s0, s1, y0, y1, ts, ty, o) => { two(f, k, s0, s1, y0, y0 + ty, o); two(f, k, s0, s1, y1 - ty, y1, o); two(f, k, s0, s0 + ts, y0 + ty, y1 - ty, o); two(f, k, s1 - ts, s1, y0 + ty, y1 - ty, o); };
    const rect = (f, k, s0, s1, y0, y1, o, sym = true, n = 10) => patch(f, k, [[s0, y0], [s1, y0], [s1, y1], [s0, y1]], o, sym, n);
    // uçları gövdeye eriyerek biten hacimli tampon: kesit [y, çıkıntı] noktalarıyla verilir
    const vol = (f, k, s1, prof, n = 44) => bins.add(k, grid(n, prof.length - 1, (u, v, i, j) => { const s = s1 <= 1 ? lerp(-s1, s1, u) : i < 9 ? lerp(-s1, -1, i / 8) : i > n - 9 ? lerp(s1, 1, (n - i) / 8) : lerp(-1, 1, (i - 8) / (n - 16)), a = Math.abs(s), t = a < 1.02 ? 1 : Math.max(0, 1 - ((a - 1.02) / (s1 - 1.02)) ** 1.6), [y, o] = prof[j]; return S.face(f, s, y, o < 0 ? o : o * t - .004 * (1 - t)); }));
    // davlumbaz: çamurluk ağzından içeri kapanır, gövdenin içi görünmez
    for (const q of [xf, xr]) bins.both('black', grid(30, 1, (u, v, i) => { const a = Math.min(1, Math.max(0, (i - 1) / 28)) * Math.PI, x = q - Math.cos(a) * (R - .001), y = i === 0 || i === 30 ? S.B.sill + .01 : S.bot(x); return [x, y, S.side(x, y) - .004 - v * .34]; }));
    // ön: boydan boya gömük karanlık bant, üstünde kaput dudağı, altında kalın tampon
    rect(1, 'black', -1.0, 1.0, .580, .790, .005, false, 40); rect(1, 'mesh', -.70, .70, .590, .784, .010, false, 28);
    vol(1, 'paint', 1.46, [[.782, -.01], [.786, .050], [.800, .062], [.818, .056], [.834, .0]]); vol(1, 'paint', 1.50, [[.405, -.002], [.440, .046], [.545, .066], [.566, .060], [.582, .0]]);
    bar(1, 'black', -1.0, 1.0, .574, .582, .030, 34); vol(1, 'paint', .718, [[.664, -.01], [.668, .046], [.686, .052], [.706, .030], [.710, -.01]], 28);
    frame(1, 'trim', .72, .97, .592, .782, .016, .012, .052); rect(1, 'reflect', .737, .953, .604, .770, .014, true, 16); rect(1, 'lamp', .785, .905, .640, .734, .030); frame(1, 'drl', .750, .940, .614, .760, .012, .008, .036);
    patch(1, 'amber', [[1.14, .640], [1.32, .640], [1.32, .672], [1.14, .672]], .008);
    if (!b.front) { rect(1, 'black', .70, .98, .235, .335, .008); round(1, .84, .285, .034, 'lamp', .014); }
    // arka: koyu pano, her yanda iki içi boş dikdörtgen ışık
    rect(0, 'black', -1.0, 1.0, .665, .855, .005, false, 30); vol(0, 'paint', 1.40, [[.850, -.01], [.853, .036], [.872, .044], [.892, .0]]); vol(0, 'paint', 1.50, [[.385, -.002], [.420, .040], [.600, .056], [.632, .050], [.650, .0]]); bar(0, 'black', -.98, .98, .652, .662, .018, 34);
    for (const [s0, s1] of [[.36, .64], [.68, .96]]) { rect(0, 'tail', s0 + .02, s1 - .02, .690, .832, .010); frame(0, 'tailOn', s0, s1, .678, .844, .030, .024, .030); rect(0, 'black', s0 + .07, s1 - .07, .725, .797, .014); }
    rect(0, 'rev', .20, .31, .690, .725, .012); bar(0, 'trim', -.31, .31, .755, .768, .020, 12);
    // kaput: geniş, alçak kabarıklık ve geriye bakan iki yarık
    if (!b.hood) {
      const hy = (x, z) => top(x) + S.crown(x, z, S.shoulder(x));
      bins.add('paint', grid(22, 16, (u, v) => { const x = lerp(.62, 2.02, u), w = lerp(.44, .33, u), z = lerp(-w, w, v), e = Math.min(1, (1 - Math.abs(v * 2 - 1)) * 5), p = Math.min(1, u * 9, (1 - u) * 3.2); return [S.deform(x, hy(x, z)), hy(x, z) - .004 + .034 * e * p, z]; }));
      bins.both('black', grid(1, 6, (u, v) => { const x = .98 + u * .035, z = lerp(.10, .30, v); return [x, hy(x, z) + .0325, z]; }));
    }
  }
};
