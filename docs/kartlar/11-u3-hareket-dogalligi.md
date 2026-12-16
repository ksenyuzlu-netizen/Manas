# Kart 11: U3 düşman hareket doğallığı (+ yada taşı morale)
Durum: bitti
Dal: claude/is-u3-hareket   (yayın dalına dokunulmaz, F.2)
Dayanak: Karar #91 (sıra U2a → U1 → U4 → **U3** → U5), Kart 04 bölüm 2(c) ve 3.4, Kart 09 açık kalanı (yada taşı), kullanıcı notu 2026-12-15 (düşmanlar "çok yapay")

## Plan (adımlar sırayla; her adımdan sonra deneme seti koşar, bozulursa o adım geri alınır)
**Adım 1: Ölçüm (değişiklikten önce).** Deneme setine ölçüm maddeleri eklenir ve BUGÜNKÜ değerler Sonuç'a yazılır: düşmanın kare başı en büyük dönüşü (°/sn), duruştan koşuya hızlanma süresi, kalabalıkta konum titremesi (yön değişimi sayısı / sn), koşu klibi oynatma hızı aralığı. Bu, "önce/sonra" karşılaştırmasının temeli.

**Adım 2: İvme ve yavaşlama.** İvme ~8 m/sn² (0 → 3,2 m/sn ~0,4 sn). Hedefe yaklaşırken son ~1 m'de yavaşlama ("arrive", Reynolds 1999). Ani başla-dur biter.

**Adım 3: Dönüş hızı sınırı.** ~240–300°/sn (sayı kaynaksız, doğrulanmadı; savaş tasarımcısı denemeyle seçer). Kafa (ya da gövde üstü) gövdeden biraz önce döner, varsa kemikle; yoksa atlanır ve Sonuç'a yazılır.

**Adım 4: Ayrışma titremesi.** Düşmanların birbirini itmesi konuma değil hıza eklenir, 0,1–0,2 sn yumuşatılır. Sıra: önce duvar (U2a), sonra ayrışma. Kalabalıkta titreme biter.

**Adım 5: Dolaşmada yön değişimi.** Ani sola-sağa sıçrama yerine 0,3–0,5 sn "yavaşla-dön" ara durumu.

**Adım 6: Klip uyumu (ayak kayması).** Koşu klibinin oynatma hızı gerçek hıza bağlanır, 0,7–1,3× ile sınırlı; 0,3 m/sn altında duruş klibine geçer; duruş/koşu geçişi 0,15–0,25 sn çapraz geçiş (Johansen 2009).

**Adım 7: Yada taşı morale.** Almambet'in yada taşı (Güç tuşu) kullanılınca yakındaki (≤12 m) düşmanların morali düşer (Kart 09'daki `korkuBildir` ile; miktar savaş tasarımcısının). Kurtlara da uygulanır (kurtlar kaçabilir, #96).

**Adım 8: Savuşturma penceresi yeniden denenir (E.2).** Dönüş ve ivme sınırı saldırı zamanlamasını kaydırmamalı: uyarı → vuruş süresi ve savuşturma penceresi bugünküyle aynı kalmalı.

Kapsam dışı: patronların hareketi (Malgun, Kocacaş, Albarstı), gözcü, yol bulma (U2b), "?"/"!" göstergesi (U5), yeni Meshy klibi (kredi harcanmaz).

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `oyun/src/dusman.ts`, `oyun/src/kurt.ts`, `oyun/src/kalkanli.ts`, `oyun/src/uzakci.ts`
- `oyun/src/yagmaciModel.ts`, `oyun/src/kurtModel.ts`, `oyun/src/kalkanliModel.ts` (klip hızı, geçiş, kafa dönüşü)
- `oyun/src/kisilik.ts` (moral olayı için gerekirse)
- `oyun/src/almambet.ts` (yalnız yada taşı → moral bildirimi)
- `oyun/src/carpisma.ts` (yalnız ayrışma sırası gerekirse; duvar çarpışması davranışı değişmez)
- `oyun/deneme/deneme.mjs` (yeni ölçüm maddeleri)
- bu kart ve `docs/kartlar/11-gorseller/`

## Geçerli kurallar
- A.6: uzman sor → uzman karar → yap → uzman denetim → uzman onayı. A.8/#67: bulgular "engelleyici" / "küçük".
- E.2: savuşturma penceresi, uyarı süresi ve beyaz/kırmızı uyarı renkleri DEĞİŞMEZ.
- E.3: ekranda en çok 6 düşman; FPS düşmemeli (deneme setinin FPS maddesi geçmeli).
- E.6: klipler karakterler arasında paylaşılmaz.
- #91: kaçan düşman yok (kurtlar istisna, #96). U1 kuralı: iki uyarı başlangıcı arası ≥0,35 sn. U2a: düşman duvara girmez. U4: duraksama 0,4–0,6 sn.
- Var olan 23 deneme maddesinin hiçbiri bozulmaz.
- Commit ve belgede model adı ve kişisel bilgi yazılmaz. Yalnız kendi dalına push.

## Okunacak belgeler (yalnız bunlar)
- bu kart. Kod gerektiği kadar okunur.

## Uzmanlar (A.6)
- `savas-tasarimcisi`: işe başlamadan sayıları seçer (ivme, dönüş sınırı, ara durum süresi, yada taşı moral düşüşü); sonda Adım 8 ve görüntülerle ONAY/RET.
- `rig-animasyon`: Adım 3 ve 6 (kafa dönüşü, klip hızı, çapraz geçiş, ayak kayması) → ONAY/RET.
- `testci`: deneme seti 2 tur + GitHub dal denemesi sonucu → rapor.

## Bitti sayılması için
- [x] Adım 1 ölçümleri "önce" ve "sonra" olarak Sonuç'ta bir tabloda
- [x] Yeni deneme maddeleri: dönüş hızı sınırı aşılmaz; duruştan tam hıza ≥0,3 sn; kalabalıkta titreme "önce"den belirgin az; yada taşı yakındaki düşmanın moralini düşürür
- [x] E.2: uyarı → vuruş süresi ve savuşturma penceresi değişmedi (sayıyla)
- [x] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [x] `cd oyun && npm run deneme` 2 tur, hepsi geçti; GitHub dal denemesi (deneme.yml) yeşil
- [x] 874×402 görüntüler `docs/kartlar/11-gorseller/`: kalabalık yağmacılar ve kurt sürüsü hareket hâlinde (önce/sonra birer kare)
- [x] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)
**Ne yapıldı**
- `dusman.ts`: ortak `Hareket` (ivme/fren sınırlı hız, "arrive" yavaşlama, hedefi geçmez), `donusSinirla` (gövde °/sn sınırı), `KaymaYonu` (dolaşmada 0,4 sn yavaşla-dön, iki değişim arası ≥2,5 sn); ayrışma konuma değil ayrı bir hıza eklenir (τ 0,15 sn, tepe 1,5 m/sn; 0,55 m altında eski konum itmesi yalnız güvenlik). Sıra: her adım `tasi` ile önce duvar, sonra ayrışma.
- Yağmacı, kurt, uzakçı: hepsi yukarıdakine bağlandı; kalkanlı yalnız ivme/fren (dönüşü zaten ~92°/sn). Uyarı ve savurda sert fren (22 m/sn²); kurt atılması kendi eğrisiyle (hız sıfırlanır); ölünce anında durur.
- Sayılar (savaş tasarımcısı): ivme/fren yağmacı 8/14, kalkanlı 6/12, uzakçı 8/14, kurt 16/22 m/sn²; arrive 1,0 m (kurt 1,5), en düşük hız 0,6 (kurt 1,0) m/sn; dönüş sınırı yağmacı 270, uzakçı 240, kurt 360 °/sn.
- Kafa (Adım 3, rig-animasyon): yağmacı `Spine02` (%40; koşuda ±15°, duruşta ±30°) + `Head` (kalan, ±60°); kurt `neck_01` + `head` (toplam ±45°, yarı yarıya). Klipten sonra dünya dikeyi etrafında; tek seferlik kliplerde (vuruş, sıçrama, ölüm) söner. Kemik adları GLB içinde doğrulandı. Kalkanlı ve uzakçıya kafa dönüşü eklenmedi.
- Klip uyumu (Adım 6): yağmacı koşu/dolaş ve kurt koş/yürü klip hızı 0,7–1,3× (yağmacıda yumuşatılmış), kalkanlı yürü 0,7–1,3×; duruş/hareket eşiği 0,3/0,35 m/sn (histerezis); yağmacıda döngüler arası 0,2 sn doğrusal çapraz geçiş (tek seferlik klipler eski hızlı girişte, E.2).
- Yada taşı (Adım 7): `almambet.ts` havaTasi → `korkuBildir(oyuncu, 0,30, 12 m)`; kurtlar dahil, duraksama yok; taşın bekleme süresi zaten 20 sn.
- Deneme seti: madde 24 (hareket ölçümü + eşikler + E.2 uyarı→vuruş), madde 25 (yada taşı morali, Güç tuşuna dokunuşla).

**Ölçüm (tam deneme seti içinde; "önce" Kart 11 öncesi kodla aynı deneme dosyasıyla)**

| Ölçü | Önce | Sonra |
|---|---|---|
| En büyük gövde dönüşü, yağmacı | 934 °/sn | 270 °/sn |
| En büyük gövde dönüşü, kurt | 143 °/sn | 119 °/sn |
| Duruştan koşuya (%80 hız), yağmacı / kurt | 0,03 / 0,03 sn | 0,33 / 0,33 sn |
| Kalabalık titremesi (dolaş/bekle, kare yönü ters dönmesi), yağmacı / kurt | 0,16 / 0,25 /sn | 0,00 / 0,07 /sn |
| Yağmacı koşu klibi oynatma hızı | 0,60–1,02× | 0,70–0,95× |
| E.2 uyarı→vuruş en az, yağmacı / kurt | 0,600 / 0,633 sn | 0,600 / 0,633 sn (aynı) |
| Yada taşı: ≤12 m moral düşüşü | — | yağmacı 3/3, kurt 4/4, 0,30; uzaktakiler değişmedi |

E.2: savuşturma penceresi maddesi (17) geçti, uyarı→vuruş süresi aynı. Kurt titreme eşiği (≤0,075) ile ölçülen (0,07) arası pay dar.

**Deneme:** `tsc --noEmit` + `npm run build` geçti; `npm run deneme` 25/25, iki tur (son kod: 90 sn ve 93 sn). GitHub dal denemesi (deneme.yml): #4 (695dbbe) ve #5 (55a6e44) yeşil.

**Görseller (`11-gorseller/`):** `once-yagmaci.png`, `sonra-yagmaci.png`, `once-kurt.png`, `sonra-kurt.png` (874×402, hareket hâlinde); `kafa-yagmaci.png`, `kafa-kurt.png` (E.7 yakın çekim: aynı klip fazında baş −69°/0°/+69°, kılıç eli yakın).

**Uzman onayları**
- savaş-tasarımcısı: ONAY (engelleyici yok). Adım 8: uyarı→vuruş ve savuşturma penceresi aynı. Küçük: kalkanlı `donus` ayarı kullanılmıyor (yoruma yazıldı); telefonda "yapışkan" gelirse yağmacı ivmesi 8→10 düşünülebilir; sarsılma frenini telefonda gözle.
- rig-animasyon: Adım 3 ve 6 ONAY. E.7 ilk denetim RET'ti (kurt karesi farklı klip fazındaydı; yağmacıda gövde payı kılıcı fazla döndürüyordu). Aynı fazla yeniden üretildi, gövde sınırı daraltıldı → kurt ONAY, yağmacı ONAY. Küçük: duruşta gövde sınırı istenirse ±20°'ye inebilir; yakın çekim kavrama "makul" düzeyde.
- testci: iki yerel tur 25/25 (madde 1 derleme dahil), madde 24 ve 25 geçti; CI #5 başarılı. Not: kurt koşu klibi hızı ölçülmüyor (ölçüm yalnız yağmacı klibini okur); iPhone elle denemesi yok.

**Açık kalanlar / ana sayfaya sorulacak**
- Kurt ve kalkanlının çapraz geçişi `Karistirici` sınıfında (`bozkirModel.ts`, kartın izin listesi dışında): üstel geçiş kaldı, 0,2 sn doğrusala çekilmedi. Ana sayfaya sorulacak.
- Savaş tasarımcısının "uyarının ilk 0,25 sn'sinden sonra yön kilidi" önerisi uygulanmadı (`savunma.coz` yön denetimini etkileyebilir); ayrı kart önerildi. Ana sayfaya sorulacak.
- Uzakçı (okçu/tüfekçi) modelleri izin dışı dosyalarda: kafa dönüşü ve klip hızı uyumu yok.
- Telefonda elle deneme: duruştan koşu hissi (0,33 sn), sarsılma freni, kafa dönüşü.
