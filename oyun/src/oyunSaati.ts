// Kart 23: oyun saati. Oyun mantığının bütün zamanlayıcıları (düşman kurma, savunma, saldırı, hak) bu saati okur.
// Oyun saati = performance.now() − toplam duraklama. Duraklatılmışken (oyuncu menüsü açık, sayfa arka planda) donar;
// böylece menüden ya da arka plandan dönünce bekleyen bir darbe kendiliğinden inmez.
// Ölçüm (gosterge.ts) ve kamera dokunuş anı gerçek saatte kalır; olay damgaları (event.timeStamp) Kontrol'den
// okunurken oyunZamani() ile oyun saatine çevrilir.

/** Neden duraklatıldı: oyuncu menüsü ya da sayfanın arka plana geçmesi. İkisi birlikte olabilir. */
export type DuraklamaNedeni = 'menu' | 'arka';

const nedenler = new Set<DuraklamaNedeni>();
let toplam = 0; // biten duraklamaların toplamı (ms)
let durBas = 0; // süren duraklamanın başladığı gerçek an

/** Oyun saati (ms, performance.now() tabanında). Duraklatılmışken ilerlemez. */
export function oyunSaati(): number {
  return (nedenler.size ? durBas : performance.now()) - toplam;
}

/** Gerçek saatteki bir anı (ör. event.timeStamp) oyun saatine çevirir. Duraklama sırasındaki an, duraklamanın başına düşer. */
export function oyunZamani(gercek: number): number {
  return (nedenler.size ? Math.min(gercek, durBas) : gercek) - toplam;
}

export function duraklat(neden: DuraklamaNedeni): void {
  if (nedenler.has(neden)) return;
  if (!nedenler.size) durBas = performance.now();
  nedenler.add(neden);
}

export function surdur(neden: DuraklamaNedeni): void {
  if (!nedenler.delete(neden)) return;
  if (!nedenler.size) toplam += performance.now() - durBas;
}

/** Oyun duraklatılmış mı (herhangi bir nedenle). */
export function duraklatildi(): boolean {
  return nedenler.size > 0;
}

/** Oyuncu menüsü bayrağı (deneme okur). */
export function menuDuraklatti(): boolean {
  return nedenler.has('menu');
}
