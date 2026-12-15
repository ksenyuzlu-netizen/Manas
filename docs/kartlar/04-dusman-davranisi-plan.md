# Kart 04: Düşman davranışı, inceleme ve plan (KOD YOK)
Durum: açık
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
- [ ] Dört şikâyetin her biri için somut gözlem (görüntülü)
- [ ] Beş başlıkta kaynaklı öneri
- [ ] Uygulama kartlarına bölünmüş, sıralı plan (her biri dosya listesiyle)
- [ ] Zevk soruları listesi, kredi tahmini
- [ ] Uzman onayları
- [ ] Dal `claude/is-dusman-plan`; ana sayfaya send_message ile 5 satırlık özet

## Sonuç (iş sayfası doldurur)
