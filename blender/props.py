"""Şehir ve garaj modellerini sıfırdan kurar: python3 blender/props.py
Çıktı: site/models/props.glb ve düzenlenebilir blender/props.blend. """
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
from sehir_ortak import Model, glb_yaz
import importlib
for ad in ('sehir_esya', 'sehir_arac', 'sehir_insan', 'sehir_yapi'):
    try: importlib.import_module(ad).yap()
    except ModuleNotFoundError as e:
        if e.name != ad: raise
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
t0, L = time.time(), []
for m in Model.HEPSI:
    L.append((m, m.bitir())); print(f'{m.ad:12} {m.tri:5} üçgen  {"+".join(m.mal)}')
x = 0
for m, _ in L:  # .blend içinde yan yana dizili dursun
    w = max(m.ob.dimensions.x, .5); m.ob.location.x = x + w / 2; x += w + .6
os.makedirs(KOK + '/site/models', exist_ok=True); yol = KOK + '/site/models/props.glb'; glb_yaz(yol, L)
bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=KOK + '/blender/props.blend', compress=True)
print(f'{len(L)} model, {sum(m.tri for m, _ in L)} üçgen, {os.path.getsize(yol) // 1024} KB, {time.time() - t0:.0f} sn')
