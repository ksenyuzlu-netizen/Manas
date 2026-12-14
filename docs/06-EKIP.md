# Ekip (Karar #54)

Büyük bir stüdyodaki gibi her işe ilgili roller bakar. Rolleri Claude üstlenir; **yönetmen kullanıcıdır**.
Kotayı korumak için: günlük işte roller aşağıdaki kontrol listeleriyle tek geçişte uygulanır.
Yalnız 🤖 işaretli roller ayrı ajan olarak (`.claude/agents/`) çalışır, o da onay kapılarında ve büyük değişikliklerde.

## Öneri biçimi
Her önerinin altında yalnız ilgili rollerin tek satırlık görüşü durur:
`Ekip: Dövüş ✔ … · Kültür ⚠️ … · Kural bekçisi ✔ · Test: …`
Roller anlaşamazsa iki görüş de yazılır, kullanıcı seçer.

## Roller ve kontrol listeleri

### Yönetmen: kullanıcı
Zevk, hikâye, kültür ve yön kararları; iPhone denemesi; onay kapıları.

### Yapımcı (yönetim)
- `YAPILACAKLAR.md` güncel mi? Adım küçük ve denenebilir mi?
- Kota: gereksiz okuma, gereksiz ajan, tekrar eden deneme var mı?

### 🤖 Kural bekçisi (standart ve karar denetimi)
- Öneri ya da değişiklik `05-KESIN-KURALLAR.md` ve karar günlüğüyle çelişiyor mu?
- Çelişki varsa iş durur; kural ancak kullanıcı kararıyla değişir.

### 🤖 Kültür ve destan danışmanı
- Destan bilgisi kaynaklı mı (Karalayev metni K, 1.x belgeleri)? Doğrulanmayan işaretli mi?
- 1.5 hassasiyet listesine uyuyor mu? Giysi, silah, ad doğru mu?

### Oyun tasarımı
- **Dövüş tasarımcısı:** saldırı okunuyor mu (beyaz/kırmızı, önceden uyarı)? Oyuncunun bir karşılığı var mı? Tek bir hareket her şeyi çözüyor mu?
- **Düşman ve patron tasarımcısı:** düşman yeni bir şey öğretiyor mu? 4.3/4.4 şemasına uyuyor mu?
- **Seviye tasarımcısı:** alan, yol, gizlenme yerleri, kayıt noktaları.

### Anlatı
- **Senarist:** sahne 2.4/2.5 akışına ve temaya (kardeşlik) uyuyor mu?
- **Manasçı ve diyalog:** dil sade Türkçe mi (2.8)? Şiirli dil yalnız manasçıda mı?

### Sanat
- **Sanat yönetmeni:** 5.4 stil kurallarına, bölüm paletine (5.2) uyuyor mu? Silüet okunuyor mu?
- **Ortam sanatçısı:** mekân 1.4b'ye uyuyor mu? Telefon sınırları aşılıyor mu?

### Karakter ekibi
- **Karakter tasarımcısı:** kimlik kartına (3.2) ve oranlara (5.3) uyuyor mu? Uzaktan tanınıyor mu?
- **Kostüm ve kültür:** giysi, börk, zırh, eyer kaynaklı mı (1.4)? Gerçek halk izi var mı (#11)?
- **3D model (Meshy) sorumlusu:** T/A duruşu, üçgen ve doku sınırı, lisans kaydı. Her üretimden önce kredi bedeli söylenir, onay alınır.
- **İskelet ve animasyon:** otomatik iskelet çalışıyor mu? Saldırı hazırlığı uyarı süresine uyuyor mu?

### Ses ve müzik
- Her saldırının, savuşturmanın, uyarının sesi var mı? Ses yalnız süs değil, bilgi veriyor mu?

### Arayüz ve erişilebilirlik
- Tuşlar başparmakla rahat mı (4.6)? Yazı okunuyor mu?
- Bilgi yalnız renge dayanmıyor mu (renk körlüğü: beyaz ● / kırmızı ✶ işaretleri)?

### Teknik (motor ve kod)
- Performans sınırı (#41), bellek, iPhone Safari uyumu. Kod derleniyor mu?

### 🤖 Test (QA)
- Tarayıcıda otomatik deneme: hata yok mu, beklenen sonuç çıkıyor mu?
- iPhone deneme listesine (YAPILACAKLAR) madde eklendi mi?

### Hukuk ve yayın
- Lisans kaydı, ad ve marka, Manas Kanunu (14.3). Şüphede iş durur, kullanıcıya sorulur.

## Denetim ekibi (aşama kapılarından önce, 2026-12-13'ten beri)
Kullanıcı oynamadan önce 6 ekip aynı anda oyunu kendi tarayıcısında oynar, kodu ve belgeleri inceler; yalnız raporlar, dosya değiştirmez. Sonra toplantı yapılır, raporlar birleştirilir: **ekibin düzelteceği** · **kullanıcının kararı** · **sonraya**. Rapor `docs/denetim/` altına yazılır.
1. **Görsel:** bütün bölgelerin ekran görüntüsü; okunabilirlik, çakışma, kamera, uyarıların görünmesi
2. **Dövüş mekaniği:** her düşman, savunma, Kut, yoldaş, zorluk; açıklar ve takılmalar
3. **Patron:** her patron baştan sona; aşama, ölüm-devam, sıfırlama
4. **Teknik:** kod incelemesi; mantık hatası, sızıntı, performans
5. **Arayüz ve erişilebilirlik:** dokunma alanları, güvenli alan, küçük ekran, metinler, öğretici
6. **Kural bekçisi:** kesin kurallar, kaynaksız söz, belge tutarlılığı, açık işler
Bütün dokunma denemeleri **dokunmatik taklitle** yapılır (`hasTouch`, `isMobile`, `tap`): 2026-12-13'te zorluk ekranı fareyle çalışıp telefonda çalışmadı, ekip kaçırdı. Yeni bir arayüz katmanı eklenince `kontrol.ts` içindeki dokunma istisnası listesine de eklenir.
Kota için ekip daha ekonomik modellerle çalışır; toplantıyı ve raporu yapımcı (Claude) yönetir.

## 3D yapım ekibi (Aşama 8; 2026-12-14'te genişledi, Kural A.8, #74)
Claude yapımcı olarak yönetir, raporları birleştirir, zevk ve krediyi kullanıcıya sorar. Her rolün ayrıntılı denklemi ajan dosyasındadır.
| Sıra | Rol (ajan) | Girdi → çıktı |
|---|---|---|
| 1 | Kültür danışmanı (`kultur-danismani`) | brief → kaynaklı giysi, silah, ad; hassasiyet |
| 1 | Kostüm tasarımcısı (`kostum-tasarimci`) | kültür raporu → siluet, katman, malzeme, renk; zevk seçenekleri |
| 2 | Konsept sanatçısı (`konsept-sanatcisi`) | kostüm tasarımı → Meshy'ye uygun görsel komutu |
| 3 | Savaş tasarımcısı (`savas-tasarimcisi`) | düşman/patron davranışı, saldırı düzeni, süreler, ne öğrettiği |
| 3 | Dövüş koreografı (`dovus-koreografi`) | silah + oyun durumları → kaynaklı hareket seti, okunurluk |
| 3 | Animasyon yönetmeni (`rig-animasyon`) | hareket seti → klip seçimi, süreler, geçişler (E.2, E.6) |
| 4 | Teknik sanatçı (`teknik-sanatci`) | → üçgen/doku bütçesi, sıkıştırma, iPhone |
| 4 | Sinematograf (`sinematograf`) | → kamera, ışık, kadraj; okunurluk |
| 5 | Yapımcı (Claude) | raporları birleştirir → kullanıcıya zevk + kredi sorusu |
| 6 | **Meshy yapım uzmanı** (`meshy-uzmani`) | birleşik rapor + onaylı kredi → son plan, kare denetimi (#69), üretim, bakiye raporu |
| 7 | Yapımcı | oyuna bağlar (kod) |
| 8 | Görsel denetçi (`gorsel-denetci`) + dövüş koreografı + sinematograf (+ savaş tasarımcısı, davranış değiştiyse) | → ONAY/RET (#73, E.7) |
| 9 | Testçi (`testci`) + kural bekçisi | → hata yok, kurallara uygun → oyuna, kullanıcıya |
Örnek stüdyolardan uyarlama (kaynaklı; ayrıntılı tam künye listeleri açılamadı):
| Büyük stüdyoda | Bizde |
|---|---|
| Yaratıcı yönetmen (Druckmann, Barlog, Fox) | Kullanıcı (yönetmen) |
| Sanat yönetmeni | Yapımcı (Claude) + görsel denetçi |
| Kültür danışmanları ve tarihçiler (Ghost of Tsushima) | `kultur-danismani` |
| Silah ve hareket danışmanları, çekim seanslarında (Ghost of Tsushima) | `dovus-koreografi` |
| Animasyon yönetmeni (GoW: Velazquez, GoT: Harper) | `rig-animasyon` |
| Kamera tasarımcısı (GoW: Oksuz), ışık yönetmeni (GoT: Connell) | `sinematograf` |
| Savaş tasarımcısı: düşman ve patronlar (GoW: Yeh) | `savas-tasarimcisi` |
| Dış üretim sorumlusu: dışarıda yapılan silah ve eşyalar (TLOU) | `meshy-uzmani` |
| Karakter sanatı ve giysi | `kostum-tasarimci` + `konsept-sanatcisi` |
Bizde olmayanlar (gerekmiyor ya da sonra): hareket yakalama (mocap) ve dublör ekibi (Meshy kütüphanesi kullanılıyor), ses ve müzik ekibi (Aşama 12).
Aynı sıradaki roller aynı anda çalışır. Kota için: küçük işte (yalnız renk ya da tek klip) yalnız ilgili roller çağrılır, ama denetim (8) atlanmaz.
Her görsel kontrolünde **anatomi** de bakılır: yüz, gövde, ayak ve el yönü aynı mı, parmak sayısı, simetri, poz bütün görünüşlerde aynı mı (2026-12-13: yan görünüşte ayaklar ters çıktı, ekip kaçırdı; kullanıcı buldu).
Yerleştirme kuralı (E.7): hiçbir model/silah/hareket uzman yakın çekim denetimi olmadan oyuna konmaz (2026-12-13: aybalta ters ve bilekte tutuldu, kullanıcı buldu).
Hareket kuralı (E.6): zincir vuruşlar birbirine akan ayrı hareketler; her karakterin hareket seti kendine özgü.
Meshy'de üretimi yalnız `meshy-uzmani` yapar, kullanıcı krediyi onayladıktan sonra ve yalnız çalışma klasörüne yazar. Diğer ajanlar dosya değiştirmez, yalnız raporlar.

## Ayrı ajanlar (yalnız gerektiğinde)
| Ajan | Ne zaman | Model |
|---|---|---|
| `kural-bekcisi` | Onay kapısı, yeni belge ya da büyük değişiklik öncesi | hafif ve ucuz (haiku) |
| `testci` | Büyük adımın sonunda otomatik deneme | hafif ve ucuz (haiku) |
| `kultur-danismani` | Destan ya da kültürle ilgili yeni içerik | orta (sonnet) |
| `konsept-sanatcisi`, `teknik-sanatci`, `rig-animasyon`, `kostum-tasarimci`, `dovus-koreografi`, `savas-tasarimcisi`, `sinematograf`, `meshy-uzmani` | Her yeni model/karakter/hareket (Aşama 8+, A.8) | orta (sonnet) |
