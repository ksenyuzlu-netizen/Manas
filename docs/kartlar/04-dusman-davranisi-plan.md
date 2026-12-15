# Kart 04: Düşman davranışı, inceleme ve plan (KOD YOK)
Durum: bitti
Dal: claude/is-dusman-plan   (yayın dalına dokunulmaz, F.2)
Dayanak: kullanıcı iPhone denemesi (#85): düşmanlar "çok yapay". 2026-12-15 kullanıcı seçimi: dördü birden: "hep aynı hareket ediyorlar", "tepki vermiyorlar", "hareketleri robot gibi", "ekip baksın". Eski notlar: düşmanlar duvara takılıyor (yol bulma yok); yağmacı ve kurtlar gizlenmeyi dikkate almıyor.

## Geçerli kurallar
- Ekranda en çok 6 düşman, aynı anda en çok 2 saldıran (E.3); saldırı önceden okunur: beyaz savuşturulur, kırmızı kaçılır (E.2).
- Her karakterin hareket seti kendine özgü; klip paylaşılmaz (E.6). Yeni klip gerekirse Meshy kredisi kullanıcıya sorulur (A.4): bu kart yalnız ihtiyacı ve tahmini krediyi yazar.
- Telefon bütçesi: 60 FPS hedef, ~1.000 çizim çağrısı (E.1); yol bulma ve yeni davranışlar iPhone'da hafif olmalı.
- Kaynaksız öneri yok (A.2): her öneriye bir oyun örneği ya da yazılı kaynak (GDC konuşması, tasarım yazısı).
- Kopya yok (C.4): başka oyundan yöntem ilhamı serbest.
- Bu kartta KOD DEĞİŞMEZ. Yalnız inceleme ve plan.

## Elinde olanlar
- Kod: `oyun/src/` (dusman.ts: yağmacı + saldırı hakkı; uzakci.ts: okçu/tüfekçi; kurt*, gozcu*, kalkanli*; almambet.ts; malgun/kocacas/albarsti: patronlar). Kodu gerektiği kadar oku.
- İndirilmiş kütüphaneler: `recast-navigation` + `@recast-navigation/three` (yol bulma), `three-mesh-bvh` (çarpışma).
- Deneme seti: `cd oyun && npm run deneme`. Görüntü almak için Playwright (swiftshader, 874×402, hasTouch/isMobile), geliştirmede `window.oyun`.

## Ne yapılacak
1. Oyunu çalıştırıp düşmanları izle (ekran görüntüleri / kare dizisi): yağmacı grubu, kurtlar, kalkanlı, okçu/tüfekçi, gözcü. Kullanıcının dört şikâyetini somut örneklerle bul ("şu anda şu oluyor").
2. Her sorun için öneri: ne değişir, hangi örnek oyundan/kaynaktan, iPhone maliyeti, klip gerekiyor mu (kredi tahmini), riski.
   Başlıklar: (a) çeşitlilik (her düşmana küçük kişilik farkı: hız, cesaret, bekleme, yanaşma açısı), (b) tepkiler (vurulma, arkadaşı ölünce, canı azalınca, Manas güçlenince; korkma, geri çekilme, bağırma, çevreleme), (c) hareketin doğallığı (dönüş hızı, durup kalkma, ayak kayması, yön değiştirme, karşılıklı itişme), (d) yol bulma (duvara takılma; recast ile), (e) gizlenme farkındalığı (yağmacı ve kurt otta gizlenen oyuncuyu nasıl arar).
3. Öncelik sırası ve uygulama kartlarına bölme: her uygulama kartı tek başına denenebilir ve deneme setini bozmaz. Her kartın dokunacağı dosyalar.
4. Kullanıcıya sorulacak zevk soruları (ör. düşman bağırması, kaçan düşman olsun mu) ayrı liste.

## Dokunulabilecek dosyalar
- Yalnız bu kart (Sonuç bölümü) ve `docs/kartlar/04-gorseller/**` (en çok 6 küçük görüntü, toplam ≤ 1 MB).

## Okunacak belgeler
- Yalnız bu kart; kod gerektiği kadar.

## Uzmanlar (A.6)
- `savas-tasarimcisi`: (a), (b), (e) ve öncelik → ONAY/RET
- `rig-animasyon`: (c) ve klip ihtiyacı → ONAY/RET
- `teknik-sanatci`: (d) ve iPhone maliyeti → ONAY/RET

## Bitti sayılması için
- [x] Dört şikâyetin her biri için somut gözlem (görüntülü)
- [x] Beş başlıkta kaynaklı öneri
- [x] Uygulama kartlarına bölünmüş, sıralı plan (her biri dosya listesiyle)
- [x] Zevk soruları listesi, kredi tahmini
- [x] Uzman onayları
- [x] Dal `claude/is-dusman-plan`; ana sayfaya send_message ile 5 satırlık özet

## Sonuç (iş sayfası doldurur)

### 1. Gözlemler (Playwright, swiftshader 874×402, dokunmatik taklit; görüntüler `04-gorseller/`)
- **"Hep aynı hareket ediyorlar"**
  - G1 Eşzamanlılık: yağmacı 1 ve 2 aynı karede `bekle`, aynı karede `uyari`, aynı anda `toparlan` (iki beyaz işaret üst üste): `1-iki-yagmaci-ayni-anda.jpg`. Kurt 1 ve 2 tam 3,40 m'de aynı anda uyardı, ikisi 1,15 m'de ayna simetrisiyle toparlandı; sırası gelmeyen kurtların hepsi tam 4,60 m çemberde: `5-kurtlar-ayni-cember.jpg`.
  - G2 Kişilik yok: bütün yağmacılar aynı sabitleri kullanıyor (`dusman.ts`: KOSMA 3.2, SALDIRI_MESAFE 1.9, BEKLEME_MESAFE 3.6, DOLAS_KAYMA 0.35). Tek rastgelelik: kayma yönü ve bekleme süresi.
- **"Tepki vermiyorlar"**
  - G3: yağmacı 1 öldürüldü, yanındaki yağmacı 2 savur → toparlan → dolaş akışını hiç bozmadı: `2-arkadasi-olunce.jpg`. Canı azalınca, Manas güçlenince davranış değişmiyor. Tek tepki: kurt sürüsünde önder ölünce kaçış (`kurt.ts` ~205–212). Vurulma tepkisi tek klip, yönsüz.
- **"Hareketleri robot gibi"**
  - G4: ivme yok (adım = KOSMA·dt, ilk karede tam hız, hedefte anında durur); bakış `yuz(10)` ile neredeyse anında döner; dolaşmada `Math.random()<dt*0.3` ile ani yön değişimi; yığılma önleme doğrudan konum itmesi (titreme).
- **Duvar (eski not)**
  - G5: düşmanların `tasi()` işlevi duvar/kaya çarpışmasını hiç çözmüyor (yalnız oyuncu çözüyor). Kalkanlı (3,-9) → oyuncu (8.5,-1) düz yürüdü, duvarın (x 5.7–6.3) **içinden geçti**: (5.81,-4.91), (6.26,-4.25): `3-kalkanli-duvarin-icinde.jpg`. Yani asıl sorun "takılma" değil, "içinden geçme". recast-navigation ve three-mesh-bvh kurulu ama kullanılmıyor.
- **Gizlenme (eski not)**
  - G6: oyuncu uzun otta eğikken ("Gizlisin"), yağmacı 9,9 m'den fark edip geldi: `4-otta-gizliyken-fark-etti.jpg`. `dusman.ts` ve `kurt.ts` yalnız uzaklığa bakıyor (10 / 12 m); görüş açısı + şüphe çubuğu yalnız `gozcu.ts`'de.
- Not: Almambet'in "oyaladığı" yağmacı yerinde dövüşüyor; bu beklenen davranış, hata değil.

### 2. Öneriler (uzman düzeltmeleri işlendi)
**(a) Çeşitlilik**
- Doğuşta küçük kişilik tohumu: hız ×0,9–1,1, cesaret 0–1, bekleme aralığı, çember yarıçapı ±0,5 m, tercih ettiği yanaşma açısı. **Uyarı (windup) süresi kişilikle değişmez** (E.2 okunurluğu herkes için aynı).
- Rol çeşitliliği: biri çemberde dolaşır, biri baskı yapar (E.3: saldıran ≤2 korunur).
- Saldırı aralığı: "son uyarıdan ≥0,35 sn sonra" kuralı **tek hak dağıtıcıda** (`SaldiriHakki`) tutulur; düşman kendi karar verirse G1 geri gelir.
- Doğuşta rastgele klip faz kayması ve 0–0,3 sn tepki gecikmesi (ayna simetriyi bozar, kod işi).
- Kaynak: Butcher & Griesemer, "The Illusion of Intelligence" (Halo, GDC 2002). İlham (doğrulanmadı): God of War (2018) saldırı jetonu, Batman Arkham sıra sistemi, Killzone 2 AI (Straatman).

**(b) Tepkiler**
- Basit moral değeri: arkadaşı ölünce, canı %30 altında, Manas Güç kullanınca / bitirici görünce düşer.
- Arkadaşı ölünce 0,4–0,6 sn duraksama (daha uzunu bedava vuruş olur); `sendele` klibi (Look_Around_Dumbfounded) önce denenir.
- Moral düşükse çember büyür, geri çekilir; çok düşükse kaçar. **Kaçan ekran dışına gitmez**: 4–6 sn sonra döner ya da canı azsa bitirici fırsatı verir. Kaçan saldırı hakkını bırakır.
- Sarsılma uyarıyı geciktirebilir ama beyaz/kırmızı rengini değiştirmez.
- Oyuncuya öğrettiği: saldırganlık ve bitirici dövüşü çözer.
- Kaynak: Damian Isla, "Handling Complexity in the Halo 2 AI" (GDC 2005): önder ölünce Grunt kaçışı. Ghost of Tsushima'da kaçan düşman oyun örneği (konuşma kaynağı doğrulanmadı).

**(c) Hareketin doğallığı** (yeni klip gerekmez)
- İvme ~8 m/sn² (0 → 3,2 m/sn ~0,4 sn), hedefte "arrive" ile son ~1 m'de yavaşlama.
- Dönüş hızı sınırı: deneme değeri ~240–300°/sn (sayı kaynaksız, doğrulanmadı; denemeyle ayarlanır). Kafa gövdeden önce döner.
- Koşu klibi oynatma hızı 0,7–1,3× ile sınırlı, 0,3 m/sn altında durur; duruş geçişi 0,15–0,25 sn çapraz geçiş.
- Dolaşmada ani yön değişimi yerine 0,3–0,5 sn "yavaşla-dön" ara durumu.
- Ayrışma kuvveti konuma değil hıza eklenir, 0,1–0,2 sn yumuşatma (titreme biter). Önce duvar, sonra ayrışma.
- Kaynak: Reynolds, "Steering Behaviors for Autonomous Characters" (GDC 1999); Johansen, "Automated Semi-Procedural Animation for Character Locomotion" (2009, ayak kayması).
- Risk: dönüş/ivme sınırı savuşturma zamanlamasını kaydırabilir; U3'ten sonra E.2 penceresi yeniden denenir.

**(d) Yol bulma**
- **Önce yalnız çarpışma çözümü (U2a)**: oyuncunun `carpismaCoz`'u ortak işleve çıkar, her `tasi()` sonunda çağrılır. Maliyet: 6 düşman × ~10 şekil ≈ 120 test/kare, ihmal edilir; çizim çağrısı 0, WASM 0.
- **Navmesh yalnız gerekirse (U2b)**: tıkanma görülürse `generateSoloNavMesh` + `NavMeshQuery.computePath`, "doğrudan görüş yoksa 0,3–0,5 sn'de bir yol iste". Tam Detour crowd **yok** (ikinci hız kaynağı olur, savaş mantığıyla çakışır).
- Navmesh sahne örgüsünden değil, düşmanlar doğmadan önceki **statik Carpisma kopyasından** (`statikEngeller`) üretilir; listeye her düşman kendi dairesini ekliyor.
- Paket ölçümü (node_modules): wasm 340 KB (gzip 132 KB) + yapıştırıcı 560 KB (gzip 60 KB) + çekirdek 103 KB → ~+0,7 MB ham, ~+0,2 MB gzip; dinamik import ile yalnız U2b'de. Üretim süresi ve açılış etkisi ölçülmedi (doğrulanmadı, iPhone'da ölçülecek).
- Kaynak: recast-navigation-js (isaac-mason), Mononen Recast & Detour.

**(e) Gizlenme farkındalığı**
- `gozcu.ts` şüphe sistemi ortak yapılır; yağmacı ve kurt kullanır.
- Otta eğik oyuncu yalnız yakında (eşik ayarlar.ts'te, deneme değeri ~6 m ve koşuyorsa) fark edilir.
- Fark ettikten sonra oyuncu ota girerse "son görülen yer"e gidip 3–5 sn arar, sonra döner.
- Şüphe kademesi görünür (önce "?", sonra "!"); oyuncu neden fark edildiğini okur.
- Oyuncuya öğrettiği: ot gerçek araç, ama dövüşte sonsuz sığınak değil.
- Kaynak (oyun örnekleri, konuşma doğrulanmadı): Thief, Metal Gear Solid kademeli farkındalık; Far Cry, Assassin's Creed farkındalık göstergesi ve son görülen yer; Ghost of Tsushima uzun ot.

### 3. Uygulama kartları (sıra savaş tasarımcısının; her biri tek başına denenir, deneme setini bozmaz)
1. **U2a Duvar çarpışması**: yeni `carpisma.ts`; `oyuncu.ts` (carpismaCoz dışarı), `sahne.ts` (statikEngeller), `dusman.ts`, `kurt.ts`, `kalkanli.ts`, `uzakci.ts`, `gozcu.ts`, `kocacas.ts`, `malgun.ts` (patron yarıçapı parametre), `deneme/deneme.mjs` (yeni madde: kalkanlı duvarın içine girmez).
2. **U1 Kişilik + eşzamansız saldırı**: yeni `kisilik.ts`; `dusman.ts` (SaldiriHakki ≥0,35 sn kuralı), `kurt.ts`, `kalkanli.ts`, `uzakci.ts`, `yagmaciModel.ts`, `kurtModel.ts` (faz kayması), `deneme.mjs` (madde: iki uyarı arası ≥0,35 sn).
3. **U4 Tepkiler / moral**: `dusman.ts`, `kurt.ts`, `kalkanli.ts`, `uzakci.ts`, `savas.ts` (ölüm/Güç olay bildirimi), `deneme.mjs` (madde: arkadaşı ölünce duraksar, kaçan geri döner). Yeni klip istenirse önce kredi onayı (A.4).
4. **U3 Hareket doğallığı**: `dusman.ts`, `kurt.ts`, `kalkanli.ts`, `uzakci.ts`, `yagmaciModel.ts`, `kurtModel.ts`, `kalkanliModel.ts`; sonra E.2 savuşturma penceresi yeniden denenir.
5. **U5 Gizlenme farkındalığı**: `gozcu.ts` (şüphe ortak), `dusman.ts`, `kurt.ts`, `oyuncu.ts` (iz bilgisi), `ayarlar.ts` (eşik), `deneme.mjs` (madde: otta eğik oyuncu 6 m dışında fark edilmez).
6. **U2b Navmesh (koşullu)**: yalnız U2a'dan sonra tıkanma görülürse; yeni `yolBulma.ts`, `vite.config` (wasm), `dusman/kurt/kalkanli/uzakci.ts`, `deneme.mjs` (köşe/çıkmaz denemesi + yükleme süresi ölçümü).

### 4. Kredi tahmini
- U1, U2, U3, U5: **0 kredi** (kod işi).
- U4 isteğe bağlı klipler (yalnız yağmacı; E.6 gereği her karakter ayrı): yönlü vurulma sol/sağ (2), arkadaşı ölünce şaşırma (1) → ~3 klip ≈ **9 kredi** (Karar #69/#83'teki klip başına ~3 krediden; güncel Meshy fiyatı doğrulanmadı). Kaçış mevcut `kos` klibiyle yapılabilir. Önce kodla denenir; klip gerekirse kullanıcıya sorulur.

### 5. Kullanıcıya zevk soruları
1. Kaçan düşman olsun mu? Olursa geri dönsün mü, yoksa dövüşten çıksın mı?
2. Düşman arkadaşı ölünce ya da saldırırken bağırsın mı (ses)?
3. Kurtlar koku/rüzgârla mı fark etsin, yoksa yağmacı gibi görüşle mi?
4. Fark edilme göstergesi ("?" sonra "!") görünsün mü?
5. Yönlü vurulma için ~9 kredilik yeni klip alınsın mı, yoksa kodla yetinilsin mi?

### 6. Uzman onayları
- `savas-tasarimcisi`: **ONAY** (koşullar işlendi: uyarı süresi sabit, tek hak dağıtıcı, kaçanın dönüşü, şüphe göstergesi, kaynaklar işaretli).
- `rig-animasyon`: **ONAY** (koşullu; (c) düzeltmeleri işlendi, kaynaksız sayılar "doğrulanmadı"). Not: görüntüleri kendisi açmadı.
- `teknik-sanatci`: **ONAY** (düzeltmeyle: önce U2a, navmesh yalnız ölçümle gerekçelenirse; crowd çıkarıldı).
