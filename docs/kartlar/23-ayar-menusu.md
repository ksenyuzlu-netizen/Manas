# Kart 23: Oyun ayar menüsü + gerçek duraklatma
Durum: bitti · telefon: bekliyor
Dal: claude/is-menu   (yayın dalına dokunulmaz, F.2)
Dayanak: Karar #113 (kullanıcı isteği 2026-12-18: "ayar menüsü çok karmaşık, oyun ayar menüsü gibi düzenle"; seçimler hepsi önerilen), uzman planı (7 ajan: envanter, kaynak, 3 tasarım, hakem, kural bekçisi)

## Ne yapılacak
Bugün sağ üstteki FPS kutusundan açılan tek panelde oyuncu ayarları, ölçüm ve test düğmeleri iç içe. İkiye ayrılacak:
1. **Oyuncu menüsü** (yeni, sol üstte ⏸): 3 sekme (Oyun / Görüntü / Kontrol), açılınca oyun GERÇEKTEN durur, arkada donmuş görünür.
2. **Geliştirici paneli** (bugünkü `#panel`, FPS kutusundan): 3 sekme (Sahne / Ölçüm / İnce ayar), "Raporu kopyala" başlıkta, 2 dokunuşta.

İki aşama, iki ayrı commit (sıra kesin):
- **(a) Oyun saati:** `oyunSaati.ts` + oyun mantığındaki `performance.now()` geçişi (bugün 21 dosyada 63 çağrı; ölçüm `gosterge.ts` ve `kontrol.ts` olay damgaları gerçek saatte kalır). Deneme maddesi 77a. Bu commit'te 76 eski madde + 77a yeşil olmadan (b)'ye geçilmez. Olmazsa: menü "oyun sürüyor" diye yapılır, duraklatma açık kalan olarak Sonuç'a yazılır.
- **(b) Menü + panel + deneme maddeleri** aynı commit'te.

### Son plan (uzman hakemi birleştirdi; kullanıcı seçimleri işlendi)
1) AÇMA
- Oyuncu menüsü: yeni bir düğme (#menu-ac), 4.6'daki onaylı yerinde: sol üst, kenardan içeride, güvenli alanın içinde, can çubuğunun solunda. Boyutu 44x44, kımız tulumundan en az 12 px uzakta. Simgesi ⏸.
- Geliştirici paneli: bugünkü gibi sağ üstteki FPS ve sürüm kutusuna (#bilgi) dokununca açılır, yeniden dokununca kapanır. Kutu küçülür ve soluklaşır (12 px, opaklık yaklaşık %60), yazısı yine 'NN FPS · sürüm X' kalır. Kullanıcı sürümünü buradan doğruladığı için kutu yerinde kalır.
- İlk açılış (#zorluk-sec): yalnız zorluk sorulur. Bölüm düğmeleri bu ekrandan KALKAR (kullanıcı kararı #113). Alt yazı şöyle olur: 'Sonra ⏸ menüsünden değiştirebilirsin.'

2) OYUNCU MENÜSÜ (#menu): 3 sekme, sekme başına en çok 4-5 satır
- Başlık 'Duraklatıldı'. Sağ üstte büyük 'Devam ▶' düğmesi var, her sekmede aynı yerde. Menü her açılışta Oyun sekmesiyle açılır.
- Oyun sekmesi:
  - Zorluk: Hikâye / Dengeli / Zorlu, büyük seçim düğmeleri. Seçilen altın çerçeve ve ✓ ile işaretlenir; altında seçilenin tek satırlık açıklaması durur.
  - Ses düzeyi: %0-100.
  - Yeni oyun: en altta, 24 px ayrık, kırmızı çerçeveli. İki dokunuşla onaylanır ('Kayıt silinecek. Emin misin? Tekrar dokun', 4 sn). Altında 'Zorluk ve ayarlar silinmez' notu.
  - Alt satır: 'Sürüm X · tarih' ve 'Ayarlar kendiliğinden kaydedilir'.
- Görüntü sekmesi:
  - Ekran sarsıntısı %0-100. Açıklama: 'Başın dönüyorsa kıs'.
  - Efekt yoğunluğu: Kapalı / Az / Orta / Çok / Tam. Açıklama: 'Azaltmak pili korur'.
  - Görüş açısı 40-80°.
  - 'Bu sekmeyi varsayılana döndür'.
- Kontrol sekmesi:
  - Kamera hassasiyeti.
  - Kamera uzaklığı: Yakın ↔ Uzak, tek sürgü. Keşif ve dövüş uzaklığını birlikte değiştirir.
  - 'Bu sekmeyi varsayılana döndür'.
  - Koşma eşiği, çift dokunma süresi, tuş yeri ve boyu bu işe girmez; sonraki erişilebilirlik kartına kalır.
- Her ayarın altında sade dilde, 12,5-13 px'lik bir 'ne işe yarar' satırı olur. Oyuncu sekmelerinde kod adı ve '(7.1–7.4)' ya da 'Kart 17' gibi etiketler yer almaz.

3) GELİŞTİRİCİ PANELİ (id='panel', bugünkü kap)
- Sağda, #bilgi'nin ALTINDA bir çekmece olur, #bilgi'yi örtmez.
- Sabit başlık: 'Geliştirici' · [Raporu kopyala] · ✕.
- 3 sekme: Sahne (açılışta varsayılan), Ölçüm, İnce ayar.
- Sahne sekmesi:
  - Bölüm: Deneme alanı / Sarı-Bel (data-bolum ve ?bolum= aynen kalır).
  - Düşman getir ızgarası.
  - Patronlar satır satır: yeniden getir, aşama geçişleri, arenaya git.
  - Kut'u doldur, Canı doldur.
  - Dövüş modu ve Saldıran kukla.
  - Bütün düğme yazıları harfi harfine aynı kalır. Hiçbir eylem paneli kapatmaz; dokunulunca düğmede 1,5 sn ✓ görünür.
- Ölçüm sekmesi:
  - Üstte 4 temel satır: FPS/kare, GPU, çizim/üçgen, bellek.
  - Uzun durum satırları kapalı başlayan bir 'Ayrıntı' kutusunda durur.
  - FPS grafiği.
  - Keskinlik ve Gölge (Kart 22, saklanmaz).
  - Yük sürgüleri, Otomatik test, Yükü sıfırla.
- İnce ayar sekmesi:
  - Kalan 33 sürgü, 8 başlıklı grupta, hepsi kapalı başlar.
  - Zorluğun belirlediği 3 sürgünün yanında '(zorluk belirler)' notu olur. Zorluk değişince görüntüleri yenilenir.
  - En altta 'İnce ayarları sıfırla': yalnız bu sürgüleri döndürür, sonra seçili zorluğu yeniden uygular. Oyuncu ayarlarına dokunmaz.
- Panel üretimde de (Pages/iPhone) çalışır. Şimdilik açık; oyun herkese çıkmadan önce gizlenir, o gün kullanıcıya ayrıca sorulur (#113).

4) RAPOR
- 'Raporu kopyala' 2 dokunuşta: FPS kutusu → başlıktaki düğme. Hangi sekme açık olursa olsun görünür.
- Kopyalanınca düğme 'Kopyalandı ✓, şimdi sohbete yapıştır' yazar.
- Pano izin vermezse #rapor kutusu başlığın hemen altında açılır, metin seçili gelir.
- Rapor içeriği değişmez.

5) GÖRÜNÜM
- Oyuncu menüsü tam ekran, yarı saydam koyu bir örtüdür (#120e0bdd); donmuş oyun arkada soluk görünür.
- Güvenli alan payları env(safe-area-inset-*) ile alınır, en az 12 px.
- Solda 150 px'lik sekme sütunu: sekmeler 56 px yüksek, yazı 16 px kalın; seçili sekmede altın sol çizgi.
- Sağda içerik. Satırlar 52 px, sürgü dokunma alanı 44 px, seçim düğmeleri 48 px, aralıklar en az 12 px. Yalnız dikey kaydırma olur.
- Renkler mevcut palet: yazı #efe4cc, zemin #2a221c, seçili #c9a24a, tehlikeli #a8322a. Başka oyunun arayüzü kopyalanmaz (C.4).
- Geliştirici paneli 13 px yazıyla yoğun kalır, ama düğmeleri en az 44 px olur. Soğuk gri-mavi zeminle (#2a3340) oyuncu menüsünden ayrışır.

6) OYUN DURMASI
- Oyuncu menüsü açıkken oyun gerçekten durur: düşman, patron, kurma ve savunma zamanlayıcıları durur. Sahne son karede donmuş çizilir, ses askıya alınır, oynama süresi sayılmaz, joystick ve basılı tuşlar bırakılır.
- Bunun için ortak bir 'oyun saati' kurulur: geçen süreden menüde geçen süre düşülür. Oyun mantığındaki performance.now() çağrıları buna geçirilir; ölçüm ve gösterge gerçek saatte kalır.
- Aynı iş bugünkü arka plana geçiş hatasını da giderir (kapanınca bekleyen darbe inmesi).
- Geliştirici paneli açıkken oyun bugünkü gibi sürer, çünkü ölçümler canlı oyunda alınır.

7) SAKLAMA
- Oyuncu ayarları bugünkü gibi 'kokcal.ince.1'de kalır, kayıt yuvasına taşınmaz; 'Yeni oyun' ayarları silmez.
- Zorluk 'kokcal.zorluk'ta, bölüm 'kokcal.bolum'da ve adreste kalır.
- Hiçbir varsayılan değer değişmez. Yeni kamera çarpanının varsayılanı 1'dir, oyun ve deneme aynı kalır.
- Keskinlik, Gölge, Dövüş modu ve kukla şimdilik oturumluk kalır.

### Ekibin teknik kararları (uygulanır)
- Geliştirici paneli id='panel' ile kalır; görünürlük hidden özelliğiyle yönetilir, açma ve kapama #bilgi'den yapılır. Oyuncu menüsü ayrı bir kaptır (#menu); deneme bu menüyü yalnız yeni maddelerde açar.
- Panel her açılışta Sahne sekmesinde açılır. Sekme düğmeleri <button data-sekme='sahne|olcum|ince'> olur; adları ('Sahne', 'Ölçüm', 'İnce ayar') eski düğme yazılarının hiçbirini alt dize olarak içermez.
- Deneme setinin aradığı yazılar harfi harfine aynı kalır: 'Malgun arenasına git', "Malgun: aşama 2'ye geç", 'Kocacaş arenasına git', 'Albarstı geçidine git', "Kut'u doldur" ve data-bolum='saribel'. Bunları içeren yeni yazı yazılmaz.
- Geliştirici eylemleri paneli kendiliğinden kapatmaz; yoksa panel() yardımcısının sondaki #bilgi dokunuşu paneli yeniden açar. Tek istisna yok: Otomatik test de panel açıkken koşar, çünkü panelde oyun sürüyor.
- Duraklatma için yeni bir oyun saati modülü kurulur: oyunSaati() = performance.now() − toplam duraklama. Oyun mantığındaki performance.now() çağrıları buna geçer. gosterge.ts (ölçüm) ve kontrol.ts'deki olay zaman damgaları gerçek saatte kalır. Olay zamanını oyun saatiyle karşılaştıran yerler (savunma.ts kacinBasti 'an', oyuncu.ts bekleyenDokunus) tek tek denetlenir. Deneme setinin sanal saati performance.now'u sürdüğü için bu yapıyla uyumludur.
- Duraklatmada dongu() içinde oyuncu.guncelle, hud.guncelle ve efekt.guncelle atlanır, renderer.render sürer. Açarken ve kapatırken saat.getDelta() boşa çağrılır. Açarken kontrolün araSahneAc() içindeki bırakma kodu ayrı bir girdileriBirak() yöntemine çıkarılır ve çağrılır. AudioContext açılışta suspend, kapanışta resume edilir. Oynama süresi sayacı durur. Bayrak yalnız menü kapanınca kalkar.
- kontrol.ts:234'teki preventDefault istisna listesine '#menu' eklenir (#menu-ac zaten #hud içinde). #menu kabı pointerdown olayında stopPropagation yapar.
- Katman sırası: HUD 2 < oyuncu menüsü 4 < #zorluk-sec 5. Geliştirici paneli 3 olur ve #bilgi'nin altında açılır; #bilgi ile #yeni 4'te kalır, örtülmez.
- Hiçbir AYAR_TANIMLARI varsayılanı değişmez. Yeni 'kamCarpan' (0,8-1,3, varsayılan 1) kamUzak ve kamDovus'u çarpar (oyuncu.ts:505, 519). Oyuncuya %, °, Kapalı/Az/Orta/Çok/Tam gibi dostça biçimler gösterilir, saklanan değer aynı kalır.
- Oyuncu ayarları 'kokcal.ince.1'de kalır. Kayıt şemasındaki ölü alanlara (kameraUzaklik/sarsinti/fov) dokunulmaz.
- Zorluk değişince (zorluk.koy) İnce ayar sekmesindeki 3 sürgünün görüntüsü yenilenir. 'İnce ayarları sıfırla' sürgüleri döndürdükten sonra zorluk.uygula() çağırır. Oyuncu sekmelerindeki 'Bu sekmeyi varsayılana döndür' yalnız o sekmenin anahtarlarını döndürür.
- Geliştirici paneli import.meta.env.DEV ile kapılanmaz, çünkü kullanıcının telefonu üretim sürümünü kullanıyor. Yayın öncesinde gizlenip gizlenmeyeceği ayrı karar olur.
- Saldıran kukla şimdilik varsayılan AÇIK kalır (deneme alanı). Gerçek oyundaki varsayılanına yayın öncesinde karar verilir; denemeyi etkilemez.
- Keskinlik ve Gölge Ölçüm sekmesinde kalır ve saklanmaz. Kart 22 telefon sonucu gelince 'Grafik kalitesi' ayarı olarak Görüntü sekmesine taşınması ayrı kart olur.
- #pyazi'deki uzun durum satırları yalnız Ölçüm sekmesi ve 'Ayrıntı' kutusu açıkken saniyede bir yenilenir; rapor içeriği değişmez.
- FPS sayısı tabular-nums ve sabit genişlikle yazılır, kutu oynamaz. Oyuncu menüsünde animasyonlu geçiş ve bulanıklaştırma yapılmaz (pil).
- Yeni kod üretim derlemesine 'window.oyun' dizesini sokmaz (madde 1).
- Satır içi stiller (zorluk.ts:72, ayarlar.ts:138) index.html'deki CSS sınıflarına taşınır.

### Deneme seti (oyun/deneme/deneme.mjs)
- GÜNCELLE panel(yazi) (deneme.mjs:137-141): paneli açtıktan sonra tikla('#panel [data-sekme="sahne"]', 'Sahne') eklenir. Madde 7, 9 ve 26 bu yardımcıdan geçer; başka değişiklik yok.
- GÜNCELLE madde 41 sbAcilis (deneme.mjs:1757-1758): data-bolum='saribel' dokunuşundan önce aynı Sahne sekmesi dokunuşu eklenir. waitForURL(/bolum=saribel/) aynen kalır.
- KORU: 'kokcal.zorluk'='dengeli' ön yüklemesi (2885), UYARI_SURE ve SAVUSTUR_PENCERE sabitleri, parmak izi (2958), madde 1 (dist'te 'window.oyun' yok), reload maddeleri 50 ve 64. Değişmeden geçmeli.
- YENİ 77a Oyun saati (oyun saati commit'inde): sanal saatte oyun saati ilerler. Duraklatma bayrağı açıkken düşman/patron kurma zamanlayıcısı ilerlemez. Kapanınca kurma kaldığı yerden sürer, darbe hemen inmez.
- YENİ 77b Menü açılır ve oyun durur: tap('#menu-ac') → #menu görünür. sn(1) boyunca Manas'ın konumu ve bir yağmacının saldırı zamanlayıcısı değişmez. tap('Devam') → #menu gizlenir, duraklatma bayrağı false olur, oyun yeniden ilerler.
- YENİ 77c Joystick bırakılır: sol yarıda joystick basılıyken #menu-ac'a dokunulur, Devam'dan sonra Manas kendiliğinden yürümez. Menü açıkken sol yarıya dokunuş joystick başlatmaz.
- YENİ 77d Sekme geçişi: Oyun / Görüntü / Kontrol sekme düğmelerine tap ile geçilir, her birinde içerik görünür. Önceki sekmenin içeriği hidden olur.
- YENİ 77e Ayar değişir ve saklanır: Görüntü sekmesinde ekran sarsıntısı değiştirilir, 'kokcal.ince.1'e yazılır ve reload'dan sonra korunur. 'Bu sekmeyi varsayılana döndür' yalnız sarsinti/efektYogunluk/fov'u döndürür, ses ve kamHassas'a dokunmaz. Sonda varsayılanlara geri dönülür.
- YENİ 77f Zorluk menüden: Zorlu seçilince localStorage 'kokcal.zorluk'='zorlu' olur, savusturPencere zorlu değerini alır, İnce ayar sekmesindeki görüntü eşitlenir. Sonra Dengeli'ye geri dönülür ve savusturPencere=0,25 doğrulanır.
- YENİ 77g Kamera çarpanı: kamCarpan varsayılanı 1 iken kamera uzaklıkları değişmez. 1,2 yapılınca keşif uzaklığı 4,5×1,2'ye yaklaşır, sonra 1'e dönülür.
- YENİ 77h Yeni oyun: tek dokunuş kaydı silmez, yazı 'Emin misin' olur. 4 sn içinde ikinci dokunuş 'kokcal.kayit.0' yuvasını siler; 'kokcal.zorluk' ve 'kokcal.ince.1' kalır.
- YENİ 77i Erişilebilirlik ölçüsü (874x402): oyuncu menüsünde görünen her düğme, sekme ve sürgü için boundingBox en az 44x44 ve ekran içinde. Her sekmede scrollWidth ≤ clientWidth (yatay taşma yok). Ayar etiketleri en az 15 px (getComputedStyle).
- YENİ 77j Geliştirici paneli: tap('#bilgi') → #panel görünür ve Sahne sekmesinde açılır. #bilgi örtülmez (elementFromPoint #bilgi'yi verir). 'Kut'u doldur'a dokunulunca panel açık kalır. Ölçüm ve İnce ayar sekmelerine geçilir. tap('#bilgi') ile kapanır, panel açıkken oyun saati ilerlemeye devam eder.
- YENİ 77k Raporu kopyala: #bilgi'den sonra '#kopyala' her sekmede (Sahne/Ölçüm/İnce ayar) görünür. Tap click üretir (__tik artar), düğme yazısı 'Kopyalandı' olur ya da #rapor görünür ve dolu gelir.
- YENİ 77l İnce ayarları sıfırla: kokcal.zorluk='zorlu' iken sıfırlama sonrası savusturPencere zorlu değerinde kalır, oyuncu ayarı (ses) değişmez.
- YENİ 77m İlk açılış: 'kokcal.zorluk' boş bir bağlamda #zorluk-sec yalnız zorluk sorar (bölüm düğmesi yok, #113). Seçimden sonra katman kalkar ve #menu-ac görünür. Ayrı bağlam kullanılır, öteki maddeleri etkilemez.

### Bilinen riskler (dikkat)
- Oyun saati geçişi en büyük iş: oyun mantığında yaklaşık 21 dosyada 63 performance.now() çağrısı var. Olay zaman damgasıyla (e.timeStamp, gerçek saat) oyun saatini karşılaştıran bir yer gözden kaçarsa, duraklamadan sonra çift dokunma, ağır vuruş eşiği ya da kaçınma bozulur. Önce ayrı commit'te yapılmalı ve 76 madde yeşil olmalı. Olmazsa menü 'oyun sürüyor' notuyla yayına çıkar, duraklatma sonraki karta kalır (kullanıcıya söylenir).
- Duraklatma bayrağı bir yolda kalkmazsa (ör. menü açıkken bölüm değişip sayfa yeniden açılırsa ya da arka plana geçilirse) oyun donuk kalır. Bayrak yalnız menü kapanınca kalkar ve sayfa açılışında hep false başlar; 77b ve 77m maddeleri bunu dener.
- Sol üst menü düğmesi kımız tulumuna ve can çubuğuna yakın: yanlış basma riski var. Aralık en az 12 px olmalı ve iPhone'da elle denenmeli.
- kontrol.ts:234 listesine '#menu' eklenmezse iPhone'da menü düğmeleri click üretmeyebilir. Bu hata yalnız dokunmatik taklitle (hasTouch, tap) yakalanır.
- Panel 'Sahne' sekmesinde açılmazsa ya da test düğmeleri başka sekmeye kayarsa madde 7, 9, 26 ve Sarı-Bel'in 41-76 arası bütün maddeleri düşer. panel() yardımcısına sekme dokunuşu eklenmesi bu riski azaltır.
- Bir eylem paneli kendiliğinden kapatırsa panel()'in son #bilgi dokunuşu paneli yeniden açar; sonraki maddeler panel açıkken koşar, joystick dokunuşları panele çarpabilir.
- Yeni kamCarpan anahtarı ya da herhangi bir varsayılan değişikliği madde 35-40'taki bütçe ölçümlerini ve parmak izini kaydırır. Varsayılan 1 ve çarpım tam 1 olmalı.
- AudioContext suspend/resume iOS'ta bir kullanıcı hareketi ister. Devam düğmesi dokunuşu içinde resume çağrılmazsa ses dönmeyebilir. Telefonda denenmeli.
- Güvenli alan değerleri (yan yaklaşık 60 px, alt yaklaşık 21 px) doğrulanmadı; env() ile okunur. 874x402'de menünün sığması deneme 77i ile ölçülür, gerçek iPhone sonucu 'telefon: bekliyor' olarak kalır.
- Geliştirici paneli üretimde açık kalır; oyuncu FPS kutusuna dokunursa geliştirici araçlarını görür. Bu bilerek kabul edilen bir yapım dönemi durumu; yayın öncesinde karar gerekir.
- Zorluk ezmesi: zorluk her açılışta uyariSure, savusturPencere ve supheHiz'i ezer. Sürgü görüntüsü eşitlenmezse kullanıcı yanlış değer görür. 77f ve 77l bunu dener.

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `oyun/index.html`
- `oyun/src/menu.ts`
- `oyun/src/oyunSaati.ts`
- `oyun/src/gosterge.ts`
- `oyun/src/ayarlar.ts`
- `oyun/src/zorluk.ts`
- `oyun/src/main.ts`
- `oyun/src/kontrol.ts`
- `oyun/src/hud.ts`
- `oyun/src/ses.ts`
- `oyun/src/oyuncu.ts`
- `oyun/src/savas.ts`
- `oyun/src/savunma.ts`
- `oyun/src/dusman.ts`
- `oyun/src/kisilik.ts`
- `oyun/src/kurt.ts`
- `oyun/src/gozcu.ts`
- `oyun/src/uzakci.ts`
- `oyun/src/kalkanli.ts`
- `oyun/src/malgun.ts`
- `oyun/src/kocacas.ts`
- `oyun/src/albarsti.ts`
- `oyun/src/katir.ts`
- `oyun/src/manasModel.ts`
- `oyun/src/katirModel.ts`
- `oyun/src/kocacasModel.ts`
- `oyun/src/albarstiModel.ts`
- `oyun/src/bolumler/bolum.ts`
- `oyun/deneme/deneme.mjs`
- `docs/oynanis/4.6-kontrol-semasi.md`
- `docs/teknik/6.3-performans-gostergesi.md`
- `docs/teknik/7.8-zorluk.md`
- `docs/kartlar/23-ayar-menusu.md`
- `docs/kartlar/23-gorseller/`

## Geçerli kurallar
- Hiçbir oyun varsayılanı değişmez; deneme parmak izi değişebilir ama 76 eski madde aynen geçer. Rapor içeriği (Kart 22) değişmez.
- Oyunun dövüşü, düşman davranışı ve süreleri değişmez (duraklatma dışında).
- 4.6 (#31): Duraklat sol üst, kenardan içeride; dokunma hedefi en az 44×44; dövüş tuşları yerinde kalır.
- Bilgi yalnız renge dayanmaz (seçili: altın çerçeve + ✓). Yazılar Türkçe, sade; oyuncu menüsünde kod adı/kart no yok.
- C.4: başka oyunun arayüzü kopyalanmaz; mevcut palet kullanılır.
- Dokunulan her şey dokunmatik taklitle denenir (`hasTouch`, `isMobile`, `tap`); fare tıklaması yetmez. iPhone'da `kontrol.ts` preventDefault istisnasına `#menu` eklenmeli.
- Üretim derlemesinde `window.oyun` dizesi olmaz (madde 1).
- `oyun/src/bolumler/0-deneme/` DEĞİŞMEZ. 4-saribel dosyalarına dokunulmaz.
- Belgelerde: 4.6'ya menü düğmesi ve menü düzeni, 6.3'e geliştirici paneli sekmeleri, 7.8'e zorluğun menüden seçimi ve ilk ekranda bölüm düğmesi olmaması yazılır (kısa).

## Okunacak belgeler
- bu kart; `docs/oynanis/4.6-kontrol-semasi.md` (yalnız düzen tablosu), `docs/teknik/7.8-zorluk.md` (zorluğun ezdiği değerler)

## Uzmanlar (A.6)
- Sinematograf: menü örtüsü, okunurluk, donmuş kare (görsel ONAY).
- Savaş tasarımcısı: duraklatmadan çıkınca bekleyen saldırı/kurma adil mi (ONAY).
- Teknik sanatçı: oyun saati geçişi, pil/performans, iPhone ses askıya alma (ONAY).
- Testçi: 2 tur + yeni maddeler; kural bekçisi: kartla son karşılaştırma (ONAY).

## Bitti sayılması için
- [x] (a) oyun saati commit'i: 76 madde + 77a yeşil
- [x] (b) oyuncu menüsü 3 sekme, oyun duruyor, Devam ile sürüyor; joystick bırakılıyor
- [x] geliştirici paneli 3 sekme; bütün eski düğmeler var, yazıları aynı; Raporu kopyala 2 dokunuşta
- [x] ilk açılışta yalnız zorluk; bölüm seçimi panelin Sahne sekmesinde
- [x] 77a–77m yeni maddeleri geçti; dokunma hedefleri ≥44, yatay taşma yok
- [x] görseller: oyuncu menüsü 3 sekme + geliştirici paneli (874×402, dokunmatik) `docs/kartlar/23-gorseller/`
- [x] 4.6, 6.3, 7.8 güncellendi
- [x] uzman onayları Sonuç'ta
- [x] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [x] deneme seti 2 tur geçti; GitHub dal denemesi yeşil
- [x] görseller JPEG/WebP, en çok 1280 px, kart başına en çok 3 MB (#111)
(Kart bitince Durum: "bitti · telefon: bekliyor"; telefon denemesi ana sayfada, E.8)

## Sonuç (iş sayfası doldurur)
- **(a) Oyun saati** (commit 0e412ce): `oyunSaati.ts` (oyun saati = performance.now − duraklamalar; nedenler: menü, arka plan). 17 oyun mantığı dosyası oyun saatine geçti. Olay damgaları Kontrol'de gerçek saatte saklanır, okuma uçlarında (basilanlar/birakilanlar/basiliMi) oyun saatine çevrilir. Kamera dokunuş anı ve ölçüm gerçek saatte kalır. Yerel tam tur: 77/77 (76 eski + 77a).
- **(b) Menü + panel** (commit b82cef4): ⏸ (#menu-ac, #hud'un başında, 44×44, tulumdan 16 px), oyuncu menüsü `menu.ts` (Oyun/Görüntü/Kontrol, Devam ▶, gerçek duraklatma, ses askıda, girdiler bırakılır). Geliştirici paneli 3 sekme (Sahne/Ölçüm/İnce ayar), başlıkta Raporu kopyala ve ✕. İlk açılışta yalnız zorluk. Yeni `kamCarpan` (varsayılan 1).
- **Uzman düzeltmeleri** (son commit): arka plana geçişte de girdiler bırakılır (savaş tasarımcısı); menü açıklama ve sürüm satırı opaklığı .9/.85 (sinematograf).
- **Deneme:** `npx tsc --noEmit` + `npm run build` geçti, üretimde window.oyun yok. Yerel tam tur (b): 89/89, parmak izi 376214996592 ((a) ile aynı; harfli maddeler parmak izine girmez). 2. tur: 89/89 (parmak izi f37329939d32; fark yalnız 49 ve 59'daki geometri sayısında, yükleme zamanlamasına bağlı; geçme sonuçları aynı). GitHub dal denemesi: koşu 25 (b82cef4) ve 26 (393c256) yeşil; 24 (a) yeni push yüzünden iptal edildi, (a) yerelde 77/77.
- **Uzman onayları:** sinematograf ONAY · savaş tasarımcısı ONAY (arka plan girdi bırakma koşuluyla, yapıldı) · teknik sanatçı ONAY · kural bekçisi ONAY · testçi: deneme seti iki tur bu sayfada koşuldu.
- **Karttan sapmalar (bilerek):** (1) ⏸ click'e ek olarak pointerup ile de açılır: joystick basılıyken ikinci parmak dokunuşu Chromium'da click üretmedi (77c bunu dener). (2) Rapordaki 'Ayarlar:' satırına yeni anahtar `kamCarpan=1` girdi; öteki rapor içeriği aynı. (3) İnce ayarda 37 sürgü (kart 33 diyordu: oyuncu menüsündeki 6 dışında hepsi). (4) Arka plana geçişte de oyun saati durur (kartın 6. maddesindeki hata düzeltmesi). (5) Pano yanıt vermezse 1,5 sn sonra #rapor gösterilir (isMobile Chromium'da pano sözü dönmüyordu).
- **Açık kalanlar (ana sayfaya sorulacak / sonraki iş):** iPhone'da elle deneme (⏸ ile tulum arası yanlış basma, Devam'dan sonra ses dönüyor mu, güvenli alan) · menü açıkken çizim sürüyor; pil için düşük kare hızı ya da tek kare (teknik sanatçı, sonraki iş) · örtüyü biraz koyulaştırma önerisi (#120e0be8; sinematograf, kullanıcı zevki) · Devam'dan sonra kısa yavaşlama/geri sayım (savaş tasarımcısı, isteğe bağlı) · oyuncu.ts kamera geri dönüş beklemesi gerçek saatte (duraklamada akar; küçük) · panel üretimde açık, yayın öncesi karar (#113).
- **Görseller:** `23-gorseller/` hud, m-oyun, m-goruntu, m-kontrol, p-sahne, p-olcum, p-ince (874×402 JPEG, toplam ~264 KB).

