#!/bin/sh
# Renders the share card and touch icon into public/ with headless Chrome.
# Run from anywhere: `sh scripts/social/render.sh` (after `pnpm install`,
# since the card loads the site font from node_modules).
set -eu

here=$(cd "$(dirname "$0")" && pwd)
public="$here/../../public"
chrome=${CHROME:-"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"}

shoot() { # <html> <width> <height> <out.png>
  "$chrome" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --allow-file-access-from-files --virtual-time-budget=3000 \
    --window-size="$2,$3" --screenshot="$4" "file://$here/$1" >/dev/null 2>&1
}

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

shoot og-image.html 1200 630 "$tmp/og.png"
sips -s format jpeg -s formatOptions 88 "$tmp/og.png" --out "$public/og.jpg" >/dev/null

shoot touch-icon.html 180 180 "$public/apple-touch-icon.png"

echo "wrote public/og.jpg and public/apple-touch-icon.png"
