window.hit = window.hit || (() => {}); // track.js defines it; if that file ever fails to load, clicks must still work
// Antibarist roasters page. Reads data.js. No build step needed.
const $ = id => document.getElementById(id);
const stage = $('stage'), track = $('track');
// coffees show no price (Remon, Dec 2026): only the Mystery Pick says it's free (p: 0). Prices stay in data.js for Hoa
const cprice = c => ''; // no prices anywhere on the site (Remon, 5 Dec 2026: also not in data.js)
const pad = n => String(n).padStart(2, '0');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const isDesk = () => innerWidth >= 900;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); // anything people typed
const PLAY = '<svg width="10" height="11" viewBox="0 0 10 11"><path d="M1 1.2v8.6c0 .6.6.9 1.1.6l6.8-4.3c.5-.3.5-.9 0-1.2L2.1.6C1.6.3 1 .6 1 1.2z" fill="currentColor"/></svg>';
const PREV = '<svg width="14" height="14" viewBox="0 0 14 14"><path d="M11 1.8v10.4L3.5 7zM1.5 1.5v11" stroke="currentColor" stroke-width="1.6" fill="currentColor" stroke-linejoin="round" stroke-linecap="round" opacity=".6"/></svg>';
// speaker for the sound switch: the waves show only while it's on (CSS)
const NEXT = '<svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 1.8v10.4L10.5 7zM12.5 1.5v11" stroke="currentColor" stroke-width="1.6" fill="currentColor" stroke-linejoin="round" stroke-linecap="round" opacity=".6"/></svg>';

// ---------- data helpers ----------
const roaster = id => ROASTERS.find(r => r.id === id);
const coffeesOf = id => COFFEES.filter(c => c.r === id);
function roasterSub(r) {
  const list = coffeesOf(r.id);
  if (r.id === 'mystery') return 'mystery pick'; // no prices, so no "free" either (Remon, Dec 2026)
  const or = [...new Set(list.map(c => c.o).filter(o => o && o !== 'Blend'))];
  return `${list.length} ${list.length > 1 ? 'coffees' : 'coffee'}` + (or.length ? ' · ' + or.join(', ').toLowerCase() : list.some(c => c.o === 'Blend') ? ' · blends' : '');
}

// ---------- state ----------
let mode = 'roasters', picked = null, cols = [], current = 0, shown = []; // shown = roasters in the row
// filter: one pick per group (null = any). taste = TASTES (notes + name), country = the coffee's `o`, process = PROCESSES (`proc`)
let filter = { taste: null, country: null, process: null };
const GROUPS = {
  taste: (c, v) => (TASTES.find(t => t[0] === v) || [, /$^/])[1].test([c.n, ...(c.notes || [])].join(' ').toLowerCase()),
  country: (c, v) => (c.o || '').toLowerCase() === v,
  process: (c, v) => (PROCESSES.find(t => t[0] === v) || [, /$^/])[1].test((c.proc || '').toLowerCase()),
};
const passesWith = (f, c) => Object.keys(GROUPS).every(g => !f[g] || GROUPS[g](c, f[g]));
const passes = c => passesWith(filter, c);
const filtered = () => Object.values(filter).some(Boolean);
// the landing page = 'all' on the shelves (Remon, Dec 2026). Two views, the switch under the chips (always there on the
// roasters page, remembered): the shelves or the swipe cards (coverflow). A taste chip filters whichever view is on;
// tap the lit taste again = back to all.
let allOn = true, allView = 'shelves'; // the swipe view was replaced by coffee + music (listen.js, Dec 2026), so the page always starts on the shelves
let table = allView === 'shelves'; // the shelves view is on (roasters page)
let saved = 'liquiddream';

function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2200); }

// ---------- build the row ----------
function build() {
  const desk = isDesk(), vw = innerWidth;
  document.body.classList.toggle('coffees', mode === 'coffees');
  document.body.classList.toggle('ontable', mode === 'roasters' && table);
  viewSwitch();
  drawTable();
  let items;
  if (mode === 'roasters') {
    const list = shown = ROASTERS.filter(r => coffeesOf(r.id).some(passes))
      .sort((a, b) => topRank(a) - topRank(b)); // same order as the shelves
    items = list.map(r => {
      const cs = coffeesOf(r.id);
      const type = `<span class="n">${pad(ROASTERS.indexOf(r) + 1)}<i class="drk" data-drk="r:${r.id}"></i></span><b>${r.name}</b><ul>${cs.slice(0, 3).map(c => `<li>${c.n}</li>`).join('')}${cs.length > 3 ? `<li>+${cs.length - 3} more</li>` : ''}</ul>`;
      return { k: '', title: r.name, sub: roasterSub(r), type, open: () => pick(r) };
    });
  } else {
    const list = coffeesOf(picked.id);
    items = list.map((c, i) => ({ k: pad(i + 1) + '/' + pad(list.length), title: c.n + (c.v && c.r === 'liquiddream' ? ` (${c.v})` : ''), sub: [c.g ? c.g + ' g' : '', c.o ? c.o.toLowerCase() : 'origin tbc'].filter(Boolean).join(' · '), img: c.img || picked.img, key: [c.r, c.n, c.v || ''].join('|'), open: () => { if (i !== current) center(i, true); openCoffee(i); } })); // one tap opens (Remon, 5 Dec 2026)
  }
  // roasters sit flat, so they need their full width (card 276/360 + a gap) instead of the overlapping coverflow step
  const step = mode === 'roasters' ? (desk ? 384 : 292) : (desk ? 320 : 230);
  const pw = mode === 'roasters' ? (desk ? 262 : 198) : (desk ? 300 : 220);
  const side = vw / 2 - step / 2;
  track.style.width = (side * 2 + step * items.length) + 'px';
  track.innerHTML = ''; cols = [];
  items.forEach((it, i) => {
    const col = document.createElement('div'); col.className = 'col'; col.style.left = (side + step * i) + 'px'; col.style.width = step + 'px';
    col.innerHTML = `<div class="lab"><span class="n">${it.k}</span><b>${it.title}</b><small>${it.sub}</small>${it.key ? `<small class="drk" data-drk="c:${it.key}"></small>` : ''}${PLAY}</div>
      <div class="persp"><div class="panel${it.type ? ' t' : ''}${it.img && it.img.includes('/cut/') ? ' cut' : ''}" style="left:${(step - pw) / 2}px;width:${pw}px;${it.img ? `background-image:url('${it.img}')` : ''}">${it.type || ''}</div></div>`;
    col.querySelector('.lab').onclick = it.open; col.querySelector('.panel').onclick = it.open;
    track.appendChild(col); cols.push(col);
  });
  stage.scrollLeft = mode === 'roasters' ? (desk ? Math.max(0, (track.scrollWidth - vw) / 2) : step * Math.min(3.5, items.length / 2)) : 0;
  current = 0; ui(); tilt();
  fitNames(); if (typeof drankUI === 'function') drankUI();
}

// shrink a roaster name until its longest word fits the card (no mid-word breaks)
function fitNames(sel = '.panel.t b', max = isDesk() ? 62 : 50) {
  document.querySelectorAll(sel).forEach(b => {
    const p = b.parentNode; let f = max; b.style.fontSize = f + 'px';
    while (f > 14 && (b.scrollWidth > b.clientWidth || p.scrollHeight > p.clientHeight)) b.style.fontSize = --f + 'px';
  });
}

// 'all' = the shelves: one glass shelf per roaster, its bags standing in a row behind it (swipe the row or use ‹ ›).
// tap a bag = that coffee's page (close = back on the shelves); tap the name = the roaster. Liquid Dream goes first (Remon).
// cut-outs use img/bags/cut/trim/ (empty space cropped off) so every bag on a shelf stands the same height
// each glass is tinted with the colour most of that roaster's coffees taste like (FLAVOUR_COLOURS), grey when none.
// with SHELF_WOOD set (data.js) the ledge is a wooden plank instead (Frameworks' frame wood) and the tint isn't used
const SHELF_FIRST = 'liquiddream';
const SHELF_TOP = [SHELF_FIRST, 'mystery']; // these rows come first, in this order (the Mystery Pick second, Remon Dec 2026)
const topRank = r => { const k = SHELF_TOP.indexOf(r.id); return k < 0 ? SHELF_TOP.length : k; };
function shelfColour(r) {
  // most common flavour colour, brighter ones count a bit more (so fruit beats cocoa on a tie)
  const sat = h => { const [R, G, B] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2; return mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1)); };
  const n = {}; coffeesOf(r.id).forEach(c => (c.notes || []).forEach(note => { const x = flavourColour(note); if (x) n[x] = (n[x] || 0) + .5 + sat(x); }));
  return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || '#9A9A96';
}
// the chips row (.row2) lives in the header; on the landing page it moves into the shelves, right under the video, and is
// sticky there (Remon, Dec 2026: moving it along with the scroll in JS jittered). Back in the header for everything else
const ROW2 = document.querySelector('.row2'), ROW2_HOME = ROW2.parentNode, ROW2_NEXT = ROW2.nextSibling;
function drawTable() {
  const el = $('table'), chipsLeft = $('origins').scrollLeft;
  if (ROW2.parentNode !== ROW2_HOME) ROW2_HOME.insertBefore(ROW2, ROW2_NEXT); // out first: the shelves get redrawn
  if (!document.body.classList.contains('ontable')) { el.innerHTML = ''; document.body.classList.remove('hasintro'); introOffset(); return; } // no video = the menu is normal again (not white)
  // the ledge is a plank of Frameworks frame wood (SHELF_WOOD in data.js: one wood, 'mixed' = a different one per shelf),
  // or the tinted acrylic when it says 'glass'
  // dark mode: leave out the dark woods, they'd disappear on black
  const woods = document.body.classList.contains('dark') ? SHELF_WOODS.filter(w => !DARK_WOODS.includes(w)) : SHELF_WOODS;
  const wood = i => SHELF_WOOD === 'mixed' ? woods[i % woods.length] : FRAMES[SHELF_WOOD] ? SHELF_WOOD : '';
  el.classList.toggle('wood', SHELF_WOOD !== 'glass');
  const has = passes; // a taste chip filters the shelves too
  // full shelves first (Liquid Dream on top), then the roasters with one coffee showing (counted after the filter).
  // Those get a shelf tag next to the bag: name, origin, notes, price, like the card on a shop shelf
  const nOf = r => coffeesOf(r.id).filter(has).length;
  const list = ROASTERS.filter(r => nOf(r)).sort((a, b) => topRank(a) - topRank(b) || (nOf(b) > 1) - (nOf(a) > 1));
  const ARR = d => `<svg width="9" height="14" viewBox="0 0 9 14" fill="none"><path d="${d ? 'M2 1l6 6-6 6' : 'M7 1L1 7l6 6'}" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  // the intro on top: the gallery photos flashing by (flash(), for people who find us on Google and don't know Hoa yet; was a video of him).
  // Only with no filter on (then you're looking for a coffee). It scrolls away with the shelves
  // Always there, also with a filter on (Remon, Dec 2026: it used to vanish, which looked broken); a pick glides the page down to the results instead
  // INTRO_PHOTOS = 'loader' (data.js): no photos here, they flash on the loading screen; the intro is just the line on black
  const prevTop = el.scrollTop, pics = INTRO_PHOTOS !== 'loader';
  const intro = `<figure class="intro${pics ? '' : ' txt'}">${pics ? `<img class="iflash" src="img/gallery/${flash()}.webp" alt="" aria-hidden="true"><img class="iflash hi" alt="" aria-hidden="true">` : ''}
    <figcaption><b>filter coffee, not people</b><a class="rating irate" href="${$('rating').href}" target="_blank" rel="noopener" aria-label="${RATING_LABEL()}">${ratingHTML()}</a></figcaption></figure>`;
  document.body.classList.toggle('hasintro', !!intro);
  const shelves = list.map((r, i) => {
    const cs = coffeesOf(r.id).map((c, j) => [c, j]).filter(([c]) => has(c)); // j = its place in the roaster's list (openCoffee)
    const one = cs.length === 1 && cs[0][0];
    return `<section class="shelf${one ? ' one' : ''}" data-r="${r.id}" style="--i:${i};--glass:${shelfColour(r)}${wood(i) ? `;--plank:url('img/frames/plank-${wood(i)}.jpg')` : ''}">
      <header><button class="sname" data-r="${r.id}">${r.name}<span>${ARR(1)}</span></button><i class="drk" data-drk="r:${r.id}"></i>
        <span class="scount">${cs.length} ${cs.length === 1 ? 'coffee' : 'coffees'}</span>
        <button class="sarr" data-d="-1" aria-label="scroll left">${ARR(0)}</button><button class="sarr" data-d="1" aria-label="scroll right">${ARR(1)}</button></header>
      <div class="swrap"><div class="srow">${cs.map(([c, j]) => `<div class="sitem"><button class="sopen" data-r="${r.id}" data-j="${j}" aria-label="${c.n}" title="${c.n}">${(img => img.includes('/cut/') ? `<span class="sbag cut" style="background-image:url('${img.replace('/cut/', '/cut/trim/')}')"></span>`
  : /-art\./.test(img) ? `<span class="sbag lbl"><i style="background-image:url('${img}')"></i><b>${c.n}${c.v ? ' · ' + c.v : ''}</b><small>${(c.notes || []).slice(0, 3).join(' · ') || 'notes coming'}</small></span>`
  : `<span class="sbag" style="background-image:url('${img}')"></span>`)(c.img || r.img)}</button><button class="splay" data-r="${r.id}" data-j="${j}" aria-label="open ${c.n}">open</button></div>`).join('')}${one ? shelfTag(r, one, cs[0][1]) : ''}</div>
      <div class="glass" aria-hidden="true"><i></i><i></i></div></div>
    </section>`;
  });
  // a small line over the shelves, on the landing page (Remon, Dec 2026: it used to be the big headline)
  // over the shelves: "what's on the shelf right now", or with a filter on what's picked + ✕ (clears it, like "all")
  const picks = [filter.taste, filter.country, filter.process].filter(Boolean).join(' · ');
  // above the chips: the line + a short explainer of what the shelves are and that there's music (Remon, 5 Dec 2026)
  const head = `<div class="shi"><p class="sexp">coffees we brew here, in bags to take home. tap one to reserve a bag. coffee radio, music that tastes like the coffee, is behind the bar.</p></div>`;
  el.innerHTML = intro + head + (picks ? `<p class="shead on"><b>${picks}</b><button class="sclr" aria-label="clear the filter"><svg width="9" height="9" viewBox="0 0 9 9" fill="none"><path d="M1.5 1.5l6 6M7.5 1.5l-6 6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></button></p>` : '') + (LANDING === 'flow' ? `<div class="slist flow">${flowHTML(list, has)}</div>` : `<div class="slist">${shelves.join('')}</div>`) + (picks ? '' : reviewsHTML()) + legalLine(); // .slist: tall enough to scroll the video away
  if (intro) { el.querySelector('.shi').after(ROW2); $('origins').scrollLeft = chipsLeft; }
  const clr = el.querySelector('.sclr'); if (clr) clr.onclick = () => { filter = { taste: null, country: null, process: null }; hit('filter', { group: 'all', value: 'none' }); allOn = true; drawTable.deal = table; drawTable.toRes = true; build(); };
  el.querySelectorAll('.sname').forEach(b => b.onclick = () => pick(roaster(b.dataset.r)));
  el.querySelectorAll('.sopen, .stag, .splay').forEach(b => b.onclick = () => openCoffee(+b.dataset.j, roaster(b.dataset.r)));
  el.querySelectorAll('.sarr').forEach(b => b.onclick = () => { const row = b.closest('.shelf').querySelector('.srow'); row.classList.add('touched'); row.scrollBy({ left: +b.dataset.d * row.clientWidth * .7, behavior: 'smooth' }); });
  // arrows fade out at the ends of a row; no arrows when everything fits
  el.querySelectorAll('.srow').forEach(row => {
    const [l, rr] = row.closest('.shelf').querySelectorAll('.sarr');
    const upd = () => { const max = row.scrollWidth - row.clientWidth - 2; l.disabled = row.scrollLeft < 2; rr.disabled = row.scrollLeft > max; l.hidden = rr.hidden = max < 0; row.closest('.shelf').classList.toggle('more', max > 0); }; // more bags than fit = the plank runs off the edge
    row.addEventListener('scroll', upd, { passive: true }); requestAnimationFrame(upd);
    row.addEventListener('pointerdown', () => { row.classList.add('touched'); if (row.scrollWidth > row.clientWidth + 2) localStorage.shelfswiped = 1; }, { once: true });
  });
  if (LANDING === 'flow') flowWire(el);
  reviewsWire(el);
  introOffset();
  if (drawTable.deal) { el.classList.remove('deal'); void el.offsetWidth; el.classList.add('deal');
    if (drawTable.toRes) toResults(el, prevTop); else el.scrollTop = 0; drawTable.deal = drawTable.toRes = false; }
  // every row starts at its first bag (also once the slide-in is over, in case the browser moved it)
  const home = () => el.querySelectorAll('.srow:not(.touched)').forEach(r => r.scrollLeft = 0);
  home(); setTimeout(home, 1100);
  shelfNudge(el);
}

// ---------- the cover flow (LANDING = 'flow', Remon 5 Dec 2026; the idea is the iPod's Cover Flow) ----------
// one box per roaster in its coffees' flavour colours, a fluted front with the name on it. The centred box faces you,
// the others turn to face it and show their side, and the ones further out stack up behind. Every box stands on the
// same line (the vanishing point is at their feet). Swipe = native scroll that snaps one box at a time; tap any
// box = open the roaster / that coffee straight away. Under it: what's in the middle box (like the iPod's title)
const mixW = (h, t) => '#' + hex(h).map(v => Math.round(v + (255 - v) * t).toString(16).padStart(2, '0')).join(''); // t = how much white
function roasterColours(r) { // its coffees' flavour colours, the most common first (like shelfColour), up to 3
  const n = {}; coffeesOf(r.id).forEach(c => (c.notes || []).forEach(note => { const x = flavourColour(note); if (x) n[x] = (n[x] || 0) + 1; }));
  return Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 3);
}
function boxLook(r) {
  const cs = roasterColours(r), a = cs[0] || '#8E8E8A', b = cs[1] || mixW(a, .35), c = cs[2] || a;
  // dark at the left (where the name is), the lightest colour at about two thirds, back to the third at the right
  const [lt, dk] = lum(b) >= lum(c) ? [b, c] : [c, b];
  const left = shade(a, .18), ink = contrast('#ffffff', left) >= 3 ? '#fff' : '#111';
  const end = '#' + hex(a).map((v, i) => Math.round((v + hex(dk)[i]) / 2).toString(16).padStart(2, '0')).join(''); // halfway to the last colour, so the box doesn't end in a dark band
  return { bg: `linear-gradient(90deg,${left} 0%,${a} 30%,${mixW(lt, .2)} 66%,${end} 100%)`, side: shade(end, .25), ink };
}
// the flows: one per roaster, stacked down the page like the shelves were (Remon, 5 Dec 2026), its name on top (tap = the
// roaster). In each: the roaster's colour box, then a box per coffee with the real bag photo. It starts on the roaster's box. Cut-outs stand on the coffee's own flavour colours (its page's background);
// photos and label art fill the front
const BLEED = ['friedhats'];
const ROASTER_BLACK = true; // the roaster's card is black (Remon, 5 Dec 2026); false = its flavour gradient (boxLook)
// on it the roaster's own logo in white (r.logo, Remon 5 Dec 2026), else its name in type
// the Mystery Pick's box lists the roasters its bag can come from (Remon, Dec 2026: `from` in data.js)
const mysFrom = r => (coffeesOf(r.id).find(c => c.from) || {}).from;
function flowHTML(list, has) {
  const box = (attrs, label, front, L) => `<div class="cfi" ${attrs}><button class="cfbox" aria-label="${esc(label)}" style="--bg:${L.bg};--side:${L.side};--bink:${L.ink}${L.fl ? `;--fl:${L.fl}` : ''}">${front}<i class="cfs r"></i><i class="cfs l"></i></button></div>`;
  const ARR = '<svg width="9" height="14" viewBox="0 0 9 14" fill="none"><path d="M2 1l6 6-6 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  return list.map((r, i) => { const L = boxLook(r);
    return `<section class="cfsec" data-r="${r.id}" style="--i:${i}"><header><button class="sname" data-r="${r.id}">${esc(r.name)}<span>${ARR}</span></button><i class="drk" data-drk="r:${r.id}"></i></header>
    <div class="cfrow">${box(`data-r="${r.id}"`, r.name, `<span class="cff">${r.logo && (ROASTER_BLACK || L.ink === '#fff') ? `<img class="cflogo" src="${r.logo}" alt="">` : `<b>${esc(r.name.toLowerCase())}.</b>`}${mysFrom(r) ? `<span class="cfmys"><small>from</small>${mysFrom(r).map(esc).join('<br>')}</span>` : ''}</span>`, ROASTER_BLACK ? { bg: '#111', side: '#2c2c2a', ink: '#fff', fl: .07 } : L)
      + coffeesOf(r.id).map((c, j) => [c, j]).filter(([c]) => has(c)).map(([c, j]) => {
        const img = c.img || r.img, cut = img.includes('/cut/'), C = coffeeColours(c), end = C.cs[C.cs.length - 1];
        return box(`data-r="${r.id}" data-j="${j}"`, c.n, `<span class="cff ph" style="background:${cut ? `url('${img.replace('/cut/', '/cut/trim/')}') ${BLEED.includes(r.id) ? 'center calc(var(--cw) * .07)/auto 118%' : 'center bottom 8%/auto 84%'} no-repeat,${C.bg}` : `url('${img}') center/cover no-repeat #fff`}"></span>`,
          { bg: 'none', side: cut ? shade(end || '#1A1A1A', .25) : '#2a2a28', ink: '#fff' });
      }).join('')}</div><div class="cfcap" aria-live="polite"></div></section>`; }).join('');
}
function flowWire(el) {
  el.querySelectorAll('.cfsec .sname').forEach(b => b.onclick = () => pick(roaster(b.dataset.r)));
  const draws = [...el.querySelectorAll('.cfsec')].map(sec => flowRow(sec));
  flowWire.draw = () => draws.forEach(d => d());
}
function flowRow(sec) {
  const row = sec.querySelector('.cfrow'), items = [...row.querySelectorAll('.cfi')], cap = sec.querySelector('.cfcap'), r = roaster(sec.dataset.r);
  let mid = -1;
  // under the middle box: the roaster's box = how many coffees; a coffee = its name (· variety for Liquid Dream) + origin
  const caption = i => { if (i === mid) return; mid = i; const it = items[i];
    if (it.dataset.j == null) cap.innerHTML = `<b>${esc(r.name)}</b><small>${mysFrom(r) ? 'from ' + plural(mysFrom(r).length, 'roaster') : plural(coffeesOf(r.id).filter(passes).length, 'coffee')}</small>`;
    else { const c = coffeesOf(r.id)[+it.dataset.j]; cap.innerHTML = `<b>${esc(c.n)}${c.v && r.id === 'liquiddream' ? ` (${esc(c.v)})` : ''}</b><small>${c.from ? 'from ' + c.from.map(esc).join(', ') : esc(c.o ? c.o.toLowerCase() : 'origin tbc')}</small>`; }
    items.forEach((x, j) => x.classList.toggle('mid', j === i)); };
  // like Remon's mock: the boxes stand side by side with a gap; the one at the left (where the row snaps) faces you,
  // the ones after it turn a little (20°) to face it and show their side. Boxes already scrolled past turn the other way
  const PAD = 20, TURN = 20;
  const draw = () => {
    const W = items[0].offsetWidth, S = items[1] ? items[1].offsetLeft - items[0].offsetLeft : W; if (!W) return;
    const c = row.scrollLeft + PAD + W / 2; // the middle of the box at the left
    let best = 0, bd = 1e9;
    items.forEach((it, i) => {
      const d = (it.offsetLeft + W / 2 - c) / S, ad = Math.abs(d), k = Math.min(ad, 1), sg = Math.sign(d);
      if (ad < bd) { bd = ad; best = i; }
      it.style.perspectiveOrigin = `${c - it.offsetLeft}px 100%`;
      it.style.zIndex = 100 - Math.round(ad * 10);
      it.firstElementChild.style.transform = `rotateY(${(-sg * k * TURN).toFixed(2)}deg)`;
    });
    caption(best);
  };
  let q = 0; row.addEventListener('scroll', () => { if (!q) q = requestAnimationFrame(() => { q = 0; draw(); }); }, { passive: true });
  const go = (i, smooth) => row.scrollTo({ left: items[i].offsetLeft - PAD, behavior: smooth ? 'smooth' : 'auto' });
  // any box opens on the first tap (Remon, 5 Dec 2026: tap to centre, tap again to open felt broken)
  items.forEach((it, i) => it.firstElementChild.onclick = () => { if (i !== mid) go(i, false);
    it.dataset.j == null ? pick(r) : openCoffee(+it.dataset.j, r); });
  go(0); draw(); // starts on the roaster's box (Remon)
  return draw;
}
addEventListener('resize', () => flowWire.draw && document.getElementById('cfrow') && flowWire.draw());

// the intro: first the gallery photos flash by fast (one every INTRO_FLASH_MS, for INTRO_FLASH_FOR), then it cuts to
// INTRO_HOLD and from there fades slowly to the next photo every INTRO_SLOW_MS (Hoa, Dec 2026: the video felt too commercial).
// Shuffled once a visit; the photos load two at a time in the background (the hold photo early) and only loaded ones flash,
// so it never shows a half-drawn photo. The clock only runs while it's on screen and the tab is open, so nobody
// misses it behind the loading screen. Reduced motion = just the hold photo, still.
// Returns the photo showing now, so a rebuild of the shelves (filter pick) carries on where it was
function flash() {
  if (INTRO_ONLY && GALLERY.some(g => g.f === INTRO_HOLD)) return INTRO_HOLD; // just Hoa at the counter (Remon, 5 Dec 2026)
  const F = flash;
  if (!F.list) {
    // on the loading screen (INTRO_PHOTOS = 'loader', loader()): only loaded photos show there, at most 12 load, none once it's gone
    const onLoader = INTRO_PHOTOS === 'loader', hold = !onLoader && GALLERY.some(g => g.f === INTRO_HOLD) ? INTRO_HOLD : null;
    F.list = GALLERY.map(g => g.f).filter(f => f !== hold && !INTRO_SKIP.includes(f)).sort(() => Math.random() - .5);
    F.ready = onLoader ? [] : [F.list[0]]; F.i = 0; F.cur = F.list[0]; F.ran = 0; F.slow = false;
    const queue = F.list.slice(onLoader ? 0 : 1); if (hold) queue.unshift(hold);
    let got = 0;
    const next = () => { if (onLoader && (!$('loader') || got >= 20)) return; // the loader shows about 16 (3.8 s), so no more than 20 there
      if (document.readyState !== 'complete' && got >= 8) { addEventListener('load', next, { once: true }); return; } // the first 8 right away, the rest once the page has loaded, so they don't hold up the loader
      const f = queue.shift(); if (!f) return; got++; const im = new Image();
      im.onload = () => { if (f !== hold) F.ready.push(f); next(); }; im.onerror = next; im.src = `img/gallery/${f}.webp`; };
    next(); next();
    if (onLoader) return F.cur;
    const src = f => `img/gallery/${f}.webp`;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { F.cur = hold || F.cur; return F.cur; }
    // a slow change: the top photo fades in over the bottom one, then the bottom one takes its place
    const fade = (fig, f) => { F.cur = f; const [lo, hi] = fig.querySelectorAll('.iflash');
      hi.onload = () => { hi.onload = null; hi.classList.add('on'); setTimeout(() => { lo.src = hi.src; hi.classList.remove('on'); }, 1300); };
      hi.src = src(f); };
    setInterval(() => {
      const fig = document.querySelector('#table .intro');
      if (!fig || document.hidden || $('loader') || fig.getBoundingClientRect().bottom < 0) return; // not behind the loading screen
      const set = f => { F.cur = f; fig.querySelector('.iflash').src = src(f); };
      F.ran += INTRO_FLASH_MS;
      if (F.ran < INTRO_FLASH_FOR) { if (F.ready.length < 2) return; F.i = (F.i + 1) % F.ready.length; set(F.ready[F.i]); }
      else if (!F.slow) { F.slow = true; F.at = F.ran; set(hold || F.cur); } // the cut to the hold photo
      else if (F.ran - F.at >= INTRO_SLOW_MS) { F.at = F.ran; F.i = (F.i + 1) % F.ready.length; fade(fig, F.ready[F.i]); }
    }, INTRO_FLASH_MS);
  }
  return F.cur;
}

// a filter pick: the results start right under the chips (the video scrolled up under the menu). From the first screen
// it glides down; already further down = straight there. .slist has a min-height so a short list can still scroll that far
function toResults(el, from) {
  const v = el.querySelector('.intro'); if (!v) return;
  const h = el.querySelector('.shi'), end = h ? h.offsetTop + h.offsetHeight : v.offsetHeight; // the chips stick right after the line + explainer
  const to = Math.max(0, end - $('menuline').getBoundingClientRect().bottom);
  cancelAnimationFrame(toResults.raf);
  if (from < to - 2 && !matchMedia('(prefers-reduced-motion: reduce)').matches) { // our own glide (sine ease in-out, 520 ms): a finger on the page stops it
    el.scrollTop = from; const t0 = performance.now(), stop = () => cancelAnimationFrame(toResults.raf);
    el.addEventListener('touchstart', stop, { once: true, passive: true }); el.addEventListener('wheel', stop, { once: true, passive: true });
    const step = t => { const k = Math.min(1, (t - t0) / 520); el.scrollTop = from + (to - from) * (1 - Math.cos(Math.PI * k)) / 2; if (k < 1) toResults.raf = requestAnimationFrame(step); };
    toResults.raf = requestAnimationFrame(step);
  } else el.scrollTop = to;
}
// a shelf tag for a roaster with one coffee on the shelf: fills the rest of the plank with what's in the bag. tap = the coffee's page
function shelfTag(r, c, j) {
  const meta = c.from ? 'from ' + c.from.map(esc).join(', ') : [c.o, c.proc].filter(Boolean).join(' · ');
  const notes = (c.notes || []).slice(0, 3).map(n => `<span><i style="background:${flavourColour(n) || 'currentColor'}"></i>${n}</span>`).join('');
  return `<button class="stag" data-r="${r.id}" data-j="${j}" aria-label="${c.n}">
    <b>${c.n}${c.v ? ` <em>${c.v}</em>` : ''}</b>${meta ? `<small>${meta}</small>` : ''}${notes ? `<span class="tnotes">${notes}</span>` : ''}
    <span class="tprice">${[cprice(c), c.g ? c.g + ' g' : ''].filter(Boolean).join(' · ')}</span></button>`;
}

// "there's more on this shelf": the first time a shelf with more bags than fit comes into view, it slides about half a bag
// to the left and eases back, like someone giving it a push. Once a visit, never again once you've swiped a shelf yourself
function shelfNudge(el) {
  if (shelfNudge.done || localStorage.shelfswiped || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  clearTimeout(shelfNudge.t); if (shelfNudge.io) shelfNudge.io.disconnect();
  shelfNudge.t = setTimeout(() => {
    if ($('loader')) return shelfNudge(el); // wait until the loading screen is gone
    const row = el.querySelector('.shelf.more .srow'); if (!row) return;
    const io = shelfNudge.io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      setTimeout(() => {
        if (shelfNudge.done || row.classList.contains('touched') || !row.isConnected) return;
        shelfNudge.done = true;
        const d = row.querySelector('.sitem').offsetWidth * .55, ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, t0 = performance.now();
        const stop = () => { row.removeEventListener('pointerdown', stop); t0.x = 1; }; row.addEventListener('pointerdown', stop);
        const step = now => { if (t0.x) return; const t = now - t0; // out 650 ms, hold 200, back 700
          row.scrollLeft = t < 650 ? d * ease(t / 650) : t < 850 ? d : d * (1 - ease(Math.min(1, (t - 850) / 700)));
          if (t < 1550) requestAnimationFrame(step); else row.removeEventListener('pointerdown', stop); };
        requestAnimationFrame(step);
      }, 500);
    }, { root: el, threshold: .95 });
    io.observe(row);
  }, 1300); // after the slide-in and home()
}

// every panel is square: as big as fits between the top and the cats/buttons
function sizePanels() {
  if (!cols.length) return;
  const h = cols[0].querySelector('.persp').clientHeight, desk = isDesk(), R = mode === 'roasters';
  const size = Math.max(120, Math.min(R ? (desk ? 360 : 276) : (desk ? 300 : 230), h));
  cols.forEach(col => { const p = col.querySelector('.panel'); p.style.width = p.style.height = size + 'px'; p.style.left = (col.offsetWidth - size) / 2 + 'px'; p.style.top = Math.max(0, (h - size) / 2) + 'px'; });
  if (R) fitNames();
  // roasters view: "on the shelves" sits just above the cards
  const sh = $('selhead'), persp = cols[0].querySelector('.persp');
  sh.hidden = !R;
  if (R) {
    const n = shown.reduce((a, r) => a + coffeesOf(r.id).filter(passes).length, 0); // same count as the shelves
    sh.textContent = `on the shelves · ${plural(shown.length, 'roaster')} · ${plural(n, 'coffee')}`;
    sh.style.top = (stage.getBoundingClientRect().top + persp.offsetTop + Math.max(0, (h - size) / 2) - 30) + 'px';
  }
}

// coverflow: the centred bag faces you, neighbours turn away. Runs every scroll frame, no CSS transition.
function tilt() {
  const vw = innerWidth, c = stage.scrollLeft + vw / 2, R = mode === 'roasters'; let near = 0, nd = 1e9;
  const geo = cols.map(col => [col.offsetLeft, col.offsetWidth]); // read all layout first, then write (no layout thrash)
  cols.forEach((col, i) => {
    const [ol, ow] = geo[i], cx = ol + ow / 2, d = (cx - c) / ow, ad = Math.abs(d), k = Math.max(-1, Math.min(1, d));
    const e = Math.sign(k) * (1 - Math.pow(1 - Math.abs(k), 2)); // ease out so it settles softly
    if (Math.abs(cx - c) < nd) { nd = Math.abs(cx - c); near = i; }
    const p = col._p || (col._p = col.querySelector('.panel'));
    if (R) {
      // landing page (roasters) sits flat at rest. While you swipe, the cards lean a few degrees with the motion
      // (the outer ones a bit more, like a flexible strip) and spring back flat when the row stops (lean, leanTick())
      const a = lean.a * (1 + Math.min(1.5, ad) * .35);
      p.style.transform = Math.abs(a) < .05 ? '' : `translateZ(${(-Math.abs(a) * 1.6).toFixed(1)}px) rotateY(${a.toFixed(2)}deg)`;
    } else {
      // inside a roaster the bags still turn
      (col._persp || (col._persp = col.querySelector('.persp'))).style.perspectiveOrigin = `${c - ol}px 50%`;
      const ang = -e * 45, z = -Math.abs(e) * 120 - Math.max(0, ad - 1) * 40;
      p.style.transform = `translateZ(${z.toFixed(1)}px) rotateY(${ang.toFixed(2)}deg)`;
    }
    p.style.setProperty('--shade', Math.min(.35, ad * .25).toFixed(3));
    p.style.opacity = (R ? Math.max(.12, 1 - ad * .75) : Math.max(.35, 1 - ad * .5)).toFixed(3);
    const zi = 100 - Math.round(ad * 10); if (col._z !== zi) col.style.zIndex = col._z = zi;
    const fr = ad < .5; if (col._fr !== fr) col.classList.toggle('front', col._fr = fr);
  });
  if (mode === 'coffees' && near !== current) { current = near; coffeeCard(); }
  if (R && near !== tilt.near) { tilt.near = near; followRoaster(); }
}
// at most one tilt per frame, however many scroll events come in
let tiltQ = 0;
const tiltSoon = () => { if (!tiltQ) tiltQ = requestAnimationFrame(() => { tiltQ = 0; tilt(); }); };

// the lean on the roaster cards: a spring that follows how fast the row moves (up to LEAN_MAX degrees), then settles
// at 0 with a small overshoot. Runs only while something moves. Off for reduced motion.
const LEAN_MAX = 8, lean = { a: 0, v: 0, x: 0, t: 0, run: 0 };
function leanTick(now) {
  const dt = Math.max(1, Math.min(50, now - lean.t)), x = stage.scrollLeft, speed = (x - lean.x) / dt; // px per ms
  lean.x = x; lean.t = now;
  const goal = Math.max(-LEAN_MAX, Math.min(LEAN_MAX, -speed * 7)); // moving left = the cards' leading edge drags back
  lean.v = (lean.v + (goal - lean.a) * .14) * .74; lean.a += lean.v; // spring + damping
  if (Math.abs(lean.a) < .03 && Math.abs(lean.v) < .03 && Math.abs(speed) < .01) { lean.a = lean.v = 0; lean.run = 0; tilt(); return; }
  tilt(); lean.run = requestAnimationFrame(leanTick);
}
function leanKick() {
  if (lean.run || mode !== 'roasters' || table || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  lean.x = stage.scrollLeft; lean.t = performance.now(); lean.run = requestAnimationFrame(leanTick);
}

// ---------- search row, controls, card ----------
// the dress up pill's icon: a small one-colour pixel cat (lives in the back room's cat strip since Dec 2026)
const DRESS_ICON = `<svg width="18" height="16" viewBox="0 0 9 8" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><rect x="0" y="0" width="1" height="1"/><rect x="8" y="0" width="1" height="1"/><rect x="0" y="1" width="1" height="1"/><rect x="1" y="1" width="1" height="1"/><rect x="7" y="1" width="1" height="1"/><rect x="8" y="1" width="1" height="1"/><rect x="0" y="2" width="1" height="1"/><rect x="1" y="2" width="1" height="1"/><rect x="2" y="2" width="1" height="1"/><rect x="3" y="2" width="1" height="1"/><rect x="4" y="2" width="1" height="1"/><rect x="5" y="2" width="1" height="1"/><rect x="6" y="2" width="1" height="1"/><rect x="7" y="2" width="1" height="1"/><rect x="8" y="2" width="1" height="1"/><rect x="0" y="3" width="1" height="1"/><rect x="1" y="3" width="1" height="1"/><rect x="2" y="3" width="1" height="1"/><rect x="3" y="3" width="1" height="1"/><rect x="4" y="3" width="1" height="1"/><rect x="5" y="3" width="1" height="1"/><rect x="6" y="3" width="1" height="1"/><rect x="7" y="3" width="1" height="1"/><rect x="8" y="3" width="1" height="1"/><rect x="0" y="4" width="1" height="1"/><rect x="1" y="4" width="1" height="1"/><rect x="3" y="4" width="1" height="1"/><rect x="4" y="4" width="1" height="1"/><rect x="5" y="4" width="1" height="1"/><rect x="7" y="4" width="1" height="1"/><rect x="8" y="4" width="1" height="1"/><rect x="0" y="5" width="1" height="1"/><rect x="1" y="5" width="1" height="1"/><rect x="2" y="5" width="1" height="1"/><rect x="3" y="5" width="1" height="1"/><rect x="4" y="5" width="1" height="1"/><rect x="5" y="5" width="1" height="1"/><rect x="6" y="5" width="1" height="1"/><rect x="7" y="5" width="1" height="1"/><rect x="8" y="5" width="1" height="1"/><rect x="0" y="6" width="1" height="1"/><rect x="1" y="6" width="1" height="1"/><rect x="2" y="6" width="1" height="1"/><rect x="3" y="6" width="1" height="1"/><rect x="4" y="6" width="1" height="1"/><rect x="5" y="6" width="1" height="1"/><rect x="6" y="6" width="1" height="1"/><rect x="7" y="6" width="1" height="1"/><rect x="8" y="6" width="1" height="1"/><rect x="1" y="7" width="1" height="1"/><rect x="2" y="7" width="1" height="1"/><rect x="3" y="7" width="1" height="1"/><rect x="4" y="7" width="1" height="1"/><rect x="5" y="7" width="1" height="1"/><rect x="6" y="7" width="1" height="1"/><rect x="7" y="7" width="1" height="1"/></svg>`;
function ui() {
  const inR = mode === 'coffees';
  $('qtxt').textContent = inR ? picked.name : '';
  origins(inR);
  $('back').hidden = !inR; // back only inside a roaster
  $('chip').hidden = !inR; // on the roasters page the rating line opens Maps instead
  const DRESS = `<button class="under" id="dress"><svg width="16" height="14" viewBox="0 0 16 14" fill="none"><path d="M2 1.5l3 3h6l3-3v7.5a4.5 4.5 0 0 1-4.5 4.5h-3A4.5 4.5 0 0 1 2 9z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="6" cy="8" r="1" fill="currentColor"/><circle cx="10" cy="8" r="1" fill="currentColor"/></svg>customize your cat</button>`;
  // shelves: the postcard stamp bottom right (Remon, 7 Dec 2026: coffee radio moved behind the bar, the stamp took its place).
  // While music plays the player bar (#np) sits under it, on every page
  $('controls').innerHTML = !inR && table
    ? `<div class="crow corners"><button class="pstbtn" id="postBtn"></button></div>`
    : inR
    ? `<div class="crow"><button class="cb" id="pv" aria-label="previous coffee">${PREV}</button><button class="add" id="add">Reserve</button><button class="cb" id="nx" aria-label="next coffee">${NEXT}</button></div>`
    : `<div class="hint" id="hint"></div><div class="crow"><button class="cb" id="pv" aria-label="previous roaster">${PREV}</button><button class="soft" id="radioBtn"></button><button class="cb" id="nx" aria-label="next roaster">${NEXT}</button></div>${DRESS}`;
  if ($('pv')) { $('pv').onclick = () => move(-1); $('nx').onclick = () => move(1); }
  if ($('dress')) $('dress').onclick = catSheet;
  // shelves: the pill opens coffee + music (the one place for music, Remon Dec 2026); there you play and stop
  if ($('radioBtn')) $('radioBtn').onclick = () => !inR && table ? (hit('all_view', { view: 'listen' }), openListen())
    : tuneState !== 'off' ? stopRadio() : play(roasterMix(shown[nearest()]));
  radioUI(); if (typeof postTile === 'function') postTile(); // the stamp is drawn by room.js (loaded after this file)
  if ($('add')) $('add').onclick = () => reserve(coffeesOf(picked.id)[current]);
  coffeeCard();
}

function coffeeCard() {
  const el = $('card');
  el.hidden = mode === 'roasters'; // roasters view: no card
  if (mode === 'roasters') {
    el.innerHTML = ''; el.onclick = null;
  } else {
    const list = coffeesOf(picked.id), c = list[current]; if (!c) return;
    if ($('add')) $('add').textContent = 'Reserve' + (cprice(c) ? ' · ' + cprice(c) : '');
    el.innerHTML = `<div class="k">${picked.name} · ${pad(current + 1)}/${pad(list.length)}</div><div class="v">${c.n}</div>
      <div class="facts">${c.v ? `<div>variety<b>${c.v}</b></div>` : ''}<div>origin<b>${c.o || 'to confirm'}</b></div><div>bag<b>${c.g ? c.g + ' g' : 'tbc'}</b></div>${cprice(c) ? `<div>price<b>${cprice(c)}</b></div>` : ''}</div>`;
    el.onclick = () => openCoffee(current);
  }
  requestAnimationFrame(place);
}

// keep cats + buttons just above the card on mobile
function place() {
  const d = isDesk(), h = $('card').offsetHeight, root = document.documentElement.style;
  const cb = (d ? 32 : h + 28) + 26 + (document.body.classList.contains('playing') ? 64 : 0); root.setProperty('--cb', `calc(${cb}px + var(--sab))`);
  const ch = $('controls').offsetHeight || 50, sb = cb + ch + (d ? 22 : 12); root.setProperty('--sb', `calc(${sb}px + var(--sab))`);
  stage.style.setProperty('--pb', (d ? 130 : sb + 40) + 'px');
  sizePanels();
}

// ---------- reserve (no online sales: leave an email, pick up + pay at the counter) ----------
function reserve(c, r = picked) { // r: the roaster (from the shelves no roaster is open)
  if (!c || !r) return;
  hit('reserve_open', { roaster: r.name, coffee: c.n });
  sheet(`<h2>Reserve</h2><div class="ln"><span>${r.name} · ${c.n}${c.g ? ' · ' + c.g + ' g' : ''}</span><span>${cprice(c)}</span></div>
    <p class="rnote">we keep a bag for you at Frameworks Berlin. pick it up and pay at the counter. we email you when it's ready.</p>
    <form class="compose" id="rform"><input id="remail" type="email" required placeholder="your email" autocomplete="email" inputmode="email"><button class="pill" style="height:44px;border-radius:22px">reserve</button></form>
    <p class="rpriv">what we do with your email: <button data-legal="datenschutz">datenschutz</button></p>`);
  // no "send me news" box here any more (Remon, 6 Dec 2026: reserving asks nothing else). Sign-ups = the postcard behind the bar.
  $('rform').onsubmit = e => {
    e.preventDefault();
    const email = $('remail').value.trim(), b = $('rform').querySelector('button'), what = `${r.name} · ${c.n}${c.g ? ' · ' + c.g + ' g' : ''}`;
    b.disabled = true; b.textContent = '…';
    // two ways, at the same time: an email to Hoa (Shopify contact form, the store's contact address) and the email into
    // Shopify > Customers, tag `reserved`, not subscribed (shopCustomer() in room.js, supabase/functions/shopify). Either one = reserved.
    Promise.all([shopPost('contact', { 'contact[email]': email, 'contact[name]': 'reserve', 'contact[body]': 'reserve: ' + what }, 'reserve'),
      shopCustomer(email, what)]).then(([mail, list]) => {
      if (mail !== 'ok' && list !== 'ok') { b.disabled = false; b.textContent = 'reserve'; return toast("that didn't go through. try again"); }
      const res = JSON.parse(localStorage.getItem('reservations') || '[]');
      res.push({ email, roaster: r.name, coffee: c.n, g: c.g, at: new Date().toISOString() });
      localStorage.setItem('reservations', JSON.stringify(res)); // kept in the browser too
      hit('reserve_submit', { roaster: r.name, coffee: c.n });
      $('sheet').classList.remove('on');
      toast('reserved · we\'ll email you');
    });
  };
}

// ---------- Shopify forms: reserve (contact form email to Hoa) + the postcard (newsletter sign-up, room.js) ----------
// Sent quietly in the background. Shopify's spam check (hCaptcha) needs a token from a script that only comes with
// content_for_header, which this page leaves out (it also brings Shopify's analytics): with the check on, Shopify answers
// "Missing CAPTCHA token" and takes nothing (Remon's test, 6 Dec 2026). So the check is off in Shopify (Online Store >
// Preferences > spam protection). If Shopify still doesn't take it: 'fail' and the visitor is told, never Shopify's error page.
// Taken = Shopify redirects to return_to (?sent=...) or ..._posted=true. No SHOP_FORM (opened locally, GitHub Pages) = 'ok'.
function shopPost(type, fields, back) {
  if (!window.SHOP_FORM) return Promise.resolve('ok');
  const f = new FormData();
  Object.entries({ form_type: type, utf8: '✓', return_to: '/?sent=' + back, ...fields }).forEach(([k, v]) => f.append(k, v));
  return fetch(window.SHOP_FORM, { method: 'POST', body: f })
    .then(res => !/\/challenge/.test(res.url) && /[?&](sent=|\w+_posted=true)/.test(res.url) ? 'ok' : 'fail').catch(() => 'fail');
}

// ---------- one coffee: its own page, coloured by its flavour notes ----------
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = h => { const [r, g, b] = hex(h).map(v => (v /= 255) <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
const flavourColour = note => { const f = FLAVOUR_COLOURS.find(([re]) => re.test(note.toLowerCase())); return f && f[1]; };
const contrast = (a, b) => { const x = lum(a) + .05, y = lum(b) + .05; return Math.max(x, y) / Math.min(x, y); };
const shade = (h, t) => '#' + hex(h).map(v => Math.round(v * (1 - t)).toString(16).padStart(2, '0')).join(''); // t = how much black to mix in
// page colours from the flavour notes, but the text always stays readable (at least 4.5:1 on every colour of the gradient)
function coffeeColours(c) {
  let cs = [...new Set((c.notes || []).map(flavourColour).filter(Boolean))].slice(0, 3);
  if (!cs.length) return { bg: '#1A1A1A', fg: '#F7F7F5', cs };
  const DARK = '#111111', LIGHT = '#F7F7F5', worst = fg => Math.min(...cs.map(x => contrast(x, fg)));
  let fg = worst(DARK) >= worst(LIGHT) ? DARK : LIGHT;
  if (worst(fg) < 4.5) { fg = LIGHT; for (let t = .1; t < .9 && worst(fg) < 4.5; t += .05) cs = cs.map(x => contrast(x, fg) < 4.5 ? shade(x, .05) : x); }
  const bg = cs.length === 1 ? cs[0] : `linear-gradient(165deg, ${cs.map((x, i) => `${x} ${Math.round(i / (cs.length - 1) * 100)}%`).join(', ')})`;
  return { bg, fg, cs };
}
function openCoffee(i, r = picked) { // r: the roaster (from the shelves no roaster is open)
  const list = coffeesOf(r.id), c = list[i]; if (!c) return;
  hit('coffee_page', { roaster: r.name, coffee: c.n });
  const { bg, fg } = coffeeColours(c), img = c.img || r.img, el = $('coffee'), mix = el.mix = mixFor(c);
  el.style.background = bg; el.style.color = fg; el.classList.toggle('lightbg', fg === '#111111');
  const fact = (k, v) => v ? `<div>${k}<b>${v}</b></div>` : '';
  el.innerHTML = `<button class="x" id="coffeeX" aria-label="close"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
    <div class="cin">
      <div class="k">${r.name} · ${pad(i + 1)}/${pad(list.length)}</div>
      <h2>${c.n}</h2>
      <div class="pic${img.includes('/cut/') ? ' cut' : ''}"><img src="${img}" alt="${esc(c.n)}"></div>
      <h3>tastes like</h3>
      <div class="notes">${c.notes ? c.notes.map(n => `<span><i style="background:${flavourColour(n) || 'currentColor'}"></i>${n}</span>`).join('') : '<span class="tbc">notes coming · ask Hoa at the counter</span>'}</div>
      <h3>sounds like</h3>
      <button class="tune" id="tune"></button>
      <div class="facts">${c.from ? fact('from', c.from.map(esc).join(', ')) : fact('origin', c.o || 'to confirm')}${fact('variety', c.v && c.v !== 'random' && c.v !== 'limited' ? c.v : '')}${fact('process', c.proc)}${fact('bag', c.g ? c.g + ' g' : 'tbc')}${fact('price', cprice(c))}</div>
      ${roomCoffeeLine(c)}
      <button class="add cres" id="coffeeAdd">Reserve${cprice(c) ? ' · ' + cprice(c) : ''}</button>
    </div>`;
  el.cof = c; el.classList.add('on'); el.scrollTop = 0; roomCoffeeWire(c);
  // its own address (#c/<roaster>/<n>), so the phone's back gesture closes it instead of leaving the site
  const h = `#c/${r.id}/${i}`;
  if (location.hash !== h) { if (/^#c\//.test(location.hash)) history.replaceState(null, '', h); else { history.pushState(null, '', h); NAV.c = true; } }
  $('coffeeX').onclick = e => { e.stopPropagation(); closeCoffee(true); };
  el.onclick = e => { if (e.target === el) closeCoffee(true); }; // tap empty space = close
  $('coffeeAdd').onclick = e => { e.stopPropagation(); reserve(c, r); };
  // music on? switch to this coffee's mixtape. Off? the line offers it.
  if (tuneState !== 'off' && tune.url !== mix.url) play({ ...mix, ckey: ckeyOf(c) }); else radioUI();
  $('tune').onclick = e => { e.stopPropagation(); tuneState !== 'off' && tune.url === mix.url ? stopRadio() : play(mix); };
}
// user = ✕, Esc or a tap beside it: undo our own history step. Otherwise (another page opening, the back gesture) just hide it
function closeCoffee(user) {
  const el = $('coffee'); if (!el.classList.contains('on')) return; el.classList.remove('on');
  if (/^#c\//.test(location.hash)) { if (user && NAV.c) history.back(); else history.replaceState(null, '', mode === 'coffees' && picked ? '#r/' + picked.id : location.pathname + location.search); }
  NAV.c = false;
}

// ---------- music: NTS Infinite Mixtapes that match the coffee ----------
// Nothing plays on its own: it starts on a tap. Roasters page: the mixtape that fits most of the centred roaster's
// current coffees; while you browse it follows the roaster once a card stays centred a moment (FOLLOW_MS).
// Coffee page: that coffee's mixtape. Swiping through bags doesn't switch. It keeps playing until stopped.
const audio = new Audio(); audio.preload = 'none';
let tune = null, tuneState = 'off'; // tune = { name, url, why, roaster }; tuneState: off | wait | on
const DIAL = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><circle cx="7" cy="7" r="6" stroke="currentColor" stroke-width="1.5"/><circle cx="7" cy="7" r="2" fill="currentColor"/><circle cx="7" cy="3.2" r="1" fill="currentColor"/></svg>';
const BARS = '<span class="eq"><span></span><span></span><span></span></span>', FOLLOW_MS = 1200;
const mt = (name, why) => ({ name, url: MIXTAPES[name], why });
function roasterMix(r) { // the mixtape most of its coffees get (ties: the first coffee's). Coffees without notes only count if none have notes
  const n = {}, ms = coffeesOf(r.id).map(c => mixFor(c).name), real = ms.filter(m => m !== 'field recordings');
  (real.length ? real : ms).forEach(m => n[m] = (n[m] || 0) + 1);
  const best = Object.keys(n).reduce((a, b) => n[b] > n[a] ? b : a);
  return { ...mt(best, ''), roaster: r.name };
}
// on the shelves, "listen" plays the mix of the shelf you're looking at (it doesn't follow your scroll: music only changes on a tap)
// with the intro on: the video runs up behind the menu (the rating is in it); the chips + view switch sit right under the video and ride up
// with it as you scroll; the chips then stay under the menu (--io), the switch scrolls on away (--iu)
function introOffset() {
  const v = document.body.classList.contains('hasintro') && $('table').querySelector('.intro');
  const below = v ? v.offsetHeight - $('table').scrollTop - $('menuline').getBoundingClientRect().bottom : 0; // video still showing under the menu
  document.documentElement.style.setProperty('--io', Math.max(0, below) + 'px'); // the chips: stop under the menu
  document.documentElement.style.setProperty('--iu', below + 'px'); // the view switch: scrolls away with the shelves
  // the menu sits on the video: see-through, white words. Solid again before the headline would slide under it
  document.body.classList.toggle('overvid', !!v && below > v.querySelector('figcaption').offsetHeight);
  // the ticker waits until the video has scrolled away and the shelves fill the page (Remon, Dec 2026: too much at once on landing)
  document.body.classList.toggle('tkwait', !!v && below > 0);
  // so does your cat (Remon, Dec 2026): it fades in once you've scrolled past the video
  document.body.classList.toggle('catwait', !!v && below > 0);
}
$('table').addEventListener('scroll', introOffset, { passive: true });
addEventListener('resize', introOffset);
function shelfInView() {
  const t = $('table'), mid = t.getBoundingClientRect().top + t.clientHeight * .4; let best = null, bd = 1e9;
  t.querySelectorAll('.shelf').forEach(s => { const r = s.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = s; } });
  return roaster(best ? best.dataset.r : SHELF_FIRST);
}
function followRoaster() {
  clearTimeout(followRoaster.t);
  followRoaster.t = setTimeout(() => {
    const r = table ? shelfInView() : shown[nearest()]; if (mode !== 'roasters' || !r || tuneState === 'off') return;
    const m = roasterMix(r); if (m.url !== tune.url) play(m); else if (tune.roaster !== r.name) { tune.roaster = r.name; radioUI(); }
  }, FOLLOW_MS);
}
const owns = n => n + (/s$/i.test(n) ? "'" : "'s");
const ckeyOf = c => [c.r, c.n, c.v || ''].join('|');
// why this mixtape is on, in a few words
const tuneWhy = () => tune.roaster ? `matches ${owns(tune.roaster)} current coffees` : tune.why ? `because ${tune.why}` : 'from nts radio';
function mixFor(c) {
  if (c.v === 'random') return mt(pickOne(MIXTAPES), "it's a mystery");
  if (/decaf/i.test(c.n)) return mt('low key', 'decaf');
  for (const n of c.notes || []) { const f = FLAVOUR_MUSIC.find(([re]) => re.test(n.toLowerCase())); if (f) return mt(f[1], n); }
  return mt('field recordings', '');
}
function play(t) {
  hit('music_play', { mixtape: t.name, because: t.why || t.roaster || '' });
  tune = t; tuneState = 'wait'; audio.src = t.url;
  audio.play().catch(e => e.name !== 'AbortError' && stopRadio("music isn't reachable right now"));
  radioUI();
}
function stopRadio(msg) {
  if (tuneState !== 'off') hit('music_stop', { mixtape: tune && tune.name, error: msg ? 1 : 0 });
  tuneState = 'off'; audio.pause(); audio.removeAttribute('src'); audio.load(); // drop the stream, so a restart is live again
  radioUI(); if (msg) toast(msg);
}
audio.addEventListener('playing', () => { if (tuneState !== 'off') { tuneState = 'on'; radioUI(); } });
audio.addEventListener('waiting', () => { if (tuneState === 'on') { tuneState = 'wait'; radioUI(); } });
audio.addEventListener('error', () => { if (tuneState !== 'off' && audio.getAttribute('src')) stopRadio("music isn't reachable right now"); });
// paused by the phone (lock screen, headphones out): count it as stopped. A switch re-plays right away, so it isn't caught here.
audio.addEventListener('pause', () => setTimeout(() => { if (audio.paused && tuneState !== 'off') stopRadio(); }, 0));
if ('mediaSession' in navigator) [['play', () => tune && play(tune)], ['pause', () => stopRadio()], ['stop', () => stopRadio()]]
  .forEach(([a, f]) => { try { navigator.mediaSession.setActionHandler(a, f); } catch (e) {} });
// every place that shows the music: roasters button + line above it, search row chip, coffee page line, your cat, lock screen
function radioUI() {
  const on = tuneState !== 'off', wait = tuneState === 'wait', b = $('radioBtn'), chip = $('radioChip'), line = $('tune'), hint = $('hint');
  if (b) {
    b.classList.toggle('wait', wait); b.setAttribute('aria-label', on ? 'stop the music' : 'play music that matches the coffee');
    if (b.classList.contains('mini')) { // shelves: only there while music plays, bars only; tap = coffee + music
      b.hidden = !on; b.setAttribute('aria-label', on ? `coffee radio, playing ${tune.name}` : 'coffee radio'); b.innerHTML = BARS;
    } else if (b.classList.contains('snd')) { // (old) "coffee radio" pill: black, bars + what's on
      b.classList.toggle('on', on);
      b.setAttribute('aria-label', on ? `coffee radio, playing ${tune.name}` : 'coffee radio');
      b.innerHTML = on ? `${BARS}<span><b>${tune.name}</b><small>coffee radio</small></span>` : `${DIAL}<span><b>coffee radio</b></span>`;
    } else b.innerHTML = on ? `${BARS}<span>${tune.name}</span>` : `${PLAY}<span>listen</span>`;
  }
  if (hint) hint.textContent = !on ? 'listen to music that matches the coffee while you browse' : tuneWhy() + withOthers();
  chip.hidden = true; // the player bar (#np) does this now, on every page
  npUI(on, wait);
  const mix = $('coffee').mix;
  if (line && mix) {
    const here = on && tune.url === mix.url;
    line.classList.toggle('wait', here && wait);
    line.innerHTML = here ? `${BARS}<span>now playing ${mix.name}${mix.why ? ' · because ' + mix.why : ' · nts'}${withOthers()}</span>` : `${PLAY}<span>${mix.name} · nts</span>`;
  }
  me.dress();
  if ('mediaSession' in navigator && on && window.MediaMetadata)
    navigator.mediaSession.metadata = new MediaMetadata({ title: tune.name, artist: 'NTS Infinite Mixtapes', album: tune.roaster ? 'antibarist · ' + tune.roaster : 'antibarist' });
}
// ---------- the player bar (Remon, 7 Dec 2026): always there at the bottom while music plays, on every page but coffee + music
// (that has its own player). Black, a disc in the playing coffee's colour with bars, the mixtape + why, stop on the right.
// Tap it = coffee + music on that coffee. Things at the bottom move up out of its way (place(), style.css body.playing)
const NP_PREV = '<svg width="16" height="14" viewBox="0 0 16 14" aria-hidden="true"><rect x="1" y="1" width="2.2" height="12" rx="1" fill="currentColor"/><path d="M15 1.8v10.4c0 .7-.8 1.1-1.3.7L5.6 7.7a.9.9 0 0 1 0-1.4l8.1-5.2c.5-.4 1.3 0 1.3.7z" fill="currentColor"/></svg>';
const NP_NEXT = NP_PREV.replace('<svg ', '<svg style="transform:scaleX(-1)" ');
const NP_PLAY = '<svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><path d="M1.5 1.6v12.8c0 .8.9 1.3 1.6.9l10-6.4c.6-.4.6-1.4 0-1.8l-10-6.4C2.4.3 1.5.8 1.5 1.6z" fill="currentColor"/></svg>';
const NP_PAUSE = '<svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><rect x="1.5" y="1" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="8.5" y="1" width="4" height="14" rx="1.2" fill="currentColor"/></svg>';
document.body.insertAdjacentHTML('beforeend', `<div class="np" id="np" hidden><button class="npopen" id="npOpen"><span class="npdisc" id="npDisc">${BARS}</span><span class="nptx"><b id="npName"></b><small id="npWhy"></small></span></button><span class="npctl"><button class="npb" id="npPrev" aria-label="previous coffee">${NP_PREV}</button><button class="npb npmain" id="npPlay" aria-label="pause">${NP_PAUSE}</button><button class="npb" id="npNext" aria-label="next coffee">${NP_NEXT}</button></span></div>`);
const npCoffee = () => tune && tune.ckey && typeof ckeyOf === 'function' ? COFFEES.find(c => ckeyOf(c) === tune.ckey) : null;
// Paused = the bar stays (Remon, 7 Dec 2026), with play; it only shows once something has played this visit
let npSeen = false;
function npUI(on, wait) {
  const np = $('np'); if (!np) return; const was = !np.hidden;
  if (on) npSeen = true;
  const show = on || (npSeen && !!tune);
  np.hidden = !show; document.body.classList.toggle('playing', show);
  if (show) {
    const c = npCoffee(), dc = c && coffeeColours(c).cs[0] || '#3A3A38';
    $('npDisc').style.background = dc; $('npDisc').style.color = contrast(dc, '#F7F7F5') >= contrast(dc, '#111111') ? '#F7F7F5' : '#111111';
    $('npName').textContent = tune.name + (c ? ' · ' + c.n : '');
    $('npWhy').textContent = !on ? 'paused' : wait ? 'tuning in…' : tuneWhy() + withOthers();
    np.classList.toggle('wait', wait); np.classList.toggle('paused', !on);
    $('npPlay').innerHTML = on ? NP_PAUSE : NP_PLAY; $('npPlay').setAttribute('aria-label', on ? 'pause' : 'play ' + tune.name);
    $('npOpen').setAttribute('aria-label', `${on ? 'now playing' : 'paused'} ${tune.name}. open coffee radio`);
  }
  if (was !== show) place();
}
// prev / next = the coffee before / after on the shelves (same order as coffee + music)
function npStep(d) {
  const list = typeof LS !== 'undefined' ? LS.list : COFFEES, c = npCoffee();
  let i = c ? list.indexOf(c) : -1; i = i < 0 ? (d > 0 ? 0 : list.length - 1) : (i + d + list.length) % list.length;
  const n = list[i], t = { ...(n.mix || mixFor(n)), ckey: ckeyOf(n) };
  hit('player_skip', { dir: d > 0 ? 'next' : 'prev', coffee: n.n });
  if (tuneState !== 'off' && tune.url === t.url) { tune = t; radioUI(); } // same mixtape: keep the stream, just the coffee changes
  else play(t);
}
$('npOpen').onclick = () => { hit('listen_open', { from: 'player' }); openListen(npCoffee()); };
$('npPlay').onclick = () => tuneState !== 'off' ? stopRadio() : tune && play(tune);
$('npPrev').onclick = () => npStep(-1);
$('npNext').onclick = () => npStep(1);
// listening together: how many others in the back room play the same mixtape right now
function withOthers() {
  if (tuneState === 'off' || typeof BR === 'undefined') return '';
  const n = [...BR.peers.values()].filter(p => p.mix === tune.name).length;
  return n ? ` · with ${n} other${n > 1 ? 's' : ''}` : '';
}
// every bopping cat starts its bop from the same clock, so cats listening together bop in time
const bopSync = el => el.style.setProperty('--bopd', -(Date.now() % 500) + 'ms');
$('radioChip').onclick = () => stopRadio();
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCoffee(true); });

// ---------- navigation ----------
// a roaster's page and a coffee page have their own address (#r/<id>, #c/<id>/<n>; Dec 2026: the phone's back gesture
// used to leave the site). NAV = did we push that history step (then closing goes back one, so no dead steps are left)
const NAV = { r: false, c: false };
const PAGE_HASH = /^#(backroom|gallery|listen|impressum|datenschutz)$/;
function pick(r) {
  hit('roaster_open', { roaster: r.name }); closeCoffee(); mode = 'coffees'; picked = r; saved = r.id; build(); center(0, true); setTimeout(() => Math.random() < .3 && me.hopTo(...frontBag()), 400);
  const h = '#r/' + r.id;
  if (location.hash !== h) { if (/^#r\//.test(location.hash)) history.replaceState(null, '', h); else { history.pushState(null, '', h); NAV.r = true; } }
}
function back(user) {
  if (user && NAV.r && /^#r\//.test(location.hash)) return history.back(); // the popstate below does the rest
  hit('back'); mode = 'roasters'; picked = null; build(); NAV.r = false;
  if (/^#r\//.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
}
addEventListener('popstate', () => {
  const h = location.hash;
  if (!/^#c\//.test(h)) closeCoffee();
  if (mode === 'coffees' && !/^#[rc]\//.test(h) && !PAGE_HASH.test(h)) back();
});
// a shared link straight to a roaster or a coffee
function openFromHash() {
  const m = location.hash.match(/^#([rc])\/([^/]+)(?:\/(\d+))?$/), r = m && roaster(m[2]); if (!r) return;
  if (m[1] === 'r') pick(r); else if (coffeesOf(r.id)[+m[3]]) openCoffee(+m[3], r);
}
// own eased scroll: the browser's 'smooth' is too quick. Snap is off while it runs, else it fights the animation.
const SLIDE_MS = 480, ease = t => (1 - Math.cos(Math.PI * t)) / 2; // buttons/wheel/taps: sine in-out
let slide = 0;
function center(i, instant, v) { // v = finger speed in px/ms when a swipe hands over
  const col = cols[i]; if (!col) return;
  const to = Math.max(0, Math.min(stage.scrollWidth - stage.clientWidth, col.offsetLeft + col.offsetWidth / 2 - innerWidth / 2));
  cancelAnimationFrame(slide);
  if (instant) { stage.scrollLeft = to; return; }
  const from = stage.scrollLeft, dist = to - from, t0 = performance.now();
  let dur = SLIDE_MS * Math.min(1.6, Math.max(.7, Math.sqrt(Math.abs(dist) / 230))), f = ease;
  if (v !== undefined) {
    // after a swipe: start at the finger's speed and slow down to a stop, so there's no jolt when you let go
    const sp = Math.abs(dist) < 1 ? 0 : Math.max(0, v * Math.sign(dist));
    dur = Math.max(260, Math.min(480, sp ? 2.2 * Math.abs(dist) / sp : 380));
    const s0 = Math.min(2.6, sp * dur / Math.max(1, Math.abs(dist))); // start slope, capped so it never overshoots
    f = t => s0 * (t - 2 * t * t + t * t * t) + 3 * t * t - 2 * t * t * t;
  }
  stage.style.scrollSnapType = 'none';
  const step = now => { const t = Math.min(1, (now - t0) / dur); stage.scrollLeft = from + dist * f(t); if (t < 1) slide = requestAnimationFrame(step); else stage.style.scrollSnapType = ''; };
  slide = requestAnimationFrame(step);
}
// swipes: the card follows the finger, then glides on at the finger's speed to the next one (native snap is too abrupt)
let sw = null;
stage.addEventListener('touchstart', e => {
  cancelAnimationFrame(slide); stage.style.scrollSnapType = 'none';
  const t = e.touches[0], now = performance.now(); sw = { x: t.clientX, s: stage.scrollLeft, i: nearest(), dx: 0, pts: [[now, t.clientX]] };
}, { passive: true });
stage.addEventListener('touchmove', e => {
  if (!sw) return; const t = e.touches[0], now = performance.now(); sw.dx = t.clientX - sw.x;
  sw.pts.push([now, t.clientX]); while (sw.pts.length > 2 && now - sw.pts[0][0] > 90) sw.pts.shift(); // last ~90 ms
  if (Math.abs(sw.dx) > 6) { e.preventDefault(); stage.scrollLeft = sw.s - sw.dx; }
}, { passive: false });
stage.addEventListener('touchend', () => {
  if (!sw) return; const { dx, i, pts } = sw; sw = null;
  if (Math.abs(dx) <= 6) { stage.style.scrollSnapType = ''; return; } // a tap
  const a = pts[0], z = pts[pts.length - 1], fv = z[0] > a[0] ? (z[1] - a[1]) / (z[0] - a[0]) : 0; // finger px/ms, + = right
  const go = Math.abs(fv) > .3 ? -Math.sign(fv) : Math.abs(dx) > 40 ? -Math.sign(dx) : 0;
  center(Math.max(0, Math.min(cols.length - 1, i + go)), false, -fv); // the row moves opposite to the finger
});
stage.addEventListener('touchcancel', () => { if (sw) { sw = null; center(nearest()); } });
function nearest() { const c = stage.scrollLeft + innerWidth / 2; let b = 0, bd = 1e9; cols.forEach((col, i) => { const d = Math.abs(col.offsetLeft + col.offsetWidth / 2 - c); if (d < bd) { bd = d; b = i; } }); return b; }
function move(dir) { center(Math.max(0, Math.min(cols.length - 1, nearest() + dir))); }

$('back').onclick = () => { if (mode === 'coffees') back(true); };
stage.addEventListener('scroll', () => { tiltSoon(); leanKick(); seen(); }, { passive: true });
// which roaster / coffee people actually stop on (centred for 1.5 s), for the testing group
function seen() {
  clearTimeout(seen.t);
  seen.t = setTimeout(() => {
    const i = nearest(), k = mode + i + (picked ? picked.id : ''); if (k === seen.k) return; seen.k = k;
    if (mode === 'roasters') { const r = shown[i]; r && hit('roaster_seen', { roaster: r.name, position: i + 1 }); }
    else { const c = coffeesOf(picked.id)[i]; c && hit('coffee_seen', { roaster: picked.name, coffee: c.n, position: i + 1 }); }
  }, 1500);
}
let wAcc = 0, wT = 0;
stage.addEventListener('wheel', e => {
  e.preventDefault(); wAcc += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  const now = performance.now(); if (Math.abs(wAcc) > 30 && now - wT > SLIDE_MS) { move(Math.sign(wAcc)); wT = now; wAcc = 0; } else if (now - wT > SLIDE_MS) setTimeout(() => wAcc = 0, 200);
}, { passive: false });

// ---------- menu line pages (sheets; the back room is its own page, room.js) ----------
function roomOn() { return document.body.classList.contains('inroom'); }
function galOn() { return document.body.classList.contains('ingallery'); }
// the impressum · datenschutz line (end of the shelves, gallery, cat sheet). opens legal.js
// Google reviews at the end of the landing page (REVIEWS in data.js, Remon 6 Dec 2026): the rating big in Anton, then a row you
// swipe: their photo + their words, or (no photo) their words big on black. Last card = all of them on Google Maps. Nothing moves on its own
const STARS5 = '★★★★★';
function reviewsHTML() {
  if (!window.REVIEWS || !REVIEWS.length) return '';
  const maps = $('rating').href, esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const card = r => `<figure class="rv${r.p ? '' : ' txt'}">${r.p ? `<img src="img/reviews/${r.p}.webp" alt="" loading="lazy">` : ''}
    <blockquote>${esc(r.t)}</blockquote><figcaption><b>${esc(r.n)}</b><span aria-label="5 stars">${STARS5}</span></figcaption></figure>`;
  return `<section class="revs" aria-label="google reviews">
    <a class="rvtop" href="${maps}" target="_blank" rel="noopener" data-rv="top"><b>${RATING.stars.toFixed(1)}</b><span><i aria-hidden="true">${STARS5}</i>${RATING.count} reviews on google ↗</span></a>
    <div class="rvrow">${REVIEWS.map(card).join('')}<a class="rv more" href="${maps}" target="_blank" rel="noopener" data-rv="all"><b>read all ${RATING.count}</b><span>on google maps ↗</span></a></div>
    <p class="rvn"><span>1</span> / ${REVIEWS.length}</p></section>`;
}
function reviewsWire(el) {
  const row = el.querySelector('.rvrow'); if (!row) return;
  const n = el.querySelector('.rvn span'), cards = [...row.children];
  row.addEventListener('scroll', () => { const x = row.scrollLeft + 20; let i = 0; cards.forEach((c, k) => { if (c.offsetLeft - row.offsetLeft <= x + 4) i = k; });
    n.textContent = Math.min(i + 1, REVIEWS.length); }, { passive: true });
  row.addEventListener('pointerdown', () => hit('reviews_swipe'), { once: true });
}
const legalLine = () => '<p class="legl"><button data-legal="impressum">impressum</button> · <button data-legal="datenschutz">datenschutz</button></p>';
function sheet(html) { const b = $('sheetBody').parentNode; b.className = 'sheetbox'; b.style.background = b.style.color = ''; $('sheetBody').innerHTML = html; $('sheet').classList.add('on'); } // postcard() colours it after
$('sheetX').onclick = () => $('sheet').classList.remove('on');
$('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').classList.remove('on'); };
const PAGES = {
  roasters: () => { $('sheet').classList.remove('on'); const other = roomOn() || galOn(); closeGallery(); closeRoom(); if (mode === 'coffees') back(!other); },
  menu: () => sheet(`<h2>Menu</h2>${DRINKS.map(([h, rows]) => `<h3>${h}</h3>${rows.map(r => `<div class="ln"><span>${r[0]}</span></div>`).join('')}`).join('')}<p style="margin-top:14px;color:var(--mute);font-size:12px">Please feel free to ask the barista anything.</p>`),
  backroom: () => openRoom(), // room.js
  gallery: () => openGallery(), // gallery.js
};
document.querySelectorAll('[data-go]').forEach(a => a.onclick = e => {
  e.preventDefault();
  a.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
  const g = a.dataset.go; hit('menu_' + g); document.querySelectorAll('.w').forEach(w => w.classList.toggle('on', w.dataset.go === g)); PAGES[g]();
  if (g === 'roasters') document.querySelectorAll('.w').forEach(w => w.classList.toggle('on', w.dataset.go === 'roasters'));
});
// menu: one gap between every word, spread over the full width. If they don't fit, the words get smaller (down to 20px);
// only if that's not enough it scrolls sideways and the last word (Gallery) peeks in about a third, cut off at the edge.
// faded edge = more words that way
function menuGap() { // the menu never scrolls (Remon, Dec 2026): the words get smaller until all of them fit
  const el = $('words'), ws = [...el.querySelectorAll('.w')]; if (!ws.length) return;
  el.style.removeProperty('--wfs'); el.scrollLeft = 0;
  const n = ws.length - 1, avail = el.clientWidth - parseFloat(getComputedStyle(el).paddingRight), MIN = 24, LEAST = 4, BIG = 4; // phones: nearly touching (Remon, 6 Dec 2026: brutalist)
  const width = () => ws.reduce((a, w) => a + w.getBoundingClientRect().width, 0);
  let sum = width();
  const cs = getComputedStyle(ws[0]), fs = parseFloat(cs.fontSize), pad = (parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) * ws.length;
  const size = gap => Math.floor(fs * (avail - gap * n - pad) / (sum - pad) * 10) / 10;
  if (!isDesk()) { // phones: the words as big as fit with BIG px between them (Remon, 6 Dec 2026: bigger nav), at most 44px
    const to = size(BIG) >= 20 ? size(BIG) : size(LEAST);
    el.style.setProperty('--wfs', Math.min(60, to) + 'px'); sum = width();
  } else if (avail - sum < MIN * n) { // too tight: make the words smaller so all of them fit with at least LEAST px between them
    const to = size(MIN) >= 20 ? size(MIN) : size(LEAST); // keep 24px gaps while the words can stay 20px+, else tighter gaps
    el.style.setProperty('--wfs', to + 'px'); sum = width();
  }
  el.style.setProperty('--wgap', Math.max(LEAST, (avail - sum) / n) + 'px');
  if (typeof wblock !== 'undefined') requestAnimationFrame(() => moveBlock(true)); // sizes changed: the block follows without sliding
}
// the black block under the current page word slides over to it (Remon, 6 Dec 2026); the word turns white when it gets there
const wblock = document.createElement('i'); wblock.className = 'wblock'; wblock.setAttribute('aria-hidden', 'true'); $('words').prepend(wblock);
let blockT = 0;
function moveBlock(instant) {
  const on = document.querySelector('.w.on'); clearTimeout(blockT);
  document.querySelectorAll('.w.lit').forEach(w => w !== on && w.classList.remove('lit'));
  if (!on) { wblock.style.opacity = 0; return; }
  const k = wblock.style.transform, to = `translate(${on.offsetLeft}px,${on.offsetTop}px)`;
  if (instant || !k || matchMedia('(prefers-reduced-motion: reduce)').matches) wblock.style.transition = 'none';
  Object.assign(wblock.style, { opacity: 1, transform: to, width: on.offsetWidth + 'px', height: on.offsetHeight + 'px' });
  const lit = () => on.classList.contains('lit') || on.classList.add('lit');
  if (wblock.style.transition === 'none' || k === to) { wblock.offsetWidth; wblock.style.transition = ''; lit(); }
  else blockT = setTimeout(lit, 200);
}
// only when a word's 'on' really changed (its own 'lit' changing must not start it again: that looped and froze the page)
const isOn = c => / on( |$)|^on( |$)/.test(c || '');
new MutationObserver(ms => { if (ms.some(m => m.target.classList.contains('w') && isOn(m.oldValue) !== m.target.classList.contains('on'))) moveBlock(); })
  .observe($('words'), { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
// small live numbers on the words (Remon, 6 Dec 2026): coffees on the shelf, people here right now, photos in the gallery
function menuCounts() {
  const set = (g, n) => { const w = document.querySelector(`.w[data-go=${g}]`); if (!w) return; let sp = w.querySelector('.wn');
    if (!sp) { sp = document.createElement('sup'); sp.className = 'wn'; w.appendChild(sp); }
    const t = n ? String(n) : ''; if (sp.textContent !== t) { sp.textContent = t; return true; } };
  const here = typeof BR !== 'undefined' && BR.state === 'ok' ? BR.peers.size + 1 : 0;
  const photos = GALLERY.length + (typeof galShared === 'function' ? galShared().length : 0);
  const changed = [set('roasters', COFFEES.length), set('backroom', here), set('gallery', photos)].some(Boolean);
  if (changed) { menuGap(); }
}
addEventListener('resize', menuGap); document.fonts && document.fonts.ready.then(menuGap); menuCounts(); menuGap();
// the words stay hidden (.fontwait) until Anton has loaded and they're fitted to it, so they never show at a size made for the
// stand-in font (Remon, 6 Dec 2026: the menu changed size while loading). At most 3 s
{ const show = () => { menuGap(); $('words').classList.remove('fontwait'); };
  (document.fonts ? document.fonts.load('400 1em ' + getComputedStyle(document.body).getPropertyValue('--menu')) : Promise.resolve()).catch(() => {}).then(show); setTimeout(show, 3000); }
// close sheet resets the menu highlight (to Back room if that page is open under it)
new MutationObserver(() => { if (!$('sheet').classList.contains('on')) document.querySelectorAll('.w').forEach(w => w.classList.toggle('on', w.dataset.go === (roomOn() ? 'backroom' : galOn() ? 'gallery' : 'roasters'))); }).observe($('sheet'), { attributes: true });

// filter: one row of chips in the search row (roasters view only), three groups: taste (TASTES, with a dot in its flavour
// colour), then a small COUNTRY label + every country on the shelves (most coffees first), then PROCESS (PROCESSES).
// One pick per group, groups add up (fruity + ethiopia = fruity coffees from ethiopia). Tap a lit chip again = undo it,
// "all" = clear everything. A chip that would leave nothing on the shelves is dimmed, so you never land on an empty page.
function origins(hide) {
  const el = $('origins'), fs = $('fsum');
  el.hidden = hide; fs.hidden = hide || !filtered(); $('rating').classList.toggle('off', filtered());
  if (hide) return;
  // what's picked (each shelf already counts its coffees), so it stays readable when the lit chips have scrolled out of sight. ✕ = clear it all
  if (filtered()) {
    const f = filter;
    fs.innerHTML = `<b>${[f.taste, f.country, f.process].filter(Boolean).join(' · ')}</b><button aria-label="clear the filter"><svg width="9" height="9" viewBox="0 0 9 9" fill="none"><path d="M1.5 1.5l6 6M7.5 1.5l-6 6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></button>`;
    fs.querySelector('button').onclick = () => { filter = { taste: null, country: null, process: null }; hit('filter', { group: 'all', value: 'none' }); allOn = true; drawTable.deal = table; drawTable.toRes = true; build(); };
  }
  const keep = el.scrollLeft; // re-drawing must not jump the row back to the start
  const n = {}; COFFEES.forEach(c => c.o && c.o !== 'Blend' && (n[c.o.toLowerCase()] = (n[c.o.toLowerCase()] || 0) + 1));
  const countries = Object.keys(n).sort((a, b) => n[b] - n[a] || a.localeCompare(b));
  const CHECK = '<svg width="10" height="8" viewBox="0 0 10 8" fill="none" aria-hidden="true"><path d="M1 4l2.8 2.8L9 1.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // a taste with a colour = the whole chip in that colour (Remon, 7 Dec 2026), text black or white, whichever reads
  const tint = col => col ? ` style="background:${col};color:${contrast(col, '#111111') >= contrast(col, '#F7F7F5') ? '#111111' : '#F7F7F5'}"` : '';
  const chip = (g, v, label = v, col) => {
    const on = filter[g] === v, any = COFFEES.some(c => passesWith({ ...filter, [g]: v }, c));
    return `<button data-g="${g}" data-o="${v}" class="${on ? 'on' : ''}${col ? ' tc' : ''}${!on && !any ? ' none' : ''}"${!on && !any ? ' aria-disabled="true"' : ''} aria-pressed="${on}"${tint(col)}>${col && on ? CHECK : ''}${label}</button>`;
  };
  el.innerHTML = `<button data-o="all" class="${filtered() ? '' : 'on'}">all</button>`
    + TASTES.map(([t, , c]) => chip('taste', t, t, c)).join('')
    + `<span class="glab">country</span>` + countries.map(v => chip('country', v)).join('')
    + `<span class="glab">process</span>` + PROCESSES.map(([v]) => chip('process', v)).join('');
  el.scrollLeft = keep;
  el.querySelectorAll('button').forEach(b => b.onclick = () => {
    const g = b.dataset.g, v = b.dataset.o;
    if (!g) { if (!filtered()) return; filter = { taste: null, country: null, process: null }; hit('filter', { group: 'all', value: 'none' }); }
    else {
      if (b.classList.contains('none')) return toast(`no ${v} coffees with these picks right now`);
      const undo = filter[g] === v; // tapping the lit chip again = undo it
      filter = { ...filter, [g]: undo ? null : v }; hit('filter', { group: g, value: undo ? 'none' : v });
    }
    allOn = !filtered(); drawTable.deal = table; drawTable.toRes = true; build();
    if (table) setTimeout(() => me.hopTo(...shelfSpot()), 900); // your cat jumps up onto a shelf
  });
}

// the shelves / swipe switch: always there on the roasters page
// the Google rating (RATING in data.js): stars filled to the rating + "5.0 139 on google". In the rating line, and in the intro video
function ratingHTML() {
  const STAR = '<path d="M5 .6l1.3 2.8 3.1.4-2.3 2.1.6 3L5 7.4 2.3 8.9l.6-3L.6 3.8l3.1-.4z"/>';
  const row = [0, 1, 2, 3, 4].map(i => `<svg x="${i * 10}" width="10" height="10" viewBox="0 0 10 10">${STAR}</svg>`).join('');
  const pct = Math.max(0, Math.min(100, RATING.stars / 5 * 100));
  return `<span class="stars"><svg class="bg" width="50" height="10" viewBox="0 0 50 10">${row}</svg><span style="width:${pct}%"><svg width="50" height="10" viewBox="0 0 50 10">${row}</svg></span></span><b>${RATING.stars.toFixed(1)}</b><span>${RATING.count} on google</span><svg class="go" width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><path d="M1.5 6.5l5-5M2.5 1.5h4v4" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`; // ↗ = opens google maps
}
const RATING_LABEL = () => `rated ${RATING.stars.toFixed(1)} out of 5 from ${RATING.count} google reviews. open on google maps`;
// dark mode (Dec 2026, picked in the cat sheet): light (default) · dark. Only dark if you pick it, whatever the phone uses (Remon). Saved in localStorage.theme.
// Dark = the black colours of a roaster's page everywhere but the back room (stays light) and the gallery (its own wall)
const DARK_WOODS = ['black', 'chippedblack', 'darkbrown'];
function applyTheme() {
  const t = localStorage.getItem('theme') || 'light', dark = t === 'dark'; // an old 'phone' choice = light
  if (dark === document.body.classList.contains('dark')) return;
  document.body.classList.toggle('dark', dark);
  if (document.body.classList.contains('ontable')) drawTable(); // other woods on the shelves
}
applyTheme();
function viewSwitch() {
  const el = $('viewsw'); el.hidden = true; // gone (Remon, Dec 2026): coffee + music is the pill bottom left on the shelves
  // the Google rating sits left of the switch (RATING in data.js): black stars, filled to the rating
  const rt = $('rating'); rt.hidden = mode !== 'roasters';
  if (!rt.innerHTML) { rt.innerHTML = ratingHTML(); rt.setAttribute('aria-label', RATING_LABEL()); }
  el.querySelectorAll('button').forEach(b => {
    b.classList.toggle('on', b.dataset.v === allView);
    b.onclick = () => {
      // coffee + music (listen.js, Dec 2026): one coffee at a time, turn the dial, hear its mixtape. Replaced the swipe view
      if (b.dataset.v === 'listen') { hit('all_view', { view: 'listen' }); openListen(); return; }
      if (b.dataset.v === allView) return;
      allView = b.dataset.v; localStorage.setItem('allview', allView); hit('all_view', { view: allView });
      table = allView === 'shelves'; drawTable.deal = table; build();
      if (table) setTimeout(() => me.hopTo(...shelfSpot()), 900);
    };
  });
}

// ---------- cats: every cat = a person with the page open (the others are in the back room, room.js) ----------
// Pixel cats: img/cats/, made by tools/make-cats.py from the two packs. cats-data.js = frame lists + head anchors per frame.
//   kitten = "Cats Download": 50 coats, markings you can tint, sits / looks around / lies down
//   cat    = "Pet Cats Pack" (CC0): 6 breeds, more habits (groom, scratch, stretch, meow, nap)
// Every sprite faces right; walking left = the canvas flipped.
const SPR = CAT_SPRITES, PAD = 8; // empty sprite px above the head, room for hats
const pickOne = o => { const k = Object.keys(o); return k[Math.floor(Math.random() * k.length)]; };
const pickIn = a => a[Math.floor(Math.random() * a.length)];
const KINDS = { kitten: 'kitten', cat: 'grown-up' };
const COATS = { kitten: SPR.kitten.coats, cat: SPR.cat.coats };
const BREEDS = { 'cat-1': 'ginger', 'cat-2': 'black', 'cat-3': 'siamese', 'cat-4': 'sphynx', 'cat-5': 'fluffy', 'cat-6': 'tabby' };
const coatName = (kind, c) => kind === 'cat' ? BREEDS[c] || c : c.replace(/_(\d+)$/, (m, n) => +n ? ' ' + (+n + 1) : '').replace(/_/g, ' ');
const MARKS = SPR.kitten.marks; // tabby, socks, ears, face, tail, front-paws, back-paws (kittens only)
const MARKC = { white: '#F4F1EA', cream: '#E9D3A8', ginger: '#E08A3C', brown: '#7A4E2D', grey: '#8F8F8F', charcoal: '#363636', pink: '#FF9EC4', sky: '#86B6FF' };
// auto = black on the light page, white on the black coffee pages
const COLOURS = { auto: '', tomato: '#F2542D', tangerine: '#FF9F1C', lemon: '#F2C400', mint: '#1FB57A', sky: '#3A86FF', violet: '#8E5CF7', pink: '#FF5FA2' };
const SIZES = { s: .8, m: 1, l: 1.3 }, PACES = { lazy: .55, normal: 1, zoomy: 1.9 };

// animations: [frames, fps, loop]
const fr = (kind, key, ...sl) => SPR[kind].frames[key].slice(...sl);
const ANIM = {
  kitten: { walk: [fr('kitten', 'walk'), 8, 1], run: [fr('kitten', 'run'), 14, 1], sit: [fr('kitten', 'sit'), 9, 0], sat: [fr('kitten', 'sit', -1), 1, 0],
    look: [fr('kitten', 'look'), 4, 0], lay: [fr('kitten', 'lay'), 7, 0], laid: [fr('kitten', 'lay', -1), 1, 0] },
  cat: { walk: [fr('cat', 'walk'), 10, 1], run: [fr('cat', 'run'), 14, 1], idle: [fr('cat', 'idle'), 6, 1], sit: [fr('cat', 'sit'), 1, 0],
    groom: [fr('cat', 'groom'), 6, 1], itch: [fr('cat', 'itch'), 8, 1], meow: [fr('cat', 'meow'), 6, 0], stretch: [fr('cat', 'stretch'), 8, 0],
    lay: [fr('cat', 'lay'), 8, 0], sleep: [fr('cat', 'sleep'), 1, 0] },
};
const REST = { kitten: 'sat', cat: 'idle' }; // what it does while it waits
const FRONT = new Set(['sit', 'groom', 'itch'].flatMap(k => SPR.cat.frames[k])); // grown-up frames that face you
const NOWEAR = new Set(SPR.cat.frames.groom2 || []);
// what your cat likes to do once it has sat down: steps of [animation, ms] (0 = play once, Infinity = stay); 'fx' = meow bubble
const HABITS = {
  'look around': { kitten: [['look', 0], ['sat', 900], ['look', 0]], cat: [['sit', 2600]] },
  groom: { cat: [['sit', 500], ['groom', 3600], ['sit', 600]] },
  scratch: { cat: [['sit', 400], ['itch', 2200], ['sit', 500]] },
  stretch: { cat: [['stretch', 0]] },
  meow: { kitten: [['fx', 0], ['look', 0]], cat: [['fx', 0], ['meow', 0], ['meow', 0]] },
  nap: { kitten: [['lay', 0], ['laid', Infinity]], cat: [['lay', 0], ['sleep', Infinity]] },
};
const habitsFor = kind => Object.keys(HABITS).filter(h => HABITS[h][kind]);

// things to wear: one-colour pixel art in sprite pixels. top = sits on the head, face = at the eyes.
// big = kitten (chibi head), small = grown-up; front = grown-up facing you (sit / groom / scratch)
const WEAR = {
  none: null,
  beanie: { at: 'top', big: ['...##...', '..####..', '.######.', '########', '#.#.#.#.'], small: ['..#..', '.###.', '#####', '#.#.#'], sink: [4, 3] },
  crown: { at: 'top', big: ['#.#.#', '#####', '#####'], small: ['#.#.#', '#####'], sink: [2, 1] },
  'party hat': { at: 'top', big: ['..#..', '..#..', '.###.', '.###.', '#####'], small: ['.#.', '.#.', '###'], sink: [2, 1] },
  flower: { at: 'top', big: ['.#.', '###', '.#.'], small: ['.#.', '###', '.#.'], sink: [2, 2], dx: [3, 2] },
  bow: { at: 'top', big: ['##.##', '#####', '##.##'], small: ['#.#', '###', '#.#'], sink: [2, 2], dx: [-3, -2] },
  halo: { at: 'top', big: ['.####.', '#....#', '.####.'], small: ['.###.', '#...#', '.###.'], sink: [-2, -2] },
  headphones: { at: 'top', big: ['..####..', '.#....#.', '#......#', '##......', '##......'], small: ['.###.', '#...#', '##...', '##...'], sink: [4, 3] },
  // regulars only (5 check-ins at the counter, community.js)
  'regular cap': { at: 'top', regular: true, big: ['.####...', '######..', '#########'], small: ['.###..', '######'], sink: [2, 1] },
  shades: { at: 'face', big: ['.....####', '#########', '......##.'], small: ['...###', '###.#.'], front: ['.##.##.', '#######'] },
};
const MYCAT_DEFAULT = { name: 'you', kind: 'kitten', coat: 'orange_0', marks: [], markc: 'white', wear: 'none', tint: 'auto', habit: 'look around', size: 'm', pace: 'normal' };
function fixLook(L) { // saved looks from older versions, or anything odd: back to something valid
  if (!SPR[L.kind]) L.kind = 'kitten';
  if (!COATS[L.kind].includes(L.coat)) L.coat = L.kind === 'kitten' ? 'orange_0' : 'cat-1';
  L.marks = Array.isArray(L.marks) ? L.marks.filter(m => MARKS.includes(m)) : [];
  if (!MARKC[L.markc]) L.markc = 'white';
  if (!(L.wear in WEAR)) L.wear = 'none';
  if (!(L.tint in COLOURS)) L.tint = 'auto';
  if (!(HABITS[L.habit] || {})[L.kind]) L.habit = 'look around';
  if (!SIZES[L.size]) L.size = 'm'; if (!PACES[L.pace]) L.pace = 'normal';
  delete L.fur; return L;
}
let MYCAT = { ...MYCAT_DEFAULT };
try { MYCAT = Object.assign(MYCAT, JSON.parse(localStorage.getItem('mycat') || '{}')); } catch (e) {}
fixLook(MYCAT);
const randomLook = () => { const kind = Math.random() < .6 ? 'kitten' : 'cat';
  return fixLook({ kind, coat: pickIn(COATS[kind]), marks: kind === 'kitten' ? MARKS.filter(() => Math.random() < .18) : [], markc: pickOne(MARKC),
    wear: Math.random() < .55 ? pickIn(Object.keys(WEAR).filter(w => !(WEAR[w] || {}).regular)) : 'none', tint: pickOne(COLOURS), habit: pickIn(habitsFor(kind)), size: 'm', pace: 'normal' }); };
// a new visitor's cat (Remon, 6 Dec 2026: everyone was the same orange kitten): a small kitten with a random coat + markings, nothing to
// wear yet. Picked once and kept, so it stays theirs until they dress it up in the cat sheet
if (!localStorage.getItem('mycat')) {
  const coat = pickIn(COATS.kitten);
  Object.assign(MYCAT, fixLook({ ...MYCAT, kind: 'kitten', coat, marks: MARKS.filter(() => Math.random() < .25), markc: pickOne(MARKC), wear: 'none', habit: pickIn(habitsFor('kitten')), size: 's' }));
  localStorage.setItem('mycat', JSON.stringify(MYCAT));
}

// a cat's sprite strip: coat + its markings, tinted (canvas drawing works from file:// too)
const IMGS = {}, STRIPS = {};
const load = src => IMGS[src] || (IMGS[src] = new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }));
const stripKey = L => [L.kind, L.coat, L.kind === 'kitten' && L.marks.length ? [...L.marks].sort().join('+') + ':' + L.markc : ''].join('|');
function strip(L) {
  const key = stripKey(L);
  return STRIPS[key] || (STRIPS[key] = (async () => {
    const coat = await load(`img/cats/${L.kind}/${L.coat}.png`); if (!coat) return null;
    const c = document.createElement('canvas'); c.width = coat.width; c.height = coat.height;
    const x = c.getContext('2d'); x.drawImage(coat, 0, 0);
    if (L.kind === 'kitten') for (const m of MARKS.filter(m => L.marks.includes(m))) {
      const mi = await load(`img/cats/kitten/marks/${m}.png`); if (!mi) continue;
      const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const y = t.getContext('2d');
      y.drawImage(mi, 0, 0); y.globalCompositeOperation = 'multiply'; y.fillStyle = MARKC[L.markc]; y.fillRect(0, 0, t.width, t.height);
      y.globalCompositeOperation = 'destination-in'; y.drawImage(mi, 0, 0); x.drawImage(t, 0, 0);
    }
    return c;
  })());
}
let INK = '#111';
const inkNow = () => INK = (document.body.classList.contains('coffees') || document.body.classList.contains('dark')) && !roomOn() && !galOn() ? '#F7F7F5' : '#111';

// draws one cat on a canvas and plays its animations
class Sprite {
  constructor(look, cv) { this.cv = cv || document.createElement('canvas'); this.ctx = this.cv.getContext('2d'); this.seq = []; this.f = 0; this.setLook(look); }
  setLook(L) {
    this.look = { ...L, marks: [...L.marks] }; const S = SPR[L.kind], key = stripKey(L);
    this.cv.width = S.w + 4; this.cv.height = S.h + PAD; this.drawn = '';
    if (this.kind !== L.kind) { this.kind = L.kind; this.cur = null; }
    strip(L).then(s => { if (stripKey(this.look) === key) { this.st = s; this.drawn = ''; this.render(); } });
  }
  play(steps) { this.seq = steps.slice(); this.next(); }
  next() {
    const [n, ms] = this.seq.shift() || [REST[this.kind], Infinity];
    if (n === 'fx') { this.onfx && this.onfx(); return this.next(); }
    this.cur = { a: ANIM[this.kind][n] || ANIM[this.kind][REST[this.kind]], ms, t: 0 };
  }
  step(dt) {
    if (!this.cur) this.next();
    const c = this.cur, [frames, fps, loop] = c.a; c.t += dt;
    let i = Math.floor(c.t * fps / 1000);
    if (loop) i %= frames.length;
    else if (i >= frames.length) { i = frames.length - 1; if (c.ms === 0) { this.f = frames[i]; this.next(); return this.render(); } }
    if (c.ms && c.ms !== Infinity && c.t >= c.ms) { this.f = frames[i]; this.next(); return this.render(); }
    this.f = frames[i]; this.render();
  }
  still(n) { this.f = ANIM[this.kind][n || REST[this.kind]][0][0]; this.drawn = ''; this.render(); }
  render() {
    const L = this.look, S = SPR[L.kind], f = this.f, key = f + INK + (this.st ? 1 : 0) + L.wear + L.hp;
    if (!this.st || this.drawn === key) return; this.drawn = key;
    const x = this.ctx; x.clearRect(0, 0, this.cv.width, this.cv.height);
    x.drawImage(this.st, f * S.w, 0, S.w, S.h, 2, PAD, S.w, S.h);
    if (L.kind === 'cat' && NOWEAR.has(f)) return;
    [L.wear, L.hp && 'headphones'].forEach(w => WEAR[w] && this.wear(WEAR[w], L, S, f));
  }
  wear(W, L, S, f) { // one thing to wear, placed from this frame's head anchor
    const x = this.ctx, big = L.kind === 'kitten', front = !big && FRONT.has(f);
    const [hx, hy, fx] = big ? S.anchor[f] : S.anchor[L.coat][f];
    let rows = front && W.front ? W.front : big ? W.big : W.small, X, Y;
    if (W.at === 'top') { X = Math.round(hx - rows[0].length / 2) + ((W.dx || [0, 0])[big ? 0 : 1] * (front ? 0 : 1)); Y = hy + W.sink[big ? 0 : 1] - rows.length; }
    else if (front) { X = Math.round(hx - rows[0].length / 2); Y = hy + 3; }
    else { X = fx - rows[0].length + (big ? 0 : 1); Y = hy + (big ? 4 : 3); }
    x.fillStyle = COLOURS[L.tint] || INK;
    rows.forEach((r, j) => { for (const m of r.matchAll(/#+/g)) x.fillRect(2 + X + m.index, PAD + Y + j, m[0].length, 1); });
  }
}

let cats = [], myName = MYCAT.name;
// Cats wander the whole page: they walk along a surface, sit, then hop to another one.
// A surface is a function returning {l, r, y} in screen px (y = where the feet go).
const box = el => { if (!el || !el.isConnected) return null; const r = el.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight ? { l: r.left, r: r.right, y: r.top } : null; };
// the ticker's top edge; while it waits for the shelves (body.tkwait) the cats stand on the bottom of the screen instead (above the safe area)
const tickTop = () => { const r = document.querySelector('.ticker').getBoundingClientRect(); return document.body.classList.contains('tkwait') ? r.top + 26 : r.top; };
const SURF = {
  // mobile: just above the buttons. desktop: on the buttons' baseline (the bags reach down too far to stand above them)
  // shelves: on the buttons' baseline too, between the two corner buttons, in front of the shelves that run down behind them
  // shelves: on the ticker, the same ground as the other people's see-through cats (room.js), between the corner buttons
  floor: () => { const c = $('controls'), r = c.getBoundingClientRect(), row = (c.querySelector('.crow') || c).getBoundingClientRect(), t = document.body.classList.contains('ontable');
    return { l: 6, r: innerWidth - 6, y: t ? tickTop() : isDesk() ? row.bottom : r.top - 4, front: t }; },
  card: () => box($('card')),
  search: () => box(document.querySelector('.search')),
  ticker: () => document.body.classList.contains('tkwait') ? null : box(document.querySelector('.ticker')),
  menu: () => box(document.querySelector('.w.on')),
};
// how often your cat jumps: after a sit it strolls this share of the time, otherwise hops to another surface
const HOP_STROLL = .5; // share of walks vs jumps where there's room to walk (Remon, Dec 2026: .75 = too much walking along the bottom)
// not the menu word: the cat + its name tag covered it
const WEIGHTS = [['floor', 4], ['card', 3], ['bag', 3], ['search', 1], ['ticker', 1]];
// keep the cat off anything tappable: x-ranges on surface s where a cat (w x h) would cover a button/link
const TAP = 'button:not(.cat), a, input, .lab, .panel, #card, .sitem';
// pad: the gap kept from a button. Landing + strolling keep a wider one (ROOM) where there's space than the sitting check (4).
// On a shelf the gaps between play buttons are too tight for that, so there the check ignores the bags sliding under her instead
const ROOM = 14;
function freeSpots(s, w, h, pad = 4) {
  const top = s.y - h - 8, bot = s.y - 1, cuts = [];
  document.querySelectorAll(TAP).forEach(el => {
    if (el.closest('.sheet:not(.on), .pop:not(.on), .coffee:not(.on)')) return;
    if (s.shelf && el.closest('.sitem') && !el.classList.contains('splay')) return; // on a shelf the cat stands in front of the bags (not on a play button)
    if (s.front && el.closest('#table')) return; // on the floor of the shelves page: in front of the shelves fading out behind the buttons
    const r = el.getBoundingClientRect(), dx = s.shelf ? (sagS.get(el.closest('.swrap')) || {}).s || 0 : 0; // where a play button is before the bags slid under her
    if (r.width && r.height && r.bottom > top && r.top < bot && r.right - dx > s.l && r.left - dx < s.r) cuts.push([r.left - dx - pad, r.right - dx + pad]);
  });
  cuts.sort((a, b) => a[0] - b[0]);
  const free = []; let x = s.l;
  for (const [a, b] of cuts) { if (a - x >= w) free.push([x, a - w]); x = Math.max(x, b); }
  if (s.r - x >= w) free.push([x, s.r - w]);
  return free; // each [minX, maxX] for the cat's left edge
}
const fxOf = (s, w, x) => (x - s.l) / Math.max(1, s.r - s.l - w);
// a free fx on s (near `want`), or null if the whole surface is covered
function safeFx(s, w, h, want, pad) {
  const free = freeSpots(s, w, h, pad); if (!free.length) return null;
  const x = s.l + want * Math.max(0, s.r - s.l - w); let best = null, bd = Infinity;
  for (const [a, b] of free) { const c = Math.min(b, Math.max(a, x)), d = Math.abs(c - x); if (d < bd) { bd = d; best = c; } }
  return fxOf(s, w, best);
}
// the glass shelves (all): your cat can stand on the top edge of one. It moves with the shelf as you scroll and
// jumps down once that shelf scrolls out of the shelves area. It stands in front of the bags (they don't count as "under" it)
function shelfSurf(g) {
  const f = () => {
    if (!g.isConnected || !document.body.classList.contains('ontable')) return null;
    const r = plankBox(g), t = $('table').getBoundingClientRect();
    const top = document.body.classList.contains('hasintro') ? document.querySelector('.row2').getBoundingClientRect().bottom : t.top; // not behind the chips
    return r.width && r.top > top + 24 && r.bottom < $('controls').getBoundingClientRect().top - 8 ? { l: r.left + 22, r: r.right - 22, y: r.top + 1, shelf: true, sag: x => sagAt(g.parentNode, r, x) } : null;
  };
  f.g = g; return f;
}
// where the plank is before it sags (its .swrap gets tilted, so getBoundingClientRect of the plank would be the tilted box)
function plankBox(g) {
  const w = g.parentNode, s = w.offsetParent.getBoundingClientRect(), left = s.left + w.offsetLeft + g.offsetLeft, top = s.top + w.offsetTop + g.offsetTop;
  return { left, right: left + g.offsetWidth, top, bottom: top + g.offsetHeight, width: g.offsetWidth };
}
// Weight: when your cat sits towards one end of a shelf, that end goes down a little (the far end stays put; in the
// middle nothing happens) and the bags slowly slide down towards her. No bounce: it eases down, and eases back when she leaves.
// In px, not degrees, so it reads the same on every screen and even a small kitten moves it. dip = px down at the very end
const SAG = { dip: 5, slide: 7 };
const sagS = new Map(); // element -> spring state
const sagMine = () => (me.look.kind === 'kitten' ? .85 : 1) * (.8 + .2 * (SIZES[me.look.size] || 1)); // kitten S .82 · grown-up L 1.06
function sagTilt(o) { return Math.max(-1, Math.min(1, (2 * o.u - 1) * 1.5)); } // -1 = all on the left end, 1 = right end
// how far (px) the plank's top has gone down at screen x
function sagAt(w, r, x) {
  const o = sagS.get(w); if (!o) return 0;
  const t = sagTilt(o); return o.a * SAG.dip / 2 * (Math.abs(t) + t * (x - (r.left + r.right) / 2) / (r.width / 2));
}
const SAG_OFF = matchMedia('(prefers-reduced-motion: reduce)');
function sagTick(dt) {
  const on = SAG_OFF.matches || me.hop || !me.heavy || roomOn() || galOn() ? null : me.surf.g ? me.surf.g.parentNode : null; // only heavy landings (randomSurface)
  if (on && !sagS.has(on)) sagS.set(on, { a: 0, v: 0, u: .5, s: 0, sv: 0 });
  const t = dt / 1000;
  for (const [el, o] of sagS) {
    const here = el === on;
    if (here) { const r = plankBox(el.querySelector('.glass')); o.u = Math.max(0, Math.min(1, (me.x + me.w / 2 - r.left) / r.width)); }
    // critically damped springs (no overshoot): the plank in about half a second, the bags slower, as if they slid
    o.v += (50 * ((here ? sagMine() : 0) - o.a) - 14 * o.v) * t; o.a += o.v * t;
    o.sv += (10 * (o.a * sagTilt(o) * SAG.slide - o.s) - 6.4 * o.sv) * t; o.s += o.sv * t;
    if (!el.isConnected || (!here && Math.abs(o.a) + Math.abs(o.v) + Math.abs(o.s) + Math.abs(o.sv) < .002)) {
      el.style.translate = el.style.rotate = ''; el.style.removeProperty('--sl'); sagS.delete(el); continue;
    }
    const half = el.querySelector('.glass').offsetWidth / 2, d = o.a * SAG.dip / 2 * sagTilt(o); // her end goes down 2d, the far end stays
    el.style.translate = `0 ${Math.abs(d).toFixed(2)}px`;
    el.style.rotate = `${(Math.atan(d / half) * 180 / Math.PI).toFixed(3)}deg`;
    el.style.setProperty('--sl', o.s.toFixed(2) + 'px');
  }
}
function shelfSpot() {
  const gs = [...document.querySelectorAll('#table .glass')].filter(g => shelfSurf(g)());
  return gs.length ? [shelfSurf(gs[Math.floor(Math.random() * gs.length)]), Math.random()] : [SURF.floor, Math.random()];
}
function frontBag() { const p = cols[nearest()] && cols[nearest()].querySelector('.panel'); return [() => box(p), .2 + Math.random() * .6]; }
// where to jump next: only places she can really land on (on screen, a free spot, not where she is now), picked by weight.
// On the shelves every shelf in view is its own option, so she goes up there most. null = nowhere to go, she strolls instead
const HOP_SHELF = 2; // weight of each shelf in view (the shelves page)
function randomSurface(cur) {
  const opts = [], table = document.body.classList.contains('ontable');
  const add = (f, w) => { const t = f(); if (!t || (cur && (f === cur || (f.g && f.g === cur.g)))) return; // (a fresh shelfSurf(g) is a new function)
    const fx = safeFx(t, me.w, me.el.offsetHeight, Math.random(), ROOM) ?? safeFx(t, me.w, me.el.offsetHeight, Math.random()); if (fx != null) opts.push([f, fx, w]); };
  for (const [k, w] of WEIGHTS) {
    if (k !== 'bag') add(SURF[k], k === 'floor' && table ? 1.5 : w); // the shelves page: back down to the bottom less often
    else if (table) document.querySelectorAll('#table .glass').forEach(g => add(shelfSurf(g), HOP_SHELF));
    else add(frontBag()[0], w);
  }
  let n = Math.random() * opts.reduce((a, o) => a + o[2], 0);
  const o = opts.find(o => (n -= o[2]) <= 0); if (!o) return null;
  // a heavy jump onto a shelf: she lands as near an end as she can, so the shelf tips (sagTick).
  // All of them except every SAG_SKIP-th one (a light landing in the middle, nothing moves)
  if (o[0].g && ++sagHops % SAG_SKIP) {
    const t = o[0](), w = me.w, uOf = fx => (fx * Math.max(0, t.r - t.l - w) + w / 2 + 22) / (t.r - t.l + 44);
    const ends = [0, 1].map(e => safeFx(t, w, me.el.offsetHeight, e)).filter(f => f != null);
    if (ends.length) return [o[0], ends.sort((a, b) => Math.abs(uOf(b) - .5) - Math.abs(uOf(a) - .5))[0], 0, true];
  }
  return o;
}
const SAG_SKIP = 5; let sagHops = 0;
// stepping stones: on a jump of more than STEP_DY px up or down, STEP_P of the time she touches down on something on the
// way for a moment (120 ms) and pushes off again: a shelf, a bag's play button, a shelf name, a bottom button.
// Just a touch, she never sits on a button
const STEP_DY = 150, STEP_P = .5;
function stepOn(c, to) {
  const x0 = c.x + c.w / 2, y0 = c.y, x1 = to.x + c.w / 2, y1 = to.y, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, w = c.w;
  const lo = Math.min(y0, y1) + 50, hi = Math.max(y0, y1) - 50, xl = Math.min(x0, x1) - 80, xr = Math.max(x0, x1) + 80;
  let best = null, bs = Infinity;
  const add = (surf, cx) => { const t = surf(); if (!t || t.y < lo || t.y > hi) return; const x = Math.max(t.l + w / 2, Math.min(t.r - w / 2, cx ?? (t.l + t.r) / 2));
    if (x < xl || x > xr || x - w / 2 < 0 || x + w / 2 > innerWidth) return; const sc = Math.abs(t.y - my) + .5 * Math.abs(x - mx); if (sc < bs) { bs = sc; best = { surf, x }; } };
  if (document.body.classList.contains('ontable')) document.querySelectorAll('#table .glass').forEach(g => add(shelfSurf(g), mx));
  document.querySelectorAll('#table .splay, #table .sname, #controls button').forEach(el => { // its top, the cat centred on it
    const f = () => { const b = box(el); return b && { l: (b.l + b.r) / 2 - w / 2, r: (b.l + b.r) / 2 + w / 2, y: b.y }; }; add(f); });
  if (!best) return null;
  const t = best.surf(); return { surf: best.surf, fx: fxOf(t, w, best.x - w / 2) };
}
// ---- her window: Berlin's weather right now, in pixel art at the cats' pixel size (3 screen px per pixel) ----
// From Open-Meteo (free, no key; only Kreuzberg's fixed spot is sent, nothing about the visitor). Kept 30 min in localStorage.
// No answer = a clear sky, day or night by the clock (7:00 to 19:00).
const WX_URL = 'https://api.open-meteo.com/v1/forecast?latitude=52.499&longitude=13.403&current=weather_code,is_day,temperature_2m&timezone=Europe%2FBerlin', WX_MS = 30 * 60e3;
let WX = (() => { try { const w = JSON.parse(localStorage.getItem('wx')); return w && Date.now() - w.t < WX_MS ? w : null; } catch (e) { return null; } })();
const wxKind = c => c >= 95 ? 'thunder' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : c >= 51 && c <= 82 ? 'rain'
  : c === 45 || c === 48 ? 'fog' : c === 3 ? 'cloudy' : c === 2 ? 'partly' : 'clear';
const wxNow = () => { const h = new Date().getHours(); return WX ? { kind: wxKind(WX.code), night: !WX.day, temp: WX.temp } : { kind: 'clear', night: h < 7 || h >= 19, temp: null }; };
const wetOut = () => ['rain', 'snow', 'thunder'].includes(wxNow().kind);
const WX_WORDS = { clear: 'clear sky', partly: 'a few clouds', cloudy: 'cloudy', rain: 'raining', thunder: 'thunderstorm', snow: 'snowing', fog: 'foggy' };
const wxLabel = () => { const w = wxNow(); return `${w.kind === 'clear' && w.night ? 'clear night' : WX_WORDS[w.kind]} in kreuzberg${w.temp != null ? ', ' + w.temp + '°' : ''}`; };
const fetchWx = () => WX && Date.now() - WX.t < WX_MS ? Promise.resolve(false) : fetch(WX_URL).then(r => r.json()).then(d => { const c = d.current;
  WX = { t: Date.now(), code: c.weather_code, day: c.is_day, temp: Math.round(c.temperature_2m) }; localStorage.setItem('wx', JSON.stringify(WX)); return true; }).catch(() => false);
// the drawing: canvas w x h, glass from x0..x1 / y0..y1 (exclusive), a 2 px frame, a cross in the middle, the sill from row `sill` (her feet go there)
const WIN = { w: 36, h: 32, x0: 3, x1: 33, y0: 2, y1: 27, sill: 27 };
const SKY = { clear: ['#6fbcf0', '#c4e8fb'], partly: ['#86c6ef', '#cfe9f7'], cloudy: ['#97a3af', '#c6ced6'], rain: ['#5f6b78', '#8995a1'],
  thunder: ['#3f4755', '#5c6575'], snow: ['#a9b4bf', '#dde3e8'], fog: ['#bcc2c6', '#e0e3e5'] };
const SKY_N = { clear: ['#0e1236', '#2a336f'], partly: ['#12173a', '#2b3366'], cloudy: ['#1a1f2d', '#2f3646'], rain: ['#161b26', '#2a303e'],
  thunder: ['#0f121a', '#232937'], snow: ['#252b39', '#3e4656'], fog: ['#262b33', '#3c424b'] };
// the view: Kreuzberg roofs with chimneys, and the TV tower in the right pane. [x, top row] per column
const ROOFS = [[3, 21], [4, 21], [5, 19], [6, 21], [7, 21], [8, 23], [9, 23], [10, 22], [11, 22], [12, 23], [13, 20], [14, 20], [15, 20], [16, 20],
  [19, 22], [20, 22], [21, 22], [22, 24], [23, 24], [24, 24], [25, 24], [26, 22], [27, 23], [28, 23], [29, 23], [30, 21], [31, 21], [32, 21]];
const LIT = [[4, 23], [6, 25], [11, 24], [14, 22], [15, 25], [20, 24], [24, 25], [31, 23]]; // lit windows at night
const mixHex = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const win = { t: 0, acc: 0, parts: [], glass: [], pile: [], clouds: [], bird: null, birdIn: 6000, flash: 0, boltIn: 5000, bolt: null, tw: 0 };
function winStart() { // (re)set the moving bits for the weather we have
  const w = wxNow(), R = (a, b) => a + Math.random() * (b - a), { x0, x1, y0, y1 } = WIN;
  win.w = w; win.parts = []; win.glass = []; win.pile = Array(WIN.w).fill(0); win.flash = 0; win.bolt = null;
  if (w.kind === 'rain' || w.kind === 'thunder') { for (let i = 0; i < 22; i++) win.parts.push({ x: R(x0, x1 + 8), y: R(y0, y1), v: R(34, 46) });
    for (let i = 0; i < 3; i++) win.glass.push({ x: Math.floor(R(x0 + 1, x1 - 1)), y: R(y0, y1), v: R(1.5, 4) }); }
  if (w.kind === 'snow') for (let i = 0; i < 26; i++) win.parts.push({ x: R(x0, x1), y: R(y0, y1), v: R(4, 8), ph: R(0, 6) });
  const n = { partly: 2, cloudy: 4, rain: 3, thunder: 3, snow: 2, fog: 0, clear: 0 }[w.kind];
  win.clouds = Array.from({ length: n }, (_, i) => ({ x: x0 + i * (x1 - x0) / n + R(-3, 3), y: w.kind === 'partly' ? R(4, 10) : R(3, 9), w: Math.round(R(7, 11)), v: R(.8, 1.6) }));
  winDraw();
}
function winTick(dt) { // runs with the preview cat; draws at 12 fps so it moves like pixel art
  if (!$('wincv') || SAG_OFF.matches) return; win.t += dt; win.acc += dt; if (win.acc < 83) return; const s = win.acc / 1000; win.acc = 0;
  const { kind, night } = win.w, { x0, x1, y0, y1 } = WIN;
  win.parts.forEach(p => { if (kind === 'snow') { p.y += p.v * s; p.x += Math.sin(win.t / 700 + p.ph) * .12;
      const c = Math.round(p.x); if (p.y >= y1 - 1 - Math.floor(win.pile[c] || 0)) { if (c >= x0 && c < x1) win.pile[c] = Math.min(3, (win.pile[c] || 0) + .2); p.y = y0 - 1; p.x = x0 + Math.random() * (x1 - x0); } }
    else { p.y += p.v * s; p.x -= p.v * s * .3; if (p.y > y1) { p.y = y0 - 2; p.x = x0 + Math.random() * (x1 - x0 + 8); } } });
  win.glass.forEach(g => { g.y += g.v * s; if (g.y > y1) { g.y = y0; g.x = Math.floor(x0 + 1 + Math.random() * (x1 - x0 - 2)); } });
  win.clouds.forEach(c => { c.x += c.v * s; if (c.x > x1) c.x = x0 - c.w; });
  if (kind === 'clear' && !night && !win.bird && (win.birdIn -= s * 1000) <= 0) win.bird = { x: x0 - 3, y: 4 + Math.floor(Math.random() * 6) };
  if (win.bird && (win.bird.x += 7 * s) > x1) { win.bird = null; win.birdIn = 8000 + Math.random() * 9000; }
  if (kind === 'thunder') { win.flash = Math.max(0, win.flash - s * 1000);
    if ((win.boltIn -= s * 1000) <= 0) { win.boltIn = 4500 + Math.random() * 5000; win.flash = 260; win.bolt = 6 + Math.floor(Math.random() * 22);
      if (preview && preview.el.isConnected) { preview.el.classList.remove('poke'); void preview.el.offsetWidth; preview.el.classList.add('poke'); } } } // she jumps a little
  winDraw();
}
function winDraw() {
  const cv = $('wincv'); if (!cv) return; const x = cv.getContext('2d'), { w: W, h: H, x0, x1, y0, y1, sill } = WIN, { kind, night } = win.w;
  const px = (a, b, c, al = 1) => { x.globalAlpha = al; x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), 1, 1); }, rect = (a, b, w, h, c, al = 1) => { x.globalAlpha = al; x.fillStyle = c; x.fillRect(a, b, w, h); };
  x.clearRect(0, 0, W, H); x.save(); x.beginPath(); x.rect(x0, y0, x1 - x0, y1 - y0); x.clip();
  const [top, bot] = (night ? SKY_N : SKY)[kind];
  for (let b = 0; b < 5; b++) rect(x0, y0 + b * 5, x1 - x0, 5, mixHex(top, bot, b / 4)); // the sky in 5 bands
  const skyAt = r => mixHex(top, bot, Math.min(4, Math.max(0, Math.floor((r - y0) / 5))) / 4);
  const disc = (cx, cy, c) => [1, 2, 3, 3, 3, 2, 1].forEach((h, i) => rect(cx - h, cy - 3 + i, 2 * h + 1, 1, typeof c === 'function' ? c(cy - 3 + i) : c));
  if (kind === 'clear' || kind === 'partly') {
    if (night) { [[6, 4], [12, 9], [4, 11], [21, 10], [30, 4], [14, 3], [27, 11], [9, 16], [31, 9]].forEach(([a, b], i) =>
        px(a, b, '#ffffff', SAG_OFF.matches ? .8 : .45 + .55 * Math.abs(Math.sin(win.t / 900 + i * 1.7)))); // stars twinkle one by one
      disc(23, 6, '#f3edcd'); disc(25, 5, skyAt); } // crescent moon: a disc, cut by the sky
    else { const sx = 9, sy = 7; disc(sx, sy, '#ffd23e'); px(sx - 1, sy - 1, '#fff3b0');
      const r = Math.floor(win.t / 600) % 2 ? [[0, -5], [0, 5], [-5, 0], [5, 0]] : [[-4, -4], [4, -4], [-4, 4], [4, 4]]; r.forEach(([a, b]) => px(sx + a, sy + b, '#ffd23e', .9)); } // shimmer
  }
  if (win.bird) { const f = Math.floor(win.t / 200) % 2, { x: bx, y: by } = win.bird; px(bx, by + f, '#2b2b2b'); px(bx + 1, by + 1 - f, '#2b2b2b'); px(bx + 2, by + f, '#2b2b2b'); }
  const cc = night ? (kind === 'partly' ? '#3c4570' : '#3a4152') : { partly: '#ffffff', cloudy: '#e8ecef', rain: '#7c8691', thunder: '#5d6573', snow: '#eef1f3' }[kind];
  win.clouds.forEach(c => { const a = Math.round(c.x), b = Math.round(c.y), w = c.w; rect(a, b + 1, w, 2, cc); rect(a + 2, b, w - 4, 1, cc); rect(a + Math.floor(w / 3), b - 1, Math.ceil(w / 3), 1, cc); });
  if (win.bolt != null && win.flash > 120) [[0, 0], [0, 1], [-1, 2], [-1, 3], [0, 4], [1, 5], [0, 6], [0, 7], [-1, 8]].forEach(([a, b]) => px(win.bolt + a, 4 + b, '#fff7c2'));
  // the roofs and the TV tower, a bit darker than the sky
  const sil = night ? '#080a14' : mixHex(bot, '#1d2430', kind === 'fog' ? .25 : .5);
  ROOFS.forEach(([a, t]) => rect(a, t, 1, y1 - t, sil));
  rect(29, 15, 1, y1 - 15, sil); rect(28, 18, 3, 3, sil); rect(27, 19, 5, 1, sil); // Fernsehturm
  if (night) { LIT.forEach(([a, b]) => px(a, b, '#ffcf5a')); px(29, 15, '#ff5a4a', .5 + .5 * Math.sin(win.t / 500)); } // lit windows, the red light on top
  if (kind === 'snow') win.pile.forEach((v, c) => v >= 1 && rect(c, y1 - Math.floor(v), 1, Math.floor(v), '#ffffff'));
  win.parts.forEach(p => kind === 'snow' ? px(p.x, p.y, '#ffffff', .95) : (px(p.x, p.y, night ? '#7d9cd0' : '#d6e8fa', .85), px(p.x + .3, p.y + 1, night ? '#7d9cd0' : '#d6e8fa', .6)));
  if (kind === 'fog') { const fc = night ? '#5a6068' : '#f2f4f5'; rect(x0, y0, x1 - x0, y1 - y0, fc, .25); // haze over everything, then soft drifting banks
    for (let b = 0; b < 3; b++) { const yb = 6 + b * 7, sh = Math.round(Math.sin(win.t / 3000 + b * 2) * 4);
      for (let c = x0; c < x1; c++) { const e = (c - x0 + sh + b * 5) % 14; rect(c, yb + (e < 7 ? 0 : 1), 1, 2, fc, .45); if ((c + b) % 3 === 0) px(c, yb - 1 + (e < 7 ? 0 : 1), fc, .3); } } }
  win.glass.forEach(g => { px(g.x, g.y, '#ffffff', .45); px(g.x, g.y - 1, '#ffffff', .2); px(g.x, g.y - 2, '#ffffff', .1); }); // drops running down the glass
  if (win.flash) rect(x0, y0, x1 - x0, y1 - y0, '#eef2ff', win.flash / 260 * .7);
  x.restore();
  // the frame, the cross, the sill: in the ink colour, the sill's top edge lighter, a soft shadow under it
  const ink = getComputedStyle(cv).color;
  x.globalAlpha = .88; x.fillStyle = ink; x.fillRect(1, 0, W - 2, 2); x.fillRect(1, 0, 2, sill); x.fillRect(W - 3, 0, 2, sill); x.fillRect(17, 0, 2, sill); x.fillRect(1, 13, W - 2, 2);
  x.globalAlpha = 1; x.fillRect(0, sill, W, 3); x.globalAlpha = .35; x.fillStyle = '#ffffff'; x.fillRect(0, sill, W, 1);
  x.globalAlpha = .12; x.fillStyle = '#000'; x.fillRect(1, sill + 3, W - 2, 1); x.globalAlpha = 1;
}
// her cushion: pixel art like the window, 30 x 8. Outline in the ink colour, a soft grey fill, a lighter top, a stitched seam
function bedDraw() {
  const cv = $('bedcv'); if (!cv) return; const x = cv.getContext('2d'), ink = getComputedStyle(cv).color, r = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  x.clearRect(0, 0, 30, 8);
  [[6, 23], [3, 26], [2, 27], [1, 28], [1, 28], [1, 28], [1, 28]].forEach(([a, b], y) => r(a, y, b - a + 1, 1, y < 3 ? '#f2f1ed' : y > 5 ? '#d6d5d0' : '#e6e5e1')); // fill
  r(6, 0, 18, 1, ink); r(3, 1, 3, 1, ink); r(24, 1, 3, 1, ink); r(2, 2, 1, 1, ink); r(27, 2, 1, 1, ink); // outline: top curve
  r(1, 3, 1, 4, ink); r(28, 3, 1, 4, ink); r(1, 7, 28, 1, ink); // sides + bottom
  for (let c = 5; c < 25; c += 3) r(c, 3, 2, 1, '#b5b4ae'); // the seam
}
const sheetOn = () => $('sheet').classList.contains('on');
const roomFloor = () => { const el = $('room'); if (!el || !roomOn()) return null; const r = el.getBoundingClientRect(); return r.width ? { l: r.left + 4, r: r.right - 4, y: r.bottom - 2 } : null; };
const stageFloor = () => { const el = $('catstage'); if (!el || !sheetOn()) return null; const r = el.getBoundingClientRect(); return r.width ? { l: r.left + 24, r: r.right - 24, y: r.bottom - 3 } : null; }; // she walks on the black line at the bottom
// her spots at home (the builder stage): the cushion (nap) and the window sill (look around). fy = where her feet go, as a part of the drawing's height
const homeSpot = (sel, fy) => () => { const st = $('catstage'), el = st && sheetOn() && st.querySelector(sel); if (!el || !preview) return null;
  const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, w = preview.w; return r.width ? { l: cx - w / 2, r: cx + w / 2, y: r.top + fy * r.height } : null; };
const stageBed = homeSpot('.hbed', 2.5 / 8), stageSill = homeSpot('.hwin', WIN.sill / WIN.h);
const sillFits = () => { const s = stageSill(), st = $('catstage'); return s && preview && s.y - preview.el.offsetHeight >= st.getBoundingClientRect().top + 2; };
const stageUnder = () => { const s = stageSill(), f = stageFloor(); return s && f ? { l: s.l, r: s.r, y: f.y } : null; }; // the floor right under the window
// where her habit takes her: nap = the cushion, look around = the sill (only if she fits under the top of the room, a big cat looks out from the floor).
// Rain, snow or thunder in Berlin: whatever her habit, she goes to the window to watch it
function homeFor(L) {
  if (wetOut()) return sillFits() ? stageSill : stageUnder;
  if (L.habit === 'nap') return stageBed;
  if (L.habit !== 'look around') return null;
  return sillFits() ? stageSill : null;
}
// opts: you (your own cat), host (a function giving the box it lives in, e.g. the back room strip) + floor, preview (the builder's stage)
class Cat {
  constructor(opts = {}) {
    const { you, host, floor, preview } = opts; this.you = you; this.host = host; this.preview = preview;
    this.name = you ? 'you' : 'guest';
    this.el = document.createElement('button'); this.el.className = 'cat' + (you ? ' you' : '') + (preview ? ' preview' : '');
    this.look = you || preview ? { ...MYCAT } : randomLook(); this.pace = 1;
    this.sp = new Sprite(this.look); this.sp.onfx = () => this.meow();
    this.el.append(this.sp.cv); this.el.insertAdjacentHTML('beforeend', '<canvas class="meow" width="16" height="16"></canvas><span class="tag"></span>');
    this.el.querySelector('.tag').textContent = you ? MYCAT.name : this.name; this.size();
    this.el.onclick = e => { e.stopPropagation(); if (!preview) popFor(this); }; if (!host) $('street').appendChild(this.el);
    this.surf = floor || SURF.floor; this.fx = host ? Math.random() : .5; this.tfx = this.fx; this.hop = null; this.mode = '';
    this.wait = 1500 + Math.random() * 4000; this.speed = 28 + Math.random() * 24; this.x = 0; this.y = 0;
  }
  get w() { return this.el.offsetWidth; }
  async meow() { // the pack's meow lines (white), painted in the ink colour, at the mouth; 3 frames
    const im = await load('img/cats/meow.png'), c = this.el.querySelector('.meow'); if (!im) return;
    const L = this.look, S = SPR[L.kind], f = this.sp.f, [, hy, fx] = L.kind === 'kitten' ? S.anchor[f] : S.anchor[L.coat][f];
    const k = this.el.offsetWidth / this.sp.cv.width, w = 16 * k, flip = this.el.classList.contains('flip');
    let left = (2 + fx - 4) * k; if (flip) left = this.el.offsetWidth - left - w;
    Object.assign(c.style, { width: w + 'px', left: left + 'px', top: (PAD + hy - 4) * k + 'px' }); c.classList.toggle('flip', flip);
    const x = c.getContext('2d'), frame = i => { x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, 16, 16);
      if (i < 3) { x.drawImage(im, i * 16, 0, 16, 16, 0, 0, 16, 16); x.globalCompositeOperation = 'source-in'; x.fillStyle = INK; x.fillRect(0, 0, 16, 16); } };
    this.hush(); this.fxT = [0, 1, 2, 2, 3].map((i, n) => setTimeout(() => frame(i), n * 260));
  }
  hush() { (this.fxT || []).forEach(clearTimeout); const c = this.el.querySelector('.meow'); c.getContext('2d').clearRect(0, 0, 16, 16); }
  size() { const S = SPR[this.look.kind]; this.el.style.setProperty('--cw', S.w + 4); this.el.style.setProperty('--ch', S.h + PAD); this.el.style.setProperty('--cs', SIZES[this.look.size] || 1); }
  setLook(L) { // apply a look (your cat + the builder preview get MYCAT)
    const habit = this.look.habit !== L.habit || this.look.kind !== L.kind;
    this.look = { ...L, marks: [...L.marks] }; this.pace = PACES[L.pace] || 1; this.sp.setLook(this.look); this.size();
    if (habit && this.mode === 'rest') this.rest(true);
  }
  dress() { // your cat: MYCAT, plus headphones while the radio plays
    const tuned = tuneState !== 'off';
    this.name = MYCAT.name; this.setLook({ ...MYCAT, hp: tuned && MYCAT.wear !== 'headphones' });
    if (this.el.classList.contains('tuned') !== tuned) { this.el.classList.toggle('tuned', tuned); bopSync(this.el); }
    this.el.querySelector('.tag').textContent = this.name; }
  rest(soon) { // sat down: sit, wait a moment, then do its habit
    const k = this.look.kind, steps = (soon ? [] : k === 'kitten' ? [['sit', 0]] : []).concat([[REST[k], (soon ? 300 : 1200) + Math.random() * (this.preview ? 600 : 2500)]]);
    this.sp.play(steps.concat(HABITS[this.look.habit][k] || []));
  }
  setMode(m) { if (m === this.mode) return; this.mode = m; this.el.classList.toggle('run', m === 'run'); if (m !== 'rest') this.hush(); if (m === 'rest') this.rest(); else this.sp.play([[m, Infinity]]); }
  at(s, fx) { const x = s.l + fx * Math.max(0, s.r - s.l - this.w); return { x, y: s.y + (s.sag ? s.sag(x + this.w / 2) : 0) }; }
  // the builder preview, at home: a stroll on the floor, then off to her spot for her habit (cushion, window sill), then down again.
  // turn = her turn is up; without it (her habit just changed) she goes to the new spot straight away
  goHome(turn) {
    if (this.hop || !this.placed) return; const spot = homeFor(this.look);
    if (!turn) { if (spot && this.surf !== spot) { this.away = true; this.hopTo(spot, .5); } else if (!spot && this.surf !== stageFloor) this.hopTo(stageFloor, Math.random()); return; }
    if (this.surf !== stageFloor) return this.hopTo(stageFloor, Math.random());
    if (spot && (this.away = !this.away)) return this.hopTo(spot, .5);
    this.tfx = Math.random(); this.wait = 3000 + Math.random() * 4000;
  }
  hopTo(surf, fx) {
    const t = surf(); if (!t) return;
    if (!this.host) { const f = safeFx(t, this.w, this.el.offsetHeight, fx, ROOM) ?? safeFx(t, this.w, this.el.offsetHeight, fx); if (f == null) return surf !== SURF.floor && this.hopTo(SURF.floor, Math.random()); fx = f; }
    if (surf !== this.surf) this.heavy = false; // set again by the caller for a heavy jump onto a shelf
    const to = this.at(t, fx), dist = Math.hypot(to.x - this.x, to.y - this.y);
    this.hop = { x0: this.x, y0: this.y, surf, fx, t: 0, dur: 450 + Math.min(900, dist * 1.1) };
    // a big jump: half the time she pushes off something on the way (a shelf, a play button, a button), like a real cat
    const st = !this.host && Math.abs(to.y - this.y) > STEP_DY && Math.random() < STEP_P && stepOn(this, to);
    if (st) { const p = this.at(st.surf(), st.fx); this.hop = { x0: this.x, y0: this.y, surf: st.surf, fx: st.fx, t: 0, dur: 300 + Math.min(500, Math.hypot(p.x - this.x, p.y - this.y) * .9), then: { surf, fx } }; }
    this.setMode('run'); this.el.classList.toggle('flip', (st ? this.at(st.surf(), st.fx) : to).x < this.x);
  }
  tick(dt) {
    if (this.paused) { this.sp.step(dt); return; }
    if (this.hop) {
      const h = this.hop, t = h.surf(); if (!t) { this.hop = null; this.surf = SURF.floor; return; }
      if (h.pause != null) { // touched down on a stepping stone: a quick push off, then the second jump
        const p = this.at(t, h.fx); this.x = p.x; this.y = p.y;
        if ((h.pause -= dt) <= 0) { const n = h.then, nt = n.surf(); if (!nt) { this.hop = null; this.surf = SURF.floor; return; }
          const q = this.at(nt, n.fx); this.hop = { x0: this.x, y0: this.y, surf: n.surf, fx: n.fx, t: 0, dur: 300 + Math.min(500, Math.hypot(q.x - this.x, q.y - this.y) * .9) };
          this.el.classList.toggle('flip', q.x < this.x); }
        this.sp.step(dt); return this.draw();
      }
      h.t += dt; const k = Math.min(1, h.t / h.dur), to = this.at(t, h.fx), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const arc = Math.max(36, Math.abs(to.y - h.y0) * .35) * 4 * k * (1 - k);
      this.x = h.x0 + (to.x - h.x0) * e; this.y = h.y0 + (to.y - h.y0) * e - arc;
      if (k >= 1 && h.then) { this.hop = { surf: h.surf, fx: h.fx, pause: 120, then: h.then }; }
      else if (k >= 1) { this.hop = null; this.surf = h.surf; this.fx = this.tfx = h.fx; this.check = 0; this.wait = 4000 + Math.random() * 5000;
        if (this.preview && h.surf !== stageFloor) this.wait = 9000 + Math.random() * 5000; } // a good long nap / look out of the window
      this.sp.step(dt); return this.draw();
    }
    const s = this.surf(); if (!s) { if (!this.host) this.hopTo(SURF.floor, Math.random()); return; } // surface left the screen: jump down
    const span = Math.max(1, s.r - s.l - this.w), d = (this.tfx - this.fx) * span;
    if (Math.abs(d) < 1) {
      this.setMode('rest'); this.wait -= dt * this.pace;
      // sitting on top of a button (it moved under us, or the layout changed)? walk/hop to a free spot
      if (!this.host && (this.check = (this.check || 0) - dt) <= 0) {
        this.check = 100; const f = safeFx(s, this.w, this.el.offsetHeight, this.fx);
        if (f == null) { this.hopTo(SURF.floor, Math.random()); return; }
        if (Math.abs(f - this.fx) * span > 1) { this.hopTo(this.surf, f); return; }
      }
      if (this.wait <= 0) {
        // stroll within the free stretch we're on, so we never cross a button: a proper walk (at least ~100 px), then a short sit.
        // No room for that (a shelf, between the play buttons) = she jumps instead
        const x = this.host ? 0 : this.at(s, this.fx).x, seg = this.host ? null : freeSpots(s, this.w, this.el.offsetHeight, s.shelf ? 4 : ROOM).find(([a, b]) => x >= a - 2 && x <= b + 2);
        const room = seg && seg[1] - seg[0] >= 80;
        if (this.host ? Math.random() < 1 : room && Math.random() < HOP_STROLL) {
          if (this.preview) this.goHome(true);
          else if (this.host) { this.tfx = Math.random(); this.wait = 4000 + Math.random() * 6000; }
          else { const far = Math.min(70, (seg[1] - seg[0]) / 2), L = x - far >= seg[0], R = x + far <= seg[1];
            const goR = L && R ? Math.random() < .5 : R, to = goR ? x + far + Math.random() * (seg[1] - x - far) : seg[0] + Math.random() * (x - far - seg[0]);
            this.tfx = fxOf(s, this.w, Math.max(x - 180, Math.min(x + 180, to))) /* at most 180 px */; this.wait = 2500 + Math.random() * 3500; } }
        else { const o = !this.host && randomSurface(this.surf); if (o) { this.hopTo(o[0], o[1]); this.heavy = !!o[3]; } else this.wait = 1500; } }
    } else { this.setMode('walk'); this.el.classList.toggle('flip', d < 0); this.fx += Math.sign(d) * Math.min(Math.abs(d), this.speed * this.pace * dt / 1000) / span; }
    const p = this.at(s, this.fx); this.x = p.x; this.y = p.y; this.placed = true; this.sp.step(dt); this.draw();
  }
  draw() { // x/y are screen px; cats in a host (back room, builder stage) are placed relative to it
    const h = this.host && this.host(), o = h ? h.getBoundingClientRect() : { left: 0, top: 0 };
    this.el.style.transform = `translate(${(this.x - o.left).toFixed(1)}px, ${(this.y - o.top - this.el.offsetHeight).toFixed(1)}px)`; }
}
function popFor(c) {
  if (c.mine) { closePop(); return openProfile(BR.me); } // your cat in the back room strip = your profile
  if (c.you) { closePop(); return catSheet(); }
  if (!c.peer) return;
  const p = $('pop'); cats.forEach(k => k.paused = false); c.paused = true;
  p.innerHTML = `<div><b>${esc(c.name)}</b><small>${c.peer.reg ? 'regular · ' : ''}${c.peer.mix ? 'listening to ' + esc(c.peer.mix) : 'here now'}</small></div>
    <button class="pill ghost" id="bean">throw a bean</button><button class="pill ghost" id="popprof">profile</button><button class="pill" id="ok">message</button>`;
  p.classList.add('on'); const r = c.el.getBoundingClientRect();
  p.style.left = Math.max(8, Math.min(innerWidth - p.offsetWidth - 8, r.left + r.width / 2 - p.offsetWidth / 2)) + 'px'; p.style.top = (r.top - p.offsetHeight - 14) + 'px';
  $('ok').onclick = e => { e.stopPropagation(); closePop(); openThread(c.peer); };
  $('bean').onclick = e => { e.stopPropagation(); closePop(); sendBoop(c.peer, 'bean'); };
  $('popprof').onclick = e => { e.stopPropagation(); closePop(); openProfile(c.peer.id, c.name); };
  p.onclick = e => e.stopPropagation();
}
function closePop() { $('pop').classList.remove('on'); cats.forEach(k => k.paused = false); }
document.addEventListener('click', closePop);
// only your cat walks the main page; everyone else hangs out in the back room
const me = new Cat({ you: true }), roomCats = []; cats.push(me); me.dress();
// your cat comes in CAT_LATE ms after the loading screen has gone (Remon, 6 Dec 2026), not straight away
const CAT_LATE = 4000; document.body.classList.add('catlate');
const catArrive = () => setTimeout(() => document.body.classList.remove('catlate'), CAT_LATE);

// new visitors: while your cat sits, now and then it meows and a bubble says it can be dressed up.
// Stops for good once the cat sheet has been opened (localStorage.catseen); at most HINT_MAX times a visit.
const HINT_MAX = 5, HINT_GAP = 22000;
(function catHint() {
  let n = 0, next = Date.now() + 5500; // first one shortly after the loading screen
  const tick = setInterval(() => {
    if (localStorage.getItem('catseen') || n >= HINT_MAX) return clearInterval(tick);
    if (Date.now() < next || document.body.classList.contains('catlate') || document.body.classList.contains('catwait') || me.mode !== 'rest' || me.paused || roomOn() || galOn() || $('sheet').classList.contains('on') || document.hidden) return;
    n++; next = Date.now() + HINT_GAP;
    const b = document.createElement('span'); b.className = 'hintb'; b.textContent = 'tap me to dress me up';
    me.el.appendChild(b);
    const r = b.getBoundingClientRect(), shift = Math.max(8 - r.left, Math.min(0, innerWidth - 8 - r.right)); // keep it on screen
    b.style.setProperty('--dx', shift + 'px'); b.style.setProperty('--tx', -shift + 'px');
    // never over a button (the coffee radio pill, a name to tap): skip this one and try again soon
    const q = b.getBoundingClientRect(), over = [...document.querySelectorAll('#controls button, .sname, #table .row2, .top')].some(x => { const o = x.getBoundingClientRect();
      return o.width && q.left < o.right && q.right > o.left && q.top < o.bottom && q.bottom > o.top; });
    if (over) { b.remove(); n--; next = Date.now() + 3000; return; }
    me.meow(); setTimeout(() => b.remove(), 4600);
  }, 500);
})();

// customize your cat (landing page button, or tap your cat). Every tap shows straight away, on the preview and on your cat.
let preview = null;
// her home on the sheet: a pixel window with Berlin's weather right now, her portrait in a Frameworks frame, a cushion, a wood floor
function catHome() {
  const f = FRAMES.walnut;
  return `<div class="hwin" role="img" aria-label="${wxLabel()}"><canvas id="wincv" width="${WIN.w}" height="${WIN.h}"></canvas></div>
    <div class="hpic" style="--fr:url('img/frames/frame-walnut.jpg');--fs:${f.slice}"><canvas id="catpic"></canvas></div>
    <canvas class="hbed" id="bedcv" width="30" height="8" aria-hidden="true"></canvas>`;
}
let afterCat = null; // set by your profile (room.js) so "done" goes back to it
function catSheet() {
  afterCat = null;
  hit('cat_sheet'); localStorage.setItem('catseen', '1'); me.el.querySelectorAll('.hintb').forEach(b => b.remove());
  const sw = (k, list) => `<div class="swatches" data-k="${k}">${Object.entries(list).map(([n, c]) => `<button data-v="${n}" aria-label="${n}" title="${n}" class="${n === 'auto' ? 'auto' : ''}" style="${c ? '--c:' + c : ''}"></button>`).join('')}</div>`;
  const seg = (k, list) => `<div class="seg" data-k="${k}">${list.map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('')}</div>`;
  sheet(`<div id="catsheet"><h2>Your cat</h2>
    <div class="catstage" id="catstage">${catHome()}<span class="tag" id="cattag"></span></div>
    <div class="namerow"><input class="field" id="nm" maxlength="12" placeholder="give it your name" autocomplete="off"><button class="dice" id="dice">surprise me</button></div>
    <h3>kind</h3>${seg('kind', Object.entries(KINDS))}
    <h3>coat · <span id="coatname"></span></h3><div class="coats" id="coats"></div>
    <div id="markbox"><h3>markings</h3><div class="chips" data-m>${MARKS.map(m => `<button data-mark="${m}">${m.replace('-', ' ')}</button>`).join('')}</div>
      <h3 id="markch">markings colour</h3>${sw('markc', MARKC)}</div>
    <h3>when it sits down, it likes to</h3><div class="chips" data-k="habit" id="habits"></div>
    <h3>wearing</h3><div class="tiles" data-k="wear">${Object.keys(WEAR).map(w => `<button data-v="${w}"${(WEAR[w] || {}).regular ? ' data-lock' : ''}><canvas></canvas><span>${w}</span></button>`).join('')}</div>
    <h3 id="tinth">wear colour</h3>${sw('tint', COLOURS)}
    <div class="two"><div><h3>size</h3>${seg('size', [['s', 'S'], ['m', 'M'], ['l', 'L']])}</div><div><h3>walk</h3>${seg('pace', [['lazy', 'lazy'], ['normal', 'normal'], ['zoomy', 'zoomy']])}</div></div>
    <h3>page</h3><div class="seg themeseg" id="theme">${[['light', 'light'], ['dark', 'dark']].map(([v, l]) => `<button data-t="${v}">${l}</button>`).join('')}</div>
    <div class="catdone"><button class="add" id="catok">done</button></div>${legalLine()}</div>`);
  const themeOn = () => $('theme').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.t === (localStorage.getItem('theme') === 'dark' ? 'dark' : 'light')));
  $('theme').querySelectorAll('button').forEach(b => b.onclick = () => { localStorage.setItem('theme', b.dataset.t); hit('theme', { theme: b.dataset.t }); applyTheme(); themeOn(); });
  themeOn();
  const box = $('catsheet');
  preview = new Cat({ preview: true, host: () => $('catstage'), floor: stageFloor }); $('catstage').prepend(preview.el);
  bedDraw(); winStart(); fetchWx().then(fresh => { if (!fresh || !$('wincv')) return; winStart(); $('wincv').parentNode.setAttribute('aria-label', wxLabel()); preview.goHome(); }); // rain = she goes to the window
  const pic = new Sprite(MYCAT, $('catpic')), sb = box.closest('.sheetbox');
  // the room stays at the top while you scroll the options; a small shadow once it's pinned
  sb.onscroll = () => $('catstage') && $('catstage').classList.toggle('stuck', $('catstage').getBoundingClientRect().top <= sb.getBoundingClientRect().top + 1);
  // every pick: she gives a little hop, so you see it changed
  const nudge = () => { preview.el.classList.remove('poke'); void preview.el.offsetWidth; preview.el.classList.add('poke'); };
  let built = ''; // which kind the coat tiles + habit chips are made for
  const thumbs = []; // [sprite, look-overrides] so tiles redraw with the current look
  const tap = el => el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
    if ('lock' in b.dataset && !isRegular()) return toast(`regulars only · check in at the counter ${REGULAR_AT} times`);
    MYCAT[b.parentNode.dataset.k] = b.dataset.v; show(); nudge(); if (b.parentNode.dataset.k === 'habit' || b.parentNode.dataset.k === 'size') preview.goHome(); });
  const show = () => {
    fixLook(MYCAT); localStorage.setItem('mycat', JSON.stringify(MYCAT)); myName = MYCAT.name; me.dress(); preview.setLook(MYCAT);
    if (built !== MYCAT.kind) { built = MYCAT.kind; thumbs.length = 0;
      $('coats').innerHTML = COATS[built].map(c => `<button data-v="${c}" title="${coatName(built, c)}"><canvas></canvas></button>`).join(''); $('coats').dataset.k = 'coat';
      $('habits').innerHTML = habitsFor(built).map(h => `<button data-v="${h}">${h}</button>`).join('');
      tap($('coats')); tap($('habits'));
      $('coats').querySelectorAll('button').forEach(b => thumbs.push([new Sprite(MYCAT, b.querySelector('canvas')), { coat: b.dataset.v, wear: 'none' }]));
      box.querySelectorAll('.tiles button').forEach(b => thumbs.push([new Sprite(MYCAT, b.querySelector('canvas')), { wear: b.dataset.v }]));      const on = $('coats').querySelector(`[data-v="${MYCAT.coat}"]`); if (on) $('coats').scrollLeft = on.offsetLeft - 20; // show your coat
    }
    thumbs.forEach(([s, o]) => { s.setLook({ ...MYCAT, ...o }); s.still(); }); pic.setLook({ ...MYCAT }); pic.still();
    $('cattag').textContent = MYCAT.name; $('coatname').textContent = coatName(MYCAT.kind, MYCAT.coat);
    box.style.setProperty('--cs', SIZES[MYCAT.size]);
    box.querySelectorAll('[data-k] [data-v]').forEach(b => b.classList.toggle('on', MYCAT[b.parentNode.dataset.k] === b.dataset.v));
    box.querySelectorAll('[data-mark]').forEach(b => b.classList.toggle('on', MYCAT.marks.includes(b.dataset.mark)));
    box.querySelectorAll('[data-lock]').forEach(b => { b.classList.toggle('locked', !isRegular()); b.querySelector('span').textContent = isRegular() ? b.dataset.v : `${Math.min(BR.visits, REGULAR_AT)}/${REGULAR_AT} visits`; });
    $('markbox').hidden = MYCAT.kind !== 'kitten';
    const nomark = !MYCAT.marks.length; $('markch').classList.toggle('off', nomark); box.querySelector('[data-k=markc]').classList.toggle('off', nomark);
    const plain = MYCAT.wear === 'none'; $('tinth').classList.toggle('off', plain); box.querySelector('[data-k=tint]').classList.toggle('off', plain);
  };
  $('nm').value = MYCAT.name === 'you' ? '' : MYCAT.name;
  $('nm').oninput = () => { MYCAT.name = $('nm').value.replace(/[<>"&]/g, '').trim().toLowerCase().slice(0, 12) || 'you'; show(); };
  box.querySelectorAll('.seg, .swatches, .tiles').forEach(tap);
  box.querySelectorAll('[data-mark]').forEach(b => b.onclick = () => { const m = b.dataset.mark;
    MYCAT.marks = MYCAT.marks.includes(m) ? MYCAT.marks.filter(x => x !== m) : [...MYCAT.marks, m]; show(); nudge(); });
  $('dice').onclick = () => { Object.assign(MYCAT, randomLook(), { name: MYCAT.name, size: pickOne(SIZES), pace: pickOne(PACES) }); show(); nudge(); };
  $('catok').onclick = () => { const f = afterCat; afterCat = null; $('sheet').classList.remove('on'); if (f) f(); }; // from your profile: back to it
  show();
}
let last = performance.now(); (function loop(t) {
  const dt = Math.min(60, t - last); last = t; inkNow(); if (!roomOn() && !galOn()) me.tick(dt); sagTick(dt);
  me.el.classList.toggle('ground', !me.hop && me.surf === SURF.floor && document.body.classList.contains('ontable')); // on the ticker: no name tag over its text
  if (roomFloor()) roomCats.forEach(c => c.tick(dt));
  if (preview && stageFloor() && preview.el.isConnected) { preview.tick(dt); winTick(dt); }
  requestAnimationFrame(loop);
})(last);

document.fonts.ready.then(() => { fitNames(); });

// ---------- start ----------
// ticker speed: ~28 px per second, whatever the text length
const tickSpeed = () => $('tick').style.setProperty('--tickdur', ($('tick').scrollWidth / 2 / 28).toFixed(0) + 's');
// extra = a line in front of the usual text (the vote leader, community.js)
function setTicker(extra) { const t = (extra ? extra + '  ·  ' : '') + TICKER; if (setTicker.t === t) return; setTicker.t = t; $('tick').textContent = t.repeat(6); tickSpeed(); }
setTicker(); document.fonts.ready.then(tickSpeed);
let rw = innerWidth; addEventListener('resize', () => { if (Math.abs(innerWidth - rw) > 40) { rw = innerWidth; build(); } else place(); });
build(); addEventListener("DOMContentLoaded", openFromHash); // after room.js etc. have loaded (the coffee page uses them)

// ---------- loading screen (#loader in index.html): Hoa's sticker cat draws itself while the page loads ----------
// stays until the page has loaded and LOADER_MS has passed since the tap on the link, at most LOADER_MAX; a tap skips it.
// INTRO_PHOTOS = 'loader' (data.js): the gallery photos flash full screen behind the cat (one every INTRO_FLASH_MS, only
// loaded ones, flash() loads them), so it stays a bit longer to show about 8. Reduced motion = one still photo
const LOADER_MS = INTRO_PHOTOS === 'loader' ? 2200 : 1000, LOADER_MAX = Math.max(4000, LOADER_MS + 1200); // 2.2 s + the 0.9 s curtain = 3.1 s (Remon, 6 Dec 2026: 3.8 too long)
(function loader() {
  const el = $('loader'); if (!el) return catArrive();
  let ready = false, shown = false, gone = false, tick;
  if (INTRO_PHOTOS === 'loader') {
    // two <img>s: the next photo is decoded in the back one, then they swap, so a change never shows a blank frame
    flash(); const F = flash, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // the black + photos + cat are a curtain (.lcur) inside the loader, so it can lift on its own while the headline stays put
    const cur = document.createElement('div'); cur.className = 'lcur'; cur.append(...el.childNodes); el.append(cur); el.classList.add('cur');
    // the headline is there from the start too (Remon, 6 Dec 2026: it appearing felt unnatural): a copy of the intro's line + rating
    // over the photos, exactly where the real one is, so when the curtain is gone nothing moves or appears
    const v = document.body.classList.contains('hasintro') && $('table').querySelector('.intro.txt');
    if (v) { const h = v.cloneNode(true); h.classList.add('lhead'); el.append(h);
      const put = () => { const r = v.getBoundingClientRect(); Object.assign(h.style, { margin: '0', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px' }); };
      put(); document.fonts.ready.then(put); addEventListener('resize', put); loader.put = put; }
    const mk = () => { const im = document.createElement('img'); im.className = 'lflash'; im.alt = ''; cur.prepend(im); return im; };
    let front = mk(), back = mk(), busy = false;
    const step = () => { if (busy || gone || !F.ready.length) return; if (calm && front.src) return clearInterval(tick);
      const src = `img/gallery/${F.ready[F.i++ % F.ready.length]}.webp`; if (front.src.endsWith(src)) return;
      busy = true; back.src = src;
      back.decode().catch(() => {}).then(() => { busy = false; if (gone) return; back.classList.add('on'); front.classList.remove('on'); [front, back] = [back, front]; }); };
    tick = setInterval(step, calm ? 100 : INTRO_FLASH_MS);
  }
  // out: the black screen lifts like a curtain (style.css), the photo fading to black on the way. It only goes up as far as
  // the black intro's bottom edge (Remon, 6 Dec 2026: less travel), then the loader fades into it (black on black, the headline
  // copy over the real one: nothing shows). No intro on screen (another page) = all the way up
  const go = () => { if (gone) return; gone = true; clearInterval(tick); if (loader.put) loader.put();
    const v = document.body.classList.contains('hasintro') && $('table').querySelector('.intro'), bot = v ? v.getBoundingClientRect().bottom : 0;
    el.style.setProperty('--lift', (bot > 40 && bot < innerHeight ? innerHeight - bot : innerHeight) + 'px');
    el.classList.add('out'); setTimeout(() => el.remove(), 900); catArrive(); };
  const check = () => ready && shown && go();
  addEventListener('load', () => { ready = true; check(); });
  if (document.readyState === 'complete') ready = true;
  setTimeout(() => { shown = true; check(); }, Math.max(0, (matchMedia('(prefers-reduced-motion: reduce)').matches ? 400 : LOADER_MS) - performance.now()));
  setTimeout(go, Math.max(0, LOADER_MAX - performance.now())); // at most LOADER_MAX from the tap on the link, not from when this script runs (slow phones)
  el.addEventListener('pointerdown', go);
})();
