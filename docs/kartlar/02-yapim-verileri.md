# Kart 02: Yapım verileri araştırması (İNDİRME YOK)
Durum: bitti
Dal: claude/is-yapim-verileri   (yayın dalına dokunulmaz, F.2)
Dayanak: kullanıcı isteği 2026-12-15: "yapım için lazım olan ve olacak ne varsa en iyisini örneklere bakarak bul; onay verince indiririz"

## Geçerli kurallar
- Kaynaksız öneri yok; doğrulanamayan "doğrulanmadı ❓" (A.2).
- Yalnız ticari kullanıma açık lisans: CC0, CC-BY, OFL, MIT ve benzeri; ticari olmayan (NC) ve belirsiz lisans önerilmez (D.1, D.2).
- Telefon sınırları: doku en çok 1024 px, ~750 bin üçgen, ~1.000 çizim çağrısı (E.1). Önerilen boyut buna göre.
- Kopya yok: başka oyunun varlığı alınmaz; tür ve yöntem ilhamı serbest (C.4).
- Kültür: devlet sembolü yok (C.2); dinî/kutsal simge süs olarak yok (C.5); düşman gerçek halk gibi gösterilmez (B.2).
- Bilgisayar isteyen araç yok (A.3): her şey bulutta, kodla ya da tarayıcıda işlenebilmeli.
- HİÇBİR ŞEY İNDİRİLMEZ. Yalnız liste.

## Oyun hakkında bilmen gereken (başka belge okuma)
Mobil (iPhone 16 Pro) hikâyeli aksiyon oyunu, Manas Destanı (Kırgız). Three.js + TypeScript + Vite, tarayıcıda; sonra Capacitor ile App Store. Stil: stilize gerçekçilik, sinema havası. Mekânlar: Talas vadisi (yaz bozkırı, yurtlar), Altay (kar, ladin/huş ormanı, tipi), nehir geçidi ve kayalıklar, Sarı-Bel dağ geçidi (sarımsı kaya, yüksek çayır), Beejin surları (sade kerpiç/taş, Çin klişesi yok). Karakter ve düşman modelleri Meshy ile üretiliyor (bu kartın dışında). Düşmanlar duvara takılıyor (yol bulma yok).

## Ne yapılacak
Aşağıdaki her başlık için: (a) en iyi 1–2 kaynak, (b) profesyonel ya da başarılı bağımsız oyunların bu işi nasıl yaptığı (kaynaklı örnek), (c) lisans (birincil kaynaktan doğrula), (d) bize gereken parça listesi ve sayısı, (e) önerilen boyut, (f) indirmek için gereken ağ adresi (host), (g) hangi aşamada gerekeceği, (h) öncelik (şimdi / mekân / sinematik / ses / yayın).
1. Zemin ve yüzey dokuları (kaya, toprak, çimen, kar, çakıl, kerpiç, keçe, ahşap)
2. Gökyüzü / ortam ışığı (HDRI ya da hazır gökyüzü), saatlere göre
3. Mekân modelleri (kaya, ağaç, çalı, ot; tekrar kullanılabilir parçalar); hangileri hazır, hangileri Meshy'ye kalır
4. Bitki ve ot çizimi (çok sayıda ot için yöntem ve örnek)
5. Efekt dokuları (duman, toz, kıvılcım, kar tanesi, kan yerine uygun vuruş efekti)
6. Ses efektleri (silah, adım, at, rüzgâr, kalabalık, ortam)
7. Müzik (komuz, kıyak, temir komuz, dobulbaş, davul; lisansı temiz kaynak ya da üretim yolu)
8. Seslendirme / anlatıcı yolları
9. Yazı tipi ve arayüz simgeleri (Türkçe ve Kırgızca karakter desteği)
10. Teknik kütüphaneler: yol bulma (ör. recast-navigation-js), doku sıkıştırma (KTX2/Basis), ses çalma, su/sis/çimen örnekleri, Capacitor eklentileri; three.js sürümüyle (0.187) uyum
11. Kaynak görselleri (Wikimedia Commons): bozkır, yurt, balbal, Tanrı Dağları (yalnız lisansı açık olanlar)
12. Gözden kaçan başka ne gerekiyorsa (kendin bul, gerekçesiyle)

## Dokunulabilecek dosyalar (bunların dışı yasak)
- Yalnız bu kart (`docs/kartlar/02-yapim-verileri.md`), Sonuç bölümü.

## Okunacak belgeler
- Yalnız bu kart. Kod gerekirse yalnız `oyun/package.json`.

## Uzmanlar (A.6)
- `teknik-sanatci`: boyut, sıkıştırma, telefon bütçesi, teknik kütüphaneler → ONAY/RET
- `sinematograf`: gökyüzü, ışık, efekt seçimi → ONAY/RET
- `kultur-danismani`: müzik, enstrüman, kaynak görseller, yazı tipi → ONAY/RET
- (ses uzmanı ajanı yok: ses başlıklarını teknik sanatçı ve kültür danışmanı birlikte denetler)

## Bitti sayılması için
- [x] 12 başlığın hepsi dolu, her satırda kaynak bağlantısı
- [x] Lisanslar birincil kaynaktan doğrulandı ya da ❓ işaretli
- [x] Toplam indirme boyutu ve gereken ağ adresleri listesi (tek tabloda)
- [x] "İlk indirilecekler" (Sarı-Bel ve düşman yol bulma için) ayrı kısa liste
- [x] Uzman onayları yazıldı

## Sonuç (iş sayfası doldurur)

> Yöntem: lisanslar birincil kaynaktan (sitenin lisans sayfası, npm kaydının `license` alanı, Commons dosya bilgisi) doğrulandı. Hiçbir şey indirilmedi. "✅" doğrulandı, "❓" doğrulanmadı demek. Boyutlar tahmin (≈).
> Not: bu iş sayfasının ağında `api.polyhaven.com` kapalı; indirme günü ağ adresleri izne açılmalı (aşağıdaki tablo).

### 1. Zemin ve yüzey dokuları
- (a) **Poly Haven** dokuları (polyhaven.com/textures), **ambientCG** (ambientcg.com). İkisi de fotoğraf taramalı PBR, döşenebilir.
- (b) Örnek: Ghost of Tsushima zemini az sayıda doku + karışım maskesiyle (splat) boyar; ayrıntıyı doku sayısıyla değil karışım ve renk değişkenliğiyle verir (Sucker Punch, PlayStation Blog "Crafting the world of Tsushima": https://blog.playstation.com/2020/07/09/crafting-the-world-of-tsushima/). Biz de mekân başına 3–4 doku + karışım maskesi.
- (c) Lisans: Poly Haven CC0 ✅ (https://polyhaven.com/license); ambientCG CC0 1.0 ✅ (https://docs.ambientcg.com/license). Atıf gerekmez.
- (d) Parçalar (≈12 takım): yaz bozkır çimeni/kuru ot, toprak-patika, çakıl, kaya yüzü (gri), sarımsı kumtaşı kaya (Sarı-Bel), kar, karlı toprak, nehir kıyısı çakıl/çamur, kerpiç sıva, kaba taş duvar, keçe (kumaş), eski ahşap. Her takım: renk + normal + ARM (AO/pürüz/metal).
- (e) İndirme 2K, oyunda **1024 px** KTX2 (UASTC normal, ETC1S renk). İndirme ≈ 12×6 MB ≈ 70 MB; oyunda takım başı ≈ 0,7–1,3 MB.
- (f) `polyhaven.com`, `api.polyhaven.com`, `dl.polyhaven.org`; `ambientcg.com`.
- (g) Sarı-Bel'den başlar, her mekânda +3–4 takım. (h) **şimdi** (Sarı-Bel takımı), gerisi **mekân**.

### 2. Gökyüzü / ortam ışığı
- (a) **three.js `Sky`** (Preetham gökyüzü, three içinde `examples/jsm/objects/Sky.js`, MIT) görünen gökyüzü için; ortam ışığı için **Poly Haven HDRI** (1K) ya da Sky'dan PMREM ile çalışma anında üretim.
- (b) Örnek: zamanı değişen açık dünya oyunları gökyüzünü parametrik model + ışık eğrisiyle çizer (Ghost of Tsushima'da saat ve hava durumuna göre ışık, aynı blog yazısı). Sabit fotoğraf gökyüzü saat değişimine uymaz.
- (c) three.js MIT ✅ (npm `three` 0.187 kurulu); Poly Haven CC0 ✅.
- (d) 4 saat: sabah (altın ışık), öğle (bozkır), akşamüstü/gün batımı (sinematik), bulutlu/tipi (Altay). HDRI: 4–5 adet (açık çayır, karlı dağ, bulutlu, gün batımı). Kapalı hava/tipi için bulutlu HDRI (Sky bulut çizmez).
- (e) HDRI 1K `.hdr` (≈1,5 MB her biri) yalnız ışık için; görünen gökyüzü Sky ile (0 MB). İndirme ≈ 10 MB.
- (f) `dl.polyhaven.org`. (g) Sarı-Bel ışık ayarı. (h) **şimdi** (1 HDRI + Sky), kalanı **sinematik**.

### 3. Mekân modelleri
- (a) **Poly Haven modelleri** (taranmış kaya, kütük, çalı; gerçekçi) ve **Quaternius Stylized Nature MegaKit** (ağaç, çalı, ot, kaya; stilize). Kenney Nature Kit fazla çizgi-film, önerilmez.
- (b) Örnek: AAA ve bağımsız oyunlar az sayıda "kahraman kaya" + döndür/ölçekle/gömerek tekrar kullanır (kit yaklaşımı); Tsushima'da kayalar taramadan sonra elle sadeleştirilir (aynı blog). Bizde: 5–6 kaya, döndürülerek yüzlerce yerde.
- (c) Poly Haven CC0 ✅; Quaternius MegaKit CC0 ✅ (https://quaternius.com/packs/stylizednaturemegakit.html: "Free to use in personal, educational and commercial projects").
- (d) Hazır alınacaklar: kaya 6 (büyük kayalık 2, orta 2, çakıl kümesi 2), ladin 3 + huş 3 (Altay), çalı 4, kuru dal/kütük 3, ot kümesi 4 (yakın plan). **Meshy'ye kalanlar** (kültüre özgü, hazırı yok): yurt (dış/iç), balbal, at koşum takımı, kerpiç/taş sur parçaları (Beejin, Çin klişesi yok), sandık/keçe yığını, kurgan taşı.
- (e) Kaya ≤ 5–10 bin üçgen + 3 LOD; ağaç ≤ 8–15 bin + kart (impostor) uzak LOD; doku 1024 (uzak 512). glTF + meshopt sıkıştırma. İndirme ≈ Poly Haven 6×10 MB + MegaKit ≈ 100 MB ❓ = ≈ 160 MB. Taranmış kayalar 20 bin üçgenin çok üstünde: gltf-transform `simplify` adımı şart.
- (f) `dl.polyhaven.org`, `quaternius.com` / `quaternius.itch.io` (itch indirmesi `itch.io` CDN'ine yönlenir ❓).
- (g) Sarı-Bel kayaları önce. (h) **şimdi** (kaya), ağaçlar **mekân** (Altay).
- Ana sayfaya soru: Poly Haven (gerçekçi) ile Quaternius (stilize) karışınca stil uyuşmazlığı olabilir; hangisi baskın olsun? (zevk kararı)

### 4. Bitki ve ot çizimi
- (a) Yöntem: **tek `InstancedMesh`** (ya da parça başına bir örnekli çizim) + köşe gölgelendiricide (vertex shader) rüzgâr eğmesi; yakında yaprak geometrisi, uzakta seyrek + zemin dokusu. Kaynak: three.js resmi `InstancedMesh` örnekleri (threejs.org/examples, MIT).
- (b) Örnek: **"Procedural Grass in Ghost of Tsushima"**, Eric Wohllaib, GDC 2021 (https://gdcvault.com/play/1027214/): yaprakları GPU'da üretir, öbek (clump) ve rüzgârla çeşitlendirir, uzaklığa göre seyreltir. Rüzgâr: "Blowing from the West" GDC 2021 (https://gdcvault.com/play/1027350/Blowing-from-the-West-Simulating).
- (c) three.js MIT ✅; yöntem ilhamıdır, varlık alınmaz (C.4).
- (d) Ot yaprağı geometrisi kodla üretilir (0 indirme); 1 ot kartı dokusu (alfa) + 1 çiçek kartı (CC0, Poly Haven/ambientCG'de ❓ varlığı doğrulanmadı; yoksa kodla çizilir).
- (e) Telefon: yakın halkada ≈ 15–25 bin yaprak × 3–5 üçgen (≈ 75–100 bin üçgen); uzakta kart ya da zemin dokusu. Kamera çevresinde parçalara (chunk) bölünür; çizim çağrısı = parça sayısı × ot türü. Yaprak alfa-test, gölge atmaz, rengi zeminden örneklenir.
- (f) yok (kod). (g) Sarı-Bel yüksek çayırı. (h) **mekân**.

### 5. Efekt dokuları
- (a) **Kenney Particle Pack** (80 parça: duman, kıvılcım, iz, parıltı) (Kenney Smoke Particles ayrı paket ❓); kar tanesi ve toz gerekirse kodla (yumuşak nokta).
- (b) Örnek: Tsushima efektleri doğaya bağlı (yaprak, toz, rüzgâr) ve kan yerine okunur vuruş parıltısı/toz kullanılabilir (PlayStation Blog "How stunning visual effects bring Ghost of Tsushima to life": https://blog.playstation.com/?p=345372 ❓ tam adres doğrulanmadı). Bizde vuruş = kısa beyaz-sarı kıvılcım + toz halkası + çok kısa zaman yavaşlatma (kan yok).
- (c) Kenney CC0 ✅ (https://kenney.nl/assets/particle-pack: "License Creative Commons CC0"; https://kenney.nl/support).
- (d) Duman 4, toz 3, kıvılcım 3, vuruş parıltısı 2, kar tanesi 1, yaprak 2, ateş/köz 2 ≈ 17 doku → tek doku atlasına (1024×1024) toplanır.
- (e) Atlas 1024 px KTX2 ≈ 1 MB. İndirme ≈ 5 MB. (f) `kenney.nl`. (g) Dövüş vuruşu ilk. (h) **şimdi** (vuruş + toz), gerisi **sinematik**.

### 6. Ses efektleri
- (a) **Sonniss GDC Game Audio Bundle** (her yıl ücretsiz, profesyonel kayıt: kılıç, at, rüzgâr, kalabalık) ve **Freesound** (yalnız CC0 süzgeci). Yedek: Kenney ses paketleri (CC0).
- (b) Örnek: bağımsız oyunlar Sonniss paketlerini temel kütüphane olarak kullanır; birçok yıl paketi ticari kullanım + atıfsız (bedroomproducersblog.com/2026/03/16/sonniss-gdc-2026-bundle/).
- (c) Sonniss: telifsiz, ticari kullanım serbest, atıf gerekmez; ama CC değil, kendi lisansı; ham haliyle yeniden dağıtılamaz, 2024'ten beri yapay zekâ eğitimi yasak ❓ (lisans sayfası https://sonniss.com/gdc-bundle-license doğrudan okunamadı). Freesound: ses başına lisans; **yalnız CC0 ve CC-BY** alınır, CC-BY-NC asla (https://freesound.org/help/faq/).
- (d) Silah (kılıç vuruşu/çekme 10, mızrak 6, ok atma/isabet 8, kalkan 6), adım (çimen/taş/kar/çakıl × 6 = 24), at (nal 4 zemin, kişneme 4, soluma 3), rüzgâr (bozkır/dağ/tipi 6 döngü), kalabalık (savaş çığlığı, uğultu 6), ortam (kuş, nehir, ateş, yurt içi 10), arayüz 8 ≈ **110 parça**.
- (e) Oyunda AAC/m4a (iPhone'da donanım çözer; Opus alınmaz); döngüler Web Audio AudioBuffer ile (AAC boşluğu tık yapar ❓ iPhone'da denenmeli); ilk dokunuşta AudioContext.resume(); kısa sesler 96 kbps mono, döngüler 128 kbps; toplam oyun içi ≈ 15–25 MB. İndirme: Sonniss tek yıl ≈ 7,5 GB (2026 paketi, aynı kaynak) → yalnız gereken klasörler seçilmeli.
- (f) `sonniss.com` (+ indirme CDN'i ❓), `freesound.org` (API anahtarı ister ❓), `kenney.nl`.
- (g) Dövüş ve adım sesleri ilk. (h) **ses**.

### 7. Müzik
- (a) En iyi yol: **Kırgız müzisyene ısmarlama kayıt** (komuz, kıyak, temir/ooz komuz, dobulbaş, çoor, çopo çoor, kerney; yazımlar ❓ doğrulatılmalı) + çalgısız Manasçı ses katmanı + bunun üstüne düzenleme. İkinci yol: Freesound/Commons'ta CC0/CC-BY komuz kayıtları ❓ (aramada temiz lisanslı komuz kaydı bulunamadı).
- (b) Örnek: Ghost of Tsushima müziği gerçek Japon çalgı icracılarıyla kaydedildi (shakuhachi, biwa; besteci Ilan Eshkeri ve Shigeru Umebayashi) ❓ kaynak bu kartta açılmadı. Yerel çalgı + gerçek icracı = sahicilik.
- (c) Ismarlama kayıtta sözleşme: **tüm haklar ya da süresiz ticari lisans + App Store dağıtımı** yazılı olmalı. Yapay zekâ müzik üreticileri (Suno vb.) önerilmez: lisans ve eğitim verisi tartışmalı ❓, kültürel sahicilik zayıf.
- (d) Ana tema 1, mekân döngüsü 5 (Talas, Altay, nehir, Sarı-Bel, Beejin), dövüş 2 (normal/patron), sinematik 4 kısa, menü 1 ≈ **13 parça**; ayrıca tek çalgı "kök" kayıtları (komuz motifleri) katman için.
- (e) AAC 128–160 kbps stereo; döngü başı 1–2 dk ≈ 1,5–2,5 MB; toplam ≈ 25–35 MB.
- (f) Ismarlama: indirme yok (kayıt teslimi). (g) Dikey dilim sonrası. (h) **ses**.
- Ana sayfaya soru: müzisyen bütçesi ve bulma yolu (Kırgızistan konservatuvarı, çevrim içi serbest çalışan) kullanıcı kararı.

### 8. Seslendirme / anlatıcı
- (a) Yol 1 (en iyi): gerçek **Manasçı** (destanı ezgili okuyan anlatıcı; akın ise komuz eşlikli doğaçlama şairdir, ayrı şey) ya da Kırgızca konuşan seslendirme sanatçısı; anlatıcı için destan okuma geleneği (manasçılık) sahicilik verir. Yol 2: **ElevenLabs** (yalnız yer tutucu, yayına girmez; Manasçı sesi yapay üretilmez) Kırgızca metinden sese (https://elevenlabs.io/text-to-speech/kirghiz; Kırgızca sesler listeleniyor) geçici ses (yer tutucu) için.
- (b) Örnek: Tsushima'da Japonca seslendirme seçeneği gerçek oyuncularla; Hellblade kahraman seslerini oyuncuyla kaydetti ❓ bu kartta kaynak açılmadı.
- (c) ElevenLabs ücretli planda ticari kullanım ❓ (lisans sayfası okunmadı; ücretsiz plan ticari değil olabilir); Kırgızca kalite ❓. Manasçı kaydında sözleşme şart.
- (d) Anlatıcı satırları + karakter çığlık/efor sesleri (Manas, Almambet, düşmanlar ≈ 40 kısa ses).
- (e) AAC mono 64–96 kbps. (f) `elevenlabs.io` (yalnız yer tutucu). (g) Ara sahneler. (h) **sinematik**.
- Ana sayfaya soru: dil (Kırgızca ses + Türkçe altyazı mı, Türkçe ses mi) kullanıcı kararı.

### 9. Yazı tipi ve arayüz simgeleri
- (a) Yazı: **Noto Serif / Noto Sans** (Latin + Kiril tam; Türkçe ğ ş ı İ ve Kırgızca ң ө ү var) ve başlık için **Alegreya** ya da **Cormorant** (ikisi de Kiril içerir ❓ Kırgızca ek harfleri Cormorant'ta doğrulanmadı). Simge: **game-icons.net** (4000+ silah/beceri simgesi, SVG).
- (b) Örnek: Tsushima arayüzü sade, fırça hissi; biz el yazısı taklidi değil, okunur tırnaklı yazı + sade simge.
- (c) Noto ve Alegreya **OFL-1.1** ✅ (npm `@fontsource/noto-serif`, `@fontsource/alegreya` lisans alanı); game-icons.net **CC BY 3.0** ✅ (https://game-icons.net/about.html: ticari serbest, yazar adı anılır) → Jenerik ekranına atıf satırı.
- (d) Yazı 2 aile (gövde + başlık), yalnız Latin+Kiril alt kümesi (subset). Simge ≈ 30 (saldırı, savunma, kaçış, at, yay, harita, ayar...).
- (e) WOFF2 alt küme ≈ 40–80 KB/ağırlık; simgeler SVG ≈ 1–2 KB her biri. (f) `fonts.google.com` / `github.com/google/fonts` ya da npm (`registry.npmjs.org`); `game-icons.net`. (g) Arayüz işi. (h) **şimdi** (yazı), simge **yayın** öncesi.
- Not: simge seçerken dinî/devlet simgesi taşıyanlar alınmaz (C.2, C.5).

### 10. Teknik kütüphaneler (three 0.187 uyumu; lisanslar npm kaydından ✅)
| Paket | Sürüm | Lisans | three uyumu | Ne için |
|---|---|---|---|---|
| `recast-navigation` + `@recast-navigation/three` | 0.44.0 | MIT ✅ | eş bağımlılık `0.x.x` ✅ | düşman yol bulma (navmesh + crowd), duvara takılma çözümü; WASM ≈ 2 MB (paket), oyunda ≈ 0,5–1 MB ❓ |
| `three-mesh-bvh` | 0.10.1 | MIT ✅ | `>=0.159` ✅ | çarpışma, zemine basma, ışın sorgusu hızlandırma |
| three `KTX2Loader` + Basis dönüştürücü | three içinde | MIT ✅ (Basis Universal Apache-2.0 ❓) | ✅ | KTX2 doku |
| `@gltf-transform/cli` | 4.5.1 | MIT ✅ | (Node aracı) | glTF sadeleştirme, KTX2/meshopt sıkıştırma; bulutta Node ile çalışır (A.3 ✅) |
| `meshoptimizer` | 1.3.0 | MIT ✅ | three `MeshoptDecoder` ✅ | model sıkıştırma |
| `howler` | 2.2.4 | MIT ✅ | — | ses (iOS kilit açma kolay); ya da three `AudioListener/PositionalAudio` (ek paket yok) |
| `postprocessing` | 6.39.6 | Zlib ✅ | `>=0.168 <0.188` ✅ | sinematik son işlem (bloom, renk); 0.188'de güncelleme gerekir |
| three `Water`, `Sky`, `Lensflare` | three içinde | MIT ✅ | ✅ | nehir, gökyüzü |
| `stats-gl`, `lil-gui` | 4.2.3 / 0.21.0 | MIT ✅ | ✅ | yalnız geliştirmede performans ve ayar |
| `@capacitor/core` + `haptics`, `screen-orientation`, `status-bar`, `splash-screen`, `preferences`; `@capacitor-community/keep-awake` | 9.x | MIT ✅ | — | titreşim, yatay kilit, kayıt, ekran açık |
- Sis: three `FogExp2` + yükseklik sisi gölgelendirici parçası (ek paket yok). Su: three `Water` (yansıma pahalı; telefonda düz yansıma yerine küp harita ❓ denenmeli).
- `@types/three` 0.187 ile `recast-navigation` tipleri çakışması ❓ (kurulumda `tsc` ile denenmeli).

### 11. Kaynak görselleri (Wikimedia Commons, yalnız başvuru; oyuna girmez)
| Dosya | Lisans | Ne için |
|---|---|---|
| https://commons.wikimedia.org/wiki/File:Balbal,_6th-10th_cents.,_Burana,_Kyrgyzstan_(1).jpg (ve (3),(5),(7),(8)) | CC BY 2.0 ✅ | balbal yüz/ölçü (Meshy kaynağı) |
| https://commons.wikimedia.org/wiki/File:Kyrgyzstan_Burana_balbal_field.jpg | CC BY-SA 2.0 ✅ (yalnız başvuru) | balbal dizilişi |
| https://commons.wikimedia.org/wiki/File:Tian_Shan_in_Kyrgyzstan_02.jpg | CC0 ✅ | Tanrı Dağları renk/ışık |
| https://commons.wikimedia.org/wiki/File:Khan_Tengri_Peak_and_cloud_from_the_Pik_Trekhglavy_area,_Tengri-Tag_ridge,_Central_Tian_Shan,_Kyrgyzstan.jpg | CC BY-SA 4.0 ✅ (yalnız başvuru) | karlı zirve, Altay havası |
| Yurt (dış/iç, tündük, kerege), Talas vadisi, komuz | ❓ | Commons API hız sınırına takıldı; kategori: `Category:Yurts in Kyrgyzstan`, `Category:Talas Region`, `Category:Komuz` ❓ ad doğrulanmadı |
- Kural: CC BY-SA görseller yalnız bakılır, doku olarak oyuna konmaz (paylaşım zorunluluğu). Başvuru görseli çözünürlüğü: 2000 px yeter. Tündük deseni süs olarak serbest; Kırgız bayrağındaki tündük amblemi devlet sembolü sayılır, kullanılmaz (C.2) ❓ kültür danışmanı denetlesin.
- (f) `commons.wikimedia.org`, `upload.wikimedia.org`. (h) **şimdi** (balbal, yurt; Meshy'ye girdi).

### 12. Gözden kaçan
1. **Yükseklik verisi (DEM)**: gerçek Talas/Sarı-Bel arazisi için Copernicus DEM GLO-30 (30 m). Lisans ücretsiz, atıf "© DLR e.V." ister; ticari kullanım maddesi ❓ (https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf okunmalı). Gerekçe: gerçek coğrafya hissi, elle arazi yapmaktan ucuz. Yedek: kodla gürültü arazisi. (h) **mekân**.
2. **iOS derlemesi bilgisayarsız**: Capacitor iOS için macOS gerekir; A.3 gereği **GitHub Actions macOS koşucusu** (herkese açık depoda ücretsiz ❓) ya da Capawesome/Capgo bulut derleme ❓ (https://capawesome.io/blog/how-to-build-and-deploy-ios-apps-without-a-mac/). (h) **yayın**.
3. **Atıf/jenerik dosyası**: CC-BY varlıklar (game-icons, Commons CC BY) için `KREDILER.md` + oyun içi jenerik. (h) **yayın**.
4. **Gizlilik politikası + App Store görselleri** (simge 1024 px, ekran görüntüleri). (h) **yayın**.
5. **Varlık yükleme düzeni**: mekân başına paket + ilerleme çubuğu; Pages'te tek dosya ≤ 100 MB (GitHub sınırı) ❓. (h) **mekân**.
6. **Dil dosyası** (TR/KY/EN metinleri ayrı JSON): sonradan eklemek pahalı. (h) **şimdi**.

### Toplam indirme ve ağ adresleri (tek tablo)
| Başlık | İndirme ≈ | Oyunda ≈ | Ağ adresi |
|---|---|---|---|
| 1 Dokular (12 takım, 2K) | 70 MB | 12 MB | polyhaven.com, api.polyhaven.com, dl.polyhaven.org, ambientcg.com |
| 2 HDRI (5×1K) | 10 MB | 2 MB | dl.polyhaven.org |
| 3 Modeller | 160 MB ❓ | 15 MB | dl.polyhaven.org, quaternius.com, itch.io ❓ |
| 4 Ot | 2 MB | 0,5 MB | (2 ile aynı) |
| 5 Efekt | 5 MB | 1 MB | kenney.nl |
| 6 Ses efekti | seçmeli 0,5–1 GB (paketin tamamı 7,5 GB) | 20 MB | sonniss.com (+CDN ❓), freesound.org |
| 7 Müzik | ısmarlama | 30 MB | — |
| 8 Ses (yer tutucu) | 50 MB | 10 MB | elevenlabs.io |
| 9 Yazı + simge | 10 MB | 0,3 MB | registry.npmjs.org (fontsource), game-icons.net |
| 10 Kütüphaneler | 35 MB (npm) | 1,5 MB | registry.npmjs.org (zaten açık) |
| 11 Başvuru görselleri | 60 MB | 0 | commons.wikimedia.org, upload.wikimedia.org |
| 12 DEM | 50 MB (Kırgızistan döşemeleri) ❓ | 2 MB | dataspace.copernicus.eu ❓ |
| **Toplam** | **≈ 1–1,5 GB** (Sonniss seçimine bağlı) | **≈ 95 MB** | |

### İlk indirilecekler (Sarı-Bel + düşman yol bulma)
1. `recast-navigation` + `@recast-navigation/three` 0.44.0 (npm, MIT): düşman yol bulma.
2. `three-mesh-bvh` 0.10.1 (npm, MIT): zemine basma/çarpışma.
3. `@gltf-transform/cli` 4.5.1 (npm, MIT, geliştirme aracı): KTX2/meshopt.
4. Sarı-Bel doku takımı (4): sarımsı kumtaşı kaya, kuru çayır, çakıl, toprak patika (Poly Haven/ambientCG, CC0, 2K → 1024 KTX2).
5. 1 HDRI (açık dağ/çayır, 1K, Poly Haven CC0) + three `Sky`.
6. Kaya seti 4–6 (Poly Haven, CC0).
7. Kenney Particle Pack (CC0): vuruş kıvılcımı + toz.
8. Balbal başvuru görselleri (Commons CC BY 2.0) → Meshy kaynağı.
- İzin gereken ağ adresleri: `polyhaven.com`, `api.polyhaven.com`, `dl.polyhaven.org`, `ambientcg.com`, `kenney.nl`, `upload.wikimedia.org` (npm zaten açık).

### Ana sayfaya sorular
1. Stil: Poly Haven (gerçekçi tarama) mı, Quaternius (stilize) mi baskın?
2. Müzik ve seslendirme için gerçek icracı bütçesi var mı?
3. Seslendirme dili: Kırgızca + Türkçe altyazı mı, Türkçe mi?
4. Sonniss lisans sayfası ve Copernicus DEM lisansı indirme öncesi birincil kaynaktan okunmalı (bu iş sayfasında açılamadı).

### Uzman denetimi (A.6)
- **teknik-sanatci: ONAY (şartlı).** Düzeltmeler işlendi: ot sayısı 15–25 bin yaprak, çağrı = parça × tür; Opus çıkarıldı, AAC döngü tıkı ve AudioContext.resume() eklendi; kaya sadeleştirme adımı; model boyu 160 MB'a eşitlendi. Kurulumda uygulanacak: ARM haritası ve alfa sprite için UASTC (ETC1S bantlanır) ❓ görsel denemeyle; iPhone'da KTX2 → ASTC 4×4, 1024² doku ≈ 1,3 MB GPU belleği (12 takım × 3 ≈ 48 MB, sığar; "oyunda 12 MB" indirme boyudur); `basis_transcoder.js/.wasm` Vite `public/` altına + `detectSupport(renderer)` (https://threejs.org/docs/#examples/en/loaders/KTX2Loader); recast için gömülü olmayan `@recast-navigation/wasm` seçilmeli, `wasm-compat` değil (https://github.com/isaac-mason/recast-navigation-js); sürümler kurulumda `npm view` + `tsc` ile yeniden denenmeli.
- **sinematograf: ONAY.** Düzeltmeler işlendi: bulut dokusu çıkarıldı. Kurulumda uygulanacak: `PMREMGenerator.fromScene(sky)` yalnız saat değişiminde; Sky `fog=false`, `toneMappingExposure` ≈ 0,5'ten başla, sis rengi = ufuk rengi, güneş ışığı yönü = Sky güneşi; `scene.environment` şart, `environmentIntensity` 0,6–1,0 (kılıç/zırh kararmasın); efekt atlasında additive (kıvılcım) ve normal (duman) için iki materyal; vuruş: kıvılcım 0,08–0,15 sn, toz halkası ≈ 0,3 sn, vuruş duraksaması 40–70 ms; postprocessing yalnız bloom + renk, yarım çözünürlük (SSAO/DoF/hareket bulanıklığı yok); three'ye geçişte postprocessing `<0.188` kilidi unutulmasın.
- **kultur-danismani: ONAY.** Düzeltmeler işlendi: "akın = Manasçı" yanlışı düzeltildi; çoor, çopo çoor, kerney ve çalgısız Manasçı katmanı eklendi; ElevenLabs yalnız yer tutucu. Kurulumda uygulanacak: kalabalık/çığlık sesleri kelimesiz, tanınabilir dil ya da halk içermez (B.2); ezan, dua, zikir, ilahi içeren ortam kayıtları ayıklanır (C.5); Sonniss ham dosyası herkese açık depoya **girmez**, lisans sayfası okunana kadar Sonniss "şartlı"; CC-BY sesler ve CC BY 2.0 görseller (Meshy girdisi olursa) `KREDILER.md`'ye; BY-SA görseller Meshy girdisi yapılmaz; yazı tipi alt kümesi `cyrillic-ext` içermeli (ң U+04A3, ү U+04AF, ө U+04E9), Alegreya'da bu harfler ❓ deneme satırıyla bakılmalı; yurt kafes çemberi güneş/ışınla birleşip bayrak amblemini andırmamalı (C.2).
- Açık kalan: yurt, Talas ve komuz Commons görselleri bulunamadı (API hız sınırı); başlık 11'de ❓ olarak duruyor, indirme günü tamamlanmalı.
