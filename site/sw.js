// Çevrimdışı açılış ve hızlı tekrar yükleme. Dosya listesini build.mjs yazar; yayında sürüm değişince liste, liste değişince bu dosya değişir.
const LIST = [/*LISTE*/], SHELL = [/*KABUK*/], NAME = 'slipside-1', full = u => new URL(u, location.origin).href;
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then(c => Promise.allSettled(['/', ...SHELL].map(async u => { if (u === '/' || !await c.match(full(u))) { const r = await fetch(u, { cache: 'no-cache' }); if (r.ok) await c.put(full(u), r); } })))); });
self.addEventListener('activate', e => { const keep = new Set(['/', ...LIST].map(full)); e.waitUntil(caches.open(NAME).then(async c => { for (const q of await c.keys()) if (!keep.has(q.url)) await c.delete(q); await self.clients.claim(); })); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/ws') || u.pathname === '/sw.js') return;
  // Sayfa: önce ağ, yoksa son kayıt. Davet adresleri (/ABCDE) de aynı sayfadır.
  if (e.request.mode === 'navigate') return e.respondWith(fetch(e.request).then(r => { if (r.ok && u.pathname === '/') { const k = r.clone(); e.waitUntil(caches.open(NAME).then(c => c.put(full('/'), k))); } return r; }).catch(async () => await (await caches.open(NAME)).match(full('/')) || Response.error()));
  // Adı ya da ?v= değeri içeriğe bağlı dosyalar: önce kayıt. Gerisi: önce ağ.
  const fixed = /^\/(assets|font)\//.test(u.pathname) || u.searchParams.has('v');
  e.respondWith((async () => { const c = await caches.open(NAME); if (fixed) { const h = await c.match(e.request); if (h) return h; } try { const r = await fetch(e.request); if (r.status === 200) e.waitUntil(c.put(e.request, r.clone()).catch(() => { })); return r; } catch (x) { const h = await c.match(e.request); if (h) return h; throw x; } })());
});
// Oyun açıldıktan sonra kalan dosyalar (modeller, dokular) sırayla saklanır; ilk ziyaretten sonra çevrimdışı da açılır.
self.addEventListener('message', e => { if (e.data !== 'hepsi') return; e.waitUntil(caches.open(NAME).then(async c => { for (const u of LIST) try { if (await c.match(full(u))) continue; const r = await fetch(u); if (r.status === 200) await c.put(full(u), r); } catch { return; } })); });
