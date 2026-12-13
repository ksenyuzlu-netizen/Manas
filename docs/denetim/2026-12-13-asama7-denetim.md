# Aşama 7 kapısı öncesi denetim (2026-12-13)

Altı denetim ekibi oyunu kendi tarayıcılarında oynadı, kodu ve belgeleri inceledi. Bu belge toplantı özetidir. Ayrıntılı raporlar oturum sırasında alındı; kalıcı olanlar burada.

## Kısa özet
- **Kritik hata (çökme, kilitlenme):** yok. Üç patron da baştan sona bitirilebiliyor.
- **1 kural ihlali:** Zorlu'da aynı anda 3 saldıran, oysa kural en çok 2 (E.3, #28). Karar kullanıcıda.
- Asıl sorunlar:
  - Yenilen patronların dirilmesi
  - Ölüyken vuruş
  - Alttaki ipucu bandının tuşları örtmesi
  - Kut çubuğunun dokunmak için ince olması
  - Kut, Kırk Çilten ve Güç'ün oyuncuya hiç anlatılmaması
  - Savuştur'a seri basmanın cezasız olması

## A. Ekibin düzelteceği teknik hatalar
| # | Ne | Kaynak ekip |
|---|---|---|
| 1 | Yenilen patronlar, oyuncu başka yerde ölünce diriliyor; ölünce uzaktaki yarım kalmış arenaya ışınlanma | Patron |
| 2 | Kocacaş yeniden kurulunca yatık ve içinden geçilebilir; aşama 3 devamında hemen ateş ediyor (2–3 sn ateşsiz süre); Malgun'un bazı iç durumları sıfırlanmıyor | Patron |
| 3 | Ölüyken (2 sn karartma) Vuruş çalışıyor ve Kut kazandırıyor; ölüyken yeniden ölüm süresi uzayabiliyor | Dövüş |
| 4 | Hava taşıyla donan düşman saldırı hakkını tutuyor (Hikâye'de bütün saldırılar 3 sn kilitlenir) | Teknik, Dövüş |
| 5 | Küçük sağlamlık işleri: `sekYok` istisnada açık kalabilir, dt=0'da NaN, Almambet'in bayat hedefi, `can` tip güvenliği | Teknik |
| 6 | "Tam ekran" ipucu bandı alttaki tuşları ve uyarı oklarını örtüyor → üste alınacak, birkaç saniye sonra kaybolacak | Görsel, Arayüz |
| 7 | Kut çubuğunun dokunma alanı 24 px → en az 44 px | Arayüz |
| 8 | Almambet'in yazısı ile savaş yazısı çakışabiliyor; açık gökte zor okunuyor → yer ayrılacak, gölge eklenecek | Arayüz, Görsel |
| 9 | Patron çubuğu ve "Gizlisin" yazısı güvenli alanı (çentik) dikkate almıyor | Arayüz |
| 10 | İlk kullanımda kısa ipuçları: "Kut doldu: çubuğa dokun", "Güç: hava taşı"; Kut/kımız reddedilince neden yazsın | Arayüz |
| 11 | Terim birliği: "hava taşı"/"yada taşı" ikisi birden; "Sendeledi! Vur"/"Vuruş'a dokun" karışık | Arayüz |
| 12 | Almambet kameraya fazla yakın duruyor, tuşların arkasında görüşü kapatıyor → yanda durmalı | Görsel |
| 13 | Uyarı okları sağda tuşlarla çakışıyor | Görsel |
| 14 | Kamera bazen yurt/duvar bloklarının içine giriyor (incelenecek) | Görsel |
| 15 | "Saçı kesildi: Albarstı Manas'ın buyruğuna girdi" sözünün kaynağı yok → kaynaktaki "saçı kesilip bağlandı" anlatımına çekilecek | Kural bekçisi |
| 16 | Belge tutarsızlıkları: Malgun "kırk gözcü" → 3 koruma (#55) notu; Makel → Malgun notu (#15, #20); YOL-HARITASI "Şu an" satırı; 7.6 durumu (kızıl tilki Aşama 7 dışı); #12 ifadesi | Kural bekçisi |
| 17 | Performans kırıntıları: her karede dizi ve vektör ayırma | Teknik |

## B. Kullanıcının kararı gereken konular
1. **Zorlu'da 3 saldıran (kural ihlali).** Öneri: Zorlu'yu 2'ye indir; zorluk uyarı süresi ve hasarla kalsın.
2. **Kızıl çaputlu ardıç (Albarstı'yı uzak tutan işaret).** Çaput bağlama kutsal ağaç geleneğidir; B.5 kuralı (dinî/kutsal sembol düşman işareti olmaz) ile çelişme riski var. Öneri: kültür danışmanı araştırsın, ona göre değiştir ya da bırak.
3. **Savuştur'a seri basmak cezasız; basılı tutup korunmak neredeyse hiç kırılmıyor.** Öneri: boşa savuşturmada kısa bekleme (0,4 sn); korunma ayarını iPhone denemesinden sonra yap.
4. **Okçu, tüfekçi ve saldıran kukla saldırı hakkı kullanmıyor.** Yakın dövüşçülerle birlikte 3 saldırı olabiliyor. Öneri: menzilliler de 2 sınırına dahil olsun.

## C. Sonraya (Aşama 8 ve sonrası)
- Albarstı arenasının sınırı belirsiz, ufukta kamp görünüyor; sis/derinlik yok; Kocacaş'ın siperleri duvarla aynı renk. Gerçek seviye ve sanatla gelecek.
- Patron kamerası yalnız Malgun'da; Kocacaş ve Albarstı için iPhone denemesinde bakılacak.
- Kımız can neredeyse doluyken de içiliyor (yudum boşa gidiyor).
- Kaçış ile savuşturma aynı anda sayılırsa kaçış kazanıyor (bilgi).
- Kalkan kıran vuruş Kut veriyor (tasarıma uygun görünüyor).
- `assets/LISANSLAR.md` Aşama 8'den önce gerekecek.
- Bekleyen: iş modeli kararı (B), hukuk kontrolü, Kırgız danışman, Kırk Çilten kurt kılığının tam metinde doğrulanması.

## Sağlam bulunanlar
- Saldırı hakkı sınırı yakın dövüşte hiç aşılmadı.
- Hasar ve zorluk değerleri doğru. Kut doluşu doğru.
- Kırk Çilten ve Almambet kimseyi öldürmedi; oyalanan düşman hiç saldırmadı.
- Üç patron baştan sona bitirildi; aşamadan devam çalışıyor.
- Tuş boyutları 56–80 px. Zorluk ekranı anlaşılır.
- Kod metinlerinde gerçek kişi, devlet sembolü ya da alay yok.

## Sonuç (aynı gün)
**Kullanıcı kararları:**
- Zorlu 2'ye indi.
- Kültür danışmanı araştırdı.
- Boşa savuşturmaya 0,4 sn bekleme eklendi.
- Okçu ve tüfekçi saldırı hakkına dahil edildi. Kukla deneme aracı olduğu için dışarıda kaldı.

**Yapılan düzeltmeler:** A listesinin hepsi, iki istisnayla:
- **4. madde:** donan düşman hakkını tutmaya devam ediyor. Ekip kararı: kural sınırı aşılmasın diye bilerek böyle; hava taşının ödülü sayıldı.
- **15. madde:** "buyruğuna girdi" sözünün kaynağı bulundu (D1, D2), değişmedi.

**Kamera:** başlangıçtaki deneme duvarı kısaltıldı. Kamera çarpışması zaten kalın ışınla çalışıyor.

**Tarayıcı denemesi:**
- Yenilen patronlar dirilmiyor.
- Başka yerde ölünce yarım patrona ışınlanma yok.
- Ölüyken vuruş yok.
- Seri savuştur engelleniyor.
- Menzilliyle birlikte en çok 2 saldıran.
- Sayfa hatası yok.

**Kültür danışmanı (çaput):**
- Çaput ile Albastı'dan korunma arasında bağ kaynaklarda bulunamadı. Çaput, dilek ve kutsal ağaç geleneği; düşman kovucu yapmak B.5 ile çelişir.
- Belgeli ve dinî olmayan seçenek: **demir** ve **ocak ateşi**. Bunlar genel Türk inancında var; Kırgızlara özgü olduğu doğrulanmadı ❓.
- Kırgızlara özgü belgeli olanlar: kartal (Akşumkar zaten var) ve kurt.
- Öneri A: çaputlu ardıç yerine "karda çakılı demir kazık ve dibinde ocak közü".
- Kaynak: Moldosultanova Avcı ve Borubayeva 2019, https://dergipark.org.tr/tr/download/article-file/829862 (s. 1805–1811).

**Karar #62:** Kullanıcı A'yı seçti. Çaputlu ardıçlar kaldırıldı, yerlerine demir kazıklı ocak közü kondu. Albarstı yanlarında saldırmıyor (denendi).

**Kaçan hata (kullanıcı buldu):** Zorluk seçim ekranı iPhone'da dokunmayla seçilmiyordu. Oyunun dokunma yöneticisi dokunuşu engelliyordu (`kontrol.ts` istisna listesinde yoktu). Denetim fareyle tıklayarak yapıldığı için görülmedi. Düzeltildi; bundan sonra dokunmatik taklit zorunlu (CLAUDE.md, 06-EKIP).

## Ek: takılma (iPhone geri bildirimi)
- iPhone raporu (sürüm 81e7820): beklerken 57–60 FPS, en kötü kare 35 ms; çizim 91, üçgen 4.8k (sorun değil). "Dokunuş → kare 931 ms" ölçüm hatası değil, Vuruş basılı tutma süresini de sayıyor.
- Bulunan neden: Three.js bu sürümde PCFSoftShadowMap'i kaldırmış, ilk karede PCF'ye çeviriyor; gölgelendiriciler savaş içinde yeniden derleniyordu. Ayrıca gizli nesneler (Çilten, buz, kar, duman) ilk göründükleri an derleniyordu; oyuncu saydamlaşınca da derleme oluyordu.
- Düzeltme: gölge türü doğrudan PCF; açılışta gizli nesneler dahil hepsi önceden derleniyor; oyuncu malzemesi hep saydam modda, yalnız opaklık değişir. Ölçüm: savaşta yeni derleme 0.
