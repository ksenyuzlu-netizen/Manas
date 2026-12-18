# Kart 21: Boz katır, üretim ve oyuna koyma (model sayfası; kredi tavanı 150)
Durum: bitti (iPhone denemesi ana sayfada: E.8)
Dal: claude/is-katir   (yayın dalına dokunulmaz, F.2)
Dayanak: Karar #109 (kullanıcı seçimleri), #108 (Sarı-Bel arenası), A.8 yapım hattı; hazırlık belgesi `docs/teknik/katir-hazirlik.md` (Kart 20, uzman onaylı)

Kart 20'nin planı uygulanır: önce katır modeli Meshy'de üretilir, sonra Sarı-Bel arenasında Malgun'un Aşama 2'sine katır hücumu konur.

## Kullanıcının seçtikleri (#109; değiştirilmez)
- Hayvan: **boz katır**, kürk **kül gri**. Binicisiz, Malgun binmez.
- Katır yalnız **Aşama 2'nin ikinci yarısında** çağrılır. Aşama 3'te ve deneme alanında katır yok.
- Hücum yolu **oyuncunun hizasında**, duvara paralel, duvardan 3–6,5 m.
- Katırı **oyuncu yere serer**: kısa yıkılış, kan yok, kaçmaz (#91).
- Katır yıkılınca **yalnız katır hücumları biter** (başka ödül yok).
- **Kredi tavanı 150.** Harcama 140'ı geçecekse durulur. Sonuç'a "ana sayfaya sorulacak" yazılır, üretim bekler.

## Ne yapılacak
1. **Üretim** (`docs/teknik/katir-hazirlik.md` §3 ve §4; sıra A.8):
   - ① ücretsiz GET: kütüphanede at/katır şahlanma, bekleme, ölüm klibi var mı;
   - ② konsept yan (§3 komutu), her denemede kare denetimi;
   - ③ konsept ön (image-to-image);
   - ④ teknik onay → multi-image-to-3d (bacak, boyun, kuyruk, kulak ayrık mı);
   - ⑤ remesh 6–8k üçgen;
   - ⑥ **ilk kapı:** dört ayaklı iskelet (`POST /openapi/v2/rigging`, quadruped) at gövdesine oturuyor mu (bacak, karın çekmesi, toynak kayması, kulak). Geçmezse klip alınmaz, Sonuç'a yazılır;
   - ⑦ klipler (yürü ve koşu iskeletle; bekle/şahlan/ölüm kütüphaneden ya da kodla, §4 tablosu);
   - ⑧ gltf-transform: 1024 doku, meshopt, `oyun/public/modeller/katir.glb`.
   - Her kredi harcamasından önce ve sonra bakiye GET ile okunur ve Sonuç'a kalem kalem yazılır.
   - Lisans satırı `assets/LISANSLAR.md`'ye (D.1).
2. **Görsel denetim (E.7):**
   - Görsel denetçi modeli gerçek katır fotoğrafıyla yan yana, en az 3 açıdan karşılaştırır: kulak, kuyruk, toynak, oran, koşum.
   - Yasaklar §3: tamga, desen, hilal, haç, bayrak, arma; büyük beyaz/kırmızı alan yok.
   - Engelleyici varsa düzeltilir (tavan içinde).
3. **Kod** (§2 dövüş tasarımı, savaş tasarımcısının sayıları):
   - Malgun Aşama 2'nin ikinci yarısında (can %66 altı) iki yaya saldırıdan sonra çağırır (ıslık ~0,6 sn).
   - Hücumlar arası ≥12 sn; Aşama 2'de en çok 4 hücum.
   - **Uyarı:**
     - katır şaha kalkar (1,4 sn);
     - kırmızı şerit önden arkaya dolar (uyarı 3,0 m, hasar alanı 2,4 m, son 0,4 sn parlama; E.2 kırmızı = kaçılır);
     - yön uyarının sonunda kilitlenir.
   - **Koşu:** 12 m/sn, hasar 25, savrulma yok. Şeritten ≥1,3 m yana çıkan kurtulur.
   - **Sonrası:**
     - 0,5 sn yavaşlama, 2 sn sendeleme (vurma penceresi; Malgun bu sürede saldırı başlatmaz);
     - sonra katır karşı uca yürür (arenada kalır, saldırmaz).
   - **Can ve ölüm:**
     - katırın canı 90; silah katıra işler;
     - ölünce yan yatar, çöker, yerde kalır;
     - Aşama 3'e geçişte canı kalsa da ürker ve çöker, arenadan çıkmaz.
   - **Çizgi ve Malgun:** çizgi oyuncunun duvardan uzaklığına göre 3–6,5 m; Malgun çağırırken şeritten ≥3 m uzakta durur (gerekirse çekilir).
   - **Kamera (sinematograf koşulları A ve B):**
     - uyarı başında kamera yaw'ı 0,6 sn'de duvar normaline döner;
     - uyarıda 0,5 sn'de 1,5 m geri ve hafif dik;
     - bitince 1 sn'de eski yerine döner.
   - **E.3:** Aşama 2'de saldıran Malgun + katır ≤2; ekranda ≤6.
   - **Okunurluk (sinematograf):** katır gri, duvar gri-mor; duvarı koyulaştırma ya da katıra kenar ışığı ve krem payı. Ölçülür.
   - **Kart 19 küçüğü:** Malgun silueti mor duvara karşı zayıf. Aynı düzeltmeyle birlikte ele alınır.
   - **Ses:** yeni ses yok. Var olan seslerden uygun olan (ör. derin ses) yer tutucu.
   - **B.7:** uyarlama notu. Destanda katırı Sırgak vurur; oyunda Malgun'un çağırdığı saldırgandır. 7.6a'ya değil, bu kartın Sonuç'una yazılır.
4. **Bütçe (E.1):**
   - arenada Parça 2+3 + katır ≤750 bin üçgen (beklenen ~714 bin, %95);
   - sığmazsa sırayla: katır 5k, uzak süs, Malgun LOD;
   - çizim çağrısı ≤1.000.

Kapsam dışı:
- Malgun'un binmesi
- Sırgak ara sahnesi
- yeni ses
- deneme alanındaki Malgun'da katır
- Malgun'un destandaki "ev gibi aybalta"sı (ayrı not)

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `oyun/src/katir.ts` (yeni)
- `oyun/src/katirModel.ts` (yeni)
- `oyun/src/malgun.ts` (deneme alanındaki davranış aynen kalır; katır yalnız Sarı-Bel arenasında)
- `oyun/src/oyuncu.ts` (kamera ve hedef listesi)
- `oyun/src/savas.ts`
- `oyun/src/uyariOklari.ts`
- `oyun/src/efektler.ts`
- `oyun/src/patronCubugu.ts`
- `oyun/src/main.ts`
- `oyun/src/bolumler/4-saribel/` (yalnız `oyun/src/bolumler/4-saribel/` altı; `oyun/src/bolumler/0-deneme/` DEĞİŞMEZ)
- `oyun/public/modeller/katir.glb` (yeni)
- `assets/LISANSLAR.md` (yalnız katır satırı)
- `oyun/deneme/deneme.mjs`
- `docs/kartlar/21-katir-uretim.md`
- `docs/kartlar/21-gorseller/`

## Geçerli kurallar
- A.4 Meshy: kredi yalnız bu kartta ve **toplam ≤150**. 140'ı geçecekse dur. API anahtarı yazılmaz; başlık "Authorization: Bearer proxy-injected".
- A.6 uzman denklemi; A.8 yapım hattı sırası; #67 bulgular "engelleyici"/"küçük".
- B.1 alay ve vahşet yok (kan yok, baş kopması yok); B.2, B.7, B.8; C.4 başka oyundan kopya yok; C.5 kutsal sembol yok; D.1–D.2 lisans (yalnız Meshy ücretli plan çıktısı).
- E.1 telefon sınırları (iki parça + katır birlikte); E.2 saldırı dili (kırmızı = kaçılır, her saldırı önceden okunur); E.3 ekranda ≤6, saldıran ≤2; E.6 klipler katıra özgü, Malgun'un klipleri Malgun'un iskeletinde; E.7 görsel denetçi gerçek fotoğrafla bakar.
- #30 Malgun'a son vuruş Almambet'in; #91 kaçan düşman yok; #104 (çizgi #109 ile değişti); #108; #109.
- **Deneme alanı ve var olan 67 deneme maddesi aynen geçer.** Deneme alanındaki Malgun maddeleri değişmez.
- Commit sonunda yalnız "Co-Authored-By: Claude <noreply@anthropic.com>"; model adı ve kişisel bilgi yazılmaz. Yalnız kendi dalına push.

## Okunacak belgeler (yalnız bunlar)
- bu kart
- `docs/teknik/katir-hazirlik.md` (tamamı: §2 dövüş, §3 görünüş ve konsept komutları, §4 üretim ve kredi)
- Kod gerektiği kadar (kurt modeli ve yüklemesi örnek: `oyun/src/kurtModel.ts`).

## Uzmanlar (A.6)
- `meshy-uzmani`: üretimi yürütür; kare denetimi; kredi defteri; tavan.
- `konsept-sanatcisi`: komut ince ayarı (gerekirse).
- `gorsel-denetci`: konsept ve model, gerçek katır fotoğrafıyla → ONAY/RET.
- `rig-animasyon`: iskelet oturması (ilk kapı), klipler, ayak kayması → ONAY/RET.
- `teknik-sanatci`: glb, bütçe ölçümü → ONAY/RET.
- `savas-tasarimcisi`: hücum, pencere, çağırma, E.3 → ONAY/RET.
- `sinematograf`: şerit okunurluğu (874×402, ≥30 px), kamera koşulları, katır/duvar/Malgun ayrışması → ONAY/RET.
- `kultur-danismani`: koşum ve süs yasakları, B.7 notu → ONAY/RET.
- `testci`: deneme seti 2 tur + GitHub dal denemesi.
- `kural-bekcisi`: sonda → ONAY/RET.

## Bitti sayılması için
- [x] Kredi defteri Sonuç'ta: kalem kalem harcama, başta ve sonda bakiye; toplam ≤150
- [x] `oyun/public/modeller/katir.glb` ve lisans satırı
- [x] Görsel denetçi ONAY (3 açı, gerçek fotoğrafla yan yana görüntü `docs/kartlar/21-gorseller/`)
- [x] Var olan 67 madde aynen geçiyor
- [x] Yeni deneme maddeleri:
  - (a) katır yalnız Sarı-Bel arenasında, Aşama 2'nin ikinci yarısında çağrılır; deneme alanında ve Aşama 3'te yok;
  - (b) uyarı süresi ve kırmızı şerit; şeritten yana çıkan oyuncu hasar almaz, şeritte kalan 25 hasar alır;
  - (c) koşu sonrası 2 sn vurma penceresi, bu sürede Malgun saldırı başlatmaz;
  - (d) katır 90 canla yere serilir, kalan hücumlar gelmez; arenadan çıkmaz;
  - (e) hücum çizgisi oyuncunun hizasında, duvardan 3–6,5 m; Malgun şeritle çakışmaz;
  - (f) ekranda ≤6, saldıran ≤2;
  - (g) ayak kayması ölçüsü (yürü ve koşu klip hızı) eşik içinde;
  - (h) bütçe: arenada çizim çağrısı ve üçgen Sonuç'ta (FPS iPhone'da ölçülmezse açık yazılır).
- [x] Dokunmatikle (tap, kaç düğmesi) denendi
- [x] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [x] `cd oyun && npm run deneme` 2 tur hepsi geçti; GitHub dal denemesi (deneme.yml) yeşil
- [x] 874×402 görüntüler `docs/kartlar/21-gorseller/`:
  - konsept yan ve ön
  - model 3 açı
  - uyarı (şerit)
  - koşu anı
  - vurma penceresi
  - katırın yıkılışı
  - katır, duvar ve Malgun aynı karede
- [x] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)

**Özet:** Boz katır Meshy'de üretildi (86 kr, tavan 150). `katir.glb` oyunda. Sarı-Bel arenasında Malgun, Aşama 2'nin ikinci yarısında katırı ıslıkla çağırıyor. Katır kırmızı şeritle uyarıyor, koşuyor, sendeliyor, sonra yere serilebiliyor. Deneme alanı ve var olan 67 madde değişmedi. Yeni maddeler 68–76 eklendi.

### Kredi defteri (bakiye her kalemden önce/sonra GET)
| # | Kalem | Kredi | Bakiye |
|---|---|---|---|
| 0 | Başlangıç; kütüphane taraması (GET, ücretsiz): at/katır şahlanma ve ölüm klibi **yok**; Horse-Idle01 (1155), Horse-Walk (1174), Horse-Sprint, Horse-Canter var | 0 | 527 |
| 1 | Konsept yan v1, text-to-image (§3 komutu) | 9 | 518 |
| 2 | Konsept ön v1, image-to-image | 9 | 509 |
| 3 | Konsept yan v2, image-to-image (görsel denetçi RET: görünen organ, bitişik ön bacak, sarkan dizgin) | 9 | 500 |
| 4 | Konsept ön v2, image-to-image | 9 | 491 |
| 5 | Konsept ön v3, çizgisiz (denetçi koşulu: dokuda kontur olmasın) | 9 | 482 |
| 6 | multi-image-to-3d (yan v2 + ön v3), remesh görev içinde, 8.000 üçgen | 30 | 452 |
| 7 | Dört ayaklı iskelet (`POST /openapi/v2/rigging`, quadruped; yürü + koşu dahil) | 5 | 447 |
| 8 | Kütüphane: Horse-Idle01 (1155) + Horse-Walk (1174), 2 × 3 | 6 | 441 |
| | **Toplam** | **86** | **441** |

Ayrı remesh ücreti alınmadı. Ölüm ve şahlanma kodla yapıldı (kütüphanede yok). Tavan aşılmadı (140'a hiç yaklaşılmadı).

### Üretim (A.8 sırası)
- ⑥ **İlk kapı geçti** (rig-animasyon ONAY): bacaklar doğru bükülüyor, karında çekme yok, kulak kemikli. Klipte kuyruk dümdüz kalkıktı; kodla bağlama duruşuna %80 sarkıtılıyor.
- Klipler (E.6, adlar yalnız katırda): `katir_yuru` (Horse-Walk), `katir_kos` (iskeletin koşusu), `katir_bekle` (Horse-Idle01). Şahlanma (gövde 52°, ön bacaklar katlı), sendeleme, ürkme ve yan yatış kodla.
- ⑧ gltf-transform: resample, doku 2048 → 1024 JPEG, meshopt → 444 KB. Göğüslükteki açık gri alan (büyük beyaz yasağı) önce %40 koyulaştırıldı, görsel denetçinin önerisiyle sonra eyer kayışı kahvesine boyandı (son hâl).
- Ölçek: omuz 2,6 m (kulak ucu ~4,0 m; Malgun 4,3 m).
- Lisans satırı `assets/LISANSLAR.md`'de (D.1).

### Kod
- `katir.ts` (yeni), durumlar: yok → geliş → uyarı (1,4 sn) → hücum (12 m/sn) → yavaşla (0,5 sn) → sendele (2 sn) → dönüş → bekle; ayrıca ürk ve yerde.
  - Can 90, silah işliyor. Hasar 25, savrulma yok.
  - Şerit: uyarı alanı 3,0 m, hasar alanı 2,4 m, önden arkaya doluyor, son 0,4 sn parlıyor.
  - Çizgi oyuncunun duvardan uzaklığı, 3–6,5 m. Uyarı boyunca 2 m/sn ile oyuncuyu izliyor, parlama başlayınca kilitleniyor.
  - Gövde boyunca, şerit ortasına 1,3 m'den yakın olan vuruluyor.
  - İlk çağrıda katır, oyuncudan uzak uçtan ve arenanın dışından giriyor. Çağrılmadan önce görünmüyor ve hedef olmuyor.
- `katirModel.ts` (yeni): yükleme, klip hızları, kuyruk, şahlanma, yan yatış.
- `malgun.ts`: Bu bölüm yalnız `katir` kancası bağlıysa çalışır; deneme alanında `null`, davranış aynı.
  - Çağrı koşulları:
    - Aşama 2'de, can %66'nın altındayken;
    - iki yaya saldırıdan sonra;
    - ıslık 0,6 sn sürer;
    - iki çağrı arasında en az 12 sn;
    - en çok 4 çağrı.
  - Katır etkinken (gelişten sendelemenin sonuna dek) Malgun yaklaşmaz ve saldırı başlatmaz.
  - Malgun şeridin 4,5 m güneyine ve oyuncunun 6 m yanına çekilir; şerit payı önceliklidir, yan pay arenaya sığdığı kadardır.
  - Aşama 3'e geçişte katır ürker ve çöker.
- `oyuncu.ts`: sinematograf koşulları A ve B uygulandı.
  - Yaw 0,6 sn'de duvar normaline döner.
  - Kamera 0,5 sn'de +1,5 m geri ve +0,05 rad dik olur; bitince 1 sn'de eski yerine döner.
  - Uyarıda odak katıra doğru en çok 3 m kayar. Malgun'a doğru olan patron kayması bu sırada söner.
- `bolumler/4-saribel/saribel.ts`: katırı kuruyor. `sahne.ts`: arena duvarı #7a7080 → #5e5666 (katır ve Malgun silueti duvardan ayrışıyor; Kart 19 küçüğü de çözüldü).
- Ses: yeni ses yok. Katırın uyarısında `derinSes`, Malgun'un ıslığında `seslenmeSesi` yer tutucu olarak çalıyor.

### B.7 uyarlama notu (kültür danışmanı düzeltmesiyle)
"Destanda Malgun boz katırına binemez; Sırgak, Narkesken'iyle katırı boynundan vurur, katırın başı kopar ve katır 'dağ yıkılır gibi' devrilir (Karalayev, cilt 1, L.61617–61652 civarı). Oyunda katır Malgun'un ıslıkla çağırdığı ayrı bir saldırgandır; onu oyuncu yere serer. Ölüm kısa ve onurlu bir yıkılıştır; kan ve baş kopması gösterilmez (destandan bilinçli sapma). Malgun'a son vuruş yine Almambet'indir (#30)." Narkesken'in kılıç olduğu doğrulanmadı ❓.

### Deneme
- `npx tsc --noEmit && npm run build`: geçti. Uyarı: index JS 1.065 kB, 800 kB sınırı aşılıyor; hata değil, önceden de vardı.
- `npm run deneme`, son kodla 2 tur: **76/76 ve 76/76** (930 sn, 1058 sn). Parmak izi iki turda aynı: `f37329939d32`.
  - Var olan 67 madde aynen geçiyor.
  - Daha önceki bir turda 73. madde düşmüştü: çizgi 6,5 m'deyken Malgun 4,44 m'de kalıyordu. Malgun'un çekilmesi ıslıkta başlatılarak düzeltildi.
- GitHub dal denemesi (deneme.yml, "Dal denemesi"):
  - koşu **#21 yeşil** (fcf32f3);
  - #19 düştü (73. madde, düzeltildi);
  - #20 yeni push gelince iptal edildi.
- Yeni maddeler (son tur):
  - 68: deneme alanındaki Malgun'da katır yok; hedef listesinde de yok.
  - 69: %66'nın üstünde 14 sn boyunca çağrı yok. %66'nın altında, iki yaya saldırıdan sonra ilk çağrı geldi. Aşama 3'e geçişte katır yere çöktü (arenada). Aşama 3'te ek çağrı yok.
  - 70: uyarı 1,40 sn. Şerit ekranda: hasar alanı 39 px, uyarı alanı 48 px. Şeritte kalan 25 hasar aldı; 1,4 m yanda duran 0; Kaçın'a dokunan (tap, yana adım) 0.
  - 71: pencere 2,00 sn; katıra 25 hasar işledi. Malgun pencere boyunca yalnız `bekle` durumundaydı.
  - 72: can 90; 12 dokunuşla yere serildi. Yan yattı, görünür kaldı, arenada. Sonra ek çağrı yok.
  - 73: çizgi oyuncuya göre 3,0 / 5,0 / 6,5 m. Malgun çizgiden en az 4,46 m (tolerans 0,05) ve oyuncudan ≥6 m yanda. Çekilme hızı en çok 1,61 m/sn (yürüme klibinin sınırı içinde).
  - 74: saldıran en çok 1 (sınır 2), arena düşmanı ekranda en çok 2 (sınır 6).
  - 75: koşu ve yürüyüşte klip hızıyla gerçek hız arasında sapma %0 (eşik ±%30). Koşu oynatma 0,40.
  - 76: arena + katır: 152 çağrı, 475.463 üçgen. Parça 2+3 + katır: 263–271 çağrı, ~684.300 üçgen.

Kartın (a)–(h) maddeleri: (a) = 68 (deneme alanı) + 69 (Sarı-Bel), (b) = 70, (c) = 71, (d) = 72, (e) = 73, (f) = 74, (g) = 75, (h) = 76.

Dokunmatik: vuruşlar ve Kaçın `tap` ile yapıldı (70, 71, 72). Yana adımla çıkan oyuncu hasar almadı.

Bütçe (E.1, madde 76, gölge dahil, her kare çizildi):
- arena + katır hücumda: 152 çağrı, 475.463 üçgen;
- Parça 2+3 (madde 67 noktaları, dört yön) + katır: 263–271 çağrı, ~684.300 üçgen (%91).
- Sınır 1.000 çağrı ve 750.000 üçgen; ikisi de içinde.
- **FPS iPhone'da ölçülmedi** (açık).

### Görseller (`docs/kartlar/21-gorseller/`)
- Konsept: yan v1, v2; ön v1, v2, v3. Kullanılan: yan v2 + ön v3.
- Model: `model-aci-1..3.png` (yakın), `model-ham-4aci.jpg`, `iskelet-yuru.jpg`, `iskelet-kos.jpg`.
- Gerçek katırla yan yana: `karsilastirma-gercek-katir.jpg`. Fotoğraflar:
  - Juancito: kamu malı;
  - Pack Mules Waiting (Kari Greer/USFS): ABD devlet eseri (PD-USGov); Commons'ta Flickr kaynağından CC BY 2.0 etiketi de var, atıf yazıldı;
  - atıflar görüntünün içinde.
- Oyun kareleri (874×402):
  - `oyun-uyari-serit.png`, `yakin-sahlanma.png` (uyarı ve şerit);
  - `oyun-kosu.png`, `yakin-kosu-kuyruk.png` (koşu anı);
  - `oyun-vurma-penceresi.png`;
  - `oyun-yikilis-1.png`, `oyun-yikilis-2.png` (yıkılış);
  - `oyun-katir-duvar-malgun.png`.

### Uzman onayları (A.6)
| Uzman | Karar | Not |
|---|---|---|
| meshy-uzmani | ONAY | Parametreler, remesh görev içinde, Horse-Idle alınsın. API çağrılarını iş sayfası bu uzman planıyla yaptı (kural bekçisi küçüğü: kart "meshy-uzmanı yürütür" diyor). |
| konsept-sanatcisi | ONAY (sonradan denetledi) | v2/v3 düzeltmelerini iş sayfası denetçi bulgusuyla yazdı; konsept sanatçısı komutları ve sonucu denetledi. Hayvan kalıbına ders: "no genitals", "no outlines", "same animal as the reference", ön bacaklar arası en az bir bacak genişliği, koşum gövdeye sıkı, ön görünüşte kuyruk arkada. |
| gorsel-denetci | konsept v1 RET → v2 KOŞULLU ONAY → model ONAY | Küçükler: şahlanma 52° (gerçekte 45–70°); göğüslük altında ~3×2 cm gri iz; eyer kaşı Batı tipi (Kırgız eyeri doğrulanmadı); çizgi ucunda gövde arkası çevre taşlarına taşıyor. |
| rig-animasyon | ilk kapı ONAY → son ONAY | Koşu oynatma sınırı 0,4–1,3. Küçükler: yıkılışta bacaklar düz ve katı; yavaşlamada bacak yavaş. |
| teknik-sanatci | KOŞULLU ONAY | Koşul olan en kalabalık ölçüm eklendi (madde 76, 684k). iPhone FPS ölçülmedi. `doubleSided` açık (küçük). |
| savas-tasarimcisi | KOŞULLU ONAY → ONAY | Çizgi parlamada kilitleniyor. Malgun önce yana çıkıyor. Şerit yavaşlamada da görünüyor. Gelişte ürkerse katır arenada çöküyor. |
| sinematograf | KOŞULLU ONAY ×2 → ONAY | Malgun 6 m yana çekiliyor, odak katıra kayıyor. Şerit 35/44 px (≥30). Küçük: Malgun boyu yüzünden şeridin bir ucunun önünde kalıyor; uyarıda katır sağ kenara yakın. |
| kultur-danismani | ONAY | Koşumda yasak işaret yok. B.7 notu düzeltildi. Küçük: eyer halkasında kayış kesişimi dik açılı değil. |
| testci | 2 tur + dal denemesi | İlk koda 2 tur: 75/76, 73. madde düştü; CI #19 da düştü. Düzeltmeden sonra iş sayfası 2 tur koşturdu: 76/76 ×2. CI #21 yeşil. |
| kural-bekcisi | ilk RET → yeniden denetimde RET (tek engel: #109) | Kapananlar: konsept sanatçısı atlanmıştı; Malgun'un ayak kayması; E.8 durum yazımı; yer tutucular; lisans ifadeleri. Kalan engel: #109 "Aşama 3'te katır yok" ile kartın "Aşama 3'e geçişte ürker ve çöker" maddesi çelişiyor görünüyor. Ana sayfa kararı gelince ONAY verecek. A.4 kalem kalem kredi onayı kaydı ana sayfaya. |

### Açık kalanlar / ana sayfaya sorulacak
1. **iPhone denemesi ve FPS** yapılmadı (55 kemik skinning + gölge). E.8'e göre "bitti" iPhone denemesiyle kesinleşir → ana sayfa.
2. **Çizgi ucu payı:** Katırın gövdesi 4,8 m. Çizgi ucunda (kiriş − 1 m) arkası alçak çevre taşlarına taşıyor. Çarpışma yok.
   - Kart "her uçta 1 m pay" diyor.
   - Gövdeyi içeri almak koşuyu ~2,4 m kısaltır (6,5 m çizgide ~17 m; savaş tasarımcısının alt sınırı 19,4 m).
   - → **ana sayfaya sorulacak.**
3. **Uyarı şeridi:** Zeminde büyük ve koyu kırmızı bir alan. Bu E.2'nin "kırmızı = kaçılır" dili. Görsel denetçi, B'deki "büyük kırmızı alan yok" yasağının modele mi şeride de mi uygulandığını sordu → **ana sayfaya sorulacak.**
4. **#109 "Aşama 3'te katır yok" (kural bekçisi engeli, yayından önce kapanmalı):**
   - Kart (Ne yapılacak §3) şunu istiyor: Aşama 3'e geçişte katır, canı kalsa da ürker ve çöker. Kod buna göre yazıldı.
   - Katır yerde kalır, saldırmaz, hedef değildir.
   - Kural bekçisi bunu #109 ile çelişki sayıyor.
   - Seçenekler: a) kart doğru (katır çöker, yerde görünür kalır); b) Aşama 3'te katır hiç görünmez.
   - → **ana sayfaya sorulacak.**
5. **Çağrı ile uyarı arası uzadı:** Kural bekçisinin RET'i üzerine Malgun'un ayak kayması düzeltildi.
   - Malgun yürüme klibinin üst sınırında (en çok 1,61 m/sn) ve gittiği yöne dönerek çekiliyor; çekilmeye ıslıkta başlıyor.
   - Katır, Malgun yolu açana dek çizgi ucunda bekliyor (en çok 6 sn).
   - Bu bekleme savaş tasarımcısına ayrıca sorulmadı → ana sayfa bilsin.
6. **Kredi onayı (A.4):** Harcamalar #109'daki 150 tavan onayına dayanıyor; kalem kalem kullanıcı onayı alınmadı.
7. **Otomatik hedef:** Katır `bekle`/`dönüş` durumlarında da hedef olabildiği için hedef kilidi Malgun'dan katıra kayabilir (savaş tasarımcısı küçüğü; denenmedi).
8. **Katır hep aynı uçtan koşuyor:** Dönüşte ilk uca geri dönüyor (küçük).
9. **İleride:** Eyer kaşı Batı tipi görünüyor. Kırgız eyerine çevrilmesi ileride düşünülebilir (görsel denetçi; Kırgız eyer biçimi kaynakla doğrulanmadı).
