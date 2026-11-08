#!/bin/sh
# assets/img/app-icon.svg → public/icons 의 PNG 4장 (헤드리스 Chrome 으로 그림)
cd "$(dirname "$0")/../.." || exit 1
CH="/c/Program Files/Google/Chrome/Application/chrome.exe"
mkdir -p public/icons _ref/tmp-icons
for pair in icon-192:192 icon-512:512 apple-touch-icon:180 icon-maskable-512:512; do
  name=${pair%%:*}; size=${pair##*:}
  cat > _ref/tmp-icons/$name.html <<HTML
<!doctype html><html><body style="margin:0;background:#2B8EFF"><img src="../../assets/img/app-icon.svg" width="$size" height="$size" style="display:block"></body></html>
HTML
  "$CH" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --allow-file-access-from-files \
    --window-size=600,$((size < 200 ? 200 : size)) --screenshot="$(pwd -W)/_ref/tmp-icons/$name-raw.png" \
    "file:///$(pwd -W)/_ref/tmp-icons/$name.html" 2>/dev/null
  python -c "
from PIL import Image
Image.open('_ref/tmp-icons/$name-raw.png').convert('RGB').crop((0,0,$size,$size)).save('public/icons/$name.png')
print('$name', $size)"
done
rm -rf _ref/tmp-icons
