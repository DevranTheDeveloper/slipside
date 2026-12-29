// Girdi katmanı: her kaynak aynı alanları doldurur. Dokunmatik kaynak touch.js'te eklenir; tap ve hold ekrandaki düğmeleri tuş gibi çalıştırır.
import { noInput } from './physics.js';
const K = {}, once = {}, dn = {}; export const sources = [];
const map = { KeyW: 't', ArrowUp: 't', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', Space: 'h', ShiftLeft: 'n', ShiftRight: 'n' };
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (map[e.code]) { K[map[e.code]] = 1; if (e.target.tagName !== 'BUTTON' || e.code !== 'Space') e.preventDefault(); } dn[e.code] = 1; if (!e.repeat) once[e.code] = 1; });
addEventListener('keyup', e => { dn[e.code] = 0; if (map[e.code]) K[map[e.code]] = 0; }); export const clearKeys = () => { for (const k in K) K[k] = 0; for (const k in dn) dn[k] = 0; }; addEventListener('blur', clearKeys);
export const held = c => !!dn[c];
export const tap = c => { once[c] = 1; }, hold = (c, on) => { dn[c] = on ? 1 : 0; };
export const pressed = c => { const v = once[c]; once[c] = 0; return !!v; };
let st = 0; const inp = noInput(), gp = {};
sources.push(i => { i.direct = false; i.throttle = K.t ? 1 : 0; i.brake = K.b ? 1 : 0; i.steer = (K.r ? 1 : 0) - (K.l ? 1 : 0); i.hand = !!K.h; i.nitro = !!K.n; i.up = pressed('KeyE'); i.down = pressed('KeyQ'); });
sources.push(i => { const g = navigator.getGamepads?.()[0]; if (!g) return; const b = n => g.buttons[n]?.value || 0, x = g.axes[0] || 0; i.throttle = Math.max(i.throttle, b(7)); i.brake = Math.max(i.brake, b(6)); if (Math.abs(x) > .12) i.steer = x; i.hand ||= b(0) > .5; i.nitro ||= b(1) > .5; for (const [n, k] of [[5, 'up'], [4, 'down']]) { const v = b(n) > .5; if (v && !gp[n]) i[k] = true; gp[n] = v; } });
export function read(dt) { for (const s of sources) s(inp); const d = inp.steer - st, r = (inp.direct ? 18 : Math.sign(inp.steer) === -Math.sign(st) || !inp.steer ? 7 : 4.2) * dt; st += Math.max(-r, Math.min(r, d)); inp.steer = st; return inp; }
export const clearInput = () => { for (const k in once) once[k] = 0; };
