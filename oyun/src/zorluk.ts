import { ayar } from './ayarlar';
import type { Zorluk } from './kayit';

// Adım 7.8 (Karar #60): üç zorluk (#27): Hikâye · Dengeli · Zorlu; oyun sırasında değiştirilebilir.
// Değişen (4.3): sana gelen ve senin verdiğin hasar, aynı anda saldıran sayısı, uyarı süresi,
// savuşturma penceresi, şüphelenme hızı. Uyarı her seviyede var (#35).
// Aynı anda en çok 2 saldıran kesin kuralı (E.3, #28) her seviyede geçerli: Zorlu da 2 (denetim kararı).
// İlk açılışta sorulur (A); seçim tarayıcıda saklanır.

export interface ZorlukDegeri {
  ad: string;
  aciklama: string;
  hasarAl: number;
  hasarVer: number;
  saldiran: number;
  uyariSure: number;
  savusturPencere: number;
  supheHiz: number;
}

export const ZORLUKLAR: Record<Zorluk, ZorlukDegeri> = {
  hikaye: { ad: 'Hikâye', aciklama: 'Destanı yaşamak için. Düşmanlar daha az vurur, uyarılar daha uzun.', hasarAl: 0.5, hasarVer: 1.5, saldiran: 1, uyariSure: 0.95, savusturPencere: 0.35, supheHiz: 0.6 },
  dengeli: { ad: 'Dengeli', aciklama: 'Önerilen. Savaş da hikâye de dengeli.', hasarAl: 1, hasarVer: 1, saldiran: 2, uyariSure: 0.7, savusturPencere: 0.25, supheHiz: 1 },
  zorlu: { ad: 'Zorlu', aciklama: 'Usta savaşçılar için. Düşmanlar sert vurur, uyarılar kısa.', hasarAl: 1.4, hasarVer: 1, saldiran: 2, uyariSure: 0.6, savusturPencere: 0.2, supheHiz: 1.4 },
};

const ANAHTAR = 'kokcal.zorluk';

function oku(): Zorluk | null {
  try {
    const z = localStorage.getItem(ANAHTAR);
    return z === 'hikaye' || z === 'dengeli' || z === 'zorlu' ? z : null;
  } catch { return null; }
}

let secili: Zorluk | null = oku();
const dinleyiciler: ((z: Zorluk) => void)[] = [];

export const zorluk = {
  get adi(): Zorluk { return secili ?? 'dengeli'; },
  get deger(): ZorlukDegeri { return ZORLUKLAR[secili ?? 'dengeli']; },
  get secildi(): boolean { return secili !== null; },
  hasarAl(): number { return this.deger.hasarAl; },
  hasarVer(): number { return this.deger.hasarVer; },
  /** Seviyeyi uygular: ayar sürgülerindeki ilgili değerleri de koyar. */
  koy(z: Zorluk): void {
    secili = z;
    try { localStorage.setItem(ANAHTAR, z); } catch { /* saklanamazsa oturum boyunca */ }
    uygula();
  },
  dinle(f: (z: Zorluk) => void): void { dinleyiciler.push(f); f(this.adi); },
  /** Kart 23: seçili zorluğun değerlerini sürgülere yeniden koyar (İnce ayarları sıfırla'dan sonra). */
  uygula(): void { uygula(); },
  satir(): string { const d = this.deger; return `Zorluk: ${d.ad}${secili ? '' : ' (seçilmedi)'} · hasar al ×${d.hasarAl} ver ×${d.hasarVer} · saldıran ${d.saldiran}`; },
};

function uygula(): void {
  const d = zorluk.deger;
  ayar.uyariSure = d.uyariSure;
  ayar.savusturPencere = d.savusturPencere;
  ayar.supheHiz = d.supheHiz;
  for (const f of dinleyiciler) f(zorluk.adi);
}
uygula();

/** İlk açılışta seçim ekranı: yalnız zorluk sorulur (Kart 23, #113: bölüm seçimi geliştirici panelinde). Seçilince kapanır. */
export function zorlukSor(): void {
  if (zorluk.secildi) return;
  const kutu = document.createElement('div');
  kutu.id = 'zorluk-sec';
  kutu.innerHTML = `<div class="zs-ic"><h2>Zorluk seç</h2>${(Object.keys(ZORLUKLAR) as Zorluk[]).map((z) =>
    `<button data-z="${z}"${z === 'dengeli' ? ' class="onerilen"' : ''}><b>${ZORLUKLAR[z].ad}</b><span>${ZORLUKLAR[z].aciklama}</span></button>`).join('')}
    <p>Sonra ⏸ menüsünden değiştirebilirsin.</p></div>`;
  kutu.addEventListener('pointerdown', (e) => e.stopPropagation());
  kutu.querySelectorAll<HTMLButtonElement>('button[data-z]').forEach((b) => b.addEventListener('click', () => {
    zorluk.koy(b.dataset.z as Zorluk);
    kutu.remove();
  }));
  document.body.appendChild(kutu);
}

/** Kart 23: oyuncu menüsünün Oyun sekmesinde zorluk seçimi (üç büyük düğme; seçili: altın çerçeve + ✓; altında açıklaması). */
export function zorlukSecici(): HTMLElement {
  const kap = document.createElement('div');
  kap.className = 'm-ayar m-zorluk';
  kap.innerHTML = '<div class="m-etiket"><span>Zorluk</span></div>';
  const sira = document.createElement('div');
  sira.className = 'm-secim';
  const aciklama = document.createElement('p');
  aciklama.className = 'm-aciklama';
  const dugmeler = (Object.keys(ZORLUKLAR) as Zorluk[]).map((z) => {
    const b = document.createElement('button');
    b.dataset.z = z;
    b.addEventListener('click', () => zorluk.koy(z));
    return { z, b };
  });
  sira.append(...dugmeler.map((x) => x.b));
  kap.append(sira, aciklama);
  zorluk.dinle((secilen) => {
    for (const { z, b } of dugmeler) {
      b.textContent = `${ZORLUKLAR[z].ad}${z === secilen ? ' ✓' : ''}`;
      b.classList.toggle('secili', z === secilen);
      b.setAttribute('aria-pressed', String(z === secilen));
    }
    aciklama.textContent = ZORLUKLAR[secilen].aciklama;
  });
  return kap;
}
