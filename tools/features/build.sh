#!/bin/sh
# Rebuilds /features/all/, its PDF and the total on the Features page from tools/features/list.py.
set -e
cd "$(dirname "$0")"
export OUT="${OUT:-/tmp/cls-features}"
PUBLIC=1 python3 list.py
node pdf.mjs "$OUT/list.html" "$(cd ../.. && pwd)/features/center-line-sports-features.pdf"
python3 page.py
