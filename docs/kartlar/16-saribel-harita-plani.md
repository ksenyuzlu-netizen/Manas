# Kart 16: Aşama 9.2 Bölüm 4 Sarı-Bel kuşbakışı harita planı (yalnız plan, kod yok)
Durum: bitti
Dal: claude/is-saribel-plan   (yayın dalına dokunulmaz, F.2)
Dayanak: Karar #86 (9.1 mekân listesi; ilk bölüm Sarı-Bel), #88 (bölüm kod klasörü `oyun/src/bolumler/4-saribel/`, bu kartta açılmaz)

Bu kart **yalnız plan** üretir: belge + kuşbakışı çizim. Oyun koduna dokunulmaz. Zevk, hikâye ve kültür seçimleri karar verilmeden **seçenek** olarak yazılır; kararı kullanıcı verir (ana sayfa sorar).

## Bilinenler (9.1 ve hikâye akışından, aynen)
- Bölüm 4 Sarı-Bel, ~30 dk. Dağ yolu, devin bölgesi. Beejin uzaktan ilk kez görünür (orta nokta). Patron: Malgun, tek gözlü dev; dev bir eşeğe (katıra) biner, çadır büyüklüğünde gürzü var. Kazanılan: Kırk Çilten (kurt ruhlarını çağırma). Tema: doruk ve kardeşlik.
- 4a Dağ yolu: kurt + okçu; kıvrımlı rampa. Görünüş: yüksek çayır, kar lekeleri, balbal (saygıyla, süs). Geç yaz, bulutlu.
- 4b Beejin ilk görünüş: ara sahne (orta nokta); uzakta sur.
- 4c Malgun (patron): yarım daire ~25 m, tek giriş, katır için uzun çizgi; Kırk Çilten verilir. Sarımsı kaya ve ot, kırık kemik. Öğle, sert ışık.
- Sarı-Bel'in gerçek yeri doğrulanmadı: görünüş serbest tasarım, "destandan uyarlama" notu (B.7). Destanda tek gözlü dev burada karşılarına çıkar (adı destan metinlerinde Makel/Malgun; oyunda Malgun).

## Ne yapılacak
1. **Akış ve süre:** ~30 dk'lık bölümü bölümcüklere ayır (keşif, dövüş, gizlenme, nefes, ara sahne, patron); her birinin dakika tahmini. Düşman kullanımı: oyundaki var olan düşmanlar (yağmacı, kurt, okçu, tüfekçi, gözcü, kalkanlı); E.3 (ekranda en çok 6, en çok 2 saldıran).
2. **Kuşbakışı çizim:** ölçekli (metre), yukarıdan: yol, rampalar, dövüş alanları, gizlenme otları, kayalar/siperler, balbal yerleri, Beejin'in göründüğü bakış noktası (görüş çizgisiyle), Malgun arenası (yarım daire ~25 m, tek giriş, katırın koşu çizgisi), kayıt noktaları, rüzgâr yönü (Kart 14: kurtlar rüzgârla fark eder). PNG, 874 px'ten büyük, Türkçe etiketli. Kodla (Python/SVG) üretilir; üreten betik de klasöre konur.
3. **Teknik sınırlar:** alan boyutu, görüş uzaklığı, sis, bir anda yüklenecek parça sayısı; E.1 (~1.000 çizim çağrısı, ~750 bin üçgen, 1024 px doku, en az 30 FPS). Yol bulma (U2b navmesh) gerekli mi: rampalar ve kıvrımlar için öneri.
4. **Kullanıcıya sorulacak seçenekler:** her biri 2–4 seçenek ve "önerilen", kısa gerekçeyle (ana sayfa anket yapar). Örnek başlıklar: yolun şekli (tek kıvrımlı yol / iki yollu, biri gizli), balbalların yeri ve anlamı (kültür danışmanının saygı sınırı içinde), Beejin görünüşünün anı, gizli yerler ve keşif ödülü (E.4: rastgele ganimet yok), Malgun öncesi nefes alanı.
5. **Kültür denetimi:** balbal kullanımı (saygı, B.1, B.6), dağ geçidi görünüşü (Tanrı Dağları/Altay benzeri, uyarlama notu), kaynaklı; doğrulanamayan "doğrulanmadı".

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `docs/mekan/9.2-saribel-harita.md` (yeni)
- `docs/mekan/9.2-gorseller/` (yeni klasör: çizim PNG'leri ve üreten betik)
- `docs/kartlar/16-saribel-harita-plani.md`

## Geçerli kurallar
- A.6 uzman denklemi; A.8/#67 bulgular "engelleyici"/"küçük". Kaynaksız öneri yok; doğrulanamayan "doğrulanmadı".
- B.1 Manas ile alay yok; B.6 kutsal mekân savaş alanı yapılmaz; B.7 her sapma belgelenir ("uyarlamadır"); B.8 destan bilgisi kaynakla.
- E.1 telefon sınırları; E.2 saldırı dili; E.3 en çok 6 düşman / 2 saldıran; E.4 rastgele ganimet yok.
- #91 kaçan düşman yok (kurtlar istisna #96).
- Oyun koduna dokunulmaz; deneme seti bu kartta koşmaz (kod değişmez).
- Commit ve belgede model adı ve kişisel bilgi yazılmaz. Yalnız kendi dalına push.

## Okunacak belgeler (yalnız bunlar)
- bu kart. Gerekirse yalnız şu bölümler: `docs/mekan/9.1-mekan-listesi.md` (Bölüm 4 satırları), `docs/hikaye/2.5-bolum-bolum-akis.md` (Bölüm 4 satırı), `docs/arastirma/1.4b-mekan-ve-ortam.md` (Sarı-Bel satırı). Oyun kodu yalnız ölçü için (düşman fark etme uzaklıkları, Malgun arenası) okunabilir.

## Uzmanlar (A.6)
- `savas-tasarimcisi`: akış, dövüş alanları, düşman dağılımı, zorluk eğrisi, Malgun arenası → ONAY/RET.
- `kultur-danismani`: balbal, geçit görünüşü, adlar, uyarlama notları (kaynaklı) → ONAY/RET.
- `sinematograf`: Beejin bakış noktası, ışık (geç yaz bulutlu / öğle sert), kamera ve kadraj, kapatan nesneler → ONAY/RET.
- `teknik-sanatci`: alan boyutu, görüş uzaklığı, bütçe, yol bulma ihtiyacı → ONAY/RET.
- `kural-bekcisi`: belgeyi kesin kurallarla karşılaştırır → ONAY/RET.

## Bitti sayılması için
- [x] `docs/mekan/9.2-saribel-harita.md`: akış tablosu (dakika), alanlar ve ölçüleri, düşman yerleşimi, gizli yerler, kayıt noktaları, teknik sınırlar, kaynaklar
- [x] Kuşbakışı çizim PNG (ölçekli, Türkçe etiketli) + üreten betik
- [x] "Kullanıcıya sorulacaklar" bölümü: her soru 2–4 seçenek, önerilen işaretli, gerekçesi tek satır
- [x] Beş uzmanın onayı belgede
- [x] Kod değişmedi (`git diff --name-only` yalnız izinli dosyalar)

## Sonuç (iş sayfası doldurur)
- **Ne yapıldı:** `docs/mekan/9.2-saribel-harita.md` (30 dk akış tablosu, alan ölçüleri, düşman yerleşimi, 3 gizli yer, 3 kayıt noktası, ışık/kamera, teknik sınırlar, kaynaklar, 6 soru). Çizim `docs/mekan/9.2-gorseller/saribel-kusbakisi.png` (1330×980, 1 m = 5 px, Türkçe etiketli, arena ×2,4 ek kutusu), üreten betikler `saribel_ciz.py` + `saribel_png.js` (+ SVG).
- **Uzman onayları:** savaş tasarımcısı ONAY (ilk RET hesap hatasıydı, geri çekti) · kültür danışmanı ONAY · sinematograf ONAY (arena kamerası 14–16 m plana yazıldı) · teknik sanatçı ONAY (navmesh gerekmez, yol düğümleri) · kural bekçisi ONAY (ilk RET'in üç engelleyicisi giderildi). Ayrıntı: belgede Ek A.
- **Açık kalanlar (yapım kartına):** `zeminY(x,z)` yükselti işlevi; yol düğümleri + görünmez kenar engelleri; katır hücumu 21 m (kodda `HUCUM_YOL` 11 m); sürü boyutu ayarı (3 kurt); bölüme bağlı sis/ışık; bütçe ölçümü iPhone'da (tahminler doğrulanmadı).
- **Ana sayfaya sorulacak (belge §9):** 1 yolun şekli · 2 balbalların yeri · 3 Beejin'in ilk görünüş anı · 4 gizli yer sayısı ve ödül türü · 5 Malgun öncesi nefes alanı · 6 katır koşu çizgisi. Her birinde önerilen işaretli.
- Kod değişmedi; deneme seti koşmadı (beklenen).
