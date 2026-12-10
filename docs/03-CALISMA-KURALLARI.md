# Çalışma Kurallarımız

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
6. **Yol haritası:** Her çalışma `YOL-HARITASI.md` dosyasına bakılarak başlar ve orada durum güncellenerek biter.
1. **Her büyük karar karar günlüğüne yazılır** (`04-KARAR-GUNLUGU.md`): ne, neden, tarih.
2. **Önce prototip, sonra güzellik.** Bir mekanik gri kutuda eğlenceli değilse grafik onu kurtarmaz.
3. **Küçük adımlar:** Her çalışma oturumunun sonunda depoda çalışan, test edilebilir bir şey olur.
4. **Sen yönetmensin, ben ekibin teknik ve yaratıcı ortağıyım.** Önerilerim öneridir, son söz senindir.
5. **Dürüst geri bildirim:** Bir fikir kapsamı patlatacaksa ya da mobilde çalışmayacaksa açıkça söylerim.

## Kültürel ve hukuki kurallar
1. **Kültüre saygı:** Manas Destanı Kırgız halkının UNESCO listesindeki kültürel mirasıdır. Karikatürleştirmeyiz, aşağılamayız; kaynaklara (Radloff, Sagımbay Orozbakov ve Sayakbay Karalayev varyantları) dayanırız.
2. **Kopya yok:** Başka oyunlardan karakter, silah tasarımı, arayüz veya müzik kopyalamayız. Tür ve mekanik ilhamı serbest, görünüm ve kimlik bize özgü.
3. **Lisans temizliği:** Her asset'in (model, ses, font, yapay zekâ çıktısı) kaynağı ve lisansı `assets/LISANSLAR.md` dosyasına yazılır.

## Teknik kurallar
- **Motor:** Unity 6 LTS, URP · **Dil:** C# · **Sürüm kontrolü:** Git + Git LFS
- **Klasör yapısı (Unity):**
  ```
  Assets/_Manas/
    Art/ (Characters, Environments, VFX, UI)
    Audio/
    Code/ (Combat, Player, AI, UI, Core)
    Prefabs/  Scenes/  ScriptableObjects/
  ```
- **İsimlendirme:** İngilizce kod (`PlayerCombatController`), Türkçe oyun içi metin yerelleştirme dosyalarında
- **Performans bütçesi (orta segment telefon):**
  - 60 FPS hedef / en az 30 FPS
  - Sahne başına en fazla ~150 draw call
  - Kahraman modeli en fazla ~25 bin üçgen, düşmanlar 5–12 bin
  - Uygulama ilk indirme boyutu en fazla 200 MB, gerisi bölüm bazlı indirme
- **Dallar:** `main` her zaman çalışır durumda; özellikler ayrı dallarda geliştirilir.

## Kalite çıtası ("bitti" ne demek?)
Bir özellik ancak şu durumda bitmiştir: gerçek telefonda test edildi, performans bütçesini aşmıyor,
karar günlüğünde ve belgelerde güncel.
