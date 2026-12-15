# Kart 08: Deneme seti kararlılığı ve eksik maddeler (Kart 01b)
Durum: açık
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
- [ ] 5 normal + 5 yavaş tur, hepsi tam geçti
- [ ] 5 yeni madde eklendi ve geçiyor
- [ ] Yalnız `oyun/deneme/**` ve kart değişti
- [ ] Uzman onayları
- [ ] Dal `claude/is-deneme-2`; ana sayfaya send_message ile 5 satırlık özet

## Sonuç (iş sayfası doldurur)
