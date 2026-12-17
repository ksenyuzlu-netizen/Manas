// Kart 14 (U5, Karar #91): ortak şüphe düzeni. Gözcüde doğan şüphe ölçeği (4.3) ve baş üstü "?" / "!" işareti
// burada; gözcü, yağmacı ve kurt aynı parçayı kullanır. Gözcünün sayıları değişmedi (gozcu.ts kendi sabitlerini verir).
// Rüzgâr (kurt kokusu): bölüm başında sabit tek yön; efektler.ts rüzgâr tozu da bunu okur (tek kaynak).
import * as THREE from 'three';

/** Oyuncudan düşmanlara giden iz. gorunurluk: 1 açıkta yürüyüş; otta eğilince çok düşük. gizli: otta eğik. */
export interface OyuncuIzi { konum: THREE.Vector3; gorunurluk: number; kosuyor: boolean; can: number; gizli: boolean }

/** Şüphe eşikleri (gözcüyle aynı): 0,3 "?", 0,65 arıyor, 1 "!". */
export const SUPHE_ESIK = { supheli: 0.3, ariyor: 0.65 };

export interface DolmaAyar {
  yakin: number; // m: bu kadar yakında en hızlı dolar
  menzil: number; // m: görüşün dış sınırı
  dolma: { yakin: number; uzak: number }; // sn⁻¹ (× gorunurluk)
  duymaHiz: number; // sn⁻¹
  bosalma: number; // sn⁻¹
}

/**
 * Bir karelik şüphe değişimi (gözcünün 7.5b algı kuralı, aynen): görürse mesafeye göre dolar, görmeyip duyarsa sabit
 * dolar, ikisi de yoksa (ve boşalma açıksa) yavaşça boşalır. hizCarpan: zorluk sürgüsü (ayar.supheHiz).
 */
export function supheAdim(suphe: number, dt: number, a: DolmaAyar, o: { gordu: boolean; duydu: boolean; uzak: number; gorunurluk: number; bosalt: boolean; hizCarpan: number }): number {
  if (o.gordu) {
    const y = THREE.MathUtils.clamp((o.uzak - a.yakin) / Math.max(1, a.menzil - a.yakin), 0, 1);
    suphe += THREE.MathUtils.lerp(a.dolma.yakin, a.dolma.uzak, y) * o.gorunurluk * o.hizCarpan * dt;
  } else if (o.duydu) suphe += a.duymaHiz * o.hizCarpan * dt;
  else if (o.bosalt) suphe -= a.bosalma * dt;
  return THREE.MathUtils.clamp(suphe, 0, 1);
}

// ---------------------------------------------------------------- yağmacı ve kurt algısı (savaş tasarımcısı, Kart 14)
/** Yağmacı/kurt algı sayıları. Otta eğik oyuncu yalnız esik.gizli içinde fark edilir; koşarsa esik.kosarak. */
export interface AlgiAyar {
  acik: number; // m: açıktaki oyuncunun fark edildiği uzaklık (görüş + koşma sesi)
  gizli: number; // m: otta eğik (durur/yürür)
  kosarak: number; // m: otta koşarken
  dolmaAcik: number; // sn⁻¹
  dolmaOt: number; // sn⁻¹ (× gorunurluk; yakınlık payıyla)
  bosalma: number; // sn⁻¹
}
export const ALGI_YAGMACI: AlgiAyar = { acik: 10, gizli: 6, kosarak: 10, dolmaAcik: 3.5, dolmaOt: 1.2, bosalma: 0.25 };
export const ALGI_KURT: AlgiAyar = { acik: 9, gizli: 6, kosarak: 9, dolmaAcik: 3.5, dolmaOt: 1.2, bosalma: 0.2 };
/** Kurt kokusu: rüzgâr üstünde (koku kurda gidiyor) bu uzaklıkta, ot ve eğilme işe yaramaz. */
export const KOKU = { menzil: 14, dolma: 1.0, aciCarpan: 1 / Math.cos(Math.PI / 6) }; // ±30° tam etki

/** Fark ettikten sonra kaybetme, son görülen yerde arama, eve dönüş (savaş tasarımcısı). */
export const ARAMA = { kaybet: 2.5, sure: 4, hizi: { yagmaci: 1.6, kurt: 2.2 }, donus: { yagmaci: 1.4, kurt: 1.8 }, yenidenFark: 0.25 };

/** Rüzgârın estiği yön (birim, XZ). Bölüm başında sabit; ileride hava durumuna bağlanabilir. */
export const ruzgar = { x: Math.sin(-2.2), z: Math.cos(-2.2) };
/** Kart 17: bölüm kendi rüzgârını koyar (aci: estiği yön, atan2(x, z)). Deneme alanında çağrılmaz. */
export function ruzgarKoy(aci: number): void { ruzgar.x = Math.sin(aci); ruzgar.z = Math.cos(aci); }

/** 0..1: oyuncunun kokusu kurda ne kadar gidiyor (1: tam rüzgâr üstü ±30°, 0: yan ya da rüzgâr altı). */
export function kokuPayi(oyuncu: THREE.Vector3, kurt: THREE.Vector3): number {
  const dx = kurt.x - oyuncu.x, dz = kurt.z - oyuncu.z;
  const u = Math.hypot(dx, dz) || 1e-4;
  const cos = (dx * ruzgar.x + dz * ruzgar.z) / u;
  return THREE.MathUtils.clamp(cos * KOKU.aciCarpan, 0, 1);
}

/**
 * Oyuncuyu bu karede algılıyor mu ve şüphe ne hızla dolar. koku: 0..1 (yalnız kurt).
 * Eşik içindeyse dolar; otta eğikken yakınlaştıkça hızlanır (6 m'de ~0,1/sn, 1,5 m'de ~0,9/sn).
 */
export function algi(a: AlgiAyar, iz: OyuncuIzi, uzak: number, koku = 0): { algiliyor: boolean; hiz: number } {
  if (iz.can <= 0) return { algiliyor: false, hiz: 0 };
  let hiz = 0;
  const esik = !iz.gizli ? a.acik : iz.kosuyor ? a.kosarak : a.gizli;
  if (uzak <= esik) hiz = iz.gizli ? a.dolmaOt * Math.max(iz.gorunurluk, 1 - uzak / a.gizli) : a.dolmaAcik;
  // Yan rüzgârda (0 < koku < 1) açıktaki eşik 9 → 14 m arası büyür; otta eğikken koku 14·pay m'ye ulaşır (rüzgâr altında 0).
  if (koku > 0 && !iz.gizli && uzak <= a.acik + (KOKU.menzil - a.acik) * koku) hiz = Math.max(hiz, a.dolmaAcik);
  if (koku > 0 && iz.gizli && uzak <= KOKU.menzil * koku) hiz = Math.max(hiz, KOKU.dolma);
  return { algiliyor: hiz > 0, hiz };
}

// ---------------------------------------------------------------- "?" / "!" işareti (sinematograf, Kart 14)
/** Aynı anda en çok bu kadar işaret (E.3); "!" "?"ten, yakın uzaktan önce. */
const EN_COK = 3;
const UNLEM_SURE = 1.2; // sn; son 0,3 sn solar
const SOLMA = 0.3;
const istekler = new Map<SupheIsareti, number>();

export class SupheIsareti {
  readonly sprite: THREE.Sprite;
  private tuval: HTMLCanvasElement;
  private doku: THREE.CanvasTexture;
  private mat: THREE.SpriteMaterial;
  private sonCizim = '';
  private unlemT = Infinity;
  private soluk = 0;
  /** Son karede çizilen (deneme okur): '' | '?' | '!'. */
  gorunen = '';

  constructor(sahne: THREE.Scene, olcek: number, readonly yukseklik: number) {
    this.tuval = document.createElement('canvas');
    this.tuval.width = this.tuval.height = 128;
    this.doku = new THREE.CanvasTexture(this.tuval);
    this.doku.colorSpace = THREE.SRGBColorSpace;
    this.mat = new THREE.SpriteMaterial({ map: this.doku, depthTest: false, transparent: true });
    this.sprite = new THREE.Sprite(this.mat);
    this.sprite.renderOrder = 11;
    this.sprite.scale.setScalar(olcek);
    this.sprite.visible = false;
    sahne.add(this.sprite);
  }

  /** Yağmacı/kurt: fark ettiği an çağrılır; "!" 1,2 sn görünür. */
  unlem(): void { this.unlemT = 0; }
  /** Saldırı uyarısı başlayınca "!" hemen kapanır (beyaz/kırmızı uyarı öncelikli). */
  kapat(): void { this.unlemT = Infinity; }

  /**
   * Her kare. suphe 0..1; alarm: sürekli "!" (gözcü). uzak: oyuncuya uzaklık (öncelik için).
   * Dönüş: işaret görünüyor mu.
   */
  guncelle(dt: number, p: THREE.Vector3, suphe: number, alarm: boolean, uzak: number, sakla = false): boolean {
    this.unlemT += dt;
    const unlem = alarm || this.unlemT < UNLEM_SURE;
    const ister = !sakla && (unlem || suphe > 0.02);
    if (ister) istekler.set(this, (unlem ? 0 : 1000) + uzak); else istekler.delete(this);
    let sira = 0;
    if (ister) { const ben = istekler.get(this)!; for (const [o, v] of istekler) if (o !== this && (v < ben || (v === ben && o.sprite.id < this.sprite.id))) sira++; }
    const goster = ister && sira < EN_COK;
    // "?" sıfırlanınca 0,3 sn'de söner (ani kaybolmasın).
    if (goster) this.soluk = 1;
    else this.soluk = Math.max(0, this.soluk - dt / SOLMA);
    const gorunur = goster || (this.soluk > 0 && this.gorunen !== '' && !sakla);
    this.sprite.visible = gorunur;
    if (!gorunur) { this.gorunen = ''; return false; }
    this.sprite.position.set(p.x, this.yukseklik + p.y, p.z); // Kart 18: yerden ölçülür (deneme alanında p.y = 0)
    const kalan = UNLEM_SURE - this.unlemT;
    this.mat.opacity = !goster ? this.soluk : unlem && !alarm && kalan < SOLMA ? Math.max(0, kalan / SOLMA) : 1;
    if (goster) this.ciz(unlem, suphe);
    return true;
  }

  private ciz(unlem: boolean, suphe: number): void {
    this.gorunen = unlem ? '!' : '?';
    const anahtar = `${unlem ? '!' : '?'}${Math.round(suphe * 24)}`;
    if (anahtar === this.sonCizim) return;
    this.sonCizim = anahtar;
    const c = this.tuval.getContext('2d')!;
    c.clearRect(0, 0, 128, 128);
    c.fillStyle = 'rgba(20,16,12,0.65)';
    c.beginPath();
    c.arc(64, 64, 54, 0, Math.PI * 2);
    c.fill();
    const renk = unlem ? '#ff8a1a' : '#f2c85b';
    c.strokeStyle = renk;
    c.lineWidth = 12;
    c.beginPath();
    c.arc(64, 64, 48, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (unlem ? 1 : suphe));
    c.stroke();
    c.fillStyle = suphe >= SUPHE_ESIK.supheli || unlem ? renk : '#efe4cc';
    c.font = '700 70px system-ui,sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(unlem ? '!' : '?', 64, 68);
    this.doku.needsUpdate = true;
  }
}
