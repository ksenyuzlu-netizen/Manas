# Kart 22: Temel 1: telefon raporu, deneme makinesi, lisans ve temizlik
Durum: bitti · telefon: bekliyor
Dal: claude/is-temel-1   (yayın dalına dokunulmaz, F.2)
Dayanak: Karar #111 (temel denetimi ve kullanıcı seçimleri), denetim belgesi `docs/denetim/2026-12-18-temel-denetimi.md` (kanıtlar "Teknik ek"te: P2, P4, P6, P7, C1, C10, Z2, Z10, V1, V4, V5, M10)

Temel denetiminin üç küçük işi tek kartta. Üçü ayrı dosyalara dokunur. Oyunun görünüşü ve davranışı DEĞİŞMEZ.

## Ne yapılacak
### A. Telefon raporu (kullanıcı bununla tek seferde telefonda deneyecek)
1. "Raporu kopyala" bütün oturumu özetlesin (şu an son 60 sn; `gosterge.ts:396`). Eklenecekler:
   - her saniyeye bölüm, parça ve son kayıt noktası;
   - en kötü 5 saniye ve nerede olduğu;
   - parça başına en düşük ve ortalama FPS;
   - açılış süreleri: ilk kare ms, bütün modeller ms, inen MB;
   - doku belleği tahmini (MB);
   - cihaz bilgisi (ekran boyutu, pixelRatio, tam ekran mı).
2. Gösterge panelinde iki deneme düğmesi olsun, dokunmatikle çalışsın:
   - "Keskinlik" 2 / 1,5 / 1;
   - "Gölge" aç / kapa.
   - Seçim rapora yazılsın. Varsayılanlar bugünkü değerler, değişmez.
3. Rapor metni kısa ve tek parça olsun: kullanıcı kopyalayıp sohbete yapıştıracak. Çok uzunsa özet + ayrıntı.

### B. Deneme makinesi ve kabul betiği
1. Zaman sınırları:
   - `deneme.yml` 30 → 60 dk;
   - `oyun-pages.yml` derle ve yayınla işlerine 60 dk sınır.
2. CI'da gereksiz çift derleme kalksın. Playwright tarayıcısı önbelleğe alınsın.
   - Madde 1'in "üretimde window.oyun yok" kontrolü dist üzerinde korunur.
   - Deneme sonuçları değişmez.
3. `deneme.yml` paths'e `.github/workflows/**` eklensin.
4. `araclar/kart-kabul.sh`:
   - yalnız "- `yol`" ile başlayan satırın ilk ters tırnağı izinli sayılsın;
   - satırda "DEĞİŞMEZ" ya da "dokunulmaz" geçen yol izinli sayılmasın;
   - kartın "Bitti sayılması için" bölümünde işaretlenmemiş kutu varsa RET;
   - CI düşmüşse düşen işin adı yazılsın.
   - Hatalı bir örnekle (geçici dal ya da yerel sahte kart) bir kez denensin; sonuç Sonuç'a yazılsın.
5. **Lisans kapısı:** `araclar/lisans-kontrol.sh`.
   - `oyun/public/` altındaki her izli dosyanın adı `assets/LISANSLAR.md`'de geçmiyorsa hata versin.
   - `oyun-pages.yml` deneme kapısından önce çalıştırsın.

### C. Lisans ve temizlik
1. `assets/LISANSLAR.md`'ye eksik kayıtlar yazılsın:
   - eksikler: albarsti.glb, albarsti_sac.glb, almambet.glb, kalkanli.glb, kocacas.glb, kurt.glb, kurt_onder.jpg, malgun.glb, okcu.glb;
   - yarımlar tamamlansın: yagmaci, gozcu, tufekci;
   - kaynak bilgisi için: `docs/teknik/8.4-almambet-plani.md`, `docs/teknik/8.5-patronlar-plani.md`.
2. **Meshy iş numaraları:**
   - Meshy API'den yalnız GET ile (kredi harcamadan) bu hesabın geçmiş işleri listelensin; her oyun modeline iş numarası ve tarih Not sütununa yazılsın.
   - Başlık "Authorization: Bearer proxy-injected".
   - Bulunamayan "bulunamadı" diye yazılır.
   - Meshy'nin eski işleri ne kadar sakladığı belgede aranır, Sonuç'a yazılır.
3. Kullanılmayanlar kaldırılsın:
   - `oyun/public/dokular/saribel/` içinde kodda kullanılmayan 10 doku (önce grep ile kanıtla);
   - `oyun/package.json`'da kullanılmayan `recast-navigation`, `@recast-navigation/three`, `three-mesh-bvh` (grep 0 ise).
4. `oyun/` kökündeki izli inceleme dosyaları (16 html, 4 png):
   - Kodda ya da belgede bağlantısı olanlar `docs/gorsel/inceleme/` altına taşınır, bağlantıları güncellenir; kullanılmayanlar silinir.
   - Geliştirme sunucusu ve deneme seti bunlara bağlıysa dokunulmaz, Sonuç'a yazılır.

Kapsam dışı:
- deneme setinin bölünmesi (Kart D, sonraki)
- bölüm altyapısı (Kart F)
- dikey dilim
- ham model dosyalarının saklanması (ana sayfa yapar; iş sayfasında bu dosyalar yok)
- yeni model, kredi

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `oyun/src/gosterge.ts`
- `oyun/src/main.ts` (yalnız rapor için açılış ölçümü ve keskinlik/gölge ayarının uygulanması)
- `oyun/src/ayarlar.ts`
- `.github/workflows/oyun-pages.yml`
- `.github/workflows/deneme.yml`
- `araclar/kart-kabul.sh`
- `araclar/lisans-kontrol.sh` (yeni)
- `assets/LISANSLAR.md`
- `oyun/public/dokular/saribel/` (yalnız kullanılmayanları silmek için)
- `oyun/package.json`
- `oyun/package-lock.json`
- `oyun/*.html` (yalnız taşımak ya da silmek için)
- `oyun/*.png` (yalnız taşımak ya da silmek için)
- `docs/gorsel/inceleme/` (yeni)
- `docs/teknik/8.2-manas-model-plani.md` (yalnız taşınan dosyaların bağlantıları)
- `oyun/deneme/deneme.mjs` (yalnız madde 1'in dist kontrolü ya da yeni gösterge düğmelerinin dokunmatik denemesi için en az değişiklik)
- `docs/kartlar/22-temel-olcum-ci-lisans.md`
- `docs/kartlar/22-gorseller/`

## Geçerli kurallar
- A.6 uzman denklemi; #67 bulgular "engelleyici"/"küçük".
- D.1 her dosyanın kaynağı ve lisansı yazılır; D.2 yalnız Meshy ücretli plan çıktısı.
- E.1 telefon sınırları; varsayılan keskinlik ve gölge değişmez.
- **Var olan 76 deneme maddesi aynen geçer.** Parmak izi değişmemeli: değişirse nedeni Sonuç'a yazılır.
- Kredi YOK (Meshy'de yalnız GET).
- Commit sonunda yalnız "Co-Authored-By: Claude <noreply@anthropic.com>"; model adı ve kişisel bilgi yazılmaz. Yalnız kendi dalına push.

## Okunacak belgeler (yalnız bunlar)
- bu kart
- `docs/denetim/2026-12-18-temel-denetimi.md` (yalnız "Teknik ek"teki P2, P4, P6, P7, C1, C10, Z2, Z10, V1, V4, V5, M10)
- `docs/teknik/6.3-performans-gostergesi.md`
- Kod gerektiği kadar.

## Uzmanlar (A.6)
- `teknik-sanatci`: rapor içeriği, keskinlik/gölge düğmeleri, açılış ölçümü, doku belleği tahmini → ONAY/RET.
- `testci`: deneme seti 2 tur + GitHub dal denemesi; kart-kabul.sh hatalı örnek denemesi.
- `kural-bekcisi`: lisans kayıtları (D.1), silinen dosyalar, kart-kabul kuralları → ONAY/RET.

## Bitti sayılması için
- [x] Rapor bütün oturumu özetliyor; 874×402 dokunmatikle "Raporu kopyala" denendi; örnek rapor metni Sonuç'ta
- [x] Keskinlik ve gölge düğmeleri dokunmatikle çalışıyor, rapora yazılıyor; varsayılanlar aynı
- [x] CI zaman sınırları 60 dk; çift derleme yok; tarayıcı önbellekte
- [x] kart-kabul.sh: "DEĞİŞMEZ" yol izinsiz, boş kutu RET; hatalı örnekle denendi
- [x] lisans-kontrol.sh yayın kapısında; `oyun/public/` altındaki her dosya LISANSLAR'da
- [x] Meshy iş numaraları yazıldı (ya da "bulunamadı")
- [x] Kullanılmayan dokular, kitaplıklar ve kök dosyalar temizlendi (grep kanıtı Sonuç'ta)
- [x] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [x] `cd oyun && npm run deneme` 2 tur 76/76; GitHub dal denemesi (deneme.yml) yeşil
- [x] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)

**Özet:** Rapor bütün oturumu özetliyor, keskinlik/gölge düğmeleri eklendi, CI 60 dk + tek derleme + tarayıcı önbelleği, kart-kabul.sh kuralları sıkılaştı, lisans kapısı yayında, eksik lisans kayıtları yazıldı, kullanılmayanlar silindi. Oyunun görünüşü ve davranışı değişmedi (varsayılan keskinlik 2, gölge açık).

### A. Telefon raporu
- `gosterge.ts`: her saniye `{fps, en uzun kare, bölüm, parça, kayıt}` saklanır (bütün oturum). Rapor başında ÖZET, sonra AYRINTI (eski satırlar aynen).
- Parça oyuncunun x'inden: P2 x > 46 (`harita.ts` PARCA2_SINIRI), P3 x > 146 (J'nin doğusu). Deneme alanında "deneme - -".
- Açılış: ilk kare = sayfa açılışından ilk çizilen kareye ms. Modeller = `THREE.DefaultLoadingManager.onLoad` (ilk tamamlanma; sonradan yüklenen varsa "son" ayrı). İnen MB = `transferSize` (önbellekten 0), yanında önbellek dahil boy.
- Doku belleği: sahnedeki malzeme + ortam + arka plan dokuları, en×boy×bpp (×4/3 mipmap). 5 sn önbellek. Sarı-Bel'de ~102 MB, denetimdeki elle tahminle aynı.
- Düğmeler: "Keskinlik 2 / 1,5 / 1" (`setPixelRatio(min(dpr,k))`), "Gölge: açık/kapalı" (güneşin `castShadow`'u; `main.ts` bağlar). Seçim saklanmaz, rapora "Deneme ayarı" satırı olarak girer.
- Deneme (Playwright, swiftshader, 874×402, `hasTouch`+`isMobile`, `tap`): oran 2 → 1,5 → 1 değişti; gölge kapanınca Manas'ın gölgesi kayboldu; "Raporu kopyala" → "Kopyalandı", panoda rapor. Görsel: `22-gorseller/panel-dugmeler.jpg`.
- Örnek rapor başı (Sarı-Bel, yazılım GPU'su olduğu için FPS düşük):
```
Kökcal performans raporu · sürüm 93558ae · 2026-12-18 17:24
— ÖZET (bütün oturum) —
Oturum 0:51 ölçüldü · ort 2 FPS · en düşük 1 FPS (0:05, saribel P1 K1) · 55 altı 51 sn
Açılış: ilk kare 1.076 ms · bütün modeller 17.283 ms · 50 dosya · inen 8,9 MB (önbellek dahil 15,6 MB)
Doku belleği ~102 MB (tahmin: sahnedeki malzeme, ortam ve arka plan dokuları; gölge haritası ve sahneye girmemiş modeller hariç) · GPU'da 46 doku
Deneme ayarı: keskinlik 1 (piksel oranı 1,00, çizim 874×402) · gölge kapalı
Cihaz: ekran 874×402, piksel oranı 3, tam ekran hayır
Parça başına FPS (en düşük / ort / süre):
  saribel P1: 1 / 2 / 0:51
En kötü 5 sn (zaman · FPS · en uzun kare · yer):
  0:05 · 1 · 1.687 ms · saribel P1 K1
  ...
Yer çizelgesi: 0:00 saribel P1 K1
Dakika ort FPS: 2
— AYRINTI (şu an) —
FPS 4 · kare 259.3 ms · ... (eski satırlar)
```
- Uzun oturumda kısa kalsın diye: yer çizelgesi en çok 30 geçiş, dakika ortalamaları tek satır, ham saniyeler yalnız son 60 sn.

### B. Deneme makinesi
- `deneme.yml` 30 → 60 dk; `oyun-pages.yml` derle ve yayinla işlerine 60 dk.
- Çift derleme kalktı: iş akışı `npm run build` (tsc + vite) bir kez çalıştırır, deneme seti `DENEME_DERLENDI=1` ile derlemeyi atlar. Madde 1'in "üretimde window.oyun yok" sayımı dist üzerinde her durumda koşar (`DENEME_DERLENDI=1 DENEME_SADECE=1` ile denendi: ✅). Önce: tsc 3, vite 2 kez; şimdi tsc 1, vite 1.
- Yayında sıra: build → lisans kapısı → deneme seti → yükleme (eskiden deneme → build; yüklenen dist aynı build).
- Playwright tarayıcısı `actions/cache@v4` ile `~/.cache/ms-playwright` (anahtar: sürüm 1.63.0). Önbellek varsa yalnız `install-deps`.
- `deneme.yml` paths: `oyun/**`, `.github/workflows/**`. `oyun-pages.yml` paths'e LISANSLAR.md ve lisans-kontrol.sh eklendi.
- `kart-kabul.sh`:
  - İzinli yol yalnız "- `yol`" satırının ilk ters tırnağı; DEĞİŞMEZ/dokunulmaz geçen satır izin vermez.
  - "Bitti sayılması için"de boş kutu → RET.
  - CI düşerse düşen iş ve adım yazılır.
  - CI commit'i `oyun/` ve `.github/workflows/` yollarıyla aranır (deneme.yml ile aynı).
  - Tek nedende sonda kalan "; " düzeltildi.
- Hatalı örnek denemesi (ana dalın geçici kopyasında sahte Kart 99, bu dala karşı):
  - `` `oyun/src/gosterge.ts` DEĞİŞMEZ `` izinsiz çıktı.
  - "Not: `oyun/public/` açıklamada" satırı izin vermedi.
  - "`oyun/package.json` ve `oyun/package-lock.json`" satırında yalnız ilki sayıldı.
  - Boş kutu yakalandı. Sonuç: `RET: izinsiz dosya: ... oyun/src/gosterge.ts; Bitti bölümünde 1 işaretlenmemiş kutu; deneme.yml: queued #22`.
  - Düşen CI yolu, düşmüş koşu 50300695339 (claude/is-katir #19) ile: `failure #19 (düşen: dene → Deneme seti)`.
  - Doğru kart (claude/is-katir, Kart 21) → KABUL.
- `lisans-kontrol.sh` (yeni): `oyun/public/` altındaki her izli dosyanın adı LISANSLAR'da geçmezse HATA. Silmeden önce 10 dokuyu yakaladı; şimdi 31 dosya, TAMAM.

### C. Lisans ve temizlik
- LISANSLAR'a eklendi: almambet, yagmaci, okcu, gozcu, tufekci, kalkanli, kurt, kurt_onder.jpg, malgun, kocacas, albarsti + albarsti_sac, manifest.webmanifest. Satır 8 ("geçici şekiller") güncellendi. Kaynaklar: 8.4 ve 8.5 planları.
- Unity efektlerinin CC0 kanıtı (kural bekçisi sorusu) eklendi. Unity sayfası yeniden okundu; 6 kaynak zip'in hepsi CC0 yayın sayfasında tek tek bağlantılı.
- **Meshy iş numaraları** (yalnız GET, kredi 0):
  - Bulunanlar Not sütununda:
    - katır: multi-image-to-3d 01a2890b…, rigging 01a2890c…, 2 klip;
    - Kart 13 klipleri: 3 kullanılan + 4 aday;
    - Kart 14: Push_Forward_and_Stop 01a27eed….
  - Eşleme klip dosya adıyla doğrulandı. Öbür modeller "bulunamadı".
  - Neden: liste 2026-12-16 11:14 UTC'den eskisini vermiyor. Meshy, Enterprise olmayan hesaplarda API işlerini en çok 3 gün saklar (docs.meshy.ai asset-retention sayfası; API'deki `expires_at` = bitiş + 3 gün).
  - Hesap başka projelerle ortak; listedeki öteki işler bu oyunun değil.
- Silinenler (grep kanıtı):
  - Saribel dokuları: `sahne.ts:97` yalnız `${ad}_renk.webp` yükler; `doku(` yalnız 'kuru-cayir' (:143) ve 'toprak-patika' (:185) ile çağrılır. 10 dosya silindi: cakil_* 3, kumtasi-kaya_* 3, kuru-cayir_normal/puruz, toprak-patika_normal/puruz (≈3,0 MB).
  - Kitaplıklar: `grep -rn "recast\|mesh-bvh" oyun/src oyun/deneme oyun/index.html oyun/vite.config.ts` = 0. `npm uninstall recast-navigation @recast-navigation/three three-mesh-bvh` yapıldı.
  - Kök dosyalar: 4 izli png (100-ocak, 71-engel, 72-agir, 72-vurus) hiçbir yerde bağlantılı değil (grep 0), silindi.
  - 16 html depoda hiç izlenmemiş: `git ls-files` yalnız index.html, geçmişte de yok; `.gitignore`'da. 8.2:60 da "depoda yok" diyor. Taşınacak dosya yok, `docs/gorsel/inceleme/` açılmadı, 8.2 değişmedi.
  - Geliştirme sunucusu ve deneme seti bunlara bağlı değil.

### Deneme
- `npx tsc --noEmit && npm run build`: geçti (yalnız 800 kB parça uyarısı, eskiden de var).
- Değişiklik öncesi taban: 76/76, parmak izi f37329939d32.
- `npm run deneme` (testçi), iki tur da 76/76, parmak izi f37329939d32. Tabanla aynı. Tur 1: 718 sn, tur 2: 713 sn.
- GitHub dal denemesi (deneme.yml) #23 (koşu 50351027578, commit 6b528b5): **success**, 76/76, parmak izi f37329939d32. Toplam 28 dk; deneme seti 27:10. Önceki #22 yeni push yüzünden iptal edildi. Bu koşuda Playwright önbelleği yoktu (ilk koşu), kuruldu ve kaydedildi; sonraki koşular önbellekten alır.

### Uzman onayları (A.6)
- teknik-sanatci: **ONAY**, engelleyici yok. Küçükler düzeltildi: inen MB yorumu/kodu, doku hesabına 5 sn önbellek, rapora "tahmin" kapsamı. Kalan küçükler (#67):
  - ShaderMaterial uniform dokuları ve gölge haritası sayılmıyor (az sayar).
  - Modeller sırayla yüklenirse onLoad erken gelebilir.
  - Keskinlik düğmesine basınca bir kerelik takılma olur.
  - Başka bölümde ikinci gölgeli ışık olursa gölge düğmesi onu kapatmaz.
- kural-bekcisi: önce **RET** (engelleyici: Unity efektlerinde dosya bazında CC0 kanıtı yok). Kanıt eklendi, CI yolu düzeltildi, sonra **ONAY**.
- testci: tsc + build geçti; 2 tur 76/76, parmak izi aynı; madde 1 dist denetimi ✅.

### Açık kalanlar (ana sayfaya sorulacak)
- Karar #90 ve Kart 02-04 recast/bvh'yi hâlâ "kurulu" diyor; denetim M10 karar güncellemesi istiyor. Karar günlüğü bu kartın dosyası değil.
- `kart-kabul.sh`'deki depo adı sabiti (kullanıcı adı içeriyor) kişisel bilgi kuralına göre değerlendirilsin. Önceden vardı, değiştirilmedi.
- `lisans-kontrol.sh` yalnız adın geçtiğine bakar, kaynak/lisans sütununun doluluğuna bakmaz (kartın istediği kadar).
- Normal haritası kullanmama kararının teknik belgeye yazılması (denetim P9/V5) bu kartın dosyası değil.
- Telefon denemesi: iPhone'da "Raporu kopyala", keskinlik ve gölge düğmeleri ana sayfada bekliyor.
