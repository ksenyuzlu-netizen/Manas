# Kart 05: U2a, düşmanlar duvarın içinden geçmesin
Durum: açık
Dal: claude/is-u2a-carpisma   (yayın dalına dokunulmaz, F.2)
Dayanak: Kart 04 Sonuç, U2a ve görüntü `docs/kartlar/04-gorseller/3-kalkanli-duvarin-icinde.jpg`; Karar #91.

## Geçerli kurallar
- Oyunun davranışı yalnız bu iş için değişir: düşman/patron duvar ve kayaların içine girmez. Başka hiçbir davranış değişmez (hız, saldırı, hak, zamanlama aynı).
- Telefon: çizim çağrısı artmaz; kare başı ek iş ihmal edilir düzeyde (ölç ve yaz).
- Kod İngilizce değil: bu projede kod adları Türkçe (mevcut kodun tarzını izle).
- Her bitişte `cd oyun && npm run deneme` 10/10 (+ yeni madde) geçmeli (F.6).
- E.7: hareket oyuna göz kararı konmaz: önce/sonra görüntüsüyle denetlenir.

## Ne yapılacak
Kart 04 Sonuç'taki U2a tarifine göre: oyuncunun `carpismaCoz` işlevini ortak `oyun/src/carpisma.ts`'e çıkar; sahnenin sabit engellerini tek listede topla; her düşman/patron hareketinin sonunda kendi yarıçapıyla çağır. Düşmanlar duvara sürtünerek kayar, içine girmez. Deneme setine yeni madde: kalkanlı (ve bir yağmacı) duvara doğru itildiğinde içine girmez.

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `oyun/src/carpisma.ts` (yeni), `oyun/src/oyuncu.ts`, `oyun/src/sahne.ts`, `oyun/src/dusman.ts`, `oyun/src/kurt.ts`, `oyun/src/kalkanli.ts`, `oyun/src/uzakci.ts`, `oyun/src/gozcu.ts`, `oyun/src/kocacas.ts`, `oyun/src/malgun.ts`
- `oyun/deneme/deneme.mjs` (yalnız yeni madde)
- bu kart (Sonuç), `docs/kartlar/05-gorseller/**` (önce/sonra, en çok 4 görüntü)

## Okunacak belgeler
- Bu kart, `docs/kartlar/04-dusman-davranisi-plan.md` (yalnız U2a ve (d) bölümü); kod gerektiği kadar.

## Uzmanlar (A.6)
- `savas-tasarimcisi`: dövüş akışı bozulmadı mı (düşman köşeye sıkışıp oyuncuya ulaşamıyor mu) → ONAY/RET
- `teknik-sanatci`: performans ölçümü → ONAY/RET
- `testci`: deneme seti 3 tur → ONAY/RET

## Bitti sayılması için
- [ ] Önce/sonra görüntüsü: kalkanlı duvarın içinde değil
- [ ] `npm run deneme` 3 tur, hepsi geçti (yeni madde dahil)
- [ ] Yalnız izinli dosyalar değişti
- [ ] Uzman onayları
- [ ] Dal `claude/is-u2a-carpisma`; ana sayfaya send_message ile 5 satırlık özet

## Sonuç (iş sayfası doldurur)
