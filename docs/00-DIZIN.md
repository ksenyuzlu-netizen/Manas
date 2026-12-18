# Dizin: ne lazımsa nerede?

Bütün belgeleri okuma. Soruna bak, yalnız o dosyayı (ve gerekirse "Kısa özet"ini) aç.

| Lazım olan | Dosya |
|---|---|
| Şu an ne yapılıyor, sırada ne var | `YAPILACAKLAR.md` |
| Bütün aşamalar ve adımlar (uzun) | `YOL-HARITASI.md` |
| Çiğnenemez kurallar | `docs/05-KESIN-KURALLAR.md` |
| Ekip rolleri ve kontrol listeleri | `docs/06-EKIP.md` |
| Bir kararın ne zaman, neden alındığı | `docs/04-KARAR-GUNLUGU.md` (# numarasıyla ara) |
| Çalışma kuralları (uzun hâli) | `docs/03-CALISMA-KURALLARI.md` |
| Oyunun genel tasarımı | `docs/01-OYUN-TASARIM-BELGESI.md` |

## Destan ve kültür (`docs/arastirma/`)
| Konu | Dosya |
|---|---|
| Destanın özeti, olaylar | 1.1-manas-uclemesi-ozet.md |
| Adlar, silahlar, atlar | 1.2-adlar-silahlar-atlar.md |
| Türk mitolojisi (Kut, Albarstı...) | 1.3-turk-mitolojisi-listesi.md |
| Görsel kaynaklar (giysi, yurt) | 1.4-gorsel-referanslar.md, 1.4b-mekan-ve-ortam.md |
| Kültürel hassasiyet, Manas Kanunu | 1.5-kulturel-hassasiyet.md |

## Hikâye (`docs/hikaye/`): 2.1 tema · 2.2 kapsam · 2.3 açılış/final · 2.4 üç perde · 2.5 bölüm akışı · 2.6 ara sahneler · 2.7 manasçı · 2.8 diyalog dili
## Karakterler (`docs/karakterler/`): 3.1 liste · 3.2 kimlik kartları · 3.3 düşmanlar · 3.4 patronlar · 3.5 silah ve güçler
## Oynanış (`docs/oynanis/`): 4.1 hareket · 4.2 dövüş kuralları · 4.3 düşman davranışı · 4.4 patron evreleri · 4.5 yoldaş · 4.6 kontroller · 4.7 kamera · 4.8 ilerleme
## Görsel (`docs/gorsel/`): 5.1 stil · 5.1b sinema havası · 5.2 renkler · 5.3 karakter oranları · 5.4 stil kuralları (sanat el kitabı)
## Teknik (`docs/teknik/`): 6.1 iskelet · 6.3 performans · 6.4 dokunmatik · 6.5 kayıt · 7.1 hareket/kamera · 7.2 vuruş/hedefleme · 7.3 kaçınma/savuşturma/korunma göstergesi · 7.4a yağmacı · 7.5a kurtlar · 7.5b gözcüler · 7.5c kalkanlı · 7.5d okçu/tüfekçi · 7.6a Malgun · 7.6b Kocacaş · 7.6c Albarstı · 7.7a Kut/Kırk Çilten · 7.7b Almambet · 7.8 zorluk · 8.1 model yolu araştırması · 8.2 Manas modeli ekip planı · 8.4 Almambet modeli ekip planı (lisans kaydı: `assets/LISANSLAR.md`)

## Kod (`oyun/src/`)
| Ne | Dosya |
|---|---|
| Oyun döngüsü, düşmanların yerleştirilmesi | oyuncu.ts |
| Vuruş, hedefleme, `Hedef` arayüzü | savas.ts |
| Savunma, can, korunma göstergesi | savunma.ts |
| Yağmacı, saldırı hakkı, can çubuğu | dusman.ts |
| Kurt · gözcü · kalkanlı · okçu/tüfekçi | kurt.ts · gozcu.ts · kalkanli.ts · uzakci.ts |
| Patronlar: Malgun · Kocacaş · Albarstı · ortak can çubuğu | malgun.ts · kocacas.ts · albarsti.ts · patronCubugu.ts |
| Kut göstergesi · Kırk Çilten | savas.ts (kut) · hud.ts · cilten.ts |
| Zorluk seviyeleri · ilk açılış seçimi | zorluk.ts |
| Yoldaş Almambet · hava taşı · "Arkanda!" | almambet.ts · dusman.ts (oyalayan) · uyariOklari.ts (ekranDisi) |
| Deneme alanı (duvar, ot) | sahne.ts |
| Ayar kaydırıcıları · ses · kenar okları | ayarlar.ts · ses.ts · uyariOklari.ts |
| Panel, sürüm, deneme düğmeleri | main.ts |

Yeni belge eklenince bu dizine bir satır eklenir.

## Denetim raporları (`docs/denetim/`): 2026-12-13 Aşama 7 kapısı öncesi · 2026-12-18 temel denetimi (#111)
## İş kartları (`docs/kartlar/`): KALIP.md (kart kalıbı, açılış metni, kabul adımları) · NN-*.md kartlar ve NN-gorseller/ · `araclar/kart-kabul.sh`
## Bölüm kodu (`oyun/src/bolumler/`): bolum.ts (seçim), zemin.ts (yükselti kancası), 0-deneme/, 4-saribel/ (harita, sahne, saribel, parca, araSahne)
- `docs/mekan/`: Aşama 9 mekân planı (9.1 liste · 9.2 Sarı-Bel kuşbakışı haritası)
- `docs/teknik/katir-hazirlik.md`: Malgun'un boz katırı (Kart 20, #109)
