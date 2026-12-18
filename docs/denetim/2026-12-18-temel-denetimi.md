# Temel denetimi (2026-12-18)

Ana sayfa isteğiyle 6 alanda (kod, telefon performansı, deneme/CI, varlıklar, çalışma düzeni, yol haritası) denetim; her bulgu ayrı bir uzmanca çürütülmeye çalışıldı (13 ajan). Karar: #111.

## Kullanıcıya sunulan özet

TEMEL SAĞLAM MI?
Kısaca: evet, kod tarafında sağlam. Ama iki yeri hiç denemedik, iki yer de ikinci bölümü kaldırmaz. Kodun düzeni sıkı, hata denetimi temiz geçiyor ve yayından önce otomatik deneme makinesi çalışıyor. Bu temelin üstüne kurulabilir. Denemediğimiz iki yer şunlar:
- 15 Aralık'tan beri çıkan 10 yayın telefonunda hiç denenmedi. Sarı-Bel bölümünün telefonda ne kadar akıcı oynadığını (saniyedeki kare sayısını) bilmiyoruz.
- Oyunun son hâlindeki görünüşü (doku, ot, ışık, gerçek modeller) telefonda hiç ölçülmedi.

İkinci bölümü kaldırmayan iki yer de şunlar:
- Kodda "Sarı-Bel" adı birçok yere elle yazılmış.
- Yayından önceki otomatik deneme şimdiden 28 dakika sürüyor. Makinenin süre sınırı 30 dakika.

Bugünkü işleri (destan metinleri, cila) durdurmaya gerek yok. Ama yeni bölüme başlamadan önce aşağıdaki işler yapılmalı.

SAĞLAM OLANLAR
- Kodun hata denetimi en sıkı ayarda ve temiz. Gizli kaçamak yok.
- Bölümler ayrı klasörlerde. Aynı anda tek bölüm yükleniyor, bu yüzden bölümler birbirine karışmıyor.
- Yayından önce otomatik deneme var. 76 maddenin hepsi geçti. Bir kez gerçek bir hatayı yayından önce yakaladı.
- Deneme sonuçları her makinede aynı çıkıyor (sabit saat, sabit rastgelelik, telefon dokunuşu taklidi).
- Telefon için hazırlık iyi: ekranın sağ üstünde akıcılık göstergesi ve "Raporu kopyala" düğmesi var. Görüntü keskinliği sınırlı tutuluyor. Modeller sıkıştırılmış. Arkada kalan parçalar bellekten atılıyor.
- Ara model dosyaları (215 MB) depoya hiç girmemiş. Yayına giden oyun yaklaşık 16 MB.
- Kayıtta iki yedek yuva ve eski kayıtları yeni biçime çevirme düzeni var.

## Önce yapılacaklar (kart grupları)

- **Kart A: Telefonda ölçüm ekranını güçlendirme** (ekip, küçük): Şu an rapor yalnız son 60 saniyeyi gösteriyor ve en kötü an kayboluyor. Rapor bütün oyunu özetlesin: hangi parçada ne kadar akıcıydı, en kötü 5 saniye nerede oldu, açılış kaç saniye sürdü, kaç MB indi, bellek tahmini ne. Bir de iki deneme düğmesi eklensin: 'keskinliği düşür' ve 'gölgeyi kapat'. Böylece yavaşlığın nereden geldiği anlaşılır. Neden: senin tek telefon denemen boşa gitmesin.
- **Adım 1 (sen): Telefonda tek deneme, yaklaşık 15 dakika** (kullanıcı, küçük): Kart A bittikten sonra yapılır. Oyunu ana ekrandan tam ekran aç, sesi aç, Sarı-Bel'i baştan sona oyna. En sonda bir kez 'Raporu kopyala'ya bas ve metni sohbete yapıştır. Ardından birkaç kısa anket sorusu gelecek: akıcı mı, takılıyor mu, telefon ısınıyor mu, vuruş ağır mı, savuşturma tatmin ediyor mu, ses duyuluyor mu. Neden: kurallarımız 'bitti' demek için telefonda denenmiş olmayı istiyor. Sonraki bölümler de bu bölümün kalıbını kopyalayacak.
- **Kart B: Otomatik deneme makinesi ve kabul betiği** (ekip, küçük): Deneme makinesinin süre sınırı 30 dakikadan 60 dakikaya çıksın. Yayın işine de bir sınır konsun. Aynı derleme iki kez yapılıyor, biri kalksın. Deneme tarayıcısı her seferinde baştan indiriliyor, saklansın. Kart kabul betiğinde bir açık var: kartta 'değişmez' diye yazılan klasörü izinli sayıyor; bu kapatılsın. Bölümler birbirinin klasörüne dokunamasın. İşaretlenmemiş kutusu olan kart 'bitti' sayılmasın. Neden: bir sonraki kart deneme süresini aşıp her şeyi düşürebilir.
- **Kart C: Kurallar, pano ve dizin temizliği** (ekip, küçük): 'Bitti' kuralı ikiye ayrılsın: 'kart bitti' ve 'bölüm bitti (telefonda denendi)'. Kartlara 'telefon: bekliyor' işareti konsun. Yapılacaklar panosu güncellensin: biten işler hâlâ 'sırada' görünüyor ve deneme sayısı 76 iken 23 yazıyor. Dizine kartlar, Sarı-Bel haritası ve bölüm kodu eklensin. Tasarım belgesindeki eskimiş tablolar (yükseltme, yetenek ağacı, eski tuşlar) kararlara bağlansın. Telefon bütçe kuralına da tek satır eklensin: ölçülen sayıya gölge dahil, gerçek pay yaklaşık 2 kat. Neden: her oturum ilk bu belgeleri okuyor. Eski bilgi yanlış işe yol açar.
- **Kart D: Deneme setini bölümlere ayırma** (ekip, orta): Deneme setindeki her madde hangi bölüme ait olduğunu taşısın. Yalnız bir bölümün maddeleri çalıştırılabilsin. Her maddenin süresi yazılsın. Sonuçlar bir dosyaya yazılsın, düşen maddenin ekran görüntüsü alınsın. Model yüklenirken oyun saati ilerlemesin; şu an makinenin hızına bağlı. 2965 satırlık tek dosya, ortak kısım ve bölüm dosyaları olarak bölünsün. Bütçe ölçümleri kısaltılsın; süreyi bunlar yiyor, yaklaşık %46. Neden: ikinci bölümle süre saatleri bulur, yeni maddelerin yeri de kırılgan hale gelir. Deneme sonuçlarının parmak izi bir kez yenilenir.
- **Kart E: Depo ve lisans kaydı** (ekip, küçük): Oyunda kullanılan 9 modelin lisans kaydı hiç yok: Almambet, kurt, Malgun, okçu, kalkanlı, Koçcaş, Albarstı (iki dosya) ve kurt resmi. 3 modelin kaydı yarım. Bunlar yazılsın ve her Meshy işinin kimlik numarası not edilsin. Yayından önceki denemeye 'kaydı olmayan dosya yayına çıkamaz' maddesi eklensin. Belge görselleri sıkıştırılarak küçültülsün; depoyu en hızlı şişiren bunlar. Hiç kullanılmayan 10 zemin dokusu (3 MB), kullanılmayan 3 kütüphane ve oyun klasöründe dağınık duran dosyalar kaldırılsın. Neden: lisans kaydı kesin kural. Her yeni bölüm yeni model getirecek.
- **Kart F: Bölüm altyapısı (ikinci bölümden önce şart)** (ekip, orta): Ana kodda, kayıt sisteminde ve bölüm seçiminde 'Sarı-Bel' adının elle yazıldığı yerler genel bir 'bölüm' yapısına çevrilsin: sahneyi kur, kaydı yükle, kaydet, yeni oyun. Kayıt bölümden bağımsız bir biçime geçsin, eski kayıt da korunsun. Kazanılan yeteneklerin (Kırk Çilten) sonraki bölüme taşınması kurulsun; şu an kaydediliyor ama hiç okunmuyor. Her bölüm ayrı yüklensin. Neden: bunsuz ikinci bölüm her yere kopya dal ister. Bir dal unutulursa kayıt kaybolur.
- **Kart G: Son kalitede örnek parça (senin kararın)** (kullanıcı, büyük): İkinci bölüme geçmeden önce Sarı-Bel'in tek bir parçası son kalitede kurulsun: gerçek zemin, ot, kayalar, ışık, sis, gerçek modeller. Sonra telefonda ölçülsün ve 'görünüş bu mu' diye sana sorulsun. Neden: Sarı-Bel yalnız bloklarla telefon bütçesinin yaklaşık %91-93'ünü dolduruyor. Gerçek sanat eklenince sınır aşılırsa beş bölümün yerleşimi yeniden açılır. Bu iş büyük, o yüzden sana soruluyor.

## Sonra

- Ortak düşman ve ortak patron yapısı (yeni bir DÜŞMAN TÜRÜ eklenmeden önce). Bugün her düşman türü ayrı listelerde tutuluyor. Önce deneme seti için ince bir ara katman kurulsun, sonra listeler teke indirilsin. Kamera kodu da oyuncu dosyasından ayrılsın. Karar: ekip. Büyüklük: orta.
- Bölümler arası ortak kurallar: düşmanın kovalama sınırı, bölge sınırı, vazgeçme. Şu an bu kurallar Sarı-Bel dosyasının içinde. İkinci bölüm kurulurken ortak bir yere çıkarılsın; tek bölümle şimdiden ayırmak tahmin olur. Karar: ekip.
- Otomatik denemeyi bölüm bölüm aynı anda çalıştırmak, böylece süre bölüm sayısıyla büyümez. İkinci bölümle birlikte ve Kart D'den sonra yapılır. Karar: ekip.
- Yeni modeller ilk göründüğü anda yaşanabilecek takılmayı önlemek: yüklenince önceden hazırlansın. Bu iş her bölüme yarar. Karar: ekip.
- Kartları dar tutmak: bölüm kartları yalnız kendi klasörüne dokunsun, ortak dosya için ayrı küçük kart açılsın. Kart metni ve sonuç bölümü kısa tutulsun. Karar: ekip.
- Hangi yeteneklerin bölümden bölüme taşınacağı ve bölümlerin sırası ikinci bölüm tasarlanırken sana sorulacak (hikâye kararı).
- Küçük temizlikler: ekran dışındaki karakterleri çizmemek; telefon ekranı kararırsa 'dokun, yeniden yükle' yazısı göstermek; doku belleği için bir üst sınır koymak ve yaklaşınca sıkıştırmaya geçmek; gökyüzü resmini küçültmek (1,3 MB). Karar: ekip.
- Kalan yer tutucuların (geçici sesler, 'yapımda' yazıları, Almambet'in son vuruşu) tek bir listede toplanması. Yayından önceki denemeye 'yapımda yazısı kalmadı' maddesi eklensin. Karar: ekip.
- Sade oyun kabuğu: açılış, devam et / yeni oyun, duraklatma düğmesi, oyuncu ayarları (ses, kamera, zorluk). Görünüşü sonra yapılır. Oyun arka plana geçince zaten duruyor, bu yüzden acil değil. Karar: ekip.
- Karar günlüğündeki satırlar çok uzun. Bundan sonra her karar tek cümle yazılsın, ayrıntısı karta konsun. Karar: ekip.

## Belirsiz kalanlar

- Sarı-Bel'in telefonda ne kadar akıcı oynadığı bilinmiyor. Hiç ölçülmedi.
- Telefonda gölge dahil ölçülen sayaç 1,5 milyon üçgende akıcı kalmış, bizim sınırımız 750 bin. Yani bugünkü '%91-93 dolu' sözünde yaklaşık 2 katlık bir güvenlik payı var. Bu payın bilerek mi bırakıldığı belgede yazmıyor. Çağrı sayısı ile üçgen sayısı aynı anda yüklenince telefonun nasıl davrandığı da ölçülmedi.
- Otomatik denemenin süreleri ve koşu numaraları (28 dk, 35 dk, bütçe maddelerinin payı %46) internetsiz yeniden doğrulanamadı. Koddaki ve belgedeki kanıtlar ise doğrulandı.
- Deneme setinin bölüm yolu sanıldığından daha çok deneniyor: 76 maddenin yaklaşık 35'i Sarı-Bel'de çalışıyor. Yalnız genel düşman davranışı maddeleri (3-40) bölümdeki kod yolunda denenmiyor. Bunun bir hata kaçırıp kaçırmadığı belirsiz.
- Duraklatma ve menü konusu: oyun arka plana geçince zaten duruyor ve kaydediyor. Duraklatma ekranının ve menünün eksikliği engel mi, sonraya mı kalabilir? Bu bir yön tercihi.
- Ekran dışındaki karakterleri çizmemenin ne kadar kazandıracağı ölçülmedi. Arenada kazanç büyük olasılıkla az.
- Yeni modeller ilk göründüğünde telefonda kaç milisaniyelik takılma olduğu ölçülmedi.
- iPhone Safari'de: sessiz düğmesinin oyun sesini kısıp kısmadığı, ekran kartı süresinin ölçülebilip ölçülemediği ve sekmenin bellek sınırı doğrulanmadı.
- Meshy'nin eski işleri ne kadar süre sakladığı, GitHub sürüm eki sınırları ve bu çalışma alanının kalıcılığı doğrulanmadı.
- Depo büyüme hızı ('yaklaşık 2 ayda 1 GB') doğrusal bir tahmin. Son günlerde değişiklik sayısı düştü.

## Teknik ek (kanıtlar: dosya:satır)

KİMLİK EŞLEMESİ: Kod = M, Performans = P, Deneme/CI = C (raporda D1-D10, "Deneme seti ve CI"), Varlık = V, Çalışma düzeni = Z (raporda D1-D10, "Çalışma düzeni"), Yol haritası = Y. "[düzeltilmiş]" düzeltilmiş önemi gösterir.
ATILANLAR (doğrulamada yanlış çıktı):
- M7: carpismaCoz carpisma.ts:15'te, olumBildir kisilik.ts:168'de, ikisi de ortak. vurul() gövdeleri birebir aynı değil. Bunun yerine "dokunuldukça DusmanTemel'e geçirilir" notu kalır (küçük).
- Y4 ana iddiası: Almambet ortak Oyuncu'nun parçası (oyuncu.ts:22, 129, 162, 310; almambet.ts:251, 258). Yalnız Sırgak/Çubak sorusu kalır (kullanıcıya soruldu).
BELİRSİZ: M8 (küçük), Y6 (küçük).

=== ENGELLEYİCİ [düzeltilmiş] ===
P1/Y1/Z1. Telefonda ölçüm yok.
- Telefondaki son sayısal rapor docs/teknik/7.1-hareket-kamera.md:38'de (2026-12-12): 54 çağrı, 2.718 üçgen, 58-60 FPS.
- Kart 15:93, 19:234, 21:222/253'te "FPS iPhone'da ölçülmedi" yazıyor. YAPILACAKLAR.md:20 son deneme ✅ 2026-12-15; :24 2026-12-18 yayınının denemesi bekliyor.
- 2026-12-15'ten sonra oyun/'a dokunan 10 yayın var: #95, 98, 99, 100, 102, 103, 106, 107, 108, 110 (12 değil; #97 ve #109 yalnız belge).
- E.8 (05-KESIN-KURALLAR.md:47-48): "Bitti = iPhone'da denendi". Kart 18:203/210'da kural bekçisi RET vermiş.
- Probe ölçümü: Sarı-Bel açılışı 173 çağrı, 478.828 üçgen, 24 doku, 177 saydam ağ, 215 gölge düşüren ağ. Arena + katır 152 çağrı, 475.463 üçgen (Kart 21:219). Parça 2+3 dört yöne bakışta 684,3 bin (Kart 21:220) ve 698.381 (Kart 19:231-233). 714 bin yalnız plan.
- Yük testi tek dokusuz MeshStandard ile yapılmış (gosterge.ts:49-50). Dokular, iskelet, saydam efekt ve ACES (main.ts:36) testte yoktu. MSAA, PCF ve 1748×804 testte vardı.
- Pay: 6.3-performans-gostergesi.md:33-34'e göre sayaç (gölge dahil) 1,5 milyon üçgen ve 2.040 çağrıda 55+ FPS tutmuş. E.1 (05:41) gölge dahil 750 bin / 1000 çağrı. Birleşik yük için yalnız tek bir ölçüm var: 1.034 çağrı ve 4,18 milyon üçgende 25 FPS (6.3:28).
- Ölçüm notu: Claude çerçevesi FPS'i 30'la sınırlıyor (6.1 notu, 5.1:19), bu yüzden deneme ana ekrandan tam ekranla yapılmalı.

C1. CI zaman sınırı.
- .github/workflows/deneme.yml:21 timeout-minutes: 30. oyun-pages.yml'de derle ve yayinla işlerinde timeout yok (varsayılan 360 dk).
- Son dal koşusu 50308779756: 1656 sn, iş toplamı 28:15. Yayın koşusu 50321028093: deneme 2116 sn (CI sayıları internetsiz doğrulanamadı).
- Düzeltme: ikisine de 60.

M2. Bölüm yaşam döngüsü elle yazılmış.
- main.ts'de 'saribel' 22 satırda / 41 kez geçiyor: 40-41, 60-61, 91, 102-110, 116-119, 131, 142, 186.
- bolum.ts:6 tür birleşimi 'deneme'|'saribel'; :47 URL denetimi; :50 localStorage denetimi; :42-43 'kokcal.bolum' anahtarı.
- kayit.ts:23, 38, 140'ta sabit saribel alanı.
- Bolum arayüzünde (bolum.ts:18-40) sahneKur/kayittanYukle/kayitVerisi/yeniOyun kancaları yok. Var olanlar: patronGirisi, patronKamera, kesifKadraj, araSahne, diril, sifirla. Bunların üstüne kurulmalı.
- Öneri: BOLUMLER: Record<BolumKimlik, () => Promise<Bolum>> kayıt defteri; tembel import (M9 ile birlikte); kayıtta bolumler: Record<string, unknown> + GOCLER'e (kayit.ts:43) saribel çevirici. Sonunda main.ts'te bölüm adı kalmamalı.

Y2. Dikey dilim yok.
- YOL-HARITASI.md:137-166 sırası 9 → 10 → 11. "Dikey dilim" yalnız docs/kartlar/02-yapim-verileri.md:114'te geçiyor. 8.5 performans ⬜ (YOL:132).
- Bunu kullanıcı karara bağlar (soruldu). CC0 dokular #90'da indirildi.

=== ÖNEMLİ ===
M1. Ortak Dusman arayüzü yok.
- Düşmanlar yalnız Hedef'i uyguluyor (savas.ts:51-66).
- oyuncu.ts:112-120'de 7 liste var (yagmacilar, suru, ekSuruler, gozculer, kalkanlilar, uzakcilar, malgunKorumalari); :122-127'de 4 patron alanı.
- Listeler tek tek dönülüyor: yenidenBasla 242-247, guncelle 312-323, main.ts:71-92 panel.
- saribel.ts'de 8 `as unknown as` var; :50'de yerel `type Dusman`.
- Kısmi ortak görünüm zaten var: oyuncu.ts:210 `private dusmanlar(): Hedef[]`.
- nobeteDon her düşmanda tanımlı: dusman.ts:453, kurt.ts:293, kalkanli.ts:304, uzakci.ts:291, gozcu.ts:176.
- Yeni düşman TÜRÜ eklenmeden önce yapılmalı; M5'ten sonra.

M3. Bölümler arası ilerleme.
- yetenekler yalnız main.ts:119'da (push ve tekrar denetimi) kullanılıyor.
- cilten.ts:84 kilitli = false. Yalnız saribel.ts:225/237/318 değiştiriyor.
- Üst düzey bolum, kayitNoktasi, buluntular, gelistirmeler hiç kullanılmıyor (kayit.ts:12-15, 30-33).
- bolumeGec yalnız zorluk.ts:78 ve gosterge.ts:429'dan çağrılıyor.
- Risk: klasör '4-saribel', yani daha önce gelen bir bölüm Kırk Çilten açık başlar. Kart F'ye konmalı.

M4. Oyuncu tanrı nesne.
- oyuncu.ts 694 satır, 436 `this.`.
- PATRON_KAM :39-43; patronKam ad dalları :585-592; sabit doğuş yerleri {25,18} ve {-5,44} :230-231.
- Kamera kodu :473-643. DOM oluşturma :171-181.
- bolum.patronGirisi/patronKamera kısmen var (:229, :592).

M5. Deneme seti iç alanlara bağlı.
- deneme.mjs 2965 satır; 317 satırda / 450 yerde window.oyun|bolum.
- Sayımlar: yagmacilar 58, uzakcilar 49, govde 57 (private, oyuncu.ts:139), suru 44, kalkanlilar 37, gozculer 19.
- M1/M4'ten ÖNCE geliştirme kipinde window.oyun.test ara katmanı kurulmalı.

M6. Genel bölüm kuralları Sarı-Bel'de.
- Gerçekten genel olanlar: saribel.ts:527-566 (pesteGuncelle/vazgec/bolgeDisi), korunak'ın sınırlama kısmı, PESTE/BOSTA (40-72).
- Bölüme özgü olanlar: kacis :448, sonGuncelle :456, boru :500, lekeGuncelle.
- Bölüm 2 kurulurken bolumler/ortak/ altına çıkarılmalı.

P2. Rapor yalnız son 60 saniye.
- gosterge.ts:396 son 60 sn'yi kesiyor. En kötü kare 1 sn'de sıfırlanıyor (:189-201).
- saniyelik dizisi kırpılmıyor (:42, :197), yani oturum geçmişi zaten bellekte. Eklenecek: her saniyeye parça/kayıt noktası (saribel.ts:567-568), en kötü 5 sn, parça başına en düşük ve ortalama.
- Kart A'ya P4 eklenir: keskinlik 2/1,5/1 ve gölge aç/kapa düğmeleri (main.ts:32-35 sabit; mapSize sahne.ts:44, saribel/sahne.ts:756). P6 da eklenir: ilk kare ms, bütün modeller ms, MB. P7 de eklenir: boyutlardan doku MB tahmini; panel yalnız adet yazıyor (gosterge.ts:240). Tahmin: Sarı-Bel ≈ 102 MB.

P5. Gölgelendirici ön derlemesi.
- main.ts:168-174'te açılışta eşzamanlı compile; initTexture yalnız efektler.ts:604'te.
- glb'ler derlemeden sonra geliyor. Malgun/katır oyun ortasında kuruluyor (saribel.ts:182-211, :413-416).
- Katır efektleri DoubleSide + saydam MeshBasic (katir.ts:103, :114), yeni program gerektirebilir.
- Öneri: ortak yükleyicide compileAsync + initTexture.

C2. Seri koşu, bölüm başına yaklaşık 30 dk.
- Deneme alanının 41 maddesi ≈ 319 sn; Sarı-Bel'in 35 maddesi ≈ 1795 sn (log tahmini).
- Matrix ile paralel koşu Bölüm 2 ile birlikte, C4/C5'ten sonra yapılır; parmak izi değişir.

C3. Bütçe maddeleri.
- __ciz bloklarının yerleri: deneme.mjs 1932-1934, 2284-2289, 2620-2635, 2857-2867. sn(0.3) = 9 kare (DT 1/30, :27, :95-97).
- 67, 58, 76, 45 ≈ 978 sn / 2114 (%46, doğrulanmadı).
- 76 birebir 67 değil: katır görünür (:2864). Birleştirilirse katırlı durum korunmalı. Parmak izi bir kez yenilenir.

C4. Madde tablosu.
- :33 SADECE yalnız Number. :2927 ve :2933 elle yazılmış diziler. :2934 'n >= 41'. yaz() :36-39 süre yazmıyor.
- Öneri: {no, ad, bolum, f} tablosu, DENEME_BOLUM ve madde başı süre.

C5. Sıra bağımlılığı.
- Tek sayfa :2876-2948. sbMaddeler sırasız: 45, 48'den sonra; 64 ve 50 sonda.
- sbAcilis düşerse 35 madde 'denenemedi' (:2939). Açılış düşerse :2945'teki listede yalnız 37 deneme alanı maddesi var.
- temiz() yeniden yüklemiyor (:139-142).

C6 + kaçan bulgu. Yükleme döngüleri duvar saatine bağlı.
- deneme.mjs 207-210, 1757-1760, 2070-2073: `__adim(1)` + `uyu(20)`. Bu, Kart 08'deki "makine hızından bağımsız" ilkesini çiğniyor. Kart 17:118 de doğruluyor.
- Parmak izi tek hash (:2959).
- Öneri: bekleme sırasında kare ilerletilmesin, yükleme sözü beklensin; madde başı iz.

C7. Dosya bölme.
- 106 üst düzey fonksiyon; Kart 21:82 bu dosyayı izinli listesine alıyor.
- deneme/ortak.mjs + deneme/bolumler/0-deneme.mjs + 4-saribel.mjs; parmak izi aynı kalmalı.

C8. Sonuç dosyası.
- Normal turda dosya yazılmıyor. writeFileSync yalnız :1240 KALIBRE yolunda.
- Workflow'larda upload-artifact yok. kart-kabul.sh:61-63 yalnız conclusion'a bakıyor.
- Öneri: sonuclar.json + düşen maddede ekran görüntüsü + if: always() ile yükleme; kart-kabul düşen maddeyi ve izi yazsın.

C9. Yerel 2 tur kuralı (05:56).
- Kart 21:196: 930 + 1058 sn. Kullanıcı kararı (soruldu); önce C6 kapanmalı.

V1. Lisans kayıtları.
- LISANSLAR.md'de grep -c = 0 olanlar: albarsti.glb, albarsti_sac.glb, almambet.glb, kalkanli.glb, kocacas.glb, kurt.glb, kurt_onder.jpg, malgun.glb, okcu.glb.
- yagmaci, gozcu ve tufekci yalnız klip eki satırlarında (:18-19). :8 eskimiş.
- Kaynak bilgisi: 8.4-almambet-plani.md:83, 141, 150-151, 165; 8.5-patronlar-plani.md:40, 55, 71, 83.
- Ek: Meshy iş kimlikleri hiçbir yerde yok; Not sütununa yazılsın.
- Yayın kapısı maddesi: "oyun/public'teki her izli dosya adı LISANSLAR'da geçer".

V2. Ham dosyalar.
- Gitignore'lu ara dosyalar 232,7 MB (_kurt_ham.glb 49 MB). manas, malgun, katir, albarsti, kalkanli, kocacas için ham yok.
- 03-ilk-indirme.md:8 "geçici klasörde". Kullanıcı kararı (soruldu).

V3. Depo büyümesi.
- Geçmiş blob'ları 136,6 MiB: docs/kartlar 64,4, docs/gorsel 36,2, oyun/public 20,1. 267 commit (10-18 Aralık).
- Kart görsellerinin 133'ünden 114'ü PNG. İzli docs/kartlar 45,7 MB.
- Kural: JPEG/WebP q80, en çok 1280 px, kart başına en çok 3 MB, aynı adla üzerine yazma yok. Geçmiş yeniden yazılmasın.

Z2. kart-kabul.sh açığı.
- :29-31 Dokunulabilecek bölümündeki bütün ters tırnaklı yolları izinli sayıyor. Kart 18:83, 19:71, 21:79'da '`oyun/src/bolumler/0-deneme/` DEĞİŞMEZ' izinli çıkıyor. Kart 17-19 bütün bolumler/'e izin veriyor. F.13 (05:62).
- Öneri: yalnız '- `yol`' satırının ilk ters tırnağı sayılsın; '## Dokunulmaz' bölümü; başka bölüm klasörüne dokunan kart RET. KALIP.md'ye "açıklama ters tırnak içine yazılmaz" satırı. Hatalı bir dalda bir kez denensin.

Z3. E.8 ikiye ayrılsın.
- 05:47; #107 kararı kural dosyasına işlenmemiş (A.7, 05:14).
- KALIP.md "Bitti sayılması için" listesine "iPhone: ana sayfada bekliyor" eklensin. Kart 17-21 Durum satırına "telefon: bekliyor" yazılsın.

Z4. 00-DIZIN eksikleri.
- kartlar, 9.2-saribel-harita, katir-hazirlik ve bolumler/ yok; :49 yanlış başlık altında.
- Dizinde olmayan 23 dosya: katir, katirModel, kisilik, efektler, carpisma, supheOrtak, gosterge, kontrol, kayit, surum, global.d.ts ve 12 *Model.ts.
- F.11 (05:61) ile dizin kuralı (:47) netleştirilsin.

Z5/Y9. Pano ve belge eskimesi.
- YAPILACAKLAR.md:9 'Sırada 1' bitmiş işi gösteriyor; :15 '23 madde' (gerçek 76); 'Son yapılanlar' 50-64 2026-12-13'te kalmış.
- Sonraya notlarda biten işler duruyor: Malgun katır saldırısı #110, U5 #102.
- GDD çelişkileri: 6.1 'Yurtta yükselt' / #33; 6.3 tuşlar / #26; 6.4 ağaç ve ekipman / #33; 7 paleti / #35. YOL:129 8.1 durum sütunu ⬜.
- Öneri: pano en çok 60 satır / 4 KB.

Z6. Kartlar geniş.
- İzinli yol sayısı: Kart 17'de 23, 18'de 24, 19'da 27. Satır: 18 → 213, 19 → 270, 21 → 272 (02 de 206).
- CLAUDE.md:22 ile KALIP.md:42 arasında gerilim var.

Y3. Dövüş hissi onayı yok.
- #85 (04:90) "ses denenmedi, düşmanlar çok yapay". ses.ts:1 yer tutucu, :2 dokunuşla açılıyor. Telefon anketine eklendi.

Y7. Kapsam ölçüsü.
- #13 (04:18), 2.2-kapsam:8; 9.2:11 '~30 dk'. Gerçek ölçü yok. Kullanıcıya soruldu.

Y8. Albarstı sırası.
- YAPILACAKLAR.md:10 ve :26; YOL:131-132; 9.1:19 (Bölüm 2 patronu).

Kaçan: Sırgak/Çubak.
- #30 (04:35) onları Bölüm 3-4'e koyuyor; kodda yoklar; #109 katır vuruşunu uyarlamış. Kullanıcıya soruldu.

=== KÜÇÜK ===
- M9: Tek paket 1.065,85 kB (gzip 295,79), >800 kB uyarısı; main.ts:15-17 statik import. Three.js tek başına ≈540 kB.
- M10: recast-navigation, @recast-navigation/three, three-mesh-bvh src'de 0 kullanım. Karar #90 (04:95) ve Kart 02:136-137 indirtmiş; YAPILACAKLAR "Navmesh gerekmez". Karar güncellensin.
- V4/V7 ve kaçan bulgu: oyun/ kökünde 16 html ve 4 izli png (100-ocak, 71-engel, 72-agir, 72-vurus; 445.277 B). Gitignore'lu *-inceleme.html dosyaları da var. Bazı html'lere 8.2-manas-model-plani.md'den bağlantı veriliyor, taşınırsa bağlantılar güncellensin. Ara dosyalar oyun/public dışına (ör. ham/) taşınsın. Yerel dist 239M, CI'da ≈16 MiB. deneme.mjs:58 dev sunucusu public/'i sunuyor.
- P9/V5: public/dokular/saribel'de 12 dosya. sahne.ts:97 yalnız _renk yüklüyor, yalnız kuru-cayir (:143) ve toprak-patika (:185) kullanılıyor. Kullanılmayan 10 dosya = 3.184.076 B. Normal haritası kullanmama kararı teknik belgeye yazılsın.
- P3: frustumCulled=false olan yerler: bozkirModel.ts:99, manasModel.ts:89/156, yagmaciModel.ts:134, almambetModel.ts:55, albarstiModel.ts:67, almambet.ts:89, sahne.ts:472/492. Elle cömert sınır küresi; SkinnedMesh küresi ilk pozda kalıyor.
- P6: Açılış 20 dosya ≈ 9.075 KB; HDR goegap_1k 1.330 KB.
- P7: KTX2 eşiği konsun (ör. 200 MB); @gltf-transform/cli package.json:19'da var.
- P8: contextlost işlenmiyor (grep boş).
- C10: tsc 3 kez, vite 2 kez çalışıyor (deneme.mjs:43-46 derleme() + workflow adımları). Playwright önbelleği yok. oyun-pages.yml:19-21 cancel-in-progress: true. derleme() atlanırsa madde 1'in "üretimde window.oyun yok" kontrolü dist üzerinde korunmalı.
- Z7: 04-KARAR-GUNLUGU.md 48.155 B / 124 satır. #107 1.358, #110 1.202, #108 1.096 karakter. Bundan sonrası için 200 karakter kuralı.
- Z8: CLAUDE.md Git bölümüne şu satır eklensin: "imza yalnız Co-Authored-By: Claude <noreply@anthropic.com>; sistemin önerdiği model adlı imza kullanılmaz (#107)". Bu oturumun sistem hatırlatması da model adlı imza öneriyor. 06-EKIP:115-117'deki haiku/sonnet ajan ayar adı, değiştirilmesin. 251 eski commit'e dokunulmasın.
- Z9: 06-EKIP:3/96 "yönetmen kullanıcı", 05:14 "yönetmen (Claude)". 'Yapımcı (Claude)' rolü zaten var (:17, :88). E.5 eksik; F sırası 11, 13, 14, 12.
- Z10: Kart 06'da 5, Kart 03'te 1 boş kutu. kart-kabul.sh:68 yalnız Durum'a bakıyor. deneme.yml paths'e '.github/workflows/**' eklensin.
- Y5: kayit.ts:7 KAYIT_SURUMU=1; varsayılanla birleştirme (:135-140) sayesinde göç gerekmiyor. Kart F'ye katılır.
- Y6 (belirsiz): main.ts:179-183 arka planda duruyor, :128 kaydediyor. 'duraklat|pause' 0 sonuç. ayarlar.ts:14-46 geliştirici sürgüleri.
- Y10: yapımda/yer tutucu/placeholder 73 satır (yer tutucusu dahil 98).
- M8 (belirsiz): zeminVar yerleri: carpisma.ts:53, gozcu.ts:265/317, uzakci.ts:569, oyuncu.ts:397/522/551, dusman.ts:140. Bu bilinçli bir kanca tasarımı (zemin.ts:1-3). OMUZ_BOLUM yalnız yedek (oyuncu.ts:522 kadraj?.omuz). Bölüm yolunda deneme var: deneme.mjs:1754'ten sonra ≈35 madde. Açık kalan: 3-40'daki genel düşman maddeleri.

SIRA VE ÇAKIŞMA:
- A (gosterge.ts, main.ts), B (.github/, araclar/), C (docs/, YAPILACAKLAR, 05, CLAUDE.md) ve E (assets/, public/dokular, oyun kökü, package.json) farklı dosyalara dokunuyor; paralel yürüyebilir. A ve E ikisi de main.ts'e dokunursa sıraya konmalı. E'nin package.json değişikliği B'nin önbelleğini etkilemez.
- D yalnız deneme.mjs ve deneme/ klasörüne dokunur. Parmak izi bir kez yenilenir.
- F, D ve M5'ten sonra gelir. M1/M4 F'den sonra, yeni düşman türünden önce. G (dikey dilim) telefon sonucundan sonra ve kullanıcı onayıyla.
