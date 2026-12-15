# Kart 07: U1, düşmanlara kişilik ve farklı zamanda saldırı
Durum: açık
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
- [ ] Önce/sonra: iki yağmacı aynı anda/ayna gibi saldırmıyor; kurtlar aynı çemberde dönmüyor
- [ ] `npm run deneme` 3 tur, hepsi geçti (yeni maddeler dahil)
- [ ] Yalnız izinli dosyalar değişti
- [ ] Uzman onayları
- [ ] Dal `claude/is-u1-kisilik`; ana sayfaya send_message ile 5 satırlık özet

## Sonuç (iş sayfası doldurur)
