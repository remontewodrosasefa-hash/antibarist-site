# Antibarist · roasters page

Read this first. It explains what this is, how it's built, and the rules.

## What this is
Website for **Antibarist**, barista **Hoa**'s coffee popup inside **Frameworks Berlin** (framing shop, Kreuzberg). Instagram @antibarist, Telegram group t.me/antibarist.

This page: the visitor picks one of Hoa's roasters and sees the coffees he sells from them. Visitors are shown as little line cats walking along the bottom.

The design comes from the Figma file **"Antibarist · roasters"**, page **"Black & white"** (owner: Remon). Figma is the source of truth: design changes go there first, then into code.

## Files
```
index.html   markup: menu line, search row + ticker, stage, cats, controls, card, overlays
style.css    all styles. mobile first, desktop from 900px
app.js       all logic (no framework, no build step)
data.js      roasters, coffees, prices, drinks, events, ticker text, music  <- edit content here
cats-data.js made by tools/make-cats.py: pixel cat frame lists + head anchor per frame (don't edit by hand)
room.js      the back room: chat, reviews, bag photos, private messages, real cats (loaded after app.js)
room-config.js  Supabase url + anon key for the back room. Empty = demo mode
track-config.js Clarity project id + GA4 measurement id for the testing group. Empty = off
track.js     loads Clarity + GA4 and defines hit(name, details) (loaded before app.js; a no-op when off)
supabase/backroom.sql  tables, safety rules, photo bucket for the back room. Run once in Supabase
img/cats/    pixel cat sprites (side view, facing right): kitten/<coat>.png (50 coats), kitten/marks/ (tintable markings),
             cat/cat-1..6.png (grown-up breeds), meow.png. Made from two packs Remon added (zips "Cats Download" +
             "Pet Cats Pack") by tools/make-cats.py (needs Pillow + numpy)
img/cat.png  Hoa's sticker cat (cut out from a photo of his holographic sticker). Not used since the pixel cats
img/bags/    one image per roaster, one per coffee (<roaster>-<coffee>.jpg), liquiddream-1..5 = Liquid Dream label cards
             (liquiddream-N-art.jpg = just the artwork, used on the page)
img/bags/cut/ the white-background product shots with the white removed (.webp, 720px), used on the page
```
Run: open `index.html` in a browser, or `npx serve .`
Hosted: GitHub Pages from `main` of github.com/remontewodrosasefa-hash/antibarist-site (public) at https://remontewodrosasefa-hash.github.io/antibarist-site/ . Push to `main` = live in about a minute.

## Design rules (from Remon)
- **Mobile first.** ~99% of visitors are on phones. Test at 390 x 844.
- **Black and white interface.** Colour only comes from the real bag images, from a coffee's flavour notes on its own page (see Coffee page), and from the colours a visitor picks for their own cat (Remon, Dec 2026).
- **No fake "raw" effects**: no tape, no red scribbles, no marker frames, no fake handwriting fonts, no grain. They look AI-made.
- **No generic Claude UI** (boxy buttons with hard black offset shadows).
- Fonts: **DM Sans** (UI), **DM Mono** (small labels, numbers, prices), **Anton** (menu words, placeholder for Hoa's handwriting; roaster card names), **Amatic SC** (logo only, logo is off for now).
- Copy: plain, lowercase is fine, short. Never "specialty coffee", nothing snobby. No em dashes.

## How it works
- **Menu** (top): page names in Anton (placeholder for Hoa's handwritten words), spread across the full width. No logo for now (Remon, Dec 2026), so on mobile all four words fit on one line without scrolling (font size scales with the screen width). No drawn line. Current page = black box.
- **Search row**: shows where you are. No outline or background (it looked like a text input). Inside a roaster a ← back arrow shows (none on the landing page). On the right a black "directions" pill opens Antibarist x Frameworks Coffee POP UP on Google Maps (their page with the ratings and the route button; a Maps search by name + address, swap in the exact place link when there is one). Filter button (mobile) filters roasters by origin.
- **Ticker**: running text from `TICKER` in data.js. Speed is set in px/second (`tickSpeed()` in app.js, 28 px/s), so it stays the same whatever the text length.
- **Row of bags**: `build()` makes columns (label + panel). `tilt()` is a coverflow: the centred bag faces you, neighbours turn away (perspective from the screen centre). It runs every scroll frame with no CSS transition on transform (a transition here makes it laggy). Scroll-snap centres one bag and a swipe stops at the next one (`scroll-snap-stop`); the mouse wheel moves one bag per gesture. Buttons, wheel and taps glide with our own eased scroll in `center()` (`SLIDE_MS`, 750 ms, sine ease in-out). Swipes are our own too (touch handlers after `center()`, `touch-action:none` on the stage): the row follows the finger, and on release it glides on at the finger's speed and eases to a stop on the next card (`center(i, false, v)`, 320 to 650 ms), not the browser's `smooth`, which is too fast. Above the roaster cards a small label says "current coffee selection · 9 roasters · 20 coffees" (`#selhead`, placed in `sizePanels()`, counts follow the origin filter). Roasters view is **type only, no photos**: each card is square and shows number, name (auto-shrunk by `fitNames()` so words never break and it fits the square), and up to 3 coffees; the centred card is black and the others fade out. Coffee panels are square photos too (`sizePanels()` sizes both). **Inside a roaster (coffees view) the page turns black**: `body.coffees` swaps the colour variables in style.css (`--bg`, `--ink`, `--paper` = text on black things); sheets, popups and toasts stay light. Icons use `currentColor` so they follow. Bags blend into the black: cut-outs (`.panel.cut`, from `img/bags/cut/`) sit straight on it; any other photo fades out at its edges (CSS mask).
- **Controls**: roasters view (landing page) = a line about the music, then prev / listen / next, then a "customize your cat" pill with a cat face below (the listen button is light, so the black centred card stays the main thing). To open a roaster, tap its centred card. Nothing moves on its own: users swipe or tap. Coffees view = prev / Reserve · price / next. **No online sales**: Reserve opens a sheet that asks for an email (`reserve()` in app.js); the bag is picked up and paid at the counter.
- **Card**: roasters view = no card (hidden). Coffees view = facts of the centred coffee (tap = open the coffee page).
- **Coffee page**: tap a coffee that's already centred (or the card) to open `#coffee`, a full-screen page with the bag, flavour notes, facts and Add to bag. Tapping a coffee that isn't centred only centres it. The background is a gradient of the coffee's flavour colours: each note in `notes` (data.js) is matched against `FLAVOUR_COLOURS`, up to 3 colours, centred layout, round ✕ (or Esc, or tap empty space) to close. Text is black or white, whichever reads better; if neither reaches 4.5:1 contrast on every colour, the colours are darkened until white does (`coffeeColours()`). Coffees without notes get a dark grey page with "notes coming".
- **Cats**: `class Cat`. **Only your own cat is on the main page.** Everyone else is in the strip at the top of the Back room sheet (`roomCats`, walking on `roomFloor`). Your cat walks along a surface, sit, then hop to another (`SURF` + `WEIGHTS` in app.js: floor, card, centred bag, search bar, ticker, active menu word). It's calm on purpose: it sits 6 to 14 s after landing, mostly strolls (`HOP_STROLL` = 0.7), and only jumps about every 30 s. If a surface leaves the screen they jump down to the floor. Your cat never covers anything tappable (buttons, links, bag labels/panels): `freeSpots()`/`safeFx()` only let it land, sit or stroll where nothing is underneath, and if a button moves under it, it hops aside. On desktop the floor is the buttons' baseline (the roaster cards reach too low to stand above). Every cat is one real visitor with the page open. Tap another cat = name + "message" (opens a private thread in the back room). While music plays it wears headphones over whatever it has on and bops (`.cat.tuned`); the saved look doesn't change.
- **Pixel cats**: every cat is a `Sprite` drawing on a canvas at sprite size, scaled up with hard pixels (`--k` = screen px per sprite px: 2 on phones, 3 on desktop). Two kinds: **kitten** (50 coats + markings: tabby, socks, ears, face, tail, front/back paws, tinted in one `MARKC` colour; sits, looks around, lies down) and **grown-up** (6 breeds in `BREEDS`; also grooms, scratches, stretches, meows, naps). Walking = walk frames, a jump = run frames, walking left = the canvas flipped. When it sits down it waits a moment, then does its **habit** (`HABITS`: steps of [animation, ms]; meow shows the pack's meow lines in the ink colour). Things to wear (`WEAR`: beanie, crown, party hat, flower, bow, halo, headphones, shades) are one-colour pixel art in sprite pixels, placed every frame from that frame's head anchor in cats-data.js (`big` = kitten, `small` = grown-up, `front` = grown-up facing you); auto wear colour = black on the light page, white on the black one. On the black page cats get a thin light edge so dark coats stay visible. To change sprites or animations: edit tools/make-cats.py and re-run it.
- **Your cat sheet** (`catSheet()`, tap your cat or "customize your cat"): live preview cat that strolls and shows its habit, name, "surprise me" (`randomLook()`), kind, coat (scrolling grid of thumbnails), markings + markings colour (kittens), habit, wearing (tiles show your own cat wearing each thing), wear colour (`COLOURS`), size (`SIZES`), walk speed (`PACES`). Changes apply live and are saved in `localStorage.mycat` (old saved looks are fixed up by `fixLook()`). Back room cats get a random look. **Fake for now** (random names).
- **Music (NTS Infinite Mixtapes, matched to the coffee)**: nothing plays on its own, only on a tap. Roasters page: a line above the button says "listen to music that matches the coffee while you browse"; "listen" plays the mixtape most of the centred roaster's current coffees get (`roasterMix()`), and the line becomes "matches DAK's current coffees". While browsing it follows the centred roaster once a card stays put for `FOLLOW_MS` (1.2 s), so quick swipes don't cause gaps. Each coffee page has a line under the flavour notes with its own mixtape, picked from its notes like its colour: `FLAVOUR_MUSIC` + `MIXTAPES` in data.js, `mixFor()` in app.js (notes read in order, first match wins; decaf = low key, no notes = field recordings, Mystery Pick = random). If music is on, opening a coffee page switches to its mixtape ("now playing poolside · because mango"); swiping through bags does not. It keeps playing until stopped: on the coffees view a chip in the search row shows what's playing, tap = stop. `radioUI()` updates every place that shows it (button + line, chip, coffee line, cat, lock screen).
- **Menu / Events**: open a bottom sheet.
- **Back room** (`room.js`): a bottom sheet with the room strip (cats) and 4 tabs. **chat** (everyone), **reviews** (pick a coffee, 1 to 5 filled circles, text), **photos** (share a photo of a bag, optional caption + coffee; tap = big view), **messages** (private, one thread per person). Tap any cat in the strip, or anyone's name on a post, to message them. A new message = toast + dot on the Back room menu word + count on the tab. Posting asks for a name first if your cat is still called "you". Every post has delete (yours) or report (others'). The coffee page shows that coffee's reviews ("●●●●○ 2 reviews in the back room", tap = reviews filtered to it). Photos are made smaller in the browser before upload (1280px jpeg).
  - **Cats** in the strip = you + one cat per other open browser, with their own look (presence). Your look is sent whenever it changes (`announce()`, hooked into `me.dress`).
  - **Two backends, same calls**: live = Supabase when `room-config.js` is filled in (anonymous sign-in per browser, no sign-up; rules in `supabase/backroom.sql`: only the two people can read a message, you can only post/delete as yourself, upload into your own folder, max 6 posts / 15 messages a minute, 3 reports hide a post). Demo = nothing configured: localStorage, each **tab** is a different visitor, so two tabs = two people.
  - **Moderation** (Hoa): Supabase Table Editor > posts > set `hidden` true or delete the row. `reports` lists what was reported.
- **Tracking (testing group)**: `track.js` + `track-config.js`. Only browsers opened once with `?test=<name>` are tracked (remembered in localStorage, `?test=off` stops it); the name is the Clarity user id + `tester` tag and a GA4 user property. Events via `hit()`: roaster_seen / coffee_seen (centred 1.5 s), roaster_open, coffee_page, reserve_open, reserve_submit, add_to_bag, music_play / music_stop, cat_sheet, menu_<page>, filter, back, room_tab, room_post, room_message, directions, find_us, outbound, time_on_site, js_error. Clarity gives heatmaps + recordings. Tracking everyone (`onlyTesters: false`) needs a consent banner first (Germany).

## Real vs placeholder
**Real:** roaster names, coffee names, varieties, bag sizes, prices (Hoa's sheet), drinks menu, ticker text, the cat drawing (no longer on the page).

**Cat sprites:** "Pet Cats Pack" is CC0 (License.txt in the zip). "Cats Download" (the kittens) came with no licence file: check where it's from and that it allows use on a commercial site before going live.

**Placeholder:**
- Back room runs in demo mode until `room-config.js` has a Supabase project (see the top of `supabase/backroom.sql`).
- Per-coffee bag images: 13 coffees bought via Kofio use Kofio's product shots (kofio.cz, flattened onto white). Right Paw and Bean Bodega aren't on Kofio, so they still use the roaster image. Liquid Dream: their own label cards from liquiddream (padded to square on white). Mi Finquita, Nestor Lasso, Las Flores are exact. El Girasol Gesha uses Liquid Dream's Gesha card (farm on it: Rogelio Santiz Gómez, not El Girasol). El Girasol Pink Bourbon has no card yet: reuses their subscription photo.
- Roaster images are the roasters' own marketing images (some aren't bags: The Naughty Dog = dachshund photo, Coffeein = barista). To be replaced by **Hoa's own photos taken at his counter** (portrait, same spot, same light, background kept). Hoa should ask roasters before using their images live.
- Bean Bodega reuses the DAK image.
- Origins missing for the 5 Liquid Dream coffees and the Christmas Coffee.
- Flavour notes: 16 of 20 coffees have them (sources listed in data.js: roasters' own pages, cards and retailer listings, so the lot on Hoa's shelf may differ). Still missing, get from Hoa: El Girasol Gesha + Pink Bourbon (Liquid Dream), Right Paw Ethiopia Washed. Mystery Pick has none on purpose.
- Vista Paraiso: Kofio sells both a Friedhats and a Scenery version. Hoa's sheet says Friedhats, the site uses the Friedhats bag. Check with Hoa which one he has.
- Menu words are a font, not Hoa's handwriting.
- NTS streams and API are public but not official or documented: ask NTS before going live, and they could change the URLs. The flavour → mixtape table is a first guess, check it with Hoa.
- Events dates.
- Reservations: only saved in the visitor's own browser (localStorage). Nobody receives them yet: needs a form service or small server that emails Hoa.

## Next steps
1. Hoa's bag photos into `img/bags/` (file names already listed in data.js).
2. Scan Hoa's handwriting for the menu words.
3. Back room: make the Supabase project and fill in `room-config.js` (presence, chat, reviews, photos, messages are built). Still to do: Telegram bridge (a bot in the group mirroring one topic into chat), a badge for Hoa's own posts, and the back room (photos, messages) in the Datenschutz.
4. Send reservations somewhere real (e.g. Formspree or the same small server), so Hoa gets the email.
5. Before selling in Germany: Impressum, Datenschutz, Widerruf, AGB, LUCID, and Kaffeesteuer for coffee bought from roasters outside Germany. Check with a professional.
