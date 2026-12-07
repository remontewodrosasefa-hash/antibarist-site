// Community: the small things that get people talking to each other. Loaded after room.js (uses BR, roomApi, its cats).
//   regulars   check in at the counter (QR code with ?here=<code>), 5 visits = the regular cap for your cat
//   going      "I'm going" on events, with the cats of everyone who's coming
//   vote       Hoa's question in the back room (VOTE in data.js); the leader runs in the ticker
//   had this   "I had this" on a coffee page; counts on the roaster cards and bag labels
//   likes      a heart on every post, photo, review and reply (marks kind 'react', ref '<post id>|like'). Replaced the word reactions, Dec 2026
//   meet       tap someone's cat: throw it a bean
//   listening  people on the same mixtape: "with 2 others", and their cats bop in time (app.js withOthers, bopSync)
// Marks (going, vote, had this, reactions) are one per person per thing: tap again = take it back.

const REGULAR_AT = 5, MONTH = 30 * 864e5;
const isRegular = () => BR.visits >= REGULAR_AT;
const marksOf = (kind, ref) => BR.marks.filter(m => m.kind === kind && m.ref === ref);
const myMark = (kind, ref) => BR.marks.find(m => m.kind === kind && m.ref === ref && m.author === BR.me);
const lookOf = () => { const L = me.look; return { kind: L.kind, coat: L.coat, marks: L.marks, markc: L.markc, wear: L.wear, tint: L.tint, habit: L.habit, size: L.size, pace: L.pace }; };
const roomUp = () => { if (BR.state === 'ok') return true; toast("the back room isn't reachable right now"); return false; };

function setName(v) { MYCAT.name = v; localStorage.setItem('mycat', JSON.stringify(MYCAT)); myName = v; me.dress(); }
// anything that shows your name to others asks for one first (once). Resolves false if they close the sheet
function askName() {
  if (MYCAT.name !== 'you') return Promise.resolve(true);
  return new Promise(ok => {
    sheet(`<h2>Your name</h2><p class="rnote">so people know who's who. your cat gets it too.</p>
      <form class="compose" id="askn"><input id="asknm" maxlength="12" placeholder="your name" autocomplete="off" required><button class="pill big">ok</button></form>`);
    const done = v => { obs.disconnect(); ok(v); };
    const obs = new MutationObserver(() => !sheetOn() && done(false)); obs.observe($('sheet'), { attributes: true });
    $('askn').onsubmit = e => { e.preventDefault(); const v = cleanName($('asknm').value); if (!v || v === 'you') return toast('pick another name');
      setName(v); obs.disconnect(); $('sheet').classList.remove('on'); ok(true); };
    setTimeout(() => $('asknm').focus(), 50);
  });
}
// tick or untick: same value again = take it back, another value = change it (votes)
async function toggleMark(kind, ref, value = null, look = lookOf()) { // your cat's look rides along: avatars + profiles (room.js)
  const had = myMark(kind, ref);
  try {
    if (had && (value === null || had.value === value)) { await roomApi.unmark(had.id); BR.marks = BR.marks.filter(m => m.id !== had.id); return false; }
    putMark(await roomApi.mark({ kind, ref, value, look, name: MYCAT.name }));
    hit(kind === 'react' ? 'react' : kind, { ref, value: value || '' }); return true;
  } catch (err) { console.warn(err); toast(/slow/i.test(err.message || '') ? 'slow down a little' : "didn't work. try again"); }
  finally { communityRefresh(); }
}
// someone else ticked something just now
function heardMark(m) {
  if (m.author === BR.me || m.kind !== 'react') return;
  const [pid, w] = m.ref.split('|'), p = BR.posts.find(x => x.id === pid);
  if (p && p.author === BR.me && w === 'like') toast(`${cleanName(m.name) || 'someone'} liked your ${postWord(p)}`);
}
function communityRefresh() { drankUI(); drawDrank(); drawEvents(); drawVote(); voteTicker(); if (roomOn() && $('brlist')) roomList(); }

// ---------- start: once the back room has loaded ----------
let hereCode = null;
{ const q = new URLSearchParams(location.search); // ?here=<code> from the QR code on the counter
  if (q.has('here')) { hereCode = q.get('here').trim().slice(0, 40); q.delete('here'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); } }
function communityReady() {
  communityRefresh(); announce();
  if (hereCode !== null && BR.state === 'ok') { const code = hereCode; hereCode = null; checkIn(code); }
}
async function checkIn(code) {
  const before = BR.visits;
  try { BR.visits = await roomApi.checkin(code); } catch (err) { console.warn(err); return toast("that code didn't work. ask Hoa"); }
  hit('checkin', { visits: BR.visits }); announce();
  const n = BR.visits, left = REGULAR_AT - n;
  if (n === before) toast('already checked in today');
  else if (n === REGULAR_AT) { MYCAT.wear = 'regular cap'; setName(MYCAT.name); toast("you're a regular now. your cat got a cap"); }
  else toast(left > 0 ? `checked in · ${left} more visit${left > 1 ? 's' : ''} for the regular cap` : `welcome back · visit ${n}`);
}

// ---------- events: who's going ----------
// events live in a back room tab (not in the menu any more)
function openEvents() { openRoom('events'); }
// upcoming events first ("i'm going"), then past events (newest first) with who went + photos from it:
// Hoa's (e.photos, from GALLERY) and people's own (back room photo posts tagged 'event|<id>' in the coffee field)
const berlinDay = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' }); // YYYY-MM-DD
const evPast = e => e.day && e.day < berlinDay();
const evTag = e => 'event|' + e.id;
const evPhotos = e => postsOf('photo').filter(p => p.coffee === evTag(e) && roomApi.url(p.photo)).reverse();
const eventOfPost = p => p && typeof p.coffee === 'string' && p.coffee.startsWith('event|') && EVENTS.find(e => evTag(e) === p.coffee);
function drawEvents() {
  const el = $('evlist'); if (!el || !roomOn()) return;
  const live = BR.state === 'ok';
  const cats = (e, g) => g.length ? `<div class="evcats">${g.slice(0, 30).map(m => `<button data-who="${esc(m.author)}" data-name="${esc(m.name)}" data-ev="${esc(e.id)}"><canvas></canvas><span>${m.author === BR.me ? 'you' : esc(m.name)}</span></button>`).join('')}</div>` : '';
  // bento (Remon, 7 Dec 2026): the day big in Anton, the hours small under it ('Tue 8 Dec · 8–16' = 'Tue 8 Dec' + '8–16')
  const head = e => { const [d, t] = String(e.date).split(' · '); return `<div class="evd">${esc(d)}</div>${t ? `<div class="evt">${esc(t)}</div>` : ''}<b>${esc(e.name)}</b>${e.note ? `<div class="evn">${esc(e.note)}</div>` : ''}${e.place ? `<div class="evp">${esc(e.place)}</div>` : ''}`; };
  const up = EVENTS.filter(e => !evPast(e)), past = EVENTS.filter(evPast).sort((a, b) => b.day.localeCompare(a.day));
  const upHTML = up.map(e => {
    const g = e.id && live ? marksOf('going', e.id) : [], mine = e.id && live && myMark('going', e.id);
    return `<div class="ev">${head(e)}
      ${e.id && live ? `<div class="evg"><button class="pill${mine ? '' : ' ghost'}" data-going="${esc(e.id)}">${mine ? "you're going" : "i'm going"}</button>
        ${g.length ? `<span>${g.length} going${mine && g.length > 1 ? ' · tap a cat to say hi' : ''}</span>` : ''}</div>${cats(e, g)}` : ''}</div>`;
  }).join('');
  const pastHTML = past.map(e => {
    const g = live ? marksOf('going', e.id) : [], hoa = (e.photos || []).filter(f => GALLERY.some(x => x.f === f)), ppl = live ? evPhotos(e) : [];
    const n = hoa.length + ppl.length;
    return `<div class="ev past">${head(e)}
      ${g.length ? `<div class="evg"><span>${g.length} went</span></div>${cats(e, g)}` : ''}
      ${n ? `<div class="evph">${hoa.map((f, i) => `<button data-evg="${esc(e.id)}" data-i="${i}"><img src="img/gallery/${esc(f)}.webp" alt="" loading="lazy"></button>`).join('')}${ppl.map(p => `<button data-evp="${esc(p.id)}"><img src="${roomApi.url(p.photo)}" alt="${esc(p.body || 'a photo from ' + e.name)}" loading="lazy"></button>`).join('')}</div>` : `<p class="evnone">no photos yet</p>`}
      ${live ? `<label class="pill ghost evadd">were you there? add a photo<input type="file" accept="image/*" data-evadd="${esc(e.id)}" hidden></label>` : ''}
      ${BR.evDraft === e.id ? '<div id="brdraft"></div>' : ''}</div>`;
  }).join('');
  el.innerHTML = `<div class="evgrid">${upHTML}</div>` + (past.length ? `<h3 class="evh">past events</h3><div class="evgrid">${pastHTML}</div>` : '');
  el.querySelectorAll('.evcats button').forEach(b => { const m = marksOf('going', b.dataset.ev).find(x => x.author === b.dataset.who);
    if (m) new Sprite(m.author === BR.me ? me.look : cleanLook(m.look), b.querySelector('canvas')).still(); });
  if (BR.evDraft && BR.draft) drawDraft();
  el.querySelectorAll('[data-evadd]').forEach(inp => inp.onchange = async () => {
    const file = inp.files[0]; inp.value = ''; if (!file || !await askName()) return;
    try { BR.draft = await shrink(file, ROOM_LIVE ? 1280 : 720); } catch (err) { return toast("can't open that picture"); }
    BR.evDraft = inp.dataset.evadd; drawEvents(); $('brdraft') && $('brdraft').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  el.onclick = async ev => {
    const go = ev.target.closest('[data-going]'), who = ev.target.closest('[data-who]'), gp = ev.target.closest('[data-evg]'), pp = ev.target.closest('[data-evp]');
    if (go && roomUp()) { if (!await askName()) return; await toggleMark('going', go.dataset.going, null, lookOf()); drawEvents(); }
    else if (who) openProfile(who.dataset.who, who.dataset.name);
    else if (pp) lightbox(pp.dataset.evp);
    else if (gp) { const e = EVENTS.find(x => x.id === gp.dataset.evg);
      GAL.list = e.photos.map(f => GALLERY.find(x => x.f === f)).filter(Boolean).map(g => ({ ...g, src: galSrc(g) })); galView(+gp.dataset.i); }
  };
}

// ---------- the vote ----------
function voteCount() {
  const V = window.VOTE; if (!V) return null;
  const vs = marksOf('vote', V.id).filter(m => V.options[+m.value] != null);
  return { V, vs, n: vs.length, per: V.options.map((o, i) => vs.filter(m => +m.value === i).length) };
}
// a small tab on the right edge of the back room (black dot = you haven't voted yet); tap = the vote opens in a sheet
function drawVote() {
  const el = $('brvote'); if (!el) return;
  const r = BR.state === 'ok' && voteCount(); if (!r) { el.innerHTML = ''; return; }
  const mine = myMark('vote', r.V.id);
  const cls = `votetab${mine ? '' : ' new'}`;
  if (el.firstChild) el.firstChild.className = cls; // refresh: keep the button, so it doesn't slide in again
  else el.innerHTML = `<button class="${cls}" aria-label="vote: ${esc(r.V.q)}"><span>vote</span></button>`;
  el.onclick = () => { hit('vote_open'); openVote(); };
  drawVoteBox();
}
function openVote() { sheet('<h2>Vote</h2><div id="votebox"></div>'); drawVoteBox(); }
function drawVoteBox() {
  const el = $('votebox'); if (!el || !sheetOn()) return;
  const r = BR.state === 'ok' && voteCount(); if (!r) { $('sheet').classList.remove('on'); return; }
  const { V, n, per } = r, mine = myMark('vote', V.id);
  el.innerHTML = `<div class="vote"><b>${esc(V.q)}</b>
    ${V.options.map((o, i) => { const pc = n ? Math.round(per[i] / n * 100) : 0;
      return `<button data-v="${i}" class="${mine && +mine.value === i ? 'on' : ''}" style="--p:${mine ? pc : 0}%"><span>${esc(o)}</span>${mine ? `<small>${pc}%</small>` : ''}</button>`; }).join('')}
    <div class="vk">${n} ${n === 1 ? 'vote' : 'votes'} · ${mine ? 'tap another to change your mind' : 'results show once you vote'}</div></div>`;
  el.onclick = async e => {
    const b = e.target.closest('[data-v]'); if (!b || !roomUp()) return;
    if (MYCAT.name === 'you') { if (!await askName()) return; openVote(); } // the name sheet replaced the vote: bring it back
    toggleMark('vote', V.id, b.dataset.v);
  };
}
function voteTicker() {
  const r = BR.state === 'ok' && voteCount(); if (!r || !r.n) return setTicker();
  const top = r.per.indexOf(Math.max(...r.per)), tie = r.per.filter(x => x === r.per[top]).length > 1;
  setTicker(tie ? `vote in the back room: ${r.V.q}` : `next on the shelf? "${r.V.options[top]}" leads the vote in the back room`);
}

// ---------- "I had this" ----------
const hadOf = key => marksOf('drank', key).filter(m => Date.now() - new Date(m.created_at) < MONTH);
function drankUI() {
  if (typeof BR === 'undefined') return;
  document.querySelectorAll('[data-drk]').forEach(el => {
    const [t, k] = [el.dataset.drk.slice(0, 1), el.dataset.drk.slice(2)];
    const n = t === 'r' ? coffeesOf(k).reduce((a, c) => a + hadOf(ckey(c)).length, 0) : hadOf(k).length;
    el.textContent = n ? (t === 'r' ? `${n} had it this month` : `${n} had this`) : '';
  });
}
function drawDrank() {
  const el = $('drankbox'), c = $('coffee').cof; if (!el || !c || !$('coffee').classList.contains('on')) return;
  if (BR.state !== 'ok') { el.innerHTML = ''; return; }
  const key = ckey(c), list = hadOf(key), mine = list.some(m => m.author === BR.me), others = list.filter(m => m.author !== BR.me), n = list.length;
  el.innerHTML = `<button class="tune" id="drank"><svg width="13" height="12" viewBox="0 0 13 12" fill="none"><path d="M1 3h8v4a4 4 0 0 1-4 4 4 4 0 0 1-4-4zM9 4.5h1.2a1.8 1.8 0 0 1 0 3.6H9" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>
    <span>${mine ? (others.length ? `you and ${others.length} other${others.length > 1 ? 's' : ''} had this this month` : 'you had this · tap to undo')
      : n ? `${n} ${n > 1 ? 'people' : 'person'} had this this month · me too` : 'had this one? tap to say so'}</span></button>
    ${others.length ? `<div class="drankwho">say hi: ${others.slice(0, 8).map(m => `<button data-who="${esc(m.author)}" data-name="${esc(m.name)}">${esc(m.name)}</button>`).join('')}</div>` : ''}`;
  $('drank').onclick = async e => { e.stopPropagation(); if (!roomUp() || !await askName()) return; toggleMark('drank', key); };
  el.querySelectorAll('[data-who]').forEach(b => b.onclick = e => { e.stopPropagation(); openProfile(b.dataset.who, b.dataset.name); });
}

// ---------- likes ----------
async function like(pid) { if (!roomUp() || !await askName()) return; await toggleMark('react', pid + '|like'); }

// ---------- cats meet: throw a bean at someone's cat (sent live, not saved) ----------
// Your cat throws it: it flies in an arc to their cat, which meows. They see it fly from your cat to theirs + a toast,
// and their browser counts the beans. (Boop was taken out, Dec 2026: it did the same minus the count.)
let lastBoop = 0;
const myCatNow = () => roomOn() ? roomMe : me;
const catOfId = id => id === BR.me ? myCatNow() : (roomOn() ? roomCats : peeks).find(c => c.peer && c.peer.id === id);
function sendBoop(peer, kind = 'bean') {
  if (Date.now() - lastBoop < 1200) return; lastBoop = Date.now();
  const to = catOfId(peer.id); if (to) throwBean(myCatNow(), to);
  if (String(peer.id).startsWith('demo-') || !roomUp()) return; // the made-up demo cats (room.js): just the throw
  hit('boop', { kind });
  roomApi.boop({ from: BR.me, fromName: MYCAT.name === 'you' ? 'guest' : MYCAT.name, to: peer.id, kind });
}
function gotBoop(b) {
  if (b.kind !== 'bean' || b.from === BR.me || b.to !== BR.me || !BR.peers.has(b.from)) return; // your own throw already flew
  const a = catOfId(b.from); if (a) throwBean(a, myCatNow());
  const from = cleanName(b.fromName) || 'someone', n = +(localStorage.getItem('beans') || 0) + 1; localStorage.setItem('beans', n);
  toast(`${from} threw your cat a bean · ${n} so far`);
}
// a bean flies in an arc from cat a to cat t (both on screen), spinning; t meows when it lands
function throwBean(a, t) {
  const ra = a.el.getBoundingClientRect(), rt = t.el.getBoundingClientRect(); if (!ra.width || !rt.width) return;
  const x0 = ra.left + ra.width / 2, y0 = ra.top + ra.height * .45, x1 = rt.left + rt.width / 2, y1 = rt.top + rt.height * .4;
  const hgt = 60 + Math.abs(x1 - x0) * .25, dur = 520 + Math.min(500, Math.hypot(x1 - x0, y1 - y0) * .9), spin = x1 < x0 ? -1 : 1;
  const el = document.createElement('span'); el.className = 'flybean'; document.body.append(el);
  if (a !== t) a.el.classList.toggle('flip', x1 < x0); // face where it throws
  const kf = []; for (let i = 0; i <= 16; i++) { const k = i / 16;
    kf.push({ transform: `translate(${(x0 + (x1 - x0) * k - 4).toFixed(1)}px, ${(y0 + (y1 - y0) * k - hgt * 4 * k * (1 - k) - 5).toFixed(1)}px) rotate(${(spin * 540 * k).toFixed(0)}deg)` }); }
  el.animate(kf, { duration: dur, easing: 'linear' }).onfinish = () => { el.remove(); t.meow(); popWord(t, 'bean'); };
}
function popWord(c, kind) {
  const s = document.createElement('span'); s.className = 'say' + (kind === 'bean' ? ' bean' : ''); s.textContent = kind === 'bean' ? '' : kind;
  c.el.append(s); setTimeout(() => s.remove(), 1700);
}

if (location.hash === '#backroom') openRoom(); // a shared link straight into the back room
