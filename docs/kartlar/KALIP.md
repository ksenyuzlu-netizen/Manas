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
(her satır "- `tam/yol`" ile başlar ve tek yol taşır; kısaltılmış ad yazılmaz. Açıklama ters tırnak içine yazılmaz. Dokunulmaması gereken yol bu bölüme yazılmaz, "Geçerli kurallar"a yazılır. kart-kabul.sh yalnız satır başındaki ilk ters tırnağı tanır)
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
- [ ] deneme seti 2 tur geçti; GitHub dal denemesi yeşil
- [ ] görseller JPEG/WebP, en çok 1280 px, kart başına en çok 3 MB (#111)
(Kart bitince Durum: "bitti · telefon: bekliyor"; telefon denemesi ana sayfada, E.8)

## Sonuç (iş sayfası doldurur)
- Ne yapıldı, uzman onayları, açık kalanlar, kullanıcıya sorulacaklar (kısa tut: en çok ~60 satır)
```

## İş sayfası açılış metni (ana sayfa her iş sayfasına aynen verir; yalnız NN, dosya ve dal değişir)

```
Sen bir iş sayfasısın (Kural F). YALNIZ `docs/kartlar/NN-<ad>.md` kartını oku ve onu yap; kartın "Okunacak belgeler" listesi dışında belge okuma.
- Yalnız kartta izin verilen dosyalara dokun.
- Karar verme, kullanıcıya soru sorma; belirsizliği Sonuç'a "ana sayfaya sorulacak" diye yaz.
- Karttaki uzmanları Agent ile çağır; onaylarını Sonuç'a yaz.
- Meshy kredisi yalnız kartta yazıyorsa ve yazılan sınır içinde harcanır. Hiçbir sırrı iş akışına koyma.
- GitHub Actions sonuçlarını `gh api "repos/ksenyuzlu-netizen/Manas/actions/runs?branch=claude/is-<ad>&per_page=5"` ile oku (dal denemesi: deneme.yml).
- Bitince kartın Durum'unu "bitti" yap, Sonuç'u doldur, yalnız `claude/is-<ad>` dalına push et (commit sonuna yalnız: "Co-Authored-By: Claude <noreply@anthropic.com>"; model adı ve kişisel bilgi yazma).
- Sonra send_message ile session_id "@parent" adresine 5 satırlık Türkçe özet gönder: ne yapıldı / deneme sonucu (CI koşu numaraları) / uzman onayları / açık kalanlar / değişen dosyalar.
```

## Ana sayfa kabul adımları (her kartta bu sırayla)
1. `araclar/kart-kabul.sh claude/is-<ad> docs/kartlar/NN-<ad>.md` → `KABUL` değilse iş sayfasına geri gönder (Durum: geri döndü).
2. Kartın görsellerine (`docs/kartlar/NN-gorseller/`) bak.
3. Birleştir (yayın dalına).
4. Yerelde deneme seti 2 tur (`cd oyun && npm run deneme`, iki kez; F.6, CI kapısı bunu kaldırmaz).
5. Karar günlüğü + pano (`YAPILACAKLAR.md`).
6. Push (yayın dalı); `oyun-pages.yml` kendi deneme kapısını koşar.
7. Pages sonucunu kontrol et (koşu yeşil mi, sayfa açılıyor mu).
8. İş sayfası oturumunu kapat.
9. Yedek kontrolü sil.
