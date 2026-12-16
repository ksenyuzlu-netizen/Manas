# Kart 17: Bölüm altyapısı + Sarı-Bel Parça 1 (çayır ve kıvrımlı rampa), bloklarla
Durum: geri döndü (ana sayfa: E.3 koşup geçme, K2 doğuş denemesi, #105)
Dal: claude/is-saribel-1   (yayın dalına dokunulmaz, F.2)
Dayanak: Karar #88 (her bölüm kendi kod klasöründe), #104 (Sarı-Bel planı ve kullanıcı seçimleri), plan belgesi `docs/mekan/9.2-saribel-harita.md`

Aşama 9.3–9.4'ün ilk adımı. Sarı-Bel 3 karta bölündü: **Kart 17** altyapı + Parça 1 (① çayır, ② rampa); Kart 18 Parça 2 (③ balbal düzlüğü, ④ bakış noktası ara sahnesi, ⑤ sırt geçidi); Kart 19 Parça 3 (⑥ kemik boğazı, ⑦ Malgun arenası, katır hücumu). Bu kart yalnız kendi kısmını yapar.

"Bloklarla" demek: zemin, yol, kaya, ot öbekleri basit şekiller ve var olan dokular (Sarı-Bel doku setleri, 4 kaya modeli, gökyüzü); yeni model üretilmez, kredi harcanmaz. Düşmanlar oyundaki gerçek düşmanlardır.

## Ne yapılacak
1. **Bölüm altyapısı:**
   - Bölüm tanım yapısı: zemin, yükselti, yol düğümleri, engeller, düşman yerleşimi, kayıt noktaları, gizli yerler, ışık/sis, parça sınırları. Her bölüm `oyun/src/bolumler/<N-ad>/` altında.
   - Bugünkü deneme alanı **"Deneme alanı"** bölümü olarak aynen kalır; davranışı, düşmanları ve deneme setinin 40 maddesi DEĞİŞMEZ. Deneme seti varsayılan olarak deneme alanında koşar.
   - Bölüm seçimi: açılışta (zorluk sorusunun yanında ya da göstergede) "Deneme alanı / Sarı-Bel (yapımda)" seçeneği; dokunmatikle çalışır. Geliştirme için adres parametresi de olur (ör. `?bolum=saribel`).
2. **Yükselti (`zeminY(x, z)`):** oyuncu, düşmanlar, kamera, ok/kurşun yolu, efektler ve gölgeler yerde durur. Deneme alanında `zeminY` = 0 (değişiklik yok). Rampada eğim ~11°, her kıvrım +8 m.
3. **Yol düğümleri:** elle yazılmış yol çizgisi; düşmanlar takip ederken yolun dışına (uçurum, yamaç) düşmez, kıvrımlarda takılmaz. Navmesh yok (#104, teknik sanatçı kararı).
4. **Parça yükleme:** Parça 1 yüklenir; Parça 2 sınırı K2'nin arkasında (bu kartta K2'ye varınca "Parça 2 yapımda" yazısı yeter). Bir anda en çok 2 parça kuralı altyapıda hazır.
5. **Parça 1 içeriği** (plan §1–§5): ① çayır ~70 × 45 m, 3 ot öbeği (gizlenme otu, var olan ot), 3 kaya, 2 kurt + önder, rüzgâr KD → GB (Kart 14 rüzgârı bu bölümde bu yönde); ② rampa 3 kıvrım × ~40 m, yol eni ~5 m, kıvrım dönüşleri 8–10 m, kaya siperleri (≤1,2 m, yol kenarından ≥3 m); R1 2 yağmacı, R2 2 yağmacı + 1 okçu (üst sette), R3 1 kalkanlı + 1 okçu; K1 başta, K2 rampa sonunda (balbal düzlüğü girişi; balballar bu kartta YOK, Kart 18). Gİ1 (çayır batı kenarı, kaya arkası) ve Gİ2 (1. kıvrımın altı): bulununca **yer tutucu** yazı "Destandan bir parça (yapımda)"; asıl metin ayrı iş (kültür danışmanı + kullanıcı onayı).
6. **Işık ve hava (plan §6):** 4a geç yaz, bulutlu, yumuşak gölge; sis ~0xb8c4cc, 25–90 m; kuzey yamaçlarda kar lekeleri. Sayılar sinematografın.
7. **Zamanlama (9.3):** düşmanlar baştan yerinde mi, oyuncu yaklaşınca mı uyanır; R2 ve R3 aynı anda saldırmaz (E.3). Savaş tasarımcısı belirler, belgeye (bu kartın Sonuç'una) yazılır.

Kapsam dışı: Parça 2 ve 3, balballar, ara sahne, Malgun, destan metinleri, yeni model/klip, ses.

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `oyun/src/bolumler/` (yeni klasör; `oyun/src/bolumler/0-deneme/` ve `oyun/src/bolumler/4-saribel/` altı)
- `oyun/src/main.ts`
- `oyun/src/sahne.ts`
- `oyun/src/oyuncu.ts`
- `oyun/src/carpisma.ts`
- `oyun/src/kayit.ts`
- `oyun/src/gosterge.ts`
- `oyun/src/hud.ts`
- `oyun/src/zorluk.ts` (yalnız bölüm seçimini açılış sorusuna eklemek için)
- `oyun/src/ayarlar.ts`
- `oyun/src/efektler.ts` (yalnız yerden yükseklik)
- `oyun/src/supheOrtak.ts` (yalnız rüzgâr yönünün bölümden gelmesi)
- `oyun/src/dusman.ts`
- `oyun/src/kurt.ts`
- `oyun/src/kalkanli.ts`
- `oyun/src/uzakci.ts`
- `oyun/src/gozcu.ts`
- `oyun/src/almambet.ts`
- `oyun/src/savas.ts`
- `oyun/deneme/deneme.mjs`
- `docs/kartlar/17-saribel-altyapi-parca1.md`
- `docs/kartlar/17-gorseller/`

## Geçerli kurallar
- A.6 uzman denklemi; A.8/#67 bulgular "engelleyici"/"küçük".
- E.1 telefon sınırları (~1.000 çizim çağrısı, ~750 bin üçgen, 1024 px doku, ≥30 FPS); E.2 saldırı dili; E.3 ekranda ≤6 düşman, ≤2 saldıran; E.4 rastgele ödül yok.
- B.6 kutsal yer savaş alanı yapılmaz; B.7 uyarlama notu (Sarı-Bel'in gerçek yeri doğrulanmadı).
- #91 kaçan düşman yok (kurtlar #96 istisnası). #93–#103 kazanımları bozulmaz.
- **Deneme alanı ve 40 deneme maddesi aynen geçer** (en önemli koşul: başka iş bozulmaz).
- Commit ve belgede model adı ve kişisel bilgi yazılmaz. Yalnız kendi dalına push.

## Okunacak belgeler (yalnız bunlar)
- bu kart; `docs/mekan/9.2-saribel-harita.md` (§1–§7, çizim `docs/mekan/9.2-gorseller/saribel-kusbakisi.png`). Kod gerektiği kadar.

## Uzmanlar (A.6)
- `teknik-sanatci`: altyapı tasarımı (bölüm yapısı, zeminY, yol düğümleri, parça yükleme), bütçe ölçümü → işe başlamadan plan, sonda ONAY/RET.
- `savas-tasarimcisi`: Parça 1 dövüş alanları, düşman yerleşimi, uyanma zamanlaması, rampa kıvrımlarında dövüş → ONAY/RET.
- `sinematograf`: rampada kamera (yükseltide kapatan yamaç), ışık ve sis → 874×402 görüntülerle ONAY/RET.
- `testci`: deneme seti 2 tur + GitHub dal denemesi.
- `kural-bekcisi`: sonda kesin kurallarla karşılaştırma → ONAY/RET.

## Bitti sayılması için
- [x] Var olan 40 madde aynen geçiyor (deneme alanı değişmedi)
- [x] Yeni deneme maddeleri (Sarı-Bel): (a) bölüm yüklenir, K1'de başlanır; (b) oyuncu K1'den K2'ye yolu yürüyerek varır (otomatik yürüyüş, zeminY'de kalır, düşmez); (c) rampadaki düşmanlar yolda kalır, yamaçtan düşmez, kıvrımda takılmaz; (d) ekranda ≤6 düşman, ≤2 saldıran; (e) Parça 1'de çizim çağrısı, üçgen ve FPS bütçe içinde (sayılar Sonuç'ta; FPS iPhone'da ölçülmedi, açık)
- [x] Bölüm seçimi dokunmatikle çalışıyor (tap ile denendi)
- [x] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [x] `cd oyun && npm run deneme` 2 tur hepsi geçti; GitHub dal denemesi (deneme.yml) yeşil
- [x] 874×402 görüntüler `docs/kartlar/17-gorseller/`: K1 başlangıç, çayırda kurtlar, rampanın 3 kıvrımı (dövüş anı dahil), K2 varış, yukarıdan bakış
- [x] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)

### Ne yapıldı
- **Bölüm altyapısı** (`oyun/src/bolumler/`): `bolum.ts` (bölüm tipi; seçim: adres `?bolum=saribel` > saklanan seçim > deneme alanı; bir anda tek bölüm yüklü, değiştirince sayfa o bölümle yeniden açılır), `zemin.ts` (küresel kanca: `zeminY`, yürünebilir alan sınırı, yol izleme, uyku kapısı, yükseklik farkı algısı; **deneme alanında kanca yok**, davranış birebir aynı), `0-deneme/deneme.ts` (deneme alanının düşman yerleşimi Oyuncu kurucusundan aynı sırayla taşındı), `4-saribel/` (`harita.ts` yol düğümleri, alanlar, zeminY ızgarası; `sahne.ts`; `saribel.ts`; `parca.ts`).
- **Bölüm seçimi:** zorluk sorusunun üstünde "Bölüm: Deneme alanı / Sarı-Bel (yapımda)" düğmeleri ve gösterge panelinde "Bölüm (Kart 17)" bölümü; ikisi de dokunmatikle (tap) denendi.
- **Yükselti:** `zeminY` yürünebilir alanda şeklin yüksekliği, dışında kenar uzaklığıyla ağırlıklı karışım (kenarda sürekli); 0,5 m ön hesaplı ızgara, bilineer (teknik sanatçı). Oyuncu ve bütün düşmanlar `carpismaCoz` kancasıyla yere oturur ve alanda kalır (en yakın iç noktaya izdüşüm; kenar boyunca kayma korunur). İşaretler, çubuklar, ok yolu (çıkış/hedef yüksekliği, zemine çarpınca düşer), toz efektleri, rüzgâr tozu, gölge (güneş oyuncuyu y ile izler) ve kamera yerden ölçülür. Kamera: ışın boyunca zeminY örneklemesi (≤12 örnek), kamera ≥ zeminY+0,3, arkadaki yamaç eğimi +8°'nin altına inmeyen kamera eğimi; kayalar görünmez vekil ağla kamera engeli.
- **Yol düğümleri:** 12 düğümlü elle yazılmış çizgi. `Hareket.yuru` kancası: doğrudan gidiş alan dışına çıkıyorsa yol çizgisinde hedef yönünde 4 m ilerideki noktaya yönelir (0,5 sn histerezis; istenen yön tersine dönerse önbellek atılır); oyuncuya dönük gidişte hedef oyuncunun kendisidir. Navmesh yok.
- **Parça yükleme:** `ParcaYukleyici` en çok 2 parça (fazlası sahneden çıkar, geometri/doku bırakılır). K2'de "Kayıt: K2 · Parça 2 yapımda".
- **Parça 1 içeriği** (x doğu, z güney): çayır x −35…35, z 2…47; 3 uzun ot öbeği, 3 kaya (Gİ1 siperi dahil), sürü 3 (önder 11,5; kurtlar 7,3 ve 14,2), rüzgâr KD → GB (`ruzgarKoy(−π/4)`). Rampa: 3 kol × 40 m, eğim 11,3°, her kol +8 m, yol eni 5 m, kollar arası 12 m; kıvrım cepleri 10×17 m; kıvrımlarda 1,1 m kaya siperi. R1 kıvrım 1 cebinde 2 yağmacı; R2 kıvrım 2 cebinde 2 yağmacı + kol 3 başında okçu; R3 kol 3 sonunda kalkanlı + okçu. K1 (−28,36), K2 (48,−34, y 24). Gİ1 (−33,5, 12) kaya arkası, Gİ2 (56,−2) kıvrım 1'in altındaki sekide (dar patika); bulununca yer tutucu "Destandan bir parça (yapımda)", kayda girer.
- **Işık ve hava** (sinematograf): arka plan ve sis 0xb8c4cc 28–95 m; hemisfer 0xcfd8e0/0x5a4a34 1,2; güneş 0xfff0d8 1,5, kuzeybatıdan ~50°, gölge radius 4; ortam haritası goegap (PMREM) 0,35; kuzey yamaçlarda kar lekesi (köşe rengi 0xd8e0e6); uzak dağlar 160–240 m tek ağ.
- **Kayıt:** `kayit.saribel = { kayitNoktasi, buluntular }`; Sarı-Bel son kayıt noktasından açılır. K2'den doğulursa arkada kalan ölüler dirilmez.

### Zamanlama (9.3) kararları (savaş tasarımcısı)
- Hepsi baştan yerinde ve boşta; kendi algısıyla uyanır. Yükseklik farkı >4 m ise algılamaz, ok atmaz (üst üste kollar).
- R3 (kalkanlı + okçu) **uyku kapısı**: algılamaz, uyandırılamaz; R2'nin hepsi ölünce 1,5 sn sonra ya da oyuncu kol 3'te (x>20, y>20) açılır. R2 ve R3 aynı anda saldırmaz (E.3).
- Okçular çapalı (R2: x 3…14 / z −35,5…−32,5; R3: x 37…43 / z −36,5…−32,5), yamaca yürümez.
- **Geri dönüş (ana sayfa: E.3 her durumda ≤6 ekranda):** savaş tasarımcısının kural seti. Her grubun yol üzerinde bölgesi var (yolParam: kurt 0–60 m, R1 57–135, R2 112–185; R3 uyku kapısı aynen); oyuncu bölge dışındayken grup algılamaz. Peşteki düşman oyuncuya >18 m olunca ya da (bölge dışı ya da |Δy|>3) ve >10 m iken peşi ANINDA bırakır, son görülen yere bakmadan yürüyerek nöbet yerine döner (`nobeteDon`, can korunur; #105), varınca 3 sn algılamaz. 10 m içindeki dövüş bırakılmaz. Peşte en çok 4. Kurtlar çayır kutusunda (x −35…35, z 0…47) kalır, #96 kaçışı da içinde. Saldırı sırası mevcut hak (en çok 2, okçu/kalkanlı dahil).
- K2'den yeniden doğuşta öldürülen düşmanlar dirilmez, K1'den hepsi dirilir (ana sayfa kararı; deneme 48).

### Deneme ve ölçüm
- `npx tsc --noEmit && npm run build`: geçti.
- `npm run deneme` (47 madde): son kodla **2 tur 47/47**, iki turda aynı parmak izi fe941469d85d (önceki ara turlar 46/46; 47'nin eski ölçütüyle 46/47, bkz. açıklar). **İlk 40 maddenin sonuçları ve notları Kart 17 öncesiyle birebir aynı** (başlangıç parmak izi f4c005e29a45; düşman kurucu sırası, Math.random dizisi korundu).
- Yeni maddeler: 41 (a) panelden dokunarak seçim, K1'de başlangıç; 42 (b) K1 → K2 otomatik yürüyüş 42,4 sn, yerden fark 0,000 m, alan dışı 0, takılma 0; 43 (c) oyuncu grubun 18 m içinde, arada kıvrım/yamaç: R1 kıvrım 1→kol 2 5,5 sn, R2 kıvrım 2→kol 3 6,5 sn, R1→kol 1 5,9 sn, alan dışı 0; 44 (d) dövüş taklidiyle yürüyüş: ekranda en çok 6, saldıran en çok 1; 47 dövüşmeden koşu (ana sayfa): ekranda en çok 6, saldıran en çok 1, peşte en çok 3; 48 K2'den doğuşta 7 ölüden dirilen 0, K1'den 10/10; 45 (e) bütçe; 46 gizli yer, K2, en çok 2 parça.
- **Bütçe (swiftshader, 874×402):** Parça 1 en çok 129–134 çizim çağrısı, ~509 bin üçgen (gölge geçişi dahil; ot konileri tabansız yapıldı, son ölçümde daha az). Sayı kaya modellerinin yüklenme anına göre birkaç çağrı oynar. **FPS iPhone'da ölçülmedi** (yazılımsal çizimde anlamsız).
- Görüntüler: `docs/kartlar/17-gorseller/` 00 açılış bölüm seçimi, 01 K1, 02 çayırda kurtlar, 03 kol 1, 04 kıvrım 1 dövüş, 05 kol 2, 06 kıvrım 2 dövüş, 07 kol 3 (R3), 08 K2 varış, 09 yukarıdan.

### Uzman onayları (A.6)
| Uzman | Karar | Bulgular ve yapılan |
|---|---|---|
| teknik sanatçı | Plan: KOŞULLU ONAY → son: **ONAY** | Koşullar: gözcü yerel yuru (Sarı-Bel'de gözcü yok; Kart 18'e engelleyici not), histerezis (uygulandı + ters yönde önbellek atma), kıvrım çentiği (yok), Math.random sırası (40 madde aynı). Küçükler: ön hesaplı ızgara, 1,5 m zemin ağı, normal haritası yok, ≤4 kopya kayada instancing yok, parça dispose, ot tabansız: uygulandı |
| savaş tasarımcısı | Plan: ONAY (2 engelleyici şart) → son: **ONAY** (1 şart) | E1 R3 uyku kapısı + Δy kuralı, E2 okçu çapası, R3 1,5 sn gecikme: uygulandı. Son şart: peşte ≤4, vazgeçme kuralı: uygulandı, deneme 47. Geri dönüş: E.3 kural seti (bölge, anında bırakma, kurt kutusu) **ONAY** (iki sapma kabul: eşik 10 m, kural 5/6 yok) |
| sinematograf | Sayılar verildi → görsel: KOŞULLU ONAY → yeniden denetim: **ONAY** | Engelleyici: 06'da kamera süs kayanın içinde → kayalar kamera engeli (görünmez vekil), siper ölçeği çarpışma dairesine sığdırıldı, kaya yeri değişti; 06 yeniden çekildi, temiz. Küçük: kar eşiği y>16 ve 0xd8e0e6, uzak dağ rengi sise %20: uygulandı. Kalan küçükler (kadraj yan ofseti ~15°/hedefte yan pay, yol albedosu, üstten gölge lekesi) Kart 18'e |
| kural bekçisi | 1. tur RET (#91) → geri dönüşte RET (ışınlama #105'e aykırı, can doluyordu) → 3. tur: **ONAY** | #105 ile engel kalktı; ışınlama kaldırıldı, bırakan düşman yürüyerek döner (`nobeteDon`, can korunur), 3 sn algılama kilidi. Uygun: B.6, B.7, E.3 ölçümü, E.4, C.2, dosya kapsamı. Not: #105 karar günlüğüne ana sayfa yazacak; devrilmiş kurt/sendeleyen yağmacı o hâldeyken eve dönüşe geçmez (uygulandı) |
| testçi | Deneme setini iş sayfası koştu: 2 tur 47/47; GitHub dal denemesi (deneme.yml) koşu **#13 yeşil** | — |

### Açık kalanlar / ana sayfaya sorulacaklar
- **Kapandı:** #91 sorusu karar #105 ile (kullanıcı: peşi bırakıp nöbet yerine yürüyerek dönmek kaçış sayılmaz). **#105'i karar günlüğüne ana sayfa yazacak** (iş sayfası docs/04'e dokunmaz). E.3 koşup geçme: savaş tasarımcısının kural setiyle ekranda en çok 6 (deneme 47 artık ≤6'yı şart koşuyor). K2 doğuş: uygulandı, deneme 48.
- Savaş tasarımcısının iki sapma onaylı: bırakma eşiği 25 m yerine 10 m; ekran bütçesiyle uyku (kural 5) ve değişken peşte sınırı (kural 6) gerek kalmadığı için yok. İlk önerideki "≥25 m'de ışınla" kural bekçisinin #105 itirazıyla yürüyerek dönüşe çevrildi.
- Oyun içi denemede bakılacak (savaş tasarımcısı): okçu da |Δy|>3 ve >10 m'de ateşi keser; uzak ateşin keyfi kesilmediğine bakılsın.
- iPhone'da FPS ölçümü (Parça 1, ≥30 FPS): kullanıcı denemesinde.
- Gİ1/Gİ2: bu kartta yer tutucu (ödül türü kararlaştı: destandan bir parça; metin ayrı iş).
- Kart 18: gözcü kurulmadan önce `gozcu.ts` yerel yürüyüşüne yol izleme ve zemin kancası; uyarı sınırı (ALARM) 3B mesafe; parça dispose'da ortak dokular; sinematografın küçükleri (kadraj yan ofseti, yol albedosu %10 koyu).
- `supheOrtak.ts` şüphe işareti yüksekliği yerden ölçülsün diye `dusman.ts`/`kurt.ts`'de `sprite.position.y += p.y` eklendi (supheOrtak.ts'e yalnız rüzgâr için izin vardı); ileride işaret sınıfının kendisinde yapılması daha temiz.
- Bütçe denemesi (45) kaya modeli yüklenme anına göre birkaç çağrı oynuyor; parmak izi Sarı-Bel maddelerinde makineden makineye değişebilir (40 madde değişmez).
