#!/usr/bin/env bash
# Lisans kapısı (Kart 22, Kural D.1): oyun/public/ altındaki her izli dosyanın adı assets/LISANSLAR.md'de geçmeli.
# Yayın iş akışı (oyun-pages.yml) deneme kapısından önce çalıştırır. Yerelde: bash araclar/lisans-kontrol.sh
# Son satır: TAMAM ya da HATA: <eksik dosyalar>
set -uo pipefail
cd "$(git rev-parse --show-toplevel)" || { echo "HATA: git deposu değil"; exit 2; }
KAYIT=assets/LISANSLAR.md
[[ -f "$KAYIT" ]] || { echo "HATA: $KAYIT yok"; exit 2; }

EKSIK=()
SAY=0
while IFS= read -r f; do
  [[ -z "$f" ]] && continue
  SAY=$((SAY + 1))
  ad=$(basename "$f")
  grep -qF -- "$ad" "$KAYIT" || EKSIK+=("$f")
done < <(git ls-files -- oyun/public)

echo "oyun/public altında izli dosya: $SAY · LISANSLAR'da adı geçmeyen: ${#EKSIK[@]}"
for f in "${EKSIK[@]}"; do echo "  ✗ $f"; done
if (( ${#EKSIK[@]} > 0 )); then echo "HATA: lisans kaydı eksik (Kural D.1): ${EKSIK[*]}"; exit 1; fi
echo "TAMAM"
