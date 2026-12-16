# Kart 10: Düzen iyileştirme (otomatik yayın kapısı, kart kabul betiği)
Durum: açık
Dal: claude/is-duzen   (yayın dalına dokunulmaz, F.2)
Dayanak: kullanıcı isteği 2026-12-16 ("kurduğumuz düzende yapılabilecek her şeyi daha iyi yap"); Kural F.6 (yayından önce deneme seti), F.7

## Neden
Bugün deneme seti yalnız ana sayfa elle çalıştırınca koşuyor. Unutulursa ya da yanlış dal gönderilirse bozuk oyun yayına çıkabilir. Kart kabulünde de izinli dosya denetimi elle yapılıyor. Amaç: bozuk şeyin yayına çıkmasını **makine düzeyinde** imkânsız yapmak ve ana sayfanın her kartta aynı adımları tek komutla, hatasız yapması.

## Ne yapılacak
1. **Yayın kapısı:** `.github/workflows/oyun-pages.yml` içinde derleme işinde, yüklemeden ÖNCE: `npx tsc --noEmit` ve deneme seti (`npm run deneme`). Biri geçmezse yükleme ve yayın OLMAZ; eski sürüm yayında kalır.
   - Playwright `package.json`'a EKLENMEZ (yerel ortamda başka sürüm tarayıcıyı bulamaz). CI'da yalnız: `npm i --no-save playwright@1.63.0` ve `npx playwright install --with-deps chromium`. Sürüm yerel ortamla aynı (1.63.0).
   - Tetikleyiciye `docs/**` EKLENMEZ (yalnız belge değişikliği yayın yapmasın).
2. **Dal denemesi:** yeni `.github/workflows/deneme.yml`: `claude/is-*` dallarına `oyun/**` değişen her push'ta tsc + build + deneme seti çalışır; yayın YAPMAZ. Böylece iş sayfasının sonucu bağımsız bir makinede de doğrulanır. Bu kartın kendi dalı bunu ilk kez çalıştırarak kanıtlar.
3. **Kart kabul betiği:** yeni `araclar/kart-kabul.sh <dal> <kart-dosyası>`:
   - `git fetch origin <dal>`; değişen dosyaları (`git diff --name-only HEAD...FETCH_HEAD`) kartın "Dokunulabilecek dosyalar" bölümündeki listeyle karşılaştırır (klasör ve `*` kalıpları desteklenir; kartın kendisi ve `docs/kartlar/NN-gorseller/` her zaman serbest).
   - Kartın `Durum:` satırı "bitti" mi bakar.
   - Dalın son commit'i için GitHub'daki `deneme.yml` sonucunu okur (`gh api .../actions/runs?branch=<dal>`): success / failure / yok.
   - Birleştirme YAPMAZ, push YAPMAZ. Sonunda tek satır: `KABUL` ya da `RET: <neden>`.
4. **Kalıp:** `docs/kartlar/KALIP.md` sonuna "İş sayfası açılış metni" bölümü: ana sayfanın her iş sayfasına verdiği sabit talimat (yalnız kartı oku; yalnız izinli dosyalar; karar ve kullanıcı sorusu yok; uzmanları Agent ile çağır; Meshy kredisi yalnız kartta yazıyorsa; bitince Durum "bitti", Sonuç; yalnız kendi dalına push; commit sonuna yalnız `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; "@parent"a 5 satırlık Türkçe özet: ne yapıldı / deneme / onaylar / açık kalanlar / değişen dosyalar). Ayrıca "Ana sayfa kabul adımları" listesi: kart-kabul.sh → görsellere bak → birleştir → yerelde deneme 2 tur → karar + pano → push → Pages sonucu → oturumu kapat → yedek kontrolü sil.

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `.github/workflows/oyun-pages.yml`
- `.github/workflows/deneme.yml` (yeni)
- `araclar/kart-kabul.sh` (yeni)
- `docs/kartlar/KALIP.md`
- `oyun/deneme/deneme.mjs` (YALNIZ CI'da çalışması için gerekirse: ör. tarayıcı yolu; maddelere ve sayılara dokunulmaz)
- bu kart (Durum ve Sonuç)

## Geçerli kurallar
- F.2: yayın dalına (`claude/festive-fermi-exa8pe`) push yok; yalnız `claude/is-duzen`.
- F.6: deneme seti yayından önce çalışır (bu kart bunu otomatikleştirir; ana sayfanın yerel 2 turu KALDIRILMAZ, ikisi birlikte).
- Oyun kodu (`oyun/src/**`) değişmez. Deneme maddeleri değişmez; 23/23 kalmalı.
- Depo herkese açık: iş akışında gizli anahtar, kişisel bilgi, model adı yok. Meshy anahtarı ya da başka sır CI'a konmaz.
- Commit ve belgede model adı ve kişisel bilgi yazılmaz.

## Okunacak belgeler (yalnız bunlar)
- bu kart, `docs/kartlar/KALIP.md`, `.github/workflows/oyun-pages.yml`, `oyun/deneme/deneme.mjs` (başı ve tarayıcı açılışı).

## Uzmanlar (A.6)
- `testci`: CI'daki deneme koşusunun sonucunu (GitHub Actions kaydı) ve yerel 2 turu denetler → ONAY/RET.
- `kural-bekcisi`: iş akışı, betik ve KALIP eklerini Kural F ve kesin kurallarla karşılaştırır → ONAY/RET.

## Bitti sayılması için
- [ ] `deneme.yml` bu kartın dalında GitHub'da çalıştı ve 23/23 geçti (koşu numarası Sonuç'a yazılır)
- [ ] Bilerek bozulmuş geçici bir commit ile `deneme.yml`'in BAŞARISIZ verdiği bir kez gösterildi, sonra o commit geri alındı (dalda bozuk kod kalmaz)
- [ ] `oyun-pages.yml` değişikliği sözdizimi olarak geçerli; deneme adımı yüklemeden önce
- [ ] `araclar/kart-kabul.sh` Kart 09 dalıyla (`claude/is-u4-tepkiler`, kart `docs/kartlar/09-u4-tepkiler.md`) denendi → izinli dosya denetimi doğru çalışıyor (birleştirme yapmadan)
- [ ] `cd oyun && npx tsc --noEmit && npm run build` geçti; `npm run deneme` 1 tur 23/23
- [ ] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)
- Ne yapıldı, uzman onayları, açık kalanlar, ana sayfaya sorulacaklar
