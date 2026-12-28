"""Контуры блюд для снимков на светлом фоне: python scripts/cutouts.py <папка для кэша> [--export]
Сами фото в проект не попадают: сохраняем только прозрачную маску (public/assets/cut/N.webp) и место блюда в кадре (public/assets/cut.js).
Нужны numpy, pillow, onnxruntime (или onnxruntime-directml и GPU=1) и модель isnet-general-use.onnx из проекта rembg в <кэш>/models.
Итог просмотрен глазами: около 70 контуров, где модель теряла тарелку или коробку, выбраны вручную из нескольких вариантов обработки.
"""
import concurrent.futures as cf, json, os, sys, urllib.parse, urllib.request
import numpy as np
from PIL import Image, ImageFilter

CACHE, ROOT = sys.argv[1], os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PHOTOS = list(dict.fromkeys(json.load(open(f'{ROOT}/data/photos.json', encoding='utf8')).values()))
# просмотрено глазами: здесь контур вышел хуже исходного снимка, показываем фото как есть
SKIP = set(json.load(open(f'{ROOT}/data/cut-skip.json'))) if os.path.exists(f'{ROOT}/data/cut-skip.json') else set()

def fetch(i):
    f = f'{CACHE}/big/{i}.img'
    if not os.path.exists(f):
        d, n = PHOTOS[i].rsplit('/', 1)
        open(f, 'wb').write(urllib.request.urlopen('https://thb.tildacdn.pro/' + urllib.parse.quote(f'{d}/-/resize/800x/{n}'), timeout=30).read())
    return f

def light(im):
    """Светлый нейтральный фон по краю кадра. Дерево, ткань и тёмный стол не трогаем: там фон часть снимка."""
    a = np.asarray(im.resize((400, max(1, 400 * im.height // im.width)))).astype(int)
    e = np.concatenate([a[:3].reshape(-1, 3), a[-3:].reshape(-1, 3), a[:, :3].reshape(-1, 3), a[:, -3:].reshape(-1, 3)])
    return ((e.min(1) >= 150) & (np.ptp(e, axis=1) <= 34)).mean() > .4

def session():
    import onnxruntime as ort
    p = [('DmlExecutionProvider', {'device_id': int(os.environ['GPU'])})] if os.environ.get('GPU') else []
    return ort.InferenceSession(f'{CACHE}/models/isnet-general-use.onnx', providers=p + ['CPUExecutionProvider'])

def best(s, im):
    """Два прохода: обычный и с полями и усиленным контрастом (белая посуда на белом столе). Берём контур, где меньше полупрозрачного."""
    e = np.asarray(im); c = tuple(int(v) for v in np.median(np.concatenate([e[0], e[-1]]), 0)); w, h = int(im.width * .15), int(im.height * .15)
    o = Image.new('RGB', (im.width + 2 * w, im.height + 2 * h), c); o.paste(im, (w, h)); o = o.point([int((v / 255) ** 1.8 * 255) for v in range(256)] * 3)
    a, b = mask(s, im), mask(s, o).crop((w, h, w + im.width, h + im.height))
    def haze(m): x = np.asarray(m) / 255; return ((x > .12) & (x < .88)).sum() / max((x > .5).sum(), 1), (x > .5).mean()
    p, q = haze(a), haze(b); return b if q[0] <= p[0] and q[1] >= p[1] * .93 else a

def mask(s, im):
    a = np.asarray(im.resize((1024, 1024), Image.LANCZOS)).astype(np.float32)
    y = s.run(None, {s.get_inputs()[0].name: (a / max(a.max(), 1) - .5).transpose(2, 0, 1)[None]})[0][0, 0]
    return Image.fromarray(((y - y.min()) / (np.ptp(y) + 1e-6) * 255).astype(np.uint8)).resize(im.size, Image.LANCZOS)

def one(i):
    m = Image.open(f'{CACHE}/mk/{i}.png'); ar = m.width / m.height
    if m.width > 640: m = m.resize((640, round(640 / ar)), Image.LANCZOS)
    # край чуть внутрь, чтобы не было светлой каймы, и убираем слабую дымку вокруг блюда
    a = np.asarray(m.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.6))).astype(np.float32) / 255
    a = np.clip((a - .3) / .55, 0, 1); q = a > .5
    ys, xs = np.where(q.sum(1) > 3)[0], np.where(q.sum(0) > 3)[0]
    if not len(xs) or q.mean() < .02: return i, None, 0
    h, w = a.shape; x0, x1, y0, y1 = xs[0] / w, (xs[-1] + 1) / w, ys[0] / h, (ys[-1] + 1) / h
    rgba = np.zeros((h, w, 4), np.uint8); rgba[..., 3] = (a * 255).astype(np.uint8)
    p = f'{ROOT}/public/assets/cut/{i}.webp'; Image.fromarray(rgba).save(p, quality=1, alpha_quality=80, method=3)
    return i, [i] + [round(float(v), 4) for v in (ar, x0, y0, x1 - x0, y1 - y0)], os.path.getsize(p)

def export(ids):
    out, size = {}, 0
    os.makedirs(f'{ROOT}/public/assets/cut', exist_ok=True)
    for f in os.listdir(f'{ROOT}/public/assets/cut'): os.remove(f'{ROOT}/public/assets/cut/{f}')
    with cf.ThreadPoolExecutor(8) as ex:
        for i, box, n in ex.map(one, [i for i in ids if i not in SKIP]):
            if box: out[PHOTOS[i]] = box; size += n
            else: print('пусто', i)
    with open(f'{ROOT}/public/assets/cut.js', 'w', encoding='utf8', newline='\n') as f:
        f.write('// Собрано scripts/cutouts.py: [номер контура, ширина/высота кадра, x, y, ширина, высота блюда]\nwindow.CUT = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('контуров', len(out), 'всего КБ', size // 1024)

os.makedirs(f'{CACHE}/big', exist_ok=True); os.makedirs(f'{CACHE}/mk', exist_ok=True)
if '--export' in sys.argv: ids = sorted(int(f[:-4]) for f in os.listdir(f'{CACHE}/mk') if f.endswith('.png'))
else:
    with cf.ThreadPoolExecutor(10) as ex: files = list(ex.map(fetch, range(len(PHOTOS))))
    ids, s = [], session()
    for i, f in enumerate(files):
        im = Image.open(f).convert('RGB')
        if not light(im): continue
        ids.append(i)
        if not os.path.exists(f'{CACHE}/mk/{i}.png'): best(s, im).save(f'{CACHE}/mk/{i}.png')
export(ids)
