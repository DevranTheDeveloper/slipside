// Blender'da üretilen modeller (blender/*.py → site/models/*.glb). Yükler, ada göre parça verir.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const files = new Map(), loader = new GLTFLoader(), base = window.__SITE ? '/models/' : 'models/';
// Dosya bir kez iner. Sonuç: düğüm adı → [{ mat: malzeme adı, geo: düğümün dönüşümü uygulanmış geometri }]
export function loadModel(name) {
  if (!files.has(name)) files.set(name, { parts: null, wait: loader.loadAsync(base + name + '.glb' + (window.__V ? '?v=' + window.__V : '')).then(g => {
    const parts = {}; g.scene.updateMatrixWorld(true);
    g.scene.traverse(o => { if (o.userData.json) parts.$meta = JSON.parse(o.userData.json); if (!o.isMesh) return; let n = o; while (n.parent && n.parent !== g.scene) n = n.parent; const geo = plain(o.geometry).applyMatrix4(o.matrixWorld); (parts[n.name] ||= []).push({ mat: o.material.name, geo, src: o.material }); });
    return files.get(name).parts = parts;
  }).catch(e => { files.delete(name); throw e; }) });
  return files.get(name).wait;
}
export const model = name => files.get(name)?.parts || null;
// Sıkıştırılmış (tam sayı) nitelikler dönüşüm ve birleştirme için ondalığa açılır.
function plain(g) { const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) { const a = g.attributes[k]; if (!a) continue; const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); o.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)); } if (g.index) o.setIndex(g.index.clone()); return o; }
