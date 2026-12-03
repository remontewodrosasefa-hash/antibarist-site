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
function galFig(g, n, t) {
  const r = g.w ? `aspect-ratio:${g.w}/${g.h}` : '';
  const cap = [pad2(n), g.c, g.k === 'shared' ? 'by ' + g.by : ''].filter(Boolean).map(esc).join(' · ');
  return `<figure class="gf"><button data-n="${n - 1}" aria-label="${esc(g.c || 'photo')}"><img src="${esc(g.src)}" alt="${esc(g.c || 'at the counter')}" loading="lazy" decoding="async" style="${r}"></button><figcaption>${cap}</figcaption></figure>`;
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
  drawGallery(); $('gallery').scrollTop = 0;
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
    <p class="gintro">the bags got jealous of the frames.</p>
    <div class="gfil"><div class="origins">${['all', ...kinds].map(k => `<button data-f="${k}" class="${GAL.f === k ? 'on' : ''}">${label(k)}</button>`).join('')}</div></div>
    ${body}
    <p class="gend">no bags were framed. yet.</p></div>`;
  $('gallery').onclick = e => {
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
      <div class="gstage"><img class="gbig" alt=""></div>
      <div class="gnav"><button data-lb="-1" aria-label="previous">${A(-1)}</button><span class="gcap"><b></b><i></i></span><button data-lb="1" aria-label="next">${A(1)}</button></div>`;
    el.classList.add('gl', 'on');
    el.onclick = e => {
      const a = e.target.closest('[data-lb]');
      if (e.target === el || e.target.classList.contains('gstage') || (a && a.dataset.lb === 'x')) return galShut();
      if (a && !a.disabled) galStep(+a.dataset.lb);
    };
    let x0 = null;
    el.ontouchstart = e => { x0 = e.touches[0].clientX; };
    el.ontouchend = e => { if (x0 == null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 50) galStep(d < 0 ? 1 : -1); };
  }
  const img = el.querySelector('.gbig');
  img.src = g.src; img.alt = g.c || 'at the counter';
  el.querySelector('.gcap b').textContent = `${pad2(i + 1)} / ${pad2(list.length)}`;
  el.querySelector('.gcap i').textContent = [g.c, g.s && GALLERY_SHOOTS[g.s], g.by && 'by ' + g.by].filter(Boolean).join(' · ');
  el.querySelector('[data-lb="-1"]').disabled = i === 0;
  el.querySelector('[data-lb="1"]').disabled = i === list.length - 1;
  [list[i - 1], list[i + 1]].forEach(n => n && n.src && !n.post && (new Image().src = n.src)); // the next one is ready before the swipe
}
// next / previous skip people's photos (they open in the back room's own view, not here)
function galStep(d) { for (let j = GAL.at + d; GAL.list[j]; j += d) if (!GAL.list[j].post) return galView(j); }
function galShut() { const el = $('lightbox'); el.classList.remove('on', 'gl'); el.ontouchstart = el.ontouchend = null; }
document.addEventListener('keydown', e => {
  if (!galOn() || !$('lightbox').classList.contains('gl') || !$('lightbox').classList.contains('on')) return;
  if (e.key === 'ArrowRight') galStep(1);
  if (e.key === 'ArrowLeft') galStep(-1);
  if (e.key === 'Escape') galShut();
});

function closeGallery(fromHistory) {
  if (!galOn()) return;
  galSeen && galSeen.disconnect();
  document.body.classList.remove('ingallery'); $('gallery').innerHTML = ''; galShut();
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
