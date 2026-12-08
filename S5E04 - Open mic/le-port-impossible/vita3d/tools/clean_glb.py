"""Efface les dernières marques du modèle (CC BY 4.0, MadeByYeshe) : logo PS du bouton PS
(texture de base du corps) et « PS VITA » en relief sur la gâchette (normal map des boutons).
Usage : python3 clean_glb.py <entrée.glb> <sortie.glb>"""
import io, json, struct, sys
from PIL import Image, ImageDraw

src, dst = sys.argv[1], sys.argv[2]
b = open(src, 'rb').read()
jl = struct.unpack('<I', b[12:16])[0]
j = json.loads(b[20:20 + jl])
bin_off = 20 + jl + 8
blob = b[bin_off:bin_off + struct.unpack('<I', b[20 + jl:24 + jl])[0]]
views = [blob[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]

def edit(name, fn):
    for im in j['images']:
        if im['name'] == name:
            i = im['bufferView']
            img = Image.open(io.BytesIO(views[i])).convert('RGB')
            fn(img)
            out = io.BytesIO(); img.save(out, 'JPEG', quality=90); views[i] = out.getvalue()
            return
    raise SystemExit('image introuvable : ' + name)

def body(img):  # logo PS sur le bouton PS : on repeint avec la couleur du bouton autour
    c = img.getpixel((572, 1842))
    ImageDraw.Draw(img).ellipse((578, 1806, 636, 1876), fill=c)

def bumpers_n(img):  # « PS VITA » en relief : normal plate
    c = img.getpixel((140, 1250))
    ImageDraw.Draw(img).rectangle((150, 1262, 216, 1548), fill=c)

edit('PS-Vita Body_Base_color', body)
edit('Bumpers and Buttons_Normal_OpenGL', bumpers_n)

data = b''
for k, v in enumerate(views):
    pad = (-len(data)) % 4; data += b'\0' * pad
    j['bufferViews'][k]['byteOffset'] = len(data); j['bufferViews'][k]['byteLength'] = len(v)
    data += v
data += b'\0' * ((-len(data)) % 4)
j['buffers'][0]['byteLength'] = len(data)
js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((-len(js)) % 4)
out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(data))
out += struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(data), 0x004E4942) + data
open(dst, 'wb').write(out)
print('ok', dst, len(out))
