"""3D-герой главной страницы: барсёнок-повар. Модель, свет и анимация собраны кодом, без чужих моделей.
blender -b --factory-startup -P scripts/hero.py -- <папка для кадров> <размер> <сэмплы> <кадры, например 0-111 или 60>
Кадры 0-39: появление. Кадры 40-111: петля, последний кадр стыкуется с 40.
"""
import bpy, sys, math, random
from math import sin, cos, pi, tau
from mathutils import Vector, Quaternion

OUT, SIZE, SAMPLES, FRAMES = sys.argv[sys.argv.index('--') + 1:][:4]
IN, LOOP = 40, 72
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---------- материалы ----------
def mat(name, hexc, rough=.42, sss=.12, metal=0, coat=0, alpha=1, emit=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    c = [((int(hexc[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(hexc[i:i + 2], 16) > 10 else int(hexc[i:i + 2], 16) / 255 / 12.92 for i in (0, 2, 4)] + [1]
    b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.12, .07, .05); b.inputs['Coat Weight'].default_value = coat; b.inputs['Alpha'].default_value = alpha
    if emit: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emit
    return m
FUR, CREAM, SPOT = mat('fur', 'CFCBC6', .6, .15), mat('cream', 'FBF7F0', .6, .2), mat('spot', '3B3A40', .6, .05)
PINK, NOSE, INK, SHINE = mat('pink', 'F2A0A0', .5, .2), mat('nose', 'D9626A', .25, .2, coat=.5), mat('ink', '141316', .08, 0, coat=1), mat('shine', 'FFFFFF', .2, 0, emit=1.5)
WHITE, RED, WOOD, NOODLE = mat('white', 'F6F4F0', .55, .12), mat('red', 'D8281F', .38, .1), mat('wood', 'B5713A', .4, .05), mat('noodle', 'F7CF62', .3, .3, coat=.3)
BROTH, YOLK, GREEN, BUN = mat('broth', 'C4661C', .08, .1, coat=1), mat('yolk', 'F59A12', .25, .3, coat=.5), mat('green', '4FA23C', .45, .15), mat('bun', 'DE8E38', .35, .2, coat=.2)
MEAT, CHEESE, NORI, SALMON = mat('meat', '6A3320', .6, .1), mat('cheese', 'FFC22B', .3, .2), mat('nori', '1D2A22', .5, 0), mat('salmon', 'FF7B45', .3, .3, coat=.4)
DOUGH, COFFEE, CAKE = mat('dough', 'F5E6CE', .5, .3), mat('coffee', '8A4F2A', .2, .1, coat=.6), mat('cake', 'F3D9A6', .7, .2)

# ---------- помощники ----------
def link(o, m=None, parent=None, smooth=True):
    sc.collection.objects.link(o)
    if m: o.data.materials.append(m)
    if parent: o.parent = parent
    if smooth and o.type == 'MESH': o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    return o
def empty(name, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None); o.location = loc; return link(o, parent=parent, smooth=False)
def ball(loc, r, m, parent=None, rot=(0, 0, 0), seg=48):
    import bmesh
    me = bpy.data.meshes.new('ball'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new('ball', me), m, parent); o.location = loc; o.scale = r if hasattr(r, '__len__') else (r, r, r); o.rotation_euler = rot; return o
def lathe(profile, m, parent=None, loc=(0, 0, 0), steps=96):
    vs, fs, n = [], [], len(profile)
    for i in range(steps):
        a = tau * i / steps
        for r, z in profile: vs.append((r * cos(a), r * sin(a), z))
    for i in range(steps):
        for j in range(n - 1): a, b = i * n + j, (i + 1) % steps * n + j; fs.append((a, b, b + 1, a + 1))
    me = bpy.data.meshes.new('lathe'); me.from_pydata(vs, [], fs); me.update(); o = link(bpy.data.objects.new('lathe', me), m, parent); o.location = loc; return o
def tube(points, r, m, parent=None, radii=None, res=10, cyclic=False):
    cu = bpy.data.curves.new('tube', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True; cu.resolution_u = 16
    s = cu.splines.new('BEZIER'); s.bezier_points.add(len(points) - 1); s.use_cyclic_u = cyclic
    for i, p in enumerate(points):
        b = s.bezier_points[i]; b.co = p; b.handle_left_type = b.handle_right_type = 'AUTO'; b.radius = radii[i] if radii else 1
    return link(bpy.data.objects.new('tube', cu), m, parent)
def move(t, points):
    for b, p in zip(t.data.splines[0].bezier_points, points): b.co = p
def merge(objs, m, parent, voxel=.035, smooth=8):
    """сплавляет шары в одну мягкую форму"""
    bpy.context.view_layer.update(); bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; r.use_smooth_shade = True
    s = o.modifiers.new('s', 'SMOOTH'); s.iterations = smooth; s.factor = .5
    for md in ('r', 's'): bpy.ops.object.modifier_apply(modifier=md)
    o.data.materials.clear(); o.data.materials.append(m); o.parent = parent; return o
def spot(parent, c, r, d, size, ring=False, stretch=1.25, turn=0):
    """пятно, прижатое к эллипсоиду"""
    c, r, d = Vector(c), Vector(r), Vector(d).normalized(); k = 1 / math.sqrt(sum((d[i] / r[i]) ** 2 for i in range(3))); p = d * k
    n = Vector([p[i] / r[i] ** 2 for i in range(3)]).normalized(); q = Vector((0, 0, 1)).rotation_difference(n) @ Quaternion((0, 0, 1), turn)
    if ring:
        import bmesh
        for g in range(3):
            a = tau * g / 3 + turn; off = q @ Vector((cos(a) * size, sin(a) * size, 0)); o = ball(c + p + off - n * .004, (size * .62, size * .36, .018), SPOT, parent, seg=20); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q @ Quaternion((0, 0, 1), a + pi / 2 - turn)
    else:
        o = ball(c + p, (size * stretch, size, .02), SPOT, parent, seg=24); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q

# ---------- барсёнок ----------
root = empty('root'); cub = empty('cub', (0, 0, 0), root)
BC, BR = (0, .25, .95), (.98, .82, 1.12)
ball(BC, BR, FUR, cub); ball((0, -.18, .92), (.7, .55, .9), CREAM, cub)
for a, z, s in [(-1.0, .5, .1), (-1.15, .1, .12), (-.95, -.3, .1), (1.0, .5, .1), (1.15, .1, .12), (.95, -.3, .1), (-1.45, .3, .1), (1.45, .3, .1), (-1.4, -.1, .09), (1.4, -.1, .09)]:
    spot(cub, BC, BR, (sin(a), -cos(a), z), s, ring=True, turn=a)
for s in (-1, 1): ball((s * .72, -.42, .16), (.36, .5, .22), FUR, cub); [ball((s * .72 + i * .15, -.88, .17), (.09, .08, .1), CREAM, cub, seg=24) for i in (-1, 0, 1)]

tail = empty('tail', (.72, .72, .35), cub)
TP = [(0, 0, 0), (.75, .15, .02), (1.22, .1, .55), (1.12, .0, 1.2), (1.38, -.05, 1.72)]
tailT = tube(TP, .25, FUR, tail, [.85, 1, 1.05, 1.08, .75], 14); tipT = ball((1.42, -.06, 1.82), (.24, .24, .27), SPOT, tail)
def bez(ps, t):  # точка на хвосте (для полос): сплайн Катмулла-Рома
    n = len(ps) - 1; i = min(int(t * n), n - 1); u = t * n - i; p = [Vector(ps[max(0, min(n, i + k))]) for k in (-1, 0, 1, 2)]
    return .5 * ((2 * p[1]) + (-p[0] + p[2]) * u + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * u * u + (-p[0] + 3 * p[1] - 3 * p[2] + p[3]) * u ** 3)
rings = []
for t in (.3, .44, .57, .7, .83):
    a, b = bez(TP, t), bez(TP, t + .02); o = ball(a, (.276, .276, .1), SPOT, tail, seg=32); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference((b - a).normalized()); rings.append(o)

head = empty('head', (0, .05, 1.95), cub)
HC, HR = (0, 0, .5), (1.12, .95, .92)
merge([ball(HC, HR, FUR), ball((-.62, -.28, .26), (.5, .5, .44), FUR), ball((.62, -.28, .26), (.5, .5, .44), FUR), ball((0, .05, .3), (.9, .8, .7), FUR)], FUR, head, .03, 14)
merge([ball((-.23, -.86, .2), (.3, .22, .23), CREAM), ball((.23, -.86, .2), (.3, .22, .23), CREAM), ball((0, -.8, .06), (.27, .2, .2), CREAM)], CREAM, head, .02, 6)
ball((0, -1.09, .34), (.125, .075, .085), NOSE, head)
tube([(-.24, -1.055, .14), (-.13, -1.1, .075), (0, -1.09, .17), (.13, -1.1, .075), (.24, -1.055, .14)], .017, INK, head, res=4)
ball((0, -1.02, .035), (.095, .05, .075), RED, head)
eyes = []
for s in (-1, 1):
    e = empty('eye', (s * .45, -.87, .56), head); eyes.append(e)
    ball((0, 0, 0), (.2, .09, .255), INK, e); ball((-.065, -.078, .1), (.07, .032, .082), SHINE, e, seg=24); ball((.07, -.08, -.09), (.034, .02, .038), SHINE, e, seg=16)
    tube([(s * .3, -.83, 1.0), (s * .43, -.79, 1.04), (s * .57, -.74, .985)], .034, SPOT, head, [.8, 1, .7], 4)
    ball((s * .76, -.79, .24), (.15, .05, .09), PINK, head, (0, 0, s * .55))
    for k in (-1, 0, 1): tube([(s * .42, -.98, .2 + k * .05), (s * .85, -1.0, .22 + k * .12), (s * 1.22, -.86, .2 + k * .2)], .011, WHITE, head, [1, .8, .2], 3)
ears = []
for s in (-1, 1):
    e = empty('ear', (s * .74, .02, 1.12), head); ears.append(e); e.rotation_euler = (0, s * .5, 0)
    ball((0, .03, .16), (.33, .17, .33), SPOT, e); ball((0, -.03, .15), (.285, .16, .285), FUR, e); ball((0, -.125, .13), (.19, .09, .2), PINK, e)
for d, s in [((-.45, -.62, .75), .07), ((.45, -.62, .75), .07), ((-.8, -.45, .55), .085), ((.8, -.45, .55), .085), ((-.95, -.2, .3), .08), ((.95, -.2, .3), .08), ((-.95, -.1, .72), .08), ((.95, -.1, .72), .08), ((0, -.8, .66), .055), ((-.2, -.76, .7), .055), ((.2, -.76, .7), .055)]:
    spot(head, HC, (HR[0] + .008, HR[1] + .008, HR[2] + .008), d, s, turn=d[0])

hat = empty('hat', (.04, .02, 1.32), head)
lathe([(0, -.12), (.6, -.12), (.625, -.08), (.62, .2), (.6, .25), (0, .25)], WHITE, hat); lathe([(.628, -.06), (.645, -.03), (.645, .03), (.628, .06)], RED, hat)
merge([ball((cos(a) * .42, sin(a) * .42, .52), .37, WHITE) for a in [tau * i / 7 for i in range(7)]] + [ball((0, 0, .68), .46, WHITE), ball((0, 0, .32), (.6, .6, .2), WHITE)], WHITE, hat, .03, 5)

scarf = empty('scarf', (0, -.02, 1.72), cub)
tube([(cos(a) * .74, sin(a) * .66 - .02, .05 * cos(a * 2)) for a in [tau * i / 10 for i in range(10)]], .17, RED, scarf, cyclic=True)
ball((.36, -.72, -.05), (.17, .14, .15), RED, scarf); tube([(.36, -.74, -.05), (.62, -.86, -.24), (.8, -.84, -.5)], .11, RED, scarf, [.8, 1.25, .35]); tube([(.36, -.74, -.05), (.4, -.9, -.32), (.44, -.92, -.55)], .1, RED, scarf, [.8, 1.25, .35])

# ---------- миска ----------
bowl = empty('bowl', (0, -1.42, .02), root)
lathe([(0, 0), (.46, 0), (.48, .1), (.5, .13), (.8, .3), (1.0, .56), (1.08, .86), (1.09, .9), (1.05, .91), (1.02, .86), (.94, .6), (.5, .3), (0, .24)], RED, bowl)
lathe([(1.052, .705), (1.066, .73), (1.081, .8), (1.08, .825)], WHITE, bowl)
for i in range(18):  # узор «қошқар мүйіз»: пара завитков
    a = tau * i / 18; n = Vector((cos(a), sin(a), 0)); t = Vector((-sin(a), cos(a), 0)); c = n * .955 + Vector((0, 0, .5))
    for s in (-1, 1):
        pts = [c + t * s * x + Vector((0, 0, z)) + n * (z * .5 + .02) for x, z in [(0, -.1), (.012, 0), (.05, .07), (.1, .06), (.105, .005), (.07, -.005)]]; tube(pts, .014, WHITE, bowl, res=3)
lathe([(0, .74), (1.0, .74)], BROTH, bowl)
for i in range(26):
    r0, a0, z = random.uniform(.25, .78), random.uniform(0, tau), random.uniform(.73, .83); cx, cy = random.uniform(-.14, .14), random.uniform(-.12, .12)
    tube([(cx + cos(a0 + k * .7) * r0, cy + sin(a0 + k * .7) * r0 * .95, z + .035 * sin(k * 1.9 + i)) for k in range(7)], .037, NOODLE, bowl, res=5)
egg = empty('egg', (.5, -.38, .9), bowl); egg.rotation_euler = (.55, .18, 0); ball((0, 0, 0), (.27, .21, .13), WHITE, egg); ball((0, 0, .06), (.135, .125, .085), YOLK, egg)
for i, (x, y, r) in enumerate([(-.1, -.66, .3), (.1, -.7, -.1), (-.3, -.58, .7)]): o = ball((x, y, .87), (.2, .13, .035), MEAT, bowl, (.5, .1 * i, r)); ball((x, y - .02, .885), (.15, .085, .03), mat(f'm{i}', 'A8583C', .4, .2), bowl, (.5, .1 * i, r))
for i in range(16): a, r = random.uniform(-2.6, -.4), random.uniform(.2, .8); o = lathe([(.035, -.02), (.05, -.02), (.05, .02), (.035, .02), (.035, -.02)], GREEN, bowl, (cos(a) * r, sin(a) * r, .9), 20); o.rotation_euler = (random.uniform(-.6, .6), random.uniform(-.6, .6), 0)

# ---------- лапы и палочки ----------
armL = tube([(0, 0, 0)] * 3, .235, FUR, root, [1, .95, .9]); pawL = empty('pawL', parent=root); ball((0, 0, 0), (.27, .27, .25), CREAM, pawL)
armR = tube([(0, 0, 0)] * 3, .235, FUR, root, [1, .95, .9]); pawR = empty('pawR', parent=root); ball((0, 0, 0), (.28, .26, .26), CREAM, pawR); [ball((-.1 + i * .1, -.2, .1 - abs(i - 1) * .02), (.085, .08, .085), CREAM, pawR, seg=20) for i in range(3)]
sticks = empty('sticks', parent=root)
for s in (-1, 1): tube([(-.62, 0, .3 + s * .055), (.98, 0, -.33 + s * .032)], .034, WOOD, sticks, [1.25, .75], 6)
strands = [(tube([(0, 0, 0)] * 5, .036, NOODLE, root, res=5), random.uniform(-.17, .17), random.uniform(-.06, .06), random.uniform(0, tau)) for _ in range(15)]

# ---------- летающая еда ----------
def food(loc, s, rot): e = empty('food', loc, root); e.scale = (s, s, s); e['s'] = s; e['rot'] = rot; e['loc'] = loc; return e
foods = []
f = food((-2.05, .5, 2.95), .5, (.35, .25, 0)); foods.append(f)  # бургер
lathe([(0, -.55), (.7, -.55), (.82, -.45), (.84, -.3), (.78, -.22), (0, -.22)], BUN, f); lathe([(0, -.22), (.8, -.22), (.88, -.12), (.88, -.05), (.8, .02), (0, .02)], MEAT, f)
tube([(cos(tau * i / 22) * (.86 + .05 * (i % 2)), sin(tau * i / 22) * (.86 + .05 * (i % 2)), .1 + .05 * (i % 2)) for i in range(22)], .07, GREEN, f, cyclic=True); lathe([(0, .02), (.9, .02), (.93, .05), (.9, .08), (0, .08)], CHEESE, f, steps=4); lathe([(0, .12), (.78, .12), (.78, .22), (0, .22)], RED, f)
lathe([(0, .22), (.84, .22), (.88, .32), (.8, .55), (.6, .75), (.32, .86), (0, .89)], BUN, f)
for i in range(34): a, r = i * 2.4, .1 + .62 * math.sqrt(i / 34); ball((cos(a) * r, sin(a) * r, .895 - .62 * r * r), (.045, .028, .02), DOUGH, f, (0, .7 * r, a), 12)
f = food((2.12, .4, 3.02), .46, (1.15, .15, .35)); foods.append(f)  # ролл с лососем
lathe([(0, -.5), (.74, -.5), (.78, -.46), (.78, .46), (.74, .5), (0, .5)], NORI, f); lathe([(0, .44), (.7, .44), (.71, .53), (.66, .56), (0, .56)], WHITE, f)
for i in range(70): a, r = i * 2.4, .3 + .36 * math.sqrt(i / 70); ball((cos(a) * r, sin(a) * r, .56), (.06, .035, .035), WHITE, f, (0, 0, i), 10)
ball((-.08, .05, .54), (.24, .19, .09), SALMON, f); ball((.16, -.08, .54), (.12, .1, .09), GREEN, f)
f = food((-2.3, .5, .62), .42, (.3, -.25, 0)); foods.append(f)  # манты
merge([ball((0, 0, 0), (.85, .85, .5), DOUGH)] + [ball((cos(tau * i / 9) * .34, sin(tau * i / 9) * .34, .36), (.17, .17, .3), DOUGH) for i in range(9)] + [ball((0, 0, .58), .2, DOUGH)], DOUGH, f, .035, 3)
f = food((-1.42, .9, 3.72), .4, (.5, .5, .4)); foods.append(f)  # перчик
tube([(-.6, 0, .35), (-.2, 0, .28), (.35, 0, 0), (.8, 0, -.5)], .27, RED, f, [.85, 1, .7, .06], 12); tube([(-.6, 0, .35), (-.8, 0, .42), (-.95, 0, .6)], .075, GREEN, f); ball((-.62, 0, .36), (.12, .24, .24), GREEN, f, (0, .2, 0))
f = food((1.5, .9, 3.82), .42, (.45, -.2, -.3)); foods.append(f)  # чашка кофе
lathe([(0, -.5), (.4, -.5), (.46, -.44), (.66, .1), (.72, .45), (.7, .48), (.66, .45), (.6, .1), (0, -.3)], RED, f); lathe([(0, .33), (.66, .33)], COFFEE, f); tube([(.62, 0, .3), (.98, 0, .28), (.98, 0, -.12), (.55, 0, -.2)], .075, RED, f); ball((0, 0, .335), (.3, .24, .015), CREAM, f)

# ---------- движение ----------
def back(t, s=1.9): t = max(0, min(1, t)); return 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2
def soft(t): t = max(0, min(1, t)); return t * t * (3 - 2 * t)
def pose(fr):
    p = (fr - IN) / LOOP * tau; k = lambda a, d: (fr - a) / d
    e = max(.001, back(k(13, 17), 2.1)) if fr > 13 else .001; drop = min(1, max(0, k(0, 13))) ** 2; lift = soft(k(24, 16))
    # миска падает и чуть сплющивается, герой выпрыгивает из-за неё
    hit = max(0, 1 - abs(fr - 14) / 4) if fr < 20 else 0
    bowl.location = (0, -1.42, .02 + (1 - drop) * 5.5); bowl.scale = (1 + hit * .1, 1 + hit * .1, 1 - hit * .16)
    sq = .022 * sin(p) + (.13 * sin((fr - 20) * .75) * math.exp(-(fr - 20) * .22) if 20 <= fr < IN else 0) * (1 - soft(k(34, 6)))
    cub.scale = ((1 - sq * .5) * e, (1 - sq * .5) * e, (1 + sq) * e)
    head.rotation_euler = (.05 + .035 * sin(p * 2), .055 * sin(p), .1 * sin(p + .6)); head.location = (0, .05, 1.95 + .02 * sin(p + .4))
    hk = 1 - min(1, max(0, k(24, 11))) ** 2; hat.location = (.04, .02, 1.32 + hk * 3.4 + .012 * sin(p - .5)); hat.rotation_euler = (-.1 + hk * .5, .1 + .025 * sin(p - .6) + hk * .6, 0)
    tail.rotation_euler = (0, .12 * sin(p) + .05 * sin(p * 2), .22 * sin(p + .8))
    tw = max(0, sin(p * 1 - 1)) ** 12 * sin((fr - IN) * 1.4) * .16
    for i, (o, s) in enumerate(zip(ears, (-1, 1))): o.rotation_euler = (0, s * .5 + (tw if i else -tw * .4), 0)
    q = (fr - IN) % LOOP; blink = max(max(0, 1 - abs(q - c) / 2.6) for c in (22, 29, 58)) if fr >= IN else 0
    for o in eyes: o.scale = (1 + blink * .12, 1, 1 - blink * .9)
    z = 0
    # левая лапа держит миску, правая поднимает лапшу
    hold = Vector((1.02, -1.35, .62 + .012 * sin(p))); armL.location = armR.location = (0, 0, 0); move(armL, [(.78, -.2, 1.42 + z), (1.2, -.8, 1.0 + z * .8), hold]); pawL.location = hold
    up = lift * (.3 + .13 * sin(p)); hand = Vector((-1.42, -1.2, 1.32 + up + z * .9)); move(armR, [(-.78, -.15, 1.42 + z), (-1.3, -.5, 1.12 + up * .4 + z), hand]); pawR.location = hand; pawR.rotation_euler = (0, .25 + .06 * sin(p), 0)
    sticks.location = hand + Vector((.12, -.24, .1)); sticks.rotation_euler = (0, -.16 + .06 * sin(p), .06)
    tip = sticks.location + Vector((.82, 0, -.13 + .03 * sin(p)))
    base = bowl.matrix_basis.translation.z + .78
    for t, x, y, h in strands:
        w = .035 * sin(p + h) * lift; top = tip.z + .05; low = min(base, top - .05); lx = -.5 + x * 1.5
        move(t, [(tip.x + x * .75 - .03, tip.y + .09, top - .5 * (top - low) * .5), (tip.x + x * .75, tip.y, top + .035), (tip.x + x * .75 + .02, tip.y - .1 + y, top - .1), (tip.x + (lx - tip.x) * .4 + x * .3 + w, tip.y - .06 + y, (top + low) / 2), (lx, -1.75 + y * 2, low)])
        t.scale = (1, 1, 1) if lift > .02 else (0, 0, 0)
    for o in (armL, armR, pawL, pawR, sticks): o.location = o.location * e; o.scale = (e, e, e)  # растут вместе с героем
    for i, f in enumerate(foods):
        g = back(k(20 + i * 1.4, 14), 1.5); c = Vector((0, .4, 1.6)); L = Vector(f['loc']); ph = i * 1.9
        f.location = c.lerp(L, g) + Vector((.05 * cos(p + ph), 0, .1 * sin(p + ph))); s = f['s'] * max(.0001, min(1.15, g)); f.scale = (s, s, s)
        r = f['rot']; f.rotation_euler = (r[0] + .14 * sin(p + ph), r[1] + .16 * cos(p + ph), r[2] + .2 * sin(p + ph + 1) + (1 - min(1, g)) * 4)

# ---------- свет, камера, рендер ----------
def area(loc, size, power, color=(1, 1, 1)):
    l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = power; l.color = color; o = link(bpy.data.objects.new('a', l), smooth=False); o.location = loc; o.rotation_euler = (Vector((0, 0, 1.7)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
area((-4.5, -5.5, 6.5), 4, 520, (1, .97, .92)); area((5.5, -3, 3.2), 4, 150, (1, .93, .82)); area((3, 5, 5.5), 3, 420, (1, .95, .85)); area((-4, 4, 4), 3, 260)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, .96, .88, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
cam = bpy.data.cameras.new('c'); cam.lens = 88; co = link(bpy.data.objects.new('c', cam), smooth=False); co.location = (0, -14.2, 3.1); co.rotation_euler = (Vector((.0, 0, 2.17)) - co.location).to_track_quat('-Z', 'Y').to_euler(); sc.camera = co
sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA'):
    try: pr.compute_device_type = kind; pr.get_devices(); break
    except Exception: pass
for d in pr.devices: d.use = d.type == pr.compute_device_type
print('рендер на', [d.name for d in pr.devices if d.use], pr.compute_device_type)
sc.cycles.device = 'GPU'; sc.cycles.samples = int(SAMPLES); sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPTIX'; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .03; sc.cycles.max_bounces = 6; sc.render.use_persistent_data = True
sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
sc.render.resolution_x = sc.render.resolution_y = int(SIZE); sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
a, _, b = FRAMES.partition('-')
for fr in ([int(x) for x in FRAMES.split(',')] if ',' in FRAMES else range(int(a), int(b or a) + 1)):
    pose(fr); sc.render.filepath = f'{OUT}/{fr:03d}.png'; bpy.ops.render.render(write_still=True)
