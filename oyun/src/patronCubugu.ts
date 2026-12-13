// 4.4: patron can çubuğu. Ekranın üstünde, adı ve aşamasıyla; aşama çizgileri (%66, %33 gibi).
export class PatronCubugu {
  private kutu: HTMLDivElement;
  private dolgu: HTMLDivElement;
  private yazi: HTMLDivElement;
  private sonMetin = '';

  constructor(cizgiler: number[] = [66, 33]) {
    this.kutu = document.createElement('div');
    Object.assign(this.kutu.style, {
      position: 'fixed', top: 'calc(env(safe-area-inset-top) + 44px)', left: '50%', transform: 'translateX(-50%)', width: '46vw', zIndex: '2',
      pointerEvents: 'none', display: 'none', font: '700 13px system-ui,sans-serif', color: '#efe4cc', textAlign: 'center',
      textShadow: '0 1px 2px #000',
    });
    this.yazi = document.createElement('div');
    const zemin = document.createElement('div');
    Object.assign(zemin.style, { position: 'relative', height: '9px', marginTop: '3px', background: 'rgba(0,0,0,.55)', border: '1px solid rgba(239,228,204,.5)', borderRadius: '2px' });
    this.dolgu = document.createElement('div');
    Object.assign(this.dolgu.style, { height: '100%', width: '100%', background: '#b8322a', transition: 'width .15s' });
    zemin.appendChild(this.dolgu);
    for (const o of cizgiler) {
      const c = document.createElement('div');
      Object.assign(c.style, { position: 'absolute', top: '-2px', bottom: '-2px', left: `${o}%`, width: '2px', background: 'rgba(239,228,204,.8)' });
      zemin.appendChild(c);
    }
    this.kutu.append(this.yazi, zemin);
    document.body.appendChild(this.kutu);
  }

  goster(acik: boolean, metin = '', oran = 1): void {
    this.kutu.style.display = acik ? 'block' : 'none';
    if (!acik) return;
    if (metin !== this.sonMetin) { this.yazi.textContent = metin; this.sonMetin = metin; }
    this.dolgu.style.width = `${Math.max(0, Math.min(1, oran)) * 100}%`;
  }
}
