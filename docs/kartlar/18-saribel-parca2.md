# Kart 18: Sarı-Bel Parça 2 (balbal düzlüğü, bakış noktası ara sahnesi, sırt geçidi), bloklarla
Durum: açık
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
- [ ] Var olan 48 madde aynen geçiyor (deneme alanı ve Parça 1 değişmedi)
- [ ] Yeni deneme maddeleri (Sarı-Bel Parça 2):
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
- [ ] Ara sahne ve bölüm geçişleri dokunmatikle (tap) denendi
- [ ] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [ ] `cd oyun && npm run deneme` 2 tur hepsi geçti; GitHub dal denemesi (deneme.yml) yeşil
- [ ] 874×402 görüntüler `docs/kartlar/18-gorseller/`:
  - K2 ve balbal düzlüğü
  - balbal yakın (3 açı)
  - ara sahnenin 3 karesi (başı, Beejin görünüşü, dönüş)
  - açık sırt yolu (devriye ve tüfekçi)
  - dere yolu (kurtlar, ot)
  - Gİ3
  - iki yolun birleştiği yer ("Parça 3 yapımda")
  - yukarıdan bakış
- [ ] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)
