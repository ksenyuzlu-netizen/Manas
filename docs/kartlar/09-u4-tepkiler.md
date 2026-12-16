# Kart 09: U4 düşman tepkileri (moral, duraksama, bağırış)
Durum: bitti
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
- [x] Yeni deneme maddesi: yanındaki yağmacı ölünce kalan yağmacı 0,4–0,6 sn duraksar, sonra yeniden saldırır.
- [x] Yeni deneme maddesi: moralı düşük düşman 8 sn boyunca oyuncunun 25 m'sinden uzaklaşmaz (kaçmaz).
- [x] Yeni deneme maddesi: iki uyarı arası ≥0,35 sn kuralı tepkilerle de korunur.
- [x] (Kart 08'den kalan) Yeni deneme maddesi: kalkanlı önden vurulunca bloklar, arkadan vurulunca can kaybeder.
- [x] Deneme setinin sanal saati kare süresini 1/30 yapabiliyorsa yeni maddeler bir kez de 1/30'da denenir; yapamıyorsa Sonuç'a yazılır.
- [x] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [x] `cd oyun && npm run deneme` 2 tur, hepsi geçti
- [x] 874×402 görüntü: arkadaşı ölünce duraksayan yağmacı (1–2 kare), `docs/kartlar/09-gorseller/` altına
- [x] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)
**Ne yapıldı**
- `kisilik.ts`: ortak moral düzeni (`MORAL` sayıları, `Moral` sınıfı, `olumBildir`, `korkuBildir`, `bagir`). Başlangıç 0,55 + 0,45·cesaret. Düşüşler: 10 m içinde arkadaş ölümü −0,25; can %30 altına ilk iniş −0,2 (bir kez); Kut harcanışı −0,3 (12 m); bitirici vuruş −0,2 (10 m, bitirilen hariç). Geri gelme +0,03/sn. Düşük moral < 0,35, bitişi ≥ 0,45 (histerezis). 8 m içinde kendisi dahil ≥3 canlı düşman varsa düşük-moral davranışı yok.
- Duraksama 0,4–0,6 sn, yalnız yaklaş/dolaş/bekle'de (uzakçıda konum); uyarı, saldırı, toparlanma, sarsılma sırasında istek düşer, uyarı hiç gecikmez (madde 6 kendiliğinden sağlanır, renkler değişmedi). Bitince 2 sn yeniden duraksamaz. Duraksayan hakkını bırakır. Almambet'le oyalanan yağmacı da duraksar.
- Düşük moral: çember +1,5 m (geri adım buradan, yürüyerek), sıra bekleme ×1,6 (uzakçı atışlar arası ×1,4, uyarı süresi aynı). Düşük morale geçerken yaklaş/bekle'deyse hak bırakılır; kalkanlı 1,5 sn hak istemez. Kaçma yok (#91).
- Görünüş: yağmacı duraksamada kendi `sendele` klibini (Look_Around_Dumbfounded) baştan oynar; kurt `bekle`, kalkanlı `bekle`, uzakçı `konum` klibine gider (klip paylaşımı yok, E.6). Yeni Meshy klibi yok, kredi harcanmadı. Yönlü vurulma klibi: rig-animasyon "gerekli değil" dedi.
- `ses.ts`: `bagirisSesi` (süzgeçli gürültü + alçak ton, düşük düzey). Arkadaşı ölünce duraksayanlardan biri; saldırıya geçerken %30; iki bağırış arası ≥1,2 sn (aynı anda tek).
- `savas.ts`: bitirici ve Kut harcanışı (dolu → yarının altı) moral olayı bildirir.
- Deneme: 20 (duraksama), 21 (morali düşük yağmacı ve kalkanlı 8 sn, 25 m), 22 (tepkilerle uyarı arası ≥0,35 sn, bağırış arası ≥1,2 sn), 23 (kalkanlı önden/arkadan). `DENEME_KARE=60` ile kare süresi değişir; `DENEME_GORSEL=1` ile madde 20 görselleri yazar. Madde 19 kalkanı ölçerken kalkanlıyı her vuruştan önce aynı duruma alır (moral/zamanlama değişince ağır vuruş kalkanlının saldırısına denk gelip boşa gidiyordu; eski kodla 19/19 geçtiği doğrulandı, ölçtüğü şey aynı).

**Deneme sonucu**
- tsc + build geçti. Tam set 2 tur: 23/23, 23/23, parmak izi iki turda aynı (07da4ca82d73). Varsayılan kare zaten 1/30; yeni maddeler ayrıca 1/60'ta (DENEME_KARE=60) denendi, dördü de geçti (duraksama 0,43 / 0,45 sn).
- Görseller: `docs/kartlar/09-gorseller/duraksama-{bas,orta}-{oyun,yakin}-{30,60}.png`.

**Uzman onayları**
- savas-tasarimcisi: sayılar ONAY (iki ekle: 0,45 dönüş eşiği, 2 sn bağışıklık; ikisi de uygulandı). Son denetim ONAY, engelleyici yok.
- rig-animasyon: ilk denetim RET (küçük: klip döngünün ortasından giriyordu, yakın çekim yoktu); ikisi giderildi, son denetim ONAY (kod), engelleyici yok.
- testci: 2 tur 23/23.

**Açık kalanlar (küçük)**
- rig-animasyon: duraksamanın ilk karesindeki yakın çekimde yağmacıyı başka figürler yarı örtüyor; Manas'sız bir açıyla yeniden alınabilir. Kavrama/avuç E.7 denetimi bu karelerden yapılamaz (bu kartın konusu değil).
- savas-tasarimcisi: `kayitli` kümesinden çıkarma yok; düşmanlar açılışta bir kez yaratılıp yeniden başlatmada sıfırlandığı için bugün sızıntı yok, ileride bölüm başına yaratılırsa `sil` eklenmeli.
- Kalkanlıda duraksama, bekleme klibiyle aynı göründüğü için yalnız "durma" olarak okunur.

**Ana sayfaya sorulacak**
- Kurt sürüsü önderi ya da yarısı ölünce dağılıp kaçıyor (eski davranış, `kurt.ts` durumKontrol). #91 "kaçan düşman yok" ile çelişiyor; değiştirilmedi. Çember büyütmeye mi çevrilsin, yoksa #91'e istisna mı?
- "Manas'ın Güç kullanması": yalnız Kut (Kırk Çilten) harcanışı bağlandı. Almambet'in yada taşı (Güç tuşu) `almambet.ts`/`oyuncu.ts`'te; bu kartın izin listesinde değil. Sonraki karta mı eklensin?
