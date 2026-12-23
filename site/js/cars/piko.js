// Piko 16: 1986, kutu gibi küçük hatchback. Köşesi kesik kare far, siyah bant, gövde renginde çapraz çizgi.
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
  name: 'Piko 16', year: 1986, tag: 'Küçük kutu hatchback', drive: 'FWD', desc: 'En hafifi. Dar sokakta çevik, düz yolda yavaş.',
  a: 1.10, b: 1.21, mass: 860, torque: 150, grip: 1.05, redline: 7000, final: 4.3, engine: '1.6 atmosferik', hcg: .50,
  defaults: { paint: '#f0b71e', rim: 0, rimColor: '#c9ced0' }, spoilers: [0, 4, 5, 3],
  body: { era: 0, hoodEnd: .09, plates: [.425, .064, .625, .012], crease: .15, smooth: .06, W: .80, front: 1.82, rear: -1.81, sill: .185, r: .028, bulgeF: .040, bulgeR: .028,
    top: [[-1.81,.860],[-1.77,.890],[-1.2,.905],[.72,.878],[1.68,.800],[1.79,.775],[1.82,.745]],
    half: [[-1.81,.745],[-1.70,.785],[-1.21,.80],[1.10,.80],[1.65,.780],[1.82,.735]],
    roof: [[-1.73,.885],[-1.57,1.335],[-1.48,1.398],[-.50,1.430],[.13,1.412],[.235,1.376],[.76,.868]],
    roofHalf: .595, glassX: [-1.42,.54], pillars: [-.54], doors: [.585,-.58], nose: [[.18,-.03],[.34,.01],[.5,.012],[.77,-.035]], wheelR: .30 },
  face(h) {
    const { S, b, bins, grid, box, bar, patch, slab, xf, xr, R, lerp, B } = h, { area, frame, inset } = kit(h);
    // --- ön: tek parça siyah bant, içinde ızgara ve farlar
    patch(1, 'black', [[-1.0, .555], [1.0, .555], [1.0, .720], [-1.0, .720]], .004, false, 26);
    for (let i = 0; i < 4; i++) bar(1, 'trim', -.56, .56, .576 + i * .032, .586 + i * .032, .018);
    area(1, 'paint', [[-.43, .557], [-.27, .557], [-.11, .718]], [[-.43, .557], [-.27, .718], [-.11, .718]], .028, false); frame(1, 'paint', [[-.43, .557], [-.27, .557], [-.11, .718], [-.27, .718]], .004, .028, .02, false);
    const L = [[.710, .565], [.935, .565], [.935, .712], [.650, .712], [.650, .610]], K = inset(L, .034);
    const fill = (P, key, out) => area(1, key, [P[4], P[0], P[1]], [P[3], P[2]], out);
    fill(L, 'reflect', .010); frame(1, 'trim', L, .012, .034, .008); frame(1, 'chrome', inset(L, .012), .004, .026, .010);
    fill(K, 'lamp', .016); for (const s of [.70, .78, .86]) patch(1, 'reflect', [[s, .590], [s + .010, .590], [s + .010, .690], [s, .690]], .020, true, 1, 3);
    patch(1, 'amber', [[.965, .572], [1.13, .572], [1.13, .706], [.965, .706]], .012); for (const y of [.605, .639, .673]) patch(1, 'black', [[.965, y], [1.13, y], [1.13, y + .005], [.965, y + .005]], .016);
    // --- tamponlar: siyah plastik, ortasında ince parlak çıta
    slab(1, .365, .505, .052, 1.36, 'black'); slab(1, .418, .432, .058, 1.35, 'trim'); slab(0, .365, .505, .048, 1.2, 'black'); slab(0, .418, .432, .054, 1.19, 'trim');
    if (!b.front) patch(1, 'amber', [[.72, .458], [.90, .458], [.90, .488], [.72, .488]], .062, true, 4, 1);
    // --- yan bant: kalın siyah çıta, kapı aralığında bölünür
    const strip = (a, e) => { const y0 = .400, y1 = .492, pr = [[y0, 0], [y0 + .010, .022], [y1 - .010, .022], [y1, 0]]; for (let j = 0; j < 3; j++) bins.both('black', grid(16, 1, (u, v) => { const x = lerp(a, e, u), p = pr[j + v]; return [x, p[0], S.side(x, p[0]) + p[1]]; })); for (const x of [a, e]) bins.both('black', grid(1, 1, (u, v) => { const p = pr[v ? 3 - u : u]; return [x, p[0], S.side(x, p[0]) + p[1]]; })); };
    const g = .006, x0 = xr + R + (b.wide ? .085 : .055), x1 = xf - R - (b.wide ? .085 : .055); strip(x0, B.doors[1] - g); strip(B.doors[1] + g, B.doors[0] - g); strip(B.doors[0] + g, x1);
    // --- arka: köşede ince dikey lamba
    const T = [[.900, .545], [1.090, .545], [1.090, .840], [.900, .840]]; area(0, 'black', T.slice(0, 2), [T[3], T[2]], .006); frame(0, 'trim', T, .010, .026, .006);
    const cell = (key, y0, y1) => patch(0, key, [[.916, y0], [1.074, y0], [1.074, y1], [.916, y1]], .014, true, 6, 2);
    cell('amber', .765, .823); cell('tail', .622, .757); cell('rev', .557, .614); patch(0, 'tailOn', [[.936, .640], [1.054, .640], [1.054, .739], [.936, .739]], .018, true, 6, 2);
    for (const s of [-.82, .82]) bins.add('line', grid(1, 12, (u, v) => S.face(0, s + u * .008, lerp(.51, S.top(S.Rr) - .035, v), .004)));
    patch(0, 'black', [[-.40, .545], [.40, .545], [.40, .712], [-.40, .712]], .005, false, 14); bar(0, 'trim', -.40, .40, .712, .735, .026); bar(0, 'chrome', -.06, .06, .775, .792, .016, 4);
  }
};
