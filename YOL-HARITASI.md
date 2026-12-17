# 🗺️ YOL HARİTASI

> **Her çalışmaya buradan başlarız, her çalışmayı burada bitiririz.**
> Nerede olduğumuzu, ne yapıldığını ve sırada ne olduğunu bu sayfa söyler.
> Kısa pano: [YAPILACAKLAR.md](YAPILACAKLAR.md) · Dizin: [docs/00-DIZIN.md](docs/00-DIZIN.md)

## ⚠️ TEMEL KISIT: SADECE TELEFON VAR, BİLGİSAYAR YOK
> **Bu projede elimizde sadece bir iPhone 16 Pro var. Bilgisayar yok.**
> Her karar, her araç ve her adım buna göre seçilir.

- ❌ Bilgisayar isteyen hiçbir araç kullanılmaz: **Unity, Unreal, Blender (masaüstü), Xcode** ve benzerleri.
- ✅ Kodu Claude bulutta yazar. Kullanıcı her şeyi iPhone'dan yapar: bağlantıyı açıp test eder, sohbete dosya ekler, telefondan web araçlarını (örneğin Meshy) kullanır.
- ✅ Teknoloji: web (Three.js). Oyun iPhone'da tarayıcıda çalışır, App Store'a Mac'siz bulut derlemeyle çıkar.
- ✅ Her öneri önce şu soruyla kontrol edilir: **"Bu sadece telefonla yapılabilir mi?"** Cevap hayırsa öneri yapılmaz.

## Nasıl kullanılır
- Adımlar **sırayla** yapılır. Bir adım bitmeden sonrakine geçilmez.
- Her aşamanın sonunda bir **🔒 Onay kapısı** vardır: Sen "tamam" demeden bir sonraki aşamaya geçilmez.
- Her adım başlamadan önce **📚 Kaynak kontrolü** yapılır (bkz. [Çalışma Kuralları](docs/03-CALISMA-KURALLARI.md), Kural 0-B).
- Durum işaretleri: ✅ Yapıldı · ⏳ Sırada / devam ediyor · ⬜ Başlamadı · ❓ Senden cevap bekleniyor

## 📍 ŞU AN NEREDEYİZ?
Aşama 1–6 ✅ onaylandı. Aşama 7 ✅ onaylandı (#85, iPhone denemesi). Şu an: düşman davranışı U1–U5 ✅; **Aşama 9.3–9.4 Sarı-Bel bloklarla** (Parça 1 #106, Parça 2 #107 ✅, Parça 3 sırada); Aşama 8 kalanları yanında sürer. Güncel sıra: `YAPILACAKLAR.md`.

---

## AŞAMA 0: Temel hazırlık
| # | Adım | Durum |
|---|---|---|
| 0.1 | Çalışma kuralları | ✅ |
| 0.2 | Teknoloji kararı: web (Three.js, önce WebGL2), iPhone'da bağlantıyla test, sonra bulut derlemeyle App Store | ✅ |
| 0.3 | İlk belgelerdeki yanlışların düzeltilmesi (Unity ve ekip varsayımı, "Aybalta Manas'ın silahı" hatası) | ✅ |
| 0.4 | Hedef cihaz: **iPhone 16 Pro** (iOS sürümü ❓) → performans bütçesi | ✅ |
| 0.5 | Dosya alışverişi: Kullanıcı sohbete dosya ekleyebiliyor. İlk 3D dosyada (Aşama 8) tekrar doğrulanacak. | ✅ |
| 0.6 | Bütçe: Kullanıcının **ücretli Meshy planı** var → üretilen modellerde tam ticari kullanım hakkı, isim belirtme zorunluluğu yok | ✅ |

🔒 Onay kapısı ✅ (2026-12-10)

## AŞAMA 1: Kaynak araştırması
| # | Adım | Durum |
|---|---|---|
| 1.1 | Manas üçlemesinin (Manas, Semetey, Seytek) olay özeti → [v2, kaynaklarla](docs/arastirma/1.1-manas-uclemesi-ozet.md), onaylandı (2026-12-11) | ✅ |
| 1.2 | Karakter, at, silah ve yer adlarının kaynaklarla doğrulanması (öncelik: Manas, Almambet, Büyük Sefer'deki kişiler, silahlar ve atlar) → [v1](docs/arastirma/1.2-adlar-silahlar-atlar.md), onaylandı (2026-12-11) | ✅ |
| 1.3 | Türk mitolojisi listesi: tanrılar, ruhlar, yaratıklar ve her birinin kaynağı → [v1](docs/arastirma/1.3-turk-mitolojisi-listesi.md), onaylandı (2026-12-11) | ✅ |
| 1.4 | Görsel referanslar: giysi, kalpak, zırh, yurt, at koşumu, balbal, keçe desenleri (şırdak, ala kiyiz) → [taslak v1](docs/arastirma/1.4-gorsel-referanslar.md) ve [telefon panosu](https://claude.ai/artifact/WbCfitFZFdkTmRm7W5pHWF), onaylandı (2026-12-11) | ✅ |
| 1.4b | Mekân ve ortam: destan coğrafyası, Büyük Sefer güzergâhı, dönem, iklim (sıcaklık, kar, sis), doğa (dağ, orman, mağara, çöl), yaşantı (göç, yiyecek, şölen) → [v1](docs/arastirma/1.4b-mekan-ve-ortam.md), onaylandı (2026-12-11) | ✅ |
| 1.5 | Kültürel hassasiyet listesi: Manas Kırgızistan'da milli ve kutsal sayılır, neyi yapmamalıyız? (İlke kararlaştırıldı: düşmanlar gerçek halklar olarak gösterilmeyecek, Karar #11) → [v1](docs/arastirma/1.5-kulturel-hassasiyet.md), onaylandı (2026-12-11) | ✅ |

**Çıktı:** `docs/arastirma/` klasöründe araştırma belgeleri · 🔒 Onay kapısı ✅ (2026-12-11)

## AŞAMA 2: Hikâye
| # | Adım | Durum |
|---|---|---|
| 2.0 | **Hikâye yönü seçildi: A yolu, "Manas ve Almambet: Büyük Sefer"** (Karar #10). Not: GDD'deki eski "Erlik Semetey'i kaçırır" kurgusu bu karara göre Aşama 2'de yeniden yazılacak. | ✅ |
| 2.1 | Ana fikir ve tema (tek paragraf) → Karar #12, [v1](docs/hikaye/2.1-ana-fikir-ve-tema.md), onaylandı (2026-12-11) | ✅ |
| 2.2 | Kapsam: oyun süresi ve bölüm sayısı (tek kişilik proje için gerçekçi) → Karar #13, [v1](docs/hikaye/2.2-kapsam.md), onaylandı (2026-12-11) | ✅ |
| 2.3 | Açılış sahnesi ve final → Karar #14, [v1](docs/hikaye/2.3-acilis-ve-final.md), onaylandı (2026-12-11) | ✅ |
| 2.4 | Üç perdelik iskelet → Karar #15, [v1](docs/hikaye/2.4-uc-perdelik-iskelet.md), onaylandı (2026-12-11) | ✅ |
| 2.5 | Bölüm bölüm akış: ne olur, hangi düşman, hangi yeni yetenek, oyuncu ne hisseder → Karar #16, [v1](docs/hikaye/2.5-bolum-bolum-akis.md), onaylandı (2026-12-11) | ✅ |
| 2.6 | Ara sahneler (sinematikler) listesi → Karar #17, [v1](docs/hikaye/2.6-ara-sahneler.md), onaylandı (2026-12-11) | ✅ |
| 2.7 | Manasçı anlatıcı metinleri → Karar #18, [v1](docs/hikaye/2.7-manasci-metinleri.md), onaylandı (2026-12-11) | ✅ |
| 2.8 | Diyalog dili: sade mi, destansı mı → Karar #19, [v1](docs/hikaye/2.8-diyalog-dili.md), onaylandı (2026-12-11) | ✅ |

🔒 Onay kapısı ✅ (2026-12-11)

## AŞAMA 3: Karakterler
| # | Adım | Durum |
|---|---|---|
| 3.1 | Karakter listesi ve önem sırası (oynanan, yoldaş, boss, düşman, yan karakter) → Karar #20, [v1](docs/karakterler/3.1-karakter-listesi.md), onaylandı (2026-12-11) | ✅ |
| 3.2 | Kimlik kartları: ad ve kaynağı, rol, kişilik, motivasyon, görünüş, kıyafet, silah, renk, ses → Karar #21, [v1](docs/karakterler/3.2-kimlik-kartlari.md), onaylandı (2026-12-11) | ✅ |
| 3.3 | Düşman ansiklopedisi (bestiary) → Karar #22, [v1](docs/karakterler/3.3-dusman-ansiklopedisi.md), onaylandı (2026-12-11) | ✅ |
| 3.4 | Boss kartları → Karar #23, [v1](docs/karakterler/3.4-patron-kartlari.md), onaylandı (2026-12-11) | ✅ |
| 3.5 | Silahlar ve güçler (destana dayalı) → Karar #24, [v1](docs/karakterler/3.5-silahlar-ve-gucler.md), onaylandı (2026-12-11) | ✅ |

🔒 Onay kapısı ✅ (2026-12-11)

## AŞAMA 4: Davranışlar ve oyun kuralları (önce yazılı)
| # | Adım | Durum |
|---|---|---|
| 4.1 | Manas'ın hareket seti: yürüme, koşma, kaçınma, savuşturma, kombolar, bitirici, Kut gücü → Karar #26, [v1](docs/oynanis/4.1-hareket-seti.md), onaylandı (2026-12-11) | ✅ |
| 4.2 | Dövüş kuralları: hasar, can, sersemletme, kaçınma zamanlaması, "süper zırh" → Karar #27, [v1](docs/oynanis/4.2-dovus-kurallari.md), onaylandı (2026-12-11) | ✅ |
| 4.3 | Her düşmanın davranış şeması: fark etme, yaklaşma, uyarı işareti, saldırı, toparlanma, zayıf nokta → Karar #28, [v1](docs/oynanis/4.3-dusman-davranislari.md), onaylandı (2026-12-11) | ✅ |
| 4.4 | Boss evreleri → Karar #29, [v1](docs/oynanis/4.4-patron-evreleri.md), onaylandı (2026-12-11) | ✅ |
| 4.5 | Yoldaş davranışı → Karar #30, [v1](docs/oynanis/4.5-yoldas-davranisi.md), onaylandı (2026-12-11) | ✅ |
| 4.6 | iPhone kontrol şeması: tuş yerleri, otomatik hedefleme → Karar #31, [v1](docs/oynanis/4.6-kontrol-semasi.md), onaylandı (2026-12-12) | ✅ |
| 4.7 | Kamera kuralları → Karar #32, [v1](docs/oynanis/4.7-kamera-kurallari.md), onaylandı (2026-12-12) | ✅ |
| 4.8 | İlerleme sistemi taslağı: yetenekler, ganimet → Karar #33, [v1](docs/oynanis/4.8-ilerleme-sistemi.md), onaylandı (2026-12-12) | ✅ |

🔒 Onay kapısı ✅ (2026-12-12)

## AŞAMA 5: Görsel üslup kararı
| # | Adım | Durum |
|---|---|---|
| 5.1 | 3 stil önerisi ve küçük örnekler → Karar #34, [v1](docs/gorsel/5.1-stil-karari.md), onaylandı (2026-12-12); sinema havası kuralları → Karar #36, [5.1b](docs/gorsel/5.1b-sinema-havasi.md) | ✅ |
| 5.2 | Renk paletleri (bölüm başına; eski "Yer, Yeraltı ve Gök" planının yerine) → Karar #35, [v1](docs/gorsel/5.2-renk-paletleri.md), onaylandı (2026-12-12) | ✅ |
| 5.3 | Karakter oranları (gerçekçi mi, kahramanca abartılı mı) → Karar #37, [v1](docs/gorsel/5.3-karakter-oranlari.md), onaylandı (2026-12-12) | ✅ |
| 5.4 | Stil kuralları belgesi → Karar #38, [v1](docs/gorsel/5.4-stil-kurallari.md), onaylandı (2026-12-12) | ✅ |

🔒 Onay kapısı ✅ (2026-12-12)

## AŞAMA 6: Teknik altyapı
| # | Adım | Durum |
|---|---|---|
| 6.1 | Proje iskeleti → Karar #39, [v1](docs/teknik/6.1-proje-iskeleti.md), onaylandı (2026-12-12) | ✅ |
| 6.2 | Her yeni sürümün iPhone'da açılacak bir bağlantıyla sana ulaşması → GitHub Pages, [6.1](docs/teknik/6.1-proje-iskeleti.md); iPhone 16 Pro'da ana ekrandan tam ekran 60 FPS (2026-12-12) | ✅ |
| 6.3 | Ekranda FPS ve performans göstergesi → Karar #40, [v1.1](docs/teknik/6.3-performans-gostergesi.md); iPhone 16 Pro sınırı ölçüldü: ~2.040 çağrı, ~1,5 milyon üçgen (2026-12-12) | ✅ |
| 6.4 | Dokunmatik kontrol sistemi → Karar #42, [v1](docs/teknik/6.4-dokunmatik-kontroller.md); iPhone'da denendi: tuşlar rahat, joystick iyi (2026-12-12) | ✅ |
| 6.5 | Kayıt sisteminin temeli → Karar #43, [v1](docs/teknik/6.5-kayit-sistemi.md); iPhone'da kapat-aç ve "Yeni oyun" çalıştı | ✅ |

🔒 Onay kapısı ✅ (2026-12-12): "iPhone'umda açıldı ve akıcı çalışıyor"

## AŞAMA 7: Boş ekranda aksiyon (karakterler basit bloklar, her adımda sen test edersin)
| # | Adım | Durum |
|---|---|---|
| 7.1 | Hareket ve kamera → Karar #44, [v1](docs/teknik/7.1-hareket-kamera.md); iPhone'da denendi, başlangıç değerleri sabitlendi | ✅ |
| 7.2 | Saldırılar ve vuruş hissi: kısa donma, ekran sarsıntısı, ses → Karar #45, [v1](docs/teknik/7.2-vurus-hissi.md), hedefleme → #46; vuruş hissi iPhone'da "kötü değil"; hedefleme ve ses Aşama 7 kapısında denenecek | ✅ |
| 7.3 | Kaçınma ve savuşturma → Karar #47, [v1](docs/teknik/7.3-kacinma-savusturma.md); kendi tarayıcımda denendi; iPhone denemesi Aşama 7 kapısında | ✅ |
| 7.4 | İlk düşman türü → Karar #48: [7.4a](docs/teknik/7.4a-ilk-dusman.md) tek yağmacı, can, denge, bitirici, kımız ✅ (kendi tarayıcımda); 7.4b grup ve saldırı hakkı ✅ (kendi tarayıcımda); iPhone denemesi Aşama 7 kapısında | ✅ |
| 7.5 | Diğer düşmanlar, tek tek | ✅ 7.5a kurtlar (#49), 7.5b gözcüler ve gizlenme (#50), 7.5c kalkanlı mızrakçı (#51), 7.5d okçu/tüfekçi (#53); hepsi kendi tarayıcımda, iPhone Aşama 7 kapısında |
| 7.6 | Boss'lar, tek tek | ✅ 7.6a Malgun (#55), 7.6b Kocacaş (#56), 7.6c Albarstı (#57), kendi tarayıcımda; kızıl tilki Aşama 7 dışı, at sistemiyle gelecek |
| 7.7 | Kut gücü ve yoldaş | ✅ 7.7a Kut + Kırk Çilten (#58), 7.7b Almambet (#59), kendi tarayıcımda |
| 7.8 | İlk zorluk ayarı | ✅ Hikâye/Dengeli/Zorlu, ilk açılışta sorulur (#60), kendi tarayıcımda |

🔒 **BÜYÜK ONAY KAPISI: "Dövüş tamam"**

## AŞAMA 8: Gerçek karakter modelleri
| # | Adım | Durum |
|---|---|---|
| 8.1 | ✅ Meshy yolu seçildi; araştırma (`docs/teknik/8.1-model-yolu-arastirma.md`). Model üretim yolu: (a) yapay zekâ ile görselden 3D, (b) ücretsiz modellerin uyarlanması, (c) kodla stilize modeller. Önce küçük deneme ve karşılaştırma. **Not:** Meshy API kurulumu bu adımda, o günün güncel bilgisiyle yapılacak (API anahtarı güvenli formla, sohbete yazılmadan; Pro planda API anahtarı olup olmadığı hesapta kontrol edilecek). **Kural:** Her Meshy üretiminden önce ne üretileceği ve kaç kredi tutacağı söylenip onay alınır. | ⬜ |
| 8.2 | Konsept görseller: Meshy görsel üretimiyle (Manas: ön, yan, arka) | ✅ |
| 8.3 | Manas: model, animasyonlar, oyuna yerleştirme, test (`docs/teknik/8.2-manas-model-plani.md`) | ✅ oyunda, iPhone'da denendi (#85) |
| 8.4 | Diğer karakterler, sırayla (`docs/teknik/8.4-almambet-plani.md`) | 🔄 tüm düşman ve patronlar oyunda (#72–#84); kalan: kılıklar, Albarstı yeniden |
| 8.5 | Performans kontrolü | ⬜ |

🔒 Onay kapısı

## AŞAMA 9: Mekân planı
| # | Adım | Durum |
|---|---|---|
| 9.1 | Hikâyeye göre mekân listesi → Karar #86, [9.1](docs/mekan/9.1-mekan-listesi.md) | ✅ |
| 9.2 | Her bölümün kuşbakışı haritası: yollar, savaş alanları, gizli yerler, bulmacalar | 🔄 Sarı-Bel ✅ (#104) |
| 9.3 | Zamanlama: ne zaman ne çıkacak (düşman dalgaları, ara sahneler) | 🔄 Sarı-Bel P1–P2 (#106, #107) |
| 9.4 | Bölümü bloklarla kurup oynamak | 🔄 Sarı-Bel P1–P2 (#106, #107) |

🔒 Onay kapısı

## AŞAMA 10: Mekân nesneleri
| # | Adım | Durum |
|---|---|---|
| 10.1 | Nesne listesi: yurt, balbal, kurgan, kaya, ağaç, köprü… (tekrar kullanılabilir parçalar) | ⬜ |
| 10.2 | Zemin, gökyüzü, uzak dağlar | ⬜ |
| 10.3 | Nesneleri üretip bölüm bölüm yerleştirme | ⬜ |
| 10.4 | Performans kontrolü | ⬜ |

🔒 Onay kapısı

## AŞAMA 11: Sinematik cila
| # | Adım | Durum |
|---|---|---|
| 11.1 | Işık: her bölümün günün hangi saatinde geçtiği, gölgeler | ⬜ |
| 11.2 | Atmosfer: sis, toz, hava durumu | ⬜ |
| 11.3 | Renk düzenleme, parlama (bloom), vinyet | ⬜ |
| 11.4 | Efektler: vuruş, yıldırım, büyü | ⬜ |
| 11.5 | Ara sahneler ve kamera hareketleri | ⬜ |
| 11.6 | Arayüz: menüler, yazı tipi, Türk motifleri | ⬜ |

🔒 Onay kapısı

## AŞAMA 12: Ses ve müzik
| # | Adım | Durum |
|---|---|---|
| 12.1 | Ses efektleri | ⬜ |
| 12.2 | Müzik: komuz, kopuz, davul (lisansı temiz kaynaklardan) | ⬜ |
| 12.3 | Anlatıcı sesi: senin sesin, yapay zekâ sesi ya da seslendirme sanatçısı | ⬜ |
| 12.4 | Ses dengesi (miksaj) | ⬜ |

🔒 Onay kapısı

## AŞAMA 13: Test
| # | Adım | Durum |
|---|---|---|
| 13.1 | Baştan sona oynama | ⬜ |
| 13.2 | Zorluk dengesi | ⬜ |
| 13.3 | Hata ayıklama | ⬜ |
| 13.4 | Farklı iPhone'larda deneme | ⬜ |
| 13.5 | 3–5 kişiye oynatıp gözlem | ⬜ |

🔒 Onay kapısı

## AŞAMA 14: Yayın
| # | Adım | Durum |
|---|---|---|
| 14.1 | İsim, logo, ikon, mağaza görselleri, fragman | ⬜ |
| 14.2 | Oyunu bulut derlemeyle uygulamaya dönüştürme | ⬜ |
| 14.3 | Apple Geliştirici hesabı (yıllık 99 $), gizlilik politikası, yaş derecesi, **hukuk kontrolü: Kırgızistan Manas Kanunu ve kahraman adları usulü (Karar #25)** | ⬜ |
| 14.4 | TestFlight ile kapalı test | ⬜ |
| 14.5 | App Store başvurusu | ⬜ |
| 14.6 | (İsteğe bağlı) Google Play | ⬜ |

---

## 📚 Araştırma notları (planı etkileyen bulgular)
| Tarih | Bulgu | Etkisi | Kaynak |
|---|---|---|---|
| 2026-12-10 | Akademik kaynaklar aybaltayı Bakay ve Almambet ile ilişkilendiriyor, Manas ile değil. Manas'la anılanlar: kılıcı Ach Albars, atı Ak Kula, şahini Ak Şumkar. "Ak Kelte" genelde tüfek olarak geçiyor ama doğrulanmadı. | Adım 0.3 ve 1.2 | [DergiPark](https://dergipark.org.tr/tr/download/article-file/2128309), [Teke Dergisi](https://tekedergisi.com/DergiPdfDetay.aspx?ID=3823), [Orexca](https://www.orexca.com/kyrgyzstan/legends/manas.htm) |
| 2026-12-10 | iOS 26 Safari WebGPU destekliyor, ama 2026 başında iOS'ta WebGPU hata raporları vardı. | Önce WebGL2 ile başla | [web.dev](https://web.dev/blog/webgpu-supported-major-browsers), [WebKit hata kaydı](https://bugs.webkit.org/show_bug.cgi?id=301627) |
| 2026-12-10 | Mobilde asıl darboğaz çizim komutu sayısı (draw call) ve bellek. iPhone'da bellek dolunca sayfa çöker. | Performans bütçesi (0.4, 8.5, 10.4) | [three.js forum](https://discourse.threejs.org/t/issues-with-complex-scene-on-ios/46356) |
| 2026-12-10 | iPhone Safari titreşimi desteklemiyor. Uygulama hâlinde eklenebilir. | Aşama 14 | — |
| 2026-12-10 | Görselden 3D model ve otomatik iskelet çıkaran yapay zekâ araçları var (Meshy, Tripo vb.). Kalite kendi karakterlerimizle test edilmeli. | Adım 8.1 | [Meshy](https://www.meshy.ai/features/ai-auto-rigging), [Krea](https://www.krea.ai/blog/best-ai-3d-model-generators-2026) |
| 2026-12-10 | Mac olmadan iOS uygulaması bulut derleme servisleriyle yapılabilir. | Adım 14.2 | [Capawesome](https://capawesome.io/solutions/build-without-mac/), [Capgo](https://capgo.app/blog/capacitor-ios-development-without-mac-faq/) |
| 2026-12-10 | iOS Safari sekme başına bellek sınırı uygular. iPhone 16 Pro dahil yeni iPhone'larda ağır WebGL sayfalarının bellek aşımıyla kapandığı raporlar var. | Performans bütçesi, Adım 6.3 | [WebKit hata kaydı 1](https://bugs.webkit.org/show_bug.cgi?id=253172), [WebKit hata kaydı 2](https://bugs.webkit.org/show_bug.cgi?id=282379), [three.js forum](https://discourse.threejs.org/t/safari-any-web-browser-crash-on-iphone-when-use-webgl/81629) |
| 2026-12-10 | Meshy: Ücretsiz plandaki modeller CC BY 4.0 lisanslı (ticari kullanım serbest ama isim belirtmek zorunlu). Ücretli planlarda tam ticari hak. Ücretsiz planda indirme sınırları olabilir (kaynaklar çelişkili). | Adım 0.6, 8.1, lisans kaydı | [Meshy fiyatlandırma](https://docs.meshy.ai/webapp/pricing), [Meshy planları](https://help.meshy.ai/en/articles/12062933-meshy-pricing-plans-free-pro-studio-enterprise) |
| 2026-12-10 | Meshy'nin otomatik iskelet ve animasyon özelliği var, ayrıca bir API'si var (web uygulaması ile API kredilerinin ayrı olup olmadığı *doğrulanmadı*). meshy-7 modeli 31 Aralık 2026'da emekliye ayrılıyor. | Adım 8.1 | [Meshy API fiyat](https://docs.meshy.ai/api/pricing), [Rigging & Animation](https://docs.meshy.ai/api/rigging-and-animation), [Değişiklik günlüğü](https://docs.meshy.ai/api/changelog) |
| 2026-12-11 | Ağ izni verildi (16 kaynak site); 13 kaynağın tam metni okundu. | Aşama 1'in tamamı | Ortam ayarı |
| 2026-12-11 | Manasçılar büyük ihtimalle **çalgısız** anlatır (TDV "kopuz" diyor, Wikipedia EN/KY çalgısız diyor). GDD'deki "komuz eşliğinde" ifadesi düzeltilmeli. | Anlatıcı tasarımı, GDD | [1.1 belgesi](docs/arastirma/1.1-manas-uclemesi-ozet.md) K1, K4, K6 |
| 2026-12-11 | Destanın kendisinde tek gözlü dev (Makel/Malgun), dağ oynatan dev (Madıkan), kuğuya dönüşen Ayçürök, büyücü Almambet var. Tengri/Umay/Erlik bu kaynaklarda geçmiyor. | Aşama 2–3 | 1.1 belgesi |
| 2026-12-11 | Manas'ın iki ayrı UNESCO kaydı var (Çin 2009, Kırgızistan 2013); düşmanlar gerçek halklar olduğu için siyasi hassasiyet yüksek. | Adım 1.5 | 1.1 belgesi K5, K6 |
| 2026-12-11 | Kırgızistan Aralık 2025'te Manas, Almambet, Kanıkey vb. kahraman adlarının marka olarak kullanımını sınırladı. | Oyunun adı "Kökcal" (Karar #25); yayından önce hukukçu (Aşama 14) | [24.kg](https://24.kg/vlast/356639_kabmin_utverdil_poryadok_ispolzovaniya_imen_geroev_eposa_manas/) |
| 2026-12-12 | iPhone Safari web sayfalarına tam ekran izni vermiyor (iPad ve Mac'te var). Testte "Ana Ekrana Ekle" kullanılacak. | Aşama 6 test akışı, 4.6 | [WebKit](https://www2.webkit.org/show_bug.cgi?id=206854) |
