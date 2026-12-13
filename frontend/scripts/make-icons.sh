#!/bin/sh
# Makes the PNG icons from public/icons/icon.svg, on a Mac with Google Chrome.
# Run it from the frontend folder after changing the SVG: sh scripts/make-icons.sh
set -e
cd public/icons
chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$chrome" --headless=new --force-device-scale-factor=1 --hide-scrollbars \
    --window-size=512,512 --screenshot=icon-512.png "file://$PWD/icon.svg"
# Smaller sizes: the home screen of Android (192) and of the iPhone (180).
sips --resampleHeightWidth 192 192 icon-512.png --out icon-192.png > /dev/null
sips --resampleHeightWidth 180 180 icon-512.png --out apple-touch-icon.png > /dev/null
