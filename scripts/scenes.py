# Режет настоящие снимки из меню на части для сцен главной страницы: python scripts/scenes.py <папка с 73.png 85.png 244.png plate-*.png>
# Пицца: 8 секторов. Роллы: 8 штук, закрытые соседями низы достраиваем телом переднего ролла. Чизкейк: корж, крем, глазурь.
# В собранном виде части складываются обратно в исходный снимок.
import sys, json, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
src = sys.argv[1]; out = 'public/assets/scene'; meta = {}
def load(n): return Image.open(f'{src}/{n}.png').convert('RGB').resize((1000, 1000), Image.LANCZOS)
def poly(p, blur=.7, size=(1000, 1000)):
    m = Image.new('L', (size[0] * 3, size[1] * 3)); ImageDraw.Draw(m).polygon([(x * 3, y * 3) for x, y in p], fill=255); return np.asarray(m.resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur))) / 255.
def paper(im, thr=247, er=1):  # всё, что не белый фон, связанный с краем
    a = np.asarray(im).min(2) >= thr; l, _ = nd.label(a); edge = set(l[0]) | set(l[-1]) | set(l[:, 0]) | set(l[:, -1]); bg = np.isin(l, [e for e in edge if e])
    for i, n in enumerate(np.bincount(l.ravel())):  # белые просветы внутри снимка
        if i and n > 60: bg |= l == i
    return nd.gaussian_filter(nd.binary_erosion(~bg, iterations=er).astype(float), .8)
def save(scene, name, rgb, a):
    a = np.clip(a, 0, 1); ys, xs = np.where(a > .02); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; H, W = a.shape
    Image.fromarray(np.dstack([np.asarray(rgb), (a * 255).astype('uint8')])[y0:y1, x0:x1].astype('uint8'), 'RGBA').save(f'{out}/{name}.webp', quality=86, method=6, alpha_quality=90)
    meta.setdefault(scene, []).append([name] + [round(float(v) / 10, 2) for v in (x0, y0, x1 - x0, y1 - y0)])
import os; os.makedirs(out, exist_ok=True)
# --- пицца
im = load(73); a = paper(im, 245, 3); ys, xs = np.where(a > .5); cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2; off = 11
for i in range(8):
    t = [math.radians(off + 45 * i + d) for d in np.linspace(0, 45, 12)]; save('pizza', f'p{i}', im, a * poly([(cx, cy)] + [(cx + 900 * math.cos(q), cy + 900 * math.sin(q)) for q in t], .5))
meta['pizzaC'] = [round(cx / 10, 2), round(cy / 10, 2), off]
# --- роллы, от дальних к ближним
im = load(85); al = paper(im, 252, 1); rgb = np.asarray(im).astype(float)
P = {'A': [(418,285),(440,248),(460,236),(480,208),(520,188),(560,186),(610,195),(650,218),(664,250),(688,272),(682,300),(645,335),(640,400),(500,420),(430,330)],
 'B': [(678,278),(698,248),(714,238),(730,216),(770,202),(830,204),(885,216),(912,248),(932,300),(922,345),(912,400),(910,470),(880,490),(800,560),(700,320)],
 'C': [(330,362),(350,332),(368,328),(380,303),(420,282),(480,279),(530,288),(566,313),(575,343),(600,360),(604,374),(560,385),(520,440),(505,520),(400,520),(345,380)],
 'D': [(603,362),(630,335),(640,310),(680,288),(710,282),(750,290),(800,308),(836,343),(844,373),(868,385),(864,420),(852,480),(850,542),(800,562),(740,575),(640,420)],
 'E': [(193,455),(208,425),(230,393),(270,376),(293,363),(350,362),(400,378),(436,408),(445,436),(472,450),(470,482),(445,510),(440,600),(300,640),(210,500)],
 'F': [(496,455),(513,430),(528,403),(560,383),(610,373),(652,368),(700,383),(742,408),(757,440),(762,475),(773,500),(767,560),(762,640),(742,664),(700,682),(650,695),(560,600)],
 'G': [(63,565),(88,535),(98,510),(128,478),(175,460),(215,453),(260,460),(307,480),(334,515),(344,545),(362,570),(366,600),(357,640),(352,705),(337,745),(300,777),(230,788),(150,782),(93,757),(66,722),(64,640)],
 'H': [(361,590),(374,568),(386,552),(388,530),(402,511),(430,506),(465,503),(488,488),(505,481),(530,495),(582,498),(622,523),(639,560),(667,575),(680,605),(674,640),(672,735),(652,767),(600,787),(520,802),(440,797),(385,777),(355,747),(353,700),(360,640)]}
order = 'BADCFEHG'; m = {k: poly(P[k], .6) for k in P}; left = al.copy(); vis = {}
for k in reversed(order): vis[k] = np.minimum(left, m[k]); left = np.clip(left - vis[k], 0, 1)
hard = np.stack([vis[k] for k in order]); near = np.stack([nd.distance_transform_edt(h < .5) for h in hard]).argmin(0)  # крошки у границ отдаём ближайшему ролику
for i, k in enumerate(order): vis[k] = np.clip(vis[k] + left * (near == i), 0, 1)
body = {'A': (422,685,285), 'B': (680,930,300), 'C': (332,602,368), 'D': (605,866,380), 'E': (195,470,458), 'F': (498,772,478)}
for k in order:
    if k in body:
        l, r, y = body[k]; s = (r - l) / 299; mm = Image.fromarray((vis['G'] * 255).astype('uint8')); T = (1 / s, 0, 64 - l / s, 0, 1 / s, 578 - y / s)
        ga = np.asarray(mm.transform((1000, 1000), Image.AFFINE, T, Image.BICUBIC)) / 255.; g = np.asarray(im.transform((1000, 1000), Image.AFFINE, T, Image.BICUBIC)).astype(float)
        front = np.max([vis[q] for q in order[order.index(k) + 1:]], 0); yy = np.arange(1000)[:, None]
        nori = np.asarray(Image.fromarray(((rgb.max(2) < 75) * 255).astype('uint8')).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(1))) / 255.
        shape = nd.gaussian_filter(nd.binary_dilation(ga > .5, iterations=9).astype(float), 1)  # всё, что вне силуэта ролла, чужое; водоросли берём с целого ролла
        v = vis[k] * (1 - nori) * np.where(yy < y, 1, shape); v = v * (nd.uniform_filter(v, 9) > .25); A = v + ga * (1 - v); C = (rgb * v[..., None] + g * (ga * (1 - v))[..., None]) / np.maximum(A, 1e-3)[..., None]
        save('sushi', 's' + k, np.clip(C, 0, 255).astype('uint8'), A)
    else: save('sushi', 's' + k, im, vis[k] * np.where(np.arange(1000)[:, None] < 545, 1 - nori, 1))
# --- чизкейк
im = load(244)
top = [(110,262),(110,190),(776,190),(778,262),(772,330),(752,400),(712,462),(700,515),(655,552),(600,508),(560,494),(500,464),(400,404),(300,352),(200,304),(142,288)]
cake = [(138,262),(150,240),(165,246),(300,243),(400,240),(520,230),(630,226),(640,217),(740,219),(770,236),(795,258),(798,330),(792,470),(778,590),(655,803),(600,790),(555,752),(500,722),(470,692),(400,688),(330,640),(250,592),(152,548),(143,440),(152,400),(138,330)]
crust = [(100,486),(150,486),(200,512),(300,590),(350,612),(400,638),(500,668),(600,697),(655,708),(700,668),(790,552),(900,552),(900,900),(100,900)]
A, t, c = poly(cake, .9), poly(top, .8), poly(crust, .8)
rng = np.random.default_rng(3); grain = nd.gaussian_filter(rng.normal(0, 1, (1000, 1000)), 1.6)[..., None] * 60; px = np.asarray(im).astype(float)
def fill(m, col): return np.clip(px * (1 - m[..., None]) + (np.array(col) + grain * .5) * m[..., None], 0, 255).astype('uint8')
lid = poly([(150,488),(420,478),(700,500),(782,552),(700,668),(655,710),(600,699),(500,670),(400,640),(300,592),(200,514)], .8)  # верх коржа и крема, на снимке их закрывает следующий слой
save('cake', 'c0', fill(lid * (1 - A * c), (176, 120, 62)), np.maximum(A * c, lid)); save('cake', 'c1', fill(t, (240, 226, 196)), A * (1 - c)); save('cake', 'c2', im, A * t)
sh = Image.new('L', (1000, 1000)); ImageDraw.Draw(sh).polygon([(150,560),(400,650),(655,800),(690,815),(860,640),(800,560)], fill=170); a = np.asarray(sh.filter(ImageFilter.GaussianBlur(22))) / 255.; save('cakeS', 'cs', np.zeros((1000, 1000, 3), 'uint8') + np.array([40, 24, 12], 'uint8'), a)
for n in ('dark', 'light'): Image.open(f'{src}/plate-{n}.png').save(f'{out}/plate-{n}.webp', quality=88, method=6)
json.dump(meta, open(f'{src}/scene.json', 'w')); print(json.dumps(meta)); print(sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) // 1024, 'KB')
