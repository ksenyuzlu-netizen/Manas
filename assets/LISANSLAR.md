# Lisans kaydı

Kural D.1: oyuna giren her dosyanın (model, doku, ses, yazı tipi, yapay zekâ çıktısı) kaynağı ve lisansı buraya yazılır. Lisansı belirsiz dosya kullanılmaz (D.2). Meshy yalnız ücretli planla (#9).

| Dosya | Ne | Kaynak / araç | Lisans | Tarih | Not |
|---|---|---|---|---|---|
| oyun/public/ikon-180.png, ikon-512.png | Uygulama simgesi | Kodla üretildi (Claude) | Proje malı | 2026-12 | |
| (bütün 3D şekiller şu an) | Kapsül, kutu vb. geçici şekiller | Three.js ile kodla | Proje malı; Three.js MIT | 2026-12 | Aşama 8'de gerçek modellerle değişecek |
| (sesler şu an) | Kodla üretilen bip/vuruş sesleri | Web Audio, kodla | Proje malı | 2026-12 | Gerçek sesler sonra |
| docs/gorsel/konsept/manas-on-v1.png | Manas konsept, ön (yalnız referans, oyuna girmez) | Meshy text-to-image, nano-banana-pro, 9 kredi | Meshy Pro: ticari hak | 2026-12-13 | Komut: docs/teknik/8.2 |
| docs/gorsel/konsept/manas-on-v2.png | Manas konsept, ön, düzeltilmiş (referans) | Meshy text-to-image, nano-banana-pro, 9 kredi | Meshy Pro: ticari hak | 2026-12-13 | Hilal benzeri desen ve parlayan göz düzeltildi |
| docs/gorsel/konsept/manas-on-v3.png | Manas konsept, ön, oran ve gerçekçi stil (referans) | Meshy text-to-image, nano-banana-pro, 9 kredi | Meshy Pro: ticari hak | 2026-12-13 | 7,5 baş oranı |
| docs/gorsel/konsept/manas-yan-v3.png, manas-arka-v3.png | Manas konsept, yan ve arka (referans) | Meshy image-to-image (v3 referans), nano-banana-pro, 2×9 kredi | Meshy Pro: ticari hak | 2026-12-13 | yan-v3 hatalı (ayaklar ters), kullanılmaz |
| docs/gorsel/konsept/manas-yan-v4.png | Manas konsept, yan, düzeltilmiş (referans) | Meshy image-to-image, nano-banana-pro, 9 kredi | Meshy Pro: ticari hak | 2026-12-13 | |
| oyun/public/modeller/manas.glb | Manas 3D modeli + iskelet (24 kemik) + 15 hareket | Meshy multi-image-to-3d (ön v3, yan v4, arka v3) 30 kr; rigging 5 kr (yürüme, koşu dahil); hareket kütüphanesi 0, 97, 237, 158, 178, 189 = 18 kr; 524, 258, 549, 147 = 12 kr; 219, 238, 221 = 9 kr; gltf-transform ile 1,29M → 20,6k üçgen, doku 1024, meshopt | Meshy Pro: ticari hak | 2026-12-13 | Ham dosya (40 MB) depoya girmez |
| docs/gorsel/konsept/aybalta-v1.png | Aybalta konsept (referans) | Meshy text-to-image, nano-banana-pro, 9 kr | Meshy Pro: ticari hak | 2026-12-13 | |
| oyun/public/modeller/aybalta.glb | Aybalta 3D | Meshy image-to-3d, 30 kr; 217k → 4,3k üçgen, doku 512, meshopt (100 KB) | Meshy Pro: ticari hak | 2026-12-13 | |
| oyun/public/dokular/saribel/kumtasi-kaya_{renk,normal,puruz}.webp | Sarı-Bel zemin: sarımsı kumtaşı kaya | Poly Haven "worn_rock_natural_01", yazar Rob Tuytel, Dimitrios Savva: https://polyhaven.com/a/worn_rock_natural_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-15 | 1K → WebP 1024 |
| oyun/public/dokular/saribel/kuru-cayir_{renk,normal,puruz}.webp | Sarı-Bel zemin: kuru çayır | Poly Haven "withered_grass", yazar Charlotte Baglioni: https://polyhaven.com/a/withered_grass | CC0 1.0 (https://polyhaven.com/license) | 2026-12-15 | Renk saman tonuna çekildi (sinematograf koşulu); WebP 1024 |
| oyun/public/dokular/saribel/cakil_{renk,normal,puruz}.webp | Sarı-Bel zemin: çakıl | Poly Haven "dry_ground_rocks", yazar Rob Tuytel: https://polyhaven.com/a/dry_ground_rocks | CC0 1.0 (https://polyhaven.com/license) | 2026-12-15 | WebP 1024 |
| oyun/public/dokular/saribel/toprak-patika_{renk,normal,puruz}.webp | Sarı-Bel zemin: toprak patika | Poly Haven "rocky_trail_02", yazar Amal Kumar: https://polyhaven.com/a/rocky_trail_02 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-15 | WebP 1024 |
| oyun/public/gokyuzu/goegap_1k.hdr | Ortam ışığı HDRI (açık öğle, sert güneş) | Poly Haven "goegap", yazar Greg Zaal: https://polyhaven.com/a/goegap | CC0 1.0 (https://polyhaven.com/license) | 2026-12-15 | 1K .hdr, değiştirilmedi; yalnız ışık |
| oyun/public/modeller/kayalar/kaya-buyuk-1.glb | Kaya, büyük (koyu; siluet/ikincil) | Poly Haven "namaqualand_boulder_02", yazar Greg Zaal, Rico Cilliers: https://polyhaven.com/a/namaqualand_boulder_02 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-15 | 98k → 5,5k üçgen, doku 1024/512 WebP, meshopt |
| oyun/public/modeller/kayalar/kaya-buyuk-2.glb | Kaya, büyük | Poly Haven "namaqualand_boulder_03", yazar Jenelle van Heerden, Dario Barresi: https://polyhaven.com/a/namaqualand_boulder_03 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-15 | 65k → 5,5k üçgen, WebP, meshopt |
| oyun/public/modeller/kayalar/kaya-orta-1.glb | Kaya, orta | Poly Haven "namaqualand_boulder_05", yazar Jenelle van Heerden, Dario Barresi: https://polyhaven.com/a/namaqualand_boulder_05 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-15 | 90k → 4k üçgen, WebP, meshopt |
| oyun/public/modeller/kayalar/cakil-kumesi.glb | Çakıl kümesi | Poly Haven "namaqualand_stones_01", yazar Greg Zaal, Jenelle van Heerden: https://polyhaven.com/a/namaqualand_stones_01 | CC0 1.0 (https://polyhaven.com/license) | 2026-12-15 | 70k → 4k üçgen, WebP, meshopt |

Meshy: Pro plan (kullanıcı bildirdi, 2026-12-13); ücretli plan çıktısı, tam ticari hak (D.2, #9).

Kütüphaneler: three (MIT), vite (MIT), typescript (Apache-2.0), recast-navigation + @recast-navigation/three 0.44.0 (MIT), three-mesh-bvh 0.10.1 (MIT), @gltf-transform/cli 4.5.1 (MIT, yalnız geliştirme aracı). Lisanslar npm kaydının `license` alanından (Kart 02), 2026-12-15.
