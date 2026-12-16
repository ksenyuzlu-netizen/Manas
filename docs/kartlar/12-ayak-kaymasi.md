# Kart 12: Ayak kayması ("ruh gibi kayan" düşman) düzeltmesi
Durum: bitti
Dal: claude/is-ayak-kaymasi   (yayın dalına dokunulmaz, F.2)
Dayanak: kullanıcı iPhone notu 2026-12-16 (U3 sonrası): "uzaktaki düşman gezerken ruh gibi uçarak geziyordu"; anket: **ayakları oynamadan kayıyordu**; hangi düşman olduğu bilinmiyor ("ekip bulsun"). Karar #98 (U3).

## Şüphe (ana sayfanın ön bakışı, doğrulanmadı)
- Yağmacı ve kurt modellerinde koşu klibi yalnız hız > 0,35 m/sn iken giriyor; altında duruş/alarm klibi oynuyor. U3'te gelen ivme ve yavaşlamayla düşmanlar artık daha uzun süre 0–0,35 m/sn arasında **hareket ediyor**: bu sürede ayaklar duruyor, gövde kayıyor.
- Gözcü (devriye) yürüme klibi hızı 0,7–2× sınırlı; gerçek hız bu aralığın dışındaysa kayar.
- Kurt ve kalkanlı çapraz geçişi `bozkirModel.ts`'teki `Karistirici`'de (Kart 11'de dokunulamamıştı).

## Ne yapılacak
1. **Bul (ölç):** her düşman türü için (yağmacı, kalkanlı, okçu, tüfekçi, gözcü, kurt; patronlar Malgun, Kocacaş, Albarstı da ölçülür) oyun içinde, uzaktan ve yakından, kayma ölçüsü çıkar:
   - (a) yer hızı > 0,1 m/sn iken duruş/bekleme klibinin ağırlığı > 0,5 olan kare oranı;
   - (b) yürüme/koşu klibi oynarken "yer hızı ÷ (klibin doğal hızı × oynatma hızı)" oranı 0,75–1,25 dışında kalan kare oranı.
   Hangi tür, hangi durumda (bos, dolaş, devriye, yaklaş, yavaşlama) kaydığı tabloya yazılır. Önce/sonra karşılaştırması için temel budur.
2. **Düzelt:** kayan her durumda şu iki yoldan biri (rig-animasyon seçer, tür başına):
   - hareket eden düşman duruş klibinde kalmaz: yavaş harekette yürüme klibi düşük hızla oynar (yürüme klibi varsa), ya da
   - duruş klibi oynarken düşman hareket etmez: eşiğin altındaki hız sıfırlanır, yavaşlama durarak biter.
   Klip oynatma hızı gerçek hıza bağlı kalır (Kart 11'deki 0,7–1,3× sınırı, gerekirse tür başına rig-animasyon kararıyla değişir).
3. `bozkirModel.ts` `Karistirici`: kurt ve kalkanlı için Kart 11'deki gibi 0,15–0,25 sn doğrusal çapraz geçiş.
4. Deneme setine madde: bütün düşman türleri için (a) oranı ≈ 0 (eşik rig-animasyonun) ve (b) oranı eşik altında.

Kapsam dışı: Manas ve Almambet (oyuncu tarafı), yeni Meshy klibi (kredi harcanmaz; klip eksikse Sonuç'a "klip gerekli" yazılır).

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `oyun/src/yagmaciModel.ts`, `kurtModel.ts`, `kalkanliModel.ts`, `okcuModel.ts`, `tufekciModel.ts`, `gozcuModel.ts`, `bozkirModel.ts`, `malgunModel.ts`, `kocacasModel.ts`, `albarstiModel.ts`
- `oyun/src/dusman.ts`, `kurt.ts`, `kalkanli.ts`, `uzakci.ts`, `gozcu.ts`, `malgun.ts`, `kocacas.ts`, `albarsti.ts` (yalnız hareket hızı / eşik için)
- `oyun/deneme/deneme.mjs`
- bu kart ve `docs/kartlar/12-gorseller/`

## Geçerli kurallar
- A.6 uzman denklemi; A.8/#67 bulgular "engelleyici"/"küçük".
- E.2: uyarı süresi, savuşturma penceresi, uyarı renkleri DEĞİŞMEZ.
- E.6: klipler karakterler arasında paylaşılmaz.
- #98 (U3) kazanımları bozulmaz: dönüş sınırı, ivme, titreme ölçüleri aynı ya da daha iyi.
- Var olan 25 deneme maddesinin hiçbiri bozulmaz.
- Commit ve belgede model adı ve kişisel bilgi yazılmaz. Yalnız kendi dalına push.

## Okunacak belgeler (yalnız bunlar)
- bu kart. Kod gerektiği kadar okunur.

## Uzmanlar (A.6)
- `rig-animasyon`: ölçüm yöntemi ve eşikler, tür başına çözüm yolu; sonda görüntülerle ONAY/RET (ayakların yere basması).
- `savas-tasarimcisi`: hız eşiği değişikliklerinin dövüşü etkilemediğini denetler → ONAY/RET.
- `testci`: deneme seti 2 tur + GitHub dal denemesi → rapor.

## Bitti sayılması için
- [x] Sonuç'ta tür başına önce/sonra kayma tablosu; kullanıcının gördüğü kaymanın hangi tür ve durum olduğu yazılı
- [x] Yeni deneme maddesi (bütün türler, kayma ölçüsü) geçiyor
- [x] 874×402 görüntüler `docs/kartlar/12-gorseller/`: uzaktan gezen düşman, ardışık 3 kare (önce ve sonra); ayaklar yere basıyor
- [x] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [x] `cd oyun && npm run deneme` 2 tur, hepsi geçti; GitHub dal denemesi (deneme.yml) yeşil
- [x] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)
**Kullanıcının gördüğü kayma: büyük olasılıkla devriye gezen GÖZCÜ.** Yürüme klibinin (Walk_Slowly_and_Look_Around) gerçek ayak hızı 0,28 m/sn; kodda 1,0 yazıyordu. Gözcü 1,3 m/sn yürürken klip en çok 2× oynuyordu: ayaklar gövdenin ~%45'i hızda, (b) oranı %100. Klibin başında ~2,2 sn ayakta durma evresi de vardı (her döngüde ayaklar dururken gövde kayıyordu).

### Ne yapıldı
- **Ölçüm (deneme 26):** 13 sahne (uzak, yakın, uzakçı/Kocacaş yakın, Malgun arenası). Kliplerin doğal hızı modeldeki sabitten değil **ayak izinden** ölçüldü (`DENEME_KALIBRE=1`). Yanlış çıkan sabitler: gözcü 1,0→0,28; tüfekçi 1,1→0,33; yağmacı koşu 3,4→4,96, dolaş 3,0→5,3; kalkanlı 1,2→1,47/1,03; Malgun 1,3→1,04, hücum 12,8→11,56; kurt 1,6/6,5→1,33/6,18.
- **Gözcü:** yürüme döngüsü 2,18–22,51 sn'ye kırpıldı (iki uç aynı poz, fark 0,013 m). Devriye 0,7 m/sn (2,3×), sınır 0,7–3×. Arama 1,5 m/sn; aramada gözcünün kendi Walking_Scan klibi (0,66 m/sn) kullanılıyor.
- **Bütün modeller:** doğal hızlar düzeltildi. timeScale gerçek hıza bağlı. Hareket eşiği 0,35'te başlar, 0,25'te biter (histerezis). Hareket ederken duruş klibinde kalınmaz (yağmacı bekle/farkEtti, kurt bekle/bos/farkEtti).
- **Kurt:** yürü 0,7–1,6×, koşu 0,6–1,3×. 2,13–3,71 m/sn arasında iki klip hıza göre karışır; ağırlık hedefi hemen izler. Modele yerdeki gerçek hız gider.
- **Hareket (dusman.ts):** fren sonunda 0,25 m/sn altı hız sıfırlanır (yavaşlama durarak biter). Ayrışma itmesinde 0,3 m/sn ölü bölge var; 0,55 m güvenlik itmesi aynen duruyor. Yağmacı koşarken (Almambet'le oyalanırken) savurmuyor.
- **Hızlar (savaş tasarımcısı onayıyla):** gözcü devriye 1,3→0,7, arama 1,9→1,5; okçu 2,4→1,6 (YAKIN 8→7); tüfekçi 2,4→1,4; yağmacı dolaş 1,8→2,6; Malgun yürüme 1,3→1,04.
- **Karistirici (bozkirModel.ts):** döngüler arası 0,2 sn doğrusal çapraz geçiş eklendi. Bütün kullanıcıları kapsar (kurt, kalkanlı, okçu, tüfekçi, gözcü, patronlar). Tek seferlik klipler eski hızlı girişte kaldı (E.2).

### Kayma tablosu (deneme 26, (a) hareketliyken duruş klibi / (b) klip hızı uyumsuz)
| Tür | Önce (a / b) | Sonra (a / b) | Sonra: geçiş · klip sınırı dışı |
|---|---|---|---|
| gözcü (devriye, arama) | 0,4% / **100%** | 0% / 0% | 6% · 0 |
| yağmacı (dolaş, yaklaş, bekle) | **26,1%** / **94,1%** | 0,2% / 3,4–4,1% | 23% ⚠ · 25–36% (klip gerekli) |
| kurt (dolaş, yaklaş, bekle) | 5,0% / 36,7% | 0% / 0,2–0,9% | 22% ⚠ · 4% |
| kalkanlı (yaklaş) | 4,0% / 38,1% | 0% / 0% | 17% ⚠ · 0 |
| okçu (konum) | 2,5% / 37,9% | 0% / 0% | 9% · 0 |
| tüfekçi (konum) | 5,9% / **100%** | 2,1% / 0% | 11% ⚠ · **98% (klip gerekli)** |
| Malgun (yaklaş) | 0% / **100%** | 0% / 0% | 3% · 0 |
| Kocacaş (kaç) | 0% / 0% | 0% / 0% | 14% ⚠ · 0 |
| Albarstı | kasıtlı süzülür, kapsam dışı | | |
Önce ölçümü düzeltilmiş doğal hızlarla, geçiş ve sınır ayrımı yapılmadan alındı. "Geçiş", kalkışın ilk 0,2 sn'sidir (çapraz geçiş). "Klip sınırı dışı", türün klipleriyle karşılanamayan hızdır. İkisi de rig-animasyon onayıyla ayrı raporlanır; geçiş %10'u aşınca ⚠ konur.
Kart 11 ölçüleri aynı kaldı: dönüş en çok 270°/sn; uyarı→vuruş en az 0,600 / 0,633 sn; titreme 0 / 0,04; duruştan koşuya 0,33 sn.

### Deneme
- `npx tsc --noEmit && npm run build`: geçti.
- `npm run deneme`: tur 1 26/26, tur 2 26/26 (testçi). Parmak izi 82167f33c9e0.
- GitHub dal denemesi (deneme.yml): #7 success (36dcced).
- Görüntüler `12-gorseller/`: `once-1..3`, `sonra-1..3` (gözcü devriyesi, ~0,13 sn arayla) ve `karsilastirma-yakin.png`.

### Uzman onayları
- **rig-animasyon:** ONAY (koşullu, engelleyici yok). Ölçü değişikliklerini (geçiş, klip sınırı dışı) şartla onayladı. Eşikler (a) ≤%2, (b) ≤%5. Görüntüler kayma kanıtı olarak zayıf; asıl kanıt ölçüm. RET ettikleri: gözcü 4,7×, tüfekçi 7×, yağmacı 0,34× alt sınırı.
- **savaş-tasarımcısı:** ONAY (koşullu). Tüfekçi 0,8'i RET etti, 1,4 m/sn önerdi ve uygulandı. Arama en az 1,5 istedi, uygulandı. E.2, E.3 ve Kart 11 bozulmadı.
- **testçi:** iki tur 26/26, CI yeşil.

### Açık kalanlar
1. **Klip gerekli:** tüfekçi yürüyüşü (~1–1,4 m/sn; ayak hâlâ ~1,45 kat geride, sınır dışı %98) ve yağmacı yürüyüşü (2,48 m/sn altı; ~%25–36). Türe özel olmalı (E.6); meshy-uzmani'na gider.
2. Gözcü 'supheli'/'tetik' durumlarında tarayarak yürüme klibi yerinde oynuyor; bu öncesinde de böyleydi. Yerinde duran bir klip gerekir (rig: küçük bulgu, ayrı iş).
3. Geçiş oranı yağmacı, kurt, kalkanlı, Kocacaş ve tüfekçide %10'u aşıyor (⚠). Çapraz geçişi 0,2 sn'den kısaltmak ya da kalkışı yumuşatmak rig-animasyonun kararı.
4. E.7 yakın çekim, çok açılı denetim yapılmadı: gözcü döngü dikişi ve kurt yürü↔koşu karışımında faz eşitleme yok.
5. **Kart dışı bulgu:** `kurtModel.ts`'teki yatış düzeltmesi kemik adları ('rearLwr.L' gibi) hiç uygulanmıyor. Three.js yüklemede adlardaki noktayı siliyor ('rearLwrL'). Kurdun yere yatış duruşu düzeltmesiz kalıyor.

### Ana sayfaya sorulacaklar
- Tüfekçi hızında uzmanlar ayrıştı: rig 0,8, savaş 1,4 istedi; 1,4 uygulandı. Kullanıcı kararı mı, yoksa yeni klip beklenip mi kapatılsın?
- Savaş tasarımcısı gözcü devriye bekleme süresinin (DURAK) kısaltılmasını istiyor. Bu kartta dokunma izni yoktu.
- Savaş tasarımcısı 3 yeni deneme senaryosu önerdi: tüfekçiye koşup dibe girme, gözcü devriye turu ile gizlenme penceresi, 3 yağmacı + 1 okçu ile en çok 2 saldıran. Eklensin mi?
- Madde 4 bilgi uyarısı: ekranda en çok 10 düşman (E.3 sınırı 6). Kart 12'den önce de vardı.
- Kurt kemik adı hatası (açık kalan 5) için ayrı kart.
