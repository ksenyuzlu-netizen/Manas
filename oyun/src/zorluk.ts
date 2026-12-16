import { ayar } from './ayarlar';
import type { Zorluk } from './kayit';
import { BOLUM_ADLARI, bolumeGec, type BolumKimlik } from './bolumler/bolum';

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

/** İlk açılışta seçim ekranı. Seçilince kapanır. */
export function zorlukSor(bolum: BolumKimlik = 'deneme'): void {
  if (zorluk.secildi) return;
  const kutu = document.createElement('div');
  kutu.id = 'zorluk-sec';
  // Kart 17: zorluk sorusunun yanında bölüm seçimi; dokununca o bölümle yeniden açılır (zorluk sorusu yine gelir).
  const bolumler = (Object.keys(BOLUM_ADLARI) as BolumKimlik[]).map((b) =>
    `<button class="zs-bolum" data-bolum="${b}" style="display:inline-block;padding:6px 10px;margin-left:6px;font-size:13px${b === bolum ? ';border-color:#c9a24a' : ''}">${BOLUM_ADLARI[b]}${b === bolum ? ' ✓' : ''}</button>`).join('');
  kutu.innerHTML = `<div class="zs-ic"><div class="zs-bolumler" style="font-size:13px;text-align:center">Bölüm: ${bolumler}</div><h2>Zorluk seç</h2>${(Object.keys(ZORLUKLAR) as Zorluk[]).map((z) =>
    `<button data-z="${z}"${z === 'dengeli' ? ' class="onerilen"' : ''}><b>${ZORLUKLAR[z].ad}</b><span>${ZORLUKLAR[z].aciklama}</span></button>`).join('')}
    <p>Sonra ayarlardan değiştirebilirsin.</p></div>`;
  kutu.addEventListener('pointerdown', (e) => e.stopPropagation());
  kutu.querySelectorAll<HTMLButtonElement>('button[data-bolum]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.bolum !== bolum) bolumeGec(b.dataset.bolum as BolumKimlik);
  }));
  kutu.querySelectorAll<HTMLButtonElement>('button[data-z]').forEach((b) => b.addEventListener('click', () => {
    zorluk.koy(b.dataset.z as Zorluk);
    kutu.remove();
  }));
  document.body.appendChild(kutu);
}

/** Panel için: üç düğme. */
export function zorlukBolumu(): HTMLElement {
  const bolum = document.createElement('details');
  bolum.open = true;
  bolum.innerHTML = '<summary>Zorluk (7.8)</summary>';
  const d = document.createElement('div');
  d.className = 'dugmeler';
  const dugmeler = (Object.keys(ZORLUKLAR) as Zorluk[]).map((z) => {
    const b = document.createElement('button');
    b.addEventListener('click', () => { zorluk.koy(z); yaz(); });
    return { z, b };
  });
  const yaz = () => { for (const { z, b } of dugmeler) b.textContent = `${ZORLUKLAR[z].ad}${zorluk.adi === z ? ' ✓' : ''}`; };
  yaz();
  d.append(...dugmeler.map((x) => x.b));
  bolum.append(d);
  return bolum;
}
