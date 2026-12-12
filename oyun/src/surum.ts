// Sürüm kontrolü: GitHub Pages ve ana ekran uygulaması eski sayfayı önbellekte tutabiliyor.
// Oyun açılınca, arka plandan dönünce ve 5 dakikada bir sunucudaki sürümü önbelleksiz sorar.
export function surumKontrol(simdiki: string): void {
  if (import.meta.env.DEV) return;
  const serit = document.getElementById('yeni') as HTMLButtonElement;

  async function bak(): Promise<void> {
    try {
      const yanit = await fetch(`surum.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!yanit.ok) return;
      const veri = (await yanit.json()) as { surum?: string };
      if (veri.surum && veri.surum !== simdiki) {
        serit.dataset.surum = veri.surum;
        serit.hidden = false;
      }
    } catch {
      // Çevrimdışıysa sessizce geç.
    }
  }

  serit.addEventListener('click', () => {
    const adres = new URL(location.href);
    adres.searchParams.set('v', serit.dataset.surum ?? String(Date.now()));
    location.replace(adres.toString()); // yeni adres: tarayıcı sayfayı baştan indirir
  });
  setTimeout(bak, 3000);
  setInterval(bak, 5 * 60_000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void bak();
  });
}
