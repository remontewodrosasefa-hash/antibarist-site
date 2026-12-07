// Antibarist data. Edit this file to change roasters, coffees and images (no prices: Remon, 5 Dec 2026).
// Source: Hoa's buying sheet (Dec 2026). origin '' = still to confirm with Hoa.

// logo = the roaster's own logo in white (tools/make-logos.py), shown on its black box in the cover flow; none = its name in type
window.ROASTERS = [
  { id: 'friedhats',  name: 'Friedhats',       img: 'img/bags/friedhats.jpg', logo: 'img/logos/white/friedhats.png' },
  { id: 'naughtydog', name: 'The Naughty Dog', img: 'img/bags/naughtydog.jpg', logo: 'img/logos/white/naughtydog.png' },
  { id: 'september',  name: 'September',       img: 'img/bags/september.jpg', logo: 'img/logos/white/september.png' },
  { id: 'dak',        name: 'DAK',             img: 'img/bags/dak.jpg', logo: 'img/logos/white/dak.svg' },
  { id: 'liquiddream',name: 'Liquid Dream',    img: 'img/bags/liquiddream.jpg', logo: 'img/logos/white/liquiddream.png' },
  { id: 'doubleshot', name: 'Doubleshot',      img: 'img/bags/doubleshot.jpg', logo: 'img/logos/white/doubleshot.svg' },
  { id: 'coffeein',   name: 'Coffeein',        img: 'img/bags/coffeein.jpg', logo: 'img/logos/white/coffeein.png' },
  { id: 'rightpaw',   name: 'Right Paw',       img: 'img/bags/rightpaw.jpg' },
  { id: 'mystery',    name: 'Mystery Pick',    img: 'img/bags/mystery.svg' }, // its own row, second (Remon, Dec 2026; was under Bean Bodega). img: a big ? (Remon, Dec 2026: no borrowed bag)
  { id: 'curious',    name: 'Curious Coffee',  img: 'img/bags/shelf/curious-paola-trujillo.webp', logo: 'img/logos/white/curious.svg' },
];

// img: per-coffee photo. If missing, the roaster image is used.
// notes: flavour notes, they also set the colour of the coffee page (FLAVOUR_COLOURS below). proc: process.
// Where notes came from (check with Hoa, the lot on his shelf can differ):
//   Liquid Dream 1-3: printed on the Liquid Dream cards ("character" + processing)
//   Blackberry Dust: printed on DAK's own image (Guji, Ethiopia)
//   Bogalech Dukallee: Friedhats listing at eightouncecoffee.ca
//   Castanhas, Pawffice Espresso: rohlik.cz listings · Don Oscar Decaf: coffeedesk.com listing
//   Gesha Village #151, Kiangoi #056: friedhats.com product pages · Vista Paraiso: Friedhats listing on kofio.co
//   Getachew Zekele: September listing at eightouncecoffee.ca · Unicorn #16: thenaughtydog.cz
//   Pawffice Filter: garcia.berlin listing · Nogales Decaf: coffeein.sk shop
//   Christmas Coffee: gourmetkava.cz Christmas edition (matches the props in the bag photo; year not stated)
//   Still no notes: El Girasol x2 (Liquid Dream), Right Paw, Mystery Pick (random by design).
// Countries + processes looked up Dec 2026 (check with Hoa): Mi Finquita = Finca Hartmann's farm in Chiriquí, Panama;
//   Nestor Lasso (El Diviso) + Las Flores (Chiroso) = Huila, Colombia; Christmas Coffee = Chapatá, Caldas, Colombia, honey
//   (gourmetkava.cz); Don Oscar Decaf = white honey + ethyl acetate decaf (Doubleshot listings).
//   Still unknown: country of both El Girasol (Liquid Dream's site blocked lookups); process of Blackberry Dust,
//   Vista Paraiso, Nogales Decaf, Pawffice Espresso (Right Paw = washed, it's in the name). Coffees without one only show under "all" for that group.
// Per-coffee bag shots: img/bags/shelf/ = photos of the real bags at the counter (Dec 2026, square crops, 720px webp).
// The rest are Kofio's product images (kofio.cz), flattened onto white. Paola Trujillo: notes printed on the bag.
window.COFFEES = [
  { r: 'liquiddream', n: 'Mi Finquita',   v: 'Bourbon',      o: 'Panama', g: 100, proc: 'natural', notes: ['floral', 'candy', 'complex'], img: 'img/bags/liquiddream-1-art.jpg' },
  { r: 'liquiddream', n: 'Nestor Lasso',  v: 'Sidra',        o: 'Colombia', g: 100, proc: 'anaerobic natural', notes: ['bold', 'juicy', 'vibrant'], img: 'img/bags/liquiddream-2-art.jpg' },
  { r: 'liquiddream', n: 'Las Flores',    v: 'Chiroso',      o: 'Colombia', g: 100, proc: 'natural', notes: ['vibrant', 'floral', 'complex'], img: 'img/bags/liquiddream-3-art.jpg' },
  { r: 'liquiddream', n: 'El Girasol',    v: 'Gesha',        o: '', g: 100, img: 'img/bags/liquiddream-4-art.jpg' },
  { r: 'liquiddream', n: 'El Girasol',    v: 'Pink Bourbon', o: '', g: 100, img: 'img/bags/liquiddream-5-art.jpg' },
  { r: 'friedhats',   n: 'Gesha Village #151',    o: 'Ethiopia',   g: 100, proc: 'natural', notes: ['floral', 'sweet tea', 'blood orange'], img: 'img/bags/cut/friedhats-gesha-village.webp' },
  { r: 'friedhats',   n: 'Bogalech Dukallee',     o: 'Ethiopia',   g: 250, proc: 'natural', notes: ['mango', 'oolong tea', 'cacao nibs'], img: 'img/bags/cut/friedhats-bogalech.webp' },
  { r: 'friedhats',   n: "Rung'eto Kiangoi #056", o: 'Kenya',      g: 250, proc: 'washed', notes: ['blood orange', 'rhubarb', 'mandarin peel'], img: 'img/bags/cut/friedhats-kiangoi.webp' },
  { r: 'friedhats',   n: 'Vista Paraiso',         o: 'Costa Rica', g: 250, notes: ['guava', 'pickled peach', 'cocoa'], img: 'img/bags/cut/friedhats-vista-paraiso.webp' },
  { r: 'september',   n: 'Getachew Zekele',       o: 'Ethiopia',   g: 250, proc: 'washed', notes: ['tropical fruit', 'honey', 'floral'], img: 'img/bags/shelf/september-getachew.webp' },
  { r: 'dak',         n: 'Blackberry Dust',       o: 'Ethiopia',   g: 200, notes: ['blueberry yoghurt', 'blackberry', 'wild strawberry'], img: 'img/bags/shelf/dak-blackberry-dust.webp' },
  { r: 'naughtydog',  n: 'Castanhas do Brazil',   o: 'Brazil',     g: 200, proc: 'natural', notes: ['dark chocolate', 'hazelnut nougat', 'brazil nuts'], img: 'img/bags/cut/naughtydog-castanhas.webp' },
  { r: 'naughtydog',  n: 'Christmas Coffee', v: 'limited', o: 'Colombia', g: 200, proc: 'honey', notes: ['eggnog', 'vanilla ice cream', 'christmas cookies'], img: 'img/bags/cut/naughtydog-christmas.webp' },
  { r: 'naughtydog',  n: 'Unicorn Blend #16',     o: 'Blend',      g: 200, proc: 'washed & co-fermented', notes: ['watermelon bubble gum', 'spiced tea', 'milk chocolate'], img: 'img/bags/cut/naughtydog-unicorn-16.webp' },
  { r: 'naughtydog',  n: 'Pawffice Espresso #2',  o: 'Blend',      g: 200, notes: ['bitter chocolate', 'pecan', 'praline', 'biscuit'], img: 'img/bags/cut/naughtydog-pawffice-espresso.webp' },
  { r: 'naughtydog',  n: 'Pawffice Filter',       o: 'Blend',      g: 200, proc: 'washed', notes: ['nougat', 'wild berries', 'praline'], img: 'img/bags/cut/naughtydog-pawffice-filter.webp' },
  { r: 'coffeein',    n: 'Nogales Decaf',         o: 'Colombia',   g: 200, notes: ['berries', 'caramel', 'fresh fruit'], img: 'img/bags/shelf/coffeein-nogales-decaf.webp' },
  { r: 'doubleshot',  n: 'Don Oscar Decaf',       o: 'Costa Rica', g: 300, proc: 'white honey, EA decaf', notes: ['caramel', 'dried apple'], img: 'img/bags/shelf/doubleshot-don-oscar-decaf.webp' },
  { r: 'curious',     n: 'Paola Trujillo',  v: 'Sydra', o: 'Colombia', g: 170, proc: 'washed', notes: ['lavender', 'red fruits', 'lime'], img: 'img/bags/shelf/curious-paola-trujillo.webp' },
  { r: 'rightpaw',    n: 'Ethiopia Washed', v: '74158', o: 'Ethiopia', g: null, proc: 'washed' },
  // Mystery Pick: the bag comes from one of these roasters (Hoa, Dec 2026). Coffee with Dongze: only 1 bag (18 €, no prices on the site)
  { r: 'mystery',     n: 'Mystery Pick', v: 'random', o: '', g: null, from: ['H&S', 'Subtext', 'September', 'Big Sur', 'Scenery', 'Coffee with Dongze'] },
];

// Google rating of the popup (Antibarist x Frameworks Coffee POP UP on Google Maps). Typed in by hand: update it now and then.
// Shown on the roasters page next to the view switch (tap = the Maps page with the reviews + route), in the ticker and on the loading screen.
window.RATING = { stars: 5.0, count: 139 }; // the loading screen line is in index.html (it shows before scripts run): change it there too
// Google reviews at the bottom of the landing page (Remon, 6 Dec 2026; reviewsHTML() in app.js). Copied by hand from the
// Google Maps page, the reviewers' own words (a sentence or two cut out where they're long, never changed), first name + initial.
// p = their own photo from that review (img/reviews/, 720px webp). All 5 stars. Add / swap by hand
window.REVIEWS = [
  { n: 'Nils', p: 'nils', t: 'And the Barista is really the best. He got coffees from different places around the world and knows exactly what his doing!' },
  { n: 'Marko J.', t: 'What Hoa, the founder of Antibarist, offers here is just magical.' },
  { n: 'Andrew L.', p: 'andrew', t: 'Phenomenal coffee from a kind and knowledgeable soul. Highly recommend. Vibey frame shop as well, check out the selection. 10/10' },
  { n: 'Yaşar C.', p: 'yasar', t: 'People first, after coffee. This place is the hidden gem of Berlin.' },
  { n: 'Chloé A.', t: "Amazing coffee, certainly one of the best I've had. And it's not even expensive." },
  { n: 'Thu Ngan B.', p: 'thungan', t: 'Best coffee I’ve ever had must try in Berlin. The coffe guy is very handsome and funny' },
  { n: 'Dandy W.', p: 'dandy', t: 'The place also offers great vibes and it is a cozy place to get to know new people.' },
  { n: 'Kieu-Long H.', t: "Barista is very knowledgable about coffee so don't be afraid to ask more about what you're ordering :)" },
  { n: 'Duc Anh N.', p: 'ducanh', t: 'Hoa is one of the very few baristas that are dedicated to their craft!!' },
  { n: 'Minh D.', p: 'minh', t: 'He is well knowlegdeable and cares a lot about coffee. His passion really translates into his drinks.' },
  { n: 'Gabriele B.', t: 'Coffee was absolutely stunning! Hoa is a lovely barista and the place is super cozy!' },
  { n: 'Anh P.', p: 'anh', t: 'What a lovely place with lovely people. The place is cozy with lots of art.' },
  { n: 'Albert I.', p: 'albert', t: 'Behind this humble bar, there is one person who passionate to serve the best coffee to the customer.' },
  { n: 'Der SE', p: 'derse', t: 'Every day, you can taste different beans from roasteries around the world.' },
];

// filter chips on the roasters page, one row in three groups: taste, then country, then process. Taste: A coffee is in a taste if one of its notes (or its name) matches.
// colour = the chip's whole background (from FLAVOUR_COLOURS; none = a plain grey chip). Coffees without notes only show under "all".
window.TASTES = [
  ['fruity', /fruit|berr|orange|mandarin|mango|peach|apricot|guava|rhubarb|lime|lemon|citrus|apple|watermelon|cherry|grape|plum|juicy/, '#E8702A'],
  ['floral', /floral|jasmine|lavender|rose|violet|elderflower|hibiscus|oolong/, '#B7A2D8'],
  ['chocolatey', /chocolate|cacao|cocoa|nut|nougat|praline|toffee|biscuit|cookie|pecan/, '#4A2B1F'],
  ['decaf', /decaf/, ''],
];
// process filter (third group in the chip row, after the countries). Matched against `proc`. A coffee can be in two
// (anaerobic natural = natural + experimental). Countries need no list: they come from each coffee's `o`.
window.PROCESSES = [
  ['washed', /^washed$/],
  ['natural', /natural/],
  ['honey', /honey/],
  ['experimental', /anaerobic|ferment|thermal|carbonic/],
];

// flavour word -> colour for the coffee page. First match wins, so put specific words first.
window.FLAVOUR_COLOURS = [
  [/blood orange/, '#C8372D'], [/rhubarb/, '#D2475E'], [/watermelon/, '#E8566C'], [/guava/, '#E46F6B'],
  [/milk chocolate/, '#7B4A2E'], [/eggnog/, '#EFD9A7'], [/tropical/, '#F2B33D'], [/spice|cinnamon|clove/, '#8A4B2A'],
  [/wild berr|berries/, '#7A2E5A'],
  [/dried apple|dried/, '#B5803F'], [/blackberry|blackcurrant|plum|grape/, '#4B2459'], [/blueberry/, '#3E4A8F'],
  [/strawberry|raspberry|cherry|hibiscus/, '#C42A3F'], [/yoghurt|cream|milk|vanilla/, '#EDE4D6'],
  [/mango|apricot|peach|papaya|yellow fruit/, '#F29E38'], [/orange|tangerine|mandarin/, '#E8702A'], [/lemon|lime|citrus/, '#E6D545'],
  [/apple|pear|green/, '#8DB04C'], [/floral|jasmine|violet|rose|elderflower|lavender/, '#B7A2D8'], [/candy|bubblegum/, '#F39BC4'],
  [/tea|oolong/, '#9A6A38'], [/chocolate|cacao|cocoa/, '#4A2B1F'], [/hazelnut|nougat|nut|pecan|almond/, '#A9764A'],
  [/praline|caramel|toffee|honey/, '#C98838'], [/biscuit|cookie/, '#D9B37D'], [/fruit/, '#E07A3A'],
  [/juicy/, '#E5533E'], [/bold/, '#8C1E30'], [/vibrant/, '#F0C21A'], [/complex/, '#3A3462'],
];

// music: NTS radio's Infinite Mixtapes (nts.live), picked from the coffees' flavour notes, like their colour.
// Roasters page: the mixtape most of that roaster's coffees get. Coffee page: that coffee's own.
// Stream URLs come from nts.live/api/v2/mixtapes. Not an official API: ask NTS before the site goes live.
const MIX = n => 'https://stream-mixtape-geo.ntslive.net/mixtape' + n;
window.MIXTAPES = {
  'slow focus': MIX(''), poolside: MIX(4), '4 to the floor': MIX(5), sweat: MIX(24), feelings: MIX(27),
  expansions: MIX(3), otaku: MIX(36), 'memory lane': MIX(6), 'low key': MIX(2), 'field recordings': MIX(23),
  // only used by the Mystery Pick (random)
  'island time': MIX(21), 'the tube': MIX(26), 'sheet music': MIX(35), labyrinth: MIX(31), 'rap house': MIX(22),
};
// flavour word -> mixtape. The notes are read in order: the first note that matches picks the music.
// Decaf always gets low key, no notes = field recordings, Mystery Pick = any mixtape (app.js, mixFor()).
window.FLAVOUR_MUSIC = [
  [/floral|jasmine|rose|lavender|elderflower|tea|oolong/, 'slow focus'],
  [/tropical|mango|guava|papaya|peach|apricot|pineapple|passion/, 'poolside'],
  [/bubble ?gum|candy/, 'otaku'],
  [/blood orange|rhubarb|orange|mandarin|tangerine|citrus|lemon|lime/, '4 to the floor'],
  [/bold|juicy|vibrant/, 'sweat'],
  [/berr|cherry|plum|grape|currant/, 'feelings'],
  [/chocolate|cacao|cocoa|nut|nougat|praline|caramel|toffee|pecan|almond|biscuit|cookie/, 'expansions'],
  [/eggnog|vanilla|cream|christmas/, 'memory lane'],
];

window.TICKER ='caution · may cause addiction  ·  5.0 on google maps, 139 reviews  ·  open tue–fri 8–16 · sat 9–17  ·  paul-lincke-ufer  ·  filter coffee, not people  ·  ';

window.DRINKS = [
  ['Coffee', [['Hot Black'], ['Hot White (Milk / Oatmilk)'], ['Pourover'], ['Super Size Me']]],
  ['Signature drinks', [['Caffee Mocha'], ['Einspänner 2.0']]],
];

// id = never change it once people say they're going (their "going" is saved under it). New event = new id
// day = the date (YYYY-MM-DD): once it's gone by, the event moves to "past events" in the back room. No day = always upcoming
// photos = Hoa's photos from it: file names from GALLERY (img/gallery/<name>.webp). People add their own in the back room
// note = an optional small line under the name
window.EVENTS = [
  // Antibarist's advent · week 2 (8.–12.12., one door a day), from Hoa's Instagram post
  { id: 'advent-2026-12-08', day: '2026-12-08', date: 'Tue 8 Dec · 8–16', name: 'advent · hot white for 3 €', note: 'any milk drink, warm hands' },
  { id: 'advent-2026-12-09', day: '2026-12-09', date: 'Wed 9 Dec · 8–16', name: 'advent · gesha × pink bourbon combo', note: 'liquid dream collab · one farm · save money' },
  { id: 'advent-2026-12-10', day: '2026-12-10', date: 'Thu 10 Dec · 8–16', name: 'advent · mystery bean filter 3,30 €', note: 'guess the origin, your next coffee is on us' },
  { id: 'advent-2026-12-11', day: '2026-12-11', date: 'Fri 11 Dec · 8–16', name: 'advent · buy a bag, get a batch brew free', note: 'any bag of beans on the shelf' },
  { id: 'advent-2026-12-12', day: '2026-12-12', date: 'Sat 12 Dec · 9–17', name: 'advent · guess how many beans are in the jar', note: 'closest guess wins a bag of coffee' },
  { id: 'luko-2026-11-14', day: '2026-11-14', date: 'Sat 14 Nov · 12–18', name: 'Antibarist x Luko · brew your own cup', place: 'The Playce at Studio 5', photos: [] },
  { id: 'cupping-club', date: 'every few weeks', name: 'Cupping Club', place: 'date posted in the back room' },
];

// the vote in the back room (Hoa sets it). New question = new id, so old votes don't count. null = no vote
// PLACEHOLDER question + options: ask Hoa
window.VOTE = {
  id: 'next-shelf-1',
  q: 'what should be on the shelf next?',
  options: ['a natural from ethiopia', 'something from colombia', 'a decaf worth drinking', 'a funky experimental lot'],
};

// Impressum + Datenschutz (legal.js). CHECK WITH HOA before going live: name + address are from the Shopify shop settings
// (is that the address for the Impressum?). '' = line left out
window.LEGAL = {
  name: 'Hoa Tran',
  street: 'Skandinavische Str. 26',
  city: '10317 Berlin',
  email: 'antibarist@gmail.com',
  phone: '',   // optional
  vat: '',     // USt-IdNr., if there is one
  updated: 'Dezember 2026',
};

window.TELEGRAM = 'https://t.me/antibarist';
window.INSTAGRAM = 'https://instagram.com/antibarist';

// Gallery (gallery.js): photos from the shoots at the counter, img/gallery/g<NNN>.webp (1400px). k = category (GALLERY_KINDS),
// s = shoot (GALLERY_SHOOTS), c = caption (roaster, only where it's clear on the bag), w/h = size so the page doesn't jump while loading.
// fr / mat / mc / rv = how it's framed: frame ('' = not framed), passepartout (0, 'plain', 'double', 'float'), mat colour, reveal colour
// (double mats). written by tools/frame-gallery.py (the rules are at its top), change by hand if you disagree
// the gallery's cover (Remon, 7 Dec 2026: "magazine", option A): one full-screen photo from GALLERY, the line big at the bottom.
// Change the photo here; ISSUE = the small line at the top
const GALLERY_COVER = 'g001', GALLERY_ISSUE = ['issue 01', 'winter 2026'];
const GALLERY_KINDS = { art: 'bags & art', shelf: 'the shelf', counter: 'the counter', close: 'close up' };
const GALLERY_SHOOTS = { a: '22 oct', b: '28 oct', c: '18 nov' };
// where the gallery photos flash: 'loader' = full screen behind Hoa's sticker cat while the page loads, and the intro on top
// of the shelves is just "filter coffee, not people" + the rating on black (Remon, 6 Dec 2026); 'intro' = on the intro (the old way)
const INTRO_PHOTOS = 'loader';
// the photos flashing (on the loading screen, or on the intro on top of the shelves): ms per photo (250 = 4 a second; keep it at 200 or more,
// faster gets close to the flashing limit for people with photosensitive epilepsy), for INTRO_FLASH_FOR ms;
// then it stops on INTRO_HOLD (a photo's f below) and from there fades slowly to the next one every INTRO_SLOW_MS
const INTRO_FLASH_MS = 275; // the loading screen (Remon, 6 Dec 2026: 250 too slow, 200 too fast, 230 then 20% slower)
const INTRO_FLASH_FOR = 5000;
const INTRO_HOLD = ''; // '' = no photo is held: Hoa at the counter (g036) just flashes by with the rest (Remon, 5 Dec 2026)
const INTRO_ONLY = false; // true = only INTRO_HOLD, still
const INTRO_SLOW_MS = 4000;
const INTRO_SKIP = ['g034']; // photos left out of the intro (they don't crop well to its tall shape); still in the gallery

const GALLERY = [
  { f: 'g001', k: 'shelf', s: 'a', c: '', w: 787, h: 1400, fr: '' },
  { f: 'g004', k: 'art', s: 'a', c: 'sey', w: 787, h: 1400, fr: '' },
  { f: 'g007', k: 'shelf', s: 'a', c: 'september + sey', w: 787, h: 1400, fr: 'cherry', mat: 'plain', mc: '#D4BEBA' },
  { f: 'g009', k: 'shelf', s: 'a', c: '', w: 1400, h: 787, fr: '' },
  { f: 'g011', k: 'art', s: 'a', c: 'september + sey', w: 787, h: 1400, fr: 'darkbrown', mat: 'double', mc: '#F3EFE7', rv: '#9B6D4B' },
  { f: 'g014', k: 'shelf', s: 'b', c: 'leicht + september', w: 1400, h: 787, fr: '' },
  { f: 'g015', k: 'art', s: 'b', c: 'helm', w: 933, h: 1400, fr: '' },
  { f: 'g021', k: 'close', s: 'b', c: 'helm', w: 933, h: 1400, fr: 'oxblood', mat: 'float', mc: '#EEEEEA' },
  { f: 'g025', k: 'counter', s: 'b', c: '', w: 933, h: 1400, fr: '' },
  { f: 'g027', k: 'shelf', s: 'b', c: 'helm', w: 1400, h: 933, fr: '' },
  { f: 'g029', k: 'close', s: 'b', c: 'helm', w: 1400, h: 933, fr: 'chipped', mat: 'plain', mc: '#BCC8D1' },
  { f: 'g034', k: 'close', s: 'b', c: 'helm', w: 1400, h: 933, fr: '' },
  { f: 'g036', k: 'counter', s: 'b', c: '', w: 1400, h: 787, fr: '' },
  { f: 'g038', k: 'shelf', s: 'b', c: 'helm', w: 933, h: 1400, fr: 'chippedblack', mat: 0 },
  { f: 'g042', k: 'art', s: 'b', c: 'helm', w: 933, h: 1400, fr: 'darkbrown', mat: 0 },
  { f: 'g045', k: 'art', s: 'b', c: 'tatmara', w: 933, h: 1400, fr: '' },
  { f: 'g047', k: 'counter', s: 'b', c: '', w: 1400, h: 933, fr: '' },
  { f: 'g048', k: 'close', s: 'b', c: 'tatmara', w: 933, h: 1400, fr: 'black', mat: 0 },
  { f: 'g050', k: 'close', s: 'b', c: 'tatmara', w: 1400, h: 933, fr: '' },
  { f: 'g052', k: 'counter', s: 'b', c: '', w: 1400, h: 787, fr: '' },
  { f: 'g054', k: 'counter', s: 'b', c: '', w: 933, h: 1400, fr: 'black', mat: 0 },
  { f: 'g056', k: 'counter', s: 'b', c: '', w: 933, h: 1400, fr: '' },
  { f: 'g057', k: 'counter', s: 'b', c: '', w: 933, h: 1400, fr: '' },
  { f: 'g058', k: 'art', s: 'b', c: 'helm', w: 787, h: 1400, fr: 'cherry', mat: 'plain', mc: '#B3CBDB' },
  { f: 'g059', k: 'counter', s: 'b', c: '', w: 933, h: 1400, fr: '' },
  { f: 'g062', k: 'art', s: 'b', c: 'mulugeta', w: 933, h: 1400, fr: 'alder', mat: 'double', mc: '#F3EFE7', rv: '#8E6D57' },
  { f: 'g065', k: 'art', s: 'b', c: 'mulugeta', w: 933, h: 1400, fr: 'oak', mat: 'plain', mc: '#D6B8BA' },
  { f: 'g071', k: 'close', s: 'b', c: 'mulugeta', w: 1400, h: 933, fr: '' },
  { f: 'g074', k: 'close', s: 'b', c: 'mulugeta', w: 1400, h: 1058, fr: 'darkbrown', mat: 'double', mc: '#F3EFE7', rv: '#8E5767' },
  { f: 'g077', k: 'close', s: 'b', c: 'mulugeta', w: 1400, h: 933, fr: '' },
  { f: 'g078', k: 'shelf', s: 'b', c: '', w: 933, h: 1400, fr: '' },
  { f: 'g081', k: 'shelf', s: 'b', c: 'leicht · tatmara · helm', w: 933, h: 1400, fr: 'black', mat: 0 },
  { f: 'g083', k: 'shelf', s: 'b', c: '', w: 933, h: 1400, fr: '' },
  { f: 'g086', k: 'counter', s: 'b', c: 'tatmara', w: 933, h: 1400, fr: '' },
  { f: 'g094', k: 'shelf', s: 'b', c: '', w: 933, h: 1400, fr: 'chippedblack', mat: 0 },
  { f: 'g096', k: 'shelf', s: 'b', c: '', w: 933, h: 1400, fr: '' },
  { f: 'g098', k: 'art', s: 'b', c: 'helm', w: 933, h: 1400, fr: '' },
  { f: 'g099', k: 'counter', s: 'c', c: '', w: 933, h: 1400, fr: 'black', mat: 0 },
  { f: 'g101', k: 'art', s: 'c', c: '', w: 1400, h: 933, fr: '' },
  { f: 'g105', k: 'art', s: 'c', c: '', w: 933, h: 1400, fr: 'cherry', mat: 'plain', mc: '#D6C8B8' },
  { f: 'g106', k: 'art', s: 'c', c: '', w: 933, h: 1400, fr: 'oak', mat: 'double', mc: '#F8F8F5', rv: '#47859F' },
  { f: 'g109', k: 'art', s: 'c', c: '', w: 933, h: 1400, fr: '' },
  { f: 'g110', k: 'shelf', s: 'c', c: '', w: 1400, h: 933, fr: '' },
  { f: 'g113', k: 'art', s: 'c', c: 'poppy beans', w: 933, h: 1400, fr: 'oxblood', mat: 'plain', mc: '#E1ADBD' },
  { f: 'g119', k: 'art', s: 'c', c: 'poppy beans', w: 933, h: 1400, fr: 'walnut', mat: 'double', mc: '#F3EFE7', rv: '#AC395E' },
  { f: 'g121', k: 'shelf', s: 'c', c: '', w: 1400, h: 933, fr: '' },
  { f: 'g125', k: 'art', s: 'c', c: '', w: 933, h: 1400, fr: 'alder', mat: 'plain', mc: '#D1CDBD' },
  { f: 'g126', k: 'art', s: 'c', c: '', w: 933, h: 1400, fr: 'cherry', mat: 'double', mc: '#F3EFE7', rv: '#8F8456' },
  { f: 'g131', k: 'art', s: 'c', c: '', w: 933, h: 1400, fr: '' },
  { f: 'g132', k: 'shelf', s: 'c', c: '', w: 1400, h: 933, fr: '' },
  { f: 'g136', k: 'close', s: 'c', c: 'discovery box', w: 933, h: 1400, fr: 'chippedblack', mat: 'plain', mc: '#D1CDBD' },
  { f: 'g139', k: 'counter', s: 'c', c: 'discovery box', w: 1400, h: 933, fr: '' },
  { f: 'g142', k: 'close', s: 'c', c: 'bourbon aji', w: 933, h: 1400, fr: 'darkbrown', mat: 'double', mc: '#F8F8F5', rv: '#4281A3' },
  { f: 'g144', k: 'close', s: 'c', c: 'bourbon aji', w: 933, h: 1400, fr: 'black', mat: 0 },
  { f: 'g145', k: 'close', s: 'c', c: '', w: 933, h: 1400, fr: '' },
  { f: 'g146', k: 'counter', s: 'c', c: '', w: 1400, h: 933, fr: '' },
  { f: 'g152', k: 'counter', s: 'c', c: '', w: 1400, h: 933, fr: 'oxblood', mat: 'plain', mc: '#1E1D1B' },
  { f: 'g156', k: 'counter', s: 'c', c: '', w: 1400, h: 933, fr: '' },
  { f: 'g157', k: 'art', s: 'c', c: 'sey', w: 933, h: 1400, fr: 'chippedblack', mat: 'double', mc: '#F8F8F5', rv: '#9B854B' },
  { f: 'g159', k: 'art', s: 'c', c: 'sey', w: 933, h: 1400, fr: 'oak', mat: 'plain', mc: '#D3C9BB' },
];

// Frameworks frames (the shop the popup is in), drawn from Frameworks' own photos of them (img/frames/, made by tools/make-frames.py):
// frame-<id>.jpg = the whole real frame for border-image, slice = how thick each side is in that image (top right bottom left, or one for all),
// plank-<id>.jpg = its wood face for the shelves. w = moulding width in cm (the Potsdam frames are 2 cm, the chipped one wider),
// url = where "buy this frame" goes on frameworksberlin.com. The gallery's photos each name one (fr, picked by tools/frame-gallery.py).
const FRAMES = {
  chipped: { name: 'chipped white', w: 3, slice: '86', url: 'https://www.frameworksberlin.com/en/collections/bilderrahmen' },
  maple:   { name: 'maple', w: 2, slice: '65 66 62 60', url: 'https://www.frameworksberlin.com/en/products/potsdam-40x50-maple' },
  alder:   { name: 'alder', w: 2, slice: '66 67 62 63', url: 'https://www.frameworksberlin.com/en/products/potsdam-40x50-alder' },
  oak:     { name: 'oak', w: 2, slice: '64 63 63 63', url: 'https://www.frameworksberlin.com/en/products/potsdam-30x40-oak' },
  cherry:  { name: 'cherry', w: 2, slice: '68 66 61 63', url: 'https://www.frameworksberlin.com/en/products/potsdam-30x40-cherry' },
  walnut:  { name: 'walnut', w: 2, slice: '63 61 59 63', url: 'https://www.frameworksberlin.com/en/products/potsdam-30x40-walnut' },
  // Frameworks' recycled-wood frames (Neukölln line). product pages not found yet: they go to the frames collection
  oxblood:      { name: 'oxblood', w: 3.5, slice: '95', url: 'https://www.frameworksberlin.com/en/collections/bilderrahmen' },
  darkbrown:    { name: 'dark brown', w: 4.3, slice: '136', url: 'https://www.frameworksberlin.com/en/collections/bilderrahmen' },
  black:        { name: 'black', w: 3.2, slice: '102', url: 'https://www.frameworksberlin.com/en/collections/bilderrahmen' },
  chippedblack: { name: 'chipped black', w: 4.4, slice: '123', url: 'https://www.frameworksberlin.com/en/collections/bilderrahmen' },
};
const GALLERY_FRAMES = ['walnut', 'black', 'oxblood', 'oak', 'darkbrown', 'chipped']; // photos without fr (people's own) take turns through these
// the shelves under 'all': one wood for all (a key of FRAMES), 'mixed' = each roaster's shelf a different wood (SHELF_WOODS, in turn),
// or 'glass' for the old tinted acrylic
// the landing page: 'flow' = a cover flow of roaster boxes in their coffees' flavour colours (Remon, 5 Dec 2026, after the iPod's
// Cover Flow), 'shelves' = the wooden shelves with every bag (the settings below are only for those)
const LANDING = 'flow';
const SHELF_WOOD = 'walnut'; // one dark wood for all (Remon, Dec 2026: the mix of woods was too much colour)
const SHELF_WOODS = ['chipped', 'walnut', 'black', 'oak', 'oxblood', 'darkbrown', 'cherry', 'chippedblack'];

// the gallery's wall: the visitor picks one with the round swatches under the intro (remembered in localStorage.galwall).
// bg = the colour (also tints the frosted menu bar + chips over a photo wall), ink = text on it, img = a wall photo that
// repeats down the page (stack the photo with a mirrored copy so it has no seam). the first one is the default
const GALLERY_WALLS = {
  black: { name: 'black', bg: '#000', ink: '#F7F7F5' },
  blue:  { name: 'blue plaster', bg: '#558299', ink: '#0F1A20', img: 'img/gallery/wall-blue.webp' },
  grey:  { name: 'frameworks grey', bg: '#DAD9D5', ink: '#111' },
};

