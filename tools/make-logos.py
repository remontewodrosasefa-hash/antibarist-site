# White versions of the roasters' logos for the black roaster boxes in the cover flow (ROASTERS[].logo in data.js).
#   /usr/bin/python3 tools/make-logos.py      (needs Pillow)
# Reads img/logos/ (the logos as the roasters' sites have them), writes img/logos/white/<id>.png|svg:
# white ink on see-through, the empty space around it cropped off. The page stays black and white.
import os, re
from PIL import Image, ImageOps

SRC = os.path.join(os.path.dirname(__file__), '..', 'img', 'logos')
OUT = os.path.join(SRC, 'white')
os.makedirs(OUT, exist_ok=True)

# how to read each raster: 'dark' = dark ink on light/see-through, 'light' = light ink on dark,
# 'alpha' = one-colour ink on see-through (its shape is all that counts)
RASTER = {
    'friedhats.jpg': 'dark',    # black wordmark in a white box with a black edge
    'liquiddream.jpg': 'dark',  # black wordmark on a white square
    'naughtydog.png': 'alpha',    # dark blue script on see-through
    'september.png': 'alpha',   # black umbrella + name on see-through
    'coffeein.png': 'badge',    # gold badge on see-through: keep its light/dark so the type inside still reads
}
SVG = {'curious.svg': 'curious.svg', 'doubleshot.svg': 'doubleshot.svg', 'dak-white.svg': 'dak.svg'}

for f, how in RASTER.items():
    im = Image.open(os.path.join(SRC, f)).convert('RGBA')
    a = im.getchannel('A')
    L = im.convert('L')
    if how == 'light':
        ink = L
    elif how == 'alpha':
        ink = Image.new('L', im.size, 255)
    elif how == 'dark':
        ink = ImageOps.invert(L)
    else:
        ink = L.point(lambda v: min(255, int(v * 1.25)))
    alpha = Image.composite(ink, Image.new('L', im.size, 0), a)    # see-through stays see-through
    alpha = alpha.point(lambda v: 0 if v < 24 else v)               # drop the faint background
    out = Image.new('RGBA', im.size, (255, 255, 255, 0))
    out.putalpha(alpha)
    box = alpha.getbbox()
    if box: out = out.crop(box)
    name = os.path.splitext(f)[0] + '.png'
    out.save(os.path.join(OUT, name), optimize=True)
    print(name, out.size)

for f, name in SVG.items():
    s = open(os.path.join(SRC, f)).read()
    s = s.replace('preserveAspectRatio="none"', '')
    s = re.sub(r'fill:\s*#[0-9a-fA-F]+', 'fill:#fff', s)
    s = re.sub(r'<svg ', '<svg fill="#fff" ', s, count=1)
    open(os.path.join(OUT, name), 'w').write(s)
    print(name)
