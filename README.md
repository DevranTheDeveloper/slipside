# Slipside

Telefonda ve bilgisayarda, tarayıcıda oynanan 3D araç modifiye ve sokak yarışı oyunu. Oda kurup arkadaşlarınla buluşabilir, yan yana park edip yarışabilirsin.

- `site/`: oyunun kaynak dosyaları
- `site/models/`: Blender'dan çıkan araç, jant ve şehir modelleri (GLB)
- `blender/`: modellerin kaynağı, hepsi betikle üretilir
- `server/worker.js`: odaları birbirine bağlayan sunucu (Cloudflare Workers, Durable Objects)
- `build.mjs`: `site/` klasörünü `dist/` içine paketler

## Telefonda

Adresi telefonun tarayıcısında aç ve telefonu yan çevir. iPhone'da tam ekran için Safari'de Paylaş, Ana Ekrana Ekle. Android'de tarayıcı menüsünden yüklenebilir.

- Sol başparmak direksiyon, sağ başparmak gaz, fren, drift ve nitro
- Duraklatma menüsünde kontrol türü, hassasiyet ve otomatik gaz ayarı
- Görüntü kalitesi telefonun hızına göre kendiliğinden ayarlanır

## Çalıştırma

```
npm install
npm run dev
```

`npm test`, açık olan yerel sunucuya karşı oda testlerini çalıştırır (`npm run dev` adresi `ws://127.0.0.1:8787` ise: `node test/sunucu/server.mjs ws://127.0.0.1:8787`).

## Modeller

Modeller Blender 5.3'ün Python paketiyle (`pip install bpy==5.3.1`, Python 3.13) üretilir. Betiği değiştir, çalıştır, `site/models/` altındaki dosya yenilenir.

```
python3 blender/cars/volken.py   # tek araç
python3 blender/tekerler.py      # jant, lastik, fren
python3 blender/props.py         # şehir, trafik, insanlar, garaj
python3 blender/kapak.py cikti.png 1200 630 40   # kapak görseli
```

- `blender/arac.py`: gövdeyi özellik çizgilerinden ören, panelleri ve farları kesen ortak kitaplık
- `blender/ekler.py`: her araca oturan marşpiyel, çamurluk, kaput ve spoylerler
- Modeldeki parça adları (`front0`, `wide2`, `spoiler3`) oyundaki seçeneklerin sıra numarasıdır

Testler `test/oyun/` altında, Playwright ister.

## Yayın

Repo Cloudflare Workers'a bağlıysa `main` dalına her gönderimde yayınlanır. Derleme komutu `npm run build`, yayın komutu `npx wrangler deploy`.

Şehrin yol düzeni Karaköy ve Galata'dan esinlendi. Harita referansı: © OpenStreetMap katkıcıları.
