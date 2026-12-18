#!/usr/bin/env bash
# Kart kabul betiği (Kart 10, Kural F): ana sayfa her iş dalını birleştirmeden önce çalıştırır.
# Kullanım: araclar/kart-kabul.sh <dal> <kart-dosyası>
#   ör.     araclar/kart-kabul.sh claude/is-u4-tepkiler docs/kartlar/09-u4-tepkiler.md
# Denetler: (1) değişen dosyalar kartın "Dokunulabilecek dosyalar" listesinde mi,
#           (2) kartın Durum'u "bitti" mi (dalın kendi kopyasında),
#           (3) "Bitti sayılması için" bölümünde işaretlenmemiş kutu ("- [ ]") var mı,
#           (4) dalın son commit'i için GitHub'daki deneme.yml sonucu (düşmüşse düşen işin ve adımın adı).
# Kart 22 (Z2): izinli yol yalnız "- `yol`" ile başlayan satırın İLK ters tırnağıdır; satırda "DEĞİŞMEZ" ya da
#   "dokunulmaz" geçiyorsa o yol izinli sayılmaz (açıklama ters tırnak içine yazılmaz).
# Birleştirme YAPMAZ, push YAPMAZ. Son satır: KABUL ya da RET: <neden>
set -uo pipefail

DEPO="ksenyuzlu-netizen/Manas"
DAL="${1:-}"; KART="${2:-}"
if [[ -z "$DAL" || -z "$KART" ]]; then
  echo "Kullanım: $0 <dal> <kart-dosyası>"; echo "RET: eksik argüman"; exit 2
fi
cd "$(git rev-parse --show-toplevel)" || { echo "RET: git deposu değil"; exit 2; }

if ! git fetch -q origin "$DAL" 2>/dev/null; then echo "RET: dal alınamadı ($DAL)"; exit 1; fi
SHA=$(git rev-parse FETCH_HEAD)

# Kartı dalın kopyasından oku (Durum ve Sonuç orada güncellenir); yoksa yereldekinden.
KART_METNI=$(git show "FETCH_HEAD:$KART" 2>/dev/null) || KART_METNI=$(cat "$KART" 2>/dev/null) \
  || { echo "RET: kart bulunamadı ($KART)"; exit 1; }
KART_NO=$(basename "$KART" | grep -oE '^[0-9]+')

# ---- 1. İzinli dosyalar: bölümde "- `yol`" ile başlayan satırların ilk ters tırnağı. Klasör (/ ile biter) ve * kalıbı desteklenir.
#      "DEĞİŞMEZ" ya da "dokunulmaz" geçen satır izin vermez.
mapfile -t IZINLI < <(printf '%s\n' "$KART_METNI" \
  | awk '/^## Dokunulabilecek/{b=1;next} /^## /{b=0} b' \
  | grep -E '^[[:space:]]*-[[:space:]]+`[^`]+`' | grep -viE 'DEĞİŞMEZ|değişmez|dokunulmaz|DOKUNULMAZ' \
  | sed -E 's/^[[:space:]]*-[[:space:]]+`([^`]+)`.*/\1/' | sed 's/ *(yeni)$//')
IZINLI+=("$KART")
[[ -n "$KART_NO" ]] && IZINLI+=("docs/kartlar/${KART_NO}-gorseller/")

izinli_mi() {
  local f="$1" k
  for k in "${IZINLI[@]}"; do
    if [[ "$k" == */ ]]; then [[ "$f" == "$k"* ]] && return 0
    elif [[ "$k" == *'*'* ]]; then [[ "$f" == $k ]] && return 0   # bilerek tırnaksız: kalıp eşleşmesi
    else [[ "$f" == "$k" ]] && return 0
    fi
  done
  return 1
}

mapfile -t DEGISEN < <(git diff --name-only HEAD...FETCH_HEAD)
YASAK=()
for f in "${DEGISEN[@]}"; do [[ -z "$f" ]] && continue; izinli_mi "$f" || YASAK+=("$f"); done
echo "Dal: $DAL  ($SHA)"
echo "İzinli kalıplar: ${IZINLI[*]}"
echo "Değişen dosya: ${#DEGISEN[@]}  · izinsiz: ${#YASAK[@]}"
for f in "${YASAK[@]}"; do echo "  ✗ $f"; done

# ---- 2. Durum
DURUM=$(printf '%s\n' "$KART_METNI" | grep -m1 -E '^Durum:' | sed 's/^Durum:[[:space:]]*//')
echo "Durum: $DURUM"

# ---- 3. Bitti kutuları: "Bitti sayılması için" bölümünde işaretlenmemiş kutu
BOS_KUTU=$(printf '%s\n' "$KART_METNI" \
  | awk '/^## Bitti sayılması için/{b=1;next} /^## /{b=0} b' | grep -cE '^[[:space:]]*- \[ \]' || true)
echo "Bitti bölümünde boş kutu: $BOS_KUTU"

# ---- 4. GitHub'daki deneme.yml sonucu: oyun/ ya da deneme.yml'e dokunan SON commit için
# (deneme.yml yalnız oyun/** ya da .github/workflows/** değişince koşar; sonraki yalnız-belge commit'lerinde koşu olmaz)
CI_SHA=$(git log -1 --format=%H FETCH_HEAD -- oyun/ .github/workflows/)  # Kart 22: deneme.yml paths ile aynı
[[ -z "$CI_SHA" ]] && CI_SHA=$SHA
echo "CI için bakılan commit: ${CI_SHA:0:7}"
CI_KOSU=$(gh api "repos/$DEPO/actions/runs?branch=$DAL&head_sha=$CI_SHA&per_page=20" \
  --jq '[.workflow_runs[] | select(.path | endswith("deneme.yml"))][0] | if . == null then "yok" else ((.conclusion // .status) + " #" + (.run_number|tostring) + " " + (.id|tostring)) end' 2>/dev/null) \
  || CI_KOSU="okunamadı"
CI="${CI_KOSU% *}"; [[ "$CI_KOSU" == *" #"* ]] || CI="$CI_KOSU"
# Düşen koşuda düşen iş ve adımın adı
if [[ "$CI" == failure* || "$CI" == cancelled* || "$CI" == timed_out* ]]; then
  KOSU_ID="${CI_KOSU##* }"
  DUSEN=$(gh api "repos/$DEPO/actions/runs/$KOSU_ID/jobs" \
    --jq '[.jobs[] | select(.conclusion != "success" and .conclusion != "skipped") | .name + " → " + ([.steps[]? | select(.conclusion == "failure" or .conclusion == "cancelled") | .name][0] // "adım bilinmiyor")] | join(", ")' 2>/dev/null) || DUSEN="okunamadı"
  CI="$CI (düşen: ${DUSEN:-bilinmiyor})"
fi
OYUN_DEGISTI=$(printf '%s\n' "${DEGISEN[@]}" | grep -c '^oyun/' || true)
echo "deneme.yml: $CI  (oyun/ altında değişen: $OYUN_DEGISTI)"

# ---- karar
NEDEN=()
(( ${#YASAK[@]} > 0 )) && NEDEN+=("izinsiz dosya: ${YASAK[*]}")
[[ "$DURUM" != bitti* ]] && NEDEN+=("Durum 'bitti' değil ($DURUM)")
(( BOS_KUTU > 0 )) && NEDEN+=("Bitti bölümünde $BOS_KUTU işaretlenmemiş kutu")
case "$CI" in
  success*) ;;
  yok) (( OYUN_DEGISTI > 0 )) && NEDEN+=("oyun/ değişti ama deneme.yml koşusu yok") ;;
  *) NEDEN+=("deneme.yml: $CI") ;;
esac

if (( ${#NEDEN[@]} == 0 )); then echo "KABUL"; exit 0; fi
printf 'RET: %s' "${NEDEN[0]}"; (( ${#NEDEN[@]} > 1 )) && printf '; %s' "${NEDEN[@]:1}"; echo; exit 1
