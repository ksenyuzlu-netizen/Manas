import type * as THREE from 'three';

/**
 * Kart 17 (plan §7), Kart 18: parça yükleme. Bir anda en çok 2 parça yüklü; yeni parça gelince en eski (şu ankinden en uzak)
 * parça sahneden çıkarılır ve geometri/dokusu bırakılır (dispose; iOS belleği, teknik sanatçı). Ortak kaynaklar
 * (userData.ortak: iki parçanın da kullandığı doku, ot/kaya geometrisi ve malzemesi) bırakılmaz.
 * Yükleme kayıt noktasının arkasında olur (K2, K3): geri dönen oyuncu yükleme görmez.
 * Kurulum adım adım: her karede bir adım (teknik sanatçı: tek karede değil); doğuşta hemen.
 */
export const EN_COK_PARCA = 2;

export interface ParcaKurulum { grup: THREE.Group; engeller: THREE.Object3D[]; pirilti: THREE.Object3D[]; adimlar: (() => void)[] }

export class ParcaYukleyici {
  private yuklu = new Map<number, ParcaKurulum | null>();
  /** Çıkarılan parçalar (deneme için). */
  readonly atilan: number[] = [];
  /** Kurulan parçalar (deneme için; yeniden kurulum dahil). */
  readonly kurulan: number[] = [];
  private kuyruk: (() => void)[] = [];

  /**
   * kur: parça sahnesini kurar (yoksa null: içerik yok, ör. Parça 3 Kart 19'da); sahne ve engeller: eklendiği yer;
   * kurulunca: pırıltı ve düşman gibi parça işlerini bölüm yapar.
   */
  constructor(
    private kur: (no: number) => ParcaKurulum | null = () => null,
    private sahne: THREE.Object3D | null = null,
    private engeller: THREE.Object3D[] | null = null,
    private kurulunca: (no: number, k: ParcaKurulum | null) => void = () => {},
  ) {}

  yuklendi(no: number, hemen = false): void {
    if (this.yuklu.has(no)) { if (hemen) this.bitir(); return; }
    const k = this.kur(no);
    this.yuklu.set(no, k);
    this.kurulan.push(no);
    // Önce bölümün işi (pırıltı kaydı gibi son adımlar adimlar'a eklenebilsin), sonra kuyruk (teknik sanatçı bulgusu).
    this.kurulunca(no, k);
    if (k) {
      this.sahne?.add(k.grup);
      this.kuyruk.push(...k.adimlar, () => { this.engeller?.push(...k.engeller); });
    }
    if (hemen) this.bitir();
    while (this.yuklu.size > EN_COK_PARCA) {
      const en = [...this.yuklu.keys()].filter((x) => x !== no).sort((a, b) => Math.abs(b - no) - Math.abs(a - no))[0];
      this.at(en);
    }
  }

  /** Her kare: bekleyen kurulum adımlarından birini yapar. */
  adim(): void { this.kuyruk.shift()?.(); }
  /** Bekleyen bütün adımları hemen yapar (doğuşta). */
  bitir(): void { while (this.kuyruk.length) this.kuyruk.shift()!(); }
  get bekleyen(): number { return this.kuyruk.length; }

  yukluMu(no: number): boolean { return this.yuklu.has(no); }
  get sayi(): number { return this.yuklu.size; }

  at(no: number): void {
    if (!this.yuklu.has(no)) return;
    this.bitir(); // yarım kurulum kalmasın
    const k = this.yuklu.get(no);
    this.yuklu.delete(no);
    this.atilan.push(no);
    if (!k) return;
    if (this.engeller) for (const e of k.engeller) { const i = this.engeller.indexOf(e); if (i >= 0) this.engeller.splice(i, 1); }
    k.grup.removeFromParent();
    k.grup.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      if (!m.geometry.userData.ortak) m.geometry.dispose();
      if ((m as unknown as THREE.InstancedMesh).isInstancedMesh) (m as unknown as THREE.InstancedMesh).dispose();
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        if (mat.userData.ortak) continue;
        for (const v of Object.values(mat)) if (v && typeof v === 'object' && 'isTexture' in v && !(v as THREE.Texture).userData.ortak) (v as THREE.Texture).dispose();
        mat.dispose();
      }
    });
  }

  satir(): string { return [...this.yuklu.keys()].sort().join('+'); }
}
