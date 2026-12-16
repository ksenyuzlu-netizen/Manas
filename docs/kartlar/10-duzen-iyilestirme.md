# Kart 10: Düzen iyileştirme (otomatik yayın kapısı, kart kabul betiği)
Durum: bitti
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
- [x] `deneme.yml` bu kartın dalında GitHub'da çalıştı ve 23/23 geçti (koşu numarası Sonuç'a yazılır)
- [x] Bilerek bozulmuş geçici bir commit ile `deneme.yml`'in BAŞARISIZ verdiği bir kez gösterildi, sonra o commit geri alındı (dalda bozuk kod kalmaz)
- [x] `oyun-pages.yml` değişikliği sözdizimi olarak geçerli; deneme adımı yüklemeden önce
- [x] `araclar/kart-kabul.sh` Kart 09 dalıyla (`claude/is-u4-tepkiler`, kart `docs/kartlar/09-u4-tepkiler.md`) denendi → izinli dosya denetimi doğru çalışıyor (birleştirme yapmadan)
- [x] `cd oyun && npx tsc --noEmit && npm run build` geçti; `npm run deneme` 1 tur 23/23
- [x] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)
- **Yayın kapısı:** `oyun-pages.yml` derleme işinde `npm ci` → tsc → Playwright 1.63.0 (`--no-save`, `install --with-deps chromium`) → `npm run deneme` → build → yükleme. Biri düşerse yükleme ve yayın olmaz. Tetikleyici değişmedi (docs/** yok).
- **Dal denemesi:** yeni `deneme.yml` (`claude/is-*`, `oyun/**` ya da kendisi değişince; tsc + build + deneme; yayın yok; aynı dalda eski koşu iptal edilir).
  - Koşu #1 (d7c5723): success, 23/23. Koşu #2 (00dbd5e, kasıtlı tür hatası `oyun/src/_kapi_denemesi.ts`): **failure**, tsc adımında düştü, sonraki adımlar atlandı. Koşu #3 (9c02452, geri alma): success, 23/23. Dalda bozuk kod yok (net fark oyun/src'ye dokunmuyor).
- **Kart kabul betiği:** `araclar/kart-kabul.sh <dal> <kart>`: izinli dosya (tam yol, klasör/, `*` kalıbı; kart ve `NN-gorseller/` serbest), Durum (dalın kendi kart kopyasından), deneme.yml sonucu (dalın son commit'i). Birleştirme/push yok; son satır KABUL / RET: neden. CI "yok" ise yalnız `oyun/` değişmediyse kabul edilir (belge kartları için).
  - Kart 09 denemesi (birleşme öncesi taban 0a4df2d'den): 18 değişen dosya, izinsiz 0, Durum bitti; sonuç `RET: oyun/ değişti ama deneme.yml koşusu yok` (beklenen: Kart 09 zamanında deneme.yml yoktu). Yanlış kartla (07) denenince izinsiz dosyaları doğru listeledi. Bugünkü yayın dalından çalıştırılınca (zaten birleşmiş) 0 değişiklik → KABUL.
- **KALIP:** "İş sayfası açılış metni" ve "Ana sayfa kabul adımları" (9 adım) eklendi.
- **Deneme (yerel):** tsc + build geçti; deneme 23/23 (testçi 2 tur daha: 23/23, 23/23, parmak izi iki turda aynı 07da4ca82d73).
- **Uzman onayları:** testci ONAY (CI #1/#2/#3 kayıtları, yerel 2 tur, YAML sözdizimi, deneme adımı yüklemeden önce). kural-bekcisi ONAY (yayın dalı dokunulmadı, docs/** tetikleyicide yok, Playwright package.json'da yok, sır/model adı yok, oyun/src değişmedi, betik birleştirme/push yapmıyor; bekçinin git'le doğrulayamadığı 1 ve 5. maddeler iş sayfasınca `git diff --stat f2422f9 HEAD` ile doğrulandı: yalnız 4 izinli dosya).
- **Ana sayfaya sorulacak:** (1) kural-bekçisi notu: betik ve KALIP'taki `gh api` komutları depo sahibinin hesap adını içeriyor (depo zaten herkese açık; istenirse `gh repo view --json nameWithOwner` ile alınabilir). (2) `deneme.mjs` değişmedi; CI'da tarayıcı yolu ayarı gerekmedi. (3) CI'da deneme ~120-160 sn sürüyor; Pages yayını bu kadar gecikir.
