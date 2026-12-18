// Kart 23 (Karar #113): oyuncu menüsü. Sol üstteki ⏸ düğmesiyle açılır; açıkken oyun gerçekten durur
// (oyun saati donar, düşman ve patron zamanlayıcıları ilerlemez, ses askıda, joystick ve tuşlar bırakılır).
// Üç sekme: Oyun (zorluk, ses, yeni oyun) · Görüntü (sarsıntı, efekt, görüş açısı) · Kontrol (kamera).
// Geliştirici araçları burada değil: FPS kutusundan açılan geliştirici panelinde (gosterge.ts).
import { OYUNCU_AYARLARI, oyuncuSurgusu, varsayilanaDondur } from './ayarlar';
import { zorlukSecici } from './zorluk';
import { duraklat, surdur } from './oyunSaati';
import { sesAskiya, sesDevam } from './ses';
import type { Kontrol } from './kontrol';

type Sekme = 'oyun' | 'goruntu' | 'kontrol';
const SEKMELER: [Sekme, string][] = [['oyun', 'Oyun'], ['goruntu', 'Görüntü'], ['kontrol', 'Kontrol']];

export interface MenuBaglantisi {
  kontrol: Kontrol;
  /** Kayıt silinir, oyun baştan (zorluk ve ayarlar kalır). */
  yeniOyun: () => void;
  /** 'sürüm X · tarih' */
  surum: string;
  /** Açılış ve kapanışta (main.ts saatin birikmiş süresini boşa çeker). */
  degisti: (acik: boolean) => void;
}

export class Menu {
  acik = false;
  private kap: HTMLDivElement;
  private dugme: HTMLButtonElement;

  constructor(private b: MenuBaglantisi) {
    // ⏸ düğmesi #hud'un başında: sol üst, can çubuğunun solunda (4.6).
    this.dugme = document.createElement('button');
    this.dugme.id = 'menu-ac';
    this.dugme.setAttribute('aria-label', 'Duraklat ve menüyü aç');
    // ⏸ yazı tipine bağlı kalmasın diye iki çubuk olarak çizilir.
    this.dugme.innerHTML = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><rect x="4" y="3" width="4" height="14" rx="1" fill="#efe4cc"/><rect x="12" y="3" width="4" height="14" rx="1" fill="#efe4cc"/></svg>';
    // Joystick başparmağı basılıyken ikinci parmakla dokunuşta tarayıcı 'click' üretmeyebilir: parmak kalkınca da açılır.
    let basildi = false;
    this.dugme.addEventListener('pointerdown', () => { basildi = true; });
    this.dugme.addEventListener('pointerup', () => { if (basildi) this.ac(); basildi = false; });
    this.dugme.addEventListener('pointercancel', () => { basildi = false; });
    this.dugme.addEventListener('click', () => this.ac());
    const hud = document.getElementById('hud');
    if (hud) hud.insertBefore(this.dugme, hud.firstChild);
    else document.body.appendChild(this.dugme);

    this.kap = document.createElement('div');
    this.kap.id = 'menu';
    this.kap.hidden = true;
    this.kap.setAttribute('role', 'dialog');
    this.kap.setAttribute('aria-label', 'Duraklatıldı');
    this.kap.innerHTML = `
      <nav class="m-sekmeler">${SEKMELER.map(([s, ad]) => `<button data-sekme="${s}">${ad}</button>`).join('')}</nav>
      <div class="m-sag">
        <header class="m-bas"><h2>Duraklatıldı</h2><button id="devam">Devam ▶</button></header>
        <div class="m-icerik">
          <section data-icerik="oyun"></section>
          <section data-icerik="goruntu" hidden></section>
          <section data-icerik="kontrol" hidden></section>
        </div>
      </div>`;
    document.body.appendChild(this.kap);
    // Menüye dokunuş oyuna (joystick, kamera) geçmesin.
    this.kap.addEventListener('pointerdown', (e) => e.stopPropagation());

    const bolum = (s: Sekme) => this.kap.querySelector(`section[data-icerik="${s}"]`) as HTMLElement;
    // Oyun
    const oyun = bolum('oyun');
    oyun.append(zorlukSecici(), ...OYUNCU_AYARLARI.oyun.map((k) => oyuncuSurgusu(k)), this.yeniOyunDugmesi());
    const alt = document.createElement('p');
    alt.className = 'm-alt';
    alt.innerHTML = `<span>${b.surum.replace(/^sürüm/, 'Sürüm')}</span><span>Ayarlar kendiliğinden kaydedilir</span>`;
    oyun.append(alt);
    // Görüntü ve Kontrol
    for (const s of ['goruntu', 'kontrol'] as const) {
      const adlar = OYUNCU_AYARLARI[s];
      const sifir = document.createElement('button');
      sifir.className = 'm-sifir';
      sifir.textContent = 'Bu sekmeyi varsayılana döndür';
      sifir.addEventListener('click', () => varsayilanaDondur(adlar));
      bolum(s).append(...adlar.map((k) => oyuncuSurgusu(k)), sifir);
    }

    for (const d of this.kap.querySelectorAll<HTMLButtonElement>('.m-sekmeler button')) {
      d.addEventListener('click', () => this.sekme(d.dataset.sekme as Sekme));
    }
    (this.kap.querySelector('#devam') as HTMLButtonElement).addEventListener('click', () => this.kapat());
  }

  private yeniOyunDugmesi(): HTMLElement {
    const kutu = document.createElement('div');
    kutu.className = 'm-yeni';
    const d = document.createElement('button');
    d.id = 'yenioyun';
    d.textContent = 'Yeni oyun';
    const not = document.createElement('p');
    not.className = 'm-aciklama';
    not.textContent = 'Kayıt silinir, oyun baştan başlar. Zorluk ve ayarlar silinmez.';
    let bekleme: ReturnType<typeof setTimeout> | null = null;
    const geri = () => { if (bekleme) clearTimeout(bekleme); bekleme = null; d.textContent = 'Yeni oyun'; d.classList.remove('onay'); };
    d.addEventListener('click', () => {
      if (!bekleme) {
        d.textContent = 'Kayıt silinecek. Emin misin? Tekrar dokun';
        d.classList.add('onay');
        bekleme = setTimeout(geri, 4000);
        return;
      }
      geri();
      this.b.yeniOyun();
    });
    kutu.append(d, not);
    return kutu;
  }

  private sekme(s: Sekme): void {
    for (const d of this.kap.querySelectorAll<HTMLButtonElement>('.m-sekmeler button')) {
      const secili = d.dataset.sekme === s;
      d.classList.toggle('secili', secili);
      d.setAttribute('aria-selected', String(secili));
    }
    for (const b of this.kap.querySelectorAll<HTMLElement>('section[data-icerik]')) b.hidden = b.dataset.icerik !== s;
    (this.kap.querySelector('.m-icerik') as HTMLElement).scrollTop = 0;
  }

  ac(): void {
    if (this.acik) return;
    this.acik = true;
    duraklat('menu');
    this.b.kontrol.girdileriBirak();
    sesAskiya();
    this.b.degisti(true);
    this.sekme('oyun'); // her açılışta Oyun sekmesi
    this.kap.hidden = false;
  }

  kapat(): void {
    if (!this.acik) return;
    this.acik = false;
    sesDevam(); // Devam dokunuşunun içinde (iOS)
    this.b.kontrol.girdileriBirak();
    surdur('menu');
    this.b.degisti(false);
    this.kap.hidden = true;
  }
}
