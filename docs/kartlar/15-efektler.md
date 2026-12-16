# Kart 15: Efektleri oyuna bağlama (alev, duman, toz, kıvılcım, kar)
Durum: açık
Dal: claude/is-efektler   (yayın dalına dokunulmaz, F.2)
Dayanak: Karar #90 (ilk indirme), Kart 06 (6 Unity Labs atlası, CC0; sinematograf koşulları), kullanıcı onayı 2026-12-15 (kar, kıvılcım, ince toz kodla yapılır; gerçekçi bulunmazsa CC0 kaynak aranır)

## Ne yapılacak
1. **Ortak efekt düzeni:** yeni `oyun/src/efektler.ts`: atlaslı (flipbook) parçacık ve kodla parçacık için tek havuz; önceden ayrılmış nesneler (oyun sırasında yeni nesne/malzeme yaratılmaz), az çizim çağrısı (tür başına tek örnekli çizim ya da tek Points). Tek giriş: `efekt.cikar(tur, konum, yon?)`.
2. **Sinematograf koşulları (Kart 06'dan, aynen):** toz rengi çarpanı ≈#C9A56E, opaklık 0,55–0,7; alevler toplamalı (additive) karışım, şiddet ×1,2–1,5; mipmap kapalı; depthWrite=false. Gri dumanlar kumda "kirli" okunmasın diye renk çarpanı.
3. **Atlas efektlerinin yerleri:**
   - `toz-patlamasi_5x5.webp`: ağır vuruşun yere değdiği an (Manas aybalta ağır vuruş, Malgun/Kocacaş yere vuruşu varsa), Manas'ın kaçınması (yuvarlanma) başında küçük toz.
   - `toz-bulutu_8x8.webp`: koşan kurt sürüsünün ardında seyrek toz (yalnız kuru zeminde).
   - `ince-duman_8x8.webp`: tüfekçi ateş edince namlu ucunda barut dumanı.
   - `kucuk-alev_15x4.webp` + `duman-sutunu_20x4.webp`: Albarstı arenasındaki demir kazıklı ocak közleri (#62) ve deneme alanındaki kamp ateşi (varsa; yoksa yurt yanına bir tane).
   - `alev_16x4.webp`: bu kartta yalnız hazırlanır (büyük yangın sahnesi bölümlerde gelecek); bir yerde kullanılmazsa yüklenmez (boşuna bellek yok).
4. **Kodla efektler:**
   - **Kıvılcım:** başarılı savuşturmada silahların değdiği yerde kısa (≤0,25 sn) sarı-turuncu kıvılcım saçılması. Savuşturma okunurluğunu artırmalı; beyaz/kırmızı uyarı renklerini örtmemeli (E.2).
   - **Kar:** Albarstı arenasındaki var olan kar (`THREE.Points`) iyileştirilir: yumuşak yuvarlak tanecik dokusu (kodla üretilir), hafif salınım, rüzgâr yönüne (Kart 14) uyum, kamera yakınında yoğunluk.
   - **İnce toz:** Kart 14'ün rüzgâr tozu bu ortak düzene taşınır; görünüşü aynı kalır.
5. **Bütçe (iPhone):** ekranda aynı anda en çok ~300 parçacık (sayı teknik sanatçının), efekt başına en çok 1 çizim çağrısı; doku belleği ölçülüp Sonuç'a yazılır. Deneme setinin FPS maddesi geçmeli. Efekt kalitesi ileride düşürülebilsin diye tek bir ayar (`oyun/src/ayarlar.ts`'te efekt yoğunluğu).

Kapsam dışı: yeni dosya indirme (gerekirse Sonuç'a "ana sayfaya sorulacak"), ses, yeni Meshy üretimi (kredi harcanmaz), harita/bölüm işleri.

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `oyun/src/efektler.ts` (yeni)
- `oyun/src/ayarlar.ts` (yalnız efekt yoğunluğu ayarı)
- `oyun/src/savunma.ts` (yalnız kıvılcım çağrısı)
- `oyun/src/savas.ts` (yalnız vuruş olayına efekt çağrısı)
- `oyun/src/oyuncu.ts` (yalnız kaçınma tozu ve ağır vuruş tozu çağrısı)
- `oyun/src/uzakci.ts` (yalnız namlu dumanı çağrısı)
- `oyun/src/kurt.ts` (yalnız koşu tozu çağrısı)
- `oyun/src/malgun.ts` (yalnız yere vuruş tozu çağrısı)
- `oyun/src/kocacas.ts` (yalnız yere vuruş tozu çağrısı)
- `oyun/src/albarsti.ts` (ocak alevi/dumanı, kar)
- `oyun/src/sahne.ts` (kamp ateşi; Kart 14 rüzgâr tozunun ortak düzene taşınması)
- `oyun/src/supheOrtak.ts` (yalnız rüzgâr tozu taşınırsa)
- `oyun/src/main.ts` (yalnız efekt düzeninin her kare güncellenmesi)
- `oyun/deneme/deneme.mjs`
- `docs/kartlar/15-efektler.md`
- `docs/kartlar/15-gorseller/`

## Geçerli kurallar
- A.6 uzman denklemi; A.8/#67 bulgular "engelleyici"/"küçük".
- E.2: uyarı süresi, savuşturma penceresi, beyaz/kırmızı uyarı renkleri değişmez ve hiçbir efekt onları örtmez.
- E.3: ekranda en çok 6 düşman; FPS maddesi geçer; efekt bütçesi aşılmaz.
- Atlas dosyaları değiştirilmez (lisans kaydı `assets/LISANSLAR.md`'de var; Unity Labs, CC0).
- Var olan 34 deneme maddesinin hiçbiri bozulmaz.
- Commit ve belgede model adı ve kişisel bilgi yazılmaz. Yalnız kendi dalına push.

## Okunacak belgeler (yalnız bunlar)
- bu kart. Kod gerektiği kadar okunur.

## Uzmanlar (A.6)
- `sinematograf`: önce görünüş kararları (yer, boyut, renk, süre); sonda 874×402 görüntülerle ONAY/RET (Sarı-Bel bozkırına ve karlı geçide uyum, okunurluk).
- `teknik-sanatci`: havuz, çizim çağrısı, parçacık ve bellek bütçesi; iPhone performansı → ONAY/RET.
- `savas-tasarimcisi`: efektlerin dövüş okunurluğunu bozmadığı (uyarıyı örtmeme, kıvılcımın savuşturmayı belli etmesi) → ONAY/RET.
- `testci`: deneme seti 2 tur + GitHub dal denemesi.

## Bitti sayılması için
- [ ] Yeni deneme maddeleri: (a) savuşturmada kıvılcım çıkar, ≤0,25 sn sonra söner; (b) ağır vuruşta ve kaçınmada toz çıkar; (c) tüfekçi ateşinde namlu dumanı; (d) ekrandaki parçacık sayısı bütçeyi aşmaz (en kalabalık sahnede ölçülür); (e) oyun sırasında yeni nesne/malzeme yaratılmaz (havuz)
- [ ] Doku belleği ve çizim çağrısı sayısı önce/sonra Sonuç'ta
- [ ] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [ ] `cd oyun && npm run deneme` 2 tur hepsi geçti; GitHub dal denemesi (deneme.yml) yeşil
- [ ] 874×402 görüntüler `docs/kartlar/15-gorseller/`: kıvılcım, ağır vuruş tozu, kaçınma tozu, namlu dumanı, ocak alevi + duman, kar, kamp ateşi
- [ ] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)
- Ne yapıldı, bütçe ölçüleri, uzman onayları, açık kalanlar, ana sayfaya sorulacaklar
