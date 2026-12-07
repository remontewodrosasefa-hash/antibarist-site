#!/usr/bin/env python3
"""Build the site for the Shopify theme (Dec 2026: everything is served by Shopify, nothing from GitHub).

Shopify themes keep every file in one flat assets/ folder, so each file gets a flat name:
  img/bags/cut/trim/x.webp -> ab_img_bags_cut_trim_x.webp,  app.js -> ab_app.js
and every path in the code is rewritten to match. The pages become two theme templates:
  templates/index<suffix>.liquid          the site (index.html), with <base> = the theme's assets folder
  templates/index.desktop.liquid          wide screens: the phone frame (desktop.html), the site written into it
Output: dist/shopify/ (a partial theme). Push it with:
  shopify theme push --path dist/shopify --theme <id> --nodelete
Usage: python3 tools/build-shopify.py [--suffix shopify]   (suffix = test template, e.g. /?view=shopify; none = the homepage)
"""
import hashlib, re, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'dist' / 'shopify'
SUFFIX = sys.argv[sys.argv.index('--suffix') + 1] if '--suffix' in sys.argv else ''
P = 'ab_'
# a test template gets its own copies of the scripts + styles (ab_<suffix>_app.js), so pushing it never changes the live
# homepage, which loads ab_app.js etc. (7 Dec 2026: before this a "test" push quietly updated the live site too). Images stay shared.
SP = P + (SUFFIX + '_' if SUFFIX else '')
SKIP_DIRS = {'img/intro'}  # not used since 5 Dec 2026

def flat(path): return P + path.replace('/', '_')

def rewrite(text):
    # path literals: img/... and fonts/... -> ab_img_..., directories joined with _
    text = re.sub(r'''(?<=['"`(\s=])(img|fonts)/((?:[A-Za-z0-9_.\-]+/)*)''',
                  lambda m: P + m.group(0).replace('/', '_'), text)
    # code that looks at / changes a path's folder
    text = text.replace("'/cut/trim/'", "'_cut_trim_'").replace("'/cut/'", "'_cut_'")
    text = text.replace('${L.kind}/${L.coat}', '${L.kind}_${L.coat}')
    return text

def main():
    if OUT.exists(): shutil.rmtree(OUT)
    (OUT / 'assets').mkdir(parents=True); (OUT / 'templates').mkdir()
    names = set()
    # images + fonts
    for f in sorted((ROOT / 'img').rglob('*')) + sorted((ROOT / 'fonts').rglob('*')):
        rel = f.relative_to(ROOT).as_posix()
        if not f.is_file() or f.name.startswith('.') or any(rel.startswith(d + '/') for d in SKIP_DIRS): continue
        n = flat(rel); names.add(n)
        if f.suffix == '.css':
            css = f.read_text()
            css = re.sub(r'url\(([\w.\-]+\.woff2)\)', lambda m: f'url({flat("fonts/" + m.group(1))})', css)
            (OUT / 'assets' / n).write_text(css)
        else:
            shutil.copy2(f, OUT / 'assets' / n)
    # scripts + styles (versioned so a new build is never served from cache)
    ver = {}
    for f in sorted(ROOT.glob('*.js')) + [ROOT / 'style.css']:
        n = SP + f.name; names.add(n)
        t = rewrite(f.read_text()); (OUT / 'assets' / n).write_text(t)
        ver[f.name] = hashlib.md5(t.encode()).hexdigest()[:8]
    ver['fonts/fonts.css'] = hashlib.md5((OUT / 'assets' / flat('fonts/fonts.css')).read_bytes()).hexdigest()[:8]

    # every flat asset name the code mentions must exist
    missing = set()
    for n in (OUT / 'assets').glob(P + '*'):
        if n.suffix not in ('.js', '.css'): continue
        for m in re.findall(r'ab_[A-Za-z0-9_.\-]+\.(?:png|jpg|webp|svg|woff2|css)\b', n.read_text()):
            if m not in names: missing.add(m)
    left = [(n.name, m) for n in (OUT / 'assets').glob(P + '*.js') for m in re.findall(r'''['"`(]img/[^'"`)]*''', n.read_text())]

    # the site page
    html = (ROOT / 'index.html').read_text()
    html = rewrite(html)
    # scripts + styles by their full address (Shopify's asset_url, versioned), not relative to <base>: some browsers
    # fetched them from the page's own folder (404) and then nothing worked (Remon, Dec 2026, desktop)
    full = lambda n: '{% endraw %}https:{{ \'' + n + '\' | asset_url }}{% raw %}'
    html = re.sub(r'(src|href)="(?!ab_)([\w\-]+\.(?:js|css))"', lambda m: f'{m.group(1)}="{full(SP + m.group(2))}"', html)
    html = html.replace(f'href="{flat("fonts/fonts.css")}"', f'href="{full(flat("fonts/fonts.css"))}"')
    html = re.sub(r'<title>.*?</title>\n?', '', html)
    html = html.replace("location.replace('desktop.html'+location.search+location.hash)",
                        "location.replace(abDesk())")
    head_at = html.index('<head>') + len('<head>')
    site = '{% layout none %}' + html[:head_at] + HEAD + '{% raw %}' + html[head_at:] + '{% endraw %}'
    name = f'index.{SUFFIX}.liquid' if SUFFIX else 'index.liquid'
    (OUT / 'templates' / name).write_text(site)

    desk = (ROOT / 'desktop.html').read_text()
    desk = rewrite(desk).replace(f'href="{flat("fonts/fonts.css")}"', 'href="{{ \'' + flat('fonts/fonts.css') + '\' | asset_url }}"')
    desk = re.sub(r'<script>.*?</script>', DESK_JS, desk, flags=re.S)
    desk = desk.replace('<title>Antibarist</title>', '<title>Antibarist · filter coffee, not people</title>\n<meta name="robots" content="noindex">')
    (OUT / 'templates' / 'index.desktop.liquid').write_text('{% layout none %}{% raw %}' + desk.replace('{{', '{% endraw %}{{').replace('}}', '}}{% raw %}') + '{% endraw %}')

    print(f'{len(names)} assets, templates: {name}, index.desktop.liquid -> {OUT.relative_to(ROOT)}')
    if missing: print('MISSING:', *sorted(missing), sep='\n  ')
    if left: print('paths not rewritten:', *left, sep='\n  ')
    return 1 if missing else 0

# put into the site's <head> (Liquid): files come from the theme's assets folder, links/addresses stay on this shop
HEAD = '''
<base href="https:{{ 'ab_app.js' | asset_url | split: 'ab_app.js' | first }}">
<title>Antibarist · filter coffee, not people</title>
<meta name="description" content="Hoa's coffee popup inside Frameworks Berlin. See what's on the shelf right now, reserve a bag, pick it up at the counter.">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Antibarist">
<meta property="og:title" content="Antibarist · filter coffee, not people">
<meta property="og:description" content="Hoa's coffee popup inside Frameworks Berlin. See what's on the shelf right now.">
<meta property="og:url" content="{{ shop.url }}">
<meta property="og:image" content="https:{{ 'ab_img_og_share.jpg' | asset_url }}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="{{ shop.url }}">
<link rel="icon" href="{{ 'ab_img_cat.png' | asset_url }}">
<script>
// inside the desktop phone frame the page is an iframe srcdoc (address about:srcdoc): its shop is the frame's parent
var AB_SD = location.protocol === 'about:';
window.SHOP_FORM = (AB_SD ? parent.location.origin : location.origin) + '/contact';
window.AB_VIEW = {{ template.suffix | json }};
// wide screens: the phone frame page (index.desktop.liquid), keeping ?test= / ?here= and #backroom
function abDesk() { var p = new URLSearchParams(location.search); p.delete('view'); p.set('view', 'desktop'); if (AB_VIEW) p.set('site', AB_VIEW); return location.pathname + '?' + p + location.hash; }
// with <base> on the assets folder, relative addresses ("#gallery") would point there: keep history on this page's address
['pushState', 'replaceState'].forEach(function (k) { var f = history[k]; history[k] = function (s, t, u) {
  if (typeof u === 'string') { if (AB_SD) { var h = u.indexOf('#'); u = 'about:srcdoc' + (h < 0 ? '' : u.slice(h)); } // in the frame only #… can change
    else if (!/^[a-z]+:/i.test(u)) u = new URL(u, location.href).href; }
  return f.call(history, s, t, u); }; });
</script>
'''

# the phone frame: Shopify forbids framing its pages (frame-ancestors 'none'), so the site isn't loaded by address:
# it's fetched and written into an empty frame, which then takes this page's own address
DESK_JS = '''<script>
  var p = new URLSearchParams(location.search), site = p.get('site') || '';
  p.delete('view'); p.delete('site');
  var clean = location.pathname + (String(p) ? '?' + p : '') + location.hash;
  if (Math.min(screen.width, innerWidth) <= 789) location.replace(clean);
  else {
    history.replaceState(null, '', clean);
    var q = new URLSearchParams(p); if (site) q.set('view', site);
    fetch(location.pathname + (String(q) ? '?' + q : ''), { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (html) {
      // a normal frame page (srcdoc), not written in with document.open (Remon, Dec 2026: on desktop no click did anything).
      // its address is about:srcdoc, so #backroom etc. are handed over before the page's own scripts run
      var start = '<script>' + (location.hash ? 'history.replaceState(null, "", "about:srcdoc" + ' + JSON.stringify(location.hash) + ');' : '') + '<\\/script>';
      document.getElementById('phone').srcdoc = html.replace(/<head>/i, '<head>' + start);
    });
  }
</script>'''

if __name__ == '__main__': sys.exit(main())
