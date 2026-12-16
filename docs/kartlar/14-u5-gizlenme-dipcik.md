# Kart 14: U5 gizlenme farkındalığı + tüfekçi dipçikle itme
Durum: bitti
Dal: claude/is-u5-gizlenme   (yayın dalına dokunulmaz, F.2)
Dayanak: Karar #91 (kullanıcı: kurtlar koku ve rüzgârla fark eder; fark etme göstergesi önce "?" sonra "!"), Kart 04 bölüm 2(e) ve 3.5, Karar #101 (kullanıcı: tüfekçi dibine girilince dipçikle iter)

Bu kart **model sayfasıdır** (F.10): Meshy kredisi yalnız aşağıdaki sınır içinde harcanır.

## Bölüm A: U5 gizlenme (önce bu)
1. **Ortak şüphe düzeni:** `oyun/src/gozcu.ts`'teki şüphe sistemi ortak bir parçaya alınır; yağmacı ve kurt da kullanır. Gözcünün bugünkü davranışı DEĞİŞMEZ (deneme maddeleri aynı geçer).
2. **Yağmacı (görüş):** bugün otta eğik oyuncuyu 9,9 m'den fark edebiliyor (Kart 04 bulgusu). Otta eğik oyuncu yalnız yakında fark edilir (eşik `oyun/src/ayarlar.ts`'te, deneme değeri ~6 m; koşuyorsa daha uzaktan). Açıkta yürüyen oyuncu bugünkü gibi (10 m).
3. **Kurt (koku ve rüzgâr, #91):** sahnede bir rüzgâr yönü olur (bölüm başında sabit, ileride hava durumuna bağlanabilir). Oyuncu kurdun **rüzgâr üstündeyse** (koku kurda doğru gidiyorsa) ot ve eğilme işe yaramaz, kurt daha uzaktan fark eder; **rüzgâr altındaysa** yalnız yakında (görüş ve ses). Sayılar savaş tasarımcısının. Oyuncunun rüzgârı okuyabilmesi için ekranda küçük, sade bir rüzgâr belirtisi (ör. otların eğilmesi ya da toz/yaprak akışı; HUD'a ok koymak son çare) — yöntemi sinematograf seçer.
4. **Son görülen yer:** fark ettikten sonra oyuncu ota girerse düşman "son görülen yer"e gider, 3–5 sn arar, sonra geri döner. Kaçmaz (#91; kurtlar istisna #96 yalnız sürü dağılınca).
5. **"?" ve "!" göstergesi (#91):** şüphe dolarken düşmanın başında "?" görünür (dolma oranıyla), fark edince "!" (kısa süre). Gözcüde var olan göstergeyle aynı görünüş dili; ekranda okunur, küçük. Bir anda en çok birkaç gösterge (E.3).
6. Oyuncuya öğrettiği: ot gerçek araç, ama dövüşte sonsuz sığınak değil; kurtlara karşı rüzgâra dikkat.

## Bölüm B: Tüfekçi dipçikle itme (#101)
1. Oyuncu tüfekçinin ~1,5 m içine girince tüfekçi önce kısa bir **beyaz uyarı** verir, sonra dipçikle iter: az hasar + oyuncuyu ~1,5–2 m geri iter. Savuşturulabilir (E.2: uyarı süresi ve pencere öteki düşmanlarla aynı kurallarla), kaçınılabilir. Sonra tekrar ateş mesafesine çekilmeye çalışır. Sayılar savaş tasarımcısının.
2. **Yeni klip (Meshy):** tüfekçiye özel dipçik vuruşu. E.6 ve #77: almadan önce `oyun/src/*Model.ts` içindeki bütün klip adları taranır, başka karakterde olan alınmaz. Tüfekçinin var olan iskelet görevi kullanılır (Kart 13'te kullanılan).
3. **Kredi sınırı: toplam en çok 15** (beklenen ~3–7). Üretimden önce bakiye okunur, Sonuç'a önce/sonra yazılır. Sınır aşılacaksa ÜRETME, Sonuç'a yaz.

Kapsam dışı: Kart 13'ün küçük görsel bulguları (dirsek, mızrak dipçiği, bıçak, kurt ön bacak), dur-kalk sıklığı, parmak izi incelemesi (sonraki cila kartı); patronlar; Manas.

## Dokunulabilecek dosyalar (bunların dışı yasak)
(her dosya tam yolla)
- `oyun/src/gozcu.ts`
- `oyun/src/gozcuModel.ts`
- `oyun/src/supheOrtak.ts` (yeni; adı tam bu, başka yeni dosya yok)
- `oyun/src/dusman.ts`
- `oyun/src/kurt.ts`
- `oyun/src/kurtModel.ts`
- `oyun/src/yagmaciModel.ts`
- `oyun/src/uzakci.ts`
- `oyun/src/tufekciModel.ts`
- `oyun/src/oyuncu.ts` (yalnız iz bilgisi: görünürlük, koşma, konum)
- `oyun/src/ayarlar.ts` (eşikler)
- `oyun/src/sahne.ts` (yalnız rüzgâr yönü ve rüzgâr belirtisi)
- `oyun/src/hud.ts` (yalnız "?" / "!" ve gerekirse rüzgâr belirtisi)
- `oyun/src/uyariOklari.ts` (yalnız "?" / "!" ortaklığı gerekirse)
- `oyun/public/modeller/tufekci.glb`
- `assets/LISANSLAR.md`
- `oyun/deneme/deneme.mjs`
- `docs/kartlar/14-u5-gizlenme-dipcik.md`
- `docs/kartlar/14-gorseller/`

## Geçerli kurallar
- A.4: üretimden önce ne ve kaç kredi; sınır 15. Meshy isteklerinde `-H "Authorization: Bearer proxy-injected"`; anahtar hiçbir yere yazılmaz.
- A.6 uzman denklemi; A.8/#67 bulgular "engelleyici"/"küçük".
- E.2: uyarı süresi, savuşturma penceresi, beyaz/kırmızı uyarı renkleri öteki düşmanlarla aynı kurallar.
- E.3: ekranda en çok 6 düşman; göstergeler kalabalık yapmaz; FPS maddesi geçer.
- E.6 ve #77: klip paylaşılmaz; ad taraması.
- E.7: yeni klipte tüfek kavrayışı görsel denetçiyle referansa bakılır.
- #91 kaçan düşman yok (kurtlar istisna #96). #93 iki uyarı başlangıcı arası ≥0,35 sn. #98–#100 kazanımları (dönüş, ivme, titreme, kayma) bozulmaz.
- Var olan 29 deneme maddesinin hiçbiri bozulmaz.
- Commit ve belgede model adı ve kişisel bilgi yazılmaz. Yalnız kendi dalına push.

## Okunacak belgeler (yalnız bunlar)
- bu kart. Kod gerektiği kadar okunur.

## Uzmanlar (A.6)
- `savas-tasarimcisi`: önce sayılar (eşikler, rüzgâr etkisi, arama süresi, dipçik hasarı/itme/uyarı); sonda ONAY/RET.
- `sinematograf`: "?"/"!" ve rüzgâr belirtisinin ekranda okunurluğu (874×402) → ONAY/RET.
- `meshy-uzmani`: dipçik klibi seçimi, kredi, üretim, kare denetimi.
- `rig-animasyon`: dipçik klibinin bağlanması ve geçişi → ONAY/RET.
- `gorsel-denetci`: dipçik vuruşunda tüfek kavrayışı (E.7) → ONAY/RET.
- `testci`: deneme seti 2 tur + GitHub dal denemesi.

## Bitti sayılması için
- [x] Yeni deneme maddeleri: (a) otta eğik oyuncu 6 m dışında yağmacıya fark edilmez, açıkta 10 m'de edilir; (b) rüzgâr üstündeki oyuncuyu kurt ottayken de fark eder, rüzgâr altında 6 m dışında etmez; (c) fark edilen oyuncu ota girince düşman son görülen yere gider, 3–5 sn arar, döner, kaçmaz; (d) "?" önce, "!" sonra görünür; (e) tüfekçi dibe girilince uyarı → dipçik; savuşturulabilir; uyarı arası ≥0,35 sn kuralı korunur
- [x] Önce/sonra Meshy bakiyesi Sonuç'ta (≤15)
- [x] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [x] `cd oyun && npm run deneme` 2 tur hepsi geçti; GitHub dal denemesi (deneme.yml) yeşil
- [x] 874×402 görüntüler `docs/kartlar/14-gorseller/`: "?" ve "!" (yağmacı ve kurt), rüzgâr belirtisi, tüfekçi dipçik (uyarı + vuruş, 3 kare)
- [x] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)
**Ne yapıldı**
- A1: `oyun/src/supheOrtak.ts` (yeni): şüphe adımı (`supheAdim`), algı (`algi`), rüzgâr (`ruzgar`, `kokuPayi`), arama sayıları ve ortak "?"/"!" işareti (`SupheIsareti`, aynı anda en çok 3). Gözcü bu parçayı kullanıyor; sayıları ve davranışı aynı (28 madde ve gözcü maddeleri geçti).
- A2 yağmacı: açıkta 10 m; otta eğik 6 m (koşarsa 10 m); dolma açıkta 3,5/sn (~0,3 sn'de "!"), otta 1,2 × max(görünürlük, 1 − uzak/6); boşalma 0,25/sn. Eski anlık beyaz "!" kaldırıldı.
- A3 kurt: rüzgâr bölümde sabit (esiş yönü açısı −2,2 rad). Rüzgâr üstünde 14 m'den koklar (otta da, 1,0/sn); rüzgâr altında açıkta 9 m, otta eğik 6 m; yan rüzgârda 9 + 5·k, k = clamp(1,15·cos a, 0, 1). Rüzgâr belirtisi `sahne.ts`: oyuncu çevresinde 40 toz/yaprak noktası (tek çizim, kendi rastgeleliği; denemenin tohumunu bozmaz).
- A4 son görülen yer: otta eğik ve eşik dışında 2,5 sn görülmezse 'ara' (son yere 1,6 m/sn, kurt 2,2), 4 sn bakınır, 'don' (1,4 / 1,8 m/sn), evinde 'bos'. Görülmezken gerçek yer değil son yer kovalanır. Arama sırasında görürse "!" ve 0,25 sn'de saldırır. Kaçmaz.
- A5 "?"/"!": gözcüyle aynı sprite; yağmacı 0,55 m @2,55 m, kurt 0,60 m @1,95 m (can çubuğunun üstü); "!" 1,2 sn (son 0,3 sn solar), saldırı uyarısı başlayınca kapanır.
- B tüfekçi dipçiği (`uzakci.ts`): konumdayken oyuncu 1,6 m içindeyse (bekleme 3 sn) hak + #93 izniyle beyaz 'uyari' (uyariSure × 0,85) → 'savur' (0,15 sn, 0,3 m öne atılma yayılarak) → 'toparlan' 0,6 sn. Hasar 12, itme ~1,6 m (ölçüldü 1,60). Savuşturulunca denge −25 ve 1 sn sarsılma. Nişan ve doldurma kesilmez.
- B klip: Meshy `Push_Forward_and_Stop` (kütüphane 260), yağmacı gövdesinin var olan iskelet görevi; `tufekci.glb`'ye eklendi (518→553 KB). Tüfek duruşu kodla (FM 23-25 "smash" referansı): vuruşta gövde eğimi 7°, namlu yatayla 10°, dipçik ucu 1,35 m. Lisans kaydı `assets/LISANSLAR.md`.
- Deneme: yeni maddeler 30 (yağmacı gizlenme, "?" sonra "!"), 31 (kurt rüzgârı), 32 (son görülen yer), 33 (işaret sınırı), 34 (dipçik: uyarı, savuşturma, vuruş + itme, okçuyla uyarı arası ≥0,35 sn). Madde 24'ün "duruştan koşuya ≥0,3 sn" karşılaştırmasına 1e-6 pay eklendi: 9 kare = 0,30 sn tam sette kayan nokta toplamıyla 0,2999… çıkıyordu; fizik ve eşik değişmedi. Madde 27'nin notu güncellendi (tüfekçinin artık yakın savunması var).

**Kredi:** önce 1918, sonra 1915 → 3 kredi (sınır 15).

**Deneme:** tsc + build geçti. `npm run deneme` 2 tur: 34/34, 34/34, parmak izi ikisinde aynı (625806432164). GitHub dal denemesi (deneme.yml): koşu #10 (6d6f608) başarılı, 34/34, parmak izi aynı. (#9, ara commit ee2a4e2, madde 34 zamanlama hatasıyla düşmüştü; deneme düzeltildi.)

**Uzman onayları**
- savaş tasarımcısı: sayılar + son denetim ONAY (küçük: uyarı sürgüsü 0,3'e inerse dipçik uyarısı 0,255 sn; alt sınır sonraki ayar turunda).
- sinematograf: yöntem kararı + ONAY (küçük: kurt işareti 0,48 → 0,60 yapıldı; rüzgâr noktaları büyütüldü, ama durağan karede hâlâ soluk, hareketli görüntüyle doğrulanmalı).
- meshy-uzmanı: klip seçimi, kare denetimi, üretim (tek uygun aday; "ZAYIF UYUM": klipte keskin dipçik yok, keskinliği kod veriyor).
- rig-animasyon: ilk RET (E.7 görüntü eksiği, vuruş anı ~4 kare geç, 0,3 m tek kare sıçrama) → düzeltildi → ONAY.
- görsel denetçi (E.7): ilk RET (dipçik aşağı gidiyordu, gövde ~40° eğik) → düzeltildi → ONAY.
- testçi: 2 yerel tur 34/34 (diff boş), dal denemesi #10 başarılı.

**Açık kalanlar**
- Rüzgâr belirtisinin okunurluğu telefonda hareketle denenmeli (sinematograf).
- Dipçikte sağ elin kabzayı avuçta tutuşu hiçbir karede net görünmüyor; ayak kayması zaman serisi ölçülmedi (rig-animasyon, doğrulanmadı).
- Tüfek namlusunun başa en yakın uzaklığı ölçülmedi (görsel denetçi: ≥0,08 m olmalı; değilse sag −0,10 → −0,18).
- Dipçik uyarısı için alt sınır (≥0,35 sn) sonraki ayar turunda (savaş tasarımcısı).

**Ana sayfaya sorulacak**
- Kurt rüzgâr altında açıkta 12 m yerine 9 m'den fark ediyor (savaş tasarımcısının önerisi; kullanıcı onayı gerekebilir).
- Rüzgâr yönü bölüm başında sabit; hava durumuna bağlanması ileride.
