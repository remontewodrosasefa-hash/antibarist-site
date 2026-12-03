// Antibarist roasters page. Reads data.js. No build step needed.
const $ = id => document.getElementById(id);
const stage = $('stage'), track = $('track');
const eur = n => n == null ? 'price tbc' : n.toFixed(2).replace('.', ',') + ' €';
const pad = n => String(n).padStart(2, '0');
const isDesk = () => innerWidth >= 900;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); // anything people typed
const PLAY = '<svg width="10" height="11" viewBox="0 0 10 11"><path d="M1 1.2v8.6c0 .6.6.9 1.1.6l6.8-4.3c.5-.3.5-.9 0-1.2L2.1.6C1.6.3 1 .6 1 1.2z" fill="currentColor"/></svg>';
const PREV = '<svg width="14" height="14" viewBox="0 0 14 14"><path d="M11 1.8v10.4L3.5 7zM1.5 1.5v11" stroke="currentColor" stroke-width="1.6" fill="currentColor" stroke-linejoin="round" stroke-linecap="round" opacity=".6"/></svg>';
const NEXT = '<svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 1.8v10.4L10.5 7zM12.5 1.5v11" stroke="currentColor" stroke-width="1.6" fill="currentColor" stroke-linejoin="round" stroke-linecap="round" opacity=".6"/></svg>';

// ---------- data helpers ----------
const roaster = id => ROASTERS.find(r => r.id === id);
const coffeesOf = id => COFFEES.filter(c => c.r === id);
function roasterSub(r) {
  const list = coffeesOf(r.id);
  if (r.id === 'beanbodega') return 'mystery pick · ' + eur(list[0].p);
  const or = [...new Set(list.map(c => c.o).filter(o => o && o !== 'Blend'))];
  return `${list.length} ${list.length > 1 ? 'coffees' : 'coffee'}` + (or.length ? ' · ' + or.join(', ').toLowerCase() : list.some(c => c.o === 'Blend') ? ' · blends' : '');
}

// ---------- state ----------
let mode = 'roasters', picked = null, cols = [], current = 0, filter = null, shown = []; // shown = roasters in the row
// 'all' chip: every roaster, in one of two views (Hoa, Dec 2026): the shelves or the swipe cards (coverflow). The switch under
// the chips picks one (remembered). Tap a lit chip again = back to the landing coverflow, no chip lit.
let allOn = false, allView = localStorage.getItem('allview') === 'flow' ? 'flow' : 'shelves';
let table = false; // = allOn and the shelves view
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
    const list = shown = ROASTERS.filter(r => !filter || coffeesOf(r.id).some(c => (c.o || '').toLowerCase() === filter))
      .sort((a, b) => allOn ? (b.id === SHELF_FIRST) - (a.id === SHELF_FIRST) : 0); // 'all': same order in both views
    items = list.map(r => {
      const cs = coffeesOf(r.id);
      const type = `<span class="n">${pad(ROASTERS.indexOf(r) + 1)}<i class="drk" data-drk="r:${r.id}"></i></span><b>${r.name}</b><ul>${cs.slice(0, 3).map(c => `<li>${c.n}</li>`).join('')}${cs.length > 3 ? `<li>+${cs.length - 3} more</li>` : ''}</ul>`;
      return { k: '', title: r.name, sub: roasterSub(r), type, open: () => pick(r) };
    });
  } else {
    const list = coffeesOf(picked.id);
    items = list.map((c, i) => ({ k: pad(i + 1) + '/' + pad(list.length), title: c.n + (c.v && c.r === 'liquiddream' ? ` (${c.v})` : ''), sub: [c.g ? c.g + ' g' : '', c.o ? c.o.toLowerCase() : 'origin tbc'].filter(Boolean).join(' · '), img: c.img || picked.img, key: [c.r, c.n, c.v || ''].join('|'), open: () => i === current ? openCoffee(i) : center(i) }));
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
// each glass is tinted with the colour most of that roaster's coffees taste like (FLAVOUR_COLOURS), grey when none
const SHELF_FIRST = 'liquiddream';
function shelfColour(r) {
  // most common flavour colour, brighter ones count a bit more (so fruit beats cocoa on a tie)
  const sat = h => { const [R, G, B] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2; return mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1)); };
  const n = {}; coffeesOf(r.id).forEach(c => (c.notes || []).forEach(note => { const x = flavourColour(note); if (x) n[x] = (n[x] || 0) + .5 + sat(x); }));
  return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || '#9A9A96';
}
function drawTable() {
  const el = $('table');
  if (!document.body.classList.contains('ontable')) { el.innerHTML = ''; return; }
  const list = [...ROASTERS].sort((a, b) => (b.id === SHELF_FIRST) - (a.id === SHELF_FIRST));
  const n = list.reduce((a, r) => a + coffeesOf(r.id).length, 0);
  const ARR = d => `<svg width="9" height="14" viewBox="0 0 9 14" fill="none"><path d="${d ? 'M2 1l6 6-6 6' : 'M7 1L1 7l6 6'}" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  el.innerHTML = `<p class="shead">${list.length} roasters · ${n} coffees</p>${list.map((r, i) => {
    const cs = coffeesOf(r.id);
    return `<section class="shelf" style="--i:${i};--glass:${shelfColour(r)}">
      <header><button class="sname" data-r="${r.id}">${r.name}<span>${ARR(1)}</span></button><i class="drk" data-drk="r:${r.id}"></i>
        <span class="scount">${cs.length} ${cs.length === 1 ? 'coffee' : 'coffees'}</span>
        <button class="sarr" data-d="-1" aria-label="scroll left">${ARR(0)}</button><button class="sarr" data-d="1" aria-label="scroll right">${ARR(1)}</button></header>
      <div class="swrap"><div class="srow">${cs.map((c, j) => `<button class="sitem" data-r="${r.id}" data-j="${j}" aria-label="${c.n}" title="${c.n}">${(img => img.includes('/cut/') ? `<span class="sbag cut" style="background-image:url('${img.replace('/cut/', '/cut/trim/')}')"></span>` : `<span class="sbag" style="background-image:url('${img}')"></span>`)(c.img || r.img)}</button>`).join('')}</div>
      <div class="glass" aria-hidden="true"><i></i><i></i></div></div>
    </section>`;
  }).join('')}`;
  el.querySelectorAll('.sname').forEach(b => b.onclick = () => pick(roaster(b.dataset.r)));
  el.querySelectorAll('.sitem').forEach(b => b.onclick = () => openCoffee(+b.dataset.j, roaster(b.dataset.r)));
  el.querySelectorAll('.sarr').forEach(b => b.onclick = () => { const row = b.closest('.shelf').querySelector('.srow'); row.classList.add('touched'); row.scrollBy({ left: +b.dataset.d * row.clientWidth * .7, behavior: 'smooth' }); });
  // arrows fade out at the ends of a row; no arrows when everything fits
  el.querySelectorAll('.srow').forEach(row => {
    const [l, rr] = row.closest('.shelf').querySelectorAll('.sarr');
    const upd = () => { const max = row.scrollWidth - row.clientWidth - 2; l.disabled = row.scrollLeft < 2; rr.disabled = row.scrollLeft > max; l.hidden = rr.hidden = max < 0; };
    row.addEventListener('scroll', upd, { passive: true }); requestAnimationFrame(upd);
    row.addEventListener('pointerdown', () => row.classList.add('touched'), { once: true });
  });
  if (drawTable.deal) { el.classList.remove('deal'); void el.offsetWidth; el.classList.add('deal'); el.scrollTop = 0; drawTable.deal = false; }
  // every row starts at its first bag (also once the slide-in is over, in case the browser moved it)
  const home = () => el.querySelectorAll('.srow:not(.touched)').forEach(r => r.scrollLeft = 0);
  home(); setTimeout(home, 1100);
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
    const n = shown.reduce((a, r) => a + coffeesOf(r.id).length, 0);
    sh.textContent = `on the shelves · ${shown.length} roasters · ${n} coffees`;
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
      // landing page (roasters) sits flat: only the fade
      p.style.transform = '';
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
  if (mode === 'coffees' && near !== current) { current = near; card(); }
  if (R && near !== tilt.near) { tilt.near = near; followRoaster(); }
}
// at most one tilt per frame, however many scroll events come in
let tiltQ = 0;
const tiltSoon = () => { if (!tiltQ) tiltQ = requestAnimationFrame(() => { tiltQ = 0; tilt(); }); };

// ---------- search row, controls, card ----------
function ui() {
  const inR = mode === 'coffees';
  $('qtxt').textContent = inR ? picked.name : '';
  origins(inR);
  $('back').hidden = !inR; // back only inside a roaster
  const DRESS = `<button class="under" id="dress"><svg width="16" height="14" viewBox="0 0 16 14" fill="none"><path d="M2 1.5l3 3h6l3-3v7.5a4.5 4.5 0 0 1-4.5 4.5h-3A4.5 4.5 0 0 1 2 9z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="6" cy="8" r="1" fill="currentColor"/><circle cx="10" cy="8" r="1" fill="currentColor"/></svg>customize your cat</button>`;
  $('controls').innerHTML = !inR && table
    ? DRESS // the names over the bags say what to tap
    : inR
    ? `<div class="crow"><button class="cb" id="pv" aria-label="previous coffee">${PREV}</button><button class="add" id="add">Reserve</button><button class="cb" id="nx" aria-label="next coffee">${NEXT}</button></div>`
    : `<div class="hint" id="hint"></div><div class="crow"><button class="cb" id="pv" aria-label="previous roaster">${PREV}</button><button class="soft" id="radioBtn"></button><button class="cb" id="nx" aria-label="next roaster">${NEXT}</button></div>${DRESS}`;
  if ($('pv')) { $('pv').onclick = () => move(-1); $('nx').onclick = () => move(1); }
  if ($('dress')) $('dress').onclick = catSheet;
  if ($('radioBtn')) $('radioBtn').onclick = () => tuneState !== 'off' ? stopRadio() : play(roasterMix(shown[nearest()]));
  radioUI();
  if ($('add')) $('add').onclick = () => reserve(coffeesOf(picked.id)[current]);
  card();
}

function card() {
  const el = $('card');
  el.hidden = mode === 'roasters'; // roasters view: no card
  if (mode === 'roasters') {
    el.innerHTML = ''; el.onclick = null;
  } else {
    const list = coffeesOf(picked.id), c = list[current]; if (!c) return;
    if ($('add')) $('add').textContent = 'Reserve · ' + eur(c.p);
    el.innerHTML = `<div class="k">${picked.name} · ${pad(current + 1)}/${pad(list.length)}</div><div class="v">${c.n}</div>
      <div class="facts">${c.v ? `<div>variety<b>${c.v}</b></div>` : ''}<div>origin<b>${c.o || 'to confirm'}</b></div><div>bag<b>${c.g ? c.g + ' g' : 'tbc'}</b></div><div>price<b>${eur(c.p)}</b></div></div>`;
    el.onclick = () => openCoffee(current);
  }
  requestAnimationFrame(place);
}

// keep cats + buttons just above the card on mobile
function place() {
  const d = isDesk(), h = $('card').offsetHeight, root = document.documentElement.style;
  const cb = (d ? 32 : h + 28) + 26; root.setProperty('--cb', `calc(${cb}px + var(--sab))`);
  const ch = $('controls').offsetHeight || 50, sb = cb + ch + (d ? 22 : 12); root.setProperty('--sb', `calc(${sb}px + var(--sab))`);
  stage.style.setProperty('--pb', (d ? 130 : sb + 40) + 'px');
  sizePanels();
}

// ---------- reserve (no online sales: leave an email, pick up + pay at the counter) ----------
function reserve(c) {
  if (!c) return;
  hit('reserve_open', { roaster: picked.name, coffee: c.n, price: c.p });
  sheet(`<h2>Reserve</h2><div class="ln"><span>${picked.name} · ${c.n}${c.g ? ' · ' + c.g + ' g' : ''}</span><span>${eur(c.p)}</span></div>
    <p class="rnote">we keep a bag for you at Frameworks Berlin. pick it up and pay at the counter. we email you when it's ready.</p>
    <form class="compose" id="rform"><input id="remail" type="email" required placeholder="your email" autocomplete="email" inputmode="email"><button class="pill" style="height:44px;border-radius:22px">reserve</button></form>`);
  $('rform').onsubmit = e => {
    e.preventDefault();
    const list = JSON.parse(localStorage.getItem('reservations') || '[]');
    list.push({ email: $('remail').value.trim(), roaster: picked.name, coffee: c.n, g: c.g, p: c.p, at: new Date().toISOString() });
    localStorage.setItem('reservations', JSON.stringify(list)); // demo only: needs a real inbox/server
    hit('reserve_submit', { roaster: picked.name, coffee: c.n, price: c.p, value: c.p, currency: 'EUR' });
    $('sheet').classList.remove('on');
    toast('reserved · we\'ll email you');
  };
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
      <div class="pic${img.includes('/cut/') ? ' cut' : ''}" style="background-image:url('${img}')"></div>
      <h3>tastes like</h3>
      <div class="notes">${c.notes ? c.notes.map(n => `<span><i style="background:${flavourColour(n) || 'currentColor'}"></i>${n}</span>`).join('') : '<span class="tbc">notes coming · ask Hoa at the counter</span>'}</div>
      <button class="tune" id="tune"></button>
      <div class="facts">${fact('origin', c.o || 'to confirm')}${fact('variety', c.v && c.v !== 'random' && c.v !== 'limited' ? c.v : '')}${fact('process', c.proc)}${fact('bag', c.g ? c.g + ' g' : 'tbc')}${fact('price', eur(c.p))}</div>
      ${roomCoffeeLine(c)}
      <button class="add" id="coffeeAdd">Reserve · ${eur(c.p)}</button>
    </div>`;
  el.cof = c; el.classList.add('on'); el.scrollTop = 0; roomCoffeeWire(c);
  $('coffeeX').onclick = e => { e.stopPropagation(); closeCoffee(); };
  el.onclick = e => { if (e.target === el) closeCoffee(); }; // tap empty space = close
  $('coffeeAdd').onclick = e => { e.stopPropagation(); reserve(c); };
  // music on? switch to this coffee's mixtape. Off? the line offers it.
  if (tuneState !== 'off' && tune.url !== mix.url) play(mix); else radioUI();
  $('tune').onclick = e => { e.stopPropagation(); tuneState !== 'off' && tune.url === mix.url ? stopRadio() : play(mix); };
}
function closeCoffee() { $('coffee').classList.remove('on'); }

// ---------- music: NTS Infinite Mixtapes that match the coffee ----------
// Nothing plays on its own: it starts on a tap. Roasters page: the mixtape that fits most of the centred roaster's
// current coffees; while you browse it follows the roaster once a card stays centred a moment (FOLLOW_MS).
// Coffee page: that coffee's mixtape. Swiping through bags doesn't switch. It keeps playing until stopped.
const audio = new Audio(); audio.preload = 'none';
let tune = null, tuneState = 'off'; // tune = { name, url, why, roaster }; tuneState: off | wait | on
const BARS = '<span class="eq"><span></span><span></span><span></span></span>', FOLLOW_MS = 1200;
const mt = (name, why) => ({ name, url: MIXTAPES[name], why });
function roasterMix(r) { // the mixtape most of its coffees get (ties: the first coffee's). Coffees without notes only count if none have notes
  const n = {}, ms = coffeesOf(r.id).map(c => mixFor(c).name), real = ms.filter(m => m !== 'field recordings');
  (real.length ? real : ms).forEach(m => n[m] = (n[m] || 0) + 1);
  const best = Object.keys(n).reduce((a, b) => n[b] > n[a] ? b : a);
  return { ...mt(best, ''), roaster: r.name };
}
function followRoaster() {
  clearTimeout(followRoaster.t);
  followRoaster.t = setTimeout(() => {
    const r = shown[nearest()]; if (mode !== 'roasters' || !r || tuneState === 'off') return;
    const m = roasterMix(r); if (m.url !== tune.url) play(m); else if (tune.roaster !== r.name) { tune.roaster = r.name; radioUI(); }
  }, FOLLOW_MS);
}
const owns = n => n + (/s$/i.test(n) ? "'" : "'s");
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
  if (b) { b.classList.toggle('wait', wait); b.innerHTML = on ? `${BARS}<span>${tune.name}</span>` : `${PLAY}<span>listen</span>`; b.setAttribute('aria-label', on ? 'stop the music' : 'play music that matches the coffee'); }
  if (hint) hint.textContent = !on ? 'listen to music that matches the coffee while you browse'
    : (tune.roaster ? `matches ${owns(tune.roaster)} current coffees` : tune.why ? `because ${tune.why}` : 'from nts radio') + withOthers();
  chip.hidden = !on || !(mode === 'coffees' || document.body.classList.contains('ontable')); chip.classList.toggle('wait', wait);
  if (on) chip.innerHTML = `${BARS}<span>${tune.name}</span>`;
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
// listening together: how many others in the back room play the same mixtape right now
function withOthers() {
  if (tuneState === 'off' || typeof BR === 'undefined') return '';
  const n = [...BR.peers.values()].filter(p => p.mix === tune.name).length;
  return n ? ` · with ${n} other${n > 1 ? 's' : ''}` : '';
}
// every bopping cat starts its bop from the same clock, so cats listening together bop in time
const bopSync = el => el.style.setProperty('--bopd', -(Date.now() % 500) + 'ms');
$('radioChip').onclick = () => stopRadio();
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCoffee(); });

// ---------- navigation ----------
function pick(r) { hit('roaster_open', { roaster: r.name }); closeCoffee(); mode = 'coffees'; picked = r; saved = r.id; build(); center(0, true); setTimeout(() => Math.random() < .3 && me.hopTo(...frontBag()), 400); }
function back() { hit('back'); mode = 'roasters'; picked = null; build(); }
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

$('back').onclick = () => { if (mode === 'coffees') back(); };
stage.addEventListener('scroll', () => { tiltSoon(); seen(); }, { passive: true });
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
function sheet(html) { $('sheetBody').innerHTML = html; $('sheet').classList.add('on'); }
$('sheetX').onclick = () => $('sheet').classList.remove('on');
$('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').classList.remove('on'); };
const PAGES = {
  roasters: () => { $('sheet').classList.remove('on'); closeGallery(); closeRoom(); if (mode === 'coffees') back(); },
  menu: () => sheet(`<h2>Menu</h2>${DRINKS.map(([h, rows]) => `<h3>${h}</h3>${rows.map(r => `<div class="ln"><span>${r[0]}</span><span>${r[1]}</span></div>`).join('')}`).join('')}<p style="margin-top:14px;color:var(--mute);font-size:12px">Please feel free to ask the barista anything.</p>`),
  events: () => (closeGallery(), closeRoom(), openEvents()), // community.js: who's going
  backroom: () => openRoom(), // room.js
  gallery: () => openGallery(), // gallery.js
};
document.querySelectorAll('[data-go]').forEach(a => a.onclick = e => {
  e.preventDefault();
  a.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
  const g = a.dataset.go; hit('menu_' + g); document.querySelectorAll('.w').forEach(w => w.classList.toggle('on', w.dataset.go === g)); PAGES[g]();
  if (g === 'roasters') document.querySelectorAll('.w').forEach(w => w.classList.toggle('on', w.dataset.go === 'roasters'));
});
// menu scrolls sideways: one gap between every word, sized so the last word (Gallery) peeks in about a third, cut off at the edge.
// faded edge = more words that way
function menuGap() {
  const el = $('words'), ws = [...el.querySelectorAll('.w')]; if (!ws.length) return;
  const vis = ws.slice(0, -1).reduce((a, w) => a + w.offsetWidth, 0), last = ws[ws.length - 1].offsetWidth;
  const gap = Math.max(14, (el.clientWidth - vis - last * .35) / (ws.length - 1));
  el.style.setProperty('--wgap', gap + 'px'); menuFade();
}
function menuFade() { const el = $('words'), max = el.scrollWidth - el.clientWidth - 2; el.classList.toggle('more-l', el.scrollLeft > 2); el.classList.toggle('more-r', el.scrollLeft < max); }
$('words').addEventListener('scroll', menuFade, { passive: true });
addEventListener('resize', menuGap); document.fonts && document.fonts.ready.then(menuGap); menuGap();
// close sheet resets the menu highlight (to Back room if that page is open under it)
new MutationObserver(() => { if (!$('sheet').classList.contains('on')) document.querySelectorAll('.w').forEach(w => w.classList.toggle('on', w.dataset.go === (roomOn() ? 'backroom' : galOn() ? 'gallery' : 'roasters'))); }).observe($('sheet'), { attributes: true });

// filter: origin chips in the search row (roasters view only)
function origins(hide) {
  const el = $('origins');
  el.hidden = hide;
  if (hide) return;
  const list = [...new Set(COFFEES.map(c => c.o).filter(o => o && o !== 'Blend'))];
  // 'all' = the table (every roaster at once); an origin = the coverflow, filtered. nothing lit = the landing coverflow
  el.innerHTML = ['all', ...list].map(o => `<button data-o="${o}" class="${(o === 'all' ? allOn : filter === o.toLowerCase()) ? 'on' : ''}">${o.toLowerCase()}</button>`).join('');
  el.querySelectorAll('button').forEach(b => b.onclick = () => {
    const all = b.dataset.o === 'all', f = all ? null : b.dataset.o.toLowerCase();
    const undo = all ? allOn : f === filter; // tapping the lit chip again = back to the landing view
    hit('filter', { origin: undo ? 'none' : b.dataset.o });
    allOn = all && !undo; filter = undo ? null : f; table = allOn && allView === 'shelves'; drawTable.deal = table; build();
    if (table) setTimeout(() => me.hopTo(...shelfSpot()), 900); // your cat jumps up onto a shelf
  });
  const on = el.querySelector('.on');
  if (on) el.scrollLeft = on.offsetLeft - el.offsetLeft - 8;
}

// the shelves / swipe switch, shown while 'all' is on
function viewSwitch() {
  const el = $('viewsw'); el.hidden = !(allOn && mode === 'roasters');
  el.querySelectorAll('button').forEach(b => {
    b.classList.toggle('on', b.dataset.v === allView);
    b.onclick = () => {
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
const inkNow = () => INK = document.body.classList.contains('coffees') && !roomOn() && !galOn() ? '#F7F7F5' : '#111';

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
const SURF = {
  // mobile: just above the buttons. desktop: on the buttons' baseline (the bags reach down too far to stand above them)
  floor: () => { const c = $('controls'), r = c.getBoundingClientRect(), row = (c.querySelector('.crow') || c).getBoundingClientRect(); return { l: 6, r: innerWidth - 6, y: isDesk() ? row.bottom : r.top - 4 }; },
  card: () => box($('card')),
  search: () => box(document.querySelector('.search')),
  ticker: () => box(document.querySelector('.ticker')),
  menu: () => box(document.querySelector('.w.on')),
};
// how often your cat jumps: after a sit it strolls this share of the time, otherwise hops to another surface
const HOP_STROLL = .7;
const WEIGHTS = [['floor', 4], ['card', 3], ['bag', 3], ['search', 1], ['ticker', 1], ['menu', 1]];
// keep the cat off anything tappable: x-ranges on surface s where a cat (w x h) would cover a button/link
const TAP = 'button:not(.cat), a, input, .lab, .panel, #card, .sitem';
function freeSpots(s, w, h) {
  const top = s.y - h - 8, bot = s.y - 1, cuts = [];
  document.querySelectorAll(TAP).forEach(el => {
    if (el.closest('.sheet:not(.on), .pop:not(.on), .coffee:not(.on)')) return;
    if (s.shelf && el.classList.contains('sitem')) return; // on a shelf the cat stands in front of the bags
    const r = el.getBoundingClientRect();
    if (r.width && r.height && r.bottom > top && r.top < bot && r.right > s.l && r.left < s.r) cuts.push([r.left - 4, r.right + 4]);
  });
  cuts.sort((a, b) => a[0] - b[0]);
  const free = []; let x = s.l;
  for (const [a, b] of cuts) { if (a - x >= w) free.push([x, a - w]); x = Math.max(x, b); }
  if (s.r - x >= w) free.push([x, s.r - w]);
  return free; // each [minX, maxX] for the cat's left edge
}
const fxOf = (s, w, x) => (x - s.l) / Math.max(1, s.r - s.l - w);
// a free fx on s (near `want`), or null if the whole surface is covered
function safeFx(s, w, h, want) {
  const free = freeSpots(s, w, h); if (!free.length) return null;
  const x = s.l + want * Math.max(0, s.r - s.l - w); let best = null, bd = Infinity;
  for (const [a, b] of free) { const c = Math.min(b, Math.max(a, x)), d = Math.abs(c - x); if (d < bd) { bd = d; best = c; } }
  return fxOf(s, w, best);
}
// the glass shelves (all): your cat can stand on the top edge of one. It moves with the shelf as you scroll and
// jumps down once that shelf scrolls out of the shelves area. It stands in front of the bags (they don't count as "under" it)
function shelfSurf(g) {
  return () => {
    if (!g.isConnected || !document.body.classList.contains('ontable')) return null;
    const r = g.getBoundingClientRect(), t = $('table').getBoundingClientRect();
    return r.width && r.top > t.top + 24 && r.bottom < t.bottom - 8 ? { l: r.left + 22, r: r.right - 22, y: r.top + 1, shelf: true } : null;
  };
}
function shelfSpot() {
  const gs = [...document.querySelectorAll('#table .glass')].filter(g => shelfSurf(g)());
  return gs.length ? [shelfSurf(gs[Math.floor(Math.random() * gs.length)]), Math.random()] : [SURF.floor, Math.random()];
}
function frontBag() { const p = cols[nearest()] && cols[nearest()].querySelector('.panel'); return [() => box(p), .2 + Math.random() * .6]; }
function randomSurface() {
  let n = Math.random() * WEIGHTS.reduce((a, w) => a + w[1], 0);
  for (const [k, w] of WEIGHTS) if ((n -= w) <= 0) return k === 'bag' ? (document.body.classList.contains('ontable') ? shelfSpot() : frontBag()) : [SURF[k], Math.random()];
  return [SURF.floor, Math.random()];
}
const sheetOn = () => $('sheet').classList.contains('on');
const roomFloor = () => { const el = $('room'); if (!el || !roomOn()) return null; const r = el.getBoundingClientRect(); return r.width ? { l: r.left + 4, r: r.right - 4, y: r.bottom - 2 } : null; };
const stageFloor = () => { const el = $('catstage'); if (!el || !sheetOn()) return null; const r = el.getBoundingClientRect(); return r.width ? { l: r.left + 24, r: r.right - 24, y: r.bottom - 26 } : null; };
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
  at(s, fx) { return { x: s.l + fx * Math.max(0, s.r - s.l - this.w), y: s.y }; }
  hopTo(surf, fx) {
    const t = surf(); if (!t) return;
    if (!this.host) { const f = safeFx(t, this.w, this.el.offsetHeight, fx); if (f == null) return surf !== SURF.floor && this.hopTo(SURF.floor, Math.random()); fx = f; }
    const to = this.at(t, fx), dist = Math.hypot(to.x - this.x, to.y - this.y);
    this.hop = { x0: this.x, y0: this.y, surf, fx, t: 0, dur: 450 + Math.min(900, dist * 1.1) };
    this.setMode('run'); this.el.classList.toggle('flip', to.x < this.x);
  }
  tick(dt) {
    if (this.paused) { this.sp.step(dt); return; }
    if (this.hop) {
      const h = this.hop, t = h.surf(); if (!t) { this.hop = null; this.surf = SURF.floor; return; }
      h.t += dt; const k = Math.min(1, h.t / h.dur), to = this.at(t, h.fx), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const arc = Math.max(36, Math.abs(to.y - h.y0) * .35) * 4 * k * (1 - k);
      this.x = h.x0 + (to.x - h.x0) * e; this.y = h.y0 + (to.y - h.y0) * e - arc;
      if (k >= 1) { this.hop = null; this.surf = h.surf; this.fx = this.tfx = h.fx; this.check = 0; this.wait = 6000 + Math.random() * 8000; }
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
        if (this.host || Math.random() < HOP_STROLL) { // stroll within the free stretch we're on, so we never cross a button
          if (this.host) this.tfx = Math.random();
          else { const x = this.at(s, this.fx).x, seg = freeSpots(s, this.w, this.el.offsetHeight).find(([a, b]) => x >= a - 2 && x <= b + 2);
            if (seg) this.tfx = fxOf(s, this.w, seg[0] + Math.random() * (seg[1] - seg[0])); }
          this.wait = (this.preview ? 3000 : 4000) + Math.random() * 6000; }
        else this.hopTo(...randomSurface()); }
    } else { this.setMode('walk'); this.el.classList.toggle('flip', d < 0); this.fx += Math.sign(d) * Math.min(Math.abs(d), this.speed * this.pace * dt / 1000) / span; }
    const p = this.at(s, this.fx); this.x = p.x; this.y = p.y; this.sp.step(dt); this.draw();
  }
  draw() { // x/y are screen px; cats in a host (back room, builder stage) are placed relative to it
    const h = this.host && this.host(), o = h ? h.getBoundingClientRect() : { left: 0, top: 0 };
    this.el.style.transform = `translate(${(this.x - o.left).toFixed(1)}px, ${(this.y - o.top - this.el.offsetHeight).toFixed(1)}px)`; }
}
function popFor(c) {
  if (c.you || c.mine) { closePop(); return catSheet(); }
  if (!c.peer) return;
  const p = $('pop'); cats.forEach(k => k.paused = false); c.paused = true;
  p.innerHTML = `<div><b>${esc(c.name)}</b><small>${c.peer.reg ? 'regular · ' : ''}${c.peer.mix ? 'listening to ' + esc(c.peer.mix) : 'here now'}</small></div>
    <button class="pill ghost" id="boop">boop</button><button class="pill ghost" id="bean">bean</button><button class="pill" id="ok">message</button>`;
  p.classList.add('on'); const r = c.el.getBoundingClientRect();
  p.style.left = Math.max(8, Math.min(innerWidth - p.offsetWidth - 8, r.left + r.width / 2 - p.offsetWidth / 2)) + 'px'; p.style.top = (r.top - p.offsetHeight - 14) + 'px';
  $('ok').onclick = e => { e.stopPropagation(); closePop(); openThread(c.peer); };
  $('boop').onclick = e => { e.stopPropagation(); closePop(); sendBoop(c.peer, 'boop'); };
  $('bean').onclick = e => { e.stopPropagation(); closePop(); sendBoop(c.peer, 'bean'); };
  p.onclick = e => e.stopPropagation();
}
function closePop() { $('pop').classList.remove('on'); cats.forEach(k => k.paused = false); }
document.addEventListener('click', closePop);
// only your cat walks the main page; everyone else hangs out in the back room
const me = new Cat({ you: true }), roomCats = []; cats.push(me); me.dress();

// new visitors: while your cat sits, now and then it meows and a bubble says it can be dressed up.
// Stops for good once the cat sheet has been opened (localStorage.catseen); at most HINT_MAX times a visit.
const HINT_MAX = 5, HINT_GAP = 22000;
(function catHint() {
  let n = 0, next = Date.now() + 5500; // first one shortly after the loading screen
  const tick = setInterval(() => {
    if (localStorage.getItem('catseen') || n >= HINT_MAX) return clearInterval(tick);
    if (Date.now() < next || me.mode !== 'rest' || me.paused || roomOn() || galOn() || $('sheet').classList.contains('on') || document.hidden) return;
    n++; next = Date.now() + HINT_GAP;
    const b = document.createElement('span'); b.className = 'hintb'; b.textContent = 'tap me to dress me up';
    me.el.appendChild(b); me.meow();
    const r = b.getBoundingClientRect(), shift = Math.max(8 - r.left, Math.min(0, innerWidth - 8 - r.right)); // keep it on screen
    b.style.setProperty('--dx', shift + 'px'); b.style.setProperty('--tx', -shift + 'px');
    setTimeout(() => b.remove(), 4600);
  }, 500);
})();

// customize your cat (landing page button, or tap your cat). Every tap shows straight away, on the preview and on your cat.
let preview = null;
function catSheet() {
  hit('cat_sheet'); localStorage.setItem('catseen', '1'); me.el.querySelectorAll('.hintb').forEach(b => b.remove());
  const sw = (k, list) => `<div class="swatches" data-k="${k}">${Object.entries(list).map(([n, c]) => `<button data-v="${n}" aria-label="${n}" title="${n}" class="${n === 'auto' ? 'auto' : ''}" style="${c ? '--c:' + c : ''}"></button>`).join('')}</div>`;
  const seg = (k, list) => `<div class="seg" data-k="${k}">${list.map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('')}</div>`;
  sheet(`<div id="catsheet"><h2>Your cat</h2>
    <div class="catstage" id="catstage"><span class="tag" id="cattag"></span></div>
    <div class="namerow"><input class="field" id="nm" maxlength="12" placeholder="give it your name" autocomplete="off"><button class="dice" id="dice">surprise me</button></div>
    <h3>kind</h3>${seg('kind', Object.entries(KINDS))}
    <h3>coat · <span id="coatname"></span></h3><div class="coats" id="coats"></div>
    <div id="markbox"><h3>markings</h3><div class="chips" data-m>${MARKS.map(m => `<button data-mark="${m}">${m.replace('-', ' ')}</button>`).join('')}</div>
      <h3 id="markch">markings colour</h3>${sw('markc', MARKC)}</div>
    <h3>when it sits down, it likes to</h3><div class="chips" data-k="habit" id="habits"></div>
    <h3>wearing</h3><div class="tiles" data-k="wear">${Object.keys(WEAR).map(w => `<button data-v="${w}"${(WEAR[w] || {}).regular ? ' data-lock' : ''}><canvas></canvas><span>${w}</span></button>`).join('')}</div>
    <h3 id="tinth">wear colour</h3>${sw('tint', COLOURS)}
    <div class="two"><div><h3>size</h3>${seg('size', [['s', 'S'], ['m', 'M'], ['l', 'L']])}</div><div><h3>walk</h3>${seg('pace', [['lazy', 'lazy'], ['normal', 'normal'], ['zoomy', 'zoomy']])}</div></div>
    <div class="catdone"><button class="add" id="catok">done</button></div></div>`);
  const box = $('catsheet');
  preview = new Cat({ preview: true, host: () => $('catstage'), floor: stageFloor }); $('catstage').prepend(preview.el);
  let built = ''; // which kind the coat tiles + habit chips are made for
  const thumbs = []; // [sprite, look-overrides] so tiles redraw with the current look
  const tap = el => el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
    if ('lock' in b.dataset && !isRegular()) return toast(`regulars only · check in at the counter ${REGULAR_AT} times`);
    MYCAT[b.parentNode.dataset.k] = b.dataset.v; show(); });
  const show = () => {
    fixLook(MYCAT); localStorage.setItem('mycat', JSON.stringify(MYCAT)); myName = MYCAT.name; me.dress(); preview.setLook(MYCAT);
    if (built !== MYCAT.kind) { built = MYCAT.kind; thumbs.length = 0;
      $('coats').innerHTML = COATS[built].map(c => `<button data-v="${c}" title="${coatName(built, c)}"><canvas></canvas></button>`).join(''); $('coats').dataset.k = 'coat';
      $('habits').innerHTML = habitsFor(built).map(h => `<button data-v="${h}">${h}</button>`).join('');
      tap($('coats')); tap($('habits'));
      $('coats').querySelectorAll('button').forEach(b => thumbs.push([new Sprite(MYCAT, b.querySelector('canvas')), { coat: b.dataset.v, wear: 'none' }]));
      box.querySelectorAll('.tiles button').forEach(b => thumbs.push([new Sprite(MYCAT, b.querySelector('canvas')), { wear: b.dataset.v }]));      const on = $('coats').querySelector(`[data-v="${MYCAT.coat}"]`); if (on) $('coats').scrollLeft = on.offsetLeft - 20; // show your coat
    }
    thumbs.forEach(([s, o]) => { s.setLook({ ...MYCAT, ...o }); s.still(); });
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
    MYCAT.marks = MYCAT.marks.includes(m) ? MYCAT.marks.filter(x => x !== m) : [...MYCAT.marks, m]; show(); });
  $('dice').onclick = () => { Object.assign(MYCAT, randomLook(), { name: MYCAT.name, size: pickOne(SIZES), pace: pickOne(PACES) }); show(); };
  $('catok').onclick = () => $('sheet').classList.remove('on');
  show();
}
let last = performance.now(); (function loop(t) {
  const dt = Math.min(60, t - last); last = t; inkNow(); if (!roomOn() && !galOn()) me.tick(dt);
  if (roomFloor()) roomCats.forEach(c => c.tick(dt));
  if (preview && stageFloor() && preview.el.isConnected) preview.tick(dt);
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
build();

// ---------- loading screen (#loader in index.html): Hoa's sticker cat draws itself while the page loads ----------
// stays until the page has loaded and the cat is drawn (LOADER_MS), at most 6 s; a tap skips it
const LOADER_MS = 3000;
(function loader() {
  const el = $('loader'); if (!el) return;
  let ready = false, shown = false, gone = false;
  const go = () => { if (gone) return; gone = true; el.classList.add('out'); setTimeout(() => el.remove(), 450); };
  const check = () => ready && shown && go();
  addEventListener('load', () => { ready = true; check(); });
  if (document.readyState === 'complete') ready = true;
  setTimeout(() => { shown = true; check(); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 600 : LOADER_MS);
  setTimeout(go, 6000);
  el.addEventListener('pointerdown', go);
})();
