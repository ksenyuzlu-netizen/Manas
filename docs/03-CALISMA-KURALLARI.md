# Çalışma Kurallarımız

> Kısa hâli: `CLAUDE.md`. Çiğnenmez kurallar: `docs/05-KESIN-KURALLAR.md`. Ekip: `docs/06-EKIP.md` (Karar #54).

## Birlikte çalışma
0. **EN TEMEL KURAL: Birlikte karar vermeden hiçbir şey yapılmaz.** Claude önce önerir ve sorar,
   onay gelmeden kod yazmaz, dosya oluşturmaz, değiştirmez ve hiçbir şey yayınlamaz.
0-B. **KESİN KURAL: Kaynak araştırması yapılmadan hiçbir şey yapılmaz, hiçbir şey önerilmez.**
   - Her öneri, her cevap ve her adım ilk akla gelenle değil, araştırılarak ve düşünülerek verilir.
   - Destan, mitoloji ve kültürle ilgili her bilgi (isim, silah, olay, giysi, motif) güvenilir bir
     kaynakla doğrulanır. Doğrulanamayan bilgi açıkça **"doğrulanmadı"** diye işaretlenir.
   - Teknik kararlar (araçlar, iPhone uyumluluğu, performans, lisans, fiyat) güncel kaynaklarla kontrol edilir.
   - Kullanılan kaynaklar yazılır: önemli bulgular `YOL-HARITASI.md` içindeki "Araştırma notları" tablosuna eklenir.
   - Bir hata fark edilirse gizlenmez, hemen söylenir ve düzeltme önerilir.
1. **Her büyük karar karar günlüğüne yazılır** (`04-KARAR-GUNLUGU.md`): ne, neden, tarih.
2. **Önce prototip, sonra güzellik.** Bir mekanik gri kutuda eğlenceli değilse grafik onu kurtarmaz.
3. **Küçük adımlar:** Her çalışma oturumunun sonunda depoda çalışan, test edilebilir bir şey olur.
4. **Sen yönetmensin, ben ekibin teknik ve yaratıcı ortağıyım.** Önerilerim öneridir, son söz senindir.
5. **Dürüst geri bildirim:** Bir fikir kapsamı patlatacaksa ya da mobilde çalışmayacaksa açıkça söylerim.
6. **Yol haritası:** Her çalışma `YOL-HARITASI.md` dosyasına bakılarak başlar ve orada durum güncellenerek biter.

## Kültürel ve hukuki kurallar
1. **Kültüre saygı:** Manas Destanı Kırgız halkının UNESCO listesindeki kültürel mirasıdır. Karikatürleştirmeyiz, aşağılamayız; kaynaklara (Radloff, Sagımbay Orozbakov ve Sayakbay Karalayev varyantları) dayanırız.
2. **Kopya yok:** Başka oyunlardan karakter, silah tasarımı, arayüz veya müzik kopyalamayız. Tür ve mekanik ilhamı serbest, görünüm ve kimlik bize özgü.
3. **Lisans temizliği:** Her asset'in (model, ses, font, yapay zekâ çıktısı) kaynağı ve lisansı `assets/LISANSLAR.md` dosyasına yazılır.

## Teknik kurallar
- **Teknoloji:** Web, Three.js (önce WebGL2, WebGPU sonra değerlendirilecek) · **Dil:** JavaScript · **Sürüm kontrolü:** Git (GitHub)
- **Geliştirme:** Kodu Claude bulutta yazar. Kullanıcı her sürümü iPhone'da bir bağlantıyla açıp test eder. Bilgisayar gerekmez.
- **Klasör yapısı:** Adım 6.1'de araştırılıp birlikte belirlenecek.
- **İsimlendirme:** Kod İngilizce (`PlayerCombat`), oyun içi metinler Türkçe dil dosyalarında
- **Performans bütçesi (ana cihaz iPhone 16 Pro, TASLAK):** Kesin rakamlar Adım 6.3'te gerçek cihazda ölçülerek belirlenecek.
  - Hedef 60 FPS, en az 30 FPS
  - **En büyük risk bellek:** iOS Safari, sekme başına telefonun fiziksel belleğinden çok daha düşük bir sınır uygular. Aşılırsa sayfa çöker ve yeniden yüklenir. Doku boyutları ve model sayısı bu yüzden sıkı tutulacak.
  - Çizim komutu (draw call) sayısı düşük tutulacak: tekrar eden nesneler birleştirilecek veya örneklenecek (instancing).
- **Dallar:** Ana dal her zaman çalışır durumda tutulur.

## Kalite çıtası ("bitti" ne demek?)
Bir özellik ancak şu durumda bitmiştir: kullanıcının iPhone'unda test edildi, performans bütçesini aşmıyor,
karar günlüğünde ve belgelerde güncel.
