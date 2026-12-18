# Kart 22: Temel 1: telefon raporu, deneme makinesi, lisans ve temizlik
Durum: açık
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
- [ ] Rapor bütün oturumu özetliyor; 874×402 dokunmatikle "Raporu kopyala" denendi; örnek rapor metni Sonuç'ta
- [ ] Keskinlik ve gölge düğmeleri dokunmatikle çalışıyor, rapora yazılıyor; varsayılanlar aynı
- [ ] CI zaman sınırları 60 dk; çift derleme yok; tarayıcı önbellekte
- [ ] kart-kabul.sh: "DEĞİŞMEZ" yol izinsiz, boş kutu RET; hatalı örnekle denendi
- [ ] lisans-kontrol.sh yayın kapısında; `oyun/public/` altındaki her dosya LISANSLAR'da
- [ ] Meshy iş numaraları yazıldı (ya da "bulunamadı")
- [ ] Kullanılmayan dokular, kitaplıklar ve kök dosyalar temizlendi (grep kanıtı Sonuç'ta)
- [ ] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [ ] `cd oyun && npm run deneme` 2 tur 76/76; GitHub dal denemesi (deneme.yml) yeşil
- [ ] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)
