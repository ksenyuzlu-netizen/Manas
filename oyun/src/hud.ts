import { oyunSaati } from './oyunSaati';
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

  constructor(private savunma: Savunma, private savas: Savas, cagir: () => boolean, private kilitli: () => boolean = () => false) {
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
        if (this.kilitli()) this.savunma.metin('Kırk Çilten henüz gelmedi', '#d9d2c3'); // Kart 19: Sarı-Bel sonunda verilir
        else if (this.savas.kut < this.savas.kutEn) this.savunma.metin(`Kut dolmadı (%${Math.floor(this.savas.kut)})`, '#d9d2c3');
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
      if (k >= this.savas.kutEn && !this.kilitli()) ilkKez('kut', () => this.savunma.metin('Kut doldu! Çubuğa dokun: Kırk Çilten gelir', '#dfeaff'));
    }
    this.kut.classList.toggle('kilitli', this.kilitli());
    this.kut.style.opacity = this.kilitli() ? '0.45' : '';
    this.yerYazisiGuncelle();
    if (this.savunma.kimiz !== this.sonKimiz) {
      this.sonKimiz = this.savunma.kimiz;
      this.sayi.textContent = String(this.sonKimiz);
      this.tulum.classList.toggle('bos', this.sonKimiz === 0);
    }
  }

  /**
   * Kart 19 (sinematograf, Kart 18 küçüğü "yazı kontrastı düşük"): bölüm yer/kayıt yazısı ayrı şeritte: koyu yarı saydam
   * zemin rgba(26,22,18,0.62), yazı #f3e9d2, 18 px, üst ortada ekranın %18'i; 0,4 sn girer, 3 sn kalır, 0,6 sn çıkar.
   */
  private yer: HTMLDivElement | null = null;
  private yerSure = 0;
  private yerSon = 0;
  yerYazisi(metin: string): void {
    if (!this.yer) {
      const d = document.createElement('div');
      d.id = 'yer-yazisi';
      Object.assign(d.style, {
        position: 'fixed', left: '50%', top: '18%', transform: 'translateX(-50%)', pointerEvents: 'none', zIndex: '2',
        background: 'rgba(26,22,18,0.62)', color: '#f3e9d2', font: '600 18px system-ui,sans-serif', padding: '6px 14px',
        borderRadius: '4px', textShadow: '0 1px 1px #000', whiteSpace: 'nowrap', opacity: '0', transition: 'opacity .4s',
      });
      document.body.appendChild(d);
      this.yer = d;
    }
    this.yer.textContent = metin;
    this.yer.style.transition = 'opacity .4s';
    this.yer.style.opacity = '1';
    this.yerSure = 3.4;
    this.yerSon = oyunSaati();
  }
  /** Deneme için: şu an görünen yer yazısı. */
  get yerMetni(): string { return this.yer && this.yerSure > 0 ? this.yer.textContent ?? '' : ''; }
  private yerYazisiGuncelle(): void {
    if (!this.yer || this.yerSure <= 0) return;
    const simdi = oyunSaati();
    this.yerSure -= (simdi - this.yerSon) / 1000;
    this.yerSon = simdi;
    if (this.yerSure <= 0) { this.yer.style.transition = 'opacity .6s'; this.yer.style.opacity = '0'; }
  }
}
