# Builds img/frames/ from the Frameworks frame photos in the frameworks-framed project. Needs Pillow.
#   python3 tools/make-frames.py ~/Downloads/frameworks-framed/assets img/frames
# chipped: Frameworks' reclaimed-wood frame from the frameworks-framed project (frames/chipped-atlas.jpg = 4 straightened sides + 4 real corners)
import sys
from PIL import Image, ImageDraw, ImageEnhance
src, out = sys.argv[1], sys.argv[2]
L = 1000
def side(img, length, thick):  # horizontal strip, scaled to thick, tiled/mirrored to length
    im = img.resize((round(img.width * thick / img.height), thick), Image.LANCZOS)
    o = Image.new('RGB', (length, thick)); x = 0; flip = False
    while x < length:
        o.paste(im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im, (x, 0)); x += im.width; flip = not flip
    return o
def chipped():
    # the real chipped frame: 4 straightened sides + its 4 real corners (atlas rows of 86 px)
    a = Image.open(f'{src}/frames/chipped-atlas.jpg').convert('RGB'); T = 86
    lens = {'top': 699, 'bottom': 699, 'left': 959, 'right': 959}
    st = {s: a.crop((0, i*T, lens[s], i*T + T)) for i, s in enumerate(lens)}
    k = 86; s2 = L + 2*k; o = Image.new('RGB', (s2, s2), (128, 128, 128))
    o.paste(side(st['top'], L, k), (k, 0))
    o.paste(side(st['bottom'], L, k).rotate(180), (k, s2-k))
    o.paste(side(st['left'], L, k).rotate(90, expand=True), (0, k))
    o.paste(side(st['right'], L, k).rotate(-90, expand=True), (s2-k, k))
    for c, (x, y) in enumerate([(0, 0), (s2-k, 0), (s2-k, s2-k), (0, s2-k)]):
        o.paste(a.crop((c*T, 4*T, c*T + T, 5*T)), (x, y))
    return o, k
im, k = chipped(); im.save(f'{out}/frame-chipped.jpg', quality=82, optimize=True, progressive=True)
Image.open(f'{src}/config/chipped-t.jpg').convert('RGB').save(f'{out}/plank-chipped.jpg', quality=82, optimize=True)
print('chipped slice', k)
# planks: just the outer wood face of each strip (no inner lip)
for w, f in [('chipped', .7)]:
    im = Image.open(f'{src}/config/{w}-t.jpg').convert('RGB')
    im.crop((0, 0, im.width, int(im.height * f))).save(f'{out}/plank-{w}.jpg', quality=82, optimize=True)

# Frameworks' Potsdam frames (solid wood), from their product photos (the frame hangs straight on a grey wall, white paper inside):
# Frameworks_Fotoformat30x40_BilderrahmenVollholz_<Wood>_1_1536x1536.jpg in the folder given as 3rd argument (~/Downloads).
# The whole real frame is cut out (real corners and grain) and used as the border-image; slice = how thick each side is there.
import os
photos = sys.argv[3] if len(sys.argv) > 3 else os.path.expanduser('~/Downloads')
POTSDAM = {'maple': 'Ahorn', 'oak': 'Eiche', 'alder': 'Erle', 'cherry': 'Kirsche', 'walnut': 'Nuss'}
def is_wood(p): r, g, b = p; return (r - b) > 22 or (r + g + b) / 3 < 120
def runs(im, line):
    px = im.load(); out, cur = [], None
    for i, xy in enumerate(line):
        if is_wood(px[xy]):
            cur = [i, i] if cur is None else [cur[0], i]
        elif cur is not None:
            if cur[1] - cur[0] > 15: out.append(cur)
            cur = None
    return out

# the product photos keep a sliver of the light wall (and its shadow) round the frame's outer edge: invisible on a light page,
# a pale outline on a dark one. so each side is trimmed inward until its edge line is as dark as the wood itself, plus 2 px
def tighten(f, sl):
    px = f.load(); W, H = f.size
    def line_lum(side, i):
        if side in 'tb':
            y = i if side == 't' else H - 1 - i; pts = [(x, y) for x in range(int(W * .2), int(W * .8), 3)]
        else:
            x = i if side == 'l' else W - 1 - i; pts = [(x, y) for y in range(int(H * .2), int(H * .8), 3)]
        return sum(.299 * px[p][0] + .587 * px[p][1] + .114 * px[p][2] for p in pts) / len(pts)
    cut = {}
    for side, k in zip('trbl', sl):
        wood = line_lum(side, k // 2)   # the middle of the moulding
        i = 0
        while i < k // 3 and line_lum(side, i) > wood + 18: i += 1
        cut[side] = i + 2
    f = f.crop((cut['l'], cut['t'], W - cut['r'], H - cut['b']))
    return f, tuple(k - cut[s] for s, k in zip('trbl', sl)), cut
for wood, de in POTSDAM.items():
    im = Image.open(f'{photos}/Frameworks_Fotoformat30x40_BilderrahmenVollholz_{de}_1_1536x1536.jpg').convert('RGB')
    W, H = im.size
    (l0, l1), (r0, r1) = runs(im, [(x, 800) for x in range(W)])[:2]
    (t0, t1), (b0, b1) = runs(im, [(768, y) for y in range(H)])[:2]
    f = im.crop((l0, t0, r1 + 1, b1 + 1))
    sl = (t1 - t0 + 1, r1 - r0 + 1, b1 - b0 + 1, l1 - l0 + 1)  # top right bottom left
    f, sl, cut = tighten(f, sl); print(wood, 'trimmed', cut)
    f.save(f'{out}/frame-{wood}.jpg', quality=85, optimize=True, progressive=True)
    # plank for the shelves: the top bar between the corners, with a mirrored copy so it repeats without a seam
    bar = f.crop((sl[3] + 10, 0, f.width - sl[1] - 10, sl[0]))
    pl = Image.new('RGB', (bar.width * 2, bar.height)); pl.paste(bar, (0, 0)); pl.paste(bar.transpose(Image.FLIP_LEFT_RIGHT), (bar.width, 0))
    pl.save(f'{out}/plank-{wood}.jpg', quality=82, optimize=True)
    tone = tuple(round(sum(c) / len(c)) for c in zip(*bar.getdata()))
    print(wood, 'slice', ' '.join(map(str, sl)), 'size', f.size, 'tone', tone)

# Frameworks' darker recycled-wood frames (Neukölln line), from their product photos in the same folder. Some have a picture
# inside, so each side's thickness is the shortest frame run over several lines (a dark picture can't make it look thicker)
RECYCLED = {
    'darkbrown': 'Frameworks_DINA4_Bilderrahmen_aus_recyceltem_Holz_Doppel_dunkelbraunprofiliert_1_1536x1536',
    'oxblood': 'Frameworks_DINA4_Bilderrahmen_aus_recyceltem_Holz_rotbraunochsenblut_1_1152x1152',
    'black': 'Frameworks_DINA4_Bilderrahmen_aus_recyceltem_Holz_schwarz_1_1536x1536',
    'chippedblack': 'Frameworks_DINA5_Bilderrahmen_aus_recyceltem_Holz_schwarzabblaetternd_1_1536x1536',
}
def is_frame(p): r, g, b = p; return (r + g + b) / 3 < 150 or (r - b) > 22
def lum(p): return .299 * p[0] + .587 * p[1] + .114 * p[2]
def outer(px, pts):  # index of the first frame pixel coming in from the wall
    for i, xy in enumerate(pts):
        if is_frame(px[xy]) and all(is_frame(px[pts[i + k]]) for k in (2, 4, 6)): return i
def inner(px, pts, o):  # the frame's inner edge: the biggest step in brightness 25..260 px in from its outer edge
    v = [sum(lum(px[pts[min(len(pts) - 1, i + k)]]) for k in range(-2, 3)) / 5 for i in range(len(pts))]
    best, at = -1, o + 25
    for i in range(o + 25, min(len(pts) - 6, o + 260)):
        d = abs(v[i + 3] - v[i - 3])
        if d > best: best, at = d, i
    return at - o
for wood, name in RECYCLED.items():
    im = Image.open(f'{photos}/{name}.jpg').convert('RGB')
    if im.width != 1536: im = im.resize((1536, 1536), Image.LANCZOS)
    px = im.load(); W, H = im.size
    ys = [int(H * (.3 + .02 * k)) for k in range(18)]; xs = [int(W * (.33 + .02 * k)) for k in range(18)]
    lines = [[(x, y) for x in range(W)] for y in ys] + [[(x, y) for x in range(W - 1, -1, -1)] for y in ys] + \
            [[(x, y) for y in range(H)] for x in xs] + [[(x, y) for y in range(H - 1, -1, -1)] for x in xs]
    os_, ks = [], []
    for ln in lines:
        o = outer(px, ln); os_.append(o); ks.append(inner(px, ln, o))
    med = lambda a: sorted(a)[len(a) // 2]
    n = len(ys); l0, r0, t0, b0 = med(os_[:n]), W - 1 - med(os_[n:2*n]), med(os_[2*n:3*n]), H - 1 - med(os_[3*n:])
    k = sorted(ks)[len(ks) // 4]; sl = (k, k, k, k)   # lower quartile: never take in any of the picture
    f = im.crop((l0, t0, r0 + 1, b0 + 1)); f, sl, cut = tighten(f, sl); print(wood, 'trimmed', cut)
    f.save(f'{out}/frame-{wood}.jpg', quality=85, optimize=True, progressive=True)
    bar = f.crop((sl[3] + 10, 0, f.width - sl[1] - 10, sl[0]))
    pl = Image.new('RGB', (bar.width * 2, bar.height)); pl.paste(bar, (0, 0)); pl.paste(bar.transpose(Image.FLIP_LEFT_RIGHT), (bar.width, 0))
    pl.save(f'{out}/plank-{wood}.jpg', quality=82, optimize=True)
    tone = tuple(round(sum(c) / len(c)) for c in zip(*bar.getdata()))
    print(wood, 'slice', ' '.join(map(str, sl)), 'size', f.size, 'tone', tone, 'lum', round(lum(tone)), 'thickness spread', sorted(ks)[len(ks)//4], sorted(ks)[3*len(ks)//4])
