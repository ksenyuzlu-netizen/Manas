# İş kartı kalıbı (Kural F.4)

Ana sayfa yazar. İş sayfası YALNIZ kartı okur (F.14); gereken kural ve bilgi kartın içine yazılır. Metinle işi olmayan iş (model, animasyon, kod) hikâye, karar günlüğü ya da konuşma okumaz.

```
# Kart NN: <iş adı>
Durum: açık | bitti | geri döndü
Dal: claude/is-<kısa-ad>   (yayın dalına dokunulmaz, F.2)
Dayanak: Karar #.. / kullanıcı notu (tarih)

## Ne yapılacak
- ...

## Dokunulabilecek dosyalar (bunların dışı yasak)
- ...

## Geçerli kurallar (ana sayfa buraya yalnız bu işe dokunan kuralları tek satırla yazar)
- ...

## Okunacak belgeler (yalnız bunlar; çoğu işte hiçbiri)
- bu kart, ...

## Uzmanlar (A.6)
- ... (kim danışılır, kim onaylar)

## Bitti sayılması için
- [ ] ...
- [ ] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [ ] deneme seti geçti (kart 01 bitince)

## Sonuç (iş sayfası doldurur)
- Ne yapıldı, uzman onayları, açık kalanlar, kullanıcıya sorulacaklar
```
