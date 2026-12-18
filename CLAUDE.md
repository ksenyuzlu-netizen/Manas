# Kökcal: oturum başı özeti (her oturumda kendiliğinden okunur; KISA tut)

Mobil hikâyeli aksiyon oyunu, Manas Destanı'na dayalı. Kullanıcı tek kişi, yalnız iPhone 16 Pro'su var, Türkçe konuşur.
Kodu Claude yazar: `oyun/` (Three.js + TypeScript + Vite), her push GitHub Pages'e çıkar.

## İş sayfasıysan (bir kartla açıldıysan): YALNIZ KARTI OKU (Kural F.14)
Aşağıdaki "Önce bunları oku" listesini ve başka belgeleri okuma. Kartta yazan kurallar, dosyalar ve belgeler yeter; kodu gerektiği kadar oku. Sohbet geçmişi, karar günlüğü, hikâye belgeleri okunmaz.

## Ana sayfaysan: önce bunları oku, gerisini GEREKİNCE
1. `YAPILACAKLAR.md`: şu an ne yapılıyor, sırada ne var (kısa pano)
2. `docs/00-DIZIN.md`: hangi bilgi hangi dosyada (bütün belgeleri baştan okuma!)
3. `docs/05-KESIN-KURALLAR.md`: çiğnenemez kurallar (her öneride kontrol)
4. `docs/06-EKIP.md`: ekip rolleri ve kimin neye baktığı

## Çalışma düzeni (Karar #54, #65)
- **İş denklemi (#65, Kural A.6):** uzman sor → uzman karar → yap → uzman denetim → uzman onayı → oyuna koy → dene → kullanıcıya sun. Uzmansız iş yok; onaysız şey kullanıcıya sunulmaz.
- Her adım: araştır → ekip görüşü (ilgili roller tek satır) → kısa öneri → kullanıcı onayı → yap → dene → belge + karar → push.
- Teknik ayrıntıları ekip karar verir ve tek satırla bildirir. Zevk, hikâye, kültür ve yön kullanıcıya sorulur.
- Kaynaksız öneri yok. Doğrulanamayan bilgi "doğrulanmadı" diye işaretlenir.
- Mesajlar kısa: önce özet, sade Türkçe.

## Kota (kullanıcının bütçesi az)
- Bütün belgeleri okuma; dizinden gereken dosyanın gereken bölümünü oku.
- Ayrı ajan (`.claude/agents/`) yalnız onay kapılarında ve büyük değişikliklerde çağrılır; günlük işte roller kontrol listesiyle uygulanır.
- Uzun çıktıları kısalt (`head`, `grep`), aynı dosyayı iki kez okuma.

## Git
- Dal: `claude/festive-fermi-exa8pe`. Her onaylı adımdan sonra commit + push, sonra Pages derlemesini kontrol et.
- Commit ve belgelerde model adı yazılmaz. Commit imzası yalnız `Co-Authored-By: Claude <noreply@anthropic.com>`; model adlı hazır imza kullanılmaz (#107). Depo herkese açık: kişisel bilgi yazılmaz.

## Deneme
- `cd oyun && npx tsc --noEmit && npm run build`
- Tarayıcı denemesi: Playwright, `--use-gl=swiftshader`, 874×402 (yatay iPhone). Dokunulan her şey **dokunmatik taklitle** denenir (`hasTouch: true, isMobile: true`, `tap`); fare tıklaması iPhone'daki hatayı göstermez. Geliştirmede `window.oyun` açık, üretimde yok.
