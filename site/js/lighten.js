// Telefonda yarışan araçları hafifletir: sedef ve ikinci vernik katı kapanır, rakiplerin küçük parçaları tek ağda birleşir.
// buildCar'ın döndürdüğü { root, body, wheels, mats } düzenine dayanır; parça adları malzeme adlarıdır.
import * as THREE from 'three';
import { phone } from './tier.js';
const KEEP = new Set(['paint', 'glass', 'lamp', 'drl', 'tail', 'tailOn', 'glow', 'shadow', '']), NEAR = new Set(['drl', 'plate']);
let mat = null;
// Renk, pürüz ve metallik köşede taşınır: onlarca malzeme tek çizim çağrısına iner.
const baked = () => { if (mat) return mat; mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }); mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rm;varying vec2 vRm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRm=rm;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRm;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vRm.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vRm.y;'); }; return mat; };
const flatMap = { carbon: '#1b1e22', mesh: '#15181b' }, M = new THREE.Matrix4(), V = new THREE.Vector3(), N3 = new THREE.Matrix3(), C = new THREE.Color();
// root'a göre birleştirir
function bake(list, root) {
  let n = 0; for (const o of list) n += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), K = new Float32Array(n * 3), R = new Float32Array(n * 2), inv = new THREE.Matrix4().copy(root.matrixWorld).invert(); let k = 0;
  for (const o of list) { const g = o.geometry, p = g.attributes.position, q = g.attributes.normal, ix = g.index, m = o.material, c = flatMap[o.name] ? C.set(flatMap[o.name]) : C.copy(m.color).lerp(new THREE.Color(m.emissive || 0), m.emissive?.getHex() ? .8 : 0), cnt = ix ? ix.count : p.count; M.multiplyMatrices(inv, o.matrixWorld); N3.getNormalMatrix(M);
    for (let i = 0; i < cnt; i++, k++) { const v = ix ? ix.getX(i) : i; V.fromBufferAttribute(p, v).applyMatrix4(M).toArray(P, k * 3); V.fromBufferAttribute(q, v).applyMatrix3(N3).normalize().toArray(N, k * 3); c.toArray(K, k * 3); R[k * 2] = m.roughness ?? .5; R[k * 2 + 1] = m.metalness ?? 0; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setAttribute('rm', new THREE.BufferAttribute(R, 2)); return g;
}
function merge(root, cache, key) {
  const list = []; root.traverse(o => { if (o.isMesh && !KEEP.has(o.name) && !Array.isArray(o.material) && !o.material.transparent && o.geometry.attributes.normal) list.push(o); }); if (list.length < 2) return; let g = cache.get(key);
  if (!g) cache.set(key, g = bake(list, root)); const m = new THREE.Mesh(g, baked()); m.name = 'toplu'; for (const o of list) o.removeFromParent(); root.add(m); return list;
}
export function lighten(car, me = false) {
  if (!phone) return car; for (const k of ['paint', 'glass']) { const q = car.mats[k]; if (!q) continue; q.iridescence = 0; if (!me) q.clearcoat = 0; }
  car.root.updateMatrixWorld(true); const old = new Set(), cache = new Map(), eat = l => l?.forEach(o => { if (!o.geometry.userData.shared) old.add(o.geometry); });
  eat(merge(car.body, cache, 'govde')); for (const w of car.wheels) { eat(merge(w.sp, cache, w.sp.children[0]?.geometry.uuid || w.x)); const fix = w.sp.parent; if (fix) for (const c of fix.children) if (c !== w.sp && c.isGroup && c.children.length > 1) eat(merge(c, cache, 'f' + c.children[0].geometry.uuid)); }
  car.root.traverse(o => old.delete(o.geometry)); for (const g of old) g.dispose(); car.fine = []; car.root.traverse(o => { if (o.isMesh && NEAR.has(o.name)) car.fine.push(o); }); return car;
}
