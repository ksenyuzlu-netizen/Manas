# Kart 20: Malgun'un bineği ve hücumu, hazırlık (araştırma + tasarım + kredi hesabı; üretim YOK)
Durum: bitti
Dal: claude/is-katir-hazirlik   (yayın dalına dokunulmaz, F.2)
Dayanak: kullanıcı seçimi (2026-12-18: sıradaki iş "katırla hücum"); #104 (katır çizgisi duvara paralel, duvardan 4 m, ~21 m); #108 (arena kuruldu, çizgi boş; Malgun duvardan 4,5 m); A.8 yapım hattı; 4.4 Malgun saldırıları ("katırla saldırı")

Bu kart **yalnız hazırlıktır**. Oyun koduna dokunulmaz, model üretilmez, kredi harcanmaz. Çıktı bir belge ve bir kredi hesabıdır. Ana sayfa bununla kullanıcıya hayvanı ve krediyi sorar; üretim ayrı kartta (model sayfası) yapılır.

## Ne yapılacak
1. **Hayvan hangisi (kültür danışmanı, kaynakla):**
   - 3.2 kimlik kartında "dev eşek ya da katır ⚠️ (Karalayev, K L.61340–61348)" yazıyor.
   - Destan metninde Malgun'un bineği ne: eşek mi, katır mı, başka mı? Asıl dizeler (Kırgızca) ve Türkçe karşılığı alıntılanır.
   - Başka anlatımlarda (Sagımbay vb.) varsa o da yazılır.
   - Doğrulanamayan "doğrulanmadı" diye işaretlenir.
   - Sonuç: ana sayfanın kullanıcıya soracağı seçenekler (ör. eşek / katır), kaynaklı ve önerili.
2. **Dövüş tasarımı (savaş tasarımcısı):**
   - Bineğin dövüşteki yeri: hangi aşamada (4.4: aşama 1 korumalar, 2 göz, 3 kör hücum)?
   - Malgun biniyor mu, yoksa binek ayrı mı saldırıyor?
   - 21 m hücum çizgisi (duvara paralel, duvardan 4 m; Malgun şimdi duvardan 4,5 m, çizginin üstünde).
   - Uyarı dili E.2: kırmızı = kaçılır. Hazırlık süresi, oyuncunun yana kaçışı, hücum sonrası açık (vurma penceresi).
   - Aşama 3 kör hücumla (11 m) çakışma ya da birleşme.
   - Deneme alanındaki Malgun'da da olacak mı? Öneri yazılır.
   - #91: kaçan düşman yok. Destandaki kör devin kaçışı oyunda yok.
3. **Görünüş brief'i (kostüm tasarımcısı + konsept sanatçısı):**
   - dev boy oranı: Malgun 4,3 m; binek ona göre;
   - eyer/koşum, Malgun'un görünüşüyle uyum;
   - silüet okunurluğu;
   - Meshy'ye uygun konsept komutu: tek hayvan, düz arka plan, yan + ön.
   - Gerçek halk izi taşımaz (B.2, B.8); kutsal sembol yok (C.5).
4. **Üretim yolu ve kredi hesabı (teknik sanatçı + iskelet-animasyon + meshy-uzmanı):**
   - Dört ayaklı model Meshy'de nasıl iskeletlenir ve hareketlendirilir? Oyundaki kurt nasıl yapıldı, ona bakılır.
   - Binen Malgun için oturma pozu ve kavrama: Malgun'un kendi iskeleti (E.6, klip paylaşımı yok).
   - Gereken klipler listesi: dur, yürü, hücum koşusu, fren/tökezleme, ölüm/çöküş, binili Malgun pozu/klipleri.
   - Her adımın kredi maliyeti: konsept, model, doku, iskelet, klip. Toplam ve yedek (yeniden deneme) payı.
   - Bütçe E.1: üçgen ve doku; arenada Parça 2+3 birlikte üçgen sınırın %93'ü, sığıyor mu, ne düşürülmeli?
   - Kaynak ve lisans D.1–D.2.
   - Meshy bakiyesi yalnız okunur (API GET), harcama yok.
5. **Belge:** `docs/teknik/katir-hazirlik.md`:
   - kısa özet (ilk 10 satır: kullanıcıya gösterilecek kadar sade Türkçe);
   - sonra kaynaklı ayrıntı;
   - "Kullanıcıya sorulacaklar" bölümü: hayvan seçimi, kredi tutarı, varsa tat/hikâye seçimleri. Her biri seçenekli ve önerili.

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `docs/teknik/katir-hazirlik.md` (yeni)
- `docs/teknik/katir-gorseller/` (yeni; referans ya da konsept taslağı görseli gerekirse, lisanslı/kendi çizimi)
- `docs/kartlar/20-katir-hazirlik.md`

## Geçerli kurallar
- A.2 kaynaksız öneri yok; doğrulanamayan "doğrulanmadı".
- A.4 Meshy'de üretim YOK (yalnız bakiye okuma). Kredi yalnız kullanıcı onayından sonra, ayrı kartta.
- A.6 uzman denklemi; A.8 yapım hattı sırası (brief → kültür + kostüm → konsept → teknik → üretim); #67 bulgular "engelleyici"/"küçük".
- B.1, B.2, B.7, B.8; C.4 başka oyundan kopya yok; C.5; D.1–D.2 lisans.
- E.1 telefon sınırları; E.2 saldırı dili; E.3 ekranda ≤6, saldıran ≤2; E.6 karakterler arası klip paylaşımı yok; E.7 görsel denetçi referansla bakar.
- #91 kaçan düşman yok (kurtlar #96 istisnası).
- Commit sonunda yalnız "Co-Authored-By: Claude <noreply@anthropic.com>"; model adı ve kişisel bilgi yazılmaz. Yalnız kendi dalına push.

## Okunacak belgeler (yalnız bunlar)
- bu kart
- `docs/karakterler/3.2-kimlik-kartlari.md` (yalnız Malgun satırı)
- `docs/oynanis/4.4-patron-evreleri.md` (yalnız Malgun satırı)
- `docs/teknik/8.5-patronlar-plani.md` (yalnız Malgun bölümü)
- `docs/teknik/7.6a-malgun.md`
- `docs/mekan/9.2-saribel-harita.md` (yalnız §2 arena satırı ve §7 Malgun maddesi)
- `docs/arastirma/1.2-adlar-silahlar-atlar.md` (gerekirse, binekler)
- Kod yalnız okumak için: `oyun/src/malgun.ts`, `oyun/src/malgunModel.ts`, `oyun/src/kurtModel.ts`, `assets/LISANSLAR.md`

## Uzmanlar (A.6)
- `kultur-danismani`: hayvanın kimliği (destan dizeleri), uyarlama notu → ONAY/RET.
- `savas-tasarimcisi`: hücum tasarımı, aşama yeri → ONAY/RET.
- `kostum-tasarimci` ve `konsept-sanatcisi`: görünüş brief'i ve Meshy komutu.
- `rig-animasyon` ve `teknik-sanatci`: iskelet, klip listesi, bütçe → ONAY/RET.
- `meshy-uzmani`: üretim planı ve kredi hesabı (üretim yapmaz) → ONAY/RET.
- `kural-bekcisi`: sonda belgeyi kesin kurallarla karşılaştırır → ONAY/RET.

## Bitti sayılması için
- [x] `docs/teknik/katir-hazirlik.md` yazıldı: kısa özet + kaynaklı ayrıntı + "Kullanıcıya sorulacaklar"
- [x] Hayvanın kimliği destan dizesiyle alıntılı (ya da "doğrulanmadı")
- [x] Kredi hesabı kalem kalem, toplam ve yedek payı; o anki bakiye
- [x] Oyun koduna dokunulmadı, kredi harcanmadı
- [x] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)

- **Belge:** `docs/teknik/katir-hazirlik.md` (kısa özet + kaynaklı ayrıntı + 7 soru). Görsel yok (`katir-gorseller/` açılmadı).
- **Hayvan: boz katır** ✅ Karalayev cilt 1 (archive.org OCR): "Боз качырга мингизсе, / Айбандан күлүк чоң эшек" (L.61351–61352 civarı; ±4 satır kayma). "Чоң эшек" benzetme. Destanda Malgun katıra binemez; Sırgak Narkesken'le katırı vurur (L.61617–61652). Sagımbay/Radloff: doğrulanmadı.
- **Dövüş:** katır ayrı düşman, Malgun binmez; yalnız Aşama 2'nin ikinci yarısı; duvara paralel ~20 m kırmızı hücum, 2 sn sendeleme penceresi (katıra vurulur), can 90, çöker (kaçmaz, #91); aşama 3 ve deneme alanında yok. Sayılar tasarım önerisi ⚠️.
- **Kredi (harcanmadı):** beklenen 112 (en az 85, en çok 182), önerilen tavan 150. Bakiye 527 (GET, 2026-12-18). Bütçe 698k + 16k = 714k üçgen (%95), ~256 çizim.
- **Uzman onayları:** kültür ONAY; savaş koşullu ONAY (+ geometri düzeltmesi ONAY); kostüm ONAY; konsept koşullu ONAY; teknik sanatçı koşullu ONAY; iskelet-animasyon koşullu ONAY; Meshy uzmanı ONAY (ara plan); sinematograf koşullu ONAY; kural bekçisi RET → ONAY. Engelleyici kalmadı.
- **Ana sayfaya sorulacak:** (1) hayvan: boz katır önerilir; (2) kredi tavanı 150; (3) katırın ölümü: oyuncu yere serer / Sırgak vurur; (4) katır yıkılınca ödül; (5) kürk rengi; (6) aşama 3'te katır yok; (7) hücum çizgisi #104'ü değiştirir mi (dinamik 3–6,5 m önerilir). Ayrıca: 3.2 ve Kart 16'daki "eşek" ifadeleri "boz katır" olarak düzeltilmeli; destanda Malgun'un ayrıca "ev gibi aybalta"sı var (L.61658), gürzle ilişkisi ayrı konu; A.8 yapımcı adımı ekipte ajan olmadığı için uzman listesiyle kapatıldı; Meshy at klipleri ve `rig_type`/v1 kapanışı doğrulanmadı (meshy.ai bu oturumda açılmadı).
- Oyun koduna dokunulmadı; kredi harcanmadı.

