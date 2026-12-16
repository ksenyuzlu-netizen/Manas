# Kart 13: Kayma kalanları (yürüme klipleri, gözcü, kurt kemikleri, yeni denemeler)
Durum: bitti
Dal: claude/is-kayma-2   (yayın dalına dokunulmaz, F.2)
Dayanak: Karar #99 (Kart 12 açık kalanları), kullanıcı kredi izni (Karar #91: "ne lazımsa kredi harcayabilirsin"; her üretimden önce ne ve kaç kredi bildirilir, A.4)

Bu kart **model sayfasıdır** (F.10): Meshy kredisi yalnız aşağıdaki sınır içinde harcanır.

## Ne yapılacak
1. **Yeni klipler (Meshy hareket kütüphanesi, var olan iskeletlere):**
   - tüfekçi: yürüyüş (~1–1,4 m/sn; bugün ayak ~1,45 kat geride kalıyor)
   - yağmacı: yürüyüş (2,48 m/sn altı hızlar için)
   - gözcü: yerinde durup tarama (şüpheli/tetik durumlarında bugün yürüme klibi yerinde oynuyor)
   - E.6 kontrolü (#77): almadan önce `oyun/src/*Model.ts` içindeki bütün klip adları taranır; aynı klip başka karakterde varsa o seçilmez, başka klip seçilir.
   - Her karakterin var olan iskelet (rig) görevi kullanılır. Görev süresi dolmuşsa yeniden iskelet gerekir: bu durumda önce maliyet hesaplanır.
   - **Kredi sınırı: toplam en çok 30.** Üretimden önce bakiye okunur ve Sonuç'a "önce/sonra bakiye" yazılır. Sınır aşılacaksa ÜRETME, Sonuç'a yaz.
   - Glb sıkıştırma ve boyut hattı var olan klip ekleme yöntemiyle aynı (teknik sanatçının daha önceki düzeni; dosya boyutu Sonuç'a).
2. **Klipleri bağla:** tüfekçi ve yağmacı yavaş hızda yeni yürüyüşle, hızlıda koşuyla (Kart 12'deki ayak hızı ölçüsüyle karışım); gözcü şüpheli/tetik'te yerinde tarama. Tüfekçi hızı 1,4 kalır (#99); kayma yeni klip ile giderilir.
3. **Kurt kemik adı hatası:** `oyun/src/kurtModel.ts`'teki yatış düzeltmesi kemik adları ('rearLwr.L' gibi) Three.js yüklemede noktasız ('rearLwrL') olduğu için hiç uygulanmıyor. Adlar düzeltilir; yatış duruşu görüntüyle denetlenir.
4. **Geçiş oranı:** yağmacı, kurt, kalkanlı, Kocacaş ve tüfekçide geçiş karesi oranı %10'u aşıyor; rig-animasyon kararıyla çapraz geçiş süresi ya da kalkış yumuşatması ayarlanır.
5. **Gözcü devriye bekleme (DURAK):** savaş tasarımcısının önerdiği kısaltma uygulanır (sayı onun).
6. **Yeni deneme maddeleri (savaş tasarımcısının önerisi):** (a) tüfekçiye koşup dibine girme, (b) gözcü devriye turu sırasında gizlenme penceresi, (c) 3 yağmacı + 1 okçu ile aynı anda en çok 2 saldıran.

Kapsam dışı: başka karakterin yeni klibi, Manas, patron hareketleri (Kocacaş yalnız geçiş oranı), gizlenme kuralları (U5).

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `oyun/src/tufekciModel.ts`
- `oyun/src/yagmaciModel.ts`
- `oyun/src/gozcuModel.ts`
- `oyun/src/gozcu.ts`
- `oyun/src/kurtModel.ts`
- `oyun/src/kalkanliModel.ts`
- `oyun/src/kocacasModel.ts`
- `oyun/src/bozkirModel.ts`
- `oyun/src/uzakci.ts`
- `oyun/src/dusman.ts`
- `oyun/public/modeller/` (yalnız bu üç karakterin klip/model dosyaları)
- `assets/LISANSLAR.md` (yeni dosya kaydı)
- `oyun/deneme/deneme.mjs`
- `docs/kartlar/13-kayma-kalanlari.md`
- `docs/kartlar/13-gorseller/`

## Geçerli kurallar
- A.4: her üretimden önce ne ve kaç kredi; sınır 30. Meshy anahtarı yalnız vekil üzerinden (`-H "Authorization: Bearer proxy-injected"`); anahtar hiçbir dosyaya, komuta, günlüğe yazılmaz.
- A.6 uzman denklemi; A.8/#67 bulgular "engelleyici"/"küçük".
- E.2: uyarı süresi, savuşturma penceresi, uyarı renkleri değişmez.
- E.6 ve #77: klipler paylaşılmaz; almadan önce ad taraması.
- E.7: görsel denetçi referansla bakar (kavrama, duruş).
- #98, #99 kazanımları bozulmaz (dönüş, ivme, titreme, ayak kayması ölçüleri aynı ya da daha iyi).
- Var olan 26 deneme maddesinin hiçbiri bozulmaz.
- Commit ve belgede model adı ve kişisel bilgi yazılmaz. Yalnız kendi dalına push.

## Okunacak belgeler (yalnız bunlar)
- bu kart. Kod gerektiği kadar okunur (klip ekleme yöntemi var olan `*Model.ts` dosyalarından öğrenilir).

## Uzmanlar (A.6)
- `meshy-uzmani`: klip seçimi, iskelet görevi, kredi hesabı, üretim → üretim öncesi plan ve sonrası kare denetimi.
- `rig-animasyon`: klip bağlama, geçiş süreleri, kurt kemikleri → ONAY/RET.
- `gorsel-denetci`: yeni kliplerde duruş ve silah kavrama (E.7) → ONAY/RET.
- `savas-tasarimcisi`: DURAK sayısı, 3 yeni deneme senaryosu → ONAY/RET.
- `testci`: deneme seti 2 tur + GitHub dal denemesi.

## Bitti sayılması için
- [x] Önce/sonra Meshy bakiyesi ve harcanan kredi Sonuç'ta (≤30)
- [x] Kart 12'nin kayma ölçüsünde tüfekçi ve yağmacının sınır dışı oranı belirgin düştü (tablo)
- [x] Gözcü şüpheli/tetik'te yerinde yürümüyor; kurt yatış duruşu düzeltildi (görüntü)
- [x] 3 yeni deneme maddesi geçiyor; toplam 29/29
- [x] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [x] `cd oyun && npm run deneme` 2 tur hepsi geçti; GitHub dal denemesi (deneme.yml) yeşil
- [x] 874×402 görüntüler `docs/kartlar/13-gorseller/`: tüfekçi ve yağmacı yavaş yürürken (3 ardışık kare), gözcü tararken, kurt yatarken
- [x] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)

**Ne yapıldı**
1. Yeni klipler (yağmacı gövdesinin var olan iskelet görevi; yeniden iskelet gerekmedi, E.6 ad taraması yapıldı): tüfekçi `Confident_Strut` (ayak izinden 1,04 m/sn), yağmacı `Quick_Walk` (1,52 m/sn), gözcü `Axe_Breathe_and_Look_Around` (yerinde tarama). gltf-transform ile var olan glb'lere eklendi (resample + meshopt): tüfekçi 465→518 KB, yağmacı 566→579 KB, gözcü 684→769 KB.
2. Bağlama: tüfekçi yer değiştirirken kendi yürüyüşü (geri çekilirken ters), yürürken tüfek göğüs önünde çapraz taşınır (iki el IK); nişana girerken fren bitene dek yürüyüş. Yağmacı yaklaş/fark etti/bekle'de yürü↔koş, dolaş'ta yürü↔dolaşma klibi hıza göre karışır; yürüyüşte klip hızı yumuşatılmaz; yürürken kılıç ucu öne ve 40° aşağı sabitlenir. `dusman.ts`: modele giden hız gerçek yer hızıyla üstten sınırlı (engele takılınca ayak hızlı oynuyordu). Gözcü şüpheli/tetik'te dururken yerinde tarar; taramada mızrak dünyada dik tutulur (klip baltalı).
3. Kurt: yatış ve kaçış (kulak) kemik adları Three.js'in noktasız adlarıyla aranıyor (`PropertyBinding.sanitizeNodeName`); bacaklar artık yerde. Üstteki arka bacağın öne/arka açısı −12° → +20° (görsel denetçi).
4. Geçiş: çapraz geçiş 0,2 → 0,14 sn (`bozkirModel.ts`, `yagmaciModel.ts`), deneme penceresi de 0,14 (`GECIS_SN`). Yağmacı yürüyüş alt sınırı 0,5×.
5. Gözcü `DURAK` 1,6 → 1,2 sn.
6. Yeni deneme maddeleri 27 (tüfekçinin dibine girme), 28 (gözcü gizlenme penceresi), 29 (3 yağmacı + 1 okçu, en çok 2 saldıran).

**Kredi:** önce 1939, sonra 1918; harcanan 21 (7 hareket × 3; 3'ü kullanıldı, 4'ü aday/yedek: Casual_Walk, Stage_Walk, Slow_Walk_Reload, Confident_Walk). Sınır 30 içinde.

**Ölçüm (madde 26, yalnız 26 koşusu, önce → sonra; "sonra" tam setteki 1. tur değeri parantezde)**

| Tür | a (duruş klibiyle hareket) | b (klip hızı uyumsuz) | klip sınırı dışı | geçiş |
|---|---|---|---|---|
| tüfekçi | %2,1 → %0,0 (%0,0) | %0,0 → %0,0 (%0,0) | **%98 → %0** (%0) | %11 → %7 (%7) |
| yağmacı | %0,2 → %1,2 (%0,2) | %4,1 → %0,1 (%0,0) | **%36 → %9** (%3) | %23 → %17 (%15) |
| kurt | %0,0 → %0,0 | %0,9 → %0,8 (%0,1) | %4 → %4 | %22 → %15 |
| kalkanlı | %0 | %0 | — | %17 → %12 (%11) |
| Kocacaş | %0 | %0 | — | %14 → %9 |

**Deneme:** `tsc` + `build` geçti; tam set 1. tur 29/29 (116 sn), 2. tur 29/29 (109 sn, testçi); iki turda parmak izi aynı: f6a7259b95e1. GitHub dal denemesi (deneme.yml): ana sayfaya giden özette.
Yeni maddeler (1. tur): 27: 2,5 sn'de ≤2 m, tüfekçi 2,6 m geri çekildi, yürürken yürüyüş klibi %96, hafif vuruş sarstı. 28: en uzun sırt dönük 7,7 sn, duraklar 1,27/1,27 sn, arkadan geçişte şüphe %0. 29: hak en çok 2, saldıran en çok 2, okçu gerdi, en kısa uyarı arası 0,43 sn.

**Görüntüler** (`docs/kartlar/13-gorseller/`, 874×402): `tufekci-yuru-1..3`, `yagmaci-yuru-1..3` (yandan), `gozcu-tara-1..3`, `kurt-yatis-once` / `kurt-yatis-sonra`. Görüntüler deneme dışı bir betikle çekildi (düşman sabit hızla yürütülüp kamera ona çevrildi).

**Uzman onayları (A.6)**
- meshy-uzmani: 3 klip ONAY (sayısal kare denetimi; tüfekçi şartlı: klip silahsız, kollar IK ile tüfeğe gider).
- rig-animasyon: geçiş 0,14 sn ve yürüyüş alt sınırı 0,5× kararı; tüfekçi taşıma IK'sı, yağmacı dolaş karışımı, dusman.ts hız sınırı ONAY; kurt kemikleri koşullu ONAY (görsel denetimle tamamlandı).
- gorsel-denetci (E.7): 1. tur tüfekçi ONAY, gözcü RET (engelleyici: mızrak gövdeden geçiyordu), yağmacı ve kurt RET (küçük); düzeltmelerden sonra 2. tur dördü de ONAY.
- savas-tasarimcisi: DURAK = 1,2 sn ve 3 senaryonun eşikleri; ONAY şartı 29/29 + 2 tur.
- testci: 2. tur 29/29, derleme hatasız, açık sunucu kalmadı.

**Açık kalanlar (küçük)**
- Geçiş oranı kalkanlı %11–12, kurt %15, yağmacı %15–17 hâlâ %10 üstünde (eşik gevşetilmedi). Rig-animasyonun ikinci önerisi (hıza bağlı kalkış ağırlığı) uygulanmadı: bu ölçü ilk 0,14 sn'deki kareleri ağırlıktan bağımsız saydığı için oranı değiştirmez; asıl neden düşmanların sık dur-kalk yapması (hareket mantığı, kapsam dışı).
- Tüfekçi: sol dirsek yana kalkıyor; IK'ye dirsek yön (pole) hedefi önerildi.
- Gözcü: mızrağın dipçiği yerden ~8–12 cm havada olabilir; mızrak boyu ölçekle bir kez denetlenmeli.
- Yağmacı: yürürken bıçak öndeki bacağa çok yakın geçebilir (5° yana açma önerisi); bıçak düz ve kara görünüyor.
- Kurt: yatışta ön alt bacak dik iniyor (~25° öne uzatma önerisi); kalçada hafif deri gerilmesi.
- Tüfekçide yakın savunma yok (bilinçli açık, savaş tasarımcısı: raporlanır).
- `tufekci.glb` içinde kullanılmayan `Gun_Hold_Left_Turn` klibi duruyor (önceden de vardı).

**Ana sayfaya sorulacaklar**
- Geçiş oranı %10 eşiği için dur-kalk sıklığını azaltacak hareket mantığı değişikliği (yeni kart) istenir mi?
- Tüfekçiye yakın savunma (dipçik vuruşu) eklenecek mi?
