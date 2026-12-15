# Kart 02: Yapım verileri araştırması (İNDİRME YOK)
Durum: açık (Kart 01 bitince başlar, F.3)
Dal: claude/is-yapim-verileri   (yayın dalına dokunulmaz, F.2)
Dayanak: kullanıcı isteği 2026-12-15: "yapım için lazım olan ve olacak ne varsa en iyisini örneklere bakarak bul; onay verince indiririz"

## Geçerli kurallar
- Kaynaksız öneri yok; doğrulanamayan "doğrulanmadı ❓" (A.2).
- Yalnız ticari kullanıma açık lisans: CC0, CC-BY, OFL, MIT ve benzeri; ticari olmayan (NC) ve belirsiz lisans önerilmez (D.1, D.2).
- Telefon sınırları: doku en çok 1024 px, ~750 bin üçgen, ~1.000 çizim çağrısı (E.1). Önerilen boyut buna göre.
- Kopya yok: başka oyunun varlığı alınmaz; tür ve yöntem ilhamı serbest (C.4).
- Kültür: devlet sembolü yok (C.2); dinî/kutsal simge süs olarak yok (C.5); düşman gerçek halk gibi gösterilmez (B.2).
- Bilgisayar isteyen araç yok (A.3): her şey bulutta, kodla ya da tarayıcıda işlenebilmeli.
- HİÇBİR ŞEY İNDİRİLMEZ. Yalnız liste.

## Oyun hakkında bilmen gereken (başka belge okuma)
Mobil (iPhone 16 Pro) hikâyeli aksiyon oyunu, Manas Destanı (Kırgız). Three.js + TypeScript + Vite, tarayıcıda; sonra Capacitor ile App Store. Stil: stilize gerçekçilik, sinema havası. Mekânlar: Talas vadisi (yaz bozkırı, yurtlar), Altay (kar, ladin/huş ormanı, tipi), nehir geçidi ve kayalıklar, Sarı-Bel dağ geçidi (sarımsı kaya, yüksek çayır), Beejin surları (sade kerpiç/taş, Çin klişesi yok). Karakter ve düşman modelleri Meshy ile üretiliyor (bu kartın dışında). Düşmanlar duvara takılıyor (yol bulma yok).

## Ne yapılacak
Aşağıdaki her başlık için: (a) en iyi 1–2 kaynak, (b) profesyonel ya da başarılı bağımsız oyunların bu işi nasıl yaptığı (kaynaklı örnek), (c) lisans (birincil kaynaktan doğrula), (d) bize gereken parça listesi ve sayısı, (e) önerilen boyut, (f) indirmek için gereken ağ adresi (host), (g) hangi aşamada gerekeceği, (h) öncelik (şimdi / mekân / sinematik / ses / yayın).
1. Zemin ve yüzey dokuları (kaya, toprak, çimen, kar, çakıl, kerpiç, keçe, ahşap)
2. Gökyüzü / ortam ışığı (HDRI ya da hazır gökyüzü), saatlere göre
3. Mekân modelleri (kaya, ağaç, çalı, ot; tekrar kullanılabilir parçalar); hangileri hazır, hangileri Meshy'ye kalır
4. Bitki ve ot çizimi (çok sayıda ot için yöntem ve örnek)
5. Efekt dokuları (duman, toz, kıvılcım, kar tanesi, kan yerine uygun vuruş efekti)
6. Ses efektleri (silah, adım, at, rüzgâr, kalabalık, ortam)
7. Müzik (komuz, kıyak, temir komuz, dobulbaş, davul; lisansı temiz kaynak ya da üretim yolu)
8. Seslendirme / anlatıcı yolları
9. Yazı tipi ve arayüz simgeleri (Türkçe ve Kırgızca karakter desteği)
10. Teknik kütüphaneler: yol bulma (ör. recast-navigation-js), doku sıkıştırma (KTX2/Basis), ses çalma, su/sis/çimen örnekleri, Capacitor eklentileri; three.js sürümüyle (0.187) uyum
11. Kaynak görselleri (Wikimedia Commons): bozkır, yurt, balbal, Tanrı Dağları (yalnız lisansı açık olanlar)
12. Gözden kaçan başka ne gerekiyorsa (kendin bul, gerekçesiyle)

## Dokunulabilecek dosyalar (bunların dışı yasak)
- Yalnız bu kart (`docs/kartlar/02-yapim-verileri.md`), Sonuç bölümü.

## Okunacak belgeler
- Yalnız bu kart. Kod gerekirse yalnız `oyun/package.json`.

## Uzmanlar (A.6)
- `teknik-sanatci`: boyut, sıkıştırma, telefon bütçesi, teknik kütüphaneler → ONAY/RET
- `sinematograf`: gökyüzü, ışık, efekt seçimi → ONAY/RET
- `kultur-danismani`: müzik, enstrüman, kaynak görseller, yazı tipi → ONAY/RET
- (ses uzmanı ajanı yok: ses başlıklarını teknik sanatçı ve kültür danışmanı birlikte denetler)

## Bitti sayılması için
- [ ] 12 başlığın hepsi dolu, her satırda kaynak bağlantısı
- [ ] Lisanslar birincil kaynaktan doğrulandı ya da ❓ işaretli
- [ ] Toplam indirme boyutu ve gereken ağ adresleri listesi (tek tabloda)
- [ ] "İlk indirilecekler" (Sarı-Bel ve düşman yol bulma için) ayrı kısa liste
- [ ] Uzman onayları yazıldı

## Sonuç (iş sayfası doldurur)
