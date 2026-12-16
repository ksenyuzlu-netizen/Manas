# Kart 11: U3 düşman hareket doğallığı (+ yada taşı morale)
Durum: açık
Dal: claude/is-u3-hareket   (yayın dalına dokunulmaz, F.2)
Dayanak: Karar #91 (sıra U2a → U1 → U4 → **U3** → U5), Kart 04 bölüm 2(c) ve 3.4, Kart 09 açık kalanı (yada taşı), kullanıcı notu 2026-12-15 (düşmanlar "çok yapay")

## Plan (adımlar sırayla; her adımdan sonra deneme seti koşar, bozulursa o adım geri alınır)
**Adım 1: Ölçüm (değişiklikten önce).** Deneme setine ölçüm maddeleri eklenir ve BUGÜNKÜ değerler Sonuç'a yazılır: düşmanın kare başı en büyük dönüşü (°/sn), duruştan koşuya hızlanma süresi, kalabalıkta konum titremesi (yön değişimi sayısı / sn), koşu klibi oynatma hızı aralığı. Bu, "önce/sonra" karşılaştırmasının temeli.

**Adım 2: İvme ve yavaşlama.** İvme ~8 m/sn² (0 → 3,2 m/sn ~0,4 sn). Hedefe yaklaşırken son ~1 m'de yavaşlama ("arrive", Reynolds 1999). Ani başla-dur biter.

**Adım 3: Dönüş hızı sınırı.** ~240–300°/sn (sayı kaynaksız, doğrulanmadı; savaş tasarımcısı denemeyle seçer). Kafa (ya da gövde üstü) gövdeden biraz önce döner, varsa kemikle; yoksa atlanır ve Sonuç'a yazılır.

**Adım 4: Ayrışma titremesi.** Düşmanların birbirini itmesi konuma değil hıza eklenir, 0,1–0,2 sn yumuşatılır. Sıra: önce duvar (U2a), sonra ayrışma. Kalabalıkta titreme biter.

**Adım 5: Dolaşmada yön değişimi.** Ani sola-sağa sıçrama yerine 0,3–0,5 sn "yavaşla-dön" ara durumu.

**Adım 6: Klip uyumu (ayak kayması).** Koşu klibinin oynatma hızı gerçek hıza bağlanır, 0,7–1,3× ile sınırlı; 0,3 m/sn altında duruş klibine geçer; duruş/koşu geçişi 0,15–0,25 sn çapraz geçiş (Johansen 2009).

**Adım 7: Yada taşı morale.** Almambet'in yada taşı (Güç tuşu) kullanılınca yakındaki (≤12 m) düşmanların morali düşer (Kart 09'daki `korkuBildir` ile; miktar savaş tasarımcısının). Kurtlara da uygulanır (kurtlar kaçabilir, #96).

**Adım 8: Savuşturma penceresi yeniden denenir (E.2).** Dönüş ve ivme sınırı saldırı zamanlamasını kaydırmamalı: uyarı → vuruş süresi ve savuşturma penceresi bugünküyle aynı kalmalı.

Kapsam dışı: patronların hareketi (Malgun, Kocacaş, Albarstı), gözcü, yol bulma (U2b), "?"/"!" göstergesi (U5), yeni Meshy klibi (kredi harcanmaz).

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `oyun/src/dusman.ts`, `oyun/src/kurt.ts`, `oyun/src/kalkanli.ts`, `oyun/src/uzakci.ts`
- `oyun/src/yagmaciModel.ts`, `oyun/src/kurtModel.ts`, `oyun/src/kalkanliModel.ts` (klip hızı, geçiş, kafa dönüşü)
- `oyun/src/kisilik.ts` (moral olayı için gerekirse)
- `oyun/src/almambet.ts` (yalnız yada taşı → moral bildirimi)
- `oyun/src/carpisma.ts` (yalnız ayrışma sırası gerekirse; duvar çarpışması davranışı değişmez)
- `oyun/deneme/deneme.mjs` (yeni ölçüm maddeleri)
- bu kart ve `docs/kartlar/11-gorseller/`

## Geçerli kurallar
- A.6: uzman sor → uzman karar → yap → uzman denetim → uzman onayı. A.8/#67: bulgular "engelleyici" / "küçük".
- E.2: savuşturma penceresi, uyarı süresi ve beyaz/kırmızı uyarı renkleri DEĞİŞMEZ.
- E.3: ekranda en çok 6 düşman; FPS düşmemeli (deneme setinin FPS maddesi geçmeli).
- E.6: klipler karakterler arasında paylaşılmaz.
- #91: kaçan düşman yok (kurtlar istisna, #96). U1 kuralı: iki uyarı başlangıcı arası ≥0,35 sn. U2a: düşman duvara girmez. U4: duraksama 0,4–0,6 sn.
- Var olan 23 deneme maddesinin hiçbiri bozulmaz.
- Commit ve belgede model adı ve kişisel bilgi yazılmaz. Yalnız kendi dalına push.

## Okunacak belgeler (yalnız bunlar)
- bu kart. Kod gerektiği kadar okunur.

## Uzmanlar (A.6)
- `savas-tasarimcisi`: işe başlamadan sayıları seçer (ivme, dönüş sınırı, ara durum süresi, yada taşı moral düşüşü); sonda Adım 8 ve görüntülerle ONAY/RET.
- `rig-animasyon`: Adım 3 ve 6 (kafa dönüşü, klip hızı, çapraz geçiş, ayak kayması) → ONAY/RET.
- `testci`: deneme seti 2 tur + GitHub dal denemesi sonucu → rapor.

## Bitti sayılması için
- [ ] Adım 1 ölçümleri "önce" ve "sonra" olarak Sonuç'ta bir tabloda
- [ ] Yeni deneme maddeleri: dönüş hızı sınırı aşılmaz; duruştan tam hıza ≥0,3 sn; kalabalıkta titreme "önce"den belirgin az; yada taşı yakındaki düşmanın moralini düşürür
- [ ] E.2: uyarı → vuruş süresi ve savuşturma penceresi değişmedi (sayıyla)
- [ ] `cd oyun && npx tsc --noEmit && npm run build` geçti
- [ ] `cd oyun && npm run deneme` 2 tur, hepsi geçti; GitHub dal denemesi (deneme.yml) yeşil
- [ ] 874×402 görüntüler `docs/kartlar/11-gorseller/`: kalabalık yağmacılar ve kurt sürüsü hareket hâlinde (önce/sonra birer kare)
- [ ] Uzman onayları Sonuç'a yazıldı

## Sonuç (iş sayfası doldurur)
- Ne yapıldı, ölçüm tablosu, uzman onayları, açık kalanlar, ana sayfaya sorulacaklar
