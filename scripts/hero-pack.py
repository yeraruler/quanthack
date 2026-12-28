"""Складывает кадры scripts/hero.py в два файла для сайта (большой экран и телефон) и один запасной кадр: python scripts/hero-pack.py <папка с кадрами>
Формат .bin: число кадров, длины (uint32), затем сами кадры WebP подряд."""
import concurrent.futures as cf, glob, io, os, struct, sys
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public', 'assets')
F = sorted(glob.glob(sys.argv[1] + '/*.png')); im = [Image.open(f).convert('RGBA') for f in F]
b = [i.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox() for i in im[26:]]
W, H = im[0].size; x0, x1 = min(x[0] for x in b) - 4, max(x[2] for x in b) + 4; y0, y1 = max(0, min(x[1] for x in b) - 4), min(H, max(x[3] for x in b) + 2)
print('кадров', len(F), 'рамка', x0, y0, x1, y1)
def enc(a, w, q):
    c = a.crop((x0, y0, x1, y1)); c = c.resize((w, round(w * c.height / c.width)), Image.LANCZOS); o = io.BytesIO(); c.save(o, 'WEBP', quality=q, alpha_quality=55, method=6); return o.getvalue()
with cf.ThreadPoolExecutor(8) as ex:
    for n, w, q in (('l', 720, 48), ('s', 440, 45)):
        d = list(ex.map(lambda a: enc(a, w, q), im)); open(f'{OUT}/hero-{n}.bin', 'wb').write(struct.pack(f'<{len(d) + 1}I', len(d), *map(len, d)) + b''.join(d)); print(n, sum(map(len, d)) // 1024, 'КБ')
open(f'{OUT}/hero.webp', 'wb').write(enc(im[40], 760, 82))
