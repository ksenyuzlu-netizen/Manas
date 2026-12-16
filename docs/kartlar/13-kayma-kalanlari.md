# Kart 13: Kayma kalanları (yürüme klipleri, gözcü, kurt kemikleri, yeni denemeler)
Durum: açık
Dal: claude/is-kayma-2   (yayın dalına dokunulmaz, F.2)
Dayanak: Karar #99 (Kart 12 açık kalanları), kullanıcı kredi izni (Karar #91: "ne lazımsa kredi harcayabilirsin"; her üretimden önce ne ve kaç kredi bildirilir, A.4)

Bu kart **model sayfasıdır** (F.10): Meshy kredisi yalnız aşağıdaki sınır içinde harcanır.

## Ne yapılacak
1. **Yeni klipler (Meshy hareket kütüphanesi, var olan iskeletlere):**
   - tüfekçi: yürüyüş (~1–1,4 m/sn; bugün ayak ~1,45 kat geride kalıyor)
   - yağmacı: yürüyüş (2,48 m/sn altı hızlar için)
   - gözcü: yerinde durup tarama (şüpheli/tetik durumlarında bugün yürüme klibi yerinde oynuyor)
   - E.6 kontrolü (#77): almadan önce `oyun/src/*Model.ts` içindeki bütün klip adları taranır; aynı klip başka karakterde varsa o seçilmez, başka klip seçilir.
   - Her karakterin var olan iskelet (rig) görevi kullanılır. Görev süresi dolmuşsa yeniden iskelet gerekir: bu durumda önce maliyet hesaplanır.
   - **Kredi sınırı: toplam en çok 30.** Üretimden önce bakiye okunur ve Sonuç'a "önce/sonra bakiye" yazılır. Sınır aşılacaksa ÜRETME, Sonuç'a yaz.
   - Glb sıkıştırma ve boyut hattı var olan klip ekleme yöntemiyle aynı (teknik sanatçının daha önceki düzeni; dosya boyutu Sonuç'a).
2. **Klipleri bağla:** tüfekçi ve yağmacı yavaş hızda yeni yürüyüşle, hızlıda koşuyla (Kart 12'deki ayak hızı ölçüsüyle karışım); gözcü şüpheli/tetik'te yerinde tarama. Tüfekçi hızı 1,4 kalır (#99); kayma yeni klip ile giderilir.
3. **Kurt kemik adı hatası:** `oyun/src/kurtModel.ts`'teki yatış düzeltmesi kemik adları ('rearLwr.L' gibi) Three.js yüklemede noktasız ('rearLwrL') olduğu için hiç uygulanmıyor. Adlar düzeltilir; yatış duruşu görüntüyle denetlenir.
4. **Geçiş oranı:** yağmacı, kurt, kalkanlı, Kocacaş ve tüfekçide geçiş karesi oranı %10'u aşıyor; rig-animasyon kararıyla çapraz geçiş süresi ya da kalkış yumuşatması ayarlanır.
5. **Gözcü devriye bekleme (DURAK):** savaş tasarımcısının önerdiği kısaltma uygulanır (sayı onun).
6. **Yeni deneme maddeleri (savaş tasarımcısının önerisi):** (a) tüfekçiye koşup dibine girme, (b) gözcü devriye turu sırasında gizlenme penceresi, (c) 3 yağmacı + 1 okçu ile aynı anda en çok 2 saldıran.

Kapsam dışı: başka karakterin yeni klibi, Manas, patron hareketleri (Kocacaş yalnız geçiş oranı), gizlenme kuralları (U5).

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `oyun/src/tufekciModel.ts`
- `oyun/src/yagmaciModel.ts`
- `oyun/src/gozcuModel.ts`
- `oyun/src/gozcu.ts`
- `oyun/src/kurtModel.ts`
- `oyun/src/kalkanliModel.ts`
- `oyun/src/kocacasModel.ts`
- `oyun/src/bozkirModel.ts`
- `oyun/src/uzakci.ts`
- `oyun/src/dusman.ts`
- `oyun/public/modeller/` (yalnız bu üç karakterin klip/model dosyaları)
- `assets/LISANSLAR.md` (yeni dosya kaydı)
- `oyun/deneme/deneme.mjs`
- `docs/kartlar/13-kayma-kalanlari.md`
- `docs/kartlar/13-gorseller/`

## Geçerli kurallar
- A.4: her üretimden önce ne ve kaç kredi; sınır 30. Meshy anahtarı yalnız vekil üzerinden (`-H "Authorization: Bearer proxy-injected"`); anahtar hiçbir dosyaya, komuta, günlüğe yazılmaz.
- A.6 uzman denklemi; A.8/#67 bulgular "engelleyici"/"küçük".
- E.2: uyarı süresi, savuşturma penceresi, uyarı renkleri değişmez.
- E.6 ve #77: klipler paylaşılmaz; almadan önce ad taraması.
- E.7: görsel denetçi referansla bakar (kavrama, duruş).
- #98, #99 kazanımları bozulmaz (dönüş, ivme, titreme, ayak kayması ölçüleri aynı ya da daha iyi).
- Var olan 26 deneme maddesinin hiçbiri bozulmaz.
- Commit ve belgede model adı ve kişisel bilgi yazılmaz. Yalnız kendi dalına push.

## Okunacak belgeler (yalnız bunlar)
- bu kart. Kod gerektiği kadar okunur (klip ekleme yöntemi var olan `*Model.ts` dosyalarından öğrenilir).

## Uzmanlar (A.6)
- `meshy-uzmani`: klip seçimi, iskelet görevi, kredi hesabı, üretim → üretim öncesi plan ve sonrası kare denetimi.
- `rig-animasyon`: klip bağlama, geçiş süreleri, kurt kemikleri → ONAY/RET.
- `gorsel-denetci`: yeni kliplerde duruş ve silah kavrama (E.7) → ONAY/RET.
- `savas-tasarimcisi`: DURAK sayısı, 3 yeni deneme senaryosu → ONAY/RET.
- `testci`: deneme seti 2 tur + GitHub dal denemesi.

## Bitti sayılması için
- [ ] Önce/sonra Meshy bakiyesi ve harcanan kredi Sonuç'ta (≤30)
- [ ] Kart 12'nin kayma ölçüsünde tüfekçi ve yağmacının sınır dışı oranı belirgin düştü (tablo)
- [ ] Gözcü şüpheli/tetik'te yerinde yürümüyor; kurt yatış duruşu düzeltildi (görüntü)
- [ ] 3 yeni deneme maddesi geçiyor; toplam 29/29
- [ ] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [ ] `cd oyun && npm run deneme` 2 tur hepsi geçti; GitHub dal denemesi (deneme.yml) yeşil
- [ ] 874×402 görüntüler `docs/kartlar/13-gorseller/`: tüfekçi ve yağmacı yavaş yürürken (3 ardışık kare), gözcü tararken, kurt yatarken
- [ ] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)
- Ne yapıldı, kredi, ölçüm tablosu, uzman onayları, açık kalanlar, ana sayfaya sorulacaklar
