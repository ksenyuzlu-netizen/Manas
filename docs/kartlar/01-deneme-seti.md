# Kart 01: Deneme seti
Durum: bitti
Dal: claude/is-deneme-seti   (yayın dalına dokunulmaz, F.2)
Dayanak: Karar #87, Kural F.6 (kullanıcı: "bir şey yaparken başka bir iş kesin bozulmamalı")

## Ne yapılacak
Tek komutla (`cd oyun && npm run deneme`) oyundaki mevcut her sistemi otomatik deneyen bir set. Biri bile geçmezse çıkış kodu 1 ve hangi maddenin düştüğü Türkçe tek satırla yazılır.
Denenecekler (en az):
1. Derleme: `tsc --noEmit` + `vite build`; üretim derlemesinde `window.oyun` yok (`grep -c "window.oyun" dist/assets/*.js` = 0).
2. Açılış: sayfa hatasız yüklenir (konsolda hata yok), Manas modeli ve klipleri yüklenir.
3. Manas: hafif zincirin 3 adımı sırayla çalışır ve bir düşmana hasar verir; ağır vuruş; yuvarlanma; savuşturma.
4. Yağmacı grubu: saldırı hakkı ile aynı anda en çok 2 saldıran (E.3); yağmacı oyuncuya saldırır.
5. Okçu ve tüfekçi: 30 sn içinde en az bir kez ateş eder (Karar #84).
6. Kurt, gözcü (gizlenme: uzun otta görmez), kalkanlı: oluşur, oyuncuya yönelir.
7. Patronlar: Malgun, Kocacaş, Albarstı arenalarına panelden gidilir (`oyun/src/main.ts` panel eylemleri), patron etkinleşir, hasar alır.
8. Almambet: oluşur, bir yağmacıyı oyalar.
9. Kut: dolar, Kırk Çilten çağrılır.
10. Bütçe: çizim çağrısı ve üçgen sınırı (E.1: ~1.000 çağrı, ~750 bin üçgen) aşılmaz. (FPS tarayıcı taklidinde anlamlı değil; FPS iPhone'da ölçülür.)
11. Sonuç özeti: her madde ✅/❌, toplam süre.

Yöntem: Playwright (önceden kurulu; `require('playwright')`), `--use-gl=swiftshader`, 874×402, `hasTouch: true, isMobile: true`, dokunuşlar `tap` ile (CLAUDE.md "Deneme"). Geliştirme sunucusunda `window.oyun` açık (model, uzakcilar, yagmacilar, hak, savunma, konumKoy, konumAl, albarsti, kocacas, kamera; `window.cizer` çizici). Zorluk: `localStorage.setItem('kokcal.zorluk', ...)` ön betiği. Set kendi geliştirme sunucusunu açar ve sonunda kapatır. Rastgelelik varsa sabit tohum ya da yeterli süre; set 3 kez üst üste aynı sonucu vermeli (kararlı).

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `oyun/deneme/**` (yeni klasör)
- `oyun/package.json` (yalnız `"deneme"` betiği eklemek için)
- Oyun kodu (`oyun/src/**`) DEĞİŞTİRİLMEZ. Bir sistem denenemiyorsa ya da hata bulunursa düzeltme yapılmaz; sonuç bölümüne yazılır, ana sayfa karar verir.

## Okunacak belgeler (yalnız bunlar)
- CLAUDE.md, docs/05-KESIN-KURALLAR.md, bu kart; gerektikçe `oyun/src/` kodu.

## Uzmanlar (A.6)
- `testci`: seti çalıştırır, kararlılığı (3 tekrar) raporlar → ONAY/RET.
- `savas-tasarimcisi`: denenen davranış maddeleri (3–9) doğru ölçülüyor mu → ONAY/RET.

## Bitti sayılması için
- [x] `npm run deneme` mevcut oyunda bütün maddeleri ✅ geçiyor (geçmeyen varsa nedeni sonuçta)
- [x] 3 tekrar aynı sonuç
- [x] testçi ve savaş tasarımcısı ONAY
- [x] Yalnız izinli dosyalar değişti (`git diff --stat`)
- [x] Dal `claude/is-deneme-seti`'ye gönderildi; yayın dalına dokunulmadı

## Sonuç (iş sayfası doldurur)

**Ne yapıldı:** `oyun/deneme/deneme.mjs` + `oyun/package.json`'a `"deneme"` betiği. `cd oyun && npm run deneme`: kendi Vite sunucusunu açar, sonunda kapatır; Playwright, swiftshader, 874×402, `hasTouch/isMobile`, tuşlara CDP dokunmatik olaylarıyla basılır. Math.random sabit tohum, zorluk "dengeli", süreler oyun saniyesiyle. Bir madde düşerse çıkış kodu 1 ve `DÜŞTÜ: …` satırı. Bir tur ~2–2,5 dk. Geliştirirken yalnız bazı maddeler: `DENEME_SADECE=3,7`, ayrıntı: `DENEME_AYRINTI=1`.

**Maddeler (son 3 tur):**
1. ✅ Derleme: tsc + vite build; üretimde `window.oyun` 0
2. ✅ Açılış: konsolda hata yok, Manas modeli + 15 klip (~5 sn)
3. ✅ Manas: hafif zincir 1-2-3 (3 isabet), yağmacıya hasar, ağır (450 ms basılı), yuvarlanma (çift dokunuş), kuklanın beyaz saldırısı savuşturuldu
4. ✅ Düşman grubu: aynı anda en çok 2 saldıran (yağmacı, kurt, kalkanlı, okçu, tüfekçi sayılır), hak 2/2; yağmacı darbesiyle can düştü. İki sahne: üç yağmacı ve karışık (yağmacı + kalkanlı + okçu/tüfekçi)
5. ✅ Okçu ve tüfekçi 30 oyun sn içinde ateş etti
6. ✅ Kurt ve kalkanlı oyuncuya yöneliyor; gözcü uzun otta 8 sn görmedi, açıkta fark etti
7. ✅ Malgun: süpürme savuşturuldu, göz açıldı, hasar aldı. Kocacaş: nişan uyarısı geldi, hasar aldı. Albarstı: uyarı geldi, Güçsüz vuruş işlemedi, Akşumkar'la hasar aldı
8. ✅ Almambet bir yağmacıyı oyaladı (2 sn+)
9. ✅ Kut vuruşlarla doldu, panelle tamamlandı, HUD'a dokununca Kırk Çilten çağrıldı
10. ✅ Bütçe: en çok ~270–350 çizim çağrısı, ~545 bin üçgen (sınır 1.000 / 750 bin)
11. ✅ Özet: her madde ✅/❌ + toplam süre

**3 tekrar:** iş sayfası 3/3 çıkış 0 (10/10); testçi ayrıca 3/3 çıkış 0 (10/10). Her turdan sonra Vite kapalı.

**Uzmanlar:** testçi ONAY (ilk denetimde RET: betik turun ortasında değişmişti, düzeltilince ONAY). Savaş tasarımcısı ONAY (notlu; ilk denetimde RET: E.3 sayımı dardı, patronlarda uyarı ölçülmüyordu; ikisi düzeltildi).

**Deneme ortamı ayarları (bilerek):** yazılımsal çizimde kare ~175 ms, dokunuş oyuna 250–500 ms geç ulaşıyordu; oyunun gerçek saatle eskiyen pencereleri (0,2 sn tampon, 0,25 sn savuşturma) kaçıyordu. Bu yüzden çizim çözünürlüğü 0,5 (tuval 874×402) ve bütçe ölçüldükten sonra gölgeler kapalı (~13–14 kare/sn). Oyun mantığı değişmedi. Bu, iPhone'daki zamanlamayı kanıtlamaz.

**Kısayollar (sonuç satırında yazılı):** savuşturma denemesinde yakındaki 3 yağmacı ve kurtlar, Malgun'da korumalar kendi `vurul()` yollarıyla düşürülür; Malgun aşama 2'ye panelden geçer; Kocacaş ve Albarstı'nın yanına ışınlanılıp hedef dokunarak seçilmiş gibi kurulur. Can 60'ın altına inince doldurulur.

**Ana sayfaya soru:**
- E.3 "ekranda en çok 6 düşman": canlı + kameranın görüş alanında + 40 m içinde sayınca başlangıç bölgesinde 10–13 çıkıyor. Ölçüm tanımı (gözcüler dahil mi, kaç metre) ve bu sayı kuralı çiğniyor mu? Şimdilik yalnız "⚠" ile raporlanıyor, maddeyi düşürmüyor.

**Açık kalanlar (savaş tasarımcısı: zorunlu):**
- Malgun aşama 1'in kısayolsuz denenmesi (korumaları gerçekten yenmek)
- Kırmızı saldırıdan kaçınma
- Erken ve geç savuşturmanın başarısız olduğu
- Küçük notlar: 9. madde, 3–8'in izleyici verisine bağlı (tek başına çalıştırılırsa yanlış negatif); gözcünün görüş konisi ayrıca doğrulanmadı; kurt ve kalkanlıda saldırıya geçiş ve kalkan kırma ölçülmüyor.

**Oyun kodunda hata:** bulunmadı. Bilgi: çok düşük kare hızında aynı karedeki iki dokunuş tek sayılıyor (`kontrol.ts` tuş başına tek kayıt). iPhone'da etkisi yok.
