# Oyun Tasarım Belgesi (GDD) — v0.3 Taslak

> ⚠️ Bu belge erken bir taslaktır. Hikâye, karakterler ve mekanikler Aşama 1–4'te kaynak araştırmasıyla
> yeniden ele alınacak. İçerideki her şey öneri niteliğindedir, kesinleşmiş karar değildir.
> Kesin kararlar için [Karar Günlüğü](04-KARAR-GUNLUGU.md), sıra için [Yol Haritası](../YOL-HARITASI.md).

## 0. Ad
**Kökcal** · *Büyük Sefer Destanı* (Karar #25). Ana adda kahraman adları kullanılmaz (Kırgızistan'ın Aralık 2025 usulü, bkz. 1.5).

## 1. Tek cümlelik özet
Talas'ın hanı Manas, kan kardeşi Almambet ve kırk yiğitle Altay'ın karlarından Beejin'in surlarına uzanan Büyük Sefer'e çıkar; sefer kazanılır ama bedeli kardeşini ve kendi canını alır. Bütün bunları yaşlı bir manasçı anlatır. *(v0.3: Aşama 2 kararlarına göre yeniden yazıldı, Karar #10–#19.)*

## 2. Tasarım sütunları (her kararı bunlara göre tartarız)
1. **Ağır ve anlamlı dövüş:** Her vuruşta ağırlık hissedilmeli: vuruş durması (hit-stop), kamera sarsıntısı, kan/toz efekti.
2. **Destan duygusu:** Oyuncu kendini bir "manasçı" (destan anlatıcısı) tarafından anlatılan bir efsanenin içinde hissetmeli.
3. **Bozkırın ruhu:** Uçsuz bucaksız gökyüzü, kurganlar, balballar, yurtlar. Mekân başlı başına bir karakter.
4. **Mobil için doğuştan tasarım:** 10–15 dakikalık bölümler, tek elle menü, iki başparmakla dövüş, cihazı yakmayan performans.

## 3. Hedef kitle ve platform
- **Platform:** Web teknolojisi (Three.js). Önce iPhone'da tarayıcıda oynanır, sonra bulut derlemeyle App Store'a çıkar. Android ileride isteğe bağlı.
- **Ana test cihazı:** iPhone 16 Pro. Daha eski iPhone'lar için alt sınır Aşama 13'te belirlenecek.
- **Kitle:** 16+ yaş; aksiyon-macera seven, mitolojiye ilgi duyan oyuncular. Önce Türkiye, Orta Asya ve Türk dünyası; sonra küresel pazar.
- **Yaş derecesi:** PEGI 16 (kan var, aşırı vahşet yok)
- **Diller:** Türkçe (seslendirme), İngilizce altyazı; ileride Kırgızca, Kazakça, Azerice

## 4. Hikâye
> v0.3: Bu bölüm Aşama 2 kararlarıyla (#12–#19) yeniden yazıldı. Ayrıntılar `docs/hikaye/` klasöründe. Eski "Erlik Semetey'i kaçırır / üç âlem" kurgusu Karar #10 ile kaldırıldı.

### 4.1 Tema ve çerçeve
- **Tema:** "Kardeş kandan değil, seçimden doğar; kahraman ölür, hikâyesi yaşar." ([2.1](hikaye/2.1-ana-fikir-ve-tema.md), Karar #12)
- **Çerçeve:** Yurtta, ocak başında yaşlı bir manasçı destanı çalgısız, ezgili sesiyle söyler. Oyuncu ölünce manasçı "Yok… Manas orada düşmedi. Bir daha dinle." der. ([2.7](hikaye/2.7-manasci-metinleri.md), Karar #18)

### 4.2 Kapsam ve üç perde
5 bölüm, toplam yaklaşık 2,5 saat; bölümler 10–15 dakikalık parçalara bölünür (Karar #13).

| Perde | Bölüm | Olay | Duygu |
|---|---|---|---|
| I. Kuruluş | 1. Talas | Kökötöy'ün aşı (öğretici), at yağması, sefer kararı, Kanıkey'e veda | Güç ve ait olma |
| II. Yolculuk | 2. Altay | 40 günlük kar yolu, Albarstı, Almambet'in hava taşı, Akşumkar | Zorluk ve güven |
| | 3. Kobuldu · Urkun · Sayas | Keşif, kılık değiştirme, kızıl tilki | Gerilim ve zekâ |
| | 4. Sarı-Bel | Malgun (tek gözlü dev); Beejin görünür (orta nokta) | Doruk ve kardeşlik |
| III. Bedel | 5. Beejin ve dönüş | Zafer, Konurbay'ın bağışlanması, Kocacaş, Almambet'in ölümü, final | Zafer, sonra yas |

Ayrıntılı akış: [2.4](hikaye/2.4-uc-perdelik-iskelet.md), [2.5](hikaye/2.5-bolum-bolum-akis.md) (Karar #15, #16).

### 4.3 Açılış ve final
- **Açılış:** Manasçı → Kökötöy'ün aşı → Maaniker kavgası ve at yağması → sefer kararı.
- **Final:** Konurbay'ın hilesi şafakta, uzaktan ve oynanamaz bir sahneyle gösterilir; mızrak inmeden ekran kararır → Talas'a dönüş → Semetey'in emaneti → ölüm → kümbez → manasçının son sözü.

Kaynak: [2.3](hikaye/2.3-acilis-ve-final.md) (Karar #14).

### 4.4 Düşman, ara sahneler, dil
- **Düşman:** Kişilerdir, halklar değil. Konurbay, Esen Han, Kocacaş, Malgun. Ordunun adı "Esen Han'ın ordusu". Şehrin adı Beejin. (Karar #11, #15)
- **Ara sahneler:** 14 sahne, her biri en fazla 1 dk, atlanabilir. Manasçı perdeleri ve kısa 3D sahneler. ([2.6](hikaye/2.6-ara-sahneler.md), Karar #17)
- **Dil:** Sade Türkçe ve hafif destan tadı; şiirli dil yalnızca manasçıda. ([2.8](hikaye/2.8-diyalog-dili.md), Karar #19)

## 5. Karakterler (kaynak: Manas Destanı ve genel Türk mitolojisi)
> ⚠️ **ESKİ TASLAK:** Bu tablo Aşama 1 araştırmasından önce yazıldı. Bir kısmı artık geçersiz: Erlik ve Umay hikâyede yok (1.3, Karar #10); Tepegöz yerine Malgun geliyor. Aşama 3'te (Karakterler) baştan yazılacak.

| Karakter | Rol | Not |
|---|---|---|
| **Manas** | Oynanan kahraman | Kırk boyu birleştiren han. Yaşlanmaya başlamış, öfkesini dizginlemeye çalışan bir baba. |
| **Semetey** | Oğul | Kurtarılacak kişi. II. perdeden sonra kısa bölümlerde oynanabilir. |
| **Kanıkey** | Manas'ın eşi | Bilge, stratejist. Üs (yurt) bölümlerinde yükseltme ve hikâye merkezi. |
| **Almambet** | Yol arkadaşı | Yapay zekâ ile yönetilen dövüş yoldaşı (ok, büyü). Kendi trajik hikâyesi var. |
| **Bakay** | Yaşlı danışman | Bilmece ve rehberlik |
| **Ak Kula** | Manas'ın atı (Tulpar) | Binek, kanatlı form III. perdede açılır. |
| **Erlik Han** | Ana kötü | Yeraltının hükümdarı. Doğrudan değil, kamları ve yaratıkları üzerinden hareket eder. |
| **Umay Ana** | Koruyucu ruh | Oyuncuya can yenileme ve kutsama verir. |
| **Tepegöz** | Boss | Tek gözlü dev (Dede Korkut kaynaklı, ilk büyük boss) |
| **Albastı** | Düşman türü | Gece ve su kıyısında saldıran kadın-iblis |
| **Yelbegen** | Boss | Çok başlı dev |
| **Ak Ana / Ay Ata / Kün Ata** | Gök katı karakterleri | III. perde |

> ⚠️ Destandaki isim ve olayları kendi kurgumuzla serbestçe yorumluyoruz. Kaynak destan kamu
> malıdır; ama Kırgız ve Türk kültürüne saygı temel kuralımızdır (bkz. Çalışma Kuralları).

## 6. Oynanış

### 6.1 Çekirdek döngü
```
Keşfet → Savaş → Ganimet / Kut topla → Yurtta yükselt → Daha güçlü düşmana git
```

### 6.2 Dövüş sistemi
- **Silahlar (Karar #24, [3.5](karakterler/3.5-silahlar-ve-gucler.md)):** Ana silah **aybalta** (fırlatma ve geri çağırma yok); özel atış **Akkelte**; pasif zırh **Akkübe** (ok işlemez, tüfek işler).
  - 🔧 Düzeltme (3.5): Destanın tam metninde (Karalayev) Manas aybalta kullanıyor. Aybalta bir silah türüdür, özel bir ad değil. 1.2'deki "hiçbir kaynakta yok" notu yanlıştı.
  - Aşağıdaki eski not tarihçe için duruyor:
  - Kaynaklarda Manas'la anılanlar: kılıcı ~~**Ach Albars**~~ → Karalayev metninde **Zulpukor** (3.2), atı **Ak Kula**, şahini **Ak Şumkar**.
    **Ak Kelte** genelde tüfek olarak geçiyor, *doğrulanmadı*. Mızrak destanda önemli bir silah, adı *doğrulanmadı*.
- **Kut göstergesi:** Vurdukça ve savuşturdukça dolar; dolunca **Kırk Çilten** çağrılır (Karar #26, [4.1](oynanis/4.1-hareket-seti.md)). ~~Tengri Öfkesi~~
- ~~Börü Çağrısı~~ → Kırk Çilten'e dahil edildi (Karar #26)
- **Savunma:** Aybaltayla savuşturma (kalkan yok) + kaçınma (Karar #26)
- **Bitirici hareketler:** Sersemlemiş düşmanda sinematik "infaz" animasyonları
- **Dost:** Almambet'e "ok at / büyü yap" emri verme (tek tuş)

### 6.3 Mobil kontroller (sağ başparmak = dövüş, sol = hareket)
```
 [Sol: Sanal joystick]                      [Kut]   [Yetenek]
                                       [Ağır]   [Hafif]
                                          [Savuştur] [Kaçın ↔ kaydır]
```
- Otomatik hedefe yönelme (kapatılabilir)
- Tuşları oyuncu yerleştirebilir, opak/şeffaflık ayarı
- Gamepad desteği (MFi / Android kontrolcüleri)

### 6.4 İlerleme
- **Yetenek ağaçları:** Savaşçı (balta), Avcı (yay), Kam (ruhsal güçler)
- **Ekipman:** Zırh (göğüs, kol, bel) + Tılsımlar (Göktürk damgaları)
- **Kaynak:** Demir, Gök Taşı (meteor demiri), Kut
- **Usta:** Demirci Kurt Ata (Ergenekon efsanesine gönderme)

### 6.5 Dünya yapısı
- **Yarı açık bölgeler** (tam açık dünya değil; mobilde performans ve odak için)
- ~~Her perde 1 ana merkez + 4–6 bölüm~~ → Karar #13: toplam 5 bölüm (Aşama 4–6'da ayrıntılanacak)
- Gizli kurganlar, balbal bulmacaları, isteğe bağlı bosslar (Albastı Kraliçesi vb.)
- Ak Kula ile bozkırda at sürme ve at üstünde dövüş

## 7. Görsel yön (Art Bible'ın tohumu)
- **Stil:** "Stilize gerçekçilik" (Karar #34). Tüm görsel kurallar: [5.4 stil kuralları](gorsel/5.4-stil-kurallari.md).
- **Renk paleti:** Bozkır = altın, okra, gök mavisi · Yeraltı = kömür siyahı, kor kırmızısı, zehir yeşili · Gök = beyaz, gümüş, turkuaz
- **Motifler:** Göktürk yazısı, keçe ve kilim desenleri, hayvan üslubu (İskit-Saka sanatı), kurgan ve balbal, at koşum takımları
- **Kamera:** Omuz üstü yakın kamera, kesintisiz sinematik geçişler (mümkün olduğunca kurgu kesmesi yok)
- **Ses:** Komuz, kopuz, kıl kopuz, gırtlak şarkısı (hömey), davul. Orkestrayla harmanlanmış etnik müzik.

## 8. İş modeli (öneri; birlikte karar vereceğiz)
| Seçenek | Artı | Eksi |
|---|---|---|
| **A) Premium** (tek seferlik ücret, ~6–10 $) | Temiz deneyim, hikâye odağına uygun | Mobilde keşfedilmesi zor |
| **B) Ücretsiz dene, tam oyunu satın al** (Perde I ücretsiz) | Keşfedilebilirlik + adil model | İlk perdenin çok güçlü olması gerekir |
| **C) Free-to-play + kozmetik** | En geniş kitle | Hikâye oyunlarıyla zor uyuşur, sürekli içerik ister |

**Önerim: B.** Ödeyerek güç kazanma (pay-to-win) olmayacak.

## 9. Kapsam dışı (şimdilik)
Çok oyunculu mod, tam açık dünya, PvP, gacha (şans kutusu) sistemleri.
