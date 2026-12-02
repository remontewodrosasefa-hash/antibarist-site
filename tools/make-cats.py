# Builds the pixel cat sprites used on the page from the two packs Remon added.
#   python3 tools/make-cats.py "<folder with 'Cats Download'>" "<folder with 'Pet Cats Pack'>"
# Needs Pillow + numpy. Writes img/cats/ and cats-data.js (frame lists + head anchors per frame).
#
# kitten = "Cats Download" (32px cells, 8 directions; we use row 13/14 = side view facing right)
# cat    = "Pet Cats Pack" (CC0, 50px cells, side view facing right)
import sys, os, json, glob
from PIL import Image
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DL = os.path.join(sys.argv[1], 'Cats Download')
PET = os.path.join(sys.argv[2], 'Pet Cats Pack')
OUT = os.path.join(ROOT, 'img', 'cats')
os.makedirs(os.path.join(OUT, 'kitten', 'marks'), exist_ok=True)
os.makedirs(os.path.join(OUT, 'cat'), exist_ok=True)


def bbox(a):  # plain ints, so they go into JSON
    nz = np.argwhere(a[:, :, 3] > 0)
    return (int(nz[:, 1].min()), int(nz[:, 0].min()), int(nz[:, 1].max()) + 1, int(nz[:, 0].max()) + 1) if len(nz) else None


def union(boxes):
    boxes = [b for b in boxes if b]
    return (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))


def head(a):
    """head anchor of a right-facing frame: top of the head, its centre x, the face's front x"""
    m = a[:, :, 3] > 0
    x0, y0, x1, y1 = bbox(a)
    cut = x0 + int((x1 - x0) * .55)
    reg = m[:, cut:]
    ys = np.where(reg.any(1))[0]
    hy = int(ys.min())
    xs = np.where(reg[hy:hy + 3].any(0))[0] + cut
    hx = (int(xs.min()) + int(xs.max()) + 1) / 2
    fx = int(np.where(m[hy + 2:hy + 7].any(0))[0].max()) + 1
    return [round(hx, 1), hy, fx]


def strip(frames):
    w, h = frames[0].size
    s = Image.new('RGBA', (w * len(frames), h))
    for i, f in enumerate(frames): s.paste(f, (i * w, 0))
    return s


# ---------- kittens ----------
C = 32
KANIM = {  # (sheet row, columns) in order
    'sit':  [(13, c) for c in range(0, 4)] + [(14, c) for c in range(0, 2)],
    'look': [(13, c) for c in range(4, 8)] + [(14, 4)],
    'lay':  [(13, c) for c in range(8, 12)] + [(14, c) for c in range(8, 12)],
    'walk': [(13, c) for c in range(12, 16)],
    'run':  [(13, c) for c in range(20, 24)] + [(14, c) for c in range(20, 24)],
}
cells = [rc for v in KANIM.values() for rc in v]
coats = sorted(os.path.basename(f)[:-4] for f in glob.glob(os.path.join(DL, '*.png')))
sheets = {c: np.array(Image.open(os.path.join(DL, c + '.png')).convert('RGBA')) for c in coats}
cell = lambda a, rc: a[rc[0] * C:(rc[0] + 1) * C, rc[1] * C:(rc[1] + 1) * C]
kb = union([bbox(cell(a, rc)) for a in sheets.values() for rc in cells])
kcrop = lambda a, rc: Image.fromarray(np.ascontiguousarray(cell(a, rc)[kb[1]:kb[3], kb[0]:kb[2]]))
for c, a in sheets.items():
    strip([kcrop(a, rc) for rc in cells]).save(os.path.join(OUT, 'kitten', c + '.png'), optimize=True)

# markings: turned into white shade maps (lightest pixel = white) so the page can tint them any colour
MARKS = {'tabby': 'Tabby Markings 000', 'socks': 'Feet 000', 'ears': 'Ears 000', 'face': 'Face Marking 000', 'tail': 'Tail 000',
         'front paws': ['Front Left Foot 000', 'Front Right Foot 000'], 'back paws': ['Back Left Foot 000', 'Back Right Foot 000']}
for k, files in MARKS.items():
    files = files if isinstance(files, list) else [files]
    a = np.zeros_like(sheets[coats[0]])
    for f in files:
        b = np.array(Image.open(os.path.join(DL, 'Markings', f + '.png')).convert('RGBA'))
        a = np.where(b[:, :, 3:4] > 0, b, a)
    lum = a[:, :, :3].astype(float) @ [.299, .587, .114]
    on = a[:, :, 3] > 0
    top = lum[on].max() if on.any() else 255
    v = np.clip(lum / top * 255, 0, 255) if k != 'tabby' else np.full(lum.shape, 255.)
    v = np.clip(v * .55 + 255 * .45, 0, 255)  # keep a soft shade, never too dark
    out = np.dstack([v, v, v, a[:, :, 3]]).astype(np.uint8)
    strip([kcrop(out, rc) for rc in cells]).save(os.path.join(OUT, 'kitten', 'marks', k.replace(' ', '-') + '.png'), optimize=True)

base = sheets['orange_0']
kanchor = [head(np.array(kcrop(base, rc))) for rc in cells]
i = 0; kframes = {}
for k, v in KANIM.items(): kframes[k] = list(range(i, i + len(v))); i += len(v)

# ---------- pet cats ----------
P = 50
PANIM = {'idle': 'Idle', 'walk': 'Walk', 'run': 'Run', 'sit': 'Sitting', 'lay': 'Laying', 'sleep': 'Sleeping1',
         'sleep2': 'Sleeping2', 'groom': 'Licking 1', 'groom2': 'Licking 2', 'itch': 'Itch', 'meow': 'Meow', 'stretch': 'Stretching'}
pets = sorted(os.path.basename(d) for d in glob.glob(os.path.join(PET, 'Cat-*')))
pf = {}
for p in pets:
    fr = []
    for k, f in PANIM.items():
        path = os.path.join(PET, p, f'{p}-{f}.png')
        if not os.path.exists(path):  # Cat-3 has no Itch: hold its sitting frame instead (same frame count, so all breeds share one table)
            s = np.array(Image.open(os.path.join(PET, p, f'{p}-Sitting.png')).convert('RGBA'))
            n = Image.open(os.path.join(PET, 'Cat-1', f'Cat-1-{f}.png')).size[0] // P
            fr += [(k, s)] * n; continue
        a = np.array(Image.open(path).convert('RGBA'))
        fr += [(k, a[:, i * P:(i + 1) * P]) for i in range(a.shape[1] // P)]
    pf[p] = fr
pb = union([bbox(a) for fr in pf.values() for _, a in fr])
pcrop = lambda a: Image.fromarray(np.ascontiguousarray(a[pb[1]:pb[3], pb[0]:pb[2]]))
panchor = {}
for p, fr in pf.items():
    strip([pcrop(a) for _, a in fr]).save(os.path.join(OUT, 'cat', p.lower() + '.png'), optimize=True)
    panchor[p.lower()] = [head(np.array(pcrop(a))) for _, a in fr]
i = 0; pframes = {}
for k, _ in pf[pets[0]]:
    pframes.setdefault(k, []).append(i); i += 1

Image.open(os.path.join(PET, 'Meow-VFX', 'Meow-VFX.png')).save(os.path.join(OUT, 'meow.png'))

data = {
    'kitten': {'w': kb[2] - kb[0], 'h': kb[3] - kb[1], 'frames': kframes, 'anchor': kanchor, 'coats': coats,
               'marks': [k.replace(' ', '-') for k in MARKS]},
    'cat': {'w': pb[2] - pb[0], 'h': pb[3] - pb[1], 'frames': pframes, 'anchor': panchor, 'coats': [p.lower() for p in pets]},
}
with open(os.path.join(ROOT, 'cats-data.js'), 'w') as f:
    f.write('// made by tools/make-cats.py: sprite frame lists and head anchors [centre x, top y, face front x] per frame\n')
    f.write('const CAT_SPRITES = ' + json.dumps(data, separators=(',', ':')) + ';\n')
print('kitten', data['kitten']['w'], data['kitten']['h'], len(coats), 'coats; cat', data['cat']['w'], data['cat']['h'], pets)
