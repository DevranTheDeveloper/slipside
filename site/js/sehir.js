// Blender'dan gelen şehir modelleri (blender/props.py): ada göre köşe renkli tek geometri verir.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { model } from './models.js';
const K = new THREE.Color();
// boya: malzeme adı → renk; o parçanın pişmiş gölgesi renkle çarpılır. isik: true yalnızca ışık veren parçalar
export function sekil(ad, boya = {}, isik = false) {
  const l = model('props')?.[ad]; if (!l) throw new Error('Model yok: ' + ad); const g = [];
  for (const p of l) { if ((p.mat === 'isik') !== isik) continue; const q = p.geo.clone(); q.deleteAttribute('uv'); if (boya[p.mat]) { K.set(boya[p.mat]); const a = q.attributes.color.array; for (let i = 0; i < a.length; i += 3) { a[i] *= K.r; a[i + 1] *= K.g; a[i + 2] *= K.b; } } g.push(q); }
  return g.length > 1 ? mergeGeometries(g) : g[0];
}
export const parcalar = ad => model('props')[ad];
