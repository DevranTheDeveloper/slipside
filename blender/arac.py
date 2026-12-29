# Slipside araç kitaplığı: gövdeyi özellik çizgilerinden örer, panelleri keser, far ve ızgarayı oyar, GLB yazar.
# Eksenler oyundaki gibi yazılır: x ileri, y yukarı, z yana (metre). Blender'a geçiş yalnızca dışa aktarırken yapılır.
# Yarım gövde (z >= 0) çizilir, sonda aynalanır.
import bpy, bmesh, json, math, os, sys
from mathutils import Vector as V, Matrix
from mathutils.geometry import tessellate_polygon
from mathutils.bvhtree import BVHTree

MATS = ['paint', 'black', 'trim', 'line', 'chrome', 'carbon', 'mesh', 'glass', 'cover', 'lamp', 'drl', 'reflect', 'amber', 'tail', 'tailOn', 'rev', 'seat', 'screen', 'caliper', 'rim', 'tyre', 'disc']
M = {n: i for i, n in enumerate(MATS)}
SADE = .7                                                       # bu açıdan (derece) düz sayılan komşu yüzler birleşir
clamp = lambda v, a=0., b=1.: max(a, min(b, v))
lerp = lambda a, b, t: a + (b - a) * t
smooth = lambda t: (lambda q: q * q * (3 - 2 * q))(clamp(t))
bump = lambda v, c, w: math.exp(-((v - c) / w) ** 2)


def curve(pts, s=1.0):
    """Noktalardan tek değerli eğri. s=1 yumuşak (taşmayan kübik), s=0 kırık çizgi. Sayı verilirse sabit."""
    if callable(pts): return pts
    if isinstance(pts, (int, float)): return lambda x: pts
    p = sorted(pts); n = len(p); d = [(p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]) for i in range(n - 1)]
    m = [d[0]] + [0 if d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]) for i in range(1, n - 1)] + [d[-1]]
    def f(x):
        if x <= p[0][0]: return p[0][1]
        if x >= p[-1][0]: return p[-1][1]
        i = 0
        while x > p[i + 1][0]: i += 1
        h = p[i + 1][0] - p[i][0]; t = (x - p[i][0]) / h; L = lerp(p[i][1], p[i + 1][1], t); t2, t3 = t * t, t * t * t
        return lerp(L, (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * h * m[i + 1], s)
    return f


def rounded(poly, r, n=4):
    """Köşeleri yuvarlatılmış çokgen. r tek sayı ya da köşe başına liste."""
    out = []; k = len(poly)
    for i, p in enumerate(poly):
        a, b, c = V(poly[i - 1]), V(p), V(poly[(i + 1) % k]); q = r[i] if isinstance(r, (list, tuple)) else r
        if q <= 0: out.append(tuple(b)); continue
        u, w = (a - b), (c - b); q1 = min(q, u.length * .48, w.length * .48); s, e = b + u.normalized() * q1, b + w.normalized() * q1
        for j in range(n + 1): t = j / n; out.append(tuple(s * (1 - t) ** 2 + b * 2 * t * (1 - t) + e * t * t))
    return out


def circle(cx, cy, r, n=20, sx=1, a0=0): return [(cx + math.cos(a0 + i / n * math.tau) * r * sx, cy + math.sin(a0 + i / n * math.tau) * r) for i in range(n)]


class Part:
    """Bir model düğümü. Yüzler malzeme sırasını ve panel kimliğini taşır."""
    def __init__(s, name): s.name = name; s.bm = bmesh.new(); s.pan = s.bm.faces.layers.int.new('pan'); s.solo = False
    def grid(s, rows, mat, flip=False):
        vs = [[s.bm.verts.new(p) for p in r] for r in rows]; out = []
        for i in range(len(vs) - 1):
            for j in range(len(vs[0]) - 1):
                q = [vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]]
                if (q[0].co - q[1].co).length < 1e-6: q = q[1:]
                elif (q[2].co - q[3].co).length < 1e-6: q = q[:3]
                if flip: q = q[::-1]
                try: f = s.bm.faces.new(q); f.material_index = M[mat]; out.append(f)
                except ValueError: pass
        return out
    def poly(s, pts, mat):
        f = s.bm.faces.new([s.bm.verts.new(p) for p in pts]); f.material_index = M[mat]; return f
    def _prim(s, bm2, mat, mtx=None):
        me = bpy.data.meshes.new('t'); bm2.to_mesh(me); bm2.free(); old = set(s.bm.faces)   # silinen yüzlerin yeri yeniden dolar, sıra numarasına güvenilmez
        if mtx: me.transform(mtx)
        s.bm.from_mesh(me); bpy.data.meshes.remove(me); fs = [f for f in s.bm.faces if f not in old]
        for f in fs: f.material_index = M[mat]
        return fs
    def box(s, size, at, mat, bev=.004, rot=(0, 0, 0), seg=1):
        """size/at (x,y,z); rot radyan (x,y,z). bev kenar yumuşatma."""
        b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, verts=b.verts, vec=size)
        if bev: bmesh.ops.bevel(b, geom=b.edges[:], offset=min(bev, min(size) * .45), segments=seg, affect='EDGES', profile=.5)
        return s._prim(b, mat, _tr(at, rot))
    def cyl(s, r, l, at, mat, axis='z', r2=None, seg=16, caps=True, rot=(0, 0, 0)):
        b = bmesh.new(); bmesh.ops.create_cone(b, cap_ends=caps, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=l)
        a = {'z': Matrix(), 'x': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'y': Matrix.Rotation(-math.pi / 2, 4, 'X')}[axis]
        return s._prim(b, mat, _tr(at, rot) @ a)
    def ball(s, r, at, mat, scale=(1, 1, 1), seg=12, rot=(0, 0, 0)):
        b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=seg, v_segments=max(6, seg // 2 + 1), radius=r); return s._prim(b, mat, _tr(at, rot) @ Matrix.Diagonal((*scale, 1)))
    def lathe(s, prof, at, mat, axis='z', seg=24, rot=(0, 0, 0), arc=math.tau):
        """prof [(yarıçap, eksen boyunca)]"""
        rows = []
        for i in range(seg + 1):
            a = i / seg * arc; c, q = math.cos(a), math.sin(a)
            rows.append([V((r * c, r * q, h) if axis == 'z' else (h, r * q, r * c) if axis == 'x' else (r * q, h, r * c)) for r, h in prof])
        T = _tr(at, rot); return s.grid([[T @ p for p in r] for r in rows], mat)
    def tube(s, path, r, mat, seg=8, closed=False):
        """Yol boyunca boru. r tek sayı ya da nokta başına liste."""
        P = [V(p) for p in path]; n = len(P); rows = []; up = V((0, 1, 0))
        for i in range(n):
            a, b = P[i - 1 if i or closed else 0], P[(i + 1) % n if i < n - 1 or closed else n - 1]; t = (b - a).normalized(); u = t.cross(up)
            u = (u if u.length > .05 else t.cross(V((0, 0, 1)))).normalized(); w = u.cross(t).normalized(); q = r[i] if isinstance(r, (list, tuple)) else r
            rows.append([P[i] + (u * math.cos(k / seg * math.tau) + w * math.sin(k / seg * math.tau)) * q for k in range(seg + 1)])
        if closed: rows.append(rows[0])
        return s.grid(rows, mat)
    def plate(s, pts, mat, thick, axis=(0, 1, 0), bev=.003):
        """Düz ya da eğri kenarlı levha: pts üst yüz, thick kadar axis tersine kalınlaşır."""
        b = bmesh.new(); f = b.faces.new([b.verts.new(p) for p in pts]); r = bmesh.ops.extrude_face_region(b, geom=[f]); d = V(axis) * -thick
        for v in r['geom']:
            if isinstance(v, bmesh.types.BMVert): v.co += d
        bmesh.ops.recalc_face_normals(b, faces=b.faces)
        if bev: bmesh.ops.bevel(b, geom=b.edges[:], offset=min(bev, thick * .4), segments=1, affect='EDGES')
        return s._prim(b, mat)


def _tr(at, rot): return Matrix.Translation(at) @ Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X')

# --- izdüşümler: yüzey noktası → kesim düzlemi (u, v)
SIDE = ((1, 0, 0), (0, 1, 0), (0, 0, 1))                       # (x, y), +z yönüne bakar
TOP = ((1, 0, 0), (0, 0, 1), (0, 1, 0))                        # (x, z), yukarı bakar
def FRONT(yaw=0, x0=0):
    """(z, y) düzlemi, +x yönüne bakar; yaw köşeye doğru çevirir (radyan). u, x0'daki orta noktadan dışa ölçülür: yaw verince x0 = burun x'i yaz."""
    c, s = math.cos(yaw), math.sin(yaw); return ((-s, 0, c), (0, 1, 0), (c, 0, s), (x0, 0, 0))
def REAR(yaw=0, x0=0):
    c, s = math.cos(yaw), math.sin(yaw); return ((s, 0, c), (0, 1, 0), (-c, 0, s), (x0, 0, 0))
def _proj(p): return V(p[0]), V(p[1]), V(p[2]), V(p[3]) if len(p) > 3 else V()


def region(part, proj, poly, keep=None, facing=.05, deep=None):
    """Çokgeni yüzeye izdüşürüp keser, içeride kalan yüzleri döndürür. keep(face) → aday mı. İçbükey çokgen üçgenlere bölünür."""
    U, W, N, O = _proj(proj); bm = part.bm; bm.normal_update(); keep = keep or (lambda f: f.material_index == 0); ok = lambda f: f.normal.dot(N) > facing and keep(f)   # keep verilmezse yalnızca boyalı yüzler
    P = [V((*p[:2], 0)) for p in poly]; area = sum(P[i - 1].x * P[i].y - P[i].x * P[i - 1].y for i in range(len(P)))
    if area < 0: P.reverse()
    conv = all((P[i] - P[i - 1]).cross(P[(i + 1) % len(P)] - P[i]).z > -1e-7 for i in range(len(P))); pieces = [P] if conv else []
    if not conv:
        for t in tessellate_polygon([P]):
            q = [P[i] for i in t]; pieces.append(q if (q[1] - q[0]).cross(q[2] - q[0]).z > 0 else q[::-1])
    done = []
    for pc in pieces:
        lo = V((min(p.x for p in pc), min(p.y for p in pc))); hi = V((max(p.x for p in pc), max(p.y for p in pc)))
        def near(f):
            a = [(v.co - O).dot(U) for v in f.verts]; b = [v.co.dot(W) for v in f.verts]; return max(a) > lo.x and min(a) < hi.x and max(b) > lo.y and min(b) < hi.y
        inside = [f for f in bm.faces if ok(f) and near(f)]
        for i in range(len(pc)):
            a, b = pc[i], pc[(i + 1) % len(pc)]; e = b - a
            if e.length < 1e-7: continue
            n2 = V((-e.y, e.x)).normalized(); no = U * n2.x + W * n2.y; co = O + U * a.x + W * a.y
            geom = list({x for f in inside for x in (*f.verts, *f.edges)}) + inside
            r = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, dist=1e-5)
            fs = [g for g in r['geom'] if isinstance(g, bmesh.types.BMFace) and g.is_valid]
            inside = [f for f in set(fs) if (f.calc_center_median() - co).dot(no) > 1e-7]
        done += inside
    return [f for f in dict.fromkeys(done) if f.is_valid]


def rim_edges(faces):
    """Bölgenin çevre kenarları; ayna ekseni (z=0) üzerindekiler sayılmaz."""
    s = set(faces); return [e for e in {e for f in faces for e in f.edges} if sum(f in s for f in e.link_faces) == 1 and max(abs(v.co.z) for v in e.verts) > 2e-4]


def take(part, faces, mat, dest=None, push=0., axis=None):
    """Yüzleri kopyalar (kaynakta kalır). push yüzey normali ya da axis boyunca öteler."""
    d = dest or part; mp = {}; out = []; part.bm.normal_update()
    for f in faces:
        q = []
        for v in f.verts:
            if v not in mp:
                n = V(axis) if axis else sum((g.normal for g in v.link_faces if g in faces), V()).normalized(); mp[v] = d.bm.verts.new(v.co + n * push)
            q.append(mp[v])
        g = d.bm.faces.new(q); g.material_index = M[mat]; out.append(g)
    return out, mp


def recess(part, faces, depth, axis, wall='black', back='black', cover='cover', bezel=0., bezel_mat='trim', dest=None, shrink=.0, flat=0.):
    """Bölgeyi oyar: arka yüz + yan duvarlar + (istenirse) saydam kapak ve çerçeve. axis: içeri yön. Kaynak yüzler silinir.
    shrink: arka yüz ağızdan ne kadar dar. flat: arka yüzü düzleme yaklaştırır (0-1)."""
    faces = list(dict.fromkeys(faces))
    if not faces: raise ValueError('recess: bölge boş, çokgen yüzeye denk gelmiyor')
    d = dest or part; ax = V(axis).normalized(); rim = rim_edges(faces); keep = set(faces)
    bk, mp = take(part, faces, back, d, depth, ax); c = sum((v.co for v in mp.values()), V()) / len(mp)
    for v in mp.values():
        o = v.co - c; h = o.dot(ax); v.co = c + (o - ax * h) * (1 - shrink) + ax * h * (1 - flat)
    fr = {}; sn = {}
    for e in rim:
        for v in e.verts:
            if v not in fr: sn[v] = sum((g.normal for g in v.link_faces if g in keep), V()).normalized(); fr[v] = d.bm.verts.new(v.co)
    for e in rim:
        f0 = [f for f in e.link_faces if f in keep][0]; a, b = e.verts; L = [l for l in f0.loops if l.edge == e][0]
        if L.vert != a: a, b = b, a
        g = d.bm.faces.new([fr[a], fr[b], mp[b], mp[a]]); g.material_index = M[wall]
    if cover: take(part, faces, cover, d, -.003)
    if bezel:                                                   # ağız çevresinde ince, hafif taşan çerçeve
        cen = sum((v.co for v in fr), V()) / len(fr); o1, o2 = {}, {}
        for v in fr:
            es = [e for e in v.link_edges if e in rim]; t = V()
            for e in es:
                f0 = [f for f in e.link_faces if f in keep][0]; ed = (e.verts[1].co - e.verts[0].co).normalized(); q = f0.calc_center_median() - e.verts[0].co; q -= ed * q.dot(ed); t += q.normalized()
            t.normalize(); o1[v] = d.bm.verts.new(v.co + sn[v] * .004); o2[v] = d.bm.verts.new(v.co + t * bezel + sn[v] * .002)
        for e in rim:
            f0 = [f for f in e.link_faces if f in keep][0]; a, b = e.verts; L = [l for l in f0.loops if l.edge == e][0]
            if L.vert != a: a, b = b, a
            for A, B in ((fr, o1), (o1, o2)): g = d.bm.faces.new([A[a], A[b], B[b], B[a]]); g.material_index = M[bezel_mat]
    bmesh.ops.delete(part.bm, geom=faces, context='FACES'); return bk


class Shell:
    """Çevreyi saran duvar + üst yüzey. Alt gövde ve kabin aynı sınıfla örülür.
    lines: alttan üste özellik çizgileri [(y(x), içeri(x), keskin?)]; içeri = half(x)'ten ne kadar dar (m).
    nose/tail: y → uç x (orta eksende). corner=(ön, arka) köşe boyu, sq=(ön, arka) düzlük üssü (büyük = küt, 2 = yuvarlak).
    height(x, z): üst yüzey. r: omuz yuvarlaması. extra(x, y): yanda ek taşma (çamurluk şişkinliği)."""
    def __init__(s, half, lines, nose, tail, height, corner=(.5, .5), sq=(3.5, 3.5), r=.05, extra=None, cols=(34, 13, 13), rows=4, top=8, arc=4, dense=()):
        s.half = curve(half); s.lines = [(curve(a), curve(b), k) for a, b, k in lines]; s.nose = curve(nose); s.tail = curve(tail); s.height = height; s.corner = corner; s.sq = sq; s.r = r; s.extra = extra or (lambda x, y: 0); s.cols = cols; s.nrow = rows; s.ntop = top; s.arc = arc; s.dense = dense; s._ys = [lerp(s.lines[0][0](0), s.lines[-1][0](0), i / 12) for i in range(13)]
    def inset(s, x, y):
        L = [(a(x), b(x), k) for a, b, k in s.lines]
        if y <= L[0][0]: return L[0][1]
        if y >= L[-1][0]: return L[-1][1]
        i = 0
        while y > L[i + 1][0]: i += 1
        a, b = i, i + 1
        while a > 0 and not L[a][2]: a -= 1
        while b < len(L) - 1 and not L[b][2]: b += 1
        return curve([(q[0], q[1]) for q in L[a:b + 1]])(y) if b > a + 1 else lerp(L[i][1], L[i + 1][1], (y - L[i][0]) / max(1e-6, L[i + 1][0] - L[i][0]))
    def side(s, x, y): return s.half(x) - s.inset(x, y) + s.extra(x, y)
    def skin(s, x, y):
        """Yan yüzeyin köşe yuvarlaması dahil gerçek z'si (side köşeyi saymaz)."""
        F, R = s.nose(y), s.tail(y); t = (x - F + s.corner[0]) / s.corner[0] if x > 0 else (R + s.corner[1] - x) / s.corner[1]; return s.side(x, y) * (1 - clamp(t, 0, .97) ** s.sq[0 if x > 0 else 1]) ** .5
    def at(s, c, y):
        """c: sütun parametresi. -1..0 arka köşe (−1 orta arka), 0..1 yan (arkadan öne), 1..2 ön köşe (2 orta ön)."""
        F, R = s.nose(y), s.tail(y); xf, xr = F - s.corner[0], R + s.corner[1]
        if 0 <= c <= 1: x = lerp(xr, xf, c); return V((x, y, s.side(x, y)))
        f = c > 1; t = c - 1 if f else -c; n = s.sq[0 if f else 1]; e, x0 = (F, xf) if f else (R, xr); x = lerp(x0, e, t); return V((x, y, max(0., s.side(x, y)) * (1 - t ** n) ** .5))
    def build(s, part, mat='paint', y_top=None):
        ns, nf, nr = s.cols
        C = [-math.sin(i / nr * math.pi / 2) for i in range(nr, 0, -1)] + [i / ns for i in range(ns + 1)] + [1 + math.sin(i / nf * math.pi / 2) for i in range(1, nf + 1)]
        ends = (min(s.tail(q) for q in s._ys) + s.corner[1], max(s.nose(q) for q in s._ys) - s.corner[0])
        C = sorted(set(C) | {(x - ends[0]) / (ends[1] - ends[0]) for x in s.dense if ends[0] < x < ends[1]}); rows = []
        for c in C:
            xg = s.at(c, s._ys[6]).x; Y = [a(xg) for a, _, _ in s.lines]; ys = [Y[0]]
            for i in range(len(Y) - 1): ys += [lerp(Y[i], Y[i + 1], k / s.nrow) for k in range(1, s.nrow + 1)]
            pts = [s.at(c, y) for y in ys]; e = pts[-1]; rr = min(s.r, max(.001, s.height(e.x, e.z) - Y[-1] + s.r))
            zin = max(0., e.z - s.r * 1.15); xin = e.x - (s.r * .9 * (c - 1) if c > 1 else s.r * .9 * c if c < 0 else 0); hy = s.height(xin, zin)   # omuzdan üst yüzeye yuvarlama
            for k in range(1, s.arc + 1):
                a = k / s.arc * math.pi / 2; pts.append(V((lerp(e.x, xin, 1 - math.cos(a)), lerp(e.y, hy, math.sin(a)), lerp(e.z, zin, 1 - math.cos(a)))))
            for k in range(1, s.ntop + 1): z = zin * (1 - k / s.ntop); pts.append(V((xin, s.height(xin, z), z)))
            rows.append(pts)
        fs = part.grid(rows, mat); bmesh.ops.remove_doubles(part.bm, verts=part.bm.verts[:], dist=2e-4); part.bm.normal_update(); return [f for f in fs if f.is_valid]


class Car:
    def __init__(s, cid, front, rear, xf, xr, wheel, track):
        """front/rear uç x; xf/xr aks x (xr eksi); wheel teker yarıçapı; track teker orta z'si."""
        s.id = cid; s.F, s.R, s.xf, s.xr, s.wr, s.track = front, rear, xf, xr, wheel, track; s.parts = {}; s.meta = dict(front=front, rear=rear, xf=xf, xr=xr, wheelR=wheel, wheelZ=[track, track], pipes={}, plates=[]); s.arch = wheel + .055; s.body = s.part('body')
    def part(s, name):
        if name not in s.parts: s.parts[name] = Part(name)
        return s.parts[name]
    def snapshot(s, part=None):
        """Yüzeyin kesilmeden önceki halini saklar; on() ışını buna atar."""
        s.bvh = BVHTree.FromBMesh((part or s.body).bm)
    def join(s, src, part=None):
        """Ayrı örülen parçayı (kabin) malzemeleriyle gövdeye katar."""
        fs = src.bm.faces[:]; out, _ = take(src, fs, 'paint', part or s.body)
        for g, f in zip(out, fs): g.material_index = f.material_index
        return out
    def on(s, proj, u, v, bvh=None):
        U, W, N, O = _proj(proj); o = O + U * u + W * v + N * 6; h = (bvh or s.bvh).ray_cast(o, -N)
        if h[0] is None: raise ValueError(f'{s.id}: yüzey yok ({u:.2f},{v:.2f})')
        n = h[1]; return h[0], n if n.dot(N) > 0 else -n
    def arches(s, part=None, r=None, lip=.018, well=.34, flat=0.):
        """Teker boşluklarını keser, dudak ve davlumbaz ekler. flat>0 üstü kareye çalan yuva."""
        p = part or s.body; r = r or s.arch
        for q in (s.xf, s.xr):
            pts = []
            for i in range(30):
                a = i / 30 * math.tau; c, n = math.cos(a), math.sin(a); k = (abs(c) ** (2 + flat * 2) + abs(n) ** (2 + flat * 2)) ** (-1 / (2 + flat * 2)); pts.append((q + c * r * k, s.wr + n * r * k))
            fs = region(p, SIDE, pts, facing=.02); rim = rim_edges(fs); vs = {}; keep = set(fs)
            for e in rim:
                for v in e.verts:
                    if v not in vs: d = V((q - v.co.x, s.wr - v.co.y, 0)).normalized(); vs[v] = (p.bm.verts.new(v.co + V((0, 0, .004)) + d * .006), p.bm.verts.new(v.co + V((0, 0, -lip)) + d * .010), p.bm.verts.new((v.co.x, v.co.y, v.co.z - well)))
            for e in rim:
                f0 = [f for f in e.link_faces if f in keep]
                if not f0 or len(e.link_faces) < 2: continue    # alt kenar açık kalır
                a, b = e.verts; L = [l for l in f0[0].loops if l.edge == e][0]; a, b = (a, b) if L.vert == a else (b, a)
                g = p.bm.faces.new([a, b, vs[b][0], vs[a][0]]); g.material_index = M['paint']; g = p.bm.faces.new([vs[a][0], vs[b][0], vs[b][1], vs[a][1]]); g.material_index = M['paint']; g = p.bm.faces.new([vs[a][1], vs[b][1], vs[b][2], vs[a][2]]); g.material_index = M['black']
            zi = min(v[2].co.z for v in vs.values()); p.poly([(q + math.cos(i / 20 * math.tau) * (r + .01), max(min(v.co.y for v in vs) + .004, s.wr + math.sin(i / 20 * math.tau) * (r + .01)), zi) for i in range(20)], 'black')
            bmesh.ops.delete(p.bm, geom=fs, context='FACES')
    def panel(s, pid, proj, poly, part=None, keep=None):
        """Çokgenin içini ayrı panel yapar (kapı, kaput, bagaj, yakıt kapağı). seams() boşlukları açar."""
        p = part or s.body; fs = region(p, proj, poly, keep or (lambda f: f.material_index == M['paint']))
        for f in fs: f[p.pan] = pid
        return fs
    def split(s, faces, name, src=None):
        """Yüzleri ayrı parçaya taşır (ör. tampon)."""
        p = src or s.body; d = s.part(name); take(p, faces, 'paint', d); bmesh.ops.delete(p.bm, geom=faces, context='FACES'); return d
    def seams(s, part=None, gap=.0022, depth=.013):
        p = part or s.body; bm = p.bm; tag = bm.edges.layers.int.get('dikis') or bm.edges.layers.int.new('dikis'); bm.normal_update(); ed = [e for e in bm.edges if len(e.link_faces) == 2 and e.link_faces[0][p.pan] != e.link_faces[1][p.pan] and all(f.material_index == M['paint'] for f in e.link_faces)]
        if not ed: return
        for e in ed: e[tag] = 1
        bmesh.ops.split_edges(bm, edges=ed); s._lip(p, [e for e in bm.edges if e[tag] and len(e.link_faces) == 1], gap, depth)
        for e in bm.edges: e[tag] = 0
    def soften(s, name, part, crease=16):
        """İsteğe bağlı: kesilmemiş yüzeyin pürüzsüz normallerini saklar; finish() boyalı yüzlere bunları işler (parlama dalgalanmaz, daha az üçgen yeter).
        c.soft = True ise bumper() kendisi çağırır. Gövde için: S.build(b); c.soften('body', b) ve G.build(cab); c.soften('body', cab)."""
        bm = part.bm.copy(); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.normal_update(); lim = math.cos(math.radians(crease)); P, N, T = [], [], []
        for f in bm.faces:
            T.append((len(P), len(P) + 1, len(P) + 2))
            for v in f.verts:
                n = v.normal.copy(); n.z = 0 if abs(v.co.z) < 2e-4 else n.z; n.normalize(); P.append(v.co.copy()); N.append(n if n.dot(f.normal) > lim else f.normal.copy())
        s.__dict__.setdefault('src', {}).setdefault(name, []).append((BVHTree.FromPolygons(P, T), P, N)); bm.free()
    def soften_shell(s, name, shell, crease=16):
        """soften(), ama kaynağı üç kat sık örülmüş kopyadan alır: seyrek gövdede bile parlama pürüzsüz akar."""
        o = shell.cols, shell.nrow, shell.arc, shell.ntop; shell.cols, shell.nrow, shell.arc, shell.ntop = tuple(q * 3 for q in o[0]), o[1] * 3, o[2] * 2, o[3] * 2; t = Part('t'); shell.build(t); shell.cols, shell.nrow, shell.arc, shell.ntop = o; s.soften(name, t, crease); t.bm.free()
    def _soft(s, me, src):
        from mathutils.interpolate import poly_3d_calc
        out = [n.vector.copy() for n in me.corner_normals]
        for f in me.polygons:
            if f.material_index != M['paint']: continue
            fn = V((f.normal.x, f.normal.z, -f.normal.y))
            for li in f.loop_indices:
                c = me.vertices[me.loops[li].vertex_index].co; g = V((c.x, c.z, -c.y)); sg = -1 if g.z < 0 else 1; q = V((g.x, g.y, abs(g.z))); best = None
                for t, P, N in src:
                    h = t.find_nearest(q, .006)
                    if h[0] is not None and (best is None or h[3] < best[0]): best = (h[3], h[0], h[2], P, N)
                if not best: continue
                _, co, i, P, N = best; w = poly_3d_calc([P[i * 3 + k] for k in range(3)], co); n = sum((N[i * 3 + k] * w[k] for k in range(3)), V()).normalized(); n.z *= sg
                if n.dot(fn) < 0: n = -n
                if n.dot(fn) > .90: out[li] = V((n.x, -n.z, n.y))
        me.normals_split_custom_set(out)
    def bumper(s, name, shell, seam, front=True, xcut=None, lip=True):
        """Tampon parçası: shell'in seam yüksekliğinin altında, aksın ötesinde kalan kısmı. Parçayı ve yüzey kaynağını (strip/on için) hazırlar.
        Gövdeden aynı bölgeyi silmek için cut_bumper kullanılır."""
        t = Part('t'); shell.build(t); s.soften(name, t) if getattr(s, 'soft', False) else None; q = s.xf if front else s.xr; s.arches(t); bmesh.ops.delete(t.bm, geom=[f for f in t.bm.faces if f.material_index == M['black']], context='FACES')
        fs = s._below(t, seam, q, front, xcut); d = s.part(name); take(t, fs, 'paint', d); t.bm.free(); bmesh.ops.remove_doubles(d.bm, verts=d.bm.verts[:], dist=1e-5); d.bm.normal_update(); s.keep_source(d)
        if lip: s.edge_lip(d, lambda p: abs(p.y - seam) < .012 or xcut and abs(p.x - xcut) < .004)
        return d
    def _below(s, p, seam, q, front, xcut):
        k = 1 if front else -1; x0 = xcut if xcut is not None else q; keep = lambda f: f.material_index == M['paint'] and max(v.co.x * k for v in f.verts) > x0 * k
        return region(p, SIDE, [(min(x0, x0 + k * 3), -1), (max(x0, x0 + k * 3), -1), (max(x0, x0 + k * 3), seam), (min(x0, x0 + k * 3), seam)], keep, facing=-2)
    def cut_bumper(s, seam, front=True, xcut=None):
        fs = s._below(s.body, seam, s.xf if front else s.xr, front, xcut); bmesh.ops.delete(s.body.bm, geom=fs, context='FACES'); s.edge_lip(s.body, lambda p: abs(p.y - seam) < .012 and (p.x > s.xf if front else p.x < s.xr) or xcut and abs(p.x - xcut) < .004 and p.y < seam)
    def edge_lip(s, part, where=None, gap=.0022, depth=.013):
        """Parçanın açık kenarlarına (where(orta nokta) doğruysa) derz dudağı açar."""
        part.bm.normal_update(); s._lip(part, [e for e in part.bm.edges if len(e.link_faces) == 1 and e.link_faces[0].material_index == M['paint'] and (where is None or where((e.verts[0].co + e.verts[1].co) / 2))], gap, depth)
    def _lip(s, p, es, gap, depth):
        mv, nr = {}, {}; es = [e for e in es if max(abs(v.co.z) for v in e.verts) > 2e-4]
        for e in es:
            f = e.link_faces[0]; t = (e.verts[1].co - e.verts[0].co).normalized(); q = f.calc_center_median() - e.verts[0].co; q -= t * q.dot(t); q.normalize()
            for v in e.verts: mv[v] = mv.get(v, V()) + q; nr[v] = nr.get(v, V()) + f.normal
        for v, d in mv.items(): z0 = v.co.z; v.co += d.normalized() * gap; v.co.z = 0 if z0 < 2e-4 else v.co.z
        nw = {v: p.bm.verts.new(v.co - n.normalized() * depth) for v, n in nr.items()}
        for e in es:
            f = e.link_faces[0]; L = [l for l in f.loops if l.edge == e][0]; a = L.vert; b = e.other_vert(a); g = p.bm.faces.new([b, a, nw[a], nw[b]]); g.material_index = M['line']; g[p.pan] = f[p.pan]
    def window(s, proj, poly, part=None, seal=.014, keep=None, inset=.005, extra=None):
        """Cam: bölge cama döner, içeri çekilir; çevresine siyah fitil çerçeve."""
        p = part or s.body; fs = region(p, proj, poly, keep or (lambda f: f.material_index == M['paint']))
        N = V(proj[2]); rim = rim_edges(fs); keepf = set(fs); p.bm.normal_update(); nn, tt = {}, {}
        for e in rim:
            f = [f for f in e.link_faces if f in keepf][0]; t = (e.verts[1].co - e.verts[0].co).normalized(); q = f.calc_center_median() - e.verts[0].co; q -= t * q.dot(t); q.normalize()
            for v in e.verts: nn[v] = nn.get(v, V()) + f.normal; tt[v] = tt.get(v, V()) + q
        a1 = {v: p.bm.verts.new(v.co + nn[v].normalized() * .0025) for v in nn}; a2 = {v: p.bm.verts.new(v.co + nn[v].normalized() * .0015 + tt[v].normalized() * seal) for v in nn}; a3 = {v: p.bm.verts.new(a2[v].co - nn[v].normalized() * (inset + .006)) for v in nn}
        for e in rim:
            f = [f for f in e.link_faces if f in keepf][0]; L = [l for l in f.loops if l.edge == e][0]; a, b = L.vert, e.other_vert(L.vert)
            if a.co.z < 1e-4 and b.co.z < 1e-4: continue        # orta eksen
            for A, B in ((None, a1), (a1, a2), (a2, a3)): g = p.bm.faces.new([(A[a] if A else a), (A[b] if A else b), B[b], B[a]]); g.material_index = M['trim']
        take(p, fs, 'glass', None, -inset); bmesh.ops.delete(p.bm, geom=fs, context='FACES')
    # --- hazır ayrıntılar
    def round_lamp(s, part, proj, u, v, r, sink=.02, mat='lamp', ring='chrome', seg=20, tilt=.35):
        """Yuvarlak far/stop ünitesi: reflektör çanak, ampul, halka. sink: yüzeyden içeri."""
        P, n = s.on(proj, u, v); N = V(proj[2]); n = (N * (1 - tilt) + n * tilt).normalized(); q = V((0, 0, 1)).rotation_difference(n).to_matrix().to_4x4(); T = Matrix.Translation(P - n * sink) @ q; T0 = lambda pr, m: part.grid([[T @ V((a * math.cos(i / seg * math.tau), a * math.sin(i / seg * math.tau), h)) for a, h in pr] for i in range(seg + 1)], m, True)
        T0([(r, .0), (r * .98, .006), (r * .90, .004), (r * .88, -.004)], ring)
        if mat == 'lamp': T0([(r * .88, -.004), (r * .72, -r * .38), (r * .42, -r * .55)], 'reflect'); T0([(r * .42, -r * .50), (r * .34, -r * .28), (r * .16, -r * .18), (0, -r * .15)], 'lamp')
        else: T0([(r * .88, -.004), (r * .60, .002), (0, .006)], mat); T0([(r * .62, .003), (r * .55, .009), (r * .48, .004)], 'tail')
    def strip(s, part, proj, poly, out, mat, keep_wall=True):
        """Yüzeyi izleyen kabartma: çokgen yüzeye izdüşer, out kadar dışa çıkar, kenarları kapanır. Gövdeyi kesmez."""
        t = Part('t'); s.src_copy(t); fs = region(t, proj, poly); top, mp = take(t, fs, mat, part, out)
        if keep_wall:
            bv = {}; ks = set(fs)
            for e in rim_edges(fs):
                f = [f for f in e.link_faces if f in ks][0]; L = [l for l in f.loops if l.edge == e][0]; a, b = L.vert, e.other_vert(L.vert)
                if a.co.z < 1e-4 and b.co.z < 1e-4: continue
                for v in (a, b):
                    if v not in bv: bv[v] = part.bm.verts.new(v.co - V(proj[2]) * .004)
                g = part.bm.faces.new([mp[b], mp[a], bv[a], bv[b]]); g.material_index = M[mat]
        t.bm.free(); return top
    def inlay(s, part, proj, poly, depth, mat, thick=.010):
        """Yüzeyi izleyen iç parça: çokgen, yüzeyden depth kadar içeride durur, thick kadar kalındır. Oyuk far ve stopların bölmeleri için."""
        t = Part('t'); s.src_copy(t); fs = region(t, proj, poly); N = V(proj[2])
        if not fs: raise ValueError('inlay: bölge boş')
        top, mp = take(t, fs, mat, part, -depth, N); ks = set(fs); bv = {}
        for e in rim_edges(fs):
            f = [f for f in e.link_faces if f in ks][0]; L = [l for l in f.loops if l.edge == e][0]; a, b = L.vert, e.other_vert(L.vert)
            for v in (a, b):
                if v not in bv: bv[v] = part.bm.verts.new(mp[v].co - N * thick)
            g = part.bm.faces.new([mp[b], mp[a], bv[a], bv[b]]); g.material_index = M[mat]
        t.bm.free(); return top
    def keep_source(s, part=None):
        """strip() bu kopyanın üzerinden çalışır; kesimlerden önce bir kez çağır."""
        s._src = (part or s.body).bm.copy(); s.snapshot(part)
    def src_copy(s, t): t.bm.free(); t.bm = s._src.copy(); t.pan = t.bm.faces.layers.int.get('pan') or t.bm.faces.layers.int.new('pan')
    def lip_along(s, part, shell, y0, y1, out, mat, c0=1., c1=2., n=22, back=.05, fall=None):
        """Duvarın çevresini izleyen ek (dudak, etek, splitter): c0..c1 sütun aralığı, out taşma (sayı ya da c→m)."""
        rows = []; o = out if callable(out) else (lambda c: out)
        for i in range(n + 1):
            c = lerp(c0, c1, i / n); p = shell.at(c, (y0 + y1) / 2); a, b = shell.at(max(-1, c - .01), (y0 + y1) / 2), shell.at(min(2, c + .01), (y0 + y1) / 2); t = b - a; d = V((t.z * -1, 0, t.x)); d = -d if d.dot(V((p.x if c > 1 or c < 0 else 0, 0, p.z + .001))) < 0 else d; d.normalize()
            if c >= 1.999: d = V((1, 0, 0))
            if c <= -.999: d = V((-1, 0, 0))
            q = o(c); base = V((p.x, 0, p.z)); Y = lambda y: V((0, y, 0)); rows.append([base - d * back + Y(y0), base + d * (q - .004) + Y(y0), base + d * q + Y(lerp(y0, y1, .3)), base + d * q + Y(lerp(y0, y1, .75)), base + d * (q - .005) + Y(y1), base - d * .02 + Y(y1)])
        fs = part.grid(rows, mat); part.poly([v for v in rows[0]][::-1], mat); return fs
    def mirror_unit(s, x, y, z, size=(.12, .13, .19), mat='paint', square=.5, stalk=True):
        """Yan ayna: at noktası gövdeye bağlandığı yer."""
        p = s.body; w, h, d = size; c = V((x + .01, y + h * .35, z + d * .5 + .055)); b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=18, v_segments=11, radius=1)
        pw = lerp(1, .45, square)
        for v in b.verts:
            X, Y, Z = v.co.z * 0 + v.co.x, v.co.y, v.co.z; f = lambda t: math.copysign(abs(t) ** pw, t); Y, Z = f(Y), f(Z); X = max(-.45, X); v.co = V((X * w * .62, Y * h * .5 / max(1, math.hypot(Y, Z) / 1.25), Z * d * .5 / max(1, math.hypot(Y, Z) / 1.25)))
        p._prim(b, mat, Matrix.Translation(c) @ Matrix.Rotation(-.12, 4, 'Y')); p.box((.004, h * .72, d * .82), c + V((-.45 * w * .62 - .003, 0, 0)), 'reflect', .002, (0, -.12, 0))
        if stalk: p.box((.05, .028, .10), (x + .02, y - .005, z + .035), 'black', .008)
    def handle(s, x, y, flush=False, mat='paint'):
        P, n = s.on(SIDE, x, y)
        if flush: s.body.box((.17, .045, .006), P - n * .001, 'black', .002)
        s.body.box((.165, .022, .022), P + n * (.004 if flush else .016), mat, .008, seg=2)
        if not flush: s.body.box((.15, .036, .004), P + n * .001, 'black', .002)
    def interior(s, floor, belt, x0, x1, half, seat_x=0., two=False, dash=None, roof=1.3):
        """İç mekân: taban, ön koltuklar, pano, direksiyon, kapı içleri; ayrı parçalar: seats, cage, driver."""
        b = s.body; mid = .36; dash = x1 - .30 if dash is None else dash
        b.box(((x1 - x0), .03, half * 2 - .1), ((x0 + x1) / 2, floor, 0), 'seat', 0); b.box((.24, .16, .14), (seat_x + .28, floor + .09, 0), 'seat', .02)
        def chair(p, x, z, mat='seat'): p.box((.48, .13, .46), (x, floor + .22, z), mat, .045, (0, 0, .10), 2); p.box((.12, .58, .44), (x - .27, floor + .50, z), mat, .045, (0, 0, .24), 2); p.box((.07, .15, .24), (x - .385, floor + .855, z), 'seat', .03, (0, 0, .2), 2)
        chair(s.part('koltuk0'), seat_x, mid); chair(s.part('koltuk1'), seat_x, mid, 'caliper')   # +z çizilir, aynalanır
        if not two:
            p = s.part('arka'); p.box((.46, .14, half * 1.55), (seat_x - .80, floor + .24, 0), 'seat', .04, (0, 0, .1), 2); p.box((.12, .48, half * 1.55), (seat_x - 1.06, floor + .50, 0), 'seat', .04, (0, 0, .3), 2)
        b.box((.36, .20, half * 1.9), (dash, belt - .09, 0), 'seat', .05, seg=2); b.box((.02, .10, .26), (dash - .19, belt - .06, mid * -1), 'screen', .004); b.box((.015, .085, .17), (dash - .185, belt - .08, 0), 'screen', .004); b.box((.10, .05, .34), (dash - .12, belt + .015, -mid), 'seat', .02)
        b.lathe([(.175 + .015 * math.cos(a), .015 * math.sin(a)) for a in [i / 6 * math.tau for i in range(7)]], (dash - .36, belt - .06, -mid), 'black', 'x', 20, (0, 0, .42)); b.box((.02, .035, .33), (dash - .355, belt - .06, -mid), 'black', .006, (0, 0, .42)); b.cyl(.03, .16, (dash - .29, belt - .09, -mid), 'black', 'x', seg=8)
        b.box(((x1 - x0) * .72, .34, .03), ((x0 + x1) / 2, belt - .19, half - .05), 'seat', .01)
        c = s.part('kafes'); r = .02; X, Z, t = seat_x - .50, half - .12, roof - .07; c.tube([(X, floor, -Z), (X, belt, -Z), (X, t - .06, -Z * .80), (X, t, -Z * .70), (X, t, Z * .70), (X, t - .06, Z * .80), (X, belt, Z), (X, floor, Z)], r, 'chrome'); c.tube([(X, floor + .1, -Z), (X, t - .04, Z * .78)], r * .9, 'chrome')
        for z in (-1, 1): c.tube([(X, t - .03, z * Z * .76), (seat_x - 1.05, floor + .3, z * Z * .85)], r * .9, 'chrome'); c.tube([(X, floor + .28, z * Z), (seat_x + .55, floor + .22, z * Z)], r * .9, 'chrome')
        d = s.part('surucu'); hx, hy, hz = seat_x - .16, floor + .86, -mid; d.ball(.135, (hx, hy, hz), 'rim', (1.05, 1.0, .95), 16); d.box((.10, .085, .20), (hx + .095, hy + .005, hz), 'black', .03, seg=2); d.box((.24, .44, .40), (hx - .02, hy - .37, hz), 'seat', .09, (0, 0, .22), 3)
        for z in (-.15, .15): d.tube([(hx, hy - .22, hz + z * 1.25), (hx + .16, hy - .40, hz + z * 1.5), (dash - .38, belt - .03, hz + z * .95)], [.055, .045, .038], 'seat')
        d.solo = c.solo = True
    def plates_at(s, fy, ry, fx=None, rx=None):
        P = (V((fx, fy, 0)) if fx else s.on(FRONT(), .001, fy)[0]) + V((.012, 0, 0)); Q = (V((rx, ry, 0)) if rx else s.on(REAR(), .001, ry)[0]) - V((.012, 0, 0)); s.meta['plates'] = [[P.x, P.y], [Q.x, Q.y]]
    def pipe(s, k, x, y, zs, r, oval=1., l=.16):
        """Egzoz seçeneği k: zs z konumları (eksi taraf da yazılır)."""
        p = s.part(f'exhaust{k}'); p.solo = True
        for z in zs: p.lathe([(r * .86, l * .9), (r * .86, 0), (r, 0), (r, l)], (x, y, z), 'chrome', 'x', 18); p.cyl(r * .85, .004, (x + l * .5, y, z), 'black', 'x', seg=14)
        s.meta['pipes'][str(k)] = [[x, y, z] for z in zs]
    # --- dışa aktarma
    def finish(s, out=None, angle=32):
        bpy.ops.wm.read_factory_settings(use_empty=True); mats = [bpy.data.materials.new(n) for n in MATS]; tris = {}; L = s.F - s.R; hw = max(v.co.z for v in s.body.bm.verts); s.meta['y1'] = max(v.co.y for f in s.body.bm.faces if f.material_index == M['paint'] or s.id == 'tekerler' for v in f.verts)
        if 'half' not in s.meta: s.meta['half'] = [[round(x, 3), round(max([v.co.z for v in s.body.bm.verts if abs(v.co.x - x) < .12] or [hw]), 3)] for x in [lerp(s.R + .05, s.F - .05, i / 8) for i in range(9)]]
        for name, p in s.parts.items():
            bm = p.bm
            if not bm.faces: continue
            if not p.solo or name == 'body': _mirror(bm, p, name == 'body')
            bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(getattr(s, 'sade', SADE)), verts=bm.verts[:], edges=bm.edges[:], delimit={'MATERIAL'}) if s.id != 'tekerler' else None
            bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if abs(v.co.z) < 2e-4], dist=2e-4); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=1e-5); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.normal_update()
            uv = bm.loops.layers.uv.verify()
            for f in bm.faces:
                f.smooth = True; n = f.normal; m = MATS[f.material_index]
                for l in f.loops:
                    c = l.vert.co
                    if m == 'paint': l[uv].uv = (clamp((c.x - s.R) / L, .004, .996), .70 + .30 * (1 - clamp(abs(c.z) / hw)) if n.y > .72 else clamp(.6 * c.y / 1.5, .01, .69))
                    elif m == 'mesh': l[uv].uv = (c.z * .25 if abs(n.x) > .5 else c.x * .25, c.y * .5)
                    else: l[uv].uv = (c.x * .5, (c.z + c.y) * .5) if m == 'carbon' else (0, 0)
            me = bpy.data.meshes.new(name); bm.to_mesh(me); me.validate()
            for q in mats: me.materials.append(q)
            me.validate(); me.transform(Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))); me.set_sharp_from_angle(angle=math.radians(angle)); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
            if name in getattr(s, 'src', {}): s._soft(me, s.src[name])
            else: w = ob.modifiers.new('n', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 60
            me.calc_loop_triangles(); tris[name] = len(me.loop_triangles)
        ob = bpy.data.objects.new('meta', None); ob['json'] = json.dumps(s.meta); bpy.context.collection.objects.link(ob); root = os.path.join(os.path.dirname(__file__), '..'); out = out or os.path.join(root, 'site/models', s.id + '.glb'); export(out)
        base = sum(v for k, v in tris.items() if k in ('body', 'front0', 'rear0', 'hood0', 'skirt0', 'exhaust0', 'koltuk0', 'arka')); print('UCGEN', s.id, 'stok', base, json.dumps(tris), f'{os.path.getsize(out) // 1024} KB')


def _mirror(bm, p, body):
    """Yarımı aynalar. body içindeki iki yanlı iç mekân parçaları (seat/black/screen, merkezden geçen) zaten tam çizildiği için işaretle ayrılır."""
    isl, seen = set(), set()
    for f0 in bm.faces:
        if f0 in seen: continue
        st, one = [f0], []; seen.add(f0)
        while st:
            f = st.pop(); one.append(f)
            for e in f.edges:
                for g in e.link_faces:
                    if g not in seen: seen.add(g); st.append(g)
        vs = {v for f in one for v in f.verts}; lo, hi = min(v.co.z for v in vs), max(v.co.z for v in vs)
        if lo > -.03 and hi > .05:                              # yarım parça: fitil/çerçeve payı ekseni azıcık aşmışsa geri çekilir
            for v in vs: v.co.z = max(0., v.co.z)
        elif lo < -1e-3: isl.update(one)                        # eksiye taşan adalar tam çizilmiştir, aynalanmaz
    geo = [f for f in bm.faces if f not in isl]; r = bmesh.ops.duplicate(bm, geom=geo + list({x for f in geo for x in (*f.verts, *f.edges)}))
    nf = [g for g in r['geom'] if isinstance(g, bmesh.types.BMFace)]
    for v in [g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)]: v.co.z *= -1
    bmesh.ops.reverse_faces(bm, faces=nf)


def export(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=True, export_extras=True, export_normals=True, export_texcoords=True, export_materials='EXPORT', export_animations=False, export_skins=False, export_morph=False)
    pack(path)


def pack(path):
    """KHR_mesh_quantization: konum 16 bit, normal 8 bit, uv 16 bit. Çözücü gerekmez, dosya yarıya iner."""
    import struct
    import numpy as np
    d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; js = json.loads(d[20:20 + n]); bn = d[28 + n:]; buf = bytearray(); views, acc = [], []
    def arr(i): a = js['accessors'][i]; v = js['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5125: '<u4', 5123: '<u2', 5121: 'u1'}[a['componentType']]; w = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); return np.frombuffer(bn, t, a['count'] * w, o).reshape(-1, w)
    def put(x, ct, ty, target, norm=False, stride=None, mm=False):
        while len(buf) % 4: buf.append(0)
        o = len(buf); buf.extend(x.tobytes()); v = {'buffer': 0, 'byteOffset': o, 'byteLength': x.nbytes, 'target': target}
        if stride: v['byteStride'] = stride
        views.append(v); a = {'bufferView': len(views) - 1, 'componentType': ct, 'count': len(x), 'type': ty}
        if norm: a['normalized'] = True
        if mm: a['min'] = [int(q) for q in x[:, :3].min(0)]; a['max'] = [int(q) for q in x[:, :3].max(0)]
        acc.append(a); return len(acc) - 1
    for nd in js.get('nodes', []):
        if 'mesh' not in nd: continue
        me = js['meshes'][nd['mesh']]; P = [arr(p['attributes']['POSITION']) for p in me['primitives']]; lo = np.min([p.min(0) for p in P], 0); hi = np.max([p.max(0) for p in P], 0); c = (lo + hi) / 2; sc = float(max((hi - lo).max() / 2, 1e-6)); nd['translation'] = [float(q) for q in c]; nd['scale'] = [sc] * 3
        for p, ps in zip(me['primitives'], P):
            q = np.zeros((len(ps), 4), '<i2'); q[:, :3] = np.round((ps - c) / sc * 32767); at = {'POSITION': put(q, 5122, 'VEC3', 34962, True, 8, True)}; nn = np.zeros((len(ps), 4), 'i1'); nn[:, :3] = np.round(arr(p['attributes']['NORMAL']) * 127); at['NORMAL'] = put(nn, 5120, 'VEC3', 34962, True, 4)
            if 'TEXCOORD_0' in p['attributes']:
                t = arr(p['attributes']['TEXCOORD_0'])
                if np.ptp(t) > 1e-6: at['TEXCOORD_0'] = put(np.round(np.clip(t, -1, 1) * 32767).astype('<i2'), 5122, 'VEC2', 34962, True, 4)
            if 'COLOR_0' in p['attributes']: a = arr(p['attributes']['COLOR_0']); m = js['accessors'][p['attributes']['COLOR_0']]['componentType']; f = a if m == 5126 else a / (65535 if m == 5123 else 255); k = np.full((len(f), 4), 255, 'u1'); k[:, :3] = np.round(np.clip(f[:, :3], 0, 1) * 255); at['COLOR_0'] = put(k, 5121, 'VEC4', 34962, True, 4)
            ix = arr(p['indices']).ravel(); p['indices'] = put(ix.astype('<u2') if len(ps) < 65535 else ix.astype('<u4'), 5123 if len(ps) < 65535 else 5125, 'SCALAR', 34963); p['attributes'] = at
    js['accessors'], js['bufferViews'] = acc, views; js['buffers'] = [{'byteLength': len(buf)}]
    for k in ('extensionsUsed', 'extensionsRequired'): js[k] = sorted(set(js.get(k, [])) | {'KHR_mesh_quantization'})
    while len(buf) % 4: buf.append(0)
    j = json.dumps(js, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(buf)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(buf), 0x004E4942) + buf)
