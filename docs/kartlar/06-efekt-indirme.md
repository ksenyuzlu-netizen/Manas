# Kart 06: Gerçekçi efekt kareleri (Unity Labs, CC0)
Durum: açık (Kart 05 bitince başlar, F.3)
Dal: claude/is-efekt-indirme   (yayın dalına dokunulmaz, F.2)
Dayanak: Kenney indirilemedi (Kart 03) ve tarzı çizgi film; kullanıcı 2026-12-15: "Unity Labs + kodla". Lisans: Unity'nin kendi sayfası "we release some of these sequences under CC0 license" (https://unity.com/blog/engine-platform/free-vfx-image-sequences-flipbooks, ana sayfa 2026-12-15'te okudu ✅). Ağ izni: unity3d.com, unity.com, labs.unity.com.

## Geçerli kurallar
- Lisans CC0; her dosya `assets/LISANSLAR.md`'ye (D.1).
- Telefon: doku en çok 1024 px (E.1); kare dizisi tek doku sayfası (atlas). Depoya ham EXR/TGA girmez.
- Oyun kodu (`oyun/src/**`) DEĞİŞMEZ: yalnız indir ve hazırla.
- `cd oyun && npm run deneme` geçmeli (F.6).

## Ne yapılacak
1. Aşağıdaki listeden yalnız "flipbooks" zip'lerini kullan (EXR/TGA dizileri değil). Oyuna uygun olanları seç: toz bulutu (dövüşte, yuvarlanmada, atta), ince duman (kamp ateşi, barut dumanı: Kocacaş'ın tüfeği), küçük alev (kamp ateşi, meşale), bulut/sis parçası. Patlama gerekmez (ateşli silah yalnız Kocacaş; büyük patlama yok) ama barut dumanına uygun küçük bir parça olabilir.
2. En çok 6–8 efekt. Her biri 1024 px'e (gerekirse 512) küçültülmüş PNG/WebP atlas (alfa korunur) + kaç satır × sütun kare olduğu yazılır.
3. `oyun/public/efektler/` altına koy; `assets/LISANSLAR.md`'ye yaz.
Liste (Unity sayfasından):
- https://unity3d.com/files/labs/downloads/vfx/assets01/CandleSmoke01/CandleSmoke01-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/Cloud01/Cloud01-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/Cloud02/Cloud02-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/Cloud03/Cloud03-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/Cloud04/Cloud04-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/DiscSmoke01/DiscSmoke01-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/Explosion00/Explosion00-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/Explosion01-light-nofire/Explosion01-light-nofire-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/Explosion01-light/Explosion01-light-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/Explosion01-nofire/Explosion01-nofire-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/Explosion01/Explosion01-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/Explosion02/Explosion02-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/Explosion02HD/Explosion02HD-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/FireBall01/FireBall01-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/FireBall02/FireBall02-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/FireBall03/FireBall03-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/FireBall04/FireBall04-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/Flame02-temperature/Flame02-temperature-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/Flame02/Flame02-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/Flame03-hollow/Flame03-hollow-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/Flame03/Flame03-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/SmallFlame01-mini-temperature/SmallFlame01-mini-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/SmallFlame01-smaller-temperature/SmallFlame01-smaller-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/SmallFlame01-temperature/SmallFlame01-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/WispySmoke01/WispySmoke01-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/WispySmoke02/WispySmoke02-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/WispySmoke03/WispySmoke03-flipbooks.zip
- https://unity3d.com/files/labs/downloads/vfx/assets01/WispySmoke03b/WispySmoke03b-flipbooks.zip

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `oyun/public/efektler/**`, `assets/LISANSLAR.md`, bu kart (Sonuç), `docs/kartlar/06-gorseller/**` (önizleme, ≤ 1 MB)

## Okunacak belgeler
- Yalnız bu kart.

## Uzmanlar (A.6)
- `sinematograf`: seçilen efektler stilize-gerçekçi oyuna ve Sarı-Bel/Altay/Talas'a uyuyor mu (önizleme göstererek) → ONAY/RET
- `teknik-sanatci`: boyut, atlas düzeni, telefon bütçesi → ONAY/RET

## Bitti sayılması için
- [ ] 6–8 efekt, her biri önizlemeli, LISANSLAR.md'de
- [ ] Depoya eklenen toplam boyut ≤ 8 MB
- [ ] `npm run deneme` geçti
- [ ] Uzman onayları
- [ ] Dal `claude/is-efekt-indirme`; ana sayfaya send_message ile 5 satırlık özet

## Sonuç (iş sayfası doldurur)
