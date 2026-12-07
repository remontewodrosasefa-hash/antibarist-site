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
        else if (e.key === 'room.profiles') emit({ t: 'profiles', list: Object.values(get('room.profiles', {})) });
        else if (e.key === 'room.boop') { const b = get('room.boop'); if (b) emit({ t: 'boop', ...b }); }
      });
      setInterval(beat, 4000);
      addEventListener('pagehide', () => localStorage.removeItem('room.here:' + id));
      return id;
    },
    async load() { return { posts: get('room.posts', []), dms: get('room.dms', []).filter(d => d.author === id || d.to_id === id),
      marks: get('room.marks', []), visits: get('room.visits', []).length, profiles: Object.values(get('room.profiles', {})) }; },
    async profile(row) { const all = get('room.profiles', {}), r = { ...row, author: id, updated_at: new Date().toISOString() }; all[id] = r; put('room.profiles', all); return r; },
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

// where the email links lead back to: the shop's homepage (inside the desktop phone frame the page itself is about:srcdoc)
const siteUrl = () => (location.protocol === 'about:' ? parent.location.origin : location.origin) + '/';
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
      const [p, d, m, v, f] = await Promise.all([
        sb.from('posts').select('*').order('created_at', { ascending: false }).limit(300),
        sb.from('dms').select('*').order('created_at', { ascending: false }).limit(800), // the rules only return your own
        sb.from('marks').select('*').order('created_at', { ascending: false }).limit(3000),
        sb.from('visits').select('day', { count: 'exact', head: true }), // your own only
        sb.from('profiles').select('*').limit(2000), // no table yet (backroom.sql not run) = no profiles, the rest still works
      ]);
      if (v.error) throw v.error;
      return { posts: must(p).reverse(), dms: must(d).reverse(), marks: must(m), visits: v.count || 0, profiles: f.error ? [] : f.data };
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
    async profile(row) { return must(await sb.from('profiles').upsert({ ...row, updated_at: new Date().toISOString() }, { onConflict: 'author' }).select().single()); },
    // keep your profile: this browser's anonymous account gets an email (confirmed by a link), then the same email logs in anywhere
    async account() { const { data } = await sb.auth.getUser(); const u = data && data.user; return u ? { email: u.email || '', pending: u.new_email || '' } : null; },
    async keep(email) { must(await sb.auth.updateUser({ email }, { emailRedirectTo: siteUrl() })); },
    async login(email) { must(await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: siteUrl() } })); },
    // Telegram pings (supabase/functions/telegram): a one-time token, the bot links it to your Telegram chat on /start <token>
    async pingState() { const r = await sb.from('pings').select('chat_id').maybeSingle(); return !r.error && !!(r.data && r.data.chat_id); },
    async pingLink() { const token = uid().replace(/-/g, ''); must(await sb.from('pings').upsert({ token }, { onConflict: 'author' })); return token; },
    async pingOff() { must(await sb.from('pings').delete().eq('author', id)); },
    // a reservation into Shopify > Customers (supabase/functions/shopify): tag `reserved`, the coffee in the note, not subscribed
    async shopify(b) { must(await sb.functions.invoke('shopify', { body: b })); },
  };
}

// ---------- state ----------
// state: off | wait | ok | down. tab: chat | events | reviews | photos | messages. thread = {id, name} when a conversation is open.
// post = id of the post that's open (its page with all replies). seenAt = when you last looked at the feed, before this visit
const BR = { me: '', posts: [], dms: [], marks: [], visits: 0, peers: new Map(), state: 'off', tab: 'feed', thread: null, post: null, coffee: '', writing: false, stars: 0, draft: null,
  more: 0, seenAt: '', ping: false, profiles: new Map() };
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
  else if (e.t === 'profiles') BR.profiles = new Map(e.list.map(p => [p.author, p]));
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
  try { const d = await roomApi.load(); BR.posts = []; d.posts.forEach(addPost); BR.dms = d.dms; BR.marks = (d.marks || []).filter(okMark);
    BR.profiles = new Map((d.profiles || []).map(p => [p.author, p]));
    if (RC.bot && roomApi.pingState) { const was = BR.ping; BR.ping = await roomApi.pingState().catch(() => was);
      if (BR.ping !== was) { document.querySelectorAll('.pingl').forEach(b => { b.outerHTML = pingLine(); }); if (BR.ping) toast("telegram pings are on"); } }
    roomRefresh(); }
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
    BR.profiles = new Map((d.profiles || []).map(p => [p.author, p])); restoreKept();
    if (RC.bot && roomApi.pingState) BR.ping = await roomApi.pingState().catch(() => false);
    if (!localStorage.getItem('room.seen')) localStorage.setItem('room.seen', new Date().toISOString()); // "new for you" counts from your first visit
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
  roomCrowd(); syncPeeks(); menuCounts(); // the number on Behind the bar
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
  const s = JSON.stringify(m); if (s === lastMeta) return; lastMeta = s; roomApi.here(m); syncRoomCats(); profileSoon();
}
const dressMe = me.dress.bind(me); me.dress = () => { dressMe(); announce(); };

// ---------- the page (under the menu, own address #backroom so the phone's back button closes it) ----------
// Tabs (Dec 2026, to feel like a real social app): feed = chat lines + bag photos + what people do (had a coffee, going to an
// event), newest first. events and reviews stay their own tabs. messages = private threads (+ telegram pings).
// Every post (feed, photo, review) has a like and replies; tap it = its own page with all the replies.
// Tap anyone's name, avatar or cat = their profile.
let roomPushed = false;
const TABS = ['feed', 'events', 'reviews', 'messages'];
function openRoom(tab, o = {}) {
  if (tab) { BR.tab = tab; BR.thread = o.thread || null; BR.post = o.post || null; }
  if ('coffee' in o) BR.coffee = o.coffee;
  BR.writing = !!o.write; BR.preStars = o.stars || 0;
  if (!roomOn()) { BR.seenAt = localStorage.getItem('room.seen') || new Date().toISOString(); BR.more = 0; } // "new for you" = since your last visit, kept for this one
  // coming from a coffee page / the radio (rate it): they fade out together in their own order, so the room shows through in
  // one fade (Remon, 7 Dec 2026: the radio popped up in front of the fading coffee page)
  if ($('coffee').classList.contains('on') || (typeof lsOn === 'function' && lsOn())) {
    document.body.classList.add('toroom'); clearTimeout(openRoom.t); openRoom.t = setTimeout(() => document.body.classList.remove('toroom'), 400); }
  closeCoffee(); closePop(); $('sheet').classList.remove('on');
  // from coffee + music (rate it on a coffee opened there): the radio sits on top (z 45), so it steps aside or the room opens unseen
  // under it. (Back from the room then lands on the shelves, not the radio.)
  if (typeof closeListen === 'function') closeListen(true);
  if (location.hash !== '#backroom') { history.pushState(null, '', '#backroom'); roomPushed = true; }
  document.body.classList.add('inroom');
  $('backroom').innerHTML = `<div id="br">
    <div class="brhero"><div class="brcap"><h1>the regulars' corner</h1><p>who's here, what they're drinking, what's coming up.</p></div></div>
    <div class="rtiles"><button class="rdress" id="rdress" aria-label="you: your profile and your cat">${DRESS_ICON}<span><b>you</b><small>your profile</small></span></button>
    <div class="rradio" id="rradio"><button class="rrdial" id="rrplay"><i class="rrring"></i><i class="rrdot"></i><span class="rrbtn"></span></button>
      <button class="rrtext" id="rropen" aria-label="open coffee radio"><b>coffee radio</b><small id="rrline"></small></button></div></div>
    <div id="brvote"></div>
    <div class="seg brtabs" id="brtabs">${TABS.map(t => `<button data-t="${t}">${t}<i></i></button>`).join('')}</div>
    <div id="brbody"></div>
    <div class="rdock"><div class="room" id="room"></div></div></div>`;
  $('backroom').scrollTop = 0; $('backroom').onscroll = heroMenu; heroMenu();
  document.querySelectorAll('.w').forEach(w => w.classList.toggle('on', w.dataset.go === 'backroom'));
  roomCats.forEach(c => { $('room').appendChild(c.el); c.draw(); }); roomCrowd();
  $('brtabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { BR.thread = null; BR.post = null; BR.writing = false; roomTab(b.dataset.t); sbox().scrollTop = 0; } };
  $('brbody').onclick = roomAct;
  $('rdress').onclick = () => openProfile(BR.me);
  $('rropen').onclick = () => { hit('listen_open', { from: 'backroom' }); openListen(radioCoffee()); };
  $('rrplay').onclick = () => { const c = radioCoffee(); tuneState !== 'off' ? stopRadio() : play({ ...mixFor(c), ckey: ckeyOf(c) }); };
  radioTile();
  syncRoomCats(); roomCount(); badge(); drawVote(); roomTab();
}
// the black top like the landing page (Remon, 6 Dec 2026): the menu sits on it, see-through with white words, until the headline would
// slide under it
function heroMenu() {
  const c = document.querySelector('#br .brcap'), m = $('menuline');
  document.body.classList.toggle('brover', !!c && roomOn() && c.getBoundingClientRect().top > m.getBoundingClientRect().bottom);
}
function closeRoom(fromHistory) {
  if (!roomOn()) return;
  document.body.classList.remove('inroom', 'brover'); $('backroom').innerHTML = '';
  document.querySelectorAll('.w').forEach(w => w.classList.toggle('on', w.dataset.go === 'roasters'));
  if (!fromHistory && location.hash === '#backroom') { if (roomPushed) history.back(); else history.replaceState(null, '', location.pathname + location.search); }
  roomPushed = false; place();
}
addEventListener('popstate', () => { if (location.hash === '#backroom') roomOn() || openRoom(); else closeRoom(true); });
// reserve() (app.js): the email also goes into Shopify > Customers. Only with shop: true in room-config.js (the function is set up)
// and the back room live (the visitor's anonymous account proves it's someone on the site). 'ok' | 'fail' | 'off'
const shopCustomer = (email, coffee) => !RC.shop || !roomApi || !roomApi.shopify || BR.state !== 'ok' ? Promise.resolve('off')
  : roomApi.shopify({ email, coffee }).then(() => 'ok', () => 'fail');

// ---------- postcard from antibarist: the email sign-up (Remon, 6 + 7 Dec 2026) ----------
// A stamp bottom right on the shelves (#postBtn, drawn by postTile()). Its goal is the email (Remon, 7 Dec 2026). Tap = the sheet:
// the back of an A6 postcard (white paper) with the email on its address line, on a sheet in the stamp's colours, then a tick box
// "send me emails" (like Frameworks' sign-up; it's the consent). The email joins Shopify > Customers as a subscriber via shopPost(), tag: postcard.
// No double opt-in (Remon, 7 Dec 2026: switched off in Shopify). A 10% stamgast card (+ Google Wallet) was tried and taken out
// for now: maybe later. localStorage: postcard = signed up (date), postcardTo = the address shortened.
// the stamp: the whole stamp, perforated edge too, in one shelf coffee's flavour colours (like its coffee page). No bag photos,
// no white paper, no frame line inside (Remon: too busy). A different coffee each visit; everywhere shows the same one.
const stampCoffee = (l => l[Math.floor(Math.random() * l.length)])(COFFEES.filter(c => (c.notes || []).length));
const stampCols = () => stampCoffee ? coffeeColours(stampCoffee) : { bg: '#111', fg: '#F7F7F5' };
function stampHTML(big) {
  const c = stampCoffee, C = stampCols(), cap = c ? `<em>${esc(c.n)}${c.o ? ' · ' + esc(c.o) : ''}</em>` : '';
  return `<span class="pst${big ? ' big' : ''}" style="background:${C.bg};color:${C.fg}" aria-hidden="true"><span class="pstin">${big
    ? `<small class="pstyr">berlin/2026</small><i class="pstcat"></i>${cap}`
    : `<small>postcard</small><i class="pstcat"></i><small id="rposts"></small>`}</span></span>`;
}
function postTile() {
  const b = $('postBtn'); if (!b) return;
  const on = !!localStorage.getItem('postcard');
  if (!b.firstChild) { b.innerHTML = stampHTML(); b.onclick = postcard; }
  $('rposts').textContent = on ? 'signed up' : 'sign up';
  b.setAttribute('aria-label', on ? "postcard from antibarist: you're signed up" : 'postcard from antibarist: sign up for our emails');
}
// the postmark over the stamp: a ring with "antibarist · frameworks berlin ·" round it, today's date, wavy lines
const postmark = () => { const d = new Date(), dd = [d.getDate(), d.getMonth() + 1, d.getFullYear() % 100].map(pad).join('.');
  return `<svg class="pcpm" viewBox="0 0 124 64" aria-hidden="true"><circle cx="32" cy="32" r="29"/><circle cx="32" cy="32" r="17"/>
    <path id="pcarc" d="M32 32m-23 0a23 23 0 1 1 46 0a23 23 0 1 1-46 0" stroke="none"/><text class="pcarc"><textPath href="#pcarc">antibarist · frameworks berlin ·</textPath></text>
    <text class="pcday" x="32" y="35" text-anchor="middle">${dd}</text>${[20, 32, 44].map(y => `<path d="M64 ${y}q7.5-5 15 0t15 0t15 0t15 0"/>`).join('')}</svg>`; };
// The sheet = the back of a real postcard (Remon, 7 Dec 2026: the form felt generic): title + the stamp with a postmark on it,
// a dividing line with the message left and "from" on ruled lines right, then the "to" line (the email) and the tick box.
// Around it the sheet is frosted glass in the stamp coffee's colours.
function postcard() {
  const done = !!localStorage.getItem('postcard'), to = localStorage.getItem('postcardTo'), C = stampCols();
  hit('postcard_open', { done });
  sheet(`<div class="pcard">
    <div class="pchead"><h2>postcard from antibarist</h2><span class="pcstamp">${stampHTML(true)}${postmark()}</span></div>
    <div class="pcmid"><div class="pcmsg">${done ? `<p>you're signed up. your 10% card is in your inbox: show it at the counter.</p>`
      : `<p>new bags on the shelf, recipes, beautiful packaging and where we pop up next.</p><p class="pcno">no ads. no spam. leave any time.</p>`}</div>
      <div class="pcfrom"><small>from</small><i>hoa</i><i>antibarist</i><i>frameworks berlin</i></div></div>
    ${done ? `<div class="pcline"><span>to</span><b>${esc(to || 'you')}</b></div>`
      : `<form id="pcform"><div class="pcline"><label for="pcmail">to</label><input id="pcmail" type="email" required placeholder="your email" autocomplete="email" inputmode="email" enterkeyhint="send"></div>
      <label class="pcok"><input type="checkbox" id="pcok" required><span>send me emails from antibarist</span></label></form>`}</div>
    ${done ? '' : `<button class="pill big pcsend" form="pcform">send me postcards + 10%</button>`}
    <p class="rpriv">what we do with your email: <button data-legal="datenschutz">datenschutz</button></p>`);
  const box = $('sheetBody').parentNode;
  box.classList.add('pcsheet'); box.classList.toggle('pcdark', C.fg !== '#111111'); box.style.setProperty('--pcbg', C.bg); box.style.color = C.fg;
  const f = $('pcform'); if (!f) return;
  f.onsubmit = e => {
    e.preventDefault();
    const b = document.querySelector('.pcsend'), email = $('pcmail').value.trim();
    b.disabled = true; b.textContent = 'sending…';
    // the ticked box is the consent (no confirm email any more, Remon 7 Dec 2026)
    shopPost('customer', { 'contact[email]': email, 'contact[tags]': 'postcard' }, 'postcard').then(s => {
      if (s === 'fail') { b.disabled = false; b.textContent = 'send me postcards + 10%'; return toast("that didn't go through. try again"); }
      localStorage.setItem('postcard', new Date().toISOString()); localStorage.setItem('postcardTo', maskMail(email));
      hit('postcard_signup', {});
      postcard(); postTile();
    });
  };
}
postTile(); // the shelves were drawn before this file loaded

// ---------- coffee radio behind the bar (Remon, 7 Dec 2026: moved here from the shelves, looks like the dial on coffee + music) ----------
// A grey tile next to "you": a small dial in a coffee's flavour colour (the one playing, else this visit's stamp coffee) with
// its play button in the middle (tap = that coffee's mixtape, again = stop), then "coffee radio" + what's on. Tap the words =
// coffee + music (listen.js), starting on that coffee.
const radioCoffee = () => (tuneState !== 'off' && tune.ckey && COFFEES.find(c => ckeyOf(c) === tune.ckey)) || stampCoffee || COFFEES[0];
const RR_PLAY = '<svg width="12" height="14" viewBox="0 0 18 20" aria-hidden="true"><path d="M2 1.5v17L17 10z" fill="currentColor"/></svg>';
const RR_STOP = '<svg width="11" height="11" viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="1" width="14" height="14" rx="2" fill="currentColor"/></svg>';
function radioTile() {
  const d = $('rrplay'); if (!d) return;
  const c = radioCoffee(), on = tuneState !== 'off', dc = coffeeColours(c).cs[0] || '#2A2A2A';
  d.style.setProperty('--dc', dc);
  d.style.setProperty('--di', contrast(dc, '#F7F7F5') >= contrast(dc, '#111111') ? '#F7F7F5' : '#111111');
  d.querySelector('.rrbtn').innerHTML = on ? RR_STOP : RR_PLAY;
  d.setAttribute('aria-label', on ? 'stop the music' : `play music for ${c.n}`);
  d.classList.toggle('wait', tuneState === 'wait');
  const t = $('rradio'); t.style.setProperty('--dc', dc); t.style.setProperty('--di', d.style.getPropertyValue('--di')); t.classList.toggle('on', on);
  $('rrline').innerHTML = on ? `${BARS}<span>${esc(tune.name)}${withOthers()}</span>` : '<span>music to match the coffee</span>';
}
{ const base = radioUI; radioUI = function () { base(); radioTile(); }; }


const openThread = p => openRoom('messages', { thread: { id: p.id, name: p.name } });
const viewing = id => roomOn() && $('br') && BR.tab === 'messages' && BR.thread && BR.thread.id === id;
const nameGate = stick => MYCAT.name !== 'you' ? '' : `<form class="compose${stick ? ' stick' : ''}" id="brname"><input id="brnm" maxlength="12" placeholder="your name first" autocomplete="off" required><button class="pill big">ok</button></form>`;
const sendBox = (id, ph) => nameGate(true) || `<form class="compose stick" id="${id}"><input maxlength="600" placeholder="${esc(ph)}" autocomplete="off" enterkeyhint="send"><button class="pill big">send</button></form>`;
const CAM = `<svg width="20" height="18" viewBox="0 0 20 18" fill="none"><path d="M2 5.5h3.5L7 3h6l1.5 2.5H18v10H2z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="10" cy="10" r="3" stroke="currentColor" stroke-width="1.6"/></svg>`;
const HEART = on => `<svg width="16" height="15" viewBox="0 0 16 15" aria-hidden="true"><path d="M8 13.4S1.4 9.5 1.4 5a3.3 3.3 0 0 1 6.6-1.6A3.3 3.3 0 0 1 14.6 5c0 4.5-6.6 8.4-6.6 8.4z" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
const BUBBLE = `<svg width="16" height="15" viewBox="0 0 16 15" fill="none" aria-hidden="true"><path d="M2 2.5h12v7.5H7l-3.5 3v-3H2z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
const clip = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
const postWord = p => ({ chat: 'post', photo: 'photo', review: 'review', reply: 'reply' })[p.kind] || 'post';

function roomTab(t) {
  if (t && t !== BR.tab) hit('room_tab', { tab: t });
  if (t) BR.tab = t;
  document.querySelectorAll('#brtabs [data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === BR.tab));
  const b = $('brbody'); if (!b) return;
  if (BR.state !== 'ok') { b.innerHTML = `<p class="brnote">${BR.state === 'down' ? "can't reach the back room right now. try again in a bit." : 'opening the back room'}</p>`; return; }
  const T = BR.tab, P = BR.post && postBy(BR.post); if (!P) BR.post = null;
  b.innerHTML = P ? `<div id="brlist" class="dmlist"></div>${sendBox('brre', 'reply to ' + (P.author === BR.me ? 'your ' + postWord(P) : nameFor(P.author, P.name)))}`
    : T === 'feed' ? `<div id="brtop"></div><div id="brdraft"></div><div id="brlist"></div>`
    : T === 'events' ? `<div id="evlist"></div>` // community.js: who's going
    : T === 'reviews' ? `<div id="brtop"></div><div id="brlist"></div>`
    : `<div id="brlist"${BR.thread ? ' class="dmlist"' : ''}></div>${BR.thread ? sendBox('brdm', 'message ' + BR.thread.name) : ''}`;
  if (!P && T === 'feed') { feedTop(); drawDraft(); }
  if (!P && T === 'reviews') reviewTop();
  if (!P && T === 'events') return drawEvents();
  wireForms(); roomList();
  if (BR.thread) toBottom();
  if (BR.thread) markRead(BR.thread.id);
}
function roomCount() {
  const n = BR.peers.size, el = $('roomcount'); if (!el) return;
  const l = [...BR.peers.values()].filter(p => p.mix).length + (tuneState !== 'off' ? 1 : 0);
  el.textContent = (n ? `${n + 1} here · tap a cat to say hi` : 'just you right now') + (n && l ? ` · ${l} listening` : '') + (ROOM_LIVE ? '' : ' · demo');
}
function badge() {
  const n = unread(), f = BR.state === 'ok' ? newForYou() : 0;
  document.querySelector('.w[data-go=backroom]').classList.toggle('dot', n + f > 0);
  [['messages', n], ['feed', f]].forEach(([t, k]) => { const i = document.querySelector(`#brtabs [data-t=${t}] i`); if (i) { i.textContent = k || ''; i.classList.toggle('on', k > 0); } });
}
function roomRefresh() {
  badge(); if (!$('br') || !roomOn()) return;
  roomCount(); drawVote();
  const s = sbox(), near = s.scrollHeight - s.scrollTop - s.clientHeight < 120;
  if (BR.tab === 'events' && !BR.post) drawEvents(); else if ($('brlist')) roomList(); else roomTab();
  if (near && (BR.thread || BR.post)) toBottom();
}
const toBottom = () => requestAnimationFrame(() => { const s = sbox(); s.scrollTop = s.scrollHeight; });

// ---------- people: name + cat for anyone, even when they're not here right now ----------
// their cat = the look they're showing now (here), else the one saved with their latest post or tick, else a cat made from their id
// (always the same one), so everyone has a face
const SEEDED = new Map();
function seedLook(id) {
  if (SEEDED.has(id)) return SEEDED.get(id);
  let h = 2166136261; for (const ch of String(id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const r = Math.random; Math.random = () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let L; try { L = cleanLook(randomLook()); } finally { Math.random = r; }
  SEEDED.set(id, L); return L;
}
const latestBy = id => { let best = null; for (const x of BR.posts) if (x.author === id && (!best || x.created_at > best.created_at)) best = x;
  for (const x of BR.marks) if (x.author === id && x.look && (!best || x.created_at > best.created_at)) best = x; return best; };
function lookFor(id) {
  if (id === BR.me) return me.look;
  const pr = BR.peers.get(id); if (pr) return pr.look;
  const pf = BR.profiles.get(id); if (pf && pf.look) return cleanLook(pf.look);
  let best = null; for (const x of BR.posts.concat(BR.marks)) if (x.author === id && x.look && (!best || x.created_at > best.created_at)) best = x;
  return best ? cleanLook(best.look) : seedLook(id);
}
function nameFor(id, fallback) {
  if (id === BR.me) return MYCAT.name === 'you' ? 'you' : MYCAT.name;
  const pr = BR.peers.get(id); if (pr && pr.name !== 'guest') return pr.name;
  const pf = BR.profiles.get(id); if (pf && pf.name) return cleanName(pf.name);
  const l = latestBy(id); return cleanName((l && l.name) || fallback) || 'guest';
}
const avatar = (id, name, via) => via ? `<span class="av tg" aria-hidden="true">tg</span>`
  : `<button class="av" data-act="profile" data-id="${esc(id)}" data-name="${esc(name || '')}" aria-label="${id === BR.me ? 'your profile' : esc(name || 'their') + "'s profile"}"><canvas data-who="${esc(id)}"></canvas></button>`;
// an avatar = their cat's face: the sprite drawn big in a circle, centred on the head (head anchors from cats-data.js)
function paintAvatars(el) {
  el.querySelectorAll('canvas[data-who]').forEach(cv => {
    const sp = new Sprite(lookFor(cv.dataset.who), cv); sp.still();
    const S = SPR[sp.kind], an = sp.kind === 'kitten' ? S.anchor : S.anchor[sp.look.coat] || [], [hx, ay, fx] = an[sp.f] || [S.w / 2, 2, S.w / 2], ax = hx, box = cv.parentElement.clientWidth || 36, k = box / 17;
    cv.style.width = cv.width * k + 'px'; cv.style.left = box / 2 - (ax + 2) * k + 'px'; cv.style.top = box / 2 - (ay + PAD + (sp.kind === 'kitten' ? 6 : 4)) * k + 'px';
  });
}
const who = p => p.via === 'telegram' ? `<b class="nm tgn">${esc(p.name)}</b><small>telegram</small>`
  : `<button class="nm" data-act="profile" data-id="${esc(p.author)}" data-name="${esc(p.name)}">${p.author === BR.me ? 'you' : esc(p.name)}</button>`;

// ---------- lists ----------
// one post (chat line, photo, review or reply): avatar, name, time, what they said, like + replies
function card(p, o = {}) {
  const k = coffeeBy(p.coffee), mine = p.author === BR.me, rp = p.kind === 'reply', img = p.kind === 'photo' && roomApi.url(p.photo);
  const likes = marksOf('react', p.id + '|like'), liked = likes.some(m => m.author === BR.me), rs = rp ? [] : repliesOf(p.id);
  return `<article class="post${rp ? ' rp' : ''}${o.open ? ' open' : ''}">${avatar(p.author, p.name, p.via)}<div class="pb">
    <div class="ph">${who(p)}<span>${ago(p.created_at)}</span></div>
    ${p.kind === 'review' && k ? `<div class="rh"><b>${esc(coffeeName(k))}</b><span class="cupsm" title="${RATE[p.stars]}">${cupsText(p.stars)}</span></div><div class="rk">${esc(roaster(k.r).name)} · ${RATE[p.stars]}</div>` : ''}
    ${p.body ? `<p>${esc(p.body)}</p>` : ''}
    ${img ? `<button class="pimg" data-act="photo" data-id="${esc(p.id)}"><img src="${img}" alt="${esc(p.body || 'a bag of coffee')}" loading="lazy"></button>${k ? `<div class="rk">${esc(roaster(k.r).name + ' · ' + coffeeName(k))}</div>` : eventOfPost(p) ? `<div class="rk">at ${esc(eventOfPost(p).name)}</div>` : ''}` : ''}
    <div class="acts"><button data-act="like" data-id="${esc(p.id)}" class="${liked ? 'on' : ''}" aria-pressed="${liked}" aria-label="like" title="${esc(likes.map(m => m.author === BR.me ? 'you' : m.name).join(', '))}">${HEART(liked)}<span>${likes.length || ''}</span></button>
      ${rp ? '' : `<button data-act="open" data-id="${esc(p.id)}" aria-label="reply">${BUBBLE}<span>${rs.length || 'reply'}</span></button>`}
      ${mine ? `<button class="sm" data-act="del" data-id="${esc(p.id)}">delete</button>` : p.via ? '' : `<button class="sm" data-act="report" data-id="${esc(p.id)}">report</button>`}</div>
    ${o.preview && rs.length ? `<button class="rpv" data-act="open" data-id="${esc(p.id)}">${rs.slice(-2).map(r => `<span><b>${r.author === BR.me ? 'you' : esc(r.name)}</b> ${esc(clip(r.body, 90))}</span>`).join('')}${rs.length > 2 ? `<small>see all ${rs.length} replies</small>` : ''}</button>` : ''}
  </div></article>`;
}
// a small grey line in the feed for things people do without posting
function actLine(m) {
  const k = m.kind === 'drank' && coffeeBy(m.ref), e = m.kind === 'going' && EVENTS.find(x => x.id === m.ref);
  const what = k ? `had the <b>${esc(coffeeName(k))}</b> from ${esc(roaster(k.r).name)}` : `is going to <b>${esc(e.name)}</b>`;
  return `<div class="act">${avatar(m.author, m.name)}<p>${who({ author: m.author, name: m.name })} ${what} <span>· ${ago(m.created_at)}</span></p></div>`;
}
const FEED_ACTS = 14 * 864e5; // "had this" + "going" show in the feed for two weeks
function feedItems() {
  const posts = BR.posts.filter(p => okPost(p) && (p.kind === 'chat' || (p.kind === 'photo' && roomApi.url(p.photo))));
  const acts = BR.marks.filter(m => ((m.kind === 'drank' && coffeeBy(m.ref)) || (m.kind === 'going' && EVENTS.some(e => e.id === m.ref))) && Date.now() - new Date(m.created_at) < FEED_ACTS);
  return posts.map(p => ({ t: p.created_at, p })).concat(acts.map(m => ({ t: m.created_at, m }))).sort((a, b) => b.t.localeCompare(a.t));
}
// likes and replies on your posts, newest first
function forYou() {
  const mine = new Set(BR.posts.filter(p => p.author === BR.me).map(p => p.id));
  const rs = BR.posts.filter(p => p.kind === 'reply' && mine.has(p.parent) && p.author !== BR.me && okPost(p))
    .map(p => ({ t: p.created_at, name: p.name, pid: p.parent, txt: `replied: "${clip(p.body, 60)}"` }));
  const ls = BR.marks.filter(m => m.kind === 'react' && m.author !== BR.me && m.ref.endsWith('|like') && mine.has(m.ref.split('|')[0]))
    .map(m => { const p = postBy(m.ref.split('|')[0]); return p && { t: m.created_at, name: m.name, pid: p.kind === 'reply' ? p.parent : p.id, txt: `liked your ${postWord(p)}` }; }).filter(Boolean);
  return rs.concat(ls).sort((a, b) => b.t.localeCompare(a.t));
}
const newForYou = () => { const s = localStorage.getItem('room.seen') || ''; return s ? forYou().filter(x => x.t > s).length : 0; };
function forYouBox() {
  const l = forYou().filter(x => x.t > BR.seenAt); if (!l.length) return '';
  return `<div class="foryou"><h4>new for you</h4>${l.slice(0, 5).map(x => `<button data-act="open" data-id="${esc(x.pid)}"><span><b>${esc(cleanName(x.name) || 'someone')}</b> ${esc(x.txt)}</span><small>${ago(x.t)}</small></button>`).join('')}</div>`;
}
function feedTop() {
  const el = $('brtop'); if (!el) return;
  el.innerHTML = nameGate() || `<form class="compose feedsay" id="brsay"><input maxlength="600" placeholder="say something" autocomplete="off" enterkeyhint="send">
    <label class="phbtn" aria-label="share a photo of a bag">${CAM}<input type="file" accept="image/*" id="brpick" hidden></label><button class="pill big">post</button></form>`;
  wireForms();
}
function roomList() {
  const el = $('brlist'); if (!el) return;
  const T = BR.tab;
  if (BR.post) {
    const p = postBy(BR.post); if (!p) { BR.post = null; return roomTab(); }
    const rs = repliesOf(p.id);
    el.innerHTML = `<div class="thead"><button class="nm" data-act="back">← ${T === 'reviews' ? 'reviews' : 'feed'}</button></div>${card(p, { open: true })}
      <div class="replies">${rs.length ? rs.map(r => card(r)).join('') : `<p class="brnote">no replies yet.</p>`}</div>`;
  } else if (T === 'feed') {
    const items = feedItems(), n = 40 + BR.more;
    el.innerHTML = forYouBox() + (items.length ? items.slice(0, n).map(x => x.p ? card(x.p, { preview: true }) : actLine(x.m)).join('')
      + (items.length > n ? `<button class="dice wide more" data-act="more">show older</button>` : '') : `<p class="brnote">nothing here yet. say hi, or share a photo of a bag.</p>`);
    localStorage.setItem('room.seen', new Date().toISOString()); badge();
  } else if (T === 'reviews') {
    let list = postsOf('review').filter(p => coffeeBy(p.coffee) && p.stars >= 1 && p.stars <= 5).reverse();
    const c = coffeeBy(BR.coffee); if (c) list = list.filter(p => p.coffee === BR.coffee);
    const avg = list.length ? list.reduce((a, p) => a + p.stars, 0) / list.length : 0;
    el.innerHTML = (c ? `<div class="chips brfilter"><button class="on" data-act="unfilter">${esc(coffeeName(c))} ✕</button>${list.length ? `<span class="cupsm">${cupsText(avg)}</span>` : ''}</div>` : '')
      + (list.length ? list.map(p => card(p, { preview: true })).join('') : `<p class="brnote">no reviews${c ? ' for this one' : ''} yet. tried it? tell people what you thought.</p>`);
  } else if (BR.thread) {
    const t = BR.thread, list = BR.dms.filter(d => (d.author === t.id && d.to_id === BR.me) || (d.author === BR.me && d.to_id === t.id));
    el.innerHTML = `<div class="thead"><button class="nm" data-act="inbox">← all messages</button><button class="thwho" data-act="profile" data-id="${esc(t.id)}" data-name="${esc(t.name)}"><span class="av"><canvas data-who="${esc(t.id)}"></canvas></span><b>${esc(t.name)}</b>${BR.peers.has(t.id) ? '<small>here now</small>' : ''}</button></div>
      <div class="thread">${list.length ? list.map(d => `<div class="bub${d.author === BR.me ? ' mine' : ''}">${esc(d.body)}<small>${ago(d.created_at)}</small></div>`).join('')
        : `<p class="brnote">say hi to ${esc(t.name)}. only the two of you see this.</p>`}</div>`;
  } else {
    const th = threads();
    el.innerHTML = pingLine() + (th.length ? th.map(t => `<button class="th" data-act="dm" data-id="${esc(t.id)}" data-name="${esc(t.name)}"><span class="av"><canvas data-who="${esc(t.id)}"></canvas></span><span><b>${esc(t.name)}</b>${BR.peers.has(t.id) ? ' <small>here now</small>' : ''}<p>${t.last.author === BR.me ? 'you: ' : ''}${esc(t.last.body)}</p></span><span class="tm">${ago(t.last.created_at)}${t.unread ? '<i></i>' : ''}</span></button>`).join('')
      : `<p class="brnote">no messages yet. tap a cat up there, or someone's name, to write to them.</p>`);
  }
  paintAvatars(el);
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
  else if (act === 'profile') openProfile(id, a.dataset.name);
  else if (act === 'open') openPost(id);
  else if (act === 'back') { BR.post = null; roomTab(); }
  else if (act === 'like') like(id);
  else if (act === 'more') { BR.more += 40; roomList(); }
  else if (act === 'ping') pingToggle();
  else if (act === 'inbox') { BR.thread = null; roomTab(); }
  else if (act === 'unfilter') { BR.coffee = ''; roomList(); }
  else if (act === 'photo') lightbox(id);
  else if (act === 'del') delPost(id);
  else if (act === 'report') reportPost(id);
  else if (act === 'write') { BR.writing = true; reviewTop(); }
}
// a post's own page: the post, all its replies (oldest first), a reply box at the bottom
function openPost(id) {
  const p = postBy(id); if (!p) return;
  if (p.kind === 'reply') return openPost(p.parent);
  if (roomOn() && BR.post === id) { const i = $('brre') && $('brre').querySelector('input'); if (i) i.focus(); return; }
  hit('post_open', { kind: p.kind });
  const tab = p.kind === 'review' ? 'reviews' : 'feed';
  if (!roomOn()) openRoom(tab, { post: id }); else { BR.thread = null; BR.post = id; BR.tab = tab; roomTab(); }
  sbox().scrollTop = 0;
}
async function delPost(id) {
  if (!confirm('delete this?')) return;
  try { await roomApi.del(id); BR.posts = BR.posts.filter(p => p.id !== id && p.parent !== id); if (BR.post === id) { BR.post = null; roomTab(); } roomRefresh(); } catch (err) { toast("couldn't delete. try again"); }
}
async function reportPost(id) {
  if (!confirm('report this to Hoa? it disappears for you now.')) return;
  reported.add(id); localStorage.setItem('room.reported', JSON.stringify([...reported]));
  roomApi.report(id).catch(() => {}); toast('thanks. Hoa will have a look'); roomRefresh();
}

// ---------- profiles: tap a name, an avatar or a cat; your own = the "you" pill in the cat strip ----------
// Saved in the profiles table: name, cat look, and what you fill in (a line about you, favourite coffee, how you brew at home).
// The stamp card = every coffee on the shelf, stamped once you've tapped "I had this" on it.
const BREWS = [['v60', 'V60'], ['aeropress', 'AeroPress'], ['espresso', 'espresso'], ['french press', 'French press'], ['counter', 'only at the counter']];
const brewName = v => (BREWS.find(b => b[0] === v) || [])[1] || '';
const myProfile = () => BR.profiles.get(BR.me) || {};
// your name + cat go into your profile whenever they change (only once you've picked a name or filled something in)
let profT = 0;
function profileSoon() {
  if (BR.state !== 'ok' || !roomApi.profile || (MYCAT.name === 'you' && !BR.profiles.has(BR.me))) return;
  clearTimeout(profT); profT = setTimeout(() => saveProfile({}).catch(() => {}), 2500);
}
async function saveProfile(patch) {
  const cur = myProfile(), row = { name: MYCAT.name === 'you' ? null : MYCAT.name, look: lookOf(), bio: cur.bio || null, fav: cur.fav || null, brew: cur.brew || null, ...patch };
  const r = await roomApi.profile(row); BR.profiles.set(BR.me, r); return r;
}
// logged in with a kept profile on a new phone (or after clearing the browser): bring back your cat + name
function restoreKept() {
  const last = localStorage.getItem('room.uid'), pf = BR.profiles.get(BR.me); localStorage.setItem('room.uid', BR.me);
  if (!pf || last === BR.me) return;
  Object.assign(MYCAT, pf.look ? fixLook({ ...MYCAT, ...pf.look }) : {}, pf.name ? { name: cleanName(pf.name) } : {});
  localStorage.setItem('mycat', JSON.stringify(MYCAT)); myName = MYCAT.name; me.dress();
  if (pf.name) toast(`welcome back, ${cleanName(pf.name)}`);
}
// the shelf, in shelf order, stamped where they had it
function stampCard(id, mine) {
  const had = new Set(BR.marks.filter(m => m.kind === 'drank' && m.author === id).map(m => m.ref));
  const order = SHELF_TOP.concat(ROASTERS.map(r => r.id).filter(x => !SHELF_TOP.includes(x)));
  const list = order.flatMap(coffeesOf), n = list.filter(c => had.has(ckey(c))).length;
  return `<h3>stamp card · ${n} of ${list.length}${mine && n < list.length ? ' · tap one to try it' : ''}</h3><div class="stamps">${list.map(c => { const r = roaster(c.r), img = c.img || r.img, on = had.has(ckey(c));
    return `<button class="stamp${on ? ' on' : ''}" data-pf="coffee" data-k="${esc(ckey(c))}" aria-label="${esc(c.n)}${on ? ', had it' : ''}" title="${esc(c.n)}"><span style="background-image:url('${img.includes('/cut/') ? img.replace('/cut/', '/cut/trim/') : img}')"></span>${on ? '<i aria-hidden="true"></i>' : ''}</button>`; }).join('')}</div>`;
}
function openProfile(id, name, edit) {
  if (!id) return; closePop();
  const mine = id === BR.me, peer = BR.peers.get(id), nm = mine ? nameFor(id) : nameFor(id, name), live = BR.state === 'ok', pf = (live && BR.profiles.get(id)) || {};
  const posts = live ? BR.posts.filter(p => p.author === id && okPost(p)) : [];
  const photos = posts.filter(p => p.kind === 'photo' && roomApi.url(p.photo)).reverse();
  const revs = posts.filter(p => p.kind === 'review' && coffeeBy(p.coffee)).reverse(), said = posts.filter(p => p.kind === 'chat').reverse();
  const going = live ? BR.marks.filter(m => m.author === id && m.kind === 'going').map(m => EVENTS.find(e => e.id === m.ref)).filter(Boolean) : [];
  const stamps = live ? new Set(BR.marks.filter(m => m.kind === 'drank' && m.author === id && coffeeBy(m.ref)).map(m => m.ref)).size : 0;
  const meta = [mine ? `this is you · ${BR.peers.size ? `${BR.peers.size + 1} here · tap a cat to say hi` : 'just you right now'}` : peer ? 'here now' : '', (mine ? isRegular() : peer && peer.reg) ? 'regular' : '', peer && peer.mix ? 'listening to ' + peer.mix : ''].filter(Boolean).join(' · ');
  const fav = coffeeBy(pf.fav), facts = [pf.brew ? `<span>brews with <b>${esc(brewName(pf.brew))}</b></span>` : '', fav ? `<span>favourite <b>${esc(coffeeName(fav))}</b></span>` : ''].filter(Boolean);
  const editor = `<form class="revform pfedit" id="pfedit">
      <input class="field" id="pfname" maxlength="12" placeholder="your name" autocomplete="off" value="${MYCAT.name === 'you' ? '' : esc(MYCAT.name)}">
      <input class="field" id="pfbio" maxlength="80" placeholder="a line about you" autocomplete="off" value="${esc(pf.bio || '')}">
      <h3>favourite coffee</h3><select class="field" id="pffav">${coffeeOptions(pf.fav || '', 'none yet')}</select>
      <h3>how you brew at home</h3><div class="chips" id="pfbrew">${BREWS.map(([v, l]) => `<button type="button" data-v="${v}" class="${pf.brew === v ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="row"><button type="button" class="dice" data-pf="noedit">cancel</button><button class="add">save</button></div></form>`;
  sheet(`<div class="prof" id="prof"><div class="pfcat"><canvas id="pfcv"></canvas></div><h2>${esc(nm)}</h2>
    ${pf.bio && !edit ? `<p class="pbio">${esc(pf.bio)}</p>` : ''}${meta ? `<div class="pmeta">${esc(meta)}</div>` : ''}
    ${facts.length && !edit ? `<div class="pfacts">${facts.join('')}</div>` : ''}
    ${edit ? editor : `<div class="pstats"><span><b>${posts.filter(p => p.kind !== 'reply').length}</b>posts</span><span><b>${stamps}</b>stamps</span></div>
    <div class="row prow">${mine ? `<button class="add" data-pf="edit">edit profile</button><button class="dice" data-pf="dress">dress up</button>`
      : `<button class="add" data-pf="dm">message</button>${peer ? `<button class="dice" data-pf="bean">throw a bean</button>` : ''}`}</div>`}
    ${live && !edit ? stampCard(id, mine) : ''}
    ${mine && !edit ? `<div id="pfkeep"></div>${pingLine()}` : ''}
    ${edit ? '' : `${going.length ? `<h3>going to</h3>${going.map(e => `<div class="ln"><span>${esc(e.name)}</span><span>${esc(e.date)}</span></div>`).join('')}` : ''}
    ${photos.length ? `<h3>photos</h3><div class="pgrid">${photos.slice(0, 9).map(p => `<button data-pf="open" data-id="${esc(p.id)}"><img src="${roomApi.url(p.photo)}" alt="${esc(p.body || 'a bag of coffee')}" loading="lazy"></button>`).join('')}</div>` : ''}
    ${revs.length ? `<h3>reviews</h3>${revs.slice(0, 5).map(p => `<button class="ln" data-pf="open" data-id="${esc(p.id)}"><span>${esc(coffeeName(coffeeBy(p.coffee)))}</span><span class="cupsm">${cupsText(p.stars)}</span></button>`).join('')}` : ''}
    ${said.length ? `<h3>said</h3>${said.slice(0, 5).map(p => `<button class="pline" data-pf="open" data-id="${esc(p.id)}"><span>${esc(clip(p.body, 120))}</span><small>${ago(p.created_at)}</small></button>`).join('')}` : ''}`}</div>`);
  new Sprite(lookFor(id), $('pfcv')).still();
  if (!edit) hit('profile', { mine });
  if (mine && !edit) drawKeep();
  const box = $('prof');
  if (edit) {
    $('pfbrew').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const on = !b.classList.contains('on');
      $('pfbrew').querySelectorAll('button').forEach(x => x.classList.toggle('on', on && x === b)); };
    $('pfedit').onsubmit = async e => {
      e.preventDefault(); if (!roomUp()) return;
      const n = cleanName($('pfname').value); if (n === 'you') return toast('pick another name');
      const brew = ($('pfbrew').querySelector('.on') || {}).dataset; const btn = e.target.querySelector('.add'); btn.disabled = true;
      try { if (n && n !== MYCAT.name) setName(n);
        await saveProfile({ name: n || null, bio: $('pfbio').value.trim().slice(0, 80) || null, fav: $('pffav').value || null, brew: brew ? brew.v : null });
        hit('profile_edit'); openProfile(BR.me); if (roomOn() && $('br')) roomTab(); }
      catch (err) { console.warn(err); toast("didn't save. try again"); btn.disabled = false; }
    };
    setTimeout(() => $('pfbio') && $('pfbio').focus(), 50);
  }
  box.onclick = e => {
    const a = e.target.closest('[data-pf],[data-act=ping]'); if (!a) return;
    if (a.dataset.act === 'ping') return pingToggle();
    const f = a.dataset.pf, close = () => $('sheet').classList.remove('on');
    if (f === 'dress') { catSheet(); afterCat = () => openProfile(BR.me); }
    else if (f === 'edit') { if (roomUp()) openProfile(BR.me, '', true); }
    else if (f === 'noedit') openProfile(BR.me);
    else if (f === 'dm') { close(); openThread({ id, name: nm }); }
    else if (f === 'bean') { close(); sendBoop(peer, 'bean'); }
    else if (f === 'open') { close(); openPost(a.dataset.id); }
    else if (f === 'coffee') { const c = coffeeBy(a.dataset.k); if (!c) return; close(); openCoffee(coffeesOf(c.r).indexOf(c), roaster(c.r)); }
  };
}

// ---------- keep your profile: add an email, then log in with it on any phone (room-config.js keep: true once email sending is set up) ----------
const maskMail = m => { const [u, d] = String(m).split('@'); return (u || '').slice(0, 2) + '•••@' + (d || ''); };
let keepMode = 'keep';
async function drawKeep() {
  const el = $('pfkeep'); if (!el || !RC.keep || !ROOM_LIVE || !roomApi.account) return;
  const a = await roomApi.account().catch(() => null); if (!a || !$('pfkeep')) return;
  if (a.email) { el.innerHTML = `<div class="pkeep on"><b>your profile is kept</b><p>with ${esc(maskMail(a.email))}. on another phone, open the behind the bar page, tap "you" and log in with this email.</p></div>`; return; }
  const login = keepMode === 'login';
  el.innerHTML = `<div class="pkeep"><b>${login ? 'log in to your kept profile' : 'keep your profile'}</b>
    <p>${a.pending ? `we sent a link to ${esc(maskMail(a.pending))}. open it to finish.` : login ? "we'll email you a link. open it on this phone and your profile comes back here." : 'right now it lives in this browser only. add your email and you can get it back on any phone.'}</p>
    <form class="compose" id="kpf"><input type="email" required maxlength="120" placeholder="your email" autocomplete="email"><button class="pill big">${login ? 'send link' : 'keep'}</button></form>
    <button type="button" class="nm" id="kmode">${login ? 'keep this profile instead' : 'already kept one? log in'}</button></div>`;
  $('kmode').onclick = () => { keepMode = login ? 'keep' : 'login'; drawKeep(); };
  $('kpf').onsubmit = async e => {
    e.preventDefault(); const i = e.target.querySelector('input'), v = i.value.trim(), btn = e.target.querySelector('button'); if (!v) return;
    btn.disabled = true;
    try { if (login) await roomApi.login(v); else await roomApi.keep(v); hit(login ? 'profile_login' : 'profile_keep'); toast('check your email'); keepMode = 'keep'; drawKeep(); }
    catch (err) { console.warn(err); btn.disabled = false;
      toast(/rate|seconds/i.test(err.message || '') ? 'wait a minute and try again' : login ? 'no kept profile with that email' : /registered|exists/i.test(err.message || '') ? 'that email already keeps a profile. log in instead' : "didn't work. try again"); }
  };
}

// ---------- telegram pings: a message in telegram when someone writes to you or replies (supabase/functions/telegram) ----------
// (a phone notification from the site itself would need a service worker, which a Shopify store can't serve)
const pingLine = () => RC.bot && ROOM_LIVE && BR.state === 'ok' ? `<button class="pingl${BR.ping ? ' on' : ''}" data-act="ping"><span>${BR.ping ? 'telegram pings are on' : 'get a ping on telegram when someone writes to you or replies'}</span><small>${BR.ping ? 'turn off' : 'turn on'}</small></button>` : '';
async function pingToggle() {
  if (!roomUp()) return;
  try {
    if (BR.ping) { await roomApi.pingOff(); BR.ping = false; hit('ping', { on: 'no' }); toast('telegram pings off'); }
    else {
      const w = window.open('', '_blank'), token = await roomApi.pingLink(), url = `https://t.me/${encodeURIComponent(RC.bot)}?start=${token}`;
      if (w) w.location.href = url; else location.href = url;
      hit('ping', { on: 'yes' }); toast('in telegram, tap start');
    }
  } catch (err) { console.warn(err); toast("didn't work. try again"); }
  document.querySelectorAll('.pingl').forEach(b => { b.outerHTML = pingLine(); });
}

// ---------- writing things ----------
async function send(row) {
  try { const r = await roomApi.post({ ...row, name: MYCAT.name, look: lookOf() }); hit('room_post', { kind: row.kind || 'message', coffee: row.coffee || '' }); addPost(r); roomList(); return true; }
  catch (err) { console.warn(err); toast(/slow/i.test(err.message || '') ? 'slow down a little' : "didn't send. try again"); return false; }
}
function wireForms() {
  const f = $('brname');
  if (f) f.onsubmit = e => { e.preventDefault(); const v = cleanName($('brnm').value); if (!v || v === 'you') return toast('pick another name');
    setName(v); roomTab(); };
  const say = $('brsay');
  if (say) say.onsubmit = async e => { e.preventDefault(); const i = say.querySelector('input'), v = i.value.trim(); if (!v) return;
    i.value = ''; if (!await send({ kind: 'chat', body: v })) i.value = v; };
  const re = $('brre');
  if (re) re.onsubmit = async e => { e.preventDefault(); const i = re.querySelector('input'), v = i.value.trim(), pid = BR.post; if (!v || !pid) return;
    i.value = ''; if (await send({ kind: 'reply', parent: pid, body: v })) toBottom(); else i.value = v; };
  const dm = $('brdm');
  if (dm) dm.onsubmit = async e => { e.preventDefault(); const i = dm.querySelector('input'), v = i.value.trim(), t = BR.thread; if (!v || !t) return; i.value = '';
    try { const r = await roomApi.dm({ to_id: t.id, to_name: t.name, name: MYCAT.name, body: v }); hit('room_message'); BR.dms.push(r); roomList(); toBottom(); }
    catch (err) { i.value = v; toast(/slow/i.test(err.message || '') ? 'slow down a little' : "didn't send. try again"); } };
  const pk = $('brpick');
  if (pk) pk.onchange = async () => { const file = pk.files[0]; pk.value = ''; if (!file) return;
    try { BR.draft = await shrink(file, ROOM_LIVE ? 1280 : 720); } catch (err) { return toast("can't open that picture"); }
    const si = say && say.querySelector('input'), txt = si ? si.value.trim() : ''; // what you'd typed becomes the caption
    drawDraft(); if (txt && $('brcap')) { $('brcap').value = txt; si.value = ''; } };
}
function reviewTop() {
  const el = $('brtop'); if (!el) return;
  if (!BR.writing) { el.innerHTML = nameGate() || `<button class="add wide" data-act="write">write a review</button>`; wireForms(); return; }
  BR.stars = BR.preStars || 0; BR.preStars = 0;
  el.innerHTML = `<form class="revform" id="brrev">
    <select class="field" id="brcof">${coffeeOptions(BR.coffee, 'which coffee?')}</select>
    <div class="rate" id="brrate">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-n="${n}" aria-label="${RATE[n]}"${n <= BR.stars ? ' class="on"' : ''}></button>`).join('')}<span id="brratet">${BR.stars ? RATE[BR.stars] : 'how was it?'}</span></div>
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
  const evd = BR.evDraft && EVENTS.find(e => e.id === BR.evDraft); // a photo for a past event (community.js)
  if (!BR.draft) { el.innerHTML = ''; return; }
  el.innerHTML = `<form class="revform draft" id="brph"><img src="${BR.draft.toDataURL('image/jpeg', .6)}" alt="your photo">
    <input class="field" id="brcap" maxlength="140" placeholder="say something about it (optional)" autocomplete="off">
    ${evd ? `<p class="brnote">for ${esc(evd.name)}</p>` : `<select class="field" id="brphc">${coffeeOptions('', 'which coffee? (optional)')}</select>`}
    <div class="row"><button type="button" class="dice" id="brphx">cancel</button><button class="add">post</button></div></form>`;
  const done = () => { BR.draft = null; if (BR.evDraft) { BR.evDraft = null; drawEvents(); } else drawDraft(); };
  $('brphx').onclick = done;
  $('brph').onsubmit = async e => {
    e.preventDefault(); const btn = e.target.querySelector('.add'); btn.disabled = true; btn.textContent = 'posting';
    try {
      const photo = await roomApi.photo(BR.draft);
      if (await send({ kind: 'photo', photo, body: $('brcap').value.trim() || null, coffee: evd ? 'event|' + evd.id : ($('brphc').value || null) })) { done(); return; }
    } catch (err) { console.warn(err); toast("couldn't upload. try again"); }
    btn.disabled = false; btn.textContent = 'post';
  };
}

// ---------- one photo, big ----------
function lightbox(id) {
  const p = BR.posts.find(x => x.id === id), el = $('lightbox'); if (!p) return;
  const k = coffeeBy(p.coffee), mine = p.author === BR.me, rs = repliesOf(p.id);
  const likes = marksOf('react', p.id + '|like'), liked = likes.some(m => m.author === BR.me);
  el.innerHTML = `<button class="x" data-lb="x" aria-label="close"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
    <img src="${roomApi.url(p.photo)}" alt="${esc(p.body || 'a bag of coffee')}">
    <div class="lbtxt">${p.body ? `<p>${esc(p.body)}</p>` : ''}<div class="by">${k ? esc(roaster(k.r).name + ' · ' + coffeeName(k)) + ' · ' : eventOfPost(p) ? 'at ' + esc(eventOfPost(p).name) + ' · ' : ''}<button data-lb="who">${mine ? 'you' : esc(p.name)}</button> · ${ago(p.created_at)}</div>
      <div class="acts lbacts"><button data-lb="like" class="${liked ? 'on' : ''}" aria-pressed="${liked}" aria-label="like">${HEART(liked)}<span>${likes.length || ''}</span></button><button data-lb="reply" aria-label="replies">${BUBBLE}<span>${rs.length || 'reply'}</span></button>
        <i></i>${mine ? `<button class="sm" data-lb="del">delete</button>` : `<button class="sm" data-lb="report">report</button>`}</div></div>`;
  el.classList.remove('gl'); el.ontouchstart = el.ontouchend = null; el.classList.add('on');
  el.onclick = e => {
    const a = e.target.closest('[data-lb]'), close = () => el.classList.remove('on');
    if (e.target === el || (a && a.dataset.lb === 'x')) return close();
    if (!a) return;
    if (a.dataset.lb === 'like') return like(p.id).then(() => el.classList.contains('on') && lightbox(id));
    close();
    if (a.dataset.lb === 'reply') openPost(p.id);
    else if (a.dataset.lb === 'who') openProfile(p.author, p.name);
    else if (a.dataset.lb === 'del') delPost(p.id);
    else if (a.dataset.lb === 'report') reportPost(p.id);
  };
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('lightbox').classList.remove('on'); });

// ---------- on a coffee's own page: its reviews ----------
// a row of 5 stars: tap one = write a review with that many already picked; the count (if any) = read them
const STAR_SVG = '<svg width="24" height="24" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 .6l1.3 2.8 3.1.4-2.3 2.1.6 3L5 7.4 2.3 8.9l.6-3L.6 3.8l3.1-.4z" stroke="currentColor" stroke-width=".7" stroke-linejoin="round"/></svg>';
function roomCoffeeLine(c) {
  const rs = BR.state === 'ok' ? reviewsOf(ckey(c)) : [], avg = rs.length ? rs.reduce((a, p) => a + p.stars, 0) / rs.length : 0, on = Math.round(avg);
  // one row (so the page fits one screen): RATE IT ☆☆☆☆☆ (4.5 · 2 ›)
  return `<div class="crate"><h3>rate it</h3><div class="cstars" id="revs">${[1, 2, 3, 4, 5].map(n => `<button data-n="${n}" class="${n <= on ? 'on' : ''}" aria-label="rate it ${n} of 5">${STAR_SVG}</button>`).join('')}</div>${rs.length ? `<button class="crevn" id="revn" aria-label="read the ${rs.length} review${rs.length > 1 ? 's' : ''}">${avg.toFixed(1)} · ${rs.length} ›</button>` : ''}</div>`;
}
function roomCoffeeWire(c) {
  $('revs').onclick = e => { e.stopPropagation(); const b = e.target.closest('[data-n]'); if (b) openRoom('reviews', { coffee: ckey(c), write: true, stars: +b.dataset.n }); };
  if ($('revn')) $('revn').onclick = e => { e.stopPropagation(); roomCoffeeOpen(c); };
}
function roomCoffeeOpen(c) { openRoom('reviews', { coffee: ckey(c), write: !reviewsOf(ckey(c)).length }); }

// ---------- main page: other people's cats, see-through, walking along the ticker ----------
// Only your own cat is solid on the main page. Up to PEEK_MAX of the others (real people with the page open, same presence as
// the back room strip) stand on the ticker at half opacity, behind the buttons and the card (so they never block a tap):
// they sit, look around and stroll a bit. Tap one = name + throw a bean / message, like in the back room.
const PEEK_MAX = 0; // off (Remon, Dec 2026): no other cats on the main page, only in the back room strip. 3 = back on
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

// name tags in the room strip: when two cats stand close, their tags would sit on top of each other (Dec 2026).
// A tag that would cover one already placed (left to right) moves up a row; still no room = hidden until they spread out
setInterval(() => {
  if (!roomOn() || document.hidden || !$('room')) return;
  const tags = roomCats.map(c => c.el.querySelector('.tag')).filter(t => t && t.offsetWidth);
  tags.forEach(t => t.style.removeProperty('--lift'));
  const placed = [];
  tags.map(t => [t, t.getBoundingClientRect()]).sort((a, b) => a[1].left - b[1].left).forEach(([t, r]) => {
    const busy = row => placed.some(p => p.row === row && r.left < p.right + 2 && r.right > p.left - 2);
    const row = !busy(0) ? 0 : !busy(1) ? 1 : -1; // one row up at most (higher runs into the count line); no room = no tag, tap the cat for the name
    t.style.opacity = row < 0 ? 0 : '';
    if (row < 0) return; placed.push({ row, left: r.left, right: r.right });
    if (row) t.style.setProperty('--lift', row);
  });
}, 250);
