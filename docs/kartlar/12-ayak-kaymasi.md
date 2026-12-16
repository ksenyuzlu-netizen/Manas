# Kart 12: Ayak kayması ("ruh gibi kayan" düşman) düzeltmesi
Durum: açık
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
- [ ] Sonuç'ta tür başına önce/sonra kayma tablosu; kullanıcının gördüğü kaymanın hangi tür ve durum olduğu yazılı
- [ ] Yeni deneme maddesi (bütün türler, kayma ölçüsü) geçiyor
- [ ] 874×402 görüntüler `docs/kartlar/12-gorseller/`: uzaktan gezen düşman, ardışık 3 kare (önce ve sonra); ayaklar yere basıyor
- [ ] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [ ] `cd oyun && npm run deneme` 2 tur, hepsi geçti; GitHub dal denemesi (deneme.yml) yeşil
- [ ] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)
- Ne yapıldı, kayma tablosu, uzman onayları, açık kalanlar, ana sayfaya sorulacaklar
