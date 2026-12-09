# Writes MELKI launcher icons and splash screens into the Capacitor Android project.
# Run after `npx cap add android`: python scripts/android-assets.py
import importlib.util, os
from PIL import Image

spec = importlib.util.spec_from_file_location('icons', 'scripts/make-icons.py')
# reuse the drawing function without re-running its side effects
src = open('scripts/make-icons.py', encoding='utf-8').read().split("draw(192")[0]
ns = {}; exec(src, ns); draw = ns['draw']

RES = 'android/app/src/main/res'
LAUNCHER = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}
for dpi, px in LAUNCHER.items():
    d = f'{RES}/mipmap-{dpi}'
    draw(px, 120).convert('RGB').save(f'{d}/ic_launcher.png')
    draw(px, 120).convert('RGB').save(f'{d}/ic_launcher_round.png')
    fg = draw(round(px * 108 / 48), 300)            # adaptive foreground: 108dp canvas, art in the safe zone
    alpha = Image.new('L', fg.size, 0)
    px_ = fg.load(); a = alpha.load()
    for y in range(fg.size[1]):
        for x in range(fg.size[0]):
            r, g, b, _ = px_[x, y]
            if (r, g, b) != (15, 31, 69): a[x, y] = 255
    fg.putalpha(alpha); fg.save(f'{d}/ic_launcher_foreground.png')

open(f'{RES}/values/ic_launcher_background.xml', 'w').write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0F1F45</color>\n</resources>\n')

# Splash: navy with the mark centred
for folder in os.listdir(RES):
    path = f'{RES}/{folder}/splash.png'
    if folder.startswith('drawable') and os.path.exists(path):
        w, h = Image.open(path).size
        canvas = Image.new('RGB', (w, h), (15, 31, 69))
        m = draw(int(min(w, h) * 0.42), 120).convert('RGB')
        canvas.paste(m, ((w - m.width) // 2, (h - m.height) // 2))
        canvas.save(path)
print('android assets written')
