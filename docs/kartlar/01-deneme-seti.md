# Kart 01: Deneme seti
Durum: açık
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
- [ ] `npm run deneme` mevcut oyunda bütün maddeleri ✅ geçiyor (geçmeyen varsa nedeni sonuçta)
- [ ] 3 tekrar aynı sonuç
- [ ] testçi ve savaş tasarımcısı ONAY
- [ ] Yalnız izinli dosyalar değişti (`git diff --stat`)
- [ ] Dal `claude/is-deneme-seti`'ye gönderildi; yayın dalına dokunulmadı

## Sonuç (iş sayfası doldurur)
