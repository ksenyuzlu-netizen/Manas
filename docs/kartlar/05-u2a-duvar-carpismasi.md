# Kart 05: U2a, düşmanlar duvarın içinden geçmesin
Durum: bitti
Dal: claude/is-u2a-carpisma   (yayın dalına dokunulmaz, F.2)
Dayanak: Kart 04 Sonuç, U2a ve görüntü `docs/kartlar/04-gorseller/3-kalkanli-duvarin-icinde.jpg`; Karar #91.

## Geçerli kurallar
- Oyunun davranışı yalnız bu iş için değişir: düşman/patron duvar ve kayaların içine girmez. Başka hiçbir davranış değişmez (hız, saldırı, hak, zamanlama aynı).
- Telefon: çizim çağrısı artmaz; kare başı ek iş ihmal edilir düzeyde (ölç ve yaz).
- Kod İngilizce değil: bu projede kod adları Türkçe (mevcut kodun tarzını izle).
- Her bitişte `cd oyun && npm run deneme` 10/10 (+ yeni madde) geçmeli (F.6).
- E.7: hareket oyuna göz kararı konmaz: önce/sonra görüntüsüyle denetlenir.

## Ne yapılacak
Kart 04 Sonuç'taki U2a tarifine göre: oyuncunun `carpismaCoz` işlevini ortak `oyun/src/carpisma.ts`'e çıkar; sahnenin sabit engellerini tek listede topla; her düşman/patron hareketinin sonunda kendi yarıçapıyla çağır. Düşmanlar duvara sürtünerek kayar, içine girmez. Deneme setine yeni madde: kalkanlı (ve bir yağmacı) duvara doğru itildiğinde içine girmez.

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `oyun/src/carpisma.ts` (yeni), `oyun/src/oyuncu.ts`, `oyun/src/sahne.ts`, `oyun/src/dusman.ts`, `oyun/src/kurt.ts`, `oyun/src/kalkanli.ts`, `oyun/src/uzakci.ts`, `oyun/src/gozcu.ts`, `oyun/src/kocacas.ts`, `oyun/src/malgun.ts`
- `oyun/deneme/deneme.mjs` (yalnız yeni madde)
- bu kart (Sonuç), `docs/kartlar/05-gorseller/**` (önce/sonra, en çok 4 görüntü)

## Okunacak belgeler
- Bu kart, `docs/kartlar/04-dusman-davranisi-plan.md` (yalnız U2a ve (d) bölümü); kod gerektiği kadar.

## Uzmanlar (A.6)
- `savas-tasarimcisi`: dövüş akışı bozulmadı mı (düşman köşeye sıkışıp oyuncuya ulaşamıyor mu) → ONAY/RET
- `teknik-sanatci`: performans ölçümü → ONAY/RET
- `testci`: deneme seti 3 tur → ONAY/RET

## Bitti sayılması için
- [x] Önce/sonra görüntüsü: kalkanlı duvarın içinde değil
- [x] `npm run deneme` 3 tur, hepsi geçti (yeni madde dahil)
- [x] Yalnız izinli dosyalar değişti
- [x] Uzman onayları
- [x] Dal `claude/is-u2a-carpisma`; ana sayfaya send_message ile 5 satırlık özet

## Sonuç (iş sayfası doldurur)

### Yapılan
- Yeni `oyun/src/carpisma.ts`: `statikEngeller` (sahnenin sabit engelleri) + `carpismaCoz(p, r, liste)`. Oyuncunun eski işlevi aynen taşındı; kare başı yeni nesne yok.
- `sahne.ts`: yurt, 5 duvar, 3 kaya `statikEngeller`'e eklenir. `kocacas.ts`: sur, 5 oyuncu siperi, 5 tahta siper eklenir (yıkılan siper -9999'a taşındığı için kendiliğinden düşer).
- `oyuncu.ts`: ortak işlevi çağırır (davranış aynı; oyuncu düşman dairelerine de çarpmaya devam eder).
- Her düşmanın `tasi()` işlevi (yağmacı, kurt, kalkanlı, okçu/tüfekçi, gözcü, Malgun, Kocacaş) konumu kendi yarıçapıyla (0,3 / 0,35 / 0,4 / 0,3 / 0,3 / 1,1 / 0,35) statik engellerden dışarı iter. Düşmanlar duvara sürtünerek kayar. Birbirine çarpmazlar (eskisi gibi). Kocacaş'ın vurulunca geri itilmesi de `tasi` üzerinden gider.
- Deneme setine madde 11: kalkanlı ve yağmacı uzun duvara (6, -2) 4 oyun sn boyunca 6 m/sn ile itilir. Eski kodla düşer ("0,40 m girdi, öbür yana geçti"), yeni kodla geçer.
- Görüntüler: `05-gorseller/1-once-kalkanli-duvarin-icinde.jpg` (eski kod: kalkanlı duvara gömülü), `05-gorseller/2-sonra-kalkanli-duvar-dibinde.jpg` (yeni kod: duvarın dibinde). Aynı betik kullanıldı; kalkanlı duvara itilir, ilk girdiği karede ya da 3 sn sonunda olduğu yerde dondurulur (konum uydurulmadı).

### Ölçüm
- 20 sabit engel, kare başı 30 çağrı (gerçekte ~15 düşman, güvenli taraf): bu makinede 11–15 µs/kare. Telefonda 4 kat yavaş varsayımıyla ~45–60 µs, yani 16,7 ms karenin %0,3'ü. Çizim çağrısı değişmedi (yeni mesh yok).

### Uzman onayları (A.6)
- `teknik-sanatci`: **ONAY** (çöp yok, çizim çağrısı değişmez, ölçümü yeniden yaptı: 10,8 µs/kare).
- `savas-tasarimcisi`: **ONAY (notlu)**. Açık alanda hız, saldırı, zamanlama aynı. Kocacaş iki rotada siper köşesinde kayıp döner (~0,3 sn, ölçülmedi); Malgun ve kurt sorunsuz. Not: oyuncu duvarın tam karşısında durursa düşman dik çarpar ve kaymaz; kalkanlı (kalkanli.ts:339, 341-344) ve yağmacı (dusman.ts:357-359) bu durumda bir saldırı hakkını tutabilir.
- `testci`: ilk 3 tur: 11/11, 11/11, 10/11 (tur 3te madde 3, hafif zincir zamanlaması; madde 11 hep geçti) → RET. Madde 3 tek başına 4/4 geçti. Yeniden 3 tam tur: 11/11, 11/11, 11/11 → **ONAY**. Ana sayfaya not: madde 3'ün hafif zinciri gerçek saate bağlı ve arada bir düşebiliyor (bu kartın değişikliğiyle ilgisi görülmedi; kukla duvarlardan uzakta).

### Kapsam dışı kalan
- Albarstı, Almambet, Kırk Çilten dosyaları kartın listesinde yok; onlar hâlâ duvardan geçebilir.
- Düşman saldırıları ve okçu/tüfekçi mermileri duvarın arkasına da isabet eder (görüş kontrolü yok; eskisi gibi).

### Ana sayfaya sorular
1. Savaş tasarımcısının notu: duvar karşısında takılan kalkanlı/yağmacının saldırı hakkını tutması. "İlerlemiyorsam ~1,5 sn sonra hakkı bırak / dolan" işi U2b'ye mi, yoksa ayrı küçük bir karta mı? Deneme setine "duvarın karşısında hak tutmaz" maddesi önerildi.
2. Albarstı, Almambet ve Kırk Çilten için aynı çarpışma ayrı kartla mı yapılsın?
3. Madde 4 bilgi satırı: ekranda en çok 11–12 düşman (E.3 sınırı 6, düşürmüyor). Bu kartla ilgisi doğrulanmadı (düşman sayısına dokunulmadı).

