"""Large, clean logo layers for the showreel (tools/showreel/assets/), made from the site's small logo bitmaps.

The only logo files are bitmaps (mark 168x175, wordmark 480x80). Each colour is separated into its own mask, upscaled 8x,
blurred and re-thresholded with a soft edge, which turns the pixel staircase into smooth curves at showreel sizes.
  mark-blue.png / mark-orange.png  (the two parts of the B, so the reel can build them separately)
  wordmark-dark.png   "Beyond" black + "Logik" blue  (for light backgrounds)
  wordmark-light.png  "Beyond" white + "Logik" blue  (for dark backgrounds)
Run: python3 tools/showreel/build-logo.py
"""
from PIL import Image, ImageFilter
import os

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(HERE, '..', '..', 'public', 'img')
OUT = os.path.join(HERE, 'assets')
K = 8
BLUE, ORANGE = (6, 52, 245), (245, 84, 10)

def smooth(mask, k=K, blur=2.6):
    m = mask.resize((mask.width * k, mask.height * k), Image.BICUBIC).filter(ImageFilter.GaussianBlur(blur * k / 4))
    lut = []
    for v in range(256):  # soft threshold around the edge: ~3 px of anti-aliasing at full size
        t = min(1, max(0, (v - 108) / 40))
        lut.append(int(255 * t * t * (3 - 2 * t)))
    return m.point(lut)

def layer(mask, rgb):
    im = Image.new('RGBA', mask.size, rgb + (0,))
    im.putalpha(mask)
    return im

def masks(src, pick):
    im = Image.open(src).convert('RGBA'); px = im.load()
    out = {k: Image.new('L', im.size, 0) for k in pick}
    o = {k: m.load() for k, m in out.items()}
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            for k, f in pick.items():
                w = f(r, g, b)
                if w > 0: o[k][x, y] = int(a * w)
    return out

os.makedirs(OUT, exist_ok=True)
clamp = lambda v: max(0.0, min(1.0, v))
mk = masks(os.path.join(PUB, 'logo-mark-168.webp'), {
    'blue': lambda r, g, b: clamp((b - r - 60) / 120),
    'orange': lambda r, g, b: clamp((r - b - 60) / 120),
})
layer(smooth(mk['blue']), BLUE).save(os.path.join(OUT, 'mark-blue.png'))
layer(smooth(mk['orange']), ORANGE).save(os.path.join(OUT, 'mark-orange.png'))

wm = masks(os.path.join(PUB, 'logo-wordmark.webp'), {
    'dark': lambda r, g, b: clamp((90 - max(r, g, b)) / 60),
    'blue': lambda r, g, b: clamp((b - r - 60) / 120),
})
d, bl = smooth(wm['dark'], blur=2.0), smooth(wm['blue'], blur=2.0)
for name, ink in (('wordmark-dark.png', (8, 8, 10)), ('wordmark-light.png', (255, 255, 255))):
    im = layer(d, ink); im.alpha_composite(layer(bl, BLUE)); im.save(os.path.join(OUT, name))
print('ok', Image.open(os.path.join(OUT, 'mark-blue.png')).size, Image.open(os.path.join(OUT, 'wordmark-light.png')).size)
