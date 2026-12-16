# Kart 17: Bölüm altyapısı + Sarı-Bel Parça 1 (çayır ve kıvrımlı rampa), bloklarla
Durum: açık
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
- [ ] Var olan 40 madde aynen geçiyor (deneme alanı değişmedi)
- [ ] Yeni deneme maddeleri (Sarı-Bel): (a) bölüm yüklenir, K1'de başlanır; (b) oyuncu K1'den K2'ye yolu yürüyerek varır (otomatik yürüyüş, zeminY'de kalır, düşmez); (c) rampadaki düşmanlar yolda kalır, yamaçtan düşmez, kıvrımda takılmaz; (d) ekranda ≤6 düşman, ≤2 saldıran; (e) Parça 1'de çizim çağrısı, üçgen ve FPS bütçe içinde (sayılar Sonuç'ta)
- [ ] Bölüm seçimi dokunmatikle çalışıyor (tap ile denendi)
- [ ] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [ ] `cd oyun && npm run deneme` 2 tur hepsi geçti; GitHub dal denemesi (deneme.yml) yeşil
- [ ] 874×402 görüntüler `docs/kartlar/17-gorseller/`: K1 başlangıç, çayırda kurtlar, rampanın 3 kıvrımı (dövüş anı dahil), K2 varış, yukarıdan bakış
- [ ] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)
- Ne yapıldı, bütçe ölçüleri, zamanlama (9.3) kararları, uzman onayları, açık kalanlar, ana sayfaya sorulacaklar
