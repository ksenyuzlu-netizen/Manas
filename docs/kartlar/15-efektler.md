# Kart 15: Efektleri oyuna bağlama (alev, duman, toz, kıvılcım, kar)
Durum: bitti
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
- [x] Yeni deneme maddeleri: (a) savuşturmada kıvılcım çıkar, ≤0,25 sn sonra söner; (b) ağır vuruşta ve kaçınmada toz çıkar; (c) tüfekçi ateşinde namlu dumanı; (d) ekrandaki parçacık sayısı bütçeyi aşmaz (en kalabalık sahnede ölçülür); (e) oyun sırasında yeni nesne/malzeme yaratılmaz (havuz)
- [x] Doku belleği ve çizim çağrısı sayısı önce/sonra Sonuç'ta
- [x] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [x] `cd oyun && npm run deneme` 2 tur hepsi geçti; GitHub dal denemesi (deneme.yml) yeşil
- [x] 874×402 görüntüler `docs/kartlar/15-gorseller/`: kıvılcım, ağır vuruş tozu, kaçınma tozu, namlu dumanı, ocak alevi + duman, kar, kamp ateşi
- [x] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)
**Ne yapıldı**
- `oyun/src/efektler.ts` (yeni): tek giriş `efekt.cikar(tur, konum, yon?)`. Atlas türü başına tek örnekli çizim (InstancedBufferGeometry + ortak ShaderMaterial: kameraya dönük dörtgen, iki kare arası karışım, sis, yarım piksel kare payı). Her şey açılışta ayrılır. Dolunca en eski parçacığın üstüne yazılır, canlı yokken nesne gizlenir. Rastgelelik kendi tohumuyla.
- Yerler: ağır vuruş tozu (savas.ts, her ağır vuruşta, 1,2 m önde, 1,3 m, tabandan); yuvarlanma tozu (oyuncu.ts); Malgun yere vurma tozu (malgun.ts, 3×2,2 m halka, yalnız son vuruşta); kurt koşu tozu (kurt.ts, >4 m/sn, 0,4 sn arayla, karda yok); tüfekçi namlu dumanı (uzakci.ts, yer tutucu gri küre artık gösterilmiyor); Albarstı ocakları (koni yer tutucu yerine kucuk-alev + duman-sutunu); kamp ateşi (sahne.ts, yurt yanına taş halka + 3 odun, yeni). `alev_16x4` yüklenmiyor.
- Kodla: kıvılcım (savunma.ts, yalnız başarılı savuşturmada, 18 turuncu çizgi #FFB938→#FF6A12, ≤0,24 sn, çayırda toplamalı, karda normal karışım); kar (200 yumuşak tane #D4E0EC, kamera çevresinde, rüzgâra uyar, salınır, kameraya 1,5 m'den yakın tane söner); Kart 14 rüzgâr tozu ortak düzene taşındı (görünüş aynı, karda gizli).
- Renk: toz çayırda #C9A56E, karda #B9C6D3; namlu dumanı çayırda #D8D0C0, karda #A9ABAD; ocak dumanı #9A948C (çarpan doğrusal renk uzayında). Mipmap kapalı, depthWrite=false.
- `ayarlar.ts`: tek ayar "Efekt yoğunluğu" 0–1 (varsayılan 1); kapasiteyi ve doğum sıklığını çarpar.
- Deneme tekrarlanabilirliği: three.js uuid'leri Math.random ile üretiyor. Efekt nesneleri açılışta kendi rastgeleliğiyle yaratılıyor (`efekt.kendiRastgele`). Albarstı'da kaldırılan eski kar/alev nesnelerinin çektiği 1532 sayı aynen çekiliyor; bunsuz düşman kişilikleri kayıyor, madde 24 düşüyordu.

**Bütçe ölçüleri (önce → sonra)**
- Çizim (madde 10, en kalabalık kare): 270 çağrı, 540.856 üçgen → 269 çağrı, 540.834 üçgen. Efekt başına en çok 1 çağrı; tanımlı 8 efekt çizimi, bir sahnede en çok 7.
- Parçacık (madde 38): deneme boyunca en çok 213. Zorlanmış en kötü durum karlı geçitte 261 (kar 200 dahil), bozkırda 111. Tavan 300.
- Doku belleği: efekt için önce 0 → sonra 5 atlas, sıkıştırmasız GPU'da 4+4+4+2+2 = 16 MB (mipmap yok) ve 3 kodla doku (32², ~12 KB). İndirme 1,28 MB webp. Hesaplandı; Safari'de ölçülmedi.
- Havuz (madde 39): efekt çıkarılırken doku 65→65, program 56→56, efekt nesnesi 8→8, geometri ve malzeme aynı.

**Deneme**: tsc + build geçti. `npm run deneme` 2 tur 40/40 (parmak izi her iki turda f4c005e29a45). Yeni maddeler 35–40: kıvılcım 0,200 sn görünüp söndü; ağır vuruş ve yuvarlanma tozu çıktı; namlu dumanı çıktı; parçacık bütçesi; havuz; Malgun çift yere vurmada ikinci uyarıda toz yok. Madde 40, düzeltme geri alınınca düşüyor. GitHub dal denemesi: koşu 11 yeşil (ilk commit); son commit'in koşusu ana sayfaya bildirilecek mesajda.

**Uzman onayları**
- sinematograf: ön karar verdi; son denetimde 874×402 görüntülerle ONAY. Küçük bulgu: ağır vuruş tozu soluktu, opaklığı 0,7'ye çıkarıldı. Ocaklar arena içinde, kaçınma halkaları 2,6 m; "halkanın 3 m dışında" koşulu bu yerlerle sağlanmıyor, küçük bulgu, yer değişmedi.
- teknik-sanatci: ön karar verdi (tavan 300, kapasiteler, yükleme politikası); son denetimde ONAY. Küçük bulgulardan ikisi uygulandı: kar açıkken rüzgâr tozu gizleniyor (tavan koda bağlı), kar ilk kurulumda bütün taneleri yerleştiriyor. Kalanları isteğe bağlı, uygulanmadı.
- savas-tasarimcisi: ilk denetimde RET verdi. Engelleyici bulgu: Malgun'un çift yere vurmasında ilk vuruşun tozu ikinci uyarıyı örtüyordu. Düzeltildi, madde 40 eklendi, ardından ONAY.
- testci: deneme turlarını iş sayfası kendisi koştu (2 tur + dal denemesi); ayrı testçi ajanı çağrılmadı.

**Açık kalanlar / ana sayfaya sorulacak**
- Kocacaş'ta yere vuruş yok; tüfeğine namlu dumanı da bu kartta izinli değildi. Kocacaş'ın tüfeğine namlu dumanı eklensin mi? Ana sayfaya sorulacak.
- uzakci.ts'teki eski gri küre duman artık gösterilmiyor ama kodda duruyor; temizliği ayrı bir iş.
- Ocakların savaş halkasına uzaklığı (#62 yerleri): sinematografın küçük bulgusu. Ana sayfaya sorulacak.
- iPhone'da gerçek FPS ve doku belleği ölçülmedi (yalnız swiftshader). Kullanıcı denemesinde bakılmalı.
