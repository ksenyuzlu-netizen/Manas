# Kart 03: İlk indirme (Sarı-Bel + yol bulma)
Durum: bitti (madde 5 eksik: Kenney indirilemedi)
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
- [ ] 7 maddenin hepsi yerinde (6/7; Kenney eksik); inen her dosya LISANSLAR.md'de ✅
- [x] Depoya eklenen toplam boyut yazıldı (hedef ≤ 25 MB)
- [x] `npm run deneme` 10/10
- [x] Yalnız izinli dosyalar değişti (`git diff --stat`)
- [x] Uzman onayları yazıldı
- [x] Dal `claude/is-ilk-indirme`; ana sayfaya send_message ile 5 satırlık özet

## Sonuç (iş sayfası doldurur)

1. **npm** ✅: `recast-navigation` 0.44.0, `@recast-navigation/three` 0.44.0, `three-mesh-bvh` 0.10.1 (dependencies, tam sürüm); `@gltf-transform/cli` 4.5.1 (devDependencies). `npm ls three`: tek three 0.187.0 (deduped) ✅; `tsc --noEmit` temiz. `npm audit`: 4 orta düzey uyarı (kaynağı incelenmedi ❓).
2. **Sarı-Bel dokuları** ✅ (`oyun/public/dokular/saribel/`, her takım `_renk` / `_normal` (GL) / `_puruz`, 1024 px WebP): kumtasi-kaya = Poly Haven worn_rock_natural_01; kuru-cayir = withered_grass (rengi saman tonuna çekildi, sinematograf koşulu); cakil = dry_ground_rocks; toprak-patika = rocky_trail_02. ≈3,6 MB.
3. **HDRI** ✅: `oyun/public/gokyuzu/goegap_1k.hdr` (Poly Haven, açık öğle çölü, sert güneş), 1,36 MB, değiştirilmedi.
4. **Kayalar** ✅ 4 adet (`oyun/public/modeller/kayalar/`): kaya-buyuk-1 (namaqualand_boulder_02, koyu: yalnız siluet/ikincil), kaya-buyuk-2 (boulder_03), kaya-orta-1 (boulder_05), cakil-kumesi (stones_01). 5,5k/5,5k/4k/4k üçgen; dedup→weld→simplify→doku 1024 (pürüzlülük 512)→WebP→meshopt. ≈2 MB. boulder_04 ve rocks_01 indirildi ama renk uyumsuzluğundan (sinematograf) depoya alınmadı. Oyunda `MeshoptDecoder` gerekir.
5. **Kenney Particle Pack** ❌: kenney.nl sitesi bu ortamdan 403 veriyor (sitenin kendi sunucusu, ağ izni değil); 30 sn sonra bir kez yeniden denendi, yine 403. Hiçbir efekt dosyası eklenmedi.
6. **LISANSLAR.md** ✅: inen her dosya (ad, kaynak bağlantısı, yazar, CC0 1.0, tarih, değişiklik) ve 4 npm paketi yazıldı. Poly Haven CC0 lisans sayfası 2026-12-15'te birincil kaynaktan okundu (https://polyhaven.com/license).
7. Seçimler Kart 02 başlık 1, 2, 3, 5, 10'a göre yapıldı.

- **Depoya eklenen toplam boyut:** ≈7 MB (dokular 3,6 + HDRI 1,4 + kayalar 2,0) + package-lock; hedef ≤ 25 MB ✅. Ham dosyalar yalnız geçici klasörde.
- **Deneme:** `npm run deneme` 10/10 geçti (148 sn).
- **Değişen dosyalar:** yalnız izinli olanlar (`git diff --stat` ile denetlendi).

### Uzman denetimi (A.6)
- `teknik-sanatci`: **ONAY** (biçim kararı: zemin WebP 1024, HDRI .hdr olduğu gibi, kaya ≤4k (öne çıkan ≤6k) + WebP + meshopt, LOD yok, efekt ≤256 px ve atlas sonra). Koşul: oyuna koymadan önce iPhone'da MeshoptDecoder/WebP yükleme ve yakın çekim görsel denetim (E.7). Not: kendi önerilerini "doğrulanmadı" diye işaretledi.
- `sinematograf`: ilk turda **koşullu ONAY** (kuru çayır çok soluk; boulder_04 ve rocks_01 renk uyumsuz). Koşullar uygulandı, ikinci turda **ONAY**. Oyun kamerasından görüntü doğrulanmadı.

### Ana sayfaya sorular
1. Kenney Particle Pack: kenney.nl bu bulut ortamına 403 veriyor. Kullanıcı zip'i kendisi indirip depoya koyabilir mi, yoksa başka CC0 kaynak (ör. OpenGameArt) mı aransın, yoksa efektler kodla mı üretilsin?
2. Kaya UV'leri parçalı (taramadan gelir); oyun kamerasından yakın çekim denetimi bağlama kartında yapılmalı.
3. `npm audit` 4 orta düzey uyarının kaynağı incelenmeli mi?
