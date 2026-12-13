import type { Savunma } from './savunma';
import type { Savas } from './savas';

// Adım 7.4a (Karar #48): üstte küçük can çubuğu ve kımız tulumu (4.6: "Can, Kut, kımız: üstte, küçük").
// Tuluma dokununca bir yudum içilir (5. tuş yok).
// 7.7a (Karar #58): canın altında Kut göstergesi; dolunca parlar, dokununca Kırk Çilten gelir.
/** Denetim: öğretici ipuçları yalnız ilk kez gösterilir (tarayıcıda saklanır). */
export function ilkKez(ad: string, f: () => void): void {
  const a = `kokcal.ipucu.${ad}`;
  try { if (localStorage.getItem(a)) return; localStorage.setItem(a, '1'); } catch { /* özel mod: her oturumda bir kez */ }
  f();
}

export class Hud {
  private canDolgu: HTMLDivElement;
  private tulum: HTMLButtonElement;
  private sayi: HTMLSpanElement;
  private sonCan = -1;
  private sonKimiz = -1;
  private kut: HTMLButtonElement;
  private kutDolgu: HTMLDivElement;
  private sonKut = -1;

  constructor(private savunma: Savunma, private savas: Savas, cagir: () => boolean) {
    const kutu = document.createElement('div');
    kutu.id = 'hud';
    kutu.innerHTML = `
      <div class="cubuklar"><div class="can"><div class="can-dolgu"></div></div>
      <button class="kut" aria-label="Kut: dolunca Kırk Çilten'i çağır"><div class="kut-cubuk"><div class="kut-dolgu"></div></div></button></div>
      <button class="tulum" aria-label="Kımız iç"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
        <path d="M9 2h6v3l2 2c2 2 3 4 3 7 0 4-3 8-8 8s-8-4-8-8c0-3 1-5 3-7l2-2z" fill="#e8dcc2" stroke="#6b4a2e" stroke-width="1.5"/>
        <path d="M6 14h12" stroke="#a8322a" stroke-width="2"/></svg><span class="sayi">3</span></button>`;
    document.body.appendChild(kutu);
    this.canDolgu = kutu.querySelector('.can-dolgu') as HTMLDivElement;
    this.tulum = kutu.querySelector('.tulum') as HTMLButtonElement;
    this.sayi = kutu.querySelector('.sayi') as HTMLSpanElement;
    this.kut = kutu.querySelector('.kut') as HTMLButtonElement;
    this.kutDolgu = kutu.querySelector('.kut-dolgu') as HTMLDivElement;
    this.kut.addEventListener('click', () => {
      if (!cagir()) {
        if (this.savas.kut < this.savas.kutEn) this.savunma.metin(`Kut dolmadı (%${Math.floor(this.savas.kut)})`, '#d9d2c3');
        this.kut.classList.add('red');
        setTimeout(() => this.kut.classList.remove('red'), 300);
      }
    });
    kutu.addEventListener('pointerdown', (e) => e.stopPropagation()); // oyuna geçmesin
    this.tulum.addEventListener('click', () => {
      if (!this.savunma.kimizIc()) {
        this.savunma.metin(this.savunma.kimiz <= 0 ? 'Kımız bitti' : 'Canın dolu', '#d9d2c3'); // denetim: nedenini söyle
        this.tulum.classList.add('red');
        setTimeout(() => this.tulum.classList.remove('red'), 300);
      }
    });
  }

  guncelle(): void {
    const c = Math.round(this.savunma.can);
    if (c !== this.sonCan) {
      this.sonCan = c;
      this.canDolgu.style.width = `${(c / this.savunma.canEn) * 100}%`;
      this.canDolgu.classList.toggle('az', c <= this.savunma.canEn * 0.3);
    }
    const k = Math.floor(this.savas.kut);
    if (k !== this.sonKut) {
      this.sonKut = k;
      this.kutDolgu.style.width = `${(k / this.savas.kutEn) * 100}%`;
      this.kut.classList.toggle('dolu', k >= this.savas.kutEn);
      if (k >= this.savas.kutEn) ilkKez('kut', () => this.savunma.metin('Kut doldu! Çubuğa dokun: Kırk Çilten gelir', '#dfeaff'));
    }
    if (this.savunma.kimiz !== this.sonKimiz) {
      this.sonKimiz = this.savunma.kimiz;
      this.sayi.textContent = String(this.sonKimiz);
      this.tulum.classList.toggle('bos', this.sonKimiz === 0);
    }
  }
}
