# Kart 08: Deneme seti kararlılığı ve eksik maddeler (Kart 01b)
Durum: bitti
Dal: claude/is-deneme-2   (yayın dalına dokunulmaz, F.2)
Dayanak: Kural F.6 ("bir iş başka işi kesin bozmamalı"); Kart 01 savaş tasarımcısı "zorunlu açık kalanlar"; Kart 05 ve 07'de madde 3 (Manas hafif zinciri) gerçek saate bağlı olduğu için ara sıra düştü.

## Geçerli kurallar
- Oyun kodu (`oyun/src/**`) DEĞİŞMEZ. Oyunda hata bulursan düzeltme; Sonuç'a yaz.
- Set kesin olmalı: aynı kodda her makinede ve hızda aynı sonuç. "Bazen düşen" madde kabul edilmez.
- Bir tur 5 dakikayı geçmemeli.

## Ne yapılacak
1. Madde 3'ü (hafif zincir) ve gerçek saate bağlı bütün adımları makine hızından bağımsız yap. Kararlılık kanıtı: normal ortamda 5 tur + yavaşlatılmış ortamda (ör. `taskset -c 0` ya da CPU kısma) 5 tur, hepsi geçer.
2. Eksik maddeleri ekle (savaş tasarımcısının listesi):
   - Malgun aşama 1 kısayolsuz (korumalar gerçekten yenilir)
   - Kırmızı saldırıdan kaçınma (yuvarlanarak hasar almamak)
   - Erken ve geç savuşturma BAŞARISIZ olur (yalnız doğru pencere başarılı)
   - Gözcünün görüş konisi (arkasından geçince fark etmez, önünden geçince fark eder)
   - Kurt ve kalkanlı saldırıya geçer; kalkan kırma çalışır
3. Madde 9'un (Kut) tek başına çalıştırılınca yanlış negatif vermesini düzelt.

## Dokunulabilecek dosyalar (bunların dışı yasak)
- `oyun/deneme/**`, bu kart (Sonuç)

## Okunacak belgeler
- Yalnız bu kart; kod gerektiği kadar.

## Uzmanlar (A.6)
- `testci`: 5+5 tur kararlılık → ONAY/RET
- `savas-tasarimcisi`: yeni maddeler doğru ölçüyor mu → ONAY/RET

## Bitti sayılması için
- [x] 5 normal + 5 yavaş tur, hepsi tam geçti
- [x] 5 yeni madde eklendi ve geçiyor
- [x] Yalnız `oyun/deneme/**` ve kart değişti
- [x] Uzman onayları
- [x] Dal `claude/is-deneme-2`; ana sayfaya send_message ile 5 satırlık özet

## Sonuç (iş sayfası doldurur)

**Yapılan (yalnız `oyun/deneme/deneme.mjs` ve bu kart; `oyun/src` değişmedi):**
1. **Sanal saat.** Sayfada `performance.now`, `requestAnimationFrame` ve dokunuş damgası (`event.timeStamp`) denemenin elinde. Her kare tam 1/30 oyun sn ilerler, kareleri deneme sürer. Dokunuşlar gerçek CDP dokunmatik olayı olarak kareler arasında gönderilir; sayfaya ulaştığı görülmeden sonraki kare çalışmaz. Çizim her 30 karede bir yapılır, bütçe (madde 10) ölçülürken her kare. Rastgelelik her temiz başlangıçta yeniden tohumlanır. Böylece madde 3'ün hafif zinciri dahil gerçek saate bağlı bütün adımlar makine hızından bağımsız. Eski yeniden denemeler, çözünürlük düşürme ve gölge kapatma kaldırıldı.
2. **Parmak izi.** Her tur sonunda ölçülen değerlerin özeti yazılır (açılış süresi hariç). Aynı kodda her hızda aynı çıkmalı.
3. **Yeni maddeler:** 15 Malgun aşama 1 kısayolsuz · 16 kırmızı saldırıdan kaçınma (4 alt deneme: kontrol, mesafeyle kaçınma, menzilde sabit dokunulmazlık, erken yuvarlanma karşı kontrolü) · 17 savuşturma penceresi (erken 367 ms ve sınır dışı 300 ms → darbe; sınır içi 200 ms ve doğru 100 ms → savuşturdu; geç → darbe) · 18 gözcü görüş konisi (arkadan 3,5 m görmez, önden 5 m görür) · 19 kurt `atil` ve kalkanlı `saldir` durumuna geçer; kalkan önden hafif vuruşu tutar, 2 ağır vuruş kırar.
4. **Madde 9 (Kut):** kendi vuruşunu yapar (önceki maddelere bağlı değil). Tek başına çalıştırılınca geçiyor.

**Kararlılık kanıtı:** 5 normal tur: 19/19, 54–55 sn. 5 yavaş tur (`DENEME_YAVAS=4 taskset -c 0`, tek çekirdek + 4 kat CPU kısma): 19/19, 175–181 sn. 10 turun hepsinde parmak izi `cc56448f5640`. Testcinin bağımsız turları: normal 52 sn ve yavaş 172 sn, ikisi de 19/19 ve aynı parmak izi. Öncesinde tam tur 219 sn sürüyordu.

**Uzmanlar:**
- `savas-tasarimcisi`: ilk denetimde RET verdi. Gerekçe: 16. madde dokunulmazlığı ölçmüyordu, yuvarlanma oyuncuyu menzil dışına taşıyordu. Menzilde sabitleme ve karşı kontrol eklendi, 17'ye sınır değerleri kondu. Sonuç **ONAY**.
- `testci`: **ONAY**.

**Deneme kısayolları (notlarda yazılı):**
- 15'te Manas korumanın yanına ışınlanır (yürüme yok); vuruşlar gerçek dokunuş.
- Can 60'ın altına inince doldurulur (bütün set).
- 16 ve 17'de yakındaki yağmacı ve kurtlar düşürülür (madde 3e ile aynı). Kuklanın saldırı rengi zorlanır.
- 18'de gözcü 2 düşürülür, borusuyla gözcü 1'i çağırmasın.
- 19'da kalkan denemesi sırasında öbür düşmanlar düşürülür.

**Ana sayfaya soru / not:**
- Savaş tasarımcısının önerisi (zorunlu değil): "kalkanlıyı arkadan vurunca kalkan tutmaz" maddesi eklensin mi?
- Sanal saatte kare süresi 1/30 sn (iPhone 60 kare). Oyun mantığı 1/60'ta da aynı davranmalı; bu ayrıca ölçülmedi, doğrulanmadı.
- Madde 4'te "ekranda en çok 13 düşman" bilgisi sürüyor. E.3'teki 6 sınırının ölçüm tanımı hâlâ ana sayfanın kararı.

