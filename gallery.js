// Gallery: photos from the shoots at the counter, laid out like a magazine you scroll through.
// Its own page like the back room (#gallery), reached by swiping the menu sideways.
// Photos + categories live in data.js (GALLERY, GALLERY_KINDS, GALLERY_SHOOTS); people's back room photos join as "shared by you all".
// Loaded last (uses app.js + room.js: $, esc, hit, place, closeCoffee, closePop, postsOf, coffeeBy, roomApi, lightbox, roomPushed).

const GAL = { f: 'all', list: [], at: 0 };
const galSrc = g => `img/gallery/${g.f}.webp`;

function galShared() {
  if (typeof postsOf !== 'function') return [];
  return postsOf('photo').filter(p => roomApi.url(p.photo)).reverse().map(p => {
    const k = coffeeBy(p.coffee);
    return { k: 'shared', src: roomApi.url(p.photo), c: p.body || (k ? k.n : ''), by: p.name, post: p.id };
  });
}
function galAll() { return [...GALLERY.map(g => ({ ...g, src: galSrc(g) })), ...galShared()]; }

// layouts, picked by orientation and position so the page never settles into a grid:
// bleed = edge to edge · right / left = big, running off one side · mid = small in the middle · side = small, to one side · pair = two portraits side by side, staggered
function galLayout(list) {
  const out = []; let p = 0, l = 0;
  for (let i = 0; i < list.length; i++) {
    const g = list[i], tall = !g.w || g.h > g.w, next = list[i + 1];
    if (!tall) { out.push({ t: ['bleed', 'right', 'left'][l++ % 3], g: [g] }); continue; }
    const kind = ['mid', 'pair', 'left', 'side', 'pair', 'right'][p++ % 6];
    if (kind === 'pair' && next && (!next.w || next.h > next.w)) { out.push({ t: 'pair', g: [g, next] }); i++; }
    else out.push({ t: kind === 'pair' ? 'mid' : kind, g: [g] });
  }
  return out;
}

const pad2 = n => String(n).padStart(2, '0');
// some photos hang in a Frameworks frame (FRAMES in data.js), framed the way a framer would: tools/frame-gallery.py picks, from the
// photo itself, fr = the frame ('' = left as it is), mat = passepartout (0, 'plain', 'double' = with a thin reveal rv, 'float' = photo
// lifted off the mat) and mc = its colour. people's own photos stay as they are.
// the frame is the real frame photo as a border-image (img/frames/frame-<id>.jpg), so it always hugs the photo's own shape.
// sizes, like a real piece: moulding = 5.5% of the picture's short side per 2 cm of moulding (Potsdam = 2 cm on a 30 x 40),
// mat = 13% of the short side, a bit wider at the bottom (bottom weighting, so the picture doesn't look like it's sinking).
// a small framed piece on the page always gets a mat: it needs the room. framed pieces never touch the screen edge (style.css)
function galFraming(g, n, t) {
  g.frame = FRAMES[g.fr] ? g.fr : null;
  g.matStyle = !g.frame ? 0 : g.mat ? g.mat : ['mid', 'side', 'pair'].includes(t) ? 'plain' : 0;
  g.matOn = g.matStyle ? 1 : 0;
}
// the css for one framed photo: --ar = short side / width, --wf = moulding width vs a 2 cm one, --ra = the photo's own shape
function galFrameCss(g) {
  const f = FRAMES[g.frame];
  return `--fr:url('img/frames/frame-${g.frame}.jpg');--fs:${f.slice};--wf:${f.w / 2};--mat:${g.matOn};--mc:${g.mc || '#F1ECE2'};--rv:${g.rv || 'transparent'}` +
    (g.w ? `;--ar:${Math.min(1, g.h / g.w).toFixed(3)};--ra:${g.w}/${g.h}` : '');
}
const galCls = g => g.frame ? ['framed', g.matOn && 'matted', g.matStyle === 'double' && 'double', g.matStyle === 'float' && 'float'].filter(Boolean).join(' ') : '';
function galFig(g, n, t) {
  galFraming(g, n, t);
  const cap = [pad2(n), g.c, g.k === 'shared' ? 'by ' + g.by : ''].filter(Boolean).map(esc).join(' · ');
  const r = !g.frame && g.w ? `aspect-ratio:${g.w}/${g.h}` : '';
  return `<figure class="gf${g.frame ? ' framed' : ''}"><button data-n="${n - 1}" class="${galCls(g)}" style="${g.frame ? galFrameCss(g) : ''}" aria-label="${esc(g.c || 'photo')}"><img src="${esc(g.src)}" alt="${esc(g.c || 'at the counter')}" loading="lazy" decoding="async" style="${r}"></button><figcaption>${cap}</figcaption></figure>`;
}
// the big view: the same piece, as big as fits. returns the picture's size + moulding + mat in px
function galFit(g, W, H) {
  const wf = FRAMES[g.frame].w / 2, ar = g.w / g.h;
  for (let cw = W; cw > 40; cw -= 4) {
    const ch = cw / ar, s = Math.min(cw, ch), k = Math.min(40, Math.max(6, s * .055 * wf)), m = g.matOn ? Math.max(14, s * .13) : 0, mb = m * 1.15;
    if (cw + 2 * (k + m) <= W && ch + 2 * k + m + mb <= H) return { cw, ch, k, m, mb };
  }
  return { cw: 40, ch: 40 / ar, k: 6, m: 0, mb: 0 };
}

// the wall behind the gallery (GALLERY_WALLS in data.js): black unless the visitor picked another (localStorage.galwall)
function galWallId() { const w = localStorage.getItem('galwall'); return GALLERY_WALLS[w] ? w : Object.keys(GALLERY_WALLS)[0]; }
function galWall(id) {
  const w = GALLERY_WALLS[id], b = document.body.style;
  b.setProperty('--gal', w.bg); b.setProperty('--gal-ink', w.ink); b.setProperty('--gal-wall', w.img ? `url('${w.img}')` : 'none');
  document.body.classList.toggle('galphoto', !!w.img);
  document.querySelectorAll('.gwall button').forEach(x => x.setAttribute('aria-pressed', x.dataset.wall === id));
}
let galPushed = false, galSeen = null;
function openGallery() {
  if (galOn()) return;
  closeCoffee(); closePop(); $('sheet').classList.remove('on');
  if (roomOn()) { history.replaceState(null, '', '#gallery'); galPushed = roomPushed; roomPushed = false; closeRoom(true); } // swap pages, keep one history step
  else if (location.hash !== '#gallery') { history.pushState(null, '', '#gallery'); galPushed = true; }
  document.body.classList.add('ingallery');
  document.querySelectorAll('.w').forEach(w => w.classList.toggle('on', w.dataset.go === 'gallery'));
  const w = document.querySelector('.w[data-go=gallery]'); w && w.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  galWall(galWallId()); drawGallery(); $('gallery').scrollTop = 0; $('gallery').onscroll = galMenu; galMenu();
}

function drawGallery() {
  const all = galAll(), kinds = [...Object.keys(GALLERY_KINDS), 'shared'].filter(k => all.some(g => g.k === k));
  if (GAL.f !== 'all' && !kinds.includes(GAL.f)) GAL.f = 'all';
  const list = GAL.f === 'all' ? all : all.filter(g => g.k === GAL.f);
  GAL.list = list;
  // "all" reads like an issue: one chapter per shoot (big date), then people's photos. a category = one long run
  const parts = GAL.f === 'all'
    ? [...Object.entries(GALLERY_SHOOTS).map(([s, d], i) => ({ no: i + 1, title: d, sub: '', items: list.filter(g => g.s === s) })),
       { no: Object.keys(GALLERY_SHOOTS).length + 1, title: 'yours', sub: 'from the back room', items: list.filter(g => g.k === 'shared') }].filter(c => c.items.length)
    : [{ items: list }];
  let n = 0;
  const body = parts.map(c => `${c.title ? `<header class="gch"><span>no. ${c.no}</span><b>${esc(c.title)}</b><span>${[c.sub, c.items.length + ' photos'].filter(Boolean).map(esc).join(' · ')}</span></header>` : ''}
    ${galLayout(c.items).map(b => `<div class="gb ${b.t}">${b.g.map(g => galFig(g, ++n, b.t)).join('')}</div>`).join('')}`).join('');
  const label = k => k === 'all' ? 'all' : k === 'shared' ? 'shared by you all' : GALLERY_KINDS[k];
  $('gallery').innerHTML = `<div id="gal">
    <div class="gcover"><img src="img/gallery/${GALLERY_COVER}.webp" alt="" fetchpriority="high">
      <div class="gcmeta">${GALLERY_ISSUE.map(t => `<span>${esc(t)}</span>`).join('')}</div>
      <div class="brcap"><h1>the bags got jealous of the frames.</h1><p><span>${all.length} photos · ${Object.keys(GALLERY_SHOOTS).length} shoots</span><span>scroll ↓</span></p></div></div>
    <div class="gwall" role="group" aria-label="wall">wall ${Object.entries(GALLERY_WALLS).map(([id, w]) => `<button data-wall="${id}" aria-label="${esc(w.name)}" title="${esc(w.name)}" aria-pressed="${id === galWallId()}" style="--sw:${w.img ? `url('${w.img}')` : w.bg}"></button>`).join('')}</div>
    <div class="gfil"><div class="origins">${['all', ...kinds].map(k => `<button data-f="${k}" class="${GAL.f === k ? 'on' : ''}">${label(k)}</button>`).join('')}</div></div>
    ${body}
    <p class="gend">no bags were framed. yet.</p>${legalLine()}</div>`;
  $('gallery').onclick = e => {
    const wb = e.target.closest('[data-wall]');
    if (wb) { localStorage.setItem('galwall', wb.dataset.wall); galWall(wb.dataset.wall); hit('gallery_wall', { wall: wb.dataset.wall }); return; }
    const f = e.target.closest('[data-f]');
    if (f) { if (f.dataset.f === GAL.f) return; GAL.f = f.dataset.f; hit('gallery_filter', { f: GAL.f }); drawGallery(); const top = $('gal').querySelector('.gfil'); $('gallery').scrollTop = Math.min($('gallery').scrollTop, top.offsetTop - 70); return; }
    const b = e.target.closest('[data-n]'); if (b) galView(+b.dataset.n);
  };
  // photos rise in as they scroll into view
  galSeen && galSeen.disconnect();
  galSeen = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); galSeen.unobserve(x.target); } }), { root: $('gallery'), rootMargin: '0px 0px -8% 0px' }) : null;
  $('gal').querySelectorAll('.gf,.gch').forEach(el => galSeen ? galSeen.observe(el) : el.classList.add('in'));
}

// big view: black, one photo, swipe or ‹ › through the current list.
// the photo gets a fixed area (fills the space between ✕ and the controls), the controls are pinned to the bottom:
// nothing moves when you go to the next photo, whatever its shape. built once, then only the photo + text change
function galView(i) {
  const list = GAL.list, g = list[i], el = $('lightbox'); if (!g) return;
  if (g.post) { el.classList.remove('gl'); el.ontouchstart = el.ontouchend = null; return lightbox(g.post); } // people's photos: the back room's own view (reactions, message, report)
  GAL.at = i; hit('gallery_photo', { photo: g.f || 'shared' });
  if (!el.classList.contains('gl') || !el.classList.contains('on') || !el.querySelector('.gbig')) {
    const A = d => `<svg width="10" height="16" viewBox="0 0 9 14" fill="none"><path d="${d > 0 ? 'M2 1l6 6-6 6' : 'M7 1L1 7l6 6'}" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    el.innerHTML = `<button class="x" data-lb="x" aria-label="close"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
      <div class="gstage"><span class="gpiece"><img class="gbig" alt=""></span></div>
      <div class="gnav"><button data-lb="-1" aria-label="previous">${A(-1)}</button><span class="gcap"><b></b><i></i><a class="gbuy" target="_blank" rel="noopener"></a></span><button data-lb="1" aria-label="next">${A(1)}</button></div>`;
    el.classList.add('gl', 'on');
    el.onclick = e => {
      const a = e.target.closest('[data-lb]');
      if (e.target === el || e.target.classList.contains('gstage') || (a && a.dataset.lb === 'x')) return galShut();
      if (a && !a.disabled) galStep(+a.dataset.lb);
      const buy = e.target.closest('.gbuy'); if (buy) hit('frame_shop', { frame: buy.dataset.fr, photo: GAL.list[GAL.at].f });
    };
    let x0 = null;
    el.ontouchstart = e => { x0 = e.touches[0].clientX; };
    el.ontouchend = e => { if (x0 == null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 50) galStep(d < 0 ? 1 : -1); };
  }
  const img = el.querySelector('.gbig');
  img.src = g.src; img.alt = g.c || 'at the counter';
  if (g.frame === undefined) galFraming(g, i + 1, '');
  const fr = g.frame, buy = el.querySelector('.gbuy'), st = el.querySelector('.gstage'), piece = el.querySelector('.gpiece');
  // framed: the frame + mat around the photo, sized to fit. not framed: the photo as it is
  piece.className = 'gpiece ' + (fr ? galCls(g) : 'bare');
  buy.style.visibility = fr ? '' : 'hidden'; // keeps its line, so the arrows don't move
  if (fr) { buy.href = FRAMES[fr].url; buy.dataset.fr = fr; buy.innerHTML = `in ${esc(FRAMES[fr].name)} · <u>buy this frame</u> ›`; }
  const place = () => {
    if (!fr) { img.style.cssText = ''; piece.style.cssText = ''; return; }
    if (!g.w) { g.w = img.naturalWidth; g.h = img.naturalHeight; } if (!g.w) return;
    const z = galFit(g, st.clientWidth - 32, st.clientHeight), px = v => v.toFixed(1) + 'px';
    img.style.cssText = galFrameCss(g) + `;width:${px(z.cw)};height:${px(z.ch)};border-width:${px(z.k)};padding:${px(z.m)} ${px(z.m)} ${px(z.mb)}`;
    piece.style.cssText = `--k:${px(z.k)};--m:${px(z.m)};--mb:${px(z.mb)};--rv:${g.rv || 'transparent'}`;
  };
  img.onload = place; place();
  el.querySelector('.gcap b').textContent = `${pad2(i + 1)} / ${pad2(list.length)}`;
  el.querySelector('.gcap i').textContent = [g.c, g.s && GALLERY_SHOOTS[g.s], g.by && 'by ' + g.by].filter(Boolean).join(' · ');
  el.querySelector('[data-lb="-1"]').disabled = i === 0;
  el.querySelector('[data-lb="1"]').disabled = i === list.length - 1;
  [list[i - 1], list[i + 1]].forEach(n => n && n.src && !n.post && (new Image().src = n.src)); // the next one is ready before the swipe
}
// next / previous skip people's photos (they open in the back room's own view, not here)
function galStep(d) { for (let j = GAL.at + d; GAL.list[j]; j += d) if (!GAL.list[j].post) return galView(j); }
// turning the phone or resizing: fit the framed photo again
addEventListener('resize', () => { const el = $('lightbox'); if (el.classList.contains('gl') && el.classList.contains('on') && GAL.list[GAL.at]) galView(GAL.at); });
function galShut() { const el = $('lightbox'); el.classList.remove('on', 'gl'); el.ontouchstart = el.ontouchend = null; }
document.addEventListener('keydown', e => {
  if (!galOn() || !$('lightbox').classList.contains('gl') || !$('lightbox').classList.contains('on')) return;
  if (e.key === 'ArrowRight') galStep(1);
  if (e.key === 'ArrowLeft') galStep(-1);
  if (e.key === 'Escape') galShut();
});

// the black top like the landing page + Behind the bar (Remon, 6 Dec 2026): the menu sits on it with white words until the line would slide under it
function galMenu() {
  const c = document.querySelector('#gal .brcap'), m = $('menuline');
  document.body.classList.toggle('galover', !!c && galOn() && c.getBoundingClientRect().top > m.getBoundingClientRect().bottom);
}
function closeGallery(fromHistory) {
  if (!galOn()) return;
  galSeen && galSeen.disconnect();
  document.body.classList.remove('ingallery', 'galphoto', 'galover'); $('gallery').innerHTML = ''; galShut();
  document.querySelectorAll('.w').forEach(w => w.classList.toggle('on', w.dataset.go === 'roasters'));
  if (!fromHistory && location.hash === '#gallery') { if (galPushed) history.back(); else history.replaceState(null, '', location.pathname + location.search); }
  galPushed = false; place();
}
// opening the back room from the gallery: swap the address instead of stacking history (see openGallery)
const openRoomFromAnywhere = openRoom;
openRoom = (tab, o) => {
  if (galOn()) { history.replaceState(null, '', '#backroom'); roomPushed = galPushed; galPushed = false; closeGallery(true); }
  return openRoomFromAnywhere(tab, o);
};
addEventListener('popstate', () => { if (location.hash === '#gallery') galOn() || openGallery(); else closeGallery(true); });
if (location.hash === '#gallery') openGallery(); // a shared link straight into the gallery
