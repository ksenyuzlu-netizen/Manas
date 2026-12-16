# Kart 14: U5 gizlenme farkındalığı + tüfekçi dipçikle itme
Durum: açık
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
- [ ] Yeni deneme maddeleri: (a) otta eğik oyuncu 6 m dışında yağmacıya fark edilmez, açıkta 10 m'de edilir; (b) rüzgâr üstündeki oyuncuyu kurt ottayken de fark eder, rüzgâr altında 6 m dışında etmez; (c) fark edilen oyuncu ota girince düşman son görülen yere gider, 3–5 sn arar, döner, kaçmaz; (d) "?" önce, "!" sonra görünür; (e) tüfekçi dibe girilince uyarı → dipçik; savuşturulabilir; uyarı arası ≥0,35 sn kuralı korunur
- [ ] Önce/sonra Meshy bakiyesi Sonuç'ta (≤15)
- [ ] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [ ] `cd oyun && npm run deneme` 2 tur hepsi geçti; GitHub dal denemesi (deneme.yml) yeşil
- [ ] 874×402 görüntüler `docs/kartlar/14-gorseller/`: "?" ve "!" (yağmacı ve kurt), rüzgâr belirtisi, tüfekçi dipçik (uyarı + vuruş, 3 kare)
- [ ] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)
- Ne yapıldı, kredi, uzman onayları, açık kalanlar, ana sayfaya sorulacaklar
