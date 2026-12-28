# Две тарелки для сцен на главной: blender -b --factory-startup -P scripts/plate.py -- <папка>
import bpy, math, sys
out = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 96; S.render.film_transparent = True
S.render.resolution_x, S.render.resolution_y = 1200, 720; S.view_settings.view_transform = 'Standard'
try:
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = True
    S.cycles.device = 'GPU'
except Exception as e: print('CPU', e)
# профиль тарелки, вращаем вокруг оси
prof = [(0, .10), (1.25, .10), (1.42, .12), (1.62, .22), (1.86, .33), (1.93, .35), (1.96, .325), (1.90, .27), (1.62, .12), (1.3, 0), (0, 0)]
N = 160; v = []; f = []
for i in range(N):
    a = 2 * math.pi * i / N; v += [(r * math.cos(a), r * math.sin(a), z) for r, z in prof]
k = len(prof)
for i in range(N):
    for j in range(k - 1): a, b = i * k + j, ((i + 1) % N) * k + j; f.append((a, b, b + 1, a + 1))
me = bpy.data.meshes.new('plate'); me.from_pydata(v, [], f); me.validate(); o = bpy.data.objects.new('plate', me); S.collection.objects.link(o)
bpy.context.view_layer.objects.active = o; o.select_set(True)
w = o.modifiers.new('w', 'WELD'); w.merge_threshold = .0005; b = o.modifiers.new('s', 'SUBSURF'); b.levels = b.render_levels = 2
for q in me.polygons: q.use_smooth = True
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
m = bpy.data.materials.new('glaze'); m.use_nodes = True; B = m.node_tree.nodes['Principled BSDF']; me.materials.append(m)
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .45
def area(loc, size, e):
    l = bpy.data.lights.new('l', 'AREA'); l.size = size; l.energy = e; x = bpy.data.objects.new('l', l); x.location = loc; S.collection.objects.link(x)
    t = x.constraints.new('TRACK_TO'); t.target = o; t.track_axis = 'TRACK_NEGATIVE_Z'; t.up_axis = 'UP_Y'
area((-3.5, 2.5, 4), 2.5, 260); area((4, -3, 3.5), 3, 90)
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 4.05; x = bpy.data.objects.new('c', c); S.collection.objects.link(x); S.camera = x
e = math.radians(33); x.location = (0, -10 * math.cos(e), 10 * math.sin(e) + .16); x.rotation_euler = (math.pi / 2 - e, 0, 0)
for name, col, rough in (('dark', (.012, .013, .015, 1), .28), ('light', (.86, .84, .80, 1), .25)):
    B.inputs['Base Color'].default_value = col; B.inputs['Roughness'].default_value = rough; S.render.filepath = f'{out}/plate-{name}.png'; bpy.ops.render.render(write_still=True)
