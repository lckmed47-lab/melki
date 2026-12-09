# Draws the MELKI app icons (PNG) with Pillow: navy tile, gold shield + skyline + house.
# Run: python scripts/make-icons.py
from PIL import Image, ImageDraw

NAVY, GOLD, LIGHT = (15, 31, 69), (201, 164, 106), (243, 220, 174)

def draw(size, pad):
    S = 1024
    im = Image.new('RGBA', (S, S), NAVY + (255,))
    d = ImageDraw.Draw(im)
    k = (S - 2 * pad) / 120.0  # artwork drawn on a 120-unit grid, like icon.svg
    P = lambda x, y: (pad + x * k, pad + y * k)
    w = max(6, int(4.2 * k))
    d.line([P(60, 10), P(98, 24), P(98, 52), P(92, 74), P(60, 106), P(28, 74), P(22, 52), P(22, 24), P(60, 10)], fill=GOLD, width=w, joint='curve')
    for x0, y0, x1 in [(42, 32, 52), (56, 24, 66), (70, 36, 79)]:
        d.rectangle([P(x0, y0), P(x1, 60)], outline=LIGHT, width=w)
    d.line([P(34, 68), P(60, 50), P(86, 68)], fill=GOLD, width=w, joint='curve')
    d.rectangle([P(40, 66), P(80, 88)], outline=GOLD, width=w)
    d.rectangle([P(55, 72), P(65, 88)], fill=GOLD)
    return im.resize((size, size), Image.LANCZOS)

draw(192, 120).save('public/icons/icon-192.png')
draw(512, 120).save('public/icons/icon-512.png')
draw(512, 230).save('public/icons/maskable-512.png')   # safe zone for round/squircle masks
draw(180, 120).save('public/icons/apple-touch-icon.png')
print('icons written')
