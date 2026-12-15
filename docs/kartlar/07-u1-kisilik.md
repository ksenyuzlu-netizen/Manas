# Kart 07: U1, düşmanlara kişilik ve farklı zamanda saldırı
Durum: bitti
Dal: claude/is-u1-kisilik   (yayın dalına dokunulmaz, F.2)
Dayanak: Kart 04 Sonuç, U1 ve (a) bölümü; görüntüler `04-gorseller/1-iki-yagmaci-ayni-anda.jpg`, `5-kurtlar-ayni-cember.jpg`; Karar #91, #92.

## Geçerli kurallar
- Ekranda en çok 6 düşman, aynı anda en çok 2 saldıran (E.3). Saldırı önceden okunur; uyarı süresi kişilikle DEĞİŞMEZ (savaş tasarımcısı koşulu: uyarı süresi sabit).
- Kaçan düşman YOK (kullanıcı kararı #91).
- Her karakterin hareket seti kendine özgü (E.6); bu kart klip eklemez (0 kredi).
- Telefon: çizim çağrısı artmaz.
- `cd oyun && npm run deneme` geçmeli (F.6); her yeni davranış için deneme maddesi.
- E.7: önce/sonra görüntüsüyle denetlenir.

## Ne yapılacak
1. Kart 04'teki U1 tarifine göre `kisilik.ts`: her düşmana küçük, rastgele (sabit tohumla denenebilir) kişilik farkı: hız, yanaşma açısı, bekleme süresi, cesaret (yalnız ne kadar yaklaştığı/beklediği; kaçma yok). Yürüyüş/bekleme animasyonuna faz kayması (aynı anda aynı adım atmasınlar).
2. Eşzamansız saldırı: iki düşmanın uyarıları arasında en az 0,35 sn (SaldiriHakki).
3. Takılan düşman hakkı bırakır: hak sahibi düşman ~1,5 sn oyuncuya yaklaşamıyorsa (duvara takıldı) hakkı bırakır ve yan tarafa dolanmayı dener (Kart 05 savaş tasarımcısı notu).
4. Almambet de duvar/kaya çarpışmasına girsin (`carpisma.ts`, Kart 05). Albarstı ve Kırk Çilten ruh: değişmez.
5. Deneme maddeleri: iki uyarı arası ≥ 0,35 sn; takılan düşman hakkı bırakır; Almambet duvara girmez.

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `oyun/src/kisilik.ts` (yeni), `oyun/src/dusman.ts`, `oyun/src/kurt.ts`, `oyun/src/kalkanli.ts`, `oyun/src/uzakci.ts`, `oyun/src/yagmaciModel.ts`, `oyun/src/kurtModel.ts`, `oyun/src/almambet.ts`, `oyun/src/carpisma.ts` (gerekirse)
- `oyun/deneme/deneme.mjs` (yalnız yeni maddeler)
- bu kart (Sonuç), `docs/kartlar/07-gorseller/**` (önce/sonra, en çok 4 görüntü)

## Okunacak belgeler
- Bu kart, `docs/kartlar/04-dusman-davranisi-plan.md` (yalnız (a) bölümü ve U1); kod gerektiği kadar.

## Uzmanlar (A.6)
- `savas-tasarimcisi`: dövüş akışı, adalet, E.3 → ONAY/RET
- `rig-animasyon`: faz kayması ve yürüyüş doğal mı → ONAY/RET
- `testci`: deneme seti 3 tur → ONAY/RET

## Bitti sayılması için
- [x] Önce/sonra: iki yağmacı aynı anda/ayna gibi saldırmıyor; kurtlar aynı çemberde dönmüyor
- [x] `npm run deneme` 3 tur, hepsi geçti (yeni maddeler dahil)
- [x] Yalnız izinli dosyalar değişti
- [x] Uzman onayları
- [x] Dal `claude/is-u1-kisilik`; ana sayfaya send_message ile 5 satırlık özet

## Sonuç (iş sayfası doldurur)

**Yapılanlar**
- `oyun/src/kisilik.ts` (yeni): her düşmana doğuşta kişilik: hız ×0,9–1,1, cesaret 0–1, bekleme ×0,8–1,25, çember ±0,5 m, yanaşma açısı ±0,6 rad (yaklaştıkça düzelir), fark etme gecikmesi 0–0,3 sn, klip fazı 0–1. Rastgelelik Math.random'dan (deneme sabit tohumla). Uyarı süresi, hasar, menzil değişmedi; kaçma yok.
- `dusman.ts` SaldiriHakki.uyariIzin: bir uyarı başladıktan sonra 0,35 sn içinde başka uyarı başlamaz (yağmacı, kurt, kalkanlı, okçu/tüfekçi hepsi buradan). Günlük (`hak.gunluk`, son 40) deneme içindir.
- Takılma (`TakilmaOlcer`): hak sahibinin kendi adımı oyuncuya istenenin %30'undan az yaklaştırdığı kareler 1,5 sn birikirse hakkı bırakır; yağmacı ve kurt yana kayık açıyla dolaşmaya, kalkanlı 1,5 sn yana yürümeye geçer. (Savaş tasarımcısı düzeltmesi: oyuncuya uzaklık değil adım verimi; kaçan oyuncuda hak boşuna bırakılmaz.)
- Faz kayması: `yagmaciModel.ts` döngü klipleri faz × klip süresinden başlar; `kurtModel.ts` yüklenince döngüler faz × 1,2 sn ileri sarılır (Karistirici değiştirilemediği için).
- `almambet.ts`: hareketten sonra `carpismaCoz` (r 0,3); duvar ve kayaya girmez.
- Kalkanlı, okçu ve tüfekçi modellerine faz kayması uygulanmadı (model dosyaları izinli listede yok).

**Deneme** (`npm run deneme`, 3 tur, hepsi 14/14). Yeni maddeler:
- 12: iki uyarı başlangıcı arası en kısa 0,35–0,43 sn (yağmacı sahnesi 6–7, kurt sürüsü 9–11 uyarı; oyun günlüğü ile her kare sayım tutuyor); kişilikler farklı.
- 13: duvara dayanan yağmacı ~1,7–1,8 sn, kalkanlı ~1,9–2,0 sn sonra hakkı bırakıp dolandı; kurtla aynı hızda kaçan oyuncuda kurt hakkı tuttu (uzaklık ~6 m sabit).
- 14: Almambet duvarın içine girmedi (ucundan dolanmak geçiş sayılmaz).
- Not: 3. madde (Manas zinciri/savuşturma) bu karttan önce de kararsız: eski kodla 6 tek başına denemede 2 kez düştü (zincir 1-2; savuşturma). İlk 3 turda 2 kez düştü ("zincir 1-1"); son 3 turda düşmedi. Düşman kodu bu maddeye girmiyor; zamanlama kararsızlığı ayrı iş.

**Önce/sonra (E.7)**: önce `04-gorseller/1-iki-yagmaci-ayni-anda.jpg`, `5-kurtlar-ayni-cember.jpg`; sonra `07-gorseller/1-yagmacilar-sonra.jpg` (iki beyaz uyarı farklı büyüklükte: farklı anda başladı), `07-gorseller/2-kurtlar-sonra.jpg` (kurtlar 2,5 / 3,1 / 4,3 / 4,4 m: aynı çember yok).

**Dokunulan dosyalar**: `kisilik.ts` (yeni), `dusman.ts`, `kurt.ts`, `kalkanli.ts`, `uzakci.ts`, `yagmaciModel.ts`, `kurtModel.ts`, `almambet.ts`, `deneme.mjs` (yalnız 12–14 ve çalıştırma listesi), bu kart, `07-gorseller/` (2 görüntü). `carpisma.ts` değişmedi.

**Uzman onayları (A.6)**
- savas-tasarimcisi: ONAY (koşullu → takılma ölçüsü düzeltildi → ONAY). Uyarı süresi sabit, E.3 korunuyor.
- rig-animasyon: ONAY, zorunlu düzeltme yok. Ayak kayması kesin yargısı "doğrulanmadı" (görüntüler yakın değil).
- testci: ilk 3 tur RET (madde 3 kararsızlığı, madde 14 ölçü hatası) → ölçü düzeltildi → 3 tur 14/14, ONAY.

**Ana sayfaya sorular / öneriler**
- Madde 3 zamanlama kararsızlığı (bu karttan önce de var): ayrı kart gerekir mi?
- Deneme 4 "ekranda en çok 13 düşman" bilgi uyarısı veriyor (E.3 sınırı 6; madde düşürmüyor). Bu karttan önce de olup olmadığı doğrulanmadı; ölçü tanımı ana sayfanın kararı.
- Savaş tasarımcısı (isteğe bağlı): uzakçıda izin hak alınmadan sorulsun; iki kırmızı uyarı arası ≥0,6 sn olsun mu (kaçış i-frame'i ikisini tek hamlede çözebilir); uyariIzin performance.now yerine oyun saatiyle; oyuncu düşmandan hızlı kaçarken de hak 1,5 sn sonra bırakılıyor (kabul edilebilir).
- Animasyon (isteğe bağlı): kurt fazı faz × gerçek klip süresiyle olsun; hız ×0,9/×1,1 uçlarında yakın çekimle ayak kayması denetimi.
- Kalkanlı/okçu/tüfekçi modellerine faz kayması: model dosyaları izinli değildi.
