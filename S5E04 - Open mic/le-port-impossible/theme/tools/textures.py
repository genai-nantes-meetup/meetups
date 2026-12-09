"""Textures de repli du thème thug-riso (papier, usure de bande, bords déchirés).
Générées, aucune image du jeu. Usage : python3 textures.py <dossier de sortie>"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
out = sys.argv[1]
rng = np.random.default_rng(2004)

def fbm(h, w, scales, weights, wrap=True):
    acc = np.zeros((h, w))
    for s, wt in zip(scales, weights):
        n = rng.standard_normal((h, w))
        n = gaussian_filter(n, s, mode='wrap' if wrap else 'reflect')
        n /= n.std() + 1e-9
        acc += wt * n
    return acc / sum(weights)

# 1. Papier #F3F1EC : grain 1-2 px à ±1,5 %, densité qui varie lentement, quelques piqûres
H = W = 768
g = fbm(H, W, [0.7, 1.6], [1, .6]) * 0.015 + fbm(H, W, [90], [1]) * 0.012
base = np.array([0xF3, 0xF1, 0xEC], float) / 255
img = np.clip(base[None, None, :] * (1 + g[..., None]), 0, 1)
specks = rng.random((H, W)) < 0.00012
specks = gaussian_filter(specks.astype(float), 0.6) > 0.08
img[specks] *= 0.55
Image.fromarray((img * 255).astype(np.uint8)).save(f'{out}/paper.png', optimize=True)

# 2. Usure de bande : masque alpha (blanc opaque = encre), manques à grande échelle + griffures
def wear(h, w, holes, seed_scale, fine, pitq=0.965):
    n = fbm(h, w, [seed_scale, seed_scale / 3, 2.5], [1, .55, .35])
    m = (n < np.quantile(n, 1 - holes)).astype(float)
    # griffures horizontales fines
    sc = fbm(h, w, [0.8], [1])
    sc = gaussian_filter(sc, (0.4, 18), mode='wrap')
    m[sc > np.quantile(sc, 0.985)] = 0
    # bord rongé de petites piqûres
    pits = fbm(h, w, [fine], [1])
    m[pits > np.quantile(pits, pitq)] = 0
    # bords haut et bas rongés (la bande est une forme usée, pas un rectangle)
    yy = np.arange(h)[:, None].astype(float)
    d = np.minimum(yy, h - 1 - yy)
    rag = fbm(h, w, [6, 1.5], [1, .6])
    m[(d < 14) & (rag > (d / 14) * 1.6 - 0.2)] = 0
    m = gaussian_filter(m, 0.7, mode='wrap') > 0.5
    a = (m * 255).astype(np.uint8)
    rgba = np.dstack([np.full_like(a, 255)] * 3 + [a])
    return Image.fromarray(rgba, 'RGBA')
wear(420, 1600, 0.13, 26, 1.4).save(f'{out}/wear-band.png', optimize=True)
wear(400, 800, 0.045, 11, 1.0, pitq=0.99).save(f'{out}/wear-type.png', optimize=True)

# 3. Bords de papier déchirés noirs (haut et bas), contour irrégulier à plusieurs échelles
def torn(w, h, depth, seed):
    r = np.random.default_rng(seed)
    x = np.arange(w)
    edge = np.zeros(w)
    for s, amp in [(260, 1.0), (60, .55), (14, .35), (3, .18)]:
        n = gaussian_filter(r.standard_normal(w + 4 * s), s)[2 * s: 2 * s + w]
        edge += amp * n / (n.std() + 1e-9)
    edge = depth * 0.55 + edge / 2.1 * depth * 0.22
    yy = np.arange(h)[:, None]
    a = (yy < edge[None, :]).astype(np.uint8) * 255
    ink = np.array([0x23, 0x1F, 0x20], np.uint8)
    rgba = np.dstack([np.full((h, w), c, np.uint8) for c in ink] + [a])
    return Image.fromarray(rgba, 'RGBA')
t = torn(2600, 90, 90, 7); t.save(f'{out}/torn-top.png', optimize=True)
torn(2600, 90, 90, 11).transpose(Image.FLIP_TOP_BOTTOM).save(f'{out}/torn-bottom.png', optimize=True)
torn(1200, 70, 70, 23).rotate(90, expand=True).save(f'{out}/torn-left.png', optimize=True)
print('ok')
