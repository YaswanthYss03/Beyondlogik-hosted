import sys, glob, os
from PIL import Image, ImageChops, ImageStat
a, b, out = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True)
for fa in sorted(glob.glob(a + '/s*.png')):
    name = os.path.basename(fa); fb = os.path.join(b, name)
    if not os.path.exists(fb): continue
    A = Image.open(fa).convert('RGB'); B = Image.open(fb).convert('RGB')
    d = ImageChops.difference(A, B); st = ImageStat.Stat(d)
    diff = sum(st.mean) / 3
    W, H = A.size
    C = Image.new('RGB', (W * 2 + 10, H), (255, 0, 0)); C.paste(A, (0, 0)); C.paste(B, (W + 10, 0))
    C = C.resize(((W * 2 + 10) // 2, H // 2))
    C.save(os.path.join(out, name.replace('.png', '.jpg')), quality=80)
    print(f'{name}: mean abs diff {diff:.2f}')
