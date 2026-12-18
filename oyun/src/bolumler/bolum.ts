import type * as THREE from 'three';
import type { Carpisma } from '../sahne';
import type { Oyuncu } from '../oyuncu';

/** Kart 17 (Karar #88): her bölüm kendi klasöründe (`bolumler/<N-ad>/`). */
export type BolumKimlik = 'deneme' | 'saribel';

export const BOLUM_ADLARI: Record<BolumKimlik, string> = { deneme: 'Deneme alanı', saribel: 'Sarı-Bel (yapımda)' };

export interface DusmanKurAraci {
  oyuncu: Oyuncu;
  sahne: THREE.Scene;
  carpismalar: Carpisma[];
  engeller: THREE.Object3D[];
  kamera: THREE.PerspectiveCamera;
}

export interface Bolum {
  kimlik: BolumKimlik;
  /** Oyuncu kurucusunda çağrılır: düşmanları kurar (deneme alanında bugünkü sıra korunur: Math.random dizisi). */
  dusmanKur(a: DusmanKurAraci): void;
  /** Düşünce ya da "Yeni oyun"da doğulan yer (son kayıt noktası). */
  dogusYeri(): { x: number; z: number; yon: number };
  /** Her kare (oyuncu güncellemesinin içinde, düşmanlardan sonra): parça yükleme, kayıt noktası, uyanma kapıları. */
  guncelle?(dt: number, o: Oyuncu): void;
  /** Panel satırı. */
  satir?(): string;
  /** Düşünce: bu düşman (ya da sürü) dirilsin mi (kayıt noktasının arkasında kalan ölüler dirilmez). Yoksa hep dirilir. */
  diril?(d: { canli: boolean } | { kurtlar: { canli: boolean }[] }): boolean;
  /** Yeniden başlarken bölümün kendi durumu (uyku kapıları). */
  sifirla?(): void;
  /** Kart 19: patron dövüşünde düşünce doğulan yer (Sarı-Bel: K3). Yoksa deneme alanındaki sabit giriş. */
  patronGirisi?(): { x: number; z: number; yon: number };
  /** Kart 19 (sinematograf): bölümün kendi patron kamerası (Sarı-Bel arenası). */
  readonly patronKamera?: { uzak: number; yakinUzak: number; egim: number; k: number; ust: number; boy: number };
  /** Kart 19 (sinematograf, Kart 18 küçüğü): keşif kamera uzaklığı çarpanı ve omuz kayması (sırtta yakın). */
  kesifKadraj?(): { uzakCarpan: number; omuz: number } | null;
  /** Kart 18: ara sahne (etkinken düşmanlar donar, oyuncu denetimi kapalı; kamera ara sahnenin). */
  araSahne?: { readonly etkin: boolean; guncelle(dt: number, kamera: THREE.PerspectiveCamera, o: Oyuncu): void };
}

const ANAHTAR = 'kokcal.bolum';

/** Açılışta etkin bölüm: adres (?bolum=saribel) önce, sonra tarayıcıda saklanan seçim; yoksa deneme alanı. */
export function bolumSec(): BolumKimlik {
  const a = new URLSearchParams(location.search).get('bolum');
  if (a === 'deneme' || a === 'saribel') return a;
  try {
    const k = localStorage.getItem(ANAHTAR);
    if (k === 'deneme' || k === 'saribel') return k;
  } catch { /* saklanamıyorsa varsayılan */ }
  return 'deneme';
}

/** Bölüm değiştirir: seçimi saklar ve sayfayı o bölümle yeniden açar (bir anda tek bölüm yüklü). */
export function bolumeGec(b: BolumKimlik): void {
  try { localStorage.setItem(ANAHTAR, b); } catch { /* adres yeter */ }
  const u = new URL(location.href);
  u.searchParams.set('bolum', b);
  location.href = u.toString();
}
