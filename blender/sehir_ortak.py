"""Şehir modelleri için ortak araçlar: parça kurma, pah, ağırlıklı normal, köşe rengine gölge pişirme, sıkı GLB yazımı.
Ölçüler oyunun eksenindedir: x ileri, y yukarı, z sağa. Blender'a (x, -z, y) olarak girer, GLB'de geri döner."""
import bpy, bmesh, json, math, struct, random
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

A2B = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
B2A = A2B.inverted()
PI = math.pi


def lin(h):
    if not isinstance(h, str):
        return tuple(h)
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v)


def rot(rx=0, ry=0, rz=0):
    return Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X')


def yer(x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
    return Matrix.Translation((x, y, z)) @ rot(rx, ry, rz) @ Matrix.Scale(s, 4)


class Model:
    """Yüz başına renk ve malzeme taşıyan ağ."""
    HEPSI = []

    def __init__(self, ad, aci=38, ao=1.0, zemin=True, menzil=None):
        self.ad, self.aci, self.ao, self.zemin, self.menzil = ad, aci, ao, zemin, menzil
        self.bm = bmesh.new()
        self.rl = self.bm.faces.layers.int.new('renk')
        self.ml = self.bm.faces.layers.int.new('mal')
        self.renk, self.mal, self.T = [], ['v'], Matrix.Identity(4)
        self.r, self.tac = random.Random(ad), None
        Model.HEPSI.append(self)

    # --- ekleme ---
    def _renk(self, c):
        c = lin(c)
        self.renk.append(c)
        return len(self.renk) - 1

    def _mal(self, m):
        if m not in self.mal:
            self.mal.append(m)
        return self.mal.index(m)

    def ekle(self, V, F, c, m='v', M=None):
        """V: noktalar, F: yüzler; c: tek renk ya da yüz başına renk listesi."""
        T = A2B @ self.T @ (M or Matrix.Identity(4))
        vs = [self.bm.verts.new(T @ Vector(v)) for v in V]
        cs = c if isinstance(c, list) else [c] * len(F)
        ids, mi = {}, self._mal(m)
        out = []
        for f, k in zip(F, cs):
            if len({*f}) < 3:
                continue
            try:
                q = self.bm.faces.new([vs[i] for i in dict.fromkeys(f)])
            except ValueError:
                continue
            if k not in ids:
                ids[k] = self._renk(k)
            q[self.rl], q[self.ml], q.smooth = ids[k], mi, True
            out.append(q)
        if out and all(len(e.link_faces) == 2 for q in out for e in q.edges):  # kapalı gövde: yüzler dışa baksın
            bmesh.ops.recalc_face_normals(self.bm, faces=out)
        return out

    def _pah(self, F, b, seg=1, aci=35):
        if b <= 0 or not F:
            return
        E = {e for f in F for e in f.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(aci)}
        bmesh.ops.bevel(self.bm, geom=list(E), offset=b, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True, material=-1)

    def kutu(self, w, h, d, x, y, z, c, b=0., rx=0, ry=0, rz=0, m='v', ust=1., ustz=None, alt=True):
        """Kutu; ust: üst yüzün daralması; b: pah."""
        uz = ust if ustz is None else ustz
        V = [(sx * w / 2 * (ust if sy > 0 else 1), sy * h / 2, sz * d / 2 * (uz if sy > 0 else 1)) for sy in (-1, 1) for sz in (-1, 1) for sx in (-1, 1)]
        F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        if not alt:
            F = F[1:]
        self._pah(self.ekle(V, F, c, m, yer(x, y, z, rx, ry, rz)), b)

    def torna(self, p, c, n=12, x=0, y=0, z=0, ax='y', m='v', M=None, a0=0, a1=2 * PI):
        """(yarıçap, yükseklik) profili döndürür. c, parça başına liste olabilir. r=0 uçta kapanır."""
        V, F, C, tam = [], [], [], abs(a1 - a0 - 2 * PI) < 1e-6
        k = n if tam else n + 1
        ix = []
        for r, h in p:
            if r <= 1e-6:
                V.append((0, h, 0)); ix.append([len(V) - 1] * k)
            else:
                ix.append(list(range(len(V), len(V) + k)))
                V += [(math.cos(a0 + (a1 - a0) * i / n) * r, h, math.sin(a0 + (a1 - a0) * i / n) * r) for i in range(k)]
        for j in range(len(p) - 1):
            for i in range(n):
                q = (i + 1) % k
                f = (ix[j][i], ix[j + 1][i], ix[j + 1][q], ix[j][q])
                F.append(f); C.append(c[j] if isinstance(c, list) else c)
        R = {'y': Matrix.Identity(4), 'z': Matrix.Rotation(PI / 2, 4, 'X'), 'x': Matrix.Rotation(-PI / 2, 4, 'Z')}[ax]
        return self.ekle(V, F, C, m, Matrix.Translation((x, y, z)) @ (M or Matrix.Identity(4)) @ R)

    def silindir(self, r, h, x, y, z, c, r2=None, n=12, ax='y', b=0., m='v', kapak=(1, 1), M=None):
        """Merkezi x,y,z olan silindir; r alt, r2 üst yarıçap."""
        r2 = r if r2 is None else r2
        p = ([(0, -h / 2)] if kapak[0] else []) + ([(r - b, -h / 2), (r, -h / 2 + b)] if b else [(r, -h / 2)]) + ([(r2, h / 2 - b), (r2 - b, h / 2)] if b else [(r2, h / 2)]) + ([(0, h / 2)] if kapak[1] else [])
        return self.torna(p, c, n, x, y, z, ax, m, M)

    def boru(self, P, r, c, n=6, m='v', uc=True, r1=None):
        """Nokta dizisi boyunca süpürülen boru. r tek değer ya da nokta başına."""
        P = [Vector(p) for p in P]
        R = r if isinstance(r, (list, tuple)) else [r + ((r if r1 is None else r1) - r) * i / (len(P) - 1) for i in range(len(P))]
        V, F, up = [], [], None
        for i, p in enumerate(P):
            t = ((P[min(i + 1, len(P) - 1)] - p).normalized() + (p - P[max(0, i - 1)]).normalized()).normalized()
            if up is None:
                up = Vector((0, 1, 0)) if abs(t.y) < .9 else Vector((1, 0, 0))
            u = (up - t * up.dot(t)).normalized(); w = t.cross(u); up = u
            for k in range(n):
                a = 2 * PI * (k + .5) / n
                V.append(p + (u * math.cos(a) + w * math.sin(a)) * R[i])
        for i in range(len(P) - 1):
            for k in range(n):
                q = (k + 1) % n
                F.append((i * n + k, i * n + q, (i + 1) * n + q, (i + 1) * n + k))
        if uc:
            F += [tuple(reversed(range(n))), tuple(range((len(P) - 1) * n, len(P) * n))]
        return self.ekle(V, F, c, m)

    def halka_govde(self, H, c, n=8, m='v', uc=(1, 1), us=1.):
        """Halkalardan gövde: H = [(x, y, z, yarı-x, yarı-z[, eğim rz])], yatay kesitler. us<1 köşeli."""
        V, F = [], []
        for h in H:
            x, y, z, a, b = h[:5]; e = h[5] if len(h) > 5 else 0
            for k in range(n):
                t = 2 * PI * (k + .5) / n; ct, st = math.cos(t), math.sin(t)
                px = math.copysign(abs(ct) ** us, ct) * a; pz = math.copysign(abs(st) ** us, st) * b
                V.append((x + px * math.cos(e), y + px * math.sin(e), z + pz))
        L = len(H)
        for i in range(L - 1):
            for k in range(n):
                q = (k + 1) % n; F.append((i * n + k, (i + 1) * n + k, (i + 1) * n + q, i * n + q))
        if uc[0]: F.append(tuple(range(n)))
        if uc[1]: F.append(tuple(reversed(range((L - 1) * n, L * n))))
        return self.ekle(V, F, c, m)

    def kure(self, r, x, y, z, c, s=(1, 1, 1), n=8, k=5, m='v', t0=0, t1=PI, M=None):
        p = [(math.sin(t0 + (t1 - t0) * i / k) * r, -math.cos(t0 + (t1 - t0) * i / k) * r) for i in range(k + 1)]
        return self.torna(p, c, n, x, y, z, 'y', m, (M or Matrix.Identity(4)) @ Matrix.Diagonal((*s, 1)))

    def topak(self, r, x, y, z, c, s=(1, 1, 1), alt=1, girinti=.15, fr=5., m='v'):
        """Bozulmuş yirmiyüzlü: torba, çalı, meyve."""
        t = bmesh.new(); bmesh.ops.create_icosphere(t, subdivisions=alt, radius=1)
        ph = [self.r.random() * 6.28 for _ in range(3)]
        V = []
        for v in t.verts:
            q = v.co; h = 1 + girinti * math.sin(q.x * fr + ph[0]) * math.sin(q.y * fr + ph[1]) + girinti * .6 * math.sin(q.z * fr * 1.7 + ph[2])
            V.append((q.x * r * h * s[0], q.y * r * h * s[1], q.z * r * h * s[2]))
        F = [tuple(v.index for v in f.verts) for f in t.faces]; t.free()
        return self.ekle(V, F, c, m, Matrix.Translation((x, y, z)))

    def simit(self, R, r, x, y, z, c, n=12, k=6, M=None, m='v'):
        V = [((R + r * math.cos(b)) * math.cos(a), r * math.sin(b), (R + r * math.cos(b)) * math.sin(a)) for a in (2 * PI * i / n for i in range(n)) for b in (2 * PI * j / k for j in range(k))]
        F = [(i * k + j, i * k + (j + 1) % k, ((i + 1) % n) * k + (j + 1) % k, ((i + 1) % n) * k + j) for i in range(n) for j in range(k)]
        return self.ekle(V, F, c, m, Matrix.Translation((x, y, z)) @ (M or Matrix.Identity(4)))

    def prizma(self, P, d, z, c, b=0., m='v', M=None):
        """x-y düzleminde çokgen, z boyunca d kalınlık (ortası z)."""
        n = len(P); al = sum(P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1] for i in range(n))
        if al < 0: P = P[::-1]
        V = [(x, y, z - d / 2) for x, y in P] + [(x, y, z + d / 2) for x, y in P]
        F = [tuple(reversed(range(n))), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        self._pah(self.ekle(V, F, c, m, M), b)

    def izgara(self, nu, nv, fn, c, m='v', ters=False):
        """fn(i, j) → nokta; c(i, j) renk ya da sabit; None renk yüzü atlar."""
        V = [fn(i, j) for i in range(nu + 1) for j in range(nv + 1)]
        F, C = [], []
        for i in range(nu):
            for j in range(nv):
                k = c(i, j) if callable(c) else c
                if k is None: continue
                a = i * (nv + 1) + j; f = (a, a + nv + 1, a + nv + 2, a + 1)
                F.append(f[::-1] if ters else f); C.append(k)
        return self.ekle(V, F, C, m)

    # --- bitirme ---
    def bitir(self):
        """Dik kesim, ağırlıklı normal, ışın atarak gölge. Döner: malzeme → (konum, normal, renk, dizin)."""
        bm = self.bm
        bm.normal_update(); bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method='BEAUTY', ngon_method='BEAUTY')
        yok = [f for f in bm.faces if f.calc_area() < 1e-9 or self.zemin and f.normal.z < -.9 and max(v.co.z for v in f.verts) < .03]  # yere bakan yüz görünmez
        if yok: bmesh.ops.delete(bm, geom=yok, context='FACES')
        me = bpy.data.meshes.new(self.ad); bm.to_mesh(me)
        ob = bpy.data.objects.new(self.ad, me); bpy.context.scene.collection.objects.link(ob)
        me.set_sharp_from_angle(angle=math.radians(self.aci))
        w = ob.modifiers.new('normal', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 60
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); em = ev.to_mesh()
        nl = len(em.loops)
        N = np.empty(nl * 3, 'f'); em.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3)
        vi = np.empty(nl, 'i'); em.loops.foreach_get('vertex_index', vi)
        P = np.empty(len(em.vertices) * 3, 'f'); em.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
        R = np.array([a.value for a in em.attributes['renk'].data]).repeat(3); K = np.array([a.value for a in em.attributes['mal'].data])
        col = np.array(self.renk)[R]
        if self.tac is not None:  # yaprak: normal taç merkezinden dışa, ışık yumuşak dağılır
            s = np.isin(K, [self.mal.index('yaprak')]).repeat(3); d = P[vi][s] - np.array([self.tac[0], -self.tac[2], self.tac[1]]); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-6; q = N[s] * .35 + d; N[s] = q / np.linalg.norm(q, axis=1, keepdims=True)
        p = P[vi]
        # gölge: her köşe için yarımküreye ışın
        size = float(np.max(P.max(0) - P.min(0))); far = self.menzil or min(1.6, size * .55)
        tree = BVHTree.FromBMesh(bm); rnd = random.Random(3); S = []
        for i in range(28):
            z = (i + .5) / 28; a = i * 2.39996; q = math.sqrt(1 - z * z); S.append(Vector((math.cos(a) * q, math.sin(a) * q, z)))
        cen = p.reshape(-1, 3, 3).mean(1).repeat(3, 0)
        memo, ao = {}, np.ones(nl)
        for i in range(nl):
            key = (int(vi[i]), *(np.round(N[i], 1).tolist()))
            if key not in memo:
                n = Vector(N[i]); o = Vector(p[i] * .94 + cen[i] * .06) + n * .006; qn = n.to_track_quat('Z', 'Y'); t = 0
                for s in S:
                    d = qn @ s; h = tree.ray_cast(o, d, far)[3]
                    if self.zemin and d.z < -.01:
                        g = max(0, o.z) / -d.z
                        if g < far * 1.2 and (h is None or g < h): h = g * 1.0
                    t += 1 if h is None else min(1, h / far) ** .6
                memo[key] = t / len(S)
            ao[i] = memo[key]
        g = .30 + .78 * np.clip(ao, 0, 1); g = 1 + (g - 1) * self.ao
        col = np.clip(col * g[:, None], 0, 1)
        ca = me.color_attributes.new('Renk', 'FLOAT_COLOR', 'CORNER'); ca.data.foreach_set('color', np.c_[col, np.ones(nl)].astype('f').ravel())
        me.attributes.active_color = ca; me.materials.append(malzeme())
        out = {}
        G = np.c_[p[:, 0], p[:, 2], -p[:, 1]]; GN = np.c_[N[:, 0], N[:, 2], -N[:, 1]]
        for k, ad in enumerate(self.mal):
            s = (K.repeat(3) == k)
            if not s.any(): continue
            D = np.c_[np.round(G[s], 4), np.round(GN[s] * 12), np.round(np.sqrt(col[s]) * 40)]
            _, i0, inv = np.unique(D, axis=0, return_index=True, return_inverse=True)
            out[ad] = (G[s][i0], GN[s][i0], col[s][i0], inv.ravel())
        ev.to_mesh_clear(); self.ob = ob; self.tri = nl // 3
        return out


_mal = None
def malzeme():
    global _mal
    if _mal: return _mal
    _mal = bpy.data.materials.new('KoseRengi')
    try: _mal.use_nodes = True
    except Exception: pass
    nt = _mal.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Renk'
    nt.links.new(a.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .6
    return _mal


def glb_yaz(yol, modeller):
    """KHR_mesh_quantization ile sıkı GLB: konum int16, normal int8, renk uint16."""
    bin_, views, acc, meshes, nodes, mats, mi = bytearray(), [], [], [], [], [], {}
    def view(b, stride=None, hedef=34962):
        while len(bin_) % 4: bin_.append(0)
        v = dict(buffer=0, byteOffset=len(bin_), byteLength=len(b), target=hedef)
        if stride: v['byteStride'] = stride
        bin_.extend(b); views.append(v); return len(views) - 1
    for m, par in modeller:
        al = np.concatenate([q[0] for q in par.values()]); lo, hi = al.min(0), al.max(0); mid = (lo + hi) / 2; sc = float((hi - lo).max() / 2) or 1
        pr = []
        for ad, (p, n, c, ix) in par.items():
            if ad not in mi: mi[ad] = len(mats); mats.append(dict(name=ad, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.7)))
            q = np.round((p - mid) / sc * 32767).clip(-32767, 32767).astype('<i2'); nn = n / np.maximum(1e-6, np.linalg.norm(n, axis=1, keepdims=True))
            k = len(p); buf = np.zeros(k, dtype=[('p', '<i2', 4), ('n', 'i1', 4), ('c', '<u2', 4)]); buf['p'][:, :3] = q; buf['n'][:, :3] = np.round(nn * 127); buf['c'][:, :3] = np.round(c * 65535)
            v = view(buf.tobytes(), 20); a0 = len(acc)
            qf = q / 32767
            acc.append(dict(bufferView=v, byteOffset=0, componentType=5122, normalized=True, count=k, type='VEC3', min=qf.min(0).tolist(), max=qf.max(0).tolist()))
            acc.append(dict(bufferView=v, byteOffset=8, componentType=5120, normalized=True, count=k, type='VEC3'))
            acc.append(dict(bufferView=v, byteOffset=12, componentType=5123, normalized=True, count=k, type='VEC3'))
            t = '<u2' if k < 65535 else '<u4'; acc.append(dict(bufferView=view(ix.astype(t).tobytes(), None, 34963), componentType=5123 if t == '<u2' else 5125, count=len(ix), type='SCALAR'))
            pr.append(dict(attributes=dict(POSITION=a0, NORMAL=a0 + 1, COLOR_0=a0 + 2), indices=a0 + 3, material=mi[ad]))
        meshes.append(dict(name=m.ad, primitives=pr)); nodes.append(dict(name=m.ad, mesh=len(meshes) - 1, translation=mid.tolist(), scale=[sc] * 3))
    while len(bin_) % 4: bin_.append(0)
    j = dict(asset=dict(version='2.0', generator='Slipside blender/props.py'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, materials=mats, accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(bin_))])
    s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
    with open(yol, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(bin_)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(bin_), b'BIN\0') + bin_)
