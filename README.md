# Slipside

Tarayıcıda oynanan 3D araç modifiye ve sokak yarışı oyunu. Oda kurup arkadaşlarınla buluşabilir, yan yana park edip yarışabilirsin.

- `site/`: oyunun kaynak dosyaları
- `server/worker.js`: odaları birbirine bağlayan sunucu (Cloudflare Workers, Durable Objects)
- `build.mjs`: `site/` klasörünü `dist/` içine paketler

## Çalıştırma

```
npm install
npm run dev
```

`npm test`, açık olan yerel sunucuya karşı oda testlerini çalıştırır (`npm run dev` adresi `ws://127.0.0.1:8787` ise: `node test/sunucu/server.mjs ws://127.0.0.1:8787`).

## Yayın

Repo Cloudflare Workers'a bağlıysa `main` dalına her gönderimde yayınlanır. Derleme komutu `npm run build`, yayın komutu `npx wrangler deploy`.

Şehrin yol düzeni Karaköy ve Galata'dan esinlendi. Harita referansı: © OpenStreetMap katkıcıları.
