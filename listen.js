// coffee + music (Dec 2026): one coffee at a time, the page in its flavour colours, "Coffee" / bag / "Music" big in Anton,
// a light player card under it: roaster · 07/21, the name, a tick per coffee (drag along it like a radio band) and a dial in
// the coffee's colour (turn it = next coffee, the dot shows where you are; play = that coffee's NTS mixtape).
// Opened by the "coffee + music" button on the shelves (#viewsw), own address #listen, ← or the phone's back closes it.
// Uses app.js: $, pad, coffeeColours, contrast, mixFor, ckeyOf, play, stopRadio, tune, tuneState, radioUI, hit, SHELF_FIRST.
// The music is the site's one player, so it keeps playing when you close the page. Loaded after app.js.

const LS = (() => {
  const order = [...SHELF_TOP, ...ROASTERS.map(r => r.id).filter(id => !SHELF_TOP.includes(id))];
  const list = order.flatMap(id => COFFEES.filter(c => c.r === id));
  const R = Object.fromEntries(ROASTERS.map(r => [r.id, r]));
  return { list, R, N: list.length, at: 0, rot: 0, front: 0, pushed: false, started: 0, timer: null };
})();
const lsStep = () => 360 / LS.N;
// same images as the shelves: the trimmed cut-out where there is one, else the photo
const lsImg = c => { const s = c.img || LS.R[c.r].img; return s.includes('/cut/') ? { src: s.replace('/cut/', '/cut/trim/'), cut: true } : { src: s, cut: false }; };
const lsOn = () => document.body.classList.contains('inlisten');

function drawListen() {
  const el = $('listen');
  el.innerHTML = `<div class="lsbg"></div><div class="lsbg off"></div>
    <header class="lshead"><button class="lsback" id="lsBack" aria-label="back"><svg width="16" height="14" viewBox="0 0 16 14" fill="none"><path d="M7 1L1 7l6 6M1 7h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><b>antibarist</b></button><span id="lsCount"></span></header>
    <section class="lsstage" id="lsStage">
      <div class="lsword lsw1">Coffee</div><div class="lsmeta lsm1" id="lsM1"></div>
      <button class="lsbag" id="lsBag"></button>
      <div class="lsmeta lsm2" id="lsM2"></div><div class="lsword lsw2">Music</div>
    </section>
    <section class="lscard">
      <div class="lsk" id="lsK"></div>
      <button class="lsname" id="lsName"></button>
      <div class="lsticks" id="lsTicks" aria-hidden="true">${LS.list.map((c, i) => `<i${i && c.r !== LS.list[i - 1].r ? ' class="gap"' : ''}></i>`).join('')}</div>
      <div class="lsdial" id="lsDial">
        <div class="lsring" id="lsRing"><div class="lsdot"></div></div>
        <button class="lsarrow l" id="lsPrev" aria-label="previous coffee"><svg width="10" height="12" viewBox="0 0 10 12"><path d="M9 1L2 6l7 5z" fill="currentColor"/></svg></button>
        <button class="lsplay" id="lsPlay"></button>
        <button class="lsarrow r" id="lsNext" aria-label="next coffee"><svg width="10" height="12" viewBox="0 0 10 12"><path d="M1 1l7 5-7 5z" fill="currentColor"/></svg></button>
      </div>
      <div class="lstime" id="lsTime">00:00:00</div>
      <div class="lshint" id="lsHint"></div>
    </section>`;
  $('lsBack').onclick = () => closeListen();
  // tap the bag or the name = that coffee's page, over this one (✕ or back comes back here)
  const page = () => { if (Date.now() - (LS.swiped || 0) < 400) return; const c = LS.list[LS.at], i = coffeesOf(c.r).indexOf(c); hit('listen_coffee', { coffee: c.n }); openCoffee(i, LS.R[c.r]); };
  $('lsBag').onclick = page; $('lsName').onclick = page;
  $('lsPrev').onclick = () => lsGo(-1);
  $('lsNext').onclick = () => lsGo(1);
  $('lsPlay').onclick = () => {
    const c = LS.list[LS.at];
    if (tuneState !== 'off' && tune.url === c.mix.url) stopRadio(); else play({ ...c.mix, ckey: ckeyOf(c) });
  };
  lsDialWire(); lsTicksWire(); lsSwipeWire();
}

function lsShow(i, dir = 0) {
  const { list, N } = LS; LS.at = (i + N) % N;
  const c = list[LS.at], { bg, fg, cs } = coffeeColours(c), im = lsImg(c), el = $('listen');
  // background: two layers cross-fade (a gradient can't transition)
  const bgs = el.querySelectorAll('.lsbg'); LS.front ^= 1;
  bgs[LS.front].style.background = bg; bgs[LS.front].classList.remove('off'); bgs[LS.front ^ 1].classList.add('off');
  el.style.setProperty('--lsfg', fg);
  const dc = cs[0] || '#2A2A2A', di = contrast(dc, '#F7F7F5') >= contrast(dc, '#111111') ? '#F7F7F5' : '#111111';
  el.style.setProperty('--lsdc', dc); el.style.setProperty('--lsdi', di);
  const n = pad(LS.at + 1) + '/' + pad(N);
  $('lsCount').textContent = n;
  $('lsK').textContent = LS.R[c.r].name + ' · ' + n;
  $('lsName').innerHTML = `<span>${esc(c.n + (c.v && !['random', 'limited'].includes(c.v) ? ' · ' + c.v : ''))}</span><i aria-hidden="true">›</i>`;
  $('lsName').setAttribute('aria-label', c.n + ': open its page'); $('lsBag').setAttribute('aria-label', c.n + ': open its page');
  $('lsM1').innerHTML = [LS.R[c.r].name, c.o, c.proc].filter(Boolean).join('<br>');
  $('lsM2').innerHTML = c.mix.name + '<br>' + (c.mix.why ? 'because ' + c.mix.why : 'no notes yet');
  $('lsTicks').querySelectorAll('i').forEach((t, j) => t.classList.toggle('on', j === LS.at));
  // the bag slides out and the next one in, from the side you turned to
  const b = $('lsBag'); b.style.setProperty('--dx', (dir * -30) + 'px'); b.classList.add('out');
  clearTimeout(lsShow.t);
  lsShow.t = setTimeout(() => {
    b.className = 'lsbag ' + (im.cut ? 'cut' : 'sq') + ' out'; b.style.setProperty('--dx', (dir * 30) + 'px');
    b.innerHTML = `<img src="${im.src}" alt="${c.n}">`;
    requestAnimationFrame(() => requestAnimationFrame(() => b.classList.remove('out')));
  }, dir ? 160 : 0);
  [1, -1].forEach(d => { new Image().src = lsImg(list[(LS.at + d + N) % N]).src; }); // neighbours ready
  if (dir && navigator.vibrate) navigator.vibrate(4);
  lsUI();
  // music on? it follows the dial once it rests a moment, so spinning through doesn't cause gaps
  clearTimeout(lsShow.f);
  lsShow.f = setTimeout(() => { if (lsOn() && tuneState !== 'off' && tune.url !== c.mix.url) play({ ...c.mix, ckey: ckeyOf(c) }); }, 700);
}
const lsRing = () => { const r = $('lsRing'); if (r) r.style.transform = `rotate(${LS.rot}deg)`; };
function lsGo(d) { LS.rot += d * lsStep(); lsRing(); lsShow(LS.at + d, d); }

// the play button, the line under the timer and the timer follow the site's player
const LS_PLAY = '<svg width="18" height="20" viewBox="0 0 18 20"><path d="M2 1.5v17L17 10z" fill="currentColor"/></svg>';
const LS_STOP = '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="1" width="14" height="14" rx="2" fill="currentColor"/></svg>';
function lsUI() {
  if (!lsOn() || !$('lsPlay')) return;
  const c = LS.list[LS.at], on = tuneState !== 'off', here = on && tune.url === c.mix.url;
  $('lsPlay').innerHTML = here ? LS_STOP : LS_PLAY;
  $('lsPlay').setAttribute('aria-label', here ? 'stop ' + c.mix.name : 'play ' + c.mix.name + ', music for ' + c.n);
  $('lsHint').innerHTML = !on ? 'turn the dial · tap play'
    : tuneState === 'wait' ? 'tuning in…'
    : `${BARS} ${tune.name} · nts radio${withOthers()}`;
  // listening time: counts from when the music started, back to zero when it stops
  if (on && !LS.started) { LS.started = Date.now(); LS.timer = setInterval(lsTick, 1000); }
  if (!on && LS.started) { LS.started = 0; clearInterval(LS.timer); }
  lsTick();
}
function lsTick() {
  const t = $('lsTime'); if (!t) return;
  const s = LS.started ? Math.floor((Date.now() - LS.started) / 1000) : 0;
  t.textContent = [s / 3600, s / 60 % 60, s % 60].map(v => pad(Math.floor(v))).join(':');
}
{ const base = radioUI; radioUI = function () { base(); lsUI(); }; } // every music change also updates this page

// turn the dial: every 360/N degrees = one coffee
function lsDialWire() {
  const d = $('lsDial'); let last = null, acc = 0;
  const ang = e => { const r = d.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
  d.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; last = ang(e); acc = 0; d.setPointerCapture(e.pointerId); d.classList.add('grab'); });
  d.addEventListener('pointermove', e => {
    if (last == null) return;
    let a = ang(e), dl = a - last; if (dl > 180) dl -= 360; if (dl < -180) dl += 360; last = a;
    acc += dl; LS.rot += dl; lsRing();
    while (acc >= lsStep()) { acc -= lsStep(); lsShow(LS.at + 1, 1); }
    while (acc <= -lsStep()) { acc += lsStep(); lsShow(LS.at - 1, -1); }
  });
  const end = () => {
    if (last == null) return; last = null; d.classList.remove('grab');
    LS.rot -= acc; acc = 0; const r = $('lsRing'); r.style.transition = 'transform .25s'; lsRing(); setTimeout(() => r.style.transition = '', 260);
  };
  d.addEventListener('pointerup', end); d.addEventListener('pointercancel', end);
}
// drag along the ticks like a radio band
function lsTicksWire() {
  const t = $('lsTicks'), ticks = [...t.children]; let down = false;
  const pick = e => {
    let b = 0, bd = 1e9;
    ticks.forEach((k, j) => { const r = k.getBoundingClientRect(), dd = Math.abs(r.left + r.width / 2 - e.clientX); if (dd < bd) { bd = dd; b = j; } });
    if (b !== LS.at) { LS.rot += (b - LS.at) * lsStep(); lsRing(); lsShow(b, b > LS.at ? 1 : -1); }
  };
  t.addEventListener('pointerdown', e => { down = true; t.setPointerCapture(e.pointerId); pick(e); });
  t.addEventListener('pointermove', e => down && pick(e));
  t.addEventListener('pointerup', () => down = false); t.addEventListener('pointercancel', () => down = false);
}
// swipe the top half
function lsSwipeWire() {
  const s = $('lsStage'); let x0 = null, y0 = 0;
  s.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; });
  s.addEventListener('pointerup', e => {
    if (x0 == null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) LS.swiped = Date.now(); // not a tap: the bag doesn't open
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) lsGo(dx < 0 ? 1 : -1);
  });
}
addEventListener('keydown', e => {
  if (!lsOn() || $('coffee').classList.contains('on') || $('sheet').classList.contains('on')) return; // a coffee page or sheet is on top
  if (e.key === 'ArrowRight') lsGo(1); else if (e.key === 'ArrowLeft') lsGo(-1);
  else if (e.key === 'Escape') closeListen();
});

function openListen(start) { // start: a coffee to begin on (the back room's dial)
  if (lsOn()) return;
  hit('listen_open');
  closeCoffee(); if (typeof closePop === 'function') closePop(); $('sheet').classList.remove('on');
  if (location.hash !== '#listen') { history.pushState(null, '', '#listen'); LS.pushed = true; }
  LS.list.forEach(c => c.mix = mixFor(c)); // fresh each visit (the Mystery Pick is random)
  // start on the coffee that's playing, else where the shelves are
  const k = tuneState !== 'off' && tune.ckey, i = start && start.n ? LS.list.indexOf(start) : k ? LS.list.findIndex(c => ckeyOf(c) === k) : -1;
  const r = i < 0 && typeof shelfInView === 'function' && table && !document.body.classList.contains('inroom') ? shelfInView() : null;
  LS.at = i >= 0 ? i : Math.max(0, r ? LS.list.findIndex(c => c.r === r.id) : 0);
  LS.rot = LS.at * lsStep();
  drawListen(); document.body.classList.add('inlisten'); $('listen').setAttribute('aria-hidden', 'false');
  lsRing(); lsShow(LS.at);
}
function closeListen(fromHistory) {
  if (!lsOn()) return;
  document.body.classList.remove('inlisten'); $('listen').setAttribute('aria-hidden', 'true');
  clearTimeout(lsShow.f);
  setTimeout(() => { if (!lsOn()) $('listen').innerHTML = ''; }, 350);
  if (!fromHistory && location.hash === '#listen') { if (LS.pushed) history.back(); else history.replaceState(null, '', location.pathname + location.search); }
  LS.pushed = false;
}
addEventListener('popstate', () => { if (location.hash === '#listen') lsOn() || openListen(); else if (!/^#c\//.test(location.hash)) closeListen(true); });
if (location.hash === '#listen') openListen(); // a shared link straight into it
