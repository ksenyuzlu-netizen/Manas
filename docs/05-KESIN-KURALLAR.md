# Kesin kurallar (standart): çiğnenmez

Her öneri, her kod değişikliği ve her görsel bu listeyle kontrol edilir (Kural bekçisi, bkz. 06-EKIP).
Bir kural değişecekse yalnız kullanıcı değiştirir ve karar günlüğüne yazılır.
İşaretler: ✅ kaynaklı · ❓ doğrulanmadı (yayından önce bakılacak)

## A. Çalışma
1. Kullanıcıyla birlikte karar verilmeden hiçbir şey yapılmaz (#3). Zevk, hikâye, kültür ve yön kararları kullanıcınındır (#54).
2. Kaynak araştırması yapılmadan hiçbir şey önerilmez ve yapılmaz (#6).
3. Yalnız telefonla yapılabilen yol: bilgisayar isteyen araç yok (Unity, Unreal, masaüstü Blender, Xcode).
4. API anahtarı ve şifre sohbete ya da dosyaya yazılmaz; yalnız güvenli form kullanılır. Meshy'de her üretimden önce ne üretileceği ve kaç kredi tutacağı söylenir, onay alınır.
5. Herkese açık depoya kişisel bilgi yazılmaz.
6. **İş denklemi (#65):** uzman sor → uzman karar verir → yap → uzman denetler → uzman onaylar → oyuna koy → dene → olduysa kullanıcıya sun. Hiçbir adım uzmana danışmadan yapılmaz; uzmanın onaylamadığı hiçbir şey kullanıcıya sunulmaz. Uzman yoksa önce uzman rolü kurulur. Kayıt: hangi uzman, ne dedi, onay/ret (belgeye bir satır).
7. **Kural koyma yetkisi (#66):** yönetmen (Claude) iş kalitesi için kendisi kural koyabilir. Her yeni kural gerekçesiyle karar günlüğüne yazılır ve kullanıcıya tek satırla bildirilir. Kullanıcı istediği kuralı kaldırabilir. **Genişletme (#76):** çalışma düzeni, ekip ve yapım hattıyla ilgili kural ve roller kullanıcıya sorulmadan eklenir ya da mevcut kurala eklenir; sistem büyütülür ama bozulmaz: yeni kural eskisiyle çelişemez (çelişki varsa kullanıcıya sorulur), eklemeden önce kural bekçisi bakar. Zevk, hikâye, kültür ve kredi kararları yine kullanıcınındır.
8. **Yapım hattı denklemi (#74):** her yeni karakter, model, silah ya da hareket için şu sıra izlenir, adım atlanmaz: yapımcı brief → kültür danışmanı + kostüm tasarımcısı → konsept sanatçısı → savaş tasarımcısı + dövüş koreografı + animasyon yönetmeni → teknik sanatçı + sinematograf → yapımcı raporları birleştirir → kullanıcıya zevk ve kredi sorusu (A.4) → **Meshy uzmanı** son planı yapar, kare denetimiyle üretir → yapımcı oyuna bağlar → görsel denetçi + dövüş koreografı + sinematograf denetler (ONAY/RET) → testçi → oyuna → kullanıcıya sunulur. Ayrıntı `06-EKIP.md`.
9. **Sorular anketle (#78):** kullanıcıdan cevap bekleyen her soru seçenekli anket (AskUserQuestion) olarak sorulur; düz metinde soru bırakılmaz. Önerilen seçenek ilk sırada ve "(Önerilen)" işaretli.

## B. Kültür ve destan (1.5)
1. Manas ile alay yok, küçük düşürme yok, komedi yok ✅ (2011 Manas Kanunu, 1.5 madde 1).
2. Düşmanlar bugün yaşayan gerçek halklar olarak gösterilmez (Kıtay, Kalmuk vb.) ✅ (#11).
3. Oyun Manas'ı **Kırgız destanı** olarak sunar ✅ (1.5 madde 4).
4. Almambet'in kökeni gizlenmez; Kanıkey pasif gösterilmez ✅ (1.5 madde 3, 7).
5. Din katmanı silinmez, propaganda da yapılmaz. Manas'ın namazda öldürülmesi oynanabilir sahne yapılmaz ✅ (1.5 madde 5, 6).
6. Gerçek Manas Kümbezi ve kutsal mekânlar savaş alanı yapılmaz ✅ (1.5 madde 12).
7. Destandan her sapma belgelenir; oyunda "uyarlamadır" notu olur ✅ (1.5 madde 10).
8. Destan bilgisi kaynakla doğrulanır; doğrulanamayan "doğrulanmadı" diye işaretlenir. Halkın izi taşımayan yer tutucu düşman görünüşü kullanılır (#11).

## C. Ad, marka ve semboller
1. Oyunun ana adında kahraman adları kullanılmaz (Manas, Almambet, Kanıkey vb.); ad "Kökcal" ✅ (#25, Kırgızistan Aralık 2025 usulü).
2. **Devlet sembolleri kullanılmaz:** hiçbir ülkenin bayrağı, arması, marşı, resmî amblemi oyunda ve tanıtımda yer almaz. Kırgızistan'da bunların kullanım düzeni yasayla belirlenmiş ✅ (Devlet Sembolleri Kanunu, 2004, No. 91). Yurt tündüğü bir ev parçası olarak sahnede bulunabilir ama bayrak düzeninde (kızıl zemin, güneş) kullanılmaz. (Kullanıcı kuralı, 2026-12-12)
3. **Gerçek kişi yok:** yaşayan ya da yakın dönemde yaşamış gerçek kişilerin adı, yüzü, sesi kullanılmaz (manasçılar, siyasetçiler, ünlüler dahil). Karakterler destandaki kişilerdir. (Kullanıcı kuralı, 2026-12-12)
4. Başka oyunlardan karakter, silah görünüşü, arayüz, müzik kopyalanmaz. Tür ve mekanik ilhamı serbest ✅ (Çalışma kuralları, Kültürel 2).
5. Dinî ve kutsal semboller süs ya da düşman işareti olarak kullanılmaz. Şırdak desenleri yalnız giysi, eyer, yurt ve arayüzde, anlam yüklenmeden ✅ (#38).
6. ❓ 2011 Manas Kanunu tam metni ve kahraman adları usulü yayından önce hukukçuya sorulacak (Adım 14.3).

## D. Lisans
1. Her dosyanın (model, ses, yazı tipi, yapay zekâ çıktısı) kaynağı ve lisansı `assets/LISANSLAR.md`'ye yazılır.
2. Meshy yalnız ücretli planla (tam ticari hak) ✅ (#9). Lisansı belirsiz dosya kullanılmaz.

## E. Oyun ve teknik standartları
1. Telefon sınırları: ~1.000 çizim çağrısı, ~750 bin üçgen, 1024 px doku; hedef 60 FPS, en az 30 ✅ (#41, #38).
2. Saldırı dili: beyaz = savuşturulur, kırmızı = kaçılır; her saldırı önceden okunur (#35, #47).
3. Ekranda en çok 6 düşman, aynı anda en çok 2 saldıran (#28).
4. Güç parayla satılmaz; rastgele ganimet yok (#33).
6. **Hareket çeşitliliği (kullanıcı kuralı, 2026-12-13):** zincir vuruşların her adımı ayrı bir harekettir ve bir öncekinin devamı gibi akar (ilk vuruş → ikinci vuruş → bitirici; aynı klip tekrar edilmez). Her karakterin (Manas, yoldaşlar, düşmanlar, patronlar) hareket seti kendine özgüdür; başka karakterin klibi paylaşılmaz. **Kontrol (#77):** klip almadan önce `oyun/src/*Model.ts` içindeki bütün klip adları taranır; aynı ad (ya da aynı klibin başka adla kopyası) varsa alınmaz.
7. **Doğrulanmadan oyuna konmaz (kullanıcı kuralı, 2026-12-13):** model, silah, eşya ya da hareket oyuna rastgele/göz kararı konmaz. Önce ilgili uzman yakın çekim, en az 3 açıdan ve her hareket türünden (bekleme, koşu, her vuruş, savunma) görüntüyle denetler; kontrol listesi: el sapı gerçekten kavrıyor mu (sap avuç içinden geçiyor, bilekten değil), ağız/uç ve keskin kenar doğru yönde mi, ölçü, gövdeye girme (iç içe geçme), anatomi (yön, parmak, simetri). Uzman "doğru" demeden ve görüntü kullanıcıya gösterilmeden yayımlanmaz. Kullanıcı her ayrıntıyı denetlemek zorunda kalmamalı. **Denetim ölçeği (#67):** kusur iki sınıfa ayrılır. *Engelleyici*: oyundaki en yakın kamera uzaklığında (şu an ~1,9 m, çömelme) ya da daha uzakta görünen her kusur; düzeltilmeden oyuna girmez. *Küçük*: yalnız bundan yakın (makro) çekimde görünen kusur; belgeye yazılır, ucuzsa düzeltilir, oyunu bekletmez. Yakın çekim 0,5 m'den yine alınır (tutuş, yön, anatomi bunlarla denetlenir); sınıflandırma 1,5 m çekimle yapılır. Hareket klibi istenmeden önce önizlemesi kare kare incelenir (#69).
8. "Bitti" iki türlüdür (#111): **kart bitti** = iş yapıldı, denendi (deneme seti + CI), uzman onaylı, yayında; kartın Durum satırına "telefon: bekliyor" yazılır. **Aşama/bölüm bitti** = ayrıca iPhone'da denendi, bütçeyi aşmıyor, belgeler ve karar günlüğü güncel.

## F. Sayfa düzeni (kullanıcı kararı #87, 2026-12-15)
"Sayfa" = ayrı bir Claude oturumu. Amaç: bilgi tek kapıdan girer, tek kapıdan çıkar; bir iş başka işi bozmaz.
1. Karar yalnız **ana sayfada** alınır; iş sayfası karar vermez, öneri yazar.
2. Oyunu yalnız ana sayfa yayınlar (yayın dalı `claude/festive-fermi-exa8pe`); iş sayfası yalnız kendi dalına gönderir, yayın dalına dokunmaz.
3. Aynı anda **tek** iş sayfası açık olur.
4. Her iş sayfası bir **iş kartıyla** başlar (`docs/kartlar/`): ne yapılacak, dayandığı karar, dokunabileceği dosyalar tek tek. Kart dışındaki dosyaya dokunan iş kabul edilmez.
5. İş sayfaları da iş denklemine (A.6) ve yapım hattına (A.8) uyar.
6. Her yayından önce **deneme seti** çalışır (Manas vuruşları, düşman saldırısı, üç patron, Almambet, Kut, FPS); biri geçmezse yayın yapılmaz. **Makine kapısı (#97):** GitHub yayın işi tsc ve deneme setini yüklemeden önce kendisi koşar; düşerse yayın olmaz, eski sürüm kalır. İş sayfası dalları (`claude/is-*`) da GitHub'da ayrıca denenir. Ana sayfanın yerel 2 turu da sürer; kart kabulü `araclar/kart-kabul.sh <dal> <kart>` ile başlar.
7. Yayından sonra bir şey bozulursa önce bir önceki sürüme dönülür, sonra hata aranır.
8. İş bitince sonuç karta yazılır, sayfa kapanır.
9. İş sayfası özetlenmeye bırakılmaz: iş bitince kapanır; özetleme başlarsa devirle kapanır, yenisi açılır. Ana sayfa kalıcıdır (kullanıcı kararı, 2026-12-15): yalnız konuşma ve karar için kullanılır, ağır iş (kod okuma, deneme, üretim) iş sayfasına verilir; böylece kısa kalır ve kota az harcanır.
10. Meshy kredisini yalnız model sayfası harcar; her üretimden önce kullanıcı onayı (A.4).
11. Ortak bilgi yalnız üç yerde: bu dosya, `04-KARAR-GUNLUGU.md`, `YAPILACAKLAR.md`. Yeni bilgi belgesi açılmaz.
13. **Bölümler (#88):** her oyun bölümü kodda kendi klasöründe durur (ör. `oyun/src/bolumler/4-saribel/`); ortak parçalar (Manas, düşmanlar, patronlar) tek yerde kalır. Her bölüm ayrı iş kartıyla yapılır; bir bölümün kartı başka bölümün klasörüne dokunamaz. Bölüm başına kalıcı sayfa açılmaz.
14. **İş sayfası yalnız kartı okur (kullanıcı kararı, 2026-12-15):** gereken kural ve bilgiyi ana sayfa karta yazar; iş sayfası hikâye, karar günlüğü, eski konuşma ya da başka belge okumaz, yalnız işini yapar. Kota için.
12. **Devir:** sayfa kapanmadan önce sohbetteki her kullanıcı notu, yarım iş ve verilmemiş karar panoya yazılır, kullanıcıya gösterilir; kullanıcı onaylamadan sayfa kapanmaz. Yeni sayfa ilk iş panoyu okur ve kullanıcıya "şunları devraldım" der.

## Kaynaklar
- [Kırgız Devlet Sembolleri Kanunu, 2004 No. 91 (WIPO Lex)](https://www.wipo.int/wipolex/ru/legislation/details/11550) · [24.kg: bayrak kurallarına aykırılığa ceza tasarısı](https://24.kg/vlast/275334_vkyirgyizstane_vvedut_shtrafyi_zaispolzovanie_porvannogo_iobestsvetivshego_flaga/)
- Öteki maddeler: `docs/arastirma/1.5-kulturel-hassasiyet.md` ve karar günlüğü.
