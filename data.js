// Antibarist data. Edit this file to change roasters, coffees, prices and images.
// Source: Hoa's buying sheet (Dec 2026). origin '' = still to confirm with Hoa.

window.ROASTERS = [
  { id: 'friedhats',  name: 'Friedhats',       img: 'img/bags/friedhats.jpg' },
  { id: 'naughtydog', name: 'The Naughty Dog', img: 'img/bags/naughtydog.jpg' },
  { id: 'september',  name: 'September',       img: 'img/bags/september.jpg' },
  { id: 'dak',        name: 'DAK',             img: 'img/bags/dak.jpg' },
  { id: 'liquiddream',name: 'Liquid Dream',    img: 'img/bags/liquiddream.jpg' },
  { id: 'doubleshot', name: 'Doubleshot',      img: 'img/bags/doubleshot.jpg' },
  { id: 'coffeein',   name: 'Coffeein',        img: 'img/bags/coffeein.jpg' },
  { id: 'rightpaw',   name: 'Right Paw',       img: 'img/bags/rightpaw.jpg' },
  { id: 'beanbodega', name: 'Bean Bodega',     img: 'img/bags/beanbodega.jpg' }, // placeholder: reuses DAK image
  { id: 'curious',    name: 'Curious Coffee',  img: 'img/bags/shelf/curious-paola-trujillo.webp' },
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
// Per-coffee bag shots: img/bags/shelf/ = photos of the real bags at the counter (Dec 2026, square crops, 720px webp).
// The rest are Kofio's product images (kofio.cz), flattened onto white. Paola Trujillo: notes printed on the bag.
window.COFFEES = [
  { r: 'liquiddream', n: 'Mi Finquita',   v: 'Bourbon',      o: '', g: 100, p: 17.40, proc: 'natural', notes: ['floral', 'candy', 'complex'], img: 'img/bags/liquiddream-1-art.jpg' },
  { r: 'liquiddream', n: 'Nestor Lasso',  v: 'Sidra',        o: '', g: 100, p: 12.90, proc: 'anaerobic natural', notes: ['bold', 'juicy', 'vibrant'], img: 'img/bags/liquiddream-2-art.jpg' },
  { r: 'liquiddream', n: 'Las Flores',    v: 'Chiroso',      o: '', g: 100, p: 12.90, proc: 'natural', notes: ['vibrant', 'floral', 'complex'], img: 'img/bags/liquiddream-3-art.jpg' },
  { r: 'liquiddream', n: 'El Girasol',    v: 'Gesha',        o: '', g: 100, p: 12.90, img: 'img/bags/liquiddream-4-art.jpg' },
  { r: 'liquiddream', n: 'El Girasol',    v: 'Pink Bourbon', o: '', g: 100, p: 11.90, img: 'img/bags/liquiddream-5-art.jpg' },
  { r: 'friedhats',   n: 'Gesha Village #151',    o: 'Ethiopia',   g: 100, p: 29.40, proc: 'natural', notes: ['floral', 'sweet tea', 'blood orange'], img: 'img/bags/cut/friedhats-gesha-village.webp' },
  { r: 'friedhats',   n: 'Bogalech Dukallee',     o: 'Ethiopia',   g: 250, p: 21.90, proc: 'natural', notes: ['mango', 'oolong tea', 'cacao nibs'], img: 'img/bags/cut/friedhats-bogalech.webp' },
  { r: 'friedhats',   n: "Rung'eto Kiangoi #056", o: 'Kenya',      g: 250, p: 20.90, proc: 'washed', notes: ['blood orange', 'rhubarb', 'mandarin peel'], img: 'img/bags/cut/friedhats-kiangoi.webp' },
  { r: 'friedhats',   n: 'Vista Paraiso',         o: 'Costa Rica', g: 250, p: 23.40, notes: ['guava', 'pickled peach', 'cocoa'], img: 'img/bags/cut/friedhats-vista-paraiso.webp' },
  { r: 'september',   n: 'Getachew Zekele',       o: 'Ethiopia',   g: 250, p: 28.40, proc: 'washed', notes: ['tropical fruit', 'honey', 'floral'], img: 'img/bags/shelf/september-getachew.webp' },
  { r: 'dak',         n: 'Blackberry Dust',       o: 'Ethiopia',   g: 200, p: 23.40, notes: ['blueberry yoghurt', 'blackberry', 'wild strawberry'], img: 'img/bags/shelf/dak-blackberry-dust.webp' },
  { r: 'naughtydog',  n: 'Castanhas do Brazil',   o: 'Brazil',     g: 200, p: 14.90, proc: 'natural', notes: ['dark chocolate', 'hazelnut nougat', 'brazil nuts'], img: 'img/bags/cut/naughtydog-castanhas.webp' },
  { r: 'naughtydog',  n: 'Christmas Coffee', v: 'limited', o: '',  g: 200, p: 20.90, notes: ['eggnog', 'vanilla ice cream', 'christmas cookies'], img: 'img/bags/cut/naughtydog-christmas.webp' },
  { r: 'naughtydog',  n: 'Unicorn Blend #16',     o: 'Blend',      g: 200, p: 18.90, proc: 'washed & co-fermented', notes: ['watermelon bubble gum', 'spiced tea', 'milk chocolate'], img: 'img/bags/cut/naughtydog-unicorn-16.webp' },
  { r: 'naughtydog',  n: 'Pawffice Espresso #2',  o: 'Blend',      g: 200, p: 10.90, notes: ['bitter chocolate', 'pecan', 'praline', 'biscuit'], img: 'img/bags/cut/naughtydog-pawffice-espresso.webp' },
  { r: 'naughtydog',  n: 'Pawffice Filter',       o: 'Blend',      g: 200, p: 12.40, proc: 'washed', notes: ['nougat', 'wild berries', 'praline'], img: 'img/bags/cut/naughtydog-pawffice-filter.webp' },
  { r: 'coffeein',    n: 'Nogales Decaf',         o: 'Colombia',   g: 200, p: 17.90, notes: ['berries', 'caramel', 'fresh fruit'], img: 'img/bags/shelf/coffeein-nogales-decaf.webp' },
  { r: 'doubleshot',  n: 'Don Oscar Decaf',       o: 'Costa Rica', g: 300, p: 17.90, notes: ['caramel', 'dried apple'], img: 'img/bags/shelf/doubleshot-don-oscar-decaf.webp' },
  { r: 'curious',     n: 'Paola Trujillo',  v: 'Sydra', o: 'Colombia', g: 170, p: null, proc: 'washed', notes: ['lavender', 'red fruits', 'lime'], img: 'img/bags/shelf/curious-paola-trujillo.webp' }, // price: ask Hoa
  { r: 'rightpaw',    n: 'Ethiopia Washed', v: '74158', o: 'Ethiopia', g: null, p: 11.40 },
  { r: 'beanbodega',  n: 'Mystery Pick', v: 'random', o: '', g: null, p: 5.90 },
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

window.TICKER ='caution · may cause addiction  ·  open tue–fri 8–16 · sat 9–17  ·  paul-lincke-ufer  ·  filter coffee, not people  ·  ';

window.DRINKS = [
  ['Coffee', [['Hot Black', '3.30'], ['Hot White (Milk / Oatmilk)', '3.50'], ['Pourover', '4.50'], ['Super Size Me', '+0.50']]],
  ['Signature drinks', [['Caffee Mocha', '4.50'], ['Einspänner 2.0', '4.50']]],
];

// id = never change it once people say they're going (their "going" is saved under it). New event = new id
window.EVENTS = [
  { id: 'luko-2026-11-14', date: 'Sat 14 Nov · 12–18', name: 'Antibarist x Luko · brew your own cup', place: 'The Playce at Studio 5' },
  { id: 'cupping-club', date: 'every few weeks', name: 'Cupping Club', place: 'date posted in the back room' },
];

// the vote in the back room (Hoa sets it). New question = new id, so old votes don't count. null = no vote
// PLACEHOLDER question + options: ask Hoa
window.VOTE = {
  id: 'next-shelf-1',
  q: 'what should be on the shelf next?',
  options: ['a natural from ethiopia', 'something from colombia', 'a decaf worth drinking', 'a funky experimental lot'],
};

window.TELEGRAM = 'https://t.me/antibarist';
window.INSTAGRAM = 'https://instagram.com/antibarist';

// Gallery (gallery.js): photos from the shoots at the counter, img/gallery/g<NNN>.webp (1400px). k = category (GALLERY_KINDS),
// s = shoot (GALLERY_SHOOTS), c = caption (roaster, only where it's clear on the bag), w/h = size so the page doesn't jump while loading.
const GALLERY_KINDS = { art: 'bags & art', shelf: 'the shelf', counter: 'the counter', close: 'close up' };
const GALLERY_SHOOTS = { a: '22 oct', b: '28 oct', c: '18 nov' };
const GALLERY = [
  { f: 'g001', k: 'shelf', s: 'a', c: '', w: 787, h: 1400 },
  { f: 'g004', k: 'art', s: 'a', c: 'sey', w: 787, h: 1400 },
  { f: 'g007', k: 'shelf', s: 'a', c: 'september + sey', w: 787, h: 1400 },
  { f: 'g009', k: 'shelf', s: 'a', c: '', w: 1400, h: 787 },
  { f: 'g011', k: 'art', s: 'a', c: 'september + sey', w: 787, h: 1400 },
  { f: 'g014', k: 'shelf', s: 'b', c: 'leicht + september', w: 1400, h: 787 },
  { f: 'g015', k: 'art', s: 'b', c: 'helm', w: 933, h: 1400 },
  { f: 'g021', k: 'close', s: 'b', c: 'helm', w: 933, h: 1400 },
  { f: 'g025', k: 'counter', s: 'b', c: '', w: 933, h: 1400 },
  { f: 'g027', k: 'shelf', s: 'b', c: 'helm', w: 1400, h: 933 },
  { f: 'g029', k: 'close', s: 'b', c: 'helm', w: 1400, h: 933 },
  { f: 'g034', k: 'close', s: 'b', c: 'helm', w: 1400, h: 933 },
  { f: 'g036', k: 'counter', s: 'b', c: '', w: 1400, h: 787 },
  { f: 'g038', k: 'shelf', s: 'b', c: 'helm', w: 933, h: 1400 },
  { f: 'g042', k: 'art', s: 'b', c: 'helm', w: 933, h: 1400 },
  { f: 'g045', k: 'art', s: 'b', c: 'tatmara', w: 933, h: 1400 },
  { f: 'g047', k: 'counter', s: 'b', c: '', w: 1400, h: 933 },
  { f: 'g048', k: 'close', s: 'b', c: 'tatmara', w: 933, h: 1400 },
  { f: 'g050', k: 'close', s: 'b', c: 'tatmara', w: 1400, h: 933 },
  { f: 'g052', k: 'counter', s: 'b', c: '', w: 1400, h: 787 },
  { f: 'g054', k: 'counter', s: 'b', c: '', w: 933, h: 1400 },
  { f: 'g056', k: 'counter', s: 'b', c: '', w: 933, h: 1400 },
  { f: 'g057', k: 'counter', s: 'b', c: '', w: 933, h: 1400 },
  { f: 'g058', k: 'art', s: 'b', c: 'helm', w: 787, h: 1400 },
  { f: 'g059', k: 'counter', s: 'b', c: '', w: 933, h: 1400 },
  { f: 'g062', k: 'art', s: 'b', c: 'mulugeta', w: 933, h: 1400 },
  { f: 'g065', k: 'art', s: 'b', c: 'mulugeta', w: 933, h: 1400 },
  { f: 'g071', k: 'close', s: 'b', c: 'mulugeta', w: 1400, h: 933 },
  { f: 'g074', k: 'close', s: 'b', c: 'mulugeta', w: 1400, h: 1058 },
  { f: 'g077', k: 'close', s: 'b', c: 'mulugeta', w: 1400, h: 933 },
  { f: 'g078', k: 'shelf', s: 'b', c: '', w: 933, h: 1400 },
  { f: 'g081', k: 'shelf', s: 'b', c: 'leicht · tatmara · helm', w: 933, h: 1400 },
  { f: 'g083', k: 'shelf', s: 'b', c: '', w: 933, h: 1400 },
  { f: 'g086', k: 'counter', s: 'b', c: 'tatmara', w: 933, h: 1400 },
  { f: 'g094', k: 'shelf', s: 'b', c: '', w: 933, h: 1400 },
  { f: 'g096', k: 'shelf', s: 'b', c: '', w: 933, h: 1400 },
  { f: 'g098', k: 'art', s: 'b', c: 'helm', w: 933, h: 1400 },
  { f: 'g099', k: 'counter', s: 'c', c: '', w: 933, h: 1400 },
  { f: 'g101', k: 'art', s: 'c', c: '', w: 1400, h: 933 },
  { f: 'g105', k: 'art', s: 'c', c: '', w: 933, h: 1400 },
  { f: 'g106', k: 'art', s: 'c', c: '', w: 933, h: 1400 },
  { f: 'g109', k: 'art', s: 'c', c: '', w: 933, h: 1400 },
  { f: 'g110', k: 'shelf', s: 'c', c: '', w: 1400, h: 933 },
  { f: 'g113', k: 'art', s: 'c', c: 'poppy beans', w: 933, h: 1400 },
  { f: 'g119', k: 'art', s: 'c', c: 'poppy beans', w: 933, h: 1400 },
  { f: 'g121', k: 'shelf', s: 'c', c: '', w: 1400, h: 933 },
  { f: 'g125', k: 'art', s: 'c', c: '', w: 933, h: 1400 },
  { f: 'g126', k: 'art', s: 'c', c: '', w: 933, h: 1400 },
  { f: 'g131', k: 'art', s: 'c', c: '', w: 933, h: 1400 },
  { f: 'g132', k: 'shelf', s: 'c', c: '', w: 1400, h: 933 },
  { f: 'g136', k: 'close', s: 'c', c: 'discovery box', w: 933, h: 1400 },
  { f: 'g139', k: 'counter', s: 'c', c: 'discovery box', w: 1400, h: 933 },
  { f: 'g142', k: 'close', s: 'c', c: 'bourbon aji', w: 933, h: 1400 },
  { f: 'g144', k: 'close', s: 'c', c: 'bourbon aji', w: 933, h: 1400 },
  { f: 'g145', k: 'close', s: 'c', c: '', w: 933, h: 1400 },
  { f: 'g146', k: 'counter', s: 'c', c: '', w: 1400, h: 933 },
  { f: 'g152', k: 'counter', s: 'c', c: '', w: 1400, h: 933 },
  { f: 'g156', k: 'counter', s: 'c', c: '', w: 1400, h: 933 },
  { f: 'g157', k: 'art', s: 'c', c: 'sey', w: 933, h: 1400 },
  { f: 'g159', k: 'art', s: 'c', c: 'sey', w: 933, h: 1400 },
];
