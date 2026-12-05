// Back room: chat, coffee reviews, a wall of bag photos, and private messages to any cat you see.
// Loaded after app.js (uses its Cat, MYCAT, toast(), roomOn(), ...). The back room is its own page: #backroom.
//
// Two backends with the same calls:
//   live  = Supabase (room-config.js filled in). Everyone sees everything; each cat in the room = one open browser.
//   local = nothing configured. Saved in this browser only, and every tab counts as a different visitor, to try it out.
const RC = window.ROOM_CONFIG || {}, ROOM_LIVE = !!(RC.url && RC.key);
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => ((Math.random() * 16) | (c === 'x' ? 0 : 8)).toString(16)));
const cleanName = n => String(n || '').replace(/[<>"&]/g, '').trim().toLowerCase().slice(0, 12);
const ckey = c => [c.r, c.n, c.v || ''].join('|');
const coffeeBy = k => k && COFFEES.find(c => ckey(c) === k);
const coffeeName = c => c.n + (c.v && coffeesOf(c.r).filter(x => x.n === c.n).length > 1 ? ' (' + c.v + ')' : '');
const coffeeOptions = (sel, first) => `<option value="">${first}</option>` + ROASTERS.map(r => `<optgroup label="${esc(r.name)}">${coffeesOf(r.id).map(c =>
  `<option value="${esc(ckey(c))}"${ckey(c) === sel ? ' selected' : ''}>${esc(coffeeName(c))}</option>`).join('')}</optgroup>`).join('');
const ago = t => { const s = (Date.now() - new Date(t)) / 1000;
  return s < 60 ? 'now' : s < 3600 ? Math.floor(s / 60) + 'm' : s < 86400 ? Math.floor(s / 3600) + 'h' : s < 604800 ? Math.floor(s / 86400) + 'd'
    : new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }).toLowerCase(); };
const RATE = ['', 'not for me', 'okay', 'good', 'really good', 'wow'];
const cupsText = n => '●'.repeat(Math.round(n)) + '○'.repeat(5 - Math.round(n));
const sbox = () => $('backroom'); // the page scrolls, not the window

// ---------- local backend: localStorage, other tabs heard through the storage event ----------
function localRoom() {
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  let id = sessionStorage.getItem('room.id'); if (!id) sessionStorage.setItem('room.id', id = uid()); // per tab = per "visitor"
  let emit, meta = null;
  const peers = () => {
    const now = Date.now(), keys = [], list = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('room.here:')) keys.push(k); }
    for (const k of keys) { const v = get(k); if (!v || now - v.t > 15000) { localStorage.removeItem(k); continue; } if (k.slice(10) !== id) list.push({ id: k.slice(10), ...v }); }
    return list;
  };
  const beat = () => { if (meta) put('room.here:' + id, { ...meta, t: Date.now() }); emit({ t: 'peers', list: peers() }); };
  const save = (k, row, keep) => { // add a row; if storage is full, drop the oldest photos first
    const all = get(k, []); all.push(row); let list = all.slice(-keep);
    while (!put(k, list)) { const i = list.findIndex(p => p.photo); if (i < 0) throw new Error('storage full'); list.splice(i, 1); }
    return row;
  };
  return {
    async init(on) {
      emit = on;
      addEventListener('storage', e => {
        if (!e.key) return;
        if (e.key.startsWith('room.here:')) emit({ t: 'peers', list: peers() });
        else if (e.key === 'room.posts') emit({ t: 'posts', list: get('room.posts', []) });
        else if (e.key === 'room.dms') get('room.dms', []).forEach(d => d.to_id === id && emit({ t: 'dm', row: d }));
        else if (e.key === 'room.marks') emit({ t: 'marks', list: get('room.marks', []) });
        else if (e.key === 'room.boop') { const b = get('room.boop'); if (b) emit({ t: 'boop', ...b }); }
      });
      setInterval(beat, 4000);
      addEventListener('pagehide', () => localStorage.removeItem('room.here:' + id));
      return id;
    },
    async load() { return { posts: get('room.posts', []), dms: get('room.dms', []).filter(d => d.author === id || d.to_id === id),
      marks: get('room.marks', []), visits: get('room.visits', []).length }; },
    async post(row) { return save('room.posts', { ...row, id: uid(), author: id, created_at: new Date().toISOString() }, 400); },
    async photo(cv) { return cv.toDataURL('image/jpeg', .72); },
    url: p => (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p || '') ? p : ''),
    async dm(row) { return save('room.dms', { ...row, id: uid(), author: id, read: false, created_at: new Date().toISOString() }, 800); },
    async read(from) { put('room.dms', get('room.dms', []).map(d => d.author === from && d.to_id === id ? { ...d, read: true } : d)); },
    async del(pid) { put('room.posts', get('room.posts', []).filter(p => p.id !== pid)); },
    async report() {},
    here(m) { meta = m; beat(); },
    // marks = small things people tick: going to an event, a vote, "I had this", a word reaction. One per person per (kind, ref)
    async mark(row) {
      const all = get('room.marks', []).filter(m => !(m.kind === row.kind && m.ref === row.ref && m.author === id));
      const r = { ...row, id: uid(), author: id, created_at: new Date().toISOString() }; all.push(r); put('room.marks', all.slice(-3000)); return r;
    },
    async unmark(mid) { put('room.marks', get('room.marks', []).filter(m => m.id !== mid)); },
    // demo: any code works, visits are per browser (not per tab), one a day
    async checkin(code) { if (!code) throw new Error('bad code'); const day = new Date().toISOString().slice(0, 10), v = get('room.visits', []);
      if (!v.includes(day)) { v.push(day); put('room.visits', v); } return v.length; },
    boop(b) { put('room.boop', { ...b, n: uid() }); emit({ t: 'boop', ...b }); },
  };
}

// ---------- live backend: Supabase (tables, rules and the photo bucket are in supabase/backroom.sql) ----------
function liveRoom() {
  let sb, ch, id, meta = null, joined = false, noLook = false;
  const lib = () => new Promise((ok, no) => {
    if (window.supabase) return ok();
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'; s.onload = ok; s.onerror = no; document.head.append(s);
  });
  const must = r => { if (r.error) throw r.error; return r.data; };
  return {
    async init(emit) {
      await lib(); sb = window.supabase.createClient(RC.url, RC.key);
      let { data: { session } } = await sb.auth.getSession();
      if (!session) session = must(await sb.auth.signInAnonymously()).session; // no sign-up: an anonymous account per browser
      id = session.user.id;
      ch = sb.channel('backroom', { config: { presence: { key: id }, broadcast: { self: true } } })
        .on('presence', { event: 'sync' }, () => emit({ t: 'peers', list: Object.entries(ch.presenceState()).filter(([k]) => k !== id).map(([k, v]) => ({ id: k, ...v[0] })) }))
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, p => emit({ t: 'post', row: p.new }))
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'posts' }, p => emit({ t: 'del', id: p.old.id }))
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'dms', filter: `to_id=eq.${id}` }, p => emit({ t: 'dm', row: p.new }))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'marks' }, p => emit(p.eventType === 'DELETE' ? { t: 'unmark', id: p.old.id } : { t: 'mark', row: p.new, live: true }))
        .on('broadcast', { event: 'boop' }, ({ payload }) => emit({ t: 'boop', ...payload })) // boops + beans: not saved anywhere
        .subscribe(s => { if (s !== 'SUBSCRIBED') return; if (meta) ch.track(meta); if (joined) emit({ t: 'resync' }); joined = true; }); // back after a drop: fetch what was missed
      return id;
    },
    async load() {
      const [p, d, m, v] = await Promise.all([
        sb.from('posts').select('*').order('created_at', { ascending: false }).limit(300),
        sb.from('dms').select('*').order('created_at', { ascending: false }).limit(800), // the rules only return your own
        sb.from('marks').select('*').order('created_at', { ascending: false }).limit(3000),
        sb.from('visits').select('day', { count: 'exact', head: true }), // your own only
      ]);
      if (v.error) throw v.error;
      return { posts: must(p).reverse(), dms: must(d).reverse(), marks: must(m), visits: v.count || 0 };
    },
    async post(row) { // the cat's look rides along (avatars, profiles). Database not updated yet = send it without
      if (noLook) delete row.look;
      const r = await sb.from('posts').insert(row).select().single();
      if (r.error && row.look && /look/.test(r.error.message || '')) { noLook = true; delete row.look; return must(await sb.from('posts').insert(row).select().single()); }
      return must(r); },
    async photo(cv) {
      const blob = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .82)), path = `${id}/${Date.now()}.jpg`;
      must(await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' })); return path;
    },
    url: p => (/^[0-9a-f-]{36}\/\d{13}\.jpg$/.test(p || '') ? `${RC.url}/storage/v1/object/public/photos/${p}` : ''),
    async dm(row) { return must(await sb.from('dms').insert(row).select().single()); },
    async read(from) { must(await sb.from('dms').update({ read: true }).eq('author', from).eq('to_id', id).eq('read', false)); },
    async del(pid) { must(await sb.from('posts').delete().eq('id', pid)); },
    async report(pid) { const r = await sb.from('reports').insert({ post_id: pid }); if (r.error && r.error.code !== '23505') throw r.error; },
    here(m) { meta = m; if (ch && ch.state === 'joined') ch.track(m); },
    async mark(row) { return must(await sb.from('marks').upsert({ ...row, created_at: new Date().toISOString() }, { onConflict: 'kind,ref,author' }).select().single()); },
    async unmark(mid) { must(await sb.from('marks').delete().eq('id', mid)); },
    async checkin(code) { return must(await sb.rpc('check_in', { code })); }, // the code lives in the database, nobody can read it
    boop(b) { if (ch) ch.send({ type: 'broadcast', event: 'boop', payload: b }); },
    // Telegram pings (supabase/functions/telegram): a one-time token, the bot links it to your Telegram chat on /start <token>
    async pingState() { const r = await sb.from('pings').select('chat_id').maybeSingle(); return !r.error && !!(r.data && r.data.chat_id); },
    async pingLink() { const token = uid().replace(/-/g, ''); must(await sb.from('pings').upsert({ token }, { onConflict: 'author' })); return token; },
    async pingOff() { must(await sb.from('pings').delete().eq('author', id)); },
  };
}

// ---------- state ----------
// state: off | wait | ok | down. tab: chat | events | reviews | photos | messages. thread = {id, name} when a conversation is open.
// post = id of the post that's open (its page with all replies). seenAt = when you last looked at the feed, before this visit
const BR = { me: '', posts: [], dms: [], marks: [], visits: 0, peers: new Map(), state: 'off', tab: 'feed', thread: null, post: null, coffee: '', writing: false, stars: 0, draft: null,
  more: 0, seenAt: '', ping: false };
let roomApi = null;
const reported = new Set(JSON.parse(localStorage.getItem('room.reported') || '[]'));
const okPost = p => p && p.id && ['chat', 'review', 'photo', 'reply'].includes(p.kind) && !reported.has(p.id) && (p.kind !== 'reply' || !!p.parent);
const postsOf = k => BR.posts.filter(p => p.kind === k && okPost(p));
const repliesOf = id => BR.posts.filter(p => p.kind === 'reply' && p.parent === id && okPost(p));
const postBy = id => BR.posts.find(p => p.id === id && okPost(p));
const reviewsOf = key => postsOf('review').filter(p => p.coffee === key && p.stars >= 1 && p.stars <= 5);
const unread = () => BR.dms.filter(d => d.to_id === BR.me && !d.read).length;

function addPost(row) {
  if (!okPost(row) || BR.posts.some(p => p.id === row.id)) return;
  BR.posts.push(row); BR.posts.sort((a, b) => a.created_at.localeCompare(b.created_at));
}
const okMark = m => m && m.id && ['going', 'vote', 'drank', 'react'].includes(m.kind) && typeof m.ref === 'string';
function putMark(m) { // one per person per (kind, ref): a new one replaces the old
  if (!okMark(m)) return;
  BR.marks = BR.marks.filter(x => x.id !== m.id && !(x.kind === m.kind && x.ref === m.ref && x.author === m.author)); BR.marks.push(m);
}
function roomEvent(e) {
  if (e.t === 'boop') return gotBoop(e); // community.js
  if (e.t === 'mark') { putMark(e.row); if (e.live) heardMark(e.row); }
  else if (e.t === 'marks') { const old = new Set(BR.marks.map(m => m.id)); BR.marks = e.list.filter(okMark); BR.marks.forEach(m => old.has(m.id) || heardMark(m)); }
  else if (e.t === 'unmark') BR.marks = BR.marks.filter(m => m.id !== e.id);
  else if (e.t === 'resync') return roomResync();
  else if (e.t === 'post') { const fresh = !BR.posts.some(p => p.id === e.row.id); addPost(e.row);
    const par = e.row.kind === 'reply' && postBy(e.row.parent);
    if (fresh && par && par.author === BR.me && e.row.author !== BR.me && BR.post !== par.id) toast(`${cleanName(e.row.name) || 'someone'} replied to your ${postWord(par)}`); }
  else if (e.t === 'posts') BR.posts = e.list.filter(okPost);
  else if (e.t === 'del') BR.posts = BR.posts.filter(p => p.id !== e.id && p.parent !== e.id);
  else if (e.t === 'peers') { BR.peers = new Map(e.list.map(cleanPeer).map(p => [p.id, p])); syncRoomCats(); radioUI(); }
  else if (e.t === 'dm') {
    if (BR.dms.some(d => d.id === e.row.id)) return;
    BR.dms.push(e.row);
    if (viewing(e.row.author)) markRead(e.row.author); else toast(`${cleanName(e.row.name) || 'someone'} sent you a message`);
  }
  roomRefresh();
}
// the live connection drops when a phone locks or a tab sits in the background; it comes back by itself, but what was sent
// in between never arrives. So: fetch it all again when the page is back in view, after a reconnect, and every 20 s
// while the back room is open (Remon, Dec 2026: messages only showed after a refresh)
async function roomResync() {
  if (!roomApi || BR.state !== 'ok' || roomResync.busy) return; roomResync.busy = true;
  try { const d = await roomApi.load(); BR.posts = []; d.posts.forEach(addPost); BR.dms = d.dms; BR.marks = (d.marks || []).filter(okMark); roomRefresh(); }
  catch (err) { console.warn('back room resync:', err); }
  roomResync.busy = false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) roomResync(); });
setInterval(() => { if (!document.hidden && roomOn()) roomResync(); }, 20000);
async function roomStart() {
  BR.state = 'wait'; roomApi = ROOM_LIVE ? liveRoom() : localRoom();
  try {
    BR.me = await roomApi.init(roomEvent); lastMeta = ''; announce();
    const d = await roomApi.load(); BR.posts = []; d.posts.forEach(addPost); BR.dms = d.dms; BR.marks = (d.marks || []).filter(okMark); BR.visits = d.visits || 0; BR.state = 'ok';
    if (RC.bot && roomApi.pingState) BR.ping = await roomApi.pingState().catch(() => false);
  } catch (err) { console.warn('back room:', err); BR.state = 'down'; }
  roomRefresh(); // then community.js; in demo mode the room can be ready before community.js has even loaded
  if (typeof communityReady === 'function') communityReady(); else addEventListener('DOMContentLoaded', () => communityReady(), { once: true });
}

// ---------- the cats in the room: you + everyone else who has the page open ----------
const cleanLook = L => { L = L && typeof L === 'object' ? L : {};
  const look = fixLook({ ...MYCAT_DEFAULT, ...L, marks: Array.isArray(L.marks) ? L.marks : [] }); look.hp = !!L.hp; return look; };
const cleanPeer = p => ({ id: String(p.id), name: cleanName(p.name) || 'guest', look: cleanLook(p.look),
  mix: typeof p.mix === 'string' && MIXTAPES[p.mix] ? p.mix : '', reg: !!p.reg }); // mix = the mixtape they're playing, reg = a regular
const roomMe = new Cat({ host: () => $('room'), floor: roomFloor }); roomMe.mine = true; cats.push(roomMe); roomCats.push(roomMe);
function dressRoomCat(c, name, look) {
  const k = JSON.stringify(look); if (c.lookKey !== k) { c.lookKey = k; c.setLook(look); }
  c.name = name; c.el.querySelector('.tag').textContent = name;
  if (c.el.classList.contains('tuned') !== look.hp) { c.el.classList.toggle('tuned', look.hp); bopSync(c.el); } // listening: bops in time with the others
}
function syncRoomCats() {
  dressRoomCat(roomMe, 'you', me.look);
  for (let i = roomCats.length - 1; i >= 0; i--) { const c = roomCats[i];
    if (c.peer && !BR.peers.has(c.peer.id)) { c.el.remove(); roomCats.splice(i, 1); cats.splice(cats.indexOf(c), 1); } }
  for (const p of BR.peers.values()) {
    let c = roomCats.find(c => c.peer && c.peer.id === p.id);
    if (!c) { c = new Cat({ host: () => $('room'), floor: roomFloor }); cats.push(c); roomCats.push(c); if ($('room')) { $('room').appendChild(c.el); c.draw(); } }
    c.peer = p; dressRoomCat(c, p.name, p.look);
  }
  roomCrowd(); syncPeeks();
}
// every visitor gets a cat in the strip, no limit (Remon, Dec 2026): when it gets busy the cats get smaller so they all fit
function roomCrowd() { const el = $('room'), n = roomCats.length; if (!el) return;
  el.classList.toggle('many', n > 5 && n <= 9); el.classList.toggle('crowd', n > 9); }
// tell the others how your cat looks (name, look, headphones when the radio plays). Called whenever your cat changes.
let lastMeta = '';
function announce() {
  if (!roomApi || BR.state === 'off' || BR.state === 'down') return;
  const L = me.look, m = { name: MYCAT.name === 'you' ? 'guest' : MYCAT.name,
    look: { kind: L.kind, coat: L.coat, marks: L.marks, markc: L.markc, wear: L.wear, tint: L.tint, habit: L.habit, size: L.size, pace: L.pace, hp: !!L.hp },
    mix: tuneState !== 'off' && tune ? tune.name : '', reg: isRegular() };
  const s = JSON.stringify(m); if (s === lastMeta) return; lastMeta = s; roomApi.here(m); syncRoomCats();
}
const dressMe = me.dress.bind(me); me.dress = () => { dressMe(); announce(); };

// ---------- the page (under the menu, own address #backroom so the phone's back button closes it) ----------
let roomPushed = false;
function openRoom(tab, o = {}) {
  if (tab) { BR.tab = tab; BR.thread = o.thread || null; }
  if ('coffee' in o) BR.coffee = o.coffee;
  BR.writing = !!o.write;
  closeCoffee(); closePop(); $('sheet').classList.remove('on');
  if (location.hash !== '#backroom') { history.pushState(null, '', '#backroom'); roomPushed = true; }
  document.body.classList.add('inroom');
  $('backroom').innerHTML = `<div id="br">
    <div class="room" id="room"><span id="roomcount"></span><button class="dressp rdress" id="rdress" aria-label="customize your cat">${DRESS_ICON}<span>dress up</span></button></div>
    <div id="brvote"></div>
    <div class="seg brtabs" id="brtabs">${['chat', 'events', 'reviews', 'photos', 'messages'].map(t => `<button data-t="${t}">${t}<i></i></button>`).join('')}</div>
    <div id="brbody"></div></div>`;
  $('backroom').scrollTop = 0;
  document.querySelectorAll('.w').forEach(w => w.classList.toggle('on', w.dataset.go === 'backroom'));
  roomCats.forEach(c => { $('room').appendChild(c.el); c.draw(); }); roomCrowd();
  $('brtabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { BR.thread = null; BR.writing = false; roomTab(b.dataset.t); } };
  $('brbody').onclick = roomAct;
  $('rdress').onclick = catSheet;
  syncRoomCats(); roomCount(); badge(); drawVote(); roomTab();
}
function closeRoom(fromHistory) {
  if (!roomOn()) return;
  document.body.classList.remove('inroom'); $('backroom').innerHTML = '';
  document.querySelectorAll('.w').forEach(w => w.classList.toggle('on', w.dataset.go === 'roasters'));
  if (!fromHistory && location.hash === '#backroom') { if (roomPushed) history.back(); else history.replaceState(null, '', location.pathname + location.search); }
  roomPushed = false; place();
}
addEventListener('popstate', () => { if (location.hash === '#backroom') roomOn() || openRoom(); else closeRoom(true); });
const openThread = p => openRoom('messages', { thread: { id: p.id, name: p.name } });
const viewing = id => roomOn() && $('br') && BR.tab === 'messages' && BR.thread && BR.thread.id === id;
const nameGate = stick => MYCAT.name !== 'you' ? '' : `<form class="compose${stick ? ' stick' : ''}" id="brname"><input id="brnm" maxlength="12" placeholder="your name first" autocomplete="off" required><button class="pill big">ok</button></form>`;
const sendBox = (id, ph) => nameGate(true) || `<form class="compose stick" id="${id}"><input maxlength="600" placeholder="${esc(ph)}" autocomplete="off" enterkeyhint="send"><button class="pill big">send</button></form>`;

function roomTab(t) {
  if (t && t !== BR.tab) hit('room_tab', { tab: t });
  if (t) BR.tab = t;
  document.querySelectorAll('#brtabs [data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === BR.tab));
  const b = $('brbody'); if (!b) return;
  if (BR.state !== 'ok') { b.innerHTML = `<p class="brnote">${BR.state === 'down' ? "can't reach the back room right now. try again in a bit." : 'opening the back room'}</p>`; return; }
  const T = BR.tab;
  b.innerHTML = T === 'chat' ? `<div class="chat" id="brlist"></div>${sendBox('brsay', 'say something')}`
    : T === 'events' ? `<div id="evlist"></div>` // community.js: who's going
    : T === 'reviews' ? `<div id="brtop"></div><div id="brlist"></div>`
    : T === 'photos' ? `${nameGate() || `<label class="add wide">share a photo of a bag<input type="file" accept="image/*" id="brpick" hidden></label>`}<div id="brdraft"></div><div class="wall" id="brlist"></div>`
    : `<div id="brlist"${BR.thread ? ' class="dmlist"' : ''}></div>${BR.thread ? sendBox('brdm', 'message ' + BR.thread.name) : ''}`;
  if (T === 'reviews') reviewTop();
  if (T === 'photos') drawDraft();
  if (T === 'events') return drawEvents();
  wireForms(); roomList();
  if (T === 'chat' || BR.thread) toBottom();
  if (BR.thread) markRead(BR.thread.id);
}
function roomCount() {
  const n = BR.peers.size, el = $('roomcount'); if (!el) return;
  const l = [...BR.peers.values()].filter(p => p.mix).length + (tuneState !== 'off' ? 1 : 0);
  el.textContent = (n ? `${n + 1} here · tap a cat to say hi` : 'just you right now') + (n && l ? ` · ${l} listening` : '') + (ROOM_LIVE ? '' : ' · demo');
}
function badge() {
  const n = unread();
  document.querySelector('.w[data-go=backroom]').classList.toggle('dot', n > 0);
  const i = document.querySelector('#brtabs [data-t=messages] i'); if (i) { i.textContent = n || ''; i.classList.toggle('on', n > 0); }
}
function roomRefresh() {
  badge(); if (!$('br') || !roomOn()) return;
  roomCount(); drawVote();
  const s = sbox(), near = s.scrollHeight - s.scrollTop - s.clientHeight < 120;
  if (BR.tab === 'events') drawEvents(); else if ($('brlist')) roomList(); else roomTab();
  if (near && (BR.tab === 'chat' || BR.thread)) toBottom();
}
const toBottom = () => requestAnimationFrame(() => { const s = sbox(); s.scrollTop = s.scrollHeight; });

// ---------- lists ----------
const who = p => p.via === 'telegram' ? `${esc(p.name)} · telegram` : p.author === BR.me ? 'you' : `<button class="nm" data-act="dm" data-id="${esc(p.author)}" data-name="${esc(p.name)}">${esc(p.name)}</button>`;
const byline = p => `<div class="by">${who(p)} · ${ago(p.created_at)} · ${p.author === BR.me
  ? `<button data-act="del" data-id="${esc(p.id)}">delete</button>` : `<button data-act="report" data-id="${esc(p.id)}">report</button>`}</div>`;
function roomList() {
  const el = $('brlist'); if (!el) return;
  const T = BR.tab;
  if (T === 'chat') {
    const list = postsOf('chat').slice(-150);
    el.innerHTML = list.length ? list.map(p => `<div class="msg${p.author === BR.me ? ' mine' : ''}">${byline(p)}<p>${esc(p.body)}</p>${reacts(p)}</div>`).join('')
      : `<p class="brnote">nobody's said anything yet. say hi.</p>`;
  } else if (T === 'reviews') {
    let list = postsOf('review').filter(p => coffeeBy(p.coffee) && p.stars >= 1 && p.stars <= 5).reverse();
    const c = coffeeBy(BR.coffee); if (c) list = list.filter(p => p.coffee === BR.coffee);
    const avg = list.length ? list.reduce((a, p) => a + p.stars, 0) / list.length : 0;
    el.innerHTML = (c ? `<div class="chips brfilter"><button class="on" data-act="unfilter">${esc(coffeeName(c))} ✕</button>${list.length ? `<span class="cupsm">${cupsText(avg)}</span>` : ''}</div>` : '')
      + (list.length ? list.map(p => { const k = coffeeBy(p.coffee);
        return `<div class="rev"><div class="rk">${esc(roaster(k.r).name)}</div><div class="rh"><b>${esc(coffeeName(k))}</b><span class="cupsm" title="${RATE[p.stars]}">${cupsText(p.stars)}</span></div>${p.body ? `<p>${esc(p.body)}</p>` : ''}${byline(p)}${reacts(p)}</div>`; }).join('')
      : `<p class="brnote">no reviews${c ? ' for this one' : ''} yet. tried it? tell people what you thought.</p>`);
  } else if (T === 'photos') {
    const list = postsOf('photo').filter(p => roomApi.url(p.photo)).reverse();
    el.innerHTML = list.length ? list.map(p => { const k = coffeeBy(p.coffee);
      return `<figure><button data-act="photo" data-id="${esc(p.id)}"><img src="${roomApi.url(p.photo)}" alt="${esc(p.body || 'a bag of coffee')}" loading="lazy"></button>
        <figcaption>${p.body ? esc(p.body) : ''}<span>${k ? esc(coffeeName(k)) + ' · ' : ''}${p.author === BR.me ? 'you' : esc(p.name)}</span></figcaption></figure>`; }).join('')
      : `<p class="brnote">no photos yet. got a bag with a nice cover? show it.</p>`;
  } else if (BR.thread) {
    const t = BR.thread, list = BR.dms.filter(d => (d.author === t.id && d.to_id === BR.me) || (d.author === BR.me && d.to_id === t.id));
    el.innerHTML = `<div class="thead"><button class="nm" data-act="inbox">← all messages</button><span><b>${esc(t.name)}</b>${BR.peers.has(t.id) ? '<small>here now</small>' : ''}</span></div>
      <div class="thread">${list.length ? list.map(d => `<div class="bub${d.author === BR.me ? ' mine' : ''}">${esc(d.body)}<small>${ago(d.created_at)}</small></div>`).join('')
        : `<p class="brnote">say hi to ${esc(t.name)}. only the two of you see this.</p>`}</div>`;
  } else {
    const th = threads();
    el.innerHTML = th.length ? th.map(t => `<button class="th" data-act="dm" data-id="${esc(t.id)}" data-name="${esc(t.name)}"><span><b>${esc(t.name)}</b>${BR.peers.has(t.id) ? ' <small>here now</small>' : ''}<p>${t.last.author === BR.me ? 'you: ' : ''}${esc(t.last.body)}</p></span><span class="tm">${ago(t.last.created_at)}${t.unread ? '<i></i>' : ''}</span></button>`).join('')
      : `<p class="brnote">no messages yet. tap a cat up there, or someone's name, to write to them.</p>`;
  }
}
function threads() {
  const m = new Map();
  for (const d of BR.dms) {
    const o = d.author === BR.me ? d.to_id : d.author, t = m.get(o) || { id: o, name: '', last: null, unread: 0 };
    if (d.author !== BR.me) t.name = cleanName(d.name); else if (!t.name) t.name = cleanName(d.to_name);
    t.last = d; if (d.to_id === BR.me && !d.read) t.unread++; m.set(o, t);
  }
  return [...m.values()].map(t => ({ ...t, name: t.name || 'guest' })).sort((a, b) => b.last.created_at.localeCompare(a.last.created_at));
}
function markRead(other) {
  let any = false; BR.dms.forEach(d => { if (d.author === other && d.to_id === BR.me && !d.read) { d.read = true; any = true; } });
  if (any) roomApi.read(other).catch(() => {}); badge();
}

// ---------- taps in the list ----------
async function roomAct(e) {
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act, id = a.dataset.id;
  if (act === 'dm') { BR.thread = { id, name: a.dataset.name }; roomTab('messages'); }
  else if (act === 'inbox') { BR.thread = null; roomTab(); }
  else if (act === 'unfilter') { BR.coffee = ''; roomList(); }
  else if (act === 'photo') lightbox(id);
  else if (act === 'del') delPost(id);
  else if (act === 'report') reportPost(id);
  else if (act === 'write') { BR.writing = true; reviewTop(); }
  else if (act === 'react') react(id, a.dataset.w);
}
async function delPost(id) {
  if (!confirm('delete this?')) return;
  try { await roomApi.del(id); BR.posts = BR.posts.filter(p => p.id !== id); roomRefresh(); } catch (err) { toast("couldn't delete. try again"); }
}
async function reportPost(id) {
  if (!confirm('report this to Hoa? it disappears for you now.')) return;
  reported.add(id); localStorage.setItem('room.reported', JSON.stringify([...reported]));
  roomApi.report(id).catch(() => {}); toast('thanks. Hoa will have a look'); roomRefresh();
}

// ---------- writing things ----------
async function send(row) {
  try { const r = await roomApi.post({ ...row, name: MYCAT.name }); hit('room_post', { kind: row.kind || 'message', coffee: row.coffee || '' }); addPost(r); roomList(); return true; }
  catch (err) { console.warn(err); toast(/slow/i.test(err.message || '') ? 'slow down a little' : "didn't send. try again"); return false; }
}
function wireForms() {
  const f = $('brname');
  if (f) f.onsubmit = e => { e.preventDefault(); const v = cleanName($('brnm').value); if (!v || v === 'you') return toast('pick another name');
    setName(v); roomTab(); };
  const say = $('brsay');
  if (say) say.onsubmit = async e => { e.preventDefault(); const i = say.querySelector('input'), v = i.value.trim(); if (!v) return;
    i.value = ''; if (await send({ kind: 'chat', body: v })) toBottom(); else i.value = v; };
  const dm = $('brdm');
  if (dm) dm.onsubmit = async e => { e.preventDefault(); const i = dm.querySelector('input'), v = i.value.trim(), t = BR.thread; if (!v || !t) return; i.value = '';
    try { const r = await roomApi.dm({ to_id: t.id, to_name: t.name, name: MYCAT.name, body: v }); hit('room_message'); BR.dms.push(r); roomList(); toBottom(); }
    catch (err) { i.value = v; toast(/slow/i.test(err.message || '') ? 'slow down a little' : "didn't send. try again"); } };
  const pk = $('brpick');
  if (pk) pk.onchange = async () => { const file = pk.files[0]; pk.value = ''; if (!file) return;
    try { BR.draft = await shrink(file, ROOM_LIVE ? 1280 : 720); } catch (err) { return toast("can't open that picture"); }
    drawDraft(); };
}
function reviewTop() {
  const el = $('brtop'); if (!el) return;
  if (!BR.writing) { el.innerHTML = nameGate() || `<button class="add wide" data-act="write">write a review</button>`; wireForms(); return; }
  BR.stars = 0;
  el.innerHTML = `<form class="revform" id="brrev">
    <select class="field" id="brcof">${coffeeOptions(BR.coffee, 'which coffee?')}</select>
    <div class="rate" id="brrate">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-n="${n}" aria-label="${RATE[n]}"></button>`).join('')}<span id="brratet">how was it?</span></div>
    <textarea class="field area" id="brtxt" maxlength="600" placeholder="what did it taste like? how did you brew it?"></textarea>
    <div class="row"><button type="button" class="dice" id="brrevx">cancel</button><button class="add">post review</button></div></form>`;
  $('brrate').onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; BR.stars = +b.dataset.n;
    $('brrate').querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', +x.dataset.n <= BR.stars)); $('brratet').textContent = RATE[BR.stars]; };
  $('brrevx').onclick = () => { BR.writing = false; reviewTop(); };
  $('brrev').onsubmit = async e => {
    e.preventDefault(); const coffee = $('brcof').value;
    if (!coffee) return toast('which coffee was it?'); if (!BR.stars) return toast('tap the circles: how was it?');
    const btn = e.target.querySelector('.add'); btn.disabled = true;
    if (await send({ kind: 'review', coffee, stars: BR.stars, body: $('brtxt').value.trim() || null })) { BR.writing = false; BR.coffee = coffee; reviewTop(); roomList(); }
    btn.disabled = false;
  };
}
// a picked photo, made smaller in the browser before it goes anywhere
async function shrink(file, max) {
  const url = URL.createObjectURL(file), img = new Image(); img.src = url;
  try { await img.decode(); } finally { URL.revokeObjectURL(url); }
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement('canvas');
  cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
  const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0, cv.width, cv.height);
  return cv;
}
function drawDraft() {
  const el = $('brdraft'); if (!el) return;
  if (!BR.draft) { el.innerHTML = ''; return; }
  el.innerHTML = `<form class="revform draft" id="brph"><img src="${BR.draft.toDataURL('image/jpeg', .6)}" alt="your photo">
    <input class="field" id="brcap" maxlength="140" placeholder="say something about it (optional)" autocomplete="off">
    <select class="field" id="brphc">${coffeeOptions('', 'which coffee? (optional)')}</select>
    <div class="row"><button type="button" class="dice" id="brphx">cancel</button><button class="add">post</button></div></form>`;
  $('brphx').onclick = () => { BR.draft = null; drawDraft(); };
  $('brph').onsubmit = async e => {
    e.preventDefault(); const btn = e.target.querySelector('.add'); btn.disabled = true; btn.textContent = 'posting';
    try {
      const photo = await roomApi.photo(BR.draft);
      if (await send({ kind: 'photo', photo, body: $('brcap').value.trim() || null, coffee: $('brphc').value || null })) { BR.draft = null; drawDraft(); return; }
    } catch (err) { console.warn(err); toast("couldn't upload. try again"); }
    btn.disabled = false; btn.textContent = 'post';
  };
}

// ---------- one photo, big ----------
function lightbox(id) {
  const p = BR.posts.find(x => x.id === id), el = $('lightbox'); if (!p) return;
  const k = coffeeBy(p.coffee), mine = p.author === BR.me;
  el.innerHTML = `<button class="x" data-lb="x" aria-label="close"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
    <img src="${roomApi.url(p.photo)}" alt="${esc(p.body || 'a bag of coffee')}">
    <div class="lbtxt">${p.body ? `<p>${esc(p.body)}</p>` : ''}<div class="by">${k ? esc(roaster(k.r).name + ' · ' + coffeeName(k)) + ' · ' : ''}${mine ? 'you' : esc(p.name)} · ${ago(p.created_at)}</div>
      ${reacts(p)}<div class="row">${mine ? `<button class="pill" data-lb="del">delete</button>` : `<button class="pill" data-lb="dm">message ${esc(p.name)}</button><button class="pill ghost" data-lb="report">report</button>`}</div></div>`;
  el.classList.remove('gl'); el.ontouchstart = el.ontouchend = null; el.classList.add('on');
  el.onclick = e => {
    const r = e.target.closest('[data-act=react]'); if (r) return react(p.id, r.dataset.w).then(() => lightbox(id));
    const a = e.target.closest('[data-lb]'), close = () => el.classList.remove('on');
    if (e.target === el || (a && a.dataset.lb === 'x')) return close();
    if (!a) return;
    close();
    if (a.dataset.lb === 'dm') { BR.thread = { id: p.author, name: p.name }; roomTab('messages'); }
    else if (a.dataset.lb === 'del') delPost(p.id);
    else if (a.dataset.lb === 'report') reportPost(p.id);
  };
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('lightbox').classList.remove('on'); });

// ---------- on a coffee's own page: its reviews ----------
function roomCoffeeLine(c) {
  const rs = BR.state === 'ok' ? reviewsOf(ckey(c)) : [], avg = rs.length && rs.reduce((a, p) => a + p.stars, 0) / rs.length;
  return `<div id="drankbox"></div><button class="tune" id="revs">${rs.length ? `<span class="cupsm">${cupsText(avg)}</span><span>${rs.length} review${rs.length > 1 ? 's' : ''} in the back room</span>` : '<span>tried it? write a review</span>'}</button>`;
}
function roomCoffeeWire(c) { $('revs').onclick = e => { e.stopPropagation(); roomCoffeeOpen(c); }; drawDrank(); } // + "I had this", community.js
function roomCoffeeOpen(c) { openRoom('reviews', { coffee: ckey(c), write: !reviewsOf(ckey(c)).length }); }

// ---------- main page: other people's cats, see-through, walking along the ticker ----------
// Only your own cat is solid on the main page. Up to PEEK_MAX of the others (real people with the page open, same presence as
// the back room strip) stand on the ticker at half opacity, behind the buttons and the card (so they never block a tap):
// they sit, look around and stroll a bit. Tap one = name + throw a bean / message, like in the back room.
const PEEK_MAX = 3;
const peeks = [];
// DEMO ONLY: with no back room server (room-config.js empty) 3 made-up visitors fill the spots, so you can see how it looks
// without opening lots of tabs. They go away by themselves once room-config.js is filled in (ROOM_LIVE)
const DEMO_PEEKS = ROOM_LIVE ? [] : ['mila', 'jonas', 'kemal'].map(name => ({ id: 'demo-' + name, name, look: cleanLook(randomLook()), mix: '', reg: false }));
function syncPeeks() {
  const want = [...BR.peers.values()].sort((a, b) => a.id.localeCompare(b.id)).concat(DEMO_PEEKS).slice(0, PEEK_MAX);
  for (let i = peeks.length - 1; i >= 0; i--) { const c = peeks[i];
    if (!want.some(p => p.id === c.peer.id)) { c.el.remove(); peeks.splice(i, 1); cats.splice(cats.indexOf(c), 1); } }
  for (const p of want) {
    let c = peeks.find(c => c.peer.id === p.id);
    if (!c) { c = new Cat({ host: () => $('peeks') }); c.peer = p; c.pk = { st: 'new', t: 0, x: 0 };
      $('peeks').appendChild(c.el); cats.push(c); peeks.push(c); }
    c.peer = p; dressRoomCat(c, p.name, p.look); c.el.setAttribute('aria-label', `${p.name} is here too`);
  }
}
const peekFree = (c, x, w) => peeks.every(o => o === c || o.pk.st === 'new' || Math.abs(o.pk.x - x) > w + 12);
// a spot along the bottom for a cat of width w, not on top of another one
function peekX(c, w, near) {
  for (let n = 0; n < 20; n++) { const x = near != null ? near + (40 + Math.random() * 110) * (Math.random() < .5 ? -1 : 1) : 8 + Math.random() * (innerWidth - 16 - w);
    if (x >= 8 && x <= innerWidth - 8 - w && peekFree(c, x, w)) return x; }
  return null;
}
const peekSit = c => c.sp.play(c.look.kind === 'kitten' ? [['look', 0], ['sat', Infinity]] : [['idle', Infinity]]);
let peekLast = performance.now();
(function peekLoop(t) {
  const dt = Math.min(60, t - peekLast); peekLast = t; requestAnimationFrame(peekLoop);
  if (!peeks.length || roomOn() || galOn() || document.hidden) return;
  const H = $('peeks').offsetHeight;
  for (const c of peeks) {
    const k = c.pk, w = c.w; if (!w) continue;
    if (!c.paused) k.t -= dt;
    if (k.st === 'new') { const x = peekX(c, w); if (x != null) { k.x = x; k.st = 'sit'; k.t = 2000 + Math.random() * 5000; c.el.classList.toggle('flip', Math.random() < .5); peekSit(c); c.el.classList.add('in'); } }
    else if (k.st === 'sit' && k.t <= 0) { const to = peekX(c, w, k.x);
      if (to != null) { k.st = 'walk'; k.to = to; c.el.classList.toggle('flip', to < k.x); c.sp.play([['walk', Infinity]]); } else k.t = 2000; }
    else if (k.st === 'walk' && !c.paused) { k.x += Math.sign(k.to - k.x) * Math.min(26 * dt / 1000, Math.abs(k.to - k.x));
      if (Math.abs(k.to - k.x) < .5) { k.st = 'sit'; k.t = 3000 + Math.random() * 6000; peekSit(c); } }
    c.el.style.transform = `translate(${k.x.toFixed(1)}px, ${(H - c.el.offsetHeight).toFixed(1)}px)`;
    c.sp.step(dt);
  }
})(peekLast);

setTimeout(roomStart, ROOM_LIVE ? 600 : 0);
if (DEMO_PEEKS.length) setTimeout(syncPeeks, 0);
