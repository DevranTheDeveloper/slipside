# "Slipside" yazısı: elle kurulmuş harfler. Alt üçte biri kesik; harften harfe daha çok yana kayar, son E'nin ayağı yol çizgisine uzanır.
# kullanım: python3 test/yazi.py  → symbol etiketini yazar (gerekir: shapely)
import math
from shapely.geometry import Polygon, box
from shapely.ops import unary_union as U
from shapely.affinity import translate, affine_transform
H, W, B, C, SK = 700, 168, 142, 58, math.tan(math.radians(10))       # boy, dikme, yatay, köşe kesiği, eğim
CUT, GAP, SPACE = 212, 30, 44                                        # kesik yüksekliği, aralığı, harf arası
R = lambda x0, y0, x1, y1: box(x0, y0, x1, y1)
def cor(x, y, sx, sy, c=C): return Polygon([(x, y), (x + sx * c, y), (x, y + sy * c)])   # köşe üçgeni
M0, M1 = 292, 420
def S():
    w = 410; g = U([R(0, H - B, w, H), R(0, M0, W, H), R(0, M0, w, M1), R(w - W, 0, w, M1), R(0, 0, w, B)])
    for a in ((0, H, 1, -1), (0, M0, 1, 1), (w, M1, -1, -1), (w, 0, -1, 1)): g = g.difference(cor(*a))
    return U([g, cor(W, H - B, 1, -1, 26), cor(w - W, B, -1, 1, 26)]).difference(cor(w, H - B, -1, 1, 34)).difference(cor(0, B, 1, -1, 34)), w
def L(): w = 300; return U([R(0, 0, W, H), R(0, 0, w, B)]).difference(cor(0, 0, 1, 1)).difference(cor(w, B, -1, -1, 34)), w
def I(): return R(0, 0, W, H), W
def P():
    w = 415; g = R(0, 0, W, H).union(R(0, M0 - 20, w, H)).difference(R(W, M0 - 20 + B - 10, w - W, H - B)); g = g.difference(cor(w, H, -1, -1)).difference(cor(w, M0 - 20, -1, 1)); return g, w
def D():
    w = 425; g = R(0, 0, w, H).difference(R(W, B, w - W, H - B)); g = g.difference(cor(w, H, -1, -1, 74)).difference(cor(w, 0, -1, 1, 74)); return g, w
def E(): w = 360; return U([R(0, 0, W, H), R(0, H - B, w, H), R(0, M0, w - 40, M1), R(0, 0, w + 60, B)]).difference(cor(w, H - B, -1, 1, 34)), w
x, out = 0, []
SLIP = [0, 16, 36, 58, 84, 112, 142, 174]
for i, f in enumerate((S, L, I, P, S, I, D, E)):
    g, w = f(); up = g.intersection(box(-9, CUT + GAP, 999, 999)); lo = g.intersection(box(-9, -9, 999, CUT))
    out += [translate(up, x), translate(lo, x + SLIP[i])]; x += w + SPACE
g = affine_transform(U(out), [1, SK, 0, -1, 0, H]); x0, _, x1, _ = g.bounds
def ring(r): p = list(r.simplify(.4).coords)[:-1]; return 'M' + 'L'.join(f'{a - x0:.0f} {b:.0f}' for a, b in p) + 'Z'
d = ''.join(ring(r) for q in g.geoms for r in (q.exterior, *q.interiors)); w = math.ceil(x1 - x0)
print(f'<symbol id="yazi" viewBox="0 0 {w} {H}"><path fill-rule="evenodd" d="{d}"/></symbol>')
if __name__ == '__main__': import sys; print('çizgi başı (taban)', round(x - SPACE + 60 + SLIP[-1] - x0), file=sys.stderr)
if __name__ == '__main__': # sekme simgesi: aynı S, daha geniş kesikle
    g, _ = S(); g = U([g.intersection(box(-9, 262, 999, 999)), translate(g.intersection(box(-9, -9, 999, 200)), 90)]); g = affine_transform(g, [1, SK, 0, -1, 0, H]); a, b, c, e = g.bounds; k = 25 / 700
    print("simge M", ''.join('M' + 'L'.join(f'{(x-(a+c)/2)*k+16:.1f} {y*k+3.5:.1f}' for x, y in list(r.simplify(.4).coords)[:-1]) + 'Z' for q in g.geoms for r in (q.exterior,)), file=sys.stderr)
