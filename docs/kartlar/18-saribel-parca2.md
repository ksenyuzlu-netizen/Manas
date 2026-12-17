# Kart 18: Sarı-Bel Parça 2 (balbal düzlüğü, bakış noktası ara sahnesi, sırt geçidi), bloklarla
Durum: bitti
Dal: claude/is-saribel-2   (yayın dalına dokunulmaz, F.2)
Dayanak: Karar #104 (Sarı-Bel planı ve kullanıcı seçimleri), #105 (peşi bırakıp nöbete dönmek kaçış değil; K2'den doğuşta ölüler dirilmez), #106 (Kart 17 altyapısı); plan belgesi `docs/mekan/9.2-saribel-harita.md`

Sarı-Bel'in 3 kartından ikincisi. Kart 17 altyapıyı ve Parça 1'i (① çayır, ② rampa) kurdu. **Bu kart Parça 2'yi kurar:** ③ balbal düzlüğü, ④ bakış noktası ara sahnesi, ⑤ sırt geçidi. Parça 3 (⑥ kemik boğazı, ⑦ Malgun arenası, katır hücumu) Kart 19'da yapılır.

"Bloklarla": zemin, yol, kaya, ot, balbal ve uzak sur basit şekiller ve var olan dokulardır. Yeni model üretilmez, kredi harcanmaz. Düşmanlar oyundaki gerçek düşmanlardır.

## Ne yapılacak
1. **Parça 2 yükleme (altyapı Kart 17'de hazır):**
   - K2'ye varınca "Parça 2 yapımda" yazısı kalkar, Parça 2 yüklenir.
   - Bir anda en çok 2 parça kuralı geçerli: Parça 2 tamamen içerideyken Parça 1 bellekten atılır.
   - Geri dönen oyuncu yükleme görmez (sınır kayıt noktasının arkasında, plan §5).
   - Parça 2'nin sonunda, kemik boğazı girişinde "Parça 3 yapımda" yazısı çıkar (Kart 17'deki K2 yazısı gibi).
   - Parça atılırken ortak dokular bırakılmaz (Kart 17 notu).
2. **③ Balbal düzlüğü (~30 × 20 m, nefes alanı, düşmansız):**
   - 5 balbal tek sıra, düzlüğün kuzey kenarında, yüzleri doğuya (plan §2, §8).
   - Balbal biçimi: basit dikili taş, üstte baş biçimi. Kültür danışmanı biçimi onaylar.
   - Balballar **dokunulmaz süstür**: çarpışma var, üstüne çıkılmaz, kırılmaz, vurulmaz. Silah değince iz/kıvılcım çıkmaz.
   - Balballar yalnız **anma taşı**; düşman anlamı verilmez (plan §8).
   - K2 balbaldan ~16 m ayrı (K2'nin yeri Kart 17'de; gerekirse balbal sırası buna göre konur).
   - **Hiçbir düşman düzlüğe girmez:**
     - Düşmanlar balbal sırasına ≥30 m uzak.
     - Peşteki düşman düzlüğe girmeden peşi bırakıp nöbet yerine yürür (#105, Kart 17 bölge kuralı).
3. **④ Bakış noktası ve Beejin ara sahnesi (kullanıcı seçimi #104: rampa bitince kısa ara sahne):**
   - ~6 × 6 m çıkıntı, sırtın kenarında. Görüş çizgisi DKD.
   - Oyuncu çıkıntıya ilk girişinde kısa ara sahne oynar, ~6–8 sn:
     - kamera bakış noktasında +3 m yükselir, DKD'ye döner;
     - Beejin surları uzakta görünür;
     - geri döner.
   - Ara sahne sırasında:
     - düşmanlar donar, oyuncu denetimi kapalı;
     - ekrana dokununca atlanır (dokunmatikle);
     - kayda girer, bir kez oynar.
   - **Beejin uzak katmanı:**
     - tek düz resim, kodla çizilmiş sur silueti (blok; asıl görsel sonra);
     - kameraya bağlı katman ~200 m, `fog:false`, `depthWrite:false`;
     - ufuk çizgisinde, ekran yüksekliğinin ≤%25'i;
     - 3B model yok;
     - oyun sırasında da bakış noktasından görünür.
   - **Kural B.2:** sur silueti genel bir surlu şehirdir. Bugünkü bir halkın ya da ülkenin tanınır yapısı, bayrağı, sembolü olmaz (C.2). Kültür danışmanı onaylar.
   - Ara sahnede yazı gerekirse yer tutucu kullanılır: "Beejin (yapımda)". Asıl söz ve seslendirme sonraya (manasçı sözü, Karar #18).
4. **Işık geçişi:**
   - Altyapı kurulur: renk ve sis değerleri 1,5–2 sn yumuşak geçiş (lerp); ani kesme yok (plan §6).
   - Bu kartta geçiş bakış noktasında 4a → 4b. 4b sinematografın sayısıdır: aynı bulutlu hava, uzağa doğru hafif açılma.
   - ⑤ sırt geçidi 4a kalır. 4c (arena) Kart 19'da.
5. **⑤ Sırt geçidi (~55 × 30 m), iki yol (kullanıcı seçimi #104):**
   - **Açık sırt yolu** (~55 m):
     - 2 gözcü devriye (yol üzerinde gidip gelir);
     - 1 tüfekçi kaya üstünde açık yolu kollar;
     - tüfekçi ve kayalar bakış noktasının görüş çizgisinden ≥6 m uzak;
     - gözcülerin görüşü dere yolunu görmez; iki yolun görüşü ayrı (plan §3).
   - **Otlu dere yolu** (~60 m, yol düğümlerinde ikinci kol):
     - 2 kurt rüzgâr altında; oyuncunun kokusu onlara gider (`kokuPayi`, 14 m);
     - yol otla ve kurtların rüzgâr yanından dolaşılarak geçilir;
     - rüzgâr yönü bu kısımda buna göre ayarlanır, ya da yerleşim rüzgâra göre yapılır. Savaş tasarımcısı seçer, Sonuç'a yazar.
   - Toplam 5 düşman (2 gözcü + 1 tüfekçi + 2 kurt). Ekranda ≤6, saldıran ≤2 (E.3).
   - İki yol kemik boğazı girişinde birleşir.
   - Grup bölgeleri, peşi bırakma ve nöbete dönme Kart 17'deki kurallarla.
6. **Gİ3:** dere yolunun doğu ucunda, kaya kovuğunda; yalnız dere yolundan ulaşılır. Bulununca yer tutucu yazı çıkar: "Destandan bir parça (yapımda)". Kayda girer. Asıl metin ayrı iş.
7. **Kart 17'den gelen notlar:**
   - (a) **Engelleyici (teknik sanatçı):** `gozcu.ts` yerel yürüyüşüne yol izleme ve zemin kancası; gözcü yoldan, yamaçtan düşmez.
   - (b) Uyarı sınırı (ALARM) mesafesi yükseltide 3B ölçülür.
   - (c) Sinematografın küçükleri:
     - kadraj yan ofseti ~15°, hedefte yan pay;
     - yol albedosu %10 koyu;
     - üstten gölge lekesi.
   - (d) Şüphe işaretinin yerden yüksekliği `supheOrtak.ts` işaret sınıfının içinde yapılır; `dusman.ts`/`kurt.ts`'teki ek satır kaldırılır.
   - (e) Okçu ve tüfekçi |Δy|>3 ve >10 m'de ateşi keser. Uzak ateşin keyfi kesilmediğine bakılır; yeni maddeyle denenir.
8. **Zamanlama (9.3):** savaş tasarımcısı belirler ve Sonuç'a yazar:
   - ⑤'te düşmanların uyanması;
   - iki yol arasında geçiş: açık yolda görülen oyuncu dereye kaçarsa ne olur;
   - tüfekçi ile gözcülerin aynı anda saldırmaması.

Kapsam dışı:
- Parça 3, Malgun, katır hücumu
- destan metinleri ve asıl Beejin görseli
- yeni model ya da klip
- ses (ara sahnede ses yok ya da var olan sesler)

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `oyun/src/bolumler/` (yalnız `oyun/src/bolumler/4-saribel/` altı ve `oyun/src/bolumler/zemin.ts`, `oyun/src/bolumler/bolum.ts`; `oyun/src/bolumler/0-deneme/` DEĞİŞMEZ)
- `oyun/src/main.ts`
- `oyun/src/sahne.ts`
- `oyun/src/oyuncu.ts`
- `oyun/src/carpisma.ts`
- `oyun/src/kayit.ts`
- `oyun/src/gosterge.ts`
- `oyun/src/hud.ts`
- `oyun/src/kontrol.ts` (yalnız ara sahnede denetimi kapatmak ve dokununca atlamak için)
- `oyun/src/efektler.ts` (yalnız yerden yükseklik)
- `oyun/src/supheOrtak.ts` (rüzgâr ve işaret yüksekliği)
- `oyun/src/dusman.ts`
- `oyun/src/kurt.ts`
- `oyun/src/kalkanli.ts`
- `oyun/src/uzakci.ts`
- `oyun/src/gozcu.ts`
- `oyun/src/savas.ts`
- `oyun/deneme/deneme.mjs`
- `docs/kartlar/18-saribel-parca2.md`
- `docs/kartlar/18-gorseller/`

## Geçerli kurallar
- A.6 uzman denklemi; A.8/#67 bulgular "engelleyici"/"küçük".
- E.1 telefon sınırları: ~1.000 çizim çağrısı, ~750 bin üçgen, 1024 px doku, ≥30 FPS. İki parça birlikte yüklüyken de geçerli.
- E.2 saldırı dili; E.3 ekranda ≤6 düşman, ≤2 saldıran (koşup geçerken de); E.4 rastgele ödül yok.
- B.1 Manas ile alay yok; B.2 düşmanlar ve uzak şehir bugünkü gerçek halk olarak gösterilmez; B.6 kutsal ya da anma yeri savaş alanı yapılmaz (balbal düzlüğü); B.7 uyarlama notu (Sarı-Bel'in gerçek yeri doğrulanmadı); C.2 devlet sembolü yok; C.5 kutsal sembol süs değil.
- #91 kaçan düşman yok (kurtlar #96 istisnası); #105 peşi bırakıp yürüyerek nöbete dönmek kaçış değil; K2'den doğuşta öldürülenler dirilmez.
- #93–#106 kazanımları bozulmaz.
- **Deneme alanı ve var olan 48 deneme maddesi aynen geçer.** En önemli koşul: başka iş bozulmaz.
- Commit ve belgede model adı ve kişisel bilgi yazılmaz. Yalnız kendi dalına push.

## Okunacak belgeler (yalnız bunlar)
- bu kart
- `docs/mekan/9.2-saribel-harita.md`: §1–§8, çizim `docs/mekan/9.2-gorseller/saribel-kusbakisi.png`
- `docs/kartlar/17-saribel-altyapi-parca1.md`: yalnız "Sonuç" bölümü (altyapının nasıl kurulduğu)
- Kod gerektiği kadar.

## Uzmanlar (A.6)
- `teknik-sanatci`:
  - işe başlamadan plan: parça değişimi, dere kolu yol düğümleri, gözcü kancası, uzak katman, ışık geçişi;
  - bütçe ölçümü (iki parça birlikte dahil);
  - sonda ONAY/RET.
- `savas-tasarimcisi`:
  - ⑤ iki yol, devriye, tüfekçi, rüzgâr altı kurtlar, uyanma ve geçiş;
  - balbal düzlüğüne düşman girmemesi;
  - ONAY/RET.
- `sinematograf`:
  - ara sahne çekimi, uzak katman, 4a → 4b geçişi, sırtta kamera, Kart 17 küçükleri;
  - 874×402 görüntülerle ONAY/RET.
- `kultur-danismani`:
  - balbal biçimi ve dizilişi (anma taşı, saygı);
  - Beejin sur silueti (B.2, C.2);
  - ONAY/RET.
- `testci`: deneme seti 2 tur + GitHub dal denemesi.
- `kural-bekcisi`: sonda kesin kurallarla karşılaştırma → ONAY/RET.

## Bitti sayılması için
- [x] Var olan 48 madde aynen geçiyor (deneme alanı ve Parça 1 değişmedi)
- [x] Yeni deneme maddeleri (Sarı-Bel Parça 2):
  - (a) K2'de Parça 2 yüklenir, sonra Parça 1 atılır; bir anda ≤2 parça;
  - (b) ara sahne ilk girişte oynar, dokununca atlanır (tap), ikinci girişte oynamaz, kayıttan sonra da oynamaz;
  - (c) oyuncu K2'den kemik boğazı girişine iki yoldan da yürüyerek varır (otomatik yürüyüş, zeminY'de kalır, düşmez);
  - (d) gözcüler ve kurtlar yolda kalır, yamaçtan düşmez;
  - (e) balbal düzlüğüne hiçbir düşman girmez (peşte bile), balbal vurulmaz ve üstüne çıkılmaz;
  - (f) ekranda ≤6 düşman, ≤2 saldıran (koşup geçme dahil);
  - (g) dere yolunda rüzgâr altındaki kurtlar kokuyu alır; otla ve rüzgâr yanından geçiş mümkün;
  - (h) Gİ3 yalnız dere yolundan bulunur;
  - (i) okçu ve tüfekçi |Δy|>3 ve >10 m'de ateş etmez;
  - (j) bütçe: Parça 2 tek başına ve Parça 1+2 birlikte; çizim çağrısı ve üçgen sayıları Sonuç'ta. FPS iPhone'da ölçülmezse açık yazılır.
- [x] Ara sahne ve bölüm geçişleri dokunmatikle (tap) denendi
- [x] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [x] `cd oyun && npm run deneme` 2 tur hepsi geçti; GitHub dal denemesi (deneme.yml) yeşil
- [x] 874×402 görüntüler `docs/kartlar/18-gorseller/`:
  - K2 ve balbal düzlüğü
  - balbal yakın (3 açı)
  - ara sahnenin 3 karesi (başı, Beejin görünüşü, dönüş)
  - açık sırt yolu (devriye ve tüfekçi)
  - dere yolu (kurtlar, ot)
  - Gİ3
  - iki yolun birleştiği yer ("Parça 3 yapımda")
  - yukarıdan bakış
- [x] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)

### Ne yapıldı
- **Parça değişimi** (`4-saribel/parca.ts`, `saribel.ts` `parcaDuzen`): Parça 1 ve Parça 2 artık ayrı `THREE.Group`; kurulum adım adım (her kare bir adım, doğuşta hemen). Parça 2, K2'ye yaklaşınca kurulur ve düşmanları o an bir kez yaratılır (K1'deki 10 düşman ve Kart 17 maddeleri değişmedi). Oyuncu x > 90'a geçince (Parça 2 tamamen içeride) Parça 1 atılır (dispose; Parça 1 düşmanları sahneden çıkar), geri dönerken x < 73'te (K2'ye ~25 m) yeniden kurulur; sınırlar K2 kayıt noktasının arkasında. Bir anda en çok 2 parça. Ortak kaynaklar (`userData.ortak`: doku, ot ve kaya geometrisi/malzemesi, kaya modeli önbelleği) bırakılmaz. K2 yazısı artık yalnız "Kayıt: K2"; kemik boğazı girişinde "Kemik boğazı · Parça 3 yapımda".
- **Harita** (`harita.ts`; x doğu, z güney): ③ balbal düzlüğü x 58–88, z −54…−34, y 24; 5 balbal tek sıra kuzey kenarda (z ≈ −51, x 70–84), yüzleri doğuya. ④ bakış çıkıntısı x 84–90, z −60…−53, görüş çizgisi DKD. ⑤ açık sırt yolu (bakış noktası → (100,−52) → (122,−54) → J(142,−48); y 24–25,5; ~58 m) ve otlu dere yolu (çatal F (88,−40) → (100,−29) → (114,−27) → (130,−30) → J; y 20; ~65 m), otlu dere düzlüğü x 100–128, z −35…−18. İki yol kemik boğazı girişinde (x 140–148, z −52…−42) birleşir. Yol düğümleri üç çizgi (Parça 1 YOL aynen; K2→sırt, K2→dere); çizgi yürüyenin yerine göre seçilir. Zemin ağı x −70…240, z −140…70; 0,5 m ön hesaplı ızgara yalnız x −70…160, z −80…70. Sırtın kuzeyi (bakış noktasının DKD'si) vadiye iner.
- **Balballar** (kültür danışmanı): dikili taş + boyun çentiği + yuvarlak baş; yüzde yalnız iki göz oyuğu ve kaş çizgisi; el, kap, silah, bıyık, yazı, tamga yok; 3'ü dikey, 2'si ~3° eğik; tek birleştirilmiş ağ. Çarpışmalı (üstüne çıkılmaz), savaş hedefi değil (vurulmaz, kıvılcım yok).
- **Balbal düzlüğü koruması** (savaş tasarımcısı): düzlük + 2 m ve bakış çıkıntısı "korunak": oyuncu buradayken hiçbir düşman algılamaz; peştekiler mesafe ne olursa olsun bırakıp yürüyerek nöbete döner (#105; kalkanlıya `don`, uzakçıya ve gözcüye `nobeteDon` eklendi); düşman korunağa giremez (içine düşen dışarı itilir); ok/mermi korunağa girince söner.
- **④ Ara sahne** (`araSahne.ts`, sinematografın çekimi, 7,0 sn): a) 0–1,2 sn oyuncu kamerasından bakış noktasının 4,5 m gerisine, +3 m yükselme; b) 1,2–3,2 sn DKD'ye dönüş, bakış 8 → 60 m, fov 55 → 48; c) 3,2–5,2 sn Beejin'de bekleme, yer tutucu "Beejin (yapımda)"; d) 5,2–7,0 sn oyuncu kamerasına dönüş. Düşmanlar donar, denetim kapalı (`kontrol.ts` ekranı örten katman); dokununca 0,4 sn'de yumuşakça atlanır. Kayda girer (`kayit.saribel.gorulen`), bir kez oynar.
- **Beejin uzak katmanı** (`sahne.ts`): kodla çizilmiş genel surlu şehir (düz sur, mazgal, kare burçlar, karemsi süssüz kapı kulesi, düz çatı; bayrak/sembol yok); kameraya bağlı düzlem 220 × 40 m, 200 m DKD, `fog:false`, `depthWrite:false`, ekranın ≈%15–22'si; Parça 2 yüklüyken oyunda da görünür. Uzak dağlar Parça 2'ye doğru kamerayla kayar (Parça 1'de yerinde); DKD dilimi Parça 2'de alçalıp vadinin altına gömülür.
- **Işık geçişi**: 4a ↔ 4b 1,8 sn yumuşak (easeInOutSine); x ≥ 84'te (bakış noktası) 4b, x < 78'de 4a. 4b (sinematograf): arka/sis 0xc4ced6, sis 40–150 m, hemisfer üst 0xd6dee6 1,3, güneş 1,6. ⑤ ve kemik boğazı girişi 4b'de kalır (kart "⑤ 4a kalır" diyordu; sinematograf ⑤'i 4b'de tuttu, ana sayfaya sorulacak).
- **⑤ Düşmanlar** (5): 2 gözcü devriye sırtta (G1 (115,−53,6)↔(123,−53,8), G2 (127,−52,8)↔(137,−49,8)), tüfekçi sırtın güney yanında kaya üstünde ((118,−45), y 28, yoldan +2,7 m, çapalı; arkadan dar rampayla çıkılır; iki atış arası ≥4 sn), dere kurtları ayrı sürü (önder (114,−19), kurt (119,−20,5); kutu x 98–134, z −37…−16; #96 kaçışı kutuda). Rüzgâr düzlükte x 62 → 86 arası KD→GB'den doğuya döner: dere kurtları oyuncunun rüzgâr altında.
- **Gİ3**: dere düzlüğünün doğu ucunda kaya kovuğu (133,5; −21), yalnız dereden dar patikayla; "Destandan bir parça (yapımda)", kayda girer.
- **Kart 17 notları**: (a) gözcü yerel yürüyüşüne yol izleme (0,5 sn histerezis) ve zemin kancası; bölüm algısı (`algiUzak`: uyku/bölge kapısı, |Δy| > 4); son görülen yer yamaçtaysa 1,5 sn yaklaşamazsa orada arar. (b) ALARM mesafeleri zaten `Vector3.distanceTo` (3B); değişiklik gerekmedi. (c) kadraj yan ofseti: Sarı-Bel'de keşifte odak 1,3 m sağda (≈16°); yol albedosu 0xe6e6e6 (%10 koyu); karakter altında yumuşak gölge lekesi (tek çizim çağrısı). (d) şüphe işaretinin yerden yüksekliği `supheOrtak.ts` işaret sınıfında; `dusman.ts`/`kurt.ts`'teki ek satır kaldırıldı. (e) okçu ve tüfekçi |Δy| > 3 ve > 10 m'de nişana başlamaz (karar nişan başında; histerezis: 2,5'in altına inince yeniden); nişan çizgisi yükseltide yerde.
- Deneme alanı ve Parça 1 içeriği değişmedi (`0-deneme/` dokunulmadı).

### Zamanlama (9.3) kararları (savaş tasarımcısı)
1. **Uyanma**: zamanlayıcı yok; hepsi boşta; uyanma oyuncunun kendi bölge dikdörtgenine girişidir (açık yol x 94–140, z −64…−44; dere x 96–132, z −36…−17). Çatal F ve kemik boğazı girişi iki bölgenin de dışında. Gözcü saldırmaz, boru çalar (1,5 sn hazırlık); boru yalnız açık yoldaki tüfekçiyi uyandırır, ilk atışı +1 sn gecikir; kurtlar duymaz.
2. **Açık yolda görülüp dereye kaçış**: oyuncu bölge dışına çıkınca 10 m ötesindeki peştekiler bırakır, yürüyerek nöbete döner, 3 sn kilit (Kart 17 kuralı). İki yol arasında ~20 m yatay ve ≥4,5 m dikey fark: ALGI_DIKEY (4 m) ve ateş kesme nedeniyle gruplar birbirinin yolunu görmez/vurmaz.
3. **Tüfekçi ile gözcüler**: gözcü saldırmaz; tüfekçi ortak saldırı hakkını alır, iki atış arası ≥4 sn. Ölçülen: sırtta dövüşte, derede koşuda ve dere ↔ sırt geçişinde saldıran en çok 1.
- **Rüzgâr**: seçenek A (savaş tasarımcısı): rüzgâr yerel döner (B seçeneğinde 10 m yanalda bile koku gidiyordu, geçilemiyordu).

### Deneme ve ölçüm
- `npx tsc --noEmit && npm run build`: geçti.
- `npm run deneme`: son kodla **2 tur 58/58** (48 eski + 10 yeni), iki turda aynı parmak izi a2f0f1f224e8; ilk 40 madde iki turda birebir aynı.
- Yeni maddeler: 49 (a) parça yükleme: K2'de Parça 2 yüklü, düşman 15 (10+5); 5 at/kur döngüsünde en çok 2 parça, geometri 165→165, doku 54→54 (sızıntı yok); 50 (b) ara sahne ilk girişte oynar, 1,5 sn'de gözcü ve oyuncu 0,000 m kıpırdar (donuk), ekrana CDP dokunuşuyla (tap) atlanır, ikinci girişte, K2 doğuşundan sonra ve sayfa yeniden açılınca (kayıttan) oynamaz; 51 (c) K2 → kemik boğazı açık sırttan ~19 sn, dereden ~28 sn, yerden 0,000 m, alan dışı 0, takılma 0; 52 (d) gözcüler (yamaçtaki yeri arama dahil) ve kurtlar 30 sn: alan dışı 0, yerden 0,000 m; 53 (e) nöbet/devriye yerleri balbala ≥31,1 m, düzlüğe giren düşman 0 kare (R3 kalkanlı peşte, dere kurtları peşte, gözcü düzlükteki yeri ararken), balbalda kıvılcım 0 ve hedef 0, balbala itilen oyuncu merkezden 0,75 m ve yerde; 54 (f) E.3: sırt dövüş ekranda 5 / saldıran 1, dere koşu 4 / 1, dere ↔ sırt geçişi 5 / 1, peşte ≤2; 55 (g) otta eğik, rüzgâr üstünde 11,7 m: kurtlar fark eder; kuzey kenardan otla geçiş: fark etmezler; 56 (h) dere düzlüğü kapalıyken Gİ3'ten yalnız 6 m² ulaşılır (sırta yol yok), dereden yürüyerek bulunur, pırıltı gizlenir ve Parça 2 yeniden kurulunca gizli kalır; 57 (i) ateş kesme tablosu doğru; tüfekçi dereden (Δy 8) nişan almaz, sırttan (~12 m, Δy ≈ 2,7) alır (uzak ateşin keyfi kesilmedi); 58 (j) bütçe.
- **Bütçe (swiftshader, 874×402, gölge geçişi dahil):** Parça 1+2 birlikte en çok 192 çizim çağrısı, 568.332 üçgen; Parça 2 tek başına en çok 123 çağrı, 370.364 üçgen (E.1: ≤1.000, ≤750 bin). **FPS iPhone'da ölçülmedi** (yazılımsal çizimde anlamsız; ızgara kurulum süresi de iPhone'da ölçülmedi).
- GitHub dal denemesi (deneme.yml): koşu **#16 yeşil** (#15 yeni push yüzünden iptal edildi).
- Görüntüler `docs/kartlar/18-gorseller/`: 01 K2 ve balbal düzlüğü, 02–04 balbal yakın (3 açı), 05–07 ara sahne (yükselme, Beejin, dönüş), 08 açık sırt (gözcü, tüfekçi), 09 ve 09b dere (ot, kurtlar), 10 ve 10b Gİ3, 11 birleşme ("Parça 3 yapımda"), 12 yukarıdan. Son kodla çekildi.

### Uzman onayları (A.6)
| Uzman | Karar | Bulgular ve yapılan |
|---|---|---|
| teknik sanatçı | Plan: KOŞULLU ONAY → son: KOŞULLU ONAY → engelleyici düzeltildi | Plan koşulları (çizgi ipucu, dikey ayrım ≥5 m, Parça 2 düşmanları bir kez, Beejin depthTest açık, dağlar yalnız Parça 2'ye doğru kayar, ızgara süresi): uygulandı (ızgara süresi iPhone'da ölçülmedi). Son denetim engelleyicisi: pırıltı kaydı kuyruğa girmiyordu → `parca.ts` sırası düzeltildi, deneme 56'ya eklendi. Küçükler: çizgi seçiminde sınır histerezisi yok; gömülen dağın SINIR ötesi; ızgara süresi ölçümü |
| savaş tasarımcısı | Plan: KOŞULLU ONAY → son: **ONAY** | Rüzgâr A, yerleşim, bölgeler, korunak eksikleri (x ≤ 55 itme, ok söner, nişan kesilir, kalkanlı bırakır), zamanlama: uygulandı. Sapmalar onaylandı (tüfekçi kayası güneyde, yükseklikler, K2–balbal ~28 m). Küçükler: belge notu (kaya–dere 8 m yatay/8 m dikey), çatal F'de Δy 4 eşikte, tüfekçi rampası telefonda denensin |
| sinematograf | Plan: KOŞULLU ONAY → son: KOŞULLU ONAY | Sayıları uygulandı; sapmalar: Beejin depthTest açık (teknik), DKD dağları gömülür, sırtta kamUzak 3,6 uygulanmadı. Küçükler (Kart 19'a): 05'te soldaki dağ dilimi açık gri kırık gibi; 08'de uzak gözcü/tüfekçi küçük (sırtta kamUzak 3,6 önerisi); yol rengi pembe-kahve okunuyor; yazı kontrastı düşük; balbal gövdesi düz kutu. "Üstten gölge lekesi"nin anlamı ana sayfaya sorulacak |
| kültür danışmanı | Plan: KOŞULLU ONAY → son: KOŞULLU ONAY | Balbal ve sur koşulları sağlandı. Koşullar: B.7 notu (aşağıda) ve "Beejin (yapımda)" yer tutucusu açık iş; K2 kayıt işaretindeki kırmızı keçe bayrak (Kart 17'den) bir kez bakılsın |
| kural bekçisi | 1. tur: RET (gözcü devriyesi balbala ~16 m, kart ≥30 m) → düzeltildi | Gözcü devriyesi x ≥ 115'e alındı, deneme 53 ≥30 m şartı ekledi (en az 31,1 m). Uygun: dosya kapsamı, B.2/C.2, B.6/#105, ara sahne, E.3, #96, model adı/kişisel bilgi yok. Yeniden denetim: ana sayfaya |
| testçi | Deneme setini iş sayfası koştu (2 tur) | 2 tur 58/58 (parmak izi a2f0f1f224e8); GitHub dal denemesi #16 yeşil |

**B.7 uyarlama notu (kültür danışmanı metni):** Balbal sırasının yönü ve yeri uyarlamadır. Beejin görüntüsü destansı bir tasarımdır, gerçek bir şehrin (Pekin) tasviri değildir. Sarı-Bel'in gerçek yeri doğrulanmadı.

### Açık kalanlar / ana sayfaya sorulacaklar
- **K2–balbal ~28 m** (kart ~16 m): R3'e ≥30 m kuralı balbal sırasını x ≥ 70'e zorluyor; savaş tasarımcısı onayladı, kart güncellenmeli.
- **⑤ ışığı**: kart "⑤ 4a kalır" diyor; sinematograf 4b'yi ⑤ ve kemik boğazında tuttu (x < 78'de 4a). Ana sayfaya sorulacak.
- "Üstten gölge lekesi"nin anlamı (sinematograf karakter altı yumuşak daire olarak yorumladı): ana sayfaya sorulacak.
- K2 kayıt işaretinin kırmızı keçe bayrağı (Kart 17): kültür danışmanı C.2 için bir kez baksın.
- Kural bekçisinin düzeltme sonrası yeniden denetimi yapılmadı (ana sayfa).
- Yer tutucular: "Beejin (yapımda)", "Destandan bir parça (yapımda)", "Parça 3 yapımda", Beejin silueti (asıl görsel sonra).
- iPhone'da FPS (iki parça birlikte ≥30) ve ızgara kurulum süresi; tüfekçi rampası telefonda tırmanılıyor mu.
- Sinematograf küçükleri Kart 19'a (yukarıda); teknik küçükler (çizgi sınır histerezisi, gömülen dağ).
