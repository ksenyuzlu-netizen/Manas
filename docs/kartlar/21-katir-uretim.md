# Kart 21: Boz katır, üretim ve oyuna koyma (model sayfası; kredi tavanı 150)
Durum: açık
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
- [ ] Kredi defteri Sonuç'ta: kalem kalem harcama, başta ve sonda bakiye; toplam ≤150
- [ ] `oyun/public/modeller/katir.glb` ve lisans satırı
- [ ] Görsel denetçi ONAY (3 açı, gerçek fotoğrafla yan yana görüntü `docs/kartlar/21-gorseller/`)
- [ ] Var olan 67 madde aynen geçiyor
- [ ] Yeni deneme maddeleri:
  - (a) katır yalnız Sarı-Bel arenasında, Aşama 2'nin ikinci yarısında çağrılır; deneme alanında ve Aşama 3'te yok;
  - (b) uyarı süresi ve kırmızı şerit; şeritten yana çıkan oyuncu hasar almaz, şeritte kalan 25 hasar alır;
  - (c) koşu sonrası 2 sn vurma penceresi, bu sürede Malgun saldırı başlatmaz;
  - (d) katır 90 canla yere serilir, kalan hücumlar gelmez; arenadan çıkmaz;
  - (e) hücum çizgisi oyuncunun hizasında, duvardan 3–6,5 m; Malgun şeritle çakışmaz;
  - (f) ekranda ≤6, saldıran ≤2;
  - (g) ayak kayması ölçüsü (yürü ve koşu klip hızı) eşik içinde;
  - (h) bütçe: arenada çizim çağrısı ve üçgen Sonuç'ta (FPS iPhone'da ölçülmezse açık yazılır).
- [ ] Dokunmatikle (tap, kaç düğmesi) denendi
- [ ] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [ ] `cd oyun && npm run deneme` 2 tur hepsi geçti; GitHub dal denemesi (deneme.yml) yeşil
- [ ] 874×402 görüntüler `docs/kartlar/21-gorseller/`:
  - konsept yan ve ön
  - model 3 açı
  - uyarı (şerit)
  - koşu anı
  - vurma penceresi
  - katırın yıkılışı
  - katır, duvar ve Malgun aynı karede
- [ ] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)
