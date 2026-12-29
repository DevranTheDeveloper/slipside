# Kapak ve paylaşım görselleri: oyunun kendi araç modelleriyle gece sokağı, Cycles ile çizilir.
# kullanım: python3 blender/kapak.py çıktı.png en boy [örnek]  (sahne: kapak | yukleme)
import bpy, os, sys, math, random
from mathutils import Vector as V
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); random.seed(4)
OUT, W, H = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); N = int(sys.argv[4]) if len(sys.argv) > 4 else 96; KIND = sys.argv[5] if len(sys.argv) > 5 else 'kapak'
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = N; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.render.resolution_x, sc.render.resolution_y = W, H; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .7
def lin(h): return tuple((lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)) + (1,)
def mat(name, col='#808080', r=.5, m=0., e=None, es=0., coat=0., a=1., tr=0.):
    q = bpy.data.materials.new(name); q.use_nodes = True; b = q.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .03; b.inputs['Alpha'].default_value = a; b.inputs['Transmission Weight'].default_value = tr
    if e: b.inputs['Emission Color'].default_value = lin(e); b.inputs['Emission Strength'].default_value = es
    return q
BASE = dict(black=mat('b', '#08090a', .7), trim=mat('t', '#0c0d0f', .35), line=mat('l', '#050505', .9), chrome=mat('c', '#d5dadd', .12, 1), carbon=mat('k', '#17191c', .3, .3, coat=1), mesh=mat('m', '#0b0d0f', .5, .4), cover=mat('cv', '#ffffff', .03, 0, a=.12), lamp=mat('la', '#ffffff', .2, 0, '#dfeaff', 34), drl=mat('d', '#ffffff', .2, 0, '#dfeaff', 14), reflect=mat('r', '#c4ccd0', .08, 1), amber=mat('a', '#ff7a10', .3, 0, '#ff7a10', .8), tail=mat('ta', '#7a0508', .15, 0, '#ff0a10', .5), tailOn=mat('to', '#ff1418', .2, 0, '#ff1418', 9), rev=mat('rv', '#c9ced2', .2), seat=mat('s', '#141618', .9), screen=mat('sc', '#57c8ff', .5, 0, '#57c8ff', 1), tyre=mat('ty', '#0d0e0f', .85), disc=mat('di', '#8d9296', .3, .9), glass=mat('g', '#0b1114', .03, .2, a=.72))
def imp(name):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{ROOT}/site/models/{name}.glb'); return [o for o in bpy.data.objects if o not in old]
def car(cid, paint, at, yaw, parts, rim=1, size=2, wide=0, rimcol='#c3c8cb', caliper='#b3122a', steer=0., metal=.3, drop=.07, rough=.32):
    import json
    obs = imp(cid); meta = json.loads(next(o for o in obs if o.name.startswith('meta'))['json']); want = {'body', 'koltuk0', *parts}; M = dict(BASE, paint=mat('p' + cid, paint, rough, metal, coat=1), rim=mat('ri' + cid, rimcol, .25, .9), caliper=mat('ca' + cid, caliper, .4)); root = bpy.data.objects.new(cid, None); bpy.context.collection.objects.link(root)
    def dress(o):
        for s in o.material_slots: s.material = M.get(s.material.name.split('.')[0], BASE['black'])
    for o in obs:
        if o.type != 'MESH' or o.name.split('.')[0] not in want: bpy.data.objects.remove(o); continue
        dress(o); o.parent = root; o.location.z -= drop
    ws = imp('tekerler'); R = meta['wheelR']; rr = R - [.108, .080, .052][size] * R / .34; off = [0, .012, .06][wide] + .01
    for nm, sx in ((f'rim{rim}', rr / .25), (f'tyre{size}', R / .34), ('disc', rr * .74), ('caliper', rr * .74)):
        src = next(o for o in ws if o.name.split('.')[0] == nm); dress(src)
        for x, fr in ((meta['xf'], 1), (meta['xr'], 0)):
            for sd in (1, -1):                                   # oyun +z = Blender -y
                e = bpy.data.objects.new('w', None); bpy.context.collection.objects.link(e); e.parent = root; e.location = (x, -sd * (meta['wheelZ'][0] + off), R); e.rotation_euler = (0, 0, (0 if sd > 0 else math.pi) + (steer if fr else 0)); d = src.copy(); bpy.context.collection.objects.link(d); d.parent = e; d.location = src.location * 1; d.location.x *= sx; d.location.z *= sx; d.scale = (src.scale.x * sx, src.scale.y * (1.14 if wide == 2 else 1) if nm[0] in 'rt' else src.scale.y, src.scale.z * sx)
    for o in ws: bpy.data.objects.remove(o)
    root.location = at; root.rotation_euler = (0, 0, yaw); return root
def light(kind, at, col, power, size=.3, aim=None, spot=1.2):
    l = bpy.data.lights.new('l', kind); l.color = lin(col)[:3]; l.energy = power
    if kind == 'AREA': l.size = size
    else: l.shadow_soft_size = size
    if kind == 'SPOT': l.spot_size = spot; l.spot_blend = .6
    o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = at
    if aim: o.rotation_euler = (V(aim) - V(at)).to_track_quat('-Z', 'Y').to_euler()
    return o
def box(size, at, m, rz=0.): bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=(0, 0, rz)); o = bpy.context.object; o.scale = size; o.data.materials.append(m); return o
# ıslak asfalt: su birikintisi pürüzü gürültüyle
g = mat('yol', '#0d0f11', .4); nt = g.node_tree; b = nt.nodes['Principled BSDF']; tc = nt.nodes.new('ShaderNodeTexCoord'); n1 = nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = .45; n1.inputs['Detail'].default_value = 6; r1 = nt.nodes.new('ShaderNodeMapRange'); r1.inputs[1].default_value, r1.inputs[2].default_value, r1.inputs[3].default_value, r1.inputs[4].default_value = .44, .60, .05, .42; n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 60; n2.inputs['Detail'].default_value = 4; bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .22; bp.inputs['Distance'].default_value = .012
for a, c in ((tc.outputs['Object'], n1.inputs['Vector']), (tc.outputs['Object'], n2.inputs['Vector']), (n1.outputs[0], r1.inputs[0]), (r1.outputs[0], b.inputs['Roughness']), (n2.outputs[0], bp.inputs['Height']), (bp.outputs[0], b.inputs['Normal'])): nt.links.new(a, c)
bpy.ops.mesh.primitive_plane_add(size=160); bpy.context.object.data.materials.append(g)
# sokak: iki yanda koyu cepheler, tek tük ışıklı pencere, arkada taş kule
wall = [mat('w%d' % i, c, .85) for i, c in enumerate(('#23262a', '#2b2826', '#1d2225', '#302b28'))]; lit = [mat('i%d' % i, '#000000', .5, 0, c, s) for i, (c, s) in enumerate((('#ffb060', 5), ('#ffd9a0', 3), ('#9fc7d8', 2)))]; dark = mat('dk', '#07090b', .15, .3); lime = mat('lime', '#000000', .5, 0, '#c6ff3d', 14); road = mat('serit', '#8d8d84', .6); curb = mat('krb', '#34373a', .8)
for sd in (-1, 1):
    x = 14.
    while x > -64:
        w = random.uniform(6, 10); h = random.uniform(8, 15); y = sd * 9.4; box((w - .1, 6, h), (x - w / 2, y + sd * 3, h / 2), random.choice(wall)); fl = int(h / 3)
        for f in range(fl):
            for k in range(int(w / 1.9)):
                X, Z = x - 1.2 - k * 1.9, 1.7 + f * 3.05
                if X < x - w + .7: continue
                box((1.12, .10, 1.72), (X, y - sd * .02, Z), curb); box((.9, .12, 1.5), (X, y - sd * .04, Z), random.choice(lit) if random.random() < (.30 if f else .42) else dark)
            if random.random() < .5: box((w * .8, .5, .10), (x - w / 2, y - sd * .2, 3.0 + f * 3.05), curb)
        x -= w
    box((90, 2.4, .16), (-25, sd * 8.2, .08), curb)
for i in range(16): box((2.2, .12, .006), (12 - i * 5, 0, .004), road)
if KIND == 'kapak':
    bpy.ops.mesh.primitive_cylinder_add(radius=5.2, depth=26, location=(-88, 5, 17), vertices=48); bpy.context.object.data.materials.append(wall[3]); bpy.ops.mesh.primitive_cone_add(radius1=5.6, depth=10, location=(-88, 5, 35), vertices=48); bpy.context.object.data.materials.append(wall[2]); bpy.ops.mesh.primitive_torus_add(major_radius=5.5, minor_radius=.35, location=(-88, 5, 29.5)); bpy.context.object.data.materials.append(lit[0])
for i, x in enumerate((9, -3, -17, -33, -50)):
    sd = 1 if i % 2 else -1; bpy.ops.mesh.primitive_cylinder_add(radius=.07, depth=6.4, location=(x, sd * 7.3, 3.2)); bpy.context.object.data.materials.append(dark); box((.9, .24, .10), (x, sd * 6.7, 6.4), dark); box((.6, .16, .02), (x, sd * 6.6, 6.34), mat('sod%d' % i, '#000000', .5, 0, '#ff9a3c', 60)); light('SPOT', (x, sd * 6.6, 6.3), '#ff9a3c', 1500, .25, (x, sd * 3.6, 0), 2.2)
box((.08, 5.2, .10), (-9, 9.2, 4.2), lime); box((4.6, .10, .12), (-2.5, 9.25, 3.4), lime); light('AREA', (-2.5, 8.6, 3.3), '#c6ff3d', 260, 3, (-2, 2, 0))
light('AREA', (10, -8, 4.5), '#8fc0d4', 1500, 5, (0, -1, .5)); light('AREA', (9, 5, 2.4), '#ffb070', 420, 2.5, (1, -1, .6)); light('AREA', (3, 3, 9), '#9db7c4', 260, 6, (0, 0, 0))
wo = bpy.data.worlds.new('w'); sc.world = wo; wo.use_nodes = True; wo.node_tree.nodes['Background'].inputs[0].default_value = lin('#1a2a33'); wo.node_tree.nodes['Background'].inputs[1].default_value = .55
fog = mat('sis'); nt = fog.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); v = nt.nodes.new('ShaderNodeVolumePrincipled'); v.inputs['Density'].default_value = .012; v.inputs['Color'].default_value = lin('#9fb0b8'); nt.links.new(v.outputs[0], o.inputs['Volume']); f = box((130, 40, 22), (-45, 0, 11), fog)
sc.cycles.volume_step_rate = 4 if hasattr(sc.cycles, 'volume_step_rate') else None
def beams(root):
    for s in (-1, 1): p = root.matrix_world @ V((2.2, s * .6, .62)); q = root.matrix_world @ V((14, s * .9, -.2)); light('SPOT', p, '#dfeaff', 900, .06, q, .9)
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); sc.camera = co
if KIND == 'kapak':
    A = car('volken', '#9aa3a8', (1.3, -1.7, 0), .16, ['front2', 'rear2', 'skirt2', 'wide2', 'hood2', 'spoiler3', 'exhaust1'], 3, 2, 2, '#d5dadd', steer=-.34, metal=.55)
    B = car('miravel', '#a01024', (-4.6, 2.2, 0), -.02, ['front1', 'rear1', 'skirt1', 'exhaust1', 'hood1'], 4, 2, 0); C = car('ardeno', '#0d3f8a', (-8.6, -2.3, 0), .02, ['front2', 'rear2', 'skirt2', 'exhaust1', 'wide1'], 1, 2, 1)
    bpy.context.view_layer.update(); [beams(q) for q in (A, B, C)]; co.location = (8.6, -4.6, .92); aim = V((-.6, -.2 if W / H > 1.3 else -1.4, .95)); cam.lens = 38
co.rotation_euler = (aim - co.location).to_track_quat('-Z', 'Y').to_euler(); cam.dof.use_dof = True; cam.dof.focus_distance = (A.location - co.location).length - 1.6; cam.dof.aperture_fstop = 1.8
sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = os.path.abspath(OUT); bpy.ops.render.render(write_still=True)
