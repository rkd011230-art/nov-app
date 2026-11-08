#!/bin/sh
# usage: shot.sh <page.html[#/route]> <name> [height]   예: shot.sh "index.html#/list" list 1341  → _ref/web-<name>-360.png, -393.png
cd "/c/Users/rkd01/Desktop/myapp/Nov" || exit 1
CH="/c/Program Files/Google/Chrome/Application/chrome.exe"
PAGE="$1"; NAME="$2"; H="${3:-2042}"
for W in 360 393; do
  "$CH" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --allow-file-access-from-files --virtual-time-budget=12000 --window-size=600,$H \
    --screenshot="C:/Users/rkd01/Desktop/myapp/Nov/_ref/raw-$NAME-$W.png" \
    "file:///C:/Users/rkd01/Desktop/myapp/Nov/_ref/frame.html?w=$W&h=$H&src=../$(echo "$PAGE" | sed "s/#/%23/")" 2>/dev/null
  python -c "
from PIL import Image
im = Image.open('_ref/raw-$NAME-$W.png').crop((0, 0, $W, $H)); im.save('_ref/web-$NAME-$W.png')
import os; os.remove('_ref/raw-$NAME-$W.png'); print('web-$NAME-$W', im.size)"
done
