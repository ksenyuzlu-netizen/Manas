# Kart 09: U4 düşman tepkileri (moral, duraksama, bağırış)
Durum: açık
Dal: claude/is-u4-tepkiler   (yayın dalına dokunulmaz, F.2)
Dayanak: Karar #91 (kullanıcı zevk kararları), Kart 04 bölüm 2(b) ve 3.3, Karar #93 (U1 kişilik), #94 (deneme seti)

## Ne yapılacak
Düşmanlar şu an çevrelerine tepki vermiyor (Kart 04 bulgusu: "arkadaşı ölünce tepki yok"). Kodla şunlar eklenir:
1. **Moral değeri** (her düşmanda 0–1, başlangıç `kisilik.ts`'teki cesaretten). Düşürenler: yakındaki (≤10 m) arkadaşın ölümü, kendi canı %30'un altına inmesi, Manas'ın Güç kullanması ya da bitirici vuruş yapması. Zamanla yavaşça geri gelir.
2. **Arkadaşı ölünce duraksama:** 0,4–0,6 sn (daha uzun olmaz: bedava vuruş olur). Yağmacıda var olan `sendele` klibi (Look_Around_Dumbfounded) varsa o oynar; yoksa yerinde durup ölüye döner. Kurt: kısa durup kulak/baş hareketi yerine yalnız durma yeter.
3. **Moral düşükken:** çember büyür (yaklaşık +1,5 m), saldırı beklemesi uzar, 1–2 adım geri çekilir. **KAÇMAZ** (kullanıcı kararı #91: kaçan düşman yok). Ekrandan çıkmaz, dövüşten ayrılmaz.
4. **Moral yüksekken / arkadaşları çokken** davranış bugünküyle aynı kalır (kolay düşmanlar zorlaşmasın).
5. **Kısa bağırışlar (yer tutucu ses):** `ses.ts` içinde kodla üretilen kısa, boğuk bir ses: (a) arkadaşı ölünce, (b) saldırıya geçerken (her saldırıda değil, ~%30, aynı anda en çok bir düşman bağırır). Ses düzeyi düşük; gerçek seslendirme sonra (Aşama 12).
6. Sarsılma saldırı uyarısını en çok 0,2 sn geciktirebilir; uyarının **beyaz/kırmızı rengi değişmez**.
7. U1'in kuralı bozulmaz: iki saldırı uyarısı başlangıcı arası ≥ 0,35 sn; saldırı hakkı (token) duraksayan/geri çekilen düşmandan bırakılır.

Bu kartta YAPILMAYACAKLAR (başka kartlar): "?" / "!" fark etme göstergesi ve kurtların koku-rüzgârla fark etmesi (U5); dönüş hızı, ivme (U3); yeni Meshy klibi (yalnız model sayfası üretir, F.10). Yönlü vurulma klibi gerekirse kodla geçici çözüm yapılır ve Sonuç'a "klip gerekli mi" diye yazılır; kredi harcanmaz.

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `oyun/src/dusman.ts`, `oyun/src/kurt.ts`, `oyun/src/kalkanli.ts`, `oyun/src/uzakci.ts`
- `oyun/src/kisilik.ts` (moral başlangıcı)
- `oyun/src/savas.ts` (ölüm, Güç, bitirici olay bildirimi)
- `oyun/src/ses.ts` (yer tutucu bağırış)
- `oyun/src/yagmaciModel.ts`, `oyun/src/kurtModel.ts`, `oyun/src/kalkanliModel.ts` (yalnız var olan klibi oynatmak için)
- `oyun/deneme/deneme.mjs` (yeni maddeler)
- bu kart (Durum ve Sonuç)

## Geçerli kurallar
- A.6: uzman sor → uzman karar → yap → uzman denetim → uzman onayı. Onaysız iş "bitti" sayılmaz.
- A.8 / #67: bulgular "engelleyici" ve "küçük" diye ayrılır; engelleyici kalırsa bitti denmez.
- E.2: savuşturma penceresi ve uyarı renkleri değişmez.
- E.3: ekranda en çok 6 düşman; ek nesne, ek çizim yükü getirme (bağırış sesi tek ses kaynağından).
- E.6: klipler karakterler arasında paylaşılmaz (yağmacının klibi kurda/kalkanlıya verilmez).
- #91: kaçan düşman YOK.
- Var olan deneme maddelerinin hiçbiri bozulmaz (19/19 kalmalı).
- Commit ve belgede model adı ve kişisel bilgi yazılmaz. Yalnız kendi dalına push.

## Okunacak belgeler (yalnız bunlar)
- bu kart. Kod gerektiği kadar okunur. Hikâye, karar günlüğü, konuşma okunmaz.

## Uzmanlar (A.6)
- `savas-tasarimcisi`: sayıları (moral düşüşleri, duraksama, çember büyümesi) önce o karar verir; sonunda oyun içinden alınmış görüntüler ve deneme çıktısıyla ONAY/RET.
- `rig-animasyon`: `sendele` klibinin duraksamaya uyumu (geçiş süresi) → ONAY/RET.
- `testci`: deneme setini 2 tur çalıştırır → rapor.

## Bitti sayılması için
- [ ] Yeni deneme maddesi: yanındaki yağmacı ölünce kalan yağmacı 0,4–0,6 sn duraksar, sonra yeniden saldırır.
- [ ] Yeni deneme maddesi: moralı düşük düşman 8 sn boyunca oyuncunun 25 m'sinden uzaklaşmaz (kaçmaz).
- [ ] Yeni deneme maddesi: iki uyarı arası ≥0,35 sn kuralı tepkilerle de korunur.
- [ ] (Kart 08'den kalan) Yeni deneme maddesi: kalkanlı önden vurulunca bloklar, arkadan vurulunca can kaybeder.
- [ ] Deneme setinin sanal saati kare süresini 1/30 yapabiliyorsa yeni maddeler bir kez de 1/30'da denenir; yapamıyorsa Sonuç'a yazılır.
- [ ] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [ ] `cd oyun && npm run deneme` 2 tur, hepsi geçti
- [ ] 874×402 görüntü: arkadaşı ölünce duraksayan yağmacı (1–2 kare), `docs/kartlar/09-gorseller/` altına
- [ ] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)
- Ne yapıldı, uzman onayları, açık kalanlar, ana sayfaya sorulacaklar
