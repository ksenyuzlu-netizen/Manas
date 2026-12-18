// Adım 6.4: dokunmatik kontroller (Karar #42). Yerleşim 4.6'dan, kamera kuralları 4.7'den.
import { oyunZamani } from './oyunSaati';

export type Tus = 'vurus' | 'kacin' | 'savustur' | 'guc';

const JOYSTICK_ALANI = 0.45; // ekranın sol %45'i
const JOYSTICK_YARICAP = 60; // CSS piksel ≈ iPhone noktası
const OLU_BOLGE = 0.15; // yarıçapın %15'i
const KENAR_PAYI = 20; // iPhone kenar hareketleri için
const DOKUNUS_SURE = 250; // ms: bundan kısa ve kımıldamayan dokunuş = hedef seçme
const DOKUNUS_KAYMA = 12; // piksel

interface TusTanimi {
  ad: Tus;
  yazi: string;
  boyut: number;
  aci: number; // Vuruş'un merkezine göre, derece (0 = sağ, 90 = yukarı)
  uzaklik: number;
}
// Vuruş sağ altta; diğerleri onun çevresinde bir yay üzerinde (4.6).
const TUSLAR: TusTanimi[] = [
  { ad: 'vurus', yazi: 'Vuruş', boyut: 80, aci: 0, uzaklik: 0 },
  { ad: 'kacin', yazi: 'Kaçın', boyut: 56, aci: 185, uzaklik: 100 },
  { ad: 'savustur', yazi: 'Savuştur', boyut: 56, aci: 135, uzaklik: 104 },
  { ad: 'guc', yazi: 'Güç', boyut: 56, aci: 90, uzaklik: 100 },
];

export class Kontrol {
  /** Joystick yönü: x sağ, y ileri; uzunluk 0..1. */
  readonly hareket = { x: 0, y: 0 };
  /** Son kareden beri kameranın sürüklenme miktarı (piksel). */
  readonly kameraSurukle = { x: 0, y: 0 };
  /** Kameranın en son elle oynandığı an. */
  kameraSonDokunus = -Infinity;
  /** Bu kare basılan tuşlar ve basıldıkları an (event.timeStamp, gerçek saat; okurken oyun saatine çevrilir). */
  private basilan = new Map<Tus, number>();
  /** Bu kare bırakılan tuşlar ve bırakıldıkları an. */
  private birakilan = new Map<Tus, number>();
  /** Şu an basılı tutulan tuşlar ve basılma anları. */
  private basiliTus = new Map<Tus, number>();

  private joyId: number | null = null;
  private joyMerkez = { x: 0, y: 0 };
  private kamId: number | null = null;
  private kamSon = { x: 0, y: 0 };
  /** Kısa dokunuş (hedef seçmek için, 4.6): başlangıç yeri ve anı. */
  private dokunusBasi = new Map<number, { x: number; y: number; an: number }>();
  private dokunus: { x: number; y: number }[] = [];

  private taban: HTMLDivElement;
  private topuz: HTMLDivElement;

  constructor() {
    const katman = document.createElement('div');
    katman.id = 'kontroller';
    this.taban = document.createElement('div');
    this.taban.className = 'joy-taban';
    this.topuz = document.createElement('div');
    this.topuz.className = 'joy-topuz';
    this.taban.appendChild(this.topuz);
    this.taban.hidden = true;
    katman.appendChild(this.taban);

    const tuslar = document.createElement('div');
    tuslar.className = 'tuslar';
    for (const t of TUSLAR) {
      const d = document.createElement('div');
      d.className = `tus tus-${t.ad}`;
      d.textContent = t.yazi;
      const r = (t.aci * Math.PI) / 180;
      d.style.width = d.style.height = `${t.boyut}px`;
      // Konum: Vuruş'un merkezinden (sağ alt köşe noktası) uzaklık.
      d.style.right = `${-Math.cos(r) * t.uzaklik - t.boyut / 2}px`;
      d.style.bottom = `${Math.sin(r) * t.uzaklik - t.boyut / 2}px`;
      d.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        d.setPointerCapture(e.pointerId);
        d.classList.add('basili');
        this.basilan.set(t.ad, e.timeStamp);
        this.basiliTus.set(t.ad, e.timeStamp);
      });
      const birak = (e: PointerEvent) => {
        d.classList.remove('basili');
        if (this.basiliTus.delete(t.ad)) this.birakilan.set(t.ad, e.timeStamp);
      };
      d.addEventListener('pointerup', birak);
      d.addEventListener('pointercancel', birak); // iPhone dokunuşu kendine aldı = parmak kalktı
      tuslar.appendChild(d);
    }
    katman.appendChild(tuslar);
    document.body.appendChild(katman);

    katman.addEventListener('pointerdown', (e) => this.basla(e));
    katman.addEventListener('pointermove', (e) => this.hareketEt(e));
    katman.addEventListener('pointerup', (e) => this.bitir(e));
    katman.addEventListener('pointercancel', (e) => this.bitir(e));

    this.sayfaHareketleriniKapat();

    // Kart 18: ara sahne katmanı. Açıkken bütün ekranı örter (oyun tuşları ve joystick dokunuş almaz); dokununca atlanır.
    this.araKatman = document.createElement('div');
    this.araKatman.id = 'arasahne';
    Object.assign(this.araKatman.style, { position: 'fixed', inset: '0', zIndex: '50', display: 'none', touchAction: 'none' });
    this.araKatman.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.atla = true; });
    document.body.appendChild(this.araKatman);
  }

  private araKatman: HTMLDivElement;
  /** Kart 18: ara sahnedeyken ekrana dokunuldu (bölüm okur ve sıfırlar). */
  atla = false;

  /** Kart 18: ara sahne başlar: denetim kapanır (joystick ve tuşlar bırakılır), dokunuş atlama olur. */
  araSahneAc(): void {
    this.atla = false;
    this.girdileriBirak();
    this.araKatman.style.display = 'block';
    const k = document.getElementById('kontroller');
    if (k) k.style.visibility = 'hidden';
  }

  /** Kart 23: joystick ve basılı tuşlar bırakılır (ara sahne, oyuncu menüsü). */
  girdileriBirak(): void {
    this.hareket.x = this.hareket.y = 0;
    this.joyId = this.kamId = null;
    this.taban.hidden = true;
    this.basilan.clear();
    this.birakilan.clear();
    this.basiliTus.clear();
    this.dokunusBasi.clear();
    this.dokunus = [];
    this.kameraSurukle.x = this.kameraSurukle.y = 0;
    for (const t of document.querySelectorAll('.tus.basili')) t.classList.remove('basili');
  }

  araSahneKapat(): void {
    this.atla = false;
    this.araKatman.style.display = 'none';
    const k = document.getElementById('kontroller');
    if (k) k.style.visibility = '';
  }

  private basla(e: PointerEvent): void {
    const w = window.innerWidth;
    if (e.clientX < KENAR_PAYI || e.clientX > w - KENAR_PAYI) return;
    this.dokunusBasi.set(e.pointerId, { x: e.clientX, y: e.clientY, an: e.timeStamp });
    const katman = e.currentTarget as HTMLElement;
    if (e.clientX < w * JOYSTICK_ALANI && this.joyId === null) {
      this.joyId = e.pointerId;
      this.joyMerkez = { x: e.clientX, y: e.clientY };
      this.taban.style.left = `${e.clientX - JOYSTICK_YARICAP}px`;
      this.taban.style.top = `${e.clientY - JOYSTICK_YARICAP}px`;
      this.topuz.style.transform = 'translate(0px,0px)';
      this.taban.hidden = false;
      katman.setPointerCapture(e.pointerId);
    } else if (e.clientX >= w * JOYSTICK_ALANI && this.kamId === null) {
      this.kamId = e.pointerId;
      this.kamSon = { x: e.clientX, y: e.clientY };
      this.kameraSonDokunus = performance.now();
      katman.setPointerCapture(e.pointerId);
    }
  }

  private hareketEt(e: PointerEvent): void {
    if (e.pointerId === this.joyId) {
      let dx = e.clientX - this.joyMerkez.x;
      let dy = e.clientY - this.joyMerkez.y;
      const uzun = Math.hypot(dx, dy);
      if (uzun > JOYSTICK_YARICAP) {
        dx = (dx / uzun) * JOYSTICK_YARICAP;
        dy = (dy / uzun) * JOYSTICK_YARICAP;
      }
      this.topuz.style.transform = `translate(${dx}px,${dy}px)`;
      // Ölçekli dairesel ölü bölge: sınırdan sonra 0'dan yumuşakça başlar.
      const oran = Math.min(uzun, JOYSTICK_YARICAP) / JOYSTICK_YARICAP;
      const guc = oran <= OLU_BOLGE ? 0 : (oran - OLU_BOLGE) / (1 - OLU_BOLGE);
      const yon = uzun > 0 ? { x: dx / Math.hypot(dx, dy), y: dy / Math.hypot(dx, dy) } : { x: 0, y: 0 };
      this.hareket.x = yon.x * guc;
      this.hareket.y = -yon.y * guc; // ekranda yukarı = ileri
    } else if (e.pointerId === this.kamId) {
      this.kameraSurukle.x += e.clientX - this.kamSon.x;
      this.kameraSurukle.y += e.clientY - this.kamSon.y;
      this.kamSon = { x: e.clientX, y: e.clientY };
      this.kameraSonDokunus = performance.now();
    }
  }

  private bitir(e: PointerEvent): void {
    const b = this.dokunusBasi.get(e.pointerId);
    this.dokunusBasi.delete(e.pointerId);
    if (b && e.type === 'pointerup' && e.timeStamp - b.an < DOKUNUS_SURE && Math.hypot(e.clientX - b.x, e.clientY - b.y) < DOKUNUS_KAYMA) {
      this.dokunus.push({ x: b.x, y: b.y });
    }
    if (e.pointerId === this.joyId) {
      this.joyId = null;
      this.hareket.x = this.hareket.y = 0;
      this.taban.hidden = true;
    } else if (e.pointerId === this.kamId) {
      this.kamId = null;
      this.kameraSonDokunus = performance.now();
    }
  }

  /** Bu kare basılan tuşları verir ve listeyi boşaltır. */
  basilanlar(): Map<Tus, number> {
    const m = this.basilan;
    this.basilan = new Map();
    for (const [t, an] of m) m.set(t, oyunZamani(an)); // Kart 23: oyun saatine çevrilir
    return m;
  }

  /** Bu kare bırakılan tuşları verir ve listeyi boşaltır. */
  birakilanlar(): Map<Tus, number> {
    const m = this.birakilan;
    this.birakilan = new Map();
    for (const [t, an] of m) m.set(t, oyunZamani(an));
    return m;
  }

  /** Bu kare ekrana yapılan kısa dokunuşlar (ekran koordinatı). */
  dokunuslar(): { x: number; y: number }[] {
    const d = this.dokunus;
    this.dokunus = [];
    return d;
  }

  /** Tuş basılıysa basılma anı (oyun saatinde), değilse null. */
  basiliMi(t: Tus): number | null {
    const an = this.basiliTus.get(t);
    return an === undefined ? null : oyunZamani(an);
  }

  kameraSurukleAl(): { x: number; y: number } {
    const s = { ...this.kameraSurukle };
    this.kameraSurukle.x = this.kameraSurukle.y = 0;
    return s;
  }

  private sayfaHareketleriniKapat(): void {
    // Kaydırma, yakınlaştırma, büyüteç kapalı; kenarlardaki iPhone hareketlerine dokunulmaz.
    // Gösterge paneli ve düğmeler normal çalışsın diye dışarıda bırakılır.
    document.addEventListener(
      'touchstart',
      (e) => {
        const hedef = e.target as Element | null;
        // Arayüz katmanları (dokunma = tıklama) burada listelenir; yeni bir ekran eklenince buraya da eklenmeli.
        if (hedef?.closest('#panel, #yeni, #bilgi, #hud, #zorluk-sec, #menu')) return;
        const t = e.touches[e.touches.length - 1];
        if (t && t.clientX > KENAR_PAYI && t.clientX < window.innerWidth - KENAR_PAYI) e.preventDefault();
      },
      { passive: false },
    );
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    document.addEventListener('dblclick', (e) => e.preventDefault());
  }
}
