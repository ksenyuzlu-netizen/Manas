import type * as THREE from 'three';

/**
 * Kart 17 (plan §7): parça yükleme. Bir anda en çok 2 parça yüklü; yeni parça gelince en eski (şu ankinden en uzak)
 * parça sahneden çıkarılır ve geometri/dokusu bırakılır (dispose; iOS belleği, teknik sanatçı).
 * Yükleme kayıt noktasının arkasında olur (K2, K3): geri dönen oyuncu yükleme görmez.
 * Bu kartta Parça 2 içeriği yok ("Parça 2 yapımda", Kart 18).
 */
export const EN_COK_PARCA = 2;

export class ParcaYukleyici {
  private yuklu = new Map<number, THREE.Object3D | null>();
  /** Çıkarılan parçalar (deneme için). */
  readonly atilan: number[] = [];

  yuklendi(no: number, grup: THREE.Object3D | null = null): void {
    if (this.yuklu.has(no)) return;
    this.yuklu.set(no, grup);
    while (this.yuklu.size > EN_COK_PARCA) {
      const en = [...this.yuklu.keys()].filter((k) => k !== no).sort((a, b) => Math.abs(b - no) - Math.abs(a - no))[0];
      this.at(en);
    }
  }

  yukluMu(no: number): boolean { return this.yuklu.has(no); }
  get sayi(): number { return this.yuklu.size; }

  private at(no: number): void {
    const g = this.yuklu.get(no);
    this.yuklu.delete(no);
    this.atilan.push(no);
    if (!g) return;
    g.removeFromParent();
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        for (const v of Object.values(mat)) if (v && typeof v === 'object' && 'isTexture' in v) (v as THREE.Texture).dispose();
        mat.dispose();
      }
    });
  }

  satir(): string { return [...this.yuklu.keys()].sort().join('+'); }
}
