#!/usr/bin/env python3
"""Sarı-Bel (Bölüm 4) kuşbakışı plan çizimi. Ölçek: 1 m = 5 px. Çıktı: saribel-kusbakisi.svg
PNG için: aynı klasörde `node saribel_png.js` (Playwright ile SVG -> PNG)."""
import math, os
S = 5            # px / m
W, H = 250, 180  # dünya (m)
PAD = 40
out = []
def X(x): return PAD + x * S
def Y(y): return PAD + (H - y) * S   # kuzey yukarı
def pt(p): return f"{X(p[0]):.1f},{Y(p[1]):.1f}"
def poly(ps, fill, stroke="none", sw=1, op=1, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    out.append(f'<polygon points="{" ".join(pt(p) for p in ps)}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" opacity="{op}"{d}/>')
def line(ps, col, sw, dash=None, op=1, cap="round"):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    out.append(f'<polyline points="{" ".join(pt(p) for p in ps)}" fill="none" stroke="{col}" stroke-width="{sw}" stroke-linecap="{cap}" stroke-linejoin="round" opacity="{op}"{d}/>')
def circ(c, r_m, fill, stroke="none", sw=1, op=1, rpx=None):
    r = rpx if rpx else r_m * S
    out.append(f'<circle cx="{X(c[0]):.1f}" cy="{Y(c[1]):.1f}" r="{r:.1f}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" opacity="{op}"/>')
def text(p, s, size=13, col="#222", anchor="middle", w="normal", dy=0, halo=True):
    h = ' paint-order="stroke" stroke="#fff" stroke-width="3"' if halo else ""
    out.append(f'<text x="{X(p[0]):.1f}" y="{Y(p[1])+dy:.1f}" font-size="{size}" fill="{col}" text-anchor="{anchor}" font-weight="{w}" font-family="DejaVu Sans, sans-serif"{h}>{s}</text>')
def rect(x0, y0, x1, y1, fill, stroke="none", op=1, dash=None):
    poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], fill, stroke, 1.5, op, dash)

# --- zemin ve yükselti kuşakları (m, yaklaşık) ---
rect(0, 0, W, H, "#cfd9b0")                       # yüksek çayır
poly([(0,60),(70,58),(130,85),(250,100),(250,180),(0,180)], "#c9c79a")   # +12 m
poly([(0,110),(120,105),(160,118),(250,128),(250,180),(0,180)], "#d8cf95") # +24 m (sırt)
poly([(185,140),(250,140),(250,180),(185,180)], "#e0c983")   # sarımsı kaya, arena kuşağı
for c in [(150,165),(170,150),(235,110),(20,100)]:    # kar lekeleri
    circ(c, 5, "#ffffff", "#bbb", 1, 0.85)
# uçurum / geçilmez kenarlar
line([(0,62),(68,60),(72,57)], "#6b5a45", 4)
line([(0,112),(70,110),(100,108)], "#6b5a45", 4)
line([(125,108),(150,116)], "#6b5a45", 4)
line([(160,100),(250,112)], "#6b5a45", 4)

# --- parça (yükleme) sınırları ---
rect(2, 2, 132, 102, "none", "#7a4fa0", 1, "10,6")
rect(118, 92, 205, 150, "none", "#7a4fa0", 1, "10,6")
rect(190, 128, 248, 178, "none", "#7a4fa0", 1, "10,6")
text((8,96), "Parça 1 (4a)", 12, "#7a4fa0", "start", "bold")
text((172,146), "Parça 2 (4a sonu + 4b)", 12, "#7a4fa0", "start", "bold")
text((194,175), "Parça 3 (4c)", 12, "#7a4fa0", "start", "bold")

# --- gizlenme otları ---
for g in [[(28,22),(48,18),(55,30),(40,38),(26,32)], [(55,40),(70,38),(74,50),(60,52)],
          [(150,104),(190,112),(192,118),(152,111)], [(95,70),(108,72),(104,78),(93,76)]]:
    poly(g, "#6e9a4a", "#4e7a32", 1, 0.75)
# --- yol ---
yol = [(12,10),(30,26),(55,34),(78,48),(114,60),(82,78),(118,96),(135,104),(152,112)]
line(yol, "#8a6f4a", 22, op=0.55); line(yol, "#b89a6a", 12)
sirt = [(152,112),(165,128),(185,134),(205,138)]          # açık sırt yolu
dere = [(152,112),(170,110),(190,116),(205,138)]          # gizli dere yolu
line(sirt, "#b89a6a", 10); line(dere, "#8fb5c8", 8, "6,5")
line([(205,138),(212,142),(215,147.5)], "#b89a6a", 10)
# rampa okları ve yükselti
for a, b, s in [((78,48),(114,60),"+8 m"), ((114,60),(82,78),"+8 m"), ((82,78),(118,96),"+8 m")]:
    m = ((a[0]+b[0])/2, (a[1]+b[1])/2); text((m[0]+14, m[1]), "rampa " + s, 11, "#5a4630", "start")

# --- kayalar / siperler ---
for c, r in [((50,45),2.5),((35,12),2),((100,55),2.2),((95,84),2.5),((112,92),2),((170,113),3),((182,130),2.2),((198,120),2.5),((207,141),2)]:
    circ(c, r, "#8e8577", "#5c554b", 1.5)
# --- balballar ---
for i in range(5):
    c = (130 + i*3.2, 119)
    out.append(f'<rect x="{X(c[0])-3:.1f}" y="{Y(c[1])-7:.1f}" width="6" height="14" fill="#5d6d7e" stroke="#2c3e50"/>')
text((137,114.5), "balbal sırası: anma taşı (yüz doğuya, uyarlama)", 11, "#2c3e50")

# --- düşmanlar ---
def dusman(c, harf, renk):
    circ(c, 0, renk, "#222", 1.5, rpx=8); text(c, harf, 10, "#fff", w="bold", dy=4, halo=False)
for c in [(42,28),(46,31)]: dusman(c, "K", "#7f5539")       # kurt sürüsü 1: 2 kurt + önder
dusman((39,32), "Kö", "#4e342e")
for c in [(92,57),(98,52)]: dusman(c, "Y", "#c0392b")                # rampa 1
for c in [(100,80),(94,74)]: dusman(c, "Y", "#c0392b")               # rampa 2
dusman((110,70), "O", "#d35400")                                     # R2 okçu üst sette
dusman((100,87), "Ka", "#922b21"); dusman((94,82), "O", "#d35400")     # R3, balbaldan ≥30 m
for c in [(165,127),(178,131)]: dusman(c, "G", "#1f618d")            # gözcüler
dusman((180,133), "T", "#6c3483")                                    # tüfekçi kayada
for c in [(178,113),(183,114)]: dusman(c, "K", "#7f5539")            # dere kurt çifti
# gözcü devriye
line([(158,124),(168,128)], "#1f618d", 2, "4,4"); line([(174,130),(182,132)], "#1f618d", 2, "4,4")   # K3'ten ≥25 m

# --- gizli yerler, kayıt noktaları ---
for c, s in [((22,40),"Gİ1"), ((128,50),"Gİ2"), ((196,110),"Gİ3")]:
    poly([(c[0],c[1]+3),(c[0]+3,c[1]),(c[0],c[1]-3),(c[0]-3,c[1])], "#f1c40f", "#7d6608", 1.5); text(c, s, 11, "#7d6608", w="bold", dy=-18)
for c, s in [((14,14),"K1"), ((134,103),"K2"), ((206,140),"K3")]:
    circ(c, 0, "#27ae60", "#145a32", 2, rpx=10); text(c, s, 10, "#fff", w="bold", dy=4, halo=False)

# --- bakış noktası ve Beejin görüş çizgisi ---
V = (152,118)
circ(V, 0, "#2e86c1", "#1b4f72", 2, rpx=9); text(V, "B", 11, "#fff", w="bold", dy=4, halo=False)
line([V, (250,128)], "#2e86c1", 2.5, "12,6")
text((247,124), "görüş çizgisi → Beejin suru (DKD)", 11, "#1b4f72", "end", "bold")
text((247,121), "resim katmanı, kameraya bağlı ~200 m, sise girmez", 10, "#1b4f72", "end")
text((V[0], V[1]+3), "Bakış noktası (4b ara sahne)", 11, "#1b4f72", "middle", "bold", dy=-12)

# --- Malgun arenası: yarım daire r=12,5 m, düz kenar kuzeyde (kaya duvarı) ---
def arena(cx, cy, k=1.0, etiket=True):
    r = 12.5 * k
    arc = [(cx + r*math.cos(math.radians(t)), cy - r*math.sin(math.radians(t))) for t in range(0, 181, 5)]
    poly([(cx-r,cy)] + arc[::-1] + [(cx+r,cy)], "#e8d6a0", "#7b6a3a", 3)
    line([(cx-r-2*k,cy),(cx+r+2*k,cy)], "#4d4030", 6)                 # kaya duvarı
    line([(cx-2*k,cy-r),(cx+2*k,cy-r)], "#e8d6a0", 7, cap="butt")     # tek giriş 4 m
    line([(cx-10.5*k,cy-4*k),(cx+10.5*k,cy-4*k)], "#c0392b", 3, "10,5")  # katır koşu çizgisi (duvardan 4 m; kiriş 2·√(12,5²−4²) ≈ 23,7 m)
    dusman((cx, cy-4*k), "M", "#4a235a")
    for c in [(cx-5*k,cy-9*k),(cx+5*k,cy-9*k)]: dusman(c, "Y", "#c0392b")   # Aşama 1: 2 koruma
    for c in [(cx-6*k,cy-8*k),(cx+7*k,cy-6*k),(cx-3*k,cy-10*k)]: circ(c, 0, "#fdfefe", "#999", 1, rpx=3)
    if etiket:
        text((cx, cy-r-2.5*k), "tek giriş (4 m)", 11, "#4d4030", w="bold")
        text((cx, cy-2.2*k), "katır koşu çizgisi ~21 m (duvardan 4 m) · M duvardan 4 m · Y: 2 koruma", 11, "#922b21", w="bold")
        text((cx, cy+2.5*k), "kaya duvarı (düz kenar)", 11, "#4d4030", w="bold")
        text((cx-r-1, cy-r*0.55), "kırık kemik", 10, "#666", "end")
arena(215, 160, etiket=False)
text((215, 165), "Malgun arenası", 12, "#4a235a", w="bold")
# büyütülmüş ek (×2,4) sol üstte
rect(6, 118, 92, 176, "#fbf6e6", "#4a235a", 0.95)
text((49, 172), "Ek: Malgun arenası ×2,4 (yarım daire, çap 25 m)", 12, "#4a235a", w="bold")
arena(49, 162, k=2.4)
# --- bölümcük adları ---
for c, t in [((62,14),"① Çayır: kurt sürüsü (gizlenme)"), ((40,70),"② Kıvrımlı rampa (3 dövüş)"), ((76,116),"③ Balbal düzlüğü (nefes)"),
             ((180,104),"⑤ Sırt geçidi: iki yol (gizlenme)"), ((210,146),"⑥ Kemik boğazı (nefes)")]:
    text(c, t, 12, "#3b2f1e", "start", "bold")
# --- rüzgâr ---
o = (100,157)
line([(o[0]+18,o[1]+12),(o[0],o[1])], "#34495e", 3)
poly([(o[0],o[1]),(o[0]+5,o[1]+1.5),(o[0]+2,o[1]+5)], "#34495e")
text((o[0]+10,o[1]+16), "Rüzgâr: KD → GB (yokuş aşağı)", 12, "#34495e", w="bold")
text((o[0]+22,o[1]-2), "çayırda kurtlar rüzgâr üstünde:", 10, "#34495e", "start")
text((o[0]+22,o[1]-5), "koku gitmez (öğretme)", 10, "#34495e", "start")

# --- başlangıç, kuzey oku, ölçek, açıklama ---
text((12,4), "Başlangıç (Kobuldu'dan gelen yol)", 11, "#222", "start", "bold")
text((245,176), "K ↑", 16, "#000", "end", "bold")
line([(150,6),(200,6)], "#000", 3, cap="butt")
for t in range(0, 51, 10): line([(150+t,5),(150+t,7)], "#000", 2, cap="butt")
for t in range(0, 51, 10): text((150+t,9), f"{t}" + (" m" if t==50 else ""), 11)
leg = [("K","#7f5539","kurt"),("Y","#c0392b","yağmacı"),("O","#d35400","okçu"),("T","#6c3483","tüfekçi"),
       ("G","#1f618d","gözcü"),("Ka","#922b21","kalkanlı"),("M","#4a235a","Malgun"),("Kö","#4e342e","kurt önderi"),("K1","#27ae60","kayıt noktası")]
lx, ly = 140, 50
rect(lx-4, ly-34, lx+106, ly+6, "#ffffff", "#888", 0.85)
for i, (h, c, a) in enumerate(leg):
    p = (lx + (i % 2) * 52, ly - (i // 2) * 7)
    circ(p, 0, c, "#222", 1, rpx=7); text(p, h, 8, "#fff", w="bold", dy=3, halo=False); text((p[0]+3, p[1]), a, 11, "#222", "start", dy=4)
text((lx+1, ly-32), "◆ Gİ gizli yer · ▒ yeşil: gizlenme otu · ● gri: kaya/siper · mavi kesik: dere (gizli yol)", 10, "#222", "start")

svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W*S+2*PAD}" height="{H*S+2*PAD}" viewBox="0 0 {W*S+2*PAD} {H*S+2*PAD}">'
       f'<rect width="100%" height="100%" fill="#fff"/>'
       f'<text x="{PAD}" y="26" font-size="18" font-weight="bold" font-family="DejaVu Sans, sans-serif">Bölüm 4 Sarı-Bel: kuşbakışı plan (öneri, ölçekli 1 m = {S} px; destandan uyarlama, yer doğrulanmadı)</text>'
       + "".join(out) + "</svg>")
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "saribel-kusbakisi.svg")
open(p, "w", encoding="utf-8").write(svg); print(p)
