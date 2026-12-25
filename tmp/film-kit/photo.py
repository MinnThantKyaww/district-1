# photo.py <picture>: makes the last shot of the film (99photo) from a photo, unchanged: a very slow move back until the whole picture shows
import sys, os, shutil
K = 2 if os.environ.get('K4') == '1' else 1
from PIL import Image
N, W, H = 144, 1920 * K, 1080 * K; im = Image.open(sys.argv[1]).convert('RGB'); w, h = im.size; r = W / H
bw, bh = (w, w / r) if w / h < r else (h * r, h); x0, y0 = (w - bw) / 2, (h - bh) / 2   # the biggest 16:9 part
d = 'out/final/99photo'; shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
for i in range(N):
    u = i / (N - 1); u = u * u * (3 - 2 * u); z = 1.07 - .07 * u; cw, ch = bw / z, bh / z; x, y = x0 + (bw - cw) * .42, y0 + (bh - ch) * .55
    im.resize((W, H), Image.LANCZOS, box=(x, y, x + cw, y + ch)).save(f'{d}/{i:04d}.jpg', quality=96, subsampling=0)
print('photo', im.size, N)
