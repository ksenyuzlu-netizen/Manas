import * as THREE from 'three';
import { BOLUM_ADLARI, bolumeGec, type BolumKimlik } from './bolumler/bolum';

// Adım 6.3: FPS ve performans göstergesi + yük testi (Karar #40).
// Sınırlar 5.4 stil kurallarında (Karar #41).
const SINIR = { cagri: 1000, ucgen: 750_000 }; // Karar #41: iPhone 16 Pro ölçümünün yarısı
const GRAFIK_SN = 60;
/** Kart 22: telefonda denenecek keskinlik (piksel oranı tavanı) seçenekleri; ilki bugünkü varsayılan. */
const KESKINLIKLER = [2, 1.5, 1] as const;

/** Kart 22: her saniyenin kaydı (bütün oturum; rapor özetler). */
interface SaniyeKaydi { fps: number; enKotuMs: number; bolum: string; parca: string; kayit: string }
/** Bir saniyede oyuncunun yeri (main.ts bağlar). */
export interface YerBilgisi { bolum: string; parca: string; kayit: string }

const sure = (sn: number) => `${Math.floor(sn / 60)}:${String(Math.floor(sn % 60)).padStart(2, '0')}`;
const sayi = (n: number, k = 0) => n.toLocaleString('tr-TR', { minimumFractionDigits: k, maximumFractionDigits: k });

/** Kart 23: geliştirici paneli sekmeleri (adları eski düğme yazılarını içermez). */
export type PanelSekmesi = 'sahne' | 'olcum' | 'ince';
const PANEL_SEKMELERI: [PanelSekmesi, string][] = [['sahne', 'Sahne'], ['olcum', 'Ölçüm'], ['ince', 'İnce ayar']];

type Durum = 'iyi' | 'sınırda' | 'aşıldı';
function durum(deger: number, sinir: number): Durum {
  if (deger <= sinir * 0.8) return 'iyi';
  if (deger <= sinir) return 'sınırda';
  return 'aşıldı';
}
const RENK: Record<Durum, string> = { iyi: '#7fd07f', sınırda: '#f2c85b', aşıldı: '#ff7a6b' };

interface ZamanSorgusu {
  ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number };
  gl: WebGL2RenderingContext;
  bekleyen: WebGLQuery | null;
  aktif: boolean;
}

export class Gosterge {
  private kutu: HTMLDivElement;
  private panel: HTMLDivElement;
  private yazi: HTMLPreElement;
  private ayrinti: HTMLPreElement;
  private ayrintiKutu: HTMLDetailsElement;
  private grafik: HTMLCanvasElement;
  private acik = false;
  private sekme: PanelSekmesi = 'sahne';

  private kareSayisi = 0;
  private pencereBasi = performance.now();
  private enKotu = 0;
  private sonKare = performance.now();
  private fps = 0;
  private kareMs = 0;
  private enKotuMs = 0;
  private gpuMs: number | null = null;
  private zaman: ZamanSorgusu | null = null;

  private dokunusMs: number[] = []; // dokunuş → karenin çizilmesi
  private saniyelik: number[] = []; // her saniyenin FPS'i (ısınma tahmini)
  private kayitlar: SaniyeKaydi[] = []; // Kart 22: bütün oturumun saniyeleri (yer bilgisiyle)
  private baslangic = performance.now();
  private ilkKareMs: number | null = null; // sayfa açılışından ilk çizilen kareye
  private keskinlik: number = KESKINLIKLER[0];
  private golge = true;

  private yuk = new THREE.Group();
  private ayriSayisi = 0;
  private agirUcgen = 0;
  private agirMesh: THREE.Mesh | null = null;
  private readonly ayriGeo = new THREE.IcosahedronGeometry(0.35, 2); // 320 üçgen
  private readonly yukMalzeme = new THREE.MeshStandardMaterial({ color: 0xa8322a, roughness: 0.8 });

  // Otomatik test: önce yalnızca ayrı nesne (çizim çağrısı), sonra yalnızca ağır model (üçgen).
  private test: {
    evre: 1 | 2;
    sn: number;
    olcum: number[];
    sonIyi: { yuk: number; cagri: number; ucgen: number } | null;
  } | null = null;
  private testSonuc: string[] = [];
  private etiketle: () => void = () => {};
  /** Kayıt satırı için main.ts bağlar. ("Yeni oyun" Kart 23'ten beri oyuncu menüsünde.) */
  kayitSatiri: () => string = () => 'kayıt yok';
  /** Başka adımların panele eklediği satırlar (rapora da girer). */
  ekSatirlar: () => string[] = () => [];
  /** Kart 22: her saniye oyuncunun bölümü, parçası ve son kayıt noktası (main.ts bağlar). */
  yerBilgisi: () => YerBilgisi = () => ({ bolum: '-', parca: '-', kayit: '-' });
  /** Kart 22: açılış satırı (model yükleme süresi; main.ts bağlar). */
  acilisBilgisi: () => string = () => 'modeller: ölçülmedi';
  /** Kart 22: gölge düğmesi (main.ts güneşin gölgesini açar/kapar). */
  golgeUygula: (acik: boolean) => void = () => {};

  constructor(
    private renderer: THREE.WebGLRenderer,
    private scene: THREE.Scene,
    private surum: string,
  ) {
    renderer.info.autoReset = false; // gölge geçişleri dahil karenin toplamı
    scene.add(this.yuk);
    this.zamanSorgusuKur();

    this.kutu = document.getElementById('bilgi') as HTMLDivElement;
    this.kutu.addEventListener('click', () => this.ac(!this.acik));
    this.kutu.style.cursor = 'pointer';

    this.panel = document.createElement('div');
    this.panel.id = 'panel';
    this.panel.hidden = true;
    // Kart 23: sabit başlık (Raporu kopyala her sekmede) + üç sekme. Panel her açılışta Sahne sekmesinde açılır.
    this.panel.innerHTML = `
      <div class="p-bas"><b>Geliştirici</b><button id="kopyala">Raporu kopyala</button><button id="pkapat" aria-label="Paneli kapat">✕</button></div>
      <textarea id="rapor" readonly hidden></textarea>
      <div class="p-sekmeler">${PANEL_SEKMELERI.map(([k, ad]) => `<button data-sekme="${k}">${ad}</button>`).join('')}</div>
      <section data-icerik="sahne"></section>
      <section data-icerik="olcum" hidden>
        <pre id="pyazi"></pre>
        <details id="payrinti"><summary>Ayrıntı</summary><pre id="payrintiyazi"></pre></details>
        <canvas id="pgrafik" width="360" height="70"></canvas>
        <div class="dugmeler" id="keskinlik">${KESKINLIKLER.map((k) => `<button data-keskinlik="${k}">Keskinlik ${sayi(k, k % 1 ? 1 : 0)}</button>`).join('')}</div>
        <div class="dugmeler"><button id="golge">Gölge: açık</button></div>
        <label>Ayrı nesne: <b id="ayriD">0</b>
          <input id="ayri" type="range" min="0" max="2000" step="50" value="0"></label>
        <label>Ağır model üçgeni: <b id="agirD">0</b>
          <input id="agir" type="range" min="0" max="2000000" step="50000" value="0"></label>
        <div class="dugmeler"><button id="otomatik">Otomatik test</button><button id="sifirla">Yükü sıfırla</button></div>
      </section>
      <section data-icerik="ince" hidden></section>`;
    document.body.appendChild(this.panel);
    this.yazi = this.panel.querySelector('#pyazi') as HTMLPreElement;
    this.ayrinti = this.panel.querySelector('#payrintiyazi') as HTMLPreElement;
    this.ayrintiKutu = this.panel.querySelector('#payrinti') as HTMLDetailsElement;
    this.ayrintiKutu.addEventListener('toggle', () => this.guncelle());
    for (const d of this.panel.querySelectorAll<HTMLButtonElement>('.p-sekmeler button')) {
      d.addEventListener('click', () => this.sekmeSec(d.dataset.sekme as PanelSekmesi));
    }
    (this.panel.querySelector('#pkapat') as HTMLButtonElement).addEventListener('click', () => this.ac(false));
    this.grafik = this.panel.querySelector('#pgrafik') as HTMLCanvasElement;

    const ayri = this.panel.querySelector('#ayri') as HTMLInputElement;
    const agir = this.panel.querySelector('#agir') as HTMLInputElement;
    const ayriD = this.panel.querySelector('#ayriD') as HTMLElement;
    const agirD = this.panel.querySelector('#agirD') as HTMLElement;
    const etiketle = () => {
      ayriD.textContent = this.ayriSayisi.toLocaleString('tr-TR');
      agirD.textContent = this.agirUcgen.toLocaleString('tr-TR');
      ayri.value = String(this.ayriSayisi);
      agir.value = String(this.agirUcgen);
    };
    this.etiketle = etiketle;
    (this.panel.querySelector('#otomatik') as HTMLButtonElement).addEventListener('click', () =>
      this.test ? this.testBitir('iptal edildi') : this.testBasla(),
    );
    ayri.addEventListener('input', () => { this.ayriKur(Number(ayri.value)); etiketle(); });
    agir.addEventListener('input', () => { this.agirKur(Number(agir.value)); etiketle(); });
    (this.panel.querySelector('#sifirla') as HTMLButtonElement).addEventListener('click', () => {
      ayri.value = '0';
      agir.value = '0';
      this.ayriKur(0);
      this.agirKur(0);
      etiketle();
    });
    (this.panel.querySelector('#kopyala') as HTMLButtonElement).addEventListener('click', () => this.kopyala());
    // Kart 22: keskinlik ve gölge deneme düğmeleri (varsayılan: keskinlik 2, gölge açık; seçim saklanmaz, rapora yazılır).
    for (const d of this.panel.querySelectorAll<HTMLButtonElement>('#keskinlik button')) {
      d.addEventListener('click', () => this.keskinlikKoy(Number(d.dataset.keskinlik)));
    }
    (this.panel.querySelector('#golge') as HTMLButtonElement).addEventListener('click', () => this.golgeKoy(!this.golge));
    this.dugmeleriIsaretle();
    // Panele dokunuş oyuna geçmesin.
    this.panel.addEventListener('pointerdown', (e) => e.stopPropagation());
  }

  private keskinlikKoy(k: number): void {
    this.keskinlik = k;
    // setPixelRatio çizim alanını aynı CSS boyutuyla yeniden kurar.
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, k));
    this.dugmeleriIsaretle();
  }

  private golgeKoy(acik: boolean): void {
    this.golge = acik;
    this.golgeUygula(acik);
    this.dugmeleriIsaretle();
  }

  private dugmeleriIsaretle(): void {
    for (const d of this.panel.querySelectorAll<HTMLButtonElement>('#keskinlik button')) {
      const k = Number(d.dataset.keskinlik);
      d.textContent = `Keskinlik ${sayi(k, k % 1 ? 1 : 0)}${k === this.keskinlik ? ' ✓' : ''}`;
    }
    (this.panel.querySelector('#golge') as HTMLButtonElement).textContent = `Gölge: ${this.golge ? 'açık' : 'kapalı'}`;
  }

  /** Kart 22: deneme ayarlarının satırı (panel ve rapor). */
  denemeSatiri(): string {
    const cizim = new THREE.Vector2();
    this.renderer.getDrawingBufferSize(cizim);
    return `Deneme ayarı: keskinlik ${sayi(this.keskinlik, this.keskinlik % 1 ? 1 : 0)} (piksel oranı ${sayi(this.renderer.getPixelRatio(), 2)}, çizim ${cizim.x}×${cizim.y}) · gölge ${this.golge ? 'açık' : 'kapalı'}${this.keskinlik === KESKINLIKLER[0] && this.golge ? ' (varsayılan)' : ''}`;
  }

  /** Kart 23: bir sekmenin sonuna bölüm ekler (Sahne: bölüm ve deneme düğmeleri; İnce ayar: sürgüler). */
  sekmeyeEkle(sekme: PanelSekmesi, el: HTMLElement): void {
    (this.panel.querySelector(`section[data-icerik="${sekme}"]`) as HTMLElement).appendChild(el);
  }

  private sekmeSec(s: PanelSekmesi): void {
    this.sekme = s;
    for (const d of this.panel.querySelectorAll<HTMLButtonElement>('.p-sekmeler button')) d.classList.toggle('secili', d.dataset.sekme === s);
    for (const b of this.panel.querySelectorAll<HTMLElement>('section[data-icerik]')) b.hidden = b.dataset.icerik !== s;
    if (s === 'olcum') this.guncelle();
  }

  private ac(acik: boolean): void {
    this.acik = acik;
    this.panel.hidden = !acik;
    if (acik) { this.sekmeSec('sahne'); this.panel.scrollTop = 0; }
  }

  private zamanSorgusuKur(): void {
    const gl = this.renderer.getContext();
    if (!(gl instanceof WebGL2RenderingContext)) return;
    const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as ZamanSorgusu['ext'] | null;
    if (ext) this.zaman = { ext, gl, bekleyen: null, aktif: false };
  }

  /** Çizimden hemen önce çağrılır. */
  kareBasi(): void {
    this.renderer.info.reset();
    const z = this.zaman;
    if (z && !z.bekleyen) {
      const q = z.gl.createQuery();
      if (q) {
        z.gl.beginQuery(z.ext.TIME_ELAPSED_EXT, q);
        z.bekleyen = q;
        z.aktif = true;
      }
    }
  }

  /** Çizimden hemen sonra çağrılır. */
  kareSonu(): void {
    const z = this.zaman;
    if (z?.aktif) {
      z.gl.endQuery(z.ext.TIME_ELAPSED_EXT);
      z.aktif = false;
    } else if (z?.bekleyen) {
      const hazir = z.gl.getQueryParameter(z.bekleyen, z.gl.QUERY_RESULT_AVAILABLE) as boolean;
      const bozuk = z.gl.getParameter(z.ext.GPU_DISJOINT_EXT) as boolean;
      if (hazir) {
        if (!bozuk) this.gpuMs = (z.gl.getQueryParameter(z.bekleyen, z.gl.QUERY_RESULT) as number) / 1e6;
        z.gl.deleteQuery(z.bekleyen);
        z.bekleyen = null;
      }
    }

    const simdi = performance.now();
    this.ilkKareMs ??= simdi;
    const dt = simdi - this.sonKare;
    this.sonKare = simdi;
    this.enKotu = Math.max(this.enKotu, dt);
    this.kareSayisi++;

    const gecen = simdi - this.pencereBasi;
    if (gecen >= 1000) {
      this.fps = (this.kareSayisi * 1000) / gecen;
      this.kareMs = gecen / this.kareSayisi;
      this.enKotuMs = this.enKotu;
      this.saniyelik.push(this.fps);
      this.kayitlar.push({ fps: this.fps, enKotuMs: this.enKotu, ...this.yerBilgisi() });
      this.testAdim();
      this.kareSayisi = 0;
      this.enKotu = 0;
      this.pencereBasi = simdi;
      this.guncelle();
    }
  }

  /** Bir tuşa basılmasından tepkinin çizildiği kareye kadar geçen süre. */
  dokunus(ms: number): void {
    this.dokunusMs.push(ms);
    if (this.dokunusMs.length > 20) this.dokunusMs.shift();
  }

  /** Sayfa arka plandan dönünce ölçümü bozmasın diye. */
  devam(): void {
    this.sonKare = this.pencereBasi = performance.now();
    this.kareSayisi = 0;
    this.enKotu = 0;
  }

  private isinma(): string {
    const s = this.saniyelik;
    if (s.length < 600) return `ölçülüyor (${Math.floor(s.length / 60)}/10 dk)`;
    const ort = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
    const ilk = ort(s.slice(30, 90)); // yükleme sonrası ilk dakika
    const son = ort(s.slice(-60));
    const dusus = Math.round((1 - son / ilk) * 100);
    return dusus >= 15 ? `ısınıyor olabilir (FPS %${dusus} düştü)` : `belirti yok (değişim %${-dusus})`;
  }

  private satirlar(): string[] {
    const i = this.renderer.info;
    const c = durum(i.render.calls, SINIR.cagri);
    const u = durum(i.render.triangles, SINIR.ucgen);
    const dk = Math.floor((performance.now() - this.baslangic) / 60000);
    return [
      `FPS ${this.fps.toFixed(0)} · kare ${this.kareMs.toFixed(1)} ms · en kötü ${this.enKotuMs.toFixed(1)} ms`,
      `GPU süresi: ${this.zaman ? (this.gpuMs === null ? 'ölçülüyor' : this.gpuMs.toFixed(2) + ' ms') : 'yok (tarayıcı izin vermiyor)'}`,
      `Çizim çağrısı ${i.render.calls} / ${SINIR.cagri}: ${c}`,
      `Üçgen ${i.render.triangles.toLocaleString('tr-TR')} / ${SINIR.ucgen.toLocaleString('tr-TR')}: ${u}`,
      `Dokunuş → kare: ${this.dokunusMs.length ? `son ${this.dokunusMs[this.dokunusMs.length - 1].toFixed(0)} ms, ort ${(this.dokunusMs.reduce((a, b) => a + b, 0) / this.dokunusMs.length).toFixed(0)} ms (${this.dokunusMs.length} ölçüm; ekrana yansıma ~1 kare daha)` : 'bir tuşa bas'}`,
      `Bellek: ${i.memory.geometries} model, ${i.memory.textures} doku (~${sayi(this.dokuMb())} MB tahmini) · not: gölge, çağrı ve üçgeni yaklaşık ikiye katlar`,
      this.denemeSatiri(),
      `Yük: ${this.ayriSayisi} ayrı nesne, ${this.agirUcgen.toLocaleString('tr-TR')} üçgenlik ağır model`,
      `Isınma: ${this.isinma()} · açık ${dk} dk`,
      `Kayıt: ${this.kayitSatiri()}`,
      ...this.ekSatirlar(),
      ...(this.test ? [`Otomatik test ${this.test.evre}/2 sürüyor: telefonu elinde tut…`] : []),
      ...this.testSonuc,
    ];
  }

  private guncelle(): void {
    this.kutu.textContent = `${this.fps.toFixed(0)} FPS · ${this.surum}`;
    // Kart 23: uzun satırlar yalnız Ölçüm sekmesi açıkken (ayrıntılar yalnız 'Ayrıntı' açıkken) yenilenir.
    if (!this.acik || this.sekme !== 'olcum') return;
    const i = this.renderer.info;
    const s = this.satirlar();
    const renkli = (t: string, d: Durum) => `<span style="color:${RENK[d]}">${t}</span>`;
    s[2] = renkli(s[2], durum(i.render.calls, SINIR.cagri));
    s[3] = renkli(s[3], durum(i.render.triangles, SINIR.ucgen));
    // Temel satırlar: FPS/kare, GPU, çizim, üçgen, bellek. Gerisi 'Ayrıntı'da.
    const TEMEL = [0, 1, 2, 3, 5];
    this.yazi.innerHTML = TEMEL.map((k) => s[k]).join('\n');
    if (this.ayrintiKutu.open) this.ayrinti.innerHTML = s.filter((_, k) => !TEMEL.includes(k)).join('\n');
    this.grafikCiz();
  }

  private grafikCiz(): void {
    const g = this.grafik.getContext('2d');
    if (!g) return;
    const { width: w, height: h } = this.grafik;
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#ffffff33';
    for (const f of [30, 60]) {
      const y = h - (f / 70) * h;
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      g.fillStyle = '#ffffff88';
      g.fillText(String(f), 2, y - 2);
    }
    const veri = this.saniyelik.slice(-GRAFIK_SN);
    g.strokeStyle = '#efe4cc';
    g.lineWidth = 2;
    g.beginPath();
    veri.forEach((f, k) => {
      const x = (k / (GRAFIK_SN - 1)) * w;
      const y = h - (Math.min(f, 70) / 70) * h;
      if (k === 0) g.moveTo(x, y); else g.lineTo(x, y);
    });
    g.stroke();
  }

  private ayriKur(n: number): void {
    while (this.ayriSayisi < n) {
      const m = new THREE.Mesh(this.ayriGeo, this.yukMalzeme);
      const k = this.ayriSayisi;
      const a = k * 2.39996; // altın açı: nesneler alana dağılır
      const r = 3 + Math.sqrt(k) * 0.9;
      m.position.set(Math.cos(a) * r, 0.35, Math.sin(a) * r);
      m.castShadow = true;
      m.frustumCulled = false; // ölçüm kameranın yönüne bağlı olmasın: hepsi her karede çizilir
      m.name = 'yuk';
      this.yuk.add(m);
      this.ayriSayisi++;
    }
    while (this.ayriSayisi > n) {
      const son = this.yuk.children.filter((c) => c.name === 'yuk').pop();
      if (!son) break;
      this.yuk.remove(son);
      this.ayriSayisi--;
    }
  }

  private agirKur(ucgen: number): void {
    if (this.agirMesh) {
      this.yuk.remove(this.agirMesh);
      this.agirMesh.geometry.dispose();
      this.agirMesh = null;
    }
    this.agirUcgen = 0;
    if (ucgen <= 0) return;
    // TorusKnot üçgen sayısı = 2 × boru × halka
    const boru = 64;
    const halka = Math.max(8, Math.round(ucgen / (2 * boru)));
    const geo = new THREE.TorusKnotGeometry(1.2, 0.4, halka, boru);
    this.agirMesh = new THREE.Mesh(geo, this.yukMalzeme);
    this.agirMesh.position.set(4, 2, 2);
    this.agirMesh.castShadow = true;
    this.agirMesh.frustumCulled = false;
    this.yuk.add(this.agirMesh);
    this.agirUcgen = 2 * boru * halka;
  }

  private testBasla(): void {
    this.ayriKur(0);
    this.agirKur(0);
    this.etiketle();
    this.testSonuc = [];
    this.test = { evre: 1, sn: 0, olcum: [], sonIyi: null };
    (this.panel.querySelector('#otomatik') as HTMLButtonElement).textContent = 'Testi durdur';
  }

  /** Her saniye çağrılır: 1 sn oturma, 2 sn ölçüm; 55 FPS'in altına düşene kadar yükü artırır. */
  private testAdim(): void {
    const t = this.test;
    if (!t) return;
    t.sn++;
    if (t.sn <= 1) return;
    t.olcum.push(this.fps);
    if (t.olcum.length < 2) return;
    const ort = t.olcum.reduce((a, b) => a + b, 0) / t.olcum.length;
    const r = this.renderer.info.render;
    const birinci = t.evre === 1;
    const yuk = birinci ? this.ayriSayisi : this.agirUcgen;
    const ad = birinci ? 'Ayrı nesne sınırı' : 'Ağır model sınırı';
    const tr = (n: number) => n.toLocaleString('tr-TR');
    const iyi = t.sonIyi
      ? `${tr(t.sonIyi.yuk)} ${birinci ? 'nesne' : 'üçgen'} (çağrı ${tr(t.sonIyi.cagri)}, toplam üçgen ${tr(t.sonIyi.ucgen)})`
      : 'yüksüz hâlde bile';
    if (ort < 55) {
      this.testSonuc.push(`${ad}: 55+ FPS'te son nokta ${iyi}; ${tr(yuk)}'da ${ort.toFixed(0)} FPS'e düştü`);
      return this.testSonraki();
    }
    t.sonIyi = { yuk, cagri: r.calls, ucgen: r.triangles };
    const tavan = birinci ? 3000 : 3_000_000;
    if (yuk >= tavan) {
      this.testSonuc.push(`${ad}: tavana (${tr(tavan)}) kadar düşmedi; son ölçüm ${ort.toFixed(0)} FPS, çağrı ${tr(r.calls)}, üçgen ${tr(r.triangles)}`);
      return this.testSonraki();
    }
    if (birinci) this.ayriKur(yuk + 100);
    else this.agirKur(yuk + 150_000);
    this.etiketle();
    t.sn = 0;
    t.olcum = [];
  }

  private testSonraki(): void {
    if (this.test?.evre === 1) {
      this.ayriKur(0);
      this.etiketle();
      this.test = { evre: 2, sn: 0, olcum: [], sonIyi: null };
    } else this.testBitir('bitti');
  }

  private testBitir(neden: string): void {
    this.test = null;
    this.ayriKur(0);
    this.agirKur(0);
    this.etiketle();
    this.testSonuc.push(`Otomatik test ${neden} (gölgeler açık; sayılar kameranın yönünden bağımsız).`);
    (this.panel.querySelector('#otomatik') as HTMLButtonElement).textContent = 'Otomatik test';
  }

  /**
   * Kart 22: doku belleği tahmini (MB). Sahnedeki malzemelerin, ortamın ve arka planın dokuları tekil sayılır:
   * genişlik × yükseklik × piksel başına bayt (8 bit RGBA 4, yarım kayan 8, kayan 16), mipmap varsa ×4/3.
   * Sıkıştırılmış doku yok (KTX2 kullanılmıyor). Sahneye henüz eklenmemiş modeller sayılmaz.
   */
  dokuMb(): number {
    // Panel açıkken her saniye sahne gezilmesin (teknik sanatçı): 5 sn önbellek.
    const simdi = performance.now();
    if (this.dokuOnbellek && simdi - this.dokuOnbellek.an < 5000) return this.dokuOnbellek.mb;
    const mb = this.dokuHesapla();
    this.dokuOnbellek = { an: simdi, mb };
    return mb;
  }
  private dokuOnbellek: { an: number; mb: number } | null = null;

  private dokuHesapla(): number {
    const dokular = new Set<THREE.Texture>();
    const ekle = (d: unknown) => { if (d instanceof THREE.Texture) dokular.add(d); };
    this.scene.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (!m) return;
      for (const mal of Array.isArray(m) ? m : [m]) for (const v of Object.values(mal)) ekle(v);
    });
    ekle(this.scene.environment);
    ekle(this.scene.background);
    let bayt = 0;
    for (const d of dokular) {
      const goruntu = d.image as { width?: number; height?: number } | { width?: number; height?: number }[] | null;
      const kare = Array.isArray(goruntu) ? goruntu : [goruntu];
      const bpp = d.type === THREE.HalfFloatType ? 8 : d.type === THREE.FloatType ? 16 : 4;
      const mip = d.generateMipmaps && d.minFilter !== THREE.LinearFilter && d.minFilter !== THREE.NearestFilter ? 4 / 3 : 1;
      for (const g of kare) bayt += (g?.width ?? 0) * (g?.height ?? 0) * bpp * mip;
    }
    return bayt / 1048576;
  }

  /** Kart 22: ağdan inen bayt (önbellekten gelen 0 sayılır) ve önbellek dahil dosya boyu (MB; ana HTML hariç). */
  private inenMb(): { ag: number; toplam: number } {
    let ag = 0, toplam = 0;
    for (const e of performance.getEntriesByType('resource') as PerformanceResourceTiming[]) {
      ag += e.transferSize || 0;
      toplam += e.encodedBodySize || 0;
    }
    return { ag: ag / 1048576, toplam: toplam / 1048576 };
  }

  /** Kart 22: bütün oturumun özeti (rapor başı; kısa, tek parça). */
  private ozet(): string[] {
    const k = this.kayitlar;
    const ort = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
    const yer = (r: SaniyeKaydi) => `${r.bolum} ${r.parca} ${r.kayit}`;
    const fen = k.length ? k.reduce((a, b) => (b.fps < a.fps ? b : a)) : null;
    const s: string[] = [
      '— ÖZET (bütün oturum) —',
      `Oturum ${sure(k.length)} ölçüldü · ort ${sayi(ort(k.map((r) => r.fps)))} FPS · en düşük ${fen ? `${sayi(fen.fps)} FPS (${sure(k.indexOf(fen))}, ${yer(fen)})` : '-'} · 55 altı ${k.filter((r) => r.fps < 55).length} sn`,
      `Açılış: ilk kare ${this.ilkKareMs === null ? '-' : sayi(this.ilkKareMs)} ms · ${this.acilisBilgisi()} · inen ${sayi(this.inenMb().ag, 1)} MB (önbellek dahil ${sayi(this.inenMb().toplam, 1)} MB)`,
      `Doku belleği ~${sayi(this.dokuMb())} MB (tahmin: sahnedeki malzeme, ortam ve arka plan dokuları; gölge haritası ve sahneye girmemiş modeller hariç) · GPU'da ${this.renderer.info.memory.textures} doku`,
      this.denemeSatiri(),
      `Cihaz: ekran ${window.innerWidth}×${window.innerHeight}, piksel oranı ${window.devicePixelRatio}, tam ekran ${this.tamEkran() ? 'evet' : 'hayır'}`,
    ];
    // Parça başına (bölüm + parça): en düşük / ortalama / süre
    const parcalar = new Map<string, number[]>();
    for (const r of k) {
      const a = `${r.bolum} ${r.parca}`;
      if (!parcalar.has(a)) parcalar.set(a, []);
      parcalar.get(a)!.push(r.fps);
    }
    s.push('Parça başına FPS (en düşük / ort / süre):');
    for (const [a, f] of parcalar) s.push(`  ${a}: ${sayi(Math.min(...f))} / ${sayi(ort(f))} / ${sure(f.length)}`);
    // En kötü 5 saniye
    const kotu = k.map((r, i) => ({ r, i })).sort((a, b) => a.r.fps - b.r.fps || b.r.enKotuMs - a.r.enKotuMs).slice(0, 5);
    s.push('En kötü 5 sn (zaman · FPS · en uzun kare · yer):');
    for (const { r, i } of kotu) s.push(`  ${sure(i)} · ${sayi(r.fps)} · ${sayi(r.enKotuMs)} ms · ${yer(r)}`);
    // Yer değişimleri (bölüm, parça, kayıt) zaman çizelgesi: uzun oturumda da kısa kalır
    const cizelge: string[] = [];
    let onceki = '';
    k.forEach((r, i) => { const y = yer(r); if (y !== onceki) { cizelge.push(`${sure(i)} ${y}`); onceki = y; } });
    if (cizelge.length) s.push(`Yer çizelgesi: ${cizelge.slice(0, 30).join(' → ')}${cizelge.length > 30 ? ` … (+${cizelge.length - 30})` : ''}`);
    // Dakika ortalamaları (ısınma ve genel gidiş)
    const dk: string[] = [];
    for (let i = 0; i < k.length; i += 60) dk.push(sayi(ort(k.slice(i, i + 60).map((r) => r.fps))));
    if (dk.length) s.push(`Dakika ort FPS: ${dk.join(' ')}`);
    return s;
  }

  private tamEkran(): boolean {
    return window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
  }

  private kopyala(): void {
    const gl = this.renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : 'bilinmiyor';
    const rapor = [
      `Kökcal performans raporu · ${this.surum}`,
      ...this.ozet(),
      '— AYRINTI (şu an) —',
      ...this.satirlar(),
      `Son 60 sn FPS: ${this.saniyelik.slice(-60).map((f) => f.toFixed(0)).join(' ')}`,
      `GPU: ${gpu}`,
      `Tarayıcı: ${navigator.userAgent}`,
    ].join('\n');
    const alan = this.panel.querySelector('#rapor') as HTMLTextAreaElement;
    const dugme = this.panel.querySelector('#kopyala') as HTMLButtonElement;
    // Kopyalama izni yoksa (ya da pano hiç yoksa / yanıt gelmezse) metni göster, kullanıcı kendisi seçsin.
    let bitti = false;
    const goster = () => {
      if (bitti) return;
      bitti = true;
      alan.hidden = false;
      alan.value = rapor;
      alan.select();
    };
    try {
      navigator.clipboard.writeText(rapor).then(() => {
        if (bitti) return;
        bitti = true;
        dugme.textContent = 'Kopyalandı ✓, şimdi sohbete yapıştır';
        setTimeout(() => (dugme.textContent = 'Raporu kopyala'), 2500);
      }, goster);
      setTimeout(goster, 1500);
    } catch {
      goster();
    }
  }
}

/** Kart 17: panelde bölüm seçimi (Deneme alanı / Sarı-Bel yapımda). Seçilen bölümle sayfa yeniden açılır. Kart 23: Sahne sekmesinde. */
export function bolumBolumu(etkin: BolumKimlik): HTMLElement {
  const bolum = document.createElement('div');
  bolum.className = 'p-grup';
  bolum.innerHTML = '<h4>Bölüm</h4>';
  const d = document.createElement('div');
  d.className = 'dugmeler';
  for (const b of Object.keys(BOLUM_ADLARI) as BolumKimlik[]) {
    const dg = document.createElement('button');
    dg.dataset.bolum = b;
    dg.textContent = `${BOLUM_ADLARI[b]}${b === etkin ? ' ✓' : ''}`;
    dg.addEventListener('click', () => { if (b !== etkin) bolumeGec(b); });
    d.append(dg);
  }
  bolum.append(d);
  return bolum;
}
