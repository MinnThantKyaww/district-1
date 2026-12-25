# clean.py <kit>: takes the black shadow out of every title; the letters keep their exact shape. The old ones stay in titles-shadow
import sys, os, shutil, numpy as np
from PIL import Image, ImageFilter
k = sys.argv[1]; src, dst = k + '/titles-shadow', k + '/titles'
os.makedirs(src, exist_ok=True)   # only the titles in titles-shadow are done; the ones already in titles are clean
os.makedirs(k + '/titles-4k', exist_ok=True)
for n in sorted(os.listdir(src)):
    if not n.endswith('.png'): continue
    a = np.asarray(Image.open(f'{src}/{n}').convert('RGBA'), np.float32) / 255
    ink = a[..., 3] * np.clip(a[..., :3].max(-1), 0, 1)                      # white part = letters, black part = shadow
    ink = np.where(ink < .03, 0, ink)
    for ink, blur, dst in ((ink, 26, k + '/titles'), (np.clip((np.asarray(Image.fromarray(ink.astype(np.float32), 'F').resize((ink.shape[1] * 2, ink.shape[0] * 2), Image.LANCZOS)) - .06) * 1.4, 0, 1), 52, k + '/titles-4k')):   # 4K: twice the size, the thin lines kept
        soft = Image.fromarray((ink * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur)); s = np.clip(np.asarray(soft, np.float32) / 255 * 2.2, 0, 1) * .30   # a breath of shade only, no edge
        al = ink + s * (1 - ink); col = np.where(al[..., None] > 0, (np.array([1, .98, .941]) * ink[..., None] + np.array([.10, .11, .16]) * (s * (1 - ink))[..., None]) / np.maximum(al, 1e-6)[..., None], 0)
        Image.fromarray((np.dstack([col, al]) * 255 + .5).astype(np.uint8), 'RGBA').save(f'{dst}/{n}')
print('titles', len(os.listdir(dst)))