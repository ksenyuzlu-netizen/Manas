# Oyun Tasarım Belgesi (GDD) — v0.2 Taslak

> ⚠️ Bu belge erken bir taslaktır. Hikâye, karakterler ve mekanikler Aşama 1–4'te kaynak araştırmasıyla
> yeniden ele alınacak. İçerideki her şey öneri niteliğindedir, kesinleşmiş karar değildir.
> Kesin kararlar için [Karar Günlüğü](04-KARAR-GUNLUGU.md), sıra için [Yol Haritası](../YOL-HARITASI.md).

## 1. Tek cümlelik özet
Tengri'nin seçtiği bozkır kahramanı Manas, oğlu Semetey'i kurtarmak ve Erlik Han'ın yeraltından
taşan karanlığını durdurmak için Gök, Yer ve Yeraltı olmak üzere üç âlemi aşar.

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

### 4.1 Çerçeve anlatı
Oyun bir yurtta, ocak başında yaşlı bir **manasçının** destanı çalgısız, ezgili söylemesiyle açılır. *(Düzeltme: manasçılar destanı çalgı eşliği olmadan söyler; eski taslakta yanlışlıkla "komuz eşliğinde" yazıyordu. Kaynak: 1.1 araştırma özeti.)*
Bölüm geçişleri bu anlatıcının sesiyle yapılır. Oyuncu öldüğünde anlatıcı "Hayır, öyle olmadı..."
der ve sahne geri sarılır. Ölümü hikâyenin içine yerleştiren, akılda kalan bir imza.

### 4.2 Üç perdelik yapı (taslak)
| Perde | Âlem | Olay | Duygu |
|---|---|---|---|
| I | **Yer** (Bozkır, Ala-Too dağları) | Erlik'in kara kamları obayı basar, Semetey kaçırılır. Manas, Kırk Çoro ile yola çıkar. | Öfke, kayıp |
| II | **Yeraltı** (Erlik'in dokuz katı) | Manas, Umay Ana'nın rehberliğinde yeraltına iner. Sadık dostu Almambet'in sırrı açığa çıkar. | Şüphe, yalnızlık |
| III | **Gök** (Tengri'nin katları, Ülgen'in sarayı) | Manas, Tulpar'ı Ak Kula ile göğe yükselir. Son yüzleşme: babalık mı, intikam mı? | Fedakârlık, kabul |

### 4.3 Ana tema
**"Güç mü, töre mi?"** Manas destandaki gibi yenilmez bir savaşçıdır ama oğluna bıraktığı şey
kılıcı değil töresi (değerleri) olmalı. Final, Semetey'e gücü değil bilgeliği devretmek üzerine kurulu.

## 5. Karakterler (kaynak: Manas Destanı ve genel Türk mitolojisi)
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
- **Silahlar: KARAR VERİLMEDİ.** Adım 1.2'de kaynaklarla doğrulanacak, Adım 3.5'te birlikte seçilecek.
  - ⚠️ Düzeltme: Bu belgenin ilk sürümünde "Aybalta"yı Manas'ın silahı olarak yazmıştım. Bu yanlıştı.
    Akademik kaynaklar aybaltayı Bakay ve Almambet ile ilişkilendiriyor.
  - Kaynaklarda Manas'la anılanlar: kılıcı **Ach Albars**, atı **Ak Kula**, şahini **Ak Şumkar**.
    **Ak Kelte** genelde tüfek olarak geçiyor, *doğrulanmadı*. Mızrak destanda önemli bir silah, adı *doğrulanmadı*.
- **Kut göstergesi:** Vurdukça dolar. Dolunca **"Tengri Öfkesi"** modu: yıldırım tabanlı süper saldırılar
- **Börü Çağrısı:** Kısa süreli bozkurt ruhu çağırma (yetenek ağacıyla gelişir)
- **Savunma:** Kalkan savuşturma (parry) + kaydırarak kaçınma (dodge)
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
- Her perde 1 ana merkez + 4–6 bölüm
- Gizli kurganlar, balbal bulmacaları, isteğe bağlı bosslar (Albastı Kraliçesi vb.)
- Ak Kula ile bozkırda at sürme ve at üstünde dövüş

## 7. Görsel yön (Art Bible'ın tohumu)
- **Stil:** "Stilize gerçekçilik". Gerçekçi oranlar, abartılı ışık ve renk. Mobilde hem güzel hem verimli.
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
