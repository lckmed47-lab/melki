#!/usr/bin/env bash
# Builds every app icon and splash from public/logo.svg (needs ImageMagick 7: `magick`).
# Run from the project root: bash scripts/make-icons.sh
set -e
NAVY="#0f1f45"
logo() { magick -background none -density 600 public/logo.svg -resize "$1x$1" "$2"; }   # transparent logo at size
tile() { # $1 size, $2 logo share (0-1), $3 out, $4 rounded?
  local s=$1; local l=$(( s * $2 / 100 )); logo "$l" /tmp/melki-logo.png
  magick -size "${s}x${s}" xc:"$NAVY" /tmp/melki-logo.png -gravity center -composite "$3"
}
mkdir -p public/icons
tile 192 82 public/icons/icon-192.png
tile 512 82 public/icons/icon-512.png
tile 512 62 public/icons/maskable-512.png
tile 180 80 public/icons/apple-touch-icon.png
# favicon: navy rounded tile with the logo, as SVG wrapper around the PNG
tile 64 86 /tmp/melki-fav.png
B64=$(base64 -w0 /tmp/melki-fav.png)
printf '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><clipPath id="r"><rect width="64" height="64" rx="14"/></clipPath><image clip-path="url(#r)" width="64" height="64" href="data:image/png;base64,%s"/></svg>\n' "$B64" > public/icon.svg

RES=android/app/src/main/res
if [ -d "$RES" ]; then
  for pair in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
    d=${pair%%:*}; px=${pair##*:}
    tile "$px" 82 "$RES/mipmap-$d/ic_launcher.png"
    tile "$px" 82 "$RES/mipmap-$d/ic_launcher_round.png"
    fg=$(( px * 108 / 48 )); logo $(( fg * 55 / 100 )) /tmp/melki-fg.png
    magick -size "${fg}x${fg}" xc:none /tmp/melki-fg.png -gravity center -composite "$RES/mipmap-$d/ic_launcher_foreground.png"
  done
  for f in $(find "$RES" -name splash.png); do
    w=$(magick identify -format "%w" "$f"); h=$(magick identify -format "%h" "$f")
    m=$(( (w < h ? w : h) * 45 / 100 )); logo "$m" /tmp/melki-splash.png
    magick -size "${w}x${h}" xc:"$NAVY" /tmp/melki-splash.png -gravity center -composite "$f"
  done
fi
echo "icons and splash screens rebuilt from public/logo.svg"
