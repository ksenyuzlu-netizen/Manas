import * as THREE from 'three';

// 4.7 (Karar #32): ekran dışından gelen saldırı için kenarda ok. Renk ve şekil savuşturma kuralıyla aynı
// (Karar #35): beyaz ok + yuvarlak = savuşturulabilir; kırmızı ok + sivri yıldız = kaç.
// 7.7b: ekran dışından gelen saldırı uyarısını Almambet okur ve "Arkanda!/Solunda!/Sağında!" diye bağırır.

/** beyaz/kırmızı: saldırı uyarısı (Karar #35); şüpheli/alarm: gözcü (7.5b, Karar #50). */
export type UyariTuru = boolean | 'supheli' | 'alarm';
interface Bildirim { konum: THREE.Vector3; tur: UyariTuru; ilerleme: number }
const TUR_ADI = (t: UyariTuru): string => (t === true ? 'kirmizi' : t === false ? 'beyaz' : t);
const ISARET: Record<string, string> = { beyaz: '●', kirmizi: '✶', supheli: '?', alarm: '!' };

const KENAR = 46; // px: okun ekran kenarından uzaklığı
const TUS_GEN = 240; // px: sağ alttaki tuş alanı (denetim: Güç ve Kaçın'a binmesin)
const TUS_YUK = 240;
const GORUNUR_PAY = 0.85; // NDC: bu kadar içerideyse ekranda sayılır, ok çıkmaz

export class UyariOklari {
  private bildirimler: Bildirim[] = [];
  private havuz: HTMLDivElement[] = [];
  private kutu: HTMLDivElement;
  private gecici = new THREE.Vector3();
  private gecici2 = new THREE.Vector3();
  private gecici3 = new THREE.Vector3();
  /** 7.7b: son karede ekran dışından gelen saldırı uyarısının yönü (Almambet okur). */
  ekranDisi: 'Arkanda' | 'Solunda' | 'Sağında' | null = null;

  constructor() {
    this.kutu = document.createElement('div');
    Object.assign(this.kutu.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '3' });
    document.body.appendChild(this.kutu);
  }

  /** Uyarı süresince her kare çağrılır. konum: saldıranın ayak noktası; ilerleme 0..1 (darbeye yaklaşma). */
  bildir(konum: THREE.Vector3, tur: UyariTuru, ilerleme: number): void {
    this.bildirimler.push({ konum, tur, ilerleme });
  }

  /** Kare sonunda: ekran dışındakiler için ok çizer, listeyi boşaltır. */
  ciz(kamera: THREE.Camera): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    let i = 0;
    this.ekranDisi = null;
    for (const b of this.bildirimler) {
      const p = this.gecici.set(b.konum.x, b.konum.y + 1.2, b.konum.z);
      const kam = this.gecici2.copy(p).applyMatrix4(kamera.matrixWorldInverse); // kamera uzayı: önü -z
      const ndc = this.gecici3.copy(p).project(kamera);
      const onde = kam.z < 0;
      if (onde && Math.abs(ndc.x) < GORUNUR_PAY && Math.abs(ndc.y) < GORUNUR_PAY) continue; // ekranda: ok gerekmez
      // Yön: kamera uzayındaki yatay/dikey; arkadaysa aşağı doğru (geride) eğilir.
      let dx = kam.x;
      let dy = kam.y;
      if (!onde) dy = Math.min(dy, -Math.abs(kam.z) * 0.6);
      const u = Math.hypot(dx, dy) || 1;
      dx /= u;
      dy /= u;
      const yx = w / 2 - KENAR;
      const yy = h / 2 - KENAR;
      const t = Math.min(yx / Math.max(Math.abs(dx), 1e-4), yy / Math.max(Math.abs(dy), 1e-4));
      let x = w / 2 + dx * t;
      let y = h / 2 - dy * t;
      // Sağ alttaki tuşların (Vuruş/Kaçın/Savuştur/Güç) üstüne binmesin: kenar boyunca tuş alanının dışına kaydır.
      if (x > w - TUS_GEN && y > h - TUS_YUK) {
        if (Math.abs(dx) * yy >= Math.abs(dy) * yx) y = h - TUS_YUK; // sağ kenardaysa yukarı
        else x = w - TUS_GEN; // alt kenardaysa sola
      }
      const aci = Math.atan2(-dy, dx); // ekranda (y aşağı)
      if (typeof b.tur === 'boolean' && this.ekranDisi !== 'Arkanda') this.ekranDisi = !onde ? 'Arkanda' : kam.x < 0 ? 'Solunda' : 'Sağında';
      const ok = this.ok(i++);
      ok.style.display = 'block';
      ok.style.transform = `translate(${x - 22}px,${y - 22}px) scale(${0.9 + 0.35 * b.ilerleme})`;
      const ic = ok.firstElementChild as HTMLDivElement;
      ic.style.transform = `rotate(${aci}rad)`;
      ok.dataset.tur = TUR_ADI(b.tur);
      (ok.lastElementChild as HTMLDivElement).textContent = ISARET[ok.dataset.tur];
    }
    for (; i < this.havuz.length; i++) this.havuz[i].style.display = 'none';
    this.bildirimler = [];
  }

  private ok(i: number): HTMLDivElement {
    if (this.havuz[i]) return this.havuz[i];
    const d = document.createElement('div');
    d.className = 'uyari-ok';
    d.innerHTML = '<div class="uyari-ok-ok"></div><div class="uyari-ok-isaret"></div>';
    this.kutu.appendChild(d);
    this.havuz[i] = d;
    return d;
  }
}

/** Tek ortak örnek: saldıranlar bildirir, main.ts kare sonunda çizer. */
export const uyariOklari = new UyariOklari();
