# Kart 03: İlk indirme (Sarı-Bel + yol bulma)
Durum: açık
Dal: claude/is-ilk-indirme   (yayın dalına dokunulmaz, F.2)
Dayanak: Kart 02 Sonuç "İlk indirilecekler" 1–7; kullanıcı onayı 2026-12-15 ("İlk 7 maddeyi indir"). Ağ izni verildi: polyhaven.com, api.polyhaven.com, dl.polyhaven.org, ambientcg.com, kenney.nl (npm zaten açık).

## Geçerli kurallar
- Yalnız lisansı birincil kaynakta doğrulanmış dosya (CC0 / MIT); her dosya `assets/LISANSLAR.md`'ye: ad, kaynak bağlantısı, lisans, yazar, indirme tarihi (D.1).
- Telefon: doku en çok 1024 px (E.1). Depoya ham 2K/4K dosya girmez; yalnız oyuna girecek küçültülmüş/sıkıştırılmış hali. Ham dosyalar geçici klasörde kalır.
- Dinî/devlet simgesi taşıyan hiçbir şey alınmaz (C.2, C.5).
- Oyun kodu (`oyun/src/**`) DEĞİŞMEZ: bu kart yalnız indirir ve hazırlar; oyuna bağlamak ayrı karttır.
- Her bitişte `cd oyun && npm run deneme` 10/10 geçmeli (F.6).

## Ne yapılacak
1. npm: `recast-navigation` + `@recast-navigation/three` (Kart 02'deki sürüm), `three-mesh-bvh` → `dependencies`; `@gltf-transform/cli` → `devDependencies`. three 0.187 ile uyumu kontrol et.
2. Sarı-Bel doku takımı (4): sarımsı kumtaşı kaya, kuru çayır, çakıl, toprak patika. Poly Haven ya da ambientCG (CC0). Her takımda renk + normal + pürüzlülük (ya da ORM). 1024 px'e indir; biçim teknik sanatçının kararı (KTX2 ya da WebP/JPG; tarayıcıda ve iPhone Safari'de çalışan).
3. 1 HDRI: açık dağ/çayır, 1K, Poly Haven (CC0).
4. Kaya modelleri 4–6: Poly Haven (CC0); glTF, meshopt ile sıkıştır, her biri düşük üçgen (teknik sanatçı sınır koyar).
5. Kenney Particle Pack (CC0): yalnız duman, kıvılcım, toz, parıltı için gereken 8–12 doku.
6. Hepsini `assets/LISANSLAR.md`'ye yaz.
7. Seçimlerde Kart 02 Sonuç bölümüne bak (yalnız bu kartla birlikte okunabilir).

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `oyun/package.json`, `oyun/package-lock.json`
- `oyun/public/dokular/saribel/**`, `oyun/public/gokyuzu/**`, `oyun/public/modeller/kayalar/**`, `oyun/public/efektler/**` (yeni klasörler)
- `assets/LISANSLAR.md`
- bu kart (Sonuç bölümü)

## Okunacak belgeler
- Bu kart ve `docs/kartlar/02-yapim-verileri.md` (yalnız ilgili başlıklar: 1, 2, 3, 5, 10).

## Uzmanlar (A.6)
- `teknik-sanatci`: biçim, boyut, sıkıştırma, telefon bütçesi → ONAY/RET
- `sinematograf`: doku ve gökyüzü seçimi Sarı-Bel'e (sarımsı kaya, kuru yüksek çayır, sert öğle ışığı) uyuyor mu → ONAY/RET (görüntü göstererek: her dokudan küçük önizleme)

## Bitti sayılması için
- [ ] 7 maddenin hepsi yerinde; her dosya LISANSLAR.md'de
- [ ] Depoya eklenen toplam boyut yazıldı (hedef ≤ 25 MB)
- [ ] `npm run deneme` 10/10
- [ ] Yalnız izinli dosyalar değişti (`git diff --stat`)
- [ ] Uzman onayları yazıldı
- [ ] Dal `claude/is-ilk-indirme`; ana sayfaya send_message ile 5 satırlık özet

## Sonuç (iş sayfası doldurur)
