# Frames the gallery like a framer would: looks at every photo in GALLERY (data.js) and writes, per photo,
#   fr:  which Frameworks frame (a key of FRAMES), or '' = not framed, the photo stays as it is
#   mat: the passepartout: 0 = none, 'plain' (one colour), 'double' (top mat + a thin reveal of a second colour), 'float' (the photo
#        lifted off the mat, no window), mc = mat colour, rv = reveal colour (double only)
# Run again after adding photos:  python3 tools/frame-gallery.py   (needs Pillow; prints why it picked what). It overwrites hand edits.
#
# The rules (a framer's, simplified; Remon, Dec 2026):
#  - not everything is framed: about 4 in 10, the ones that read as pictures (art, close-ups, calm photos). busy scenes of the shop
#    stay plain. never 3 framed or 3 plain in a row, so the page keeps its magazine rhythm
#  - the frame takes its value from the photo: dark, heavy photos get the dark frames (black, dark brown, walnut, chipped black),
#    reddish ones oxblood or cherry, light ones the light woods. light woods (maple, alder, oak) are kept to about one in five
#  - photos of the shop wall and the counter get the reclaimed frames (chipped white, chipped black, black)
#  - no frame twice within four photos
#  - the mat is chosen, not always white:
#      dark, moody photo        -> black mat with a white core line (gallery look), or none if the frame is already dark and heavy
#      photo with a clear accent -> a mat in that colour, muted (dusty, never the loud version), or a white double mat with a thin reveal of it
#      object close-up          -> float: the photo sits on the mat with a shadow, no window
#      the rest                 -> warm white for warm photos, bright white for cool ones
#    busy wide scenes go into the frame tight. no mat style twice in a row
import re, os, colorsys
from PIL import Image, ImageFilter, ImageStat
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
src = open(os.path.join(root, 'data.js')).read()
# value (luminance) + warmth (red minus blue) of each frame's face (tools/make-frames.py prints them)
WOODS = {'maple': (184, 58), 'alder': (158, 79), 'cherry': (139, 81), 'oak': (134, 70), 'walnut': (99, 36),
         'oxblood': (92, 41), 'chippedblack': (68, 0), 'darkbrown': (48, 22), 'black': (34, 2), 'chipped': (200, 25)}
LIGHT = {'maple', 'alder', 'oak'}
RECLAIMED = {'chipped', 'chippedblack', 'black'}
def lum(c): return .299 * c[0] + .587 * c[1] + .114 * c[2]
def hexc(rgb): return '#%02X%02X%02X' % tuple(max(0, min(255, round(v))) for v in rgb)
def muted(rgb, l, s_scale):  # a dusty version of a colour: same hue, less saturation, set lightness
    h, _, s = colorsys.rgb_to_hls(*[v / 255 for v in rgb])
    return hexc([v * 255 for v in colorsys.hls_to_rgb(h, l, min(.5, s * s_scale))])
def look(f):
    im = Image.open(os.path.join(root, 'img/gallery', f + '.webp')).convert('RGB'); im.thumbnail((240, 240))
    px = list(im.getdata()); ls = sorted(lum(p) for p in px)
    edges = ImageStat.Stat(im.convert('L').filter(ImageFilter.FIND_EDGES)).mean[0]
    mids = [p for p in px if 60 < lum(p) < 190] or px
    warm = sum(p[0] - p[2] for p in mids) / len(mids)
    red = sum(p[0] - p[1] for p in mids) / len(mids)
    # accent: the most colourful of the photo's main colours that covers at least 4% of it
    q = im.quantize(8).convert('RGB'); counts = q.getcolors(64) or []
    acc, best = None, 0
    for n, c in counts:
        h, l, s = colorsys.rgb_to_hls(*[v / 255 for v in c])
        if n / len(px) > .04 and .2 < l < .85 and s * min(1, n / len(px) * 6) > best: best, acc = s * min(1, n / len(px) * 6), c
    return {'L': sum(ls) / len(ls), 'p35': ls[int(len(ls) * .35)], 'warm': warm, 'red': red, 'busy': edges,
            'w': im.width, 'h': im.height, 'acc': acc, 'acc_s': best}

lines = re.findall(r"^  \{ f: 'g\d+'.*$", src, re.M)
info = []
for line in lines:
    f, k = re.search(r"f: '(g\d+)', k: '(\w+)'", line).groups()
    info.append((line, f, k, look(f)))
# 1. which ones get a frame: how much each reads as a picture, top ~40%, then fix the rhythm
def worth(k, m):
    return (2 if k in ('art', 'close') else 0) + (1.5 if m['busy'] < 14 else 0) + (1 if m['acc_s'] > .25 else 0) - (1.5 if m['busy'] > 25 else 0) - (1 if m['w'] > m['h'] * 1.15 else 0)
ws = [worth(k, m) for _, _, k, m in info]
cut = sorted(ws, reverse=True)[int(len(ws) * .4)]
framed = [w > cut for w in ws]
for i in range(2, len(framed)):
    if framed[i] == framed[i - 1] == framed[i - 2]: framed[i] = not framed[i]

out, recent, used, prev_mat = src, [], [], None
for (line, f, k, m), fr_on in zip(info, framed):
    new = re.sub(r",? fr: '\w*'|,? mat: (\d|'\w+')|,? mc: '[#\w]+'|,? rv: '[#\w]+'", '', line)
    if not fr_on:
        out = out.replace(line, new.replace(' }', ", fr: '' }"), 1)
        print(f'{f} {k:7} plain'); continue
    target = max(30, min(190, m['p35'] * 1.2 + 15))
    score = {}
    for w, (wl, ww) in WOODS.items():
        s = abs(wl - target) + abs(ww - (25 + m['warm'] * .6)) * .3
        if w in ('cherry', 'oxblood') and m['red'] > 18: s -= 12
        if w in RECLAIMED and k in ('shelf', 'counter'): s -= 18
        if w in LIGHT and sum(u in LIGHT for u in used) + 1 > (len(used) + 1) * .2: s += 40   # light woods: about one in five
        score[w] = s
    for i, w in enumerate(reversed(recent)):
        if w in score: score[w] += 45 - 10 * i
    fr = min(score, key=score.get); recent = (recent + [fr])[-3:]; used.append(fr)
    wide, dark_frame = m['w'] > m['h'] * 1.15, WOODS[fr][0] < 70
    acc = m['acc']
    # 2. the mat
    opts = []
    if k == 'close' and m['busy'] < 16 and not dark_frame: opts.append(('float', '#F1ECE2' if m['warm'] > 14 else '#EEEEEA', None))
    if wide and m['busy'] > 20: opts.append((0, None, None))
    if m['L'] < 80: opts.append(('plain', '#1E1D1B', None) if not dark_frame else (0, None, None))
    if acc and m['acc_s'] > .22:
        opts.append(('plain', muted(acc, .78, .55), None))
        opts.append(('double', '#F3EFE7' if m['warm'] > 14 else '#F8F8F5', muted(acc, .45, .8)))
    opts.append(('plain', '#F1ECE2' if m['warm'] > 14 else '#F8F8F5', None))
    pick = next((o for o in opts if o[0] != prev_mat or o[0] == 0), opts[0]); prev_mat = pick[0]
    mat, mc, rv = pick
    add = f", fr: '{fr}', mat: {repr(mat) if mat else 0}" + (f", mc: '{mc}'" if mc else '') + (f", rv: '{rv}'" if rv else '')
    out = out.replace(line, new.replace(' }', add + ' }'), 1)
    print(f"{f} {k:7} L{m['L']:4.0f} busy {m['busy']:4.1f} acc {hexc(acc) if acc else '-'} {m['acc_s']:.2f} -> {fr:12} {mat or 'no mat'} {mc or ''} {rv or ''}")
open(os.path.join(root, 'data.js'), 'w').write(out)
