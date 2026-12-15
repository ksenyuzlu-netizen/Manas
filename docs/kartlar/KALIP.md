# İş kartı kalıbı (Kural F.4)

Ana sayfa yazar, iş sayfası yalnız bunu ve kartta adı geçen belgeleri okur.

```
# Kart NN: <iş adı>
Durum: açık | bitti | geri döndü
Dal: claude/is-<kısa-ad>   (yayın dalına dokunulmaz, F.2)
Dayanak: Karar #.. / kullanıcı notu (tarih)

## Ne yapılacak
- ...

## Dokunulabilecek dosyalar (bunların dışı yasak)
- ...

## Okunacak belgeler (yalnız bunlar)
- CLAUDE.md, docs/05-KESIN-KURALLAR.md, bu kart, ...

## Uzmanlar (A.6)
- ... (kim danışılır, kim onaylar)

## Bitti sayılması için
- [ ] ...
- [ ] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [ ] deneme seti geçti (kart 01 bitince)

## Sonuç (iş sayfası doldurur)
- Ne yapıldı, uzman onayları, açık kalanlar, kullanıcıya sorulacaklar
```
