// Impressum + Datenschutz: one full-screen page with two tabs, own addresses …/#impressum and …/#datenschutz
// (← or back closes it). Opened by any [data-legal] button: the line at the end of the shelves, the gallery and the cat sheet,
// and the link in the reserve sheet. Buttons, not <a href="#…">: on Shopify the page has a <base> pointing at GitHub.
// Details (name, address, email) come from LEGAL in data.js. The texts describe what the site really does: change them with it.

const LG = { pushed: false };
const lgOn = () => document.body.classList.contains('inlegal');

function lgImpressum(L) {
  const line = (...xs) => xs.filter(Boolean).join('<br>');
  return `<p class="lgshort">antibarist is hoa's coffee popup inside frameworks berlin. german law wants this page, so here it is.</p>
    <h3>Angaben gemäß § 5 DDG</h3>
    <p>${line('Antibarist', L.name, L.street, L.city)}</p>
    <h3>Kontakt</h3>
    <p>${line(`E-Mail: <a href="mailto:${L.email}">${L.email}</a>`, L.phone && `Telefon: ${L.phone}`)}</p>
    ${L.vat ? `<h3>Umsatzsteuer-ID</h3><p>Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG: ${L.vat}</p>` : ''}
    <h3>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h3>
    <p>${line(L.name, L.street, L.city)}</p>
    <h3>Verbraucherstreitbeilegung</h3>
    <p>Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>
    <h3>Haftung für Links</h3>
    <p>Diese Seite verlinkt auf Seiten anderer (z. B. Röstereien, Frameworks, Google Maps, Instagram, Telegram). Für deren Inhalte sind ausschließlich deren Betreiber verantwortlich. Wenn uns ein rechtswidriger Inhalt auffällt oder gemeldet wird, entfernen wir den Link.</p>`;
}

function lgDatenschutz(L) {
  const who = `${L.name}, ${L.street}, ${L.city}, <a href="mailto:${L.email}">${L.email}</a>`;
  return `<div class="lgshort"><b>the short version</b>
    <p>we don't sell anything here and there are no ads. no analytics unless you say ok when the site asks. your cat, its colours and your settings stay in your browser. what you post in the back room is stored with supabase so others can see it. if you reserve a bag, hoa gets your email to tell you when it's ready. you only get our postcards (emails) if you sign up for them (the stamp on the shelves). write to <a href="mailto:${L.email}">${L.email}</a> and we delete anything about you.</p></div>

    <h3>1. Verantwortlich</h3>
    <p>${who}</p>

    <h3>2. Hosting und Aufruf der Seite</h3>
    <p>Die Seite liegt bei GitHub Pages (GitHub Inc., USA) und wird unter antibarist.de über Shopify (Shopify International Ltd., Irland) ausgeliefert. Beim Aufruf verarbeiten diese Anbieter technisch nötige Daten wie IP-Adresse, Zeitpunkt, Browser und aufgerufene Adresse, um die Seite auszuliefern und vor Missbrauch zu schützen. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einer sicheren, funktionierenden Seite). Für Übermittlungen in die USA stützen sich die Anbieter auf das EU-US Data Privacy Framework bzw. Standardvertragsklauseln. Shopify setzt dabei nur technisch notwendige Cookies (Sicherheit, Land und Währung, die gespeicherte Cookie-Einstellung), ohne die die Seite nicht ausgeliefert werden kann (§ 25 Abs. 2 Nr. 2 TDDDG). Schriften liegen auf unserem eigenen Server, es wird keine Verbindung zu Google Fonts aufgebaut.</p>

    <h3>3. Speicher in deinem Browser</h3>
    <p>Wir setzen keine Werbe- oder Tracking-Cookies. Damit die Seite tut, was du willst, speichert sie ein paar Dinge im Speicher deines Browsers (localStorage), die nur dort bleiben: das Aussehen und den Namen deiner Katze, hell/dunkel, Ansichten und Hinweise, die du schon gesehen hast, geworfene Bohnen, das Wetter der letzten halben Stunde, deine Reservierungen und ob du dich für die Postkarte eingetragen hast (mit deiner Adresse gekürzt, z. B. re•••@gmail.com). Das ist für die von dir gewünschten Funktionen unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG). Du kannst es jederzeit in den Einstellungen deines Browsers löschen.</p>

    <h3>4. Reservieren und Postkarte (Newsletter)</h3>
    <p>Wenn du eine Tüte reservierst, schicken wir deine E-Mail-Adresse und die Kaffeesorte über das Kontaktformular von Shopify an Hoa, damit wir dir Bescheid geben können, wenn sie bereitliegt (Art. 6 Abs. 1 lit. b DSGVO). Damit wir alle Reservierungen an einem Ort haben, legen wir deine Adresse mit der Kaffeesorte außerdem in unserer Kundenliste bei Shopify ab, markiert als Reservierung und ohne Newsletter. Diese Anfrage geht über eine Funktion bei Supabase (Server in der EU), die nur weitergibt und nichts speichert. Bezahlt wird an der Theke, online wird nichts verkauft. Eine Reservierung meldet dich nicht für E-Mails an. Wir löschen die Daten, wenn die Reservierung erledigt ist.</p>
    <p>Wenn du dich über die Briefmarke auf der Startseite für die Postkarte einträgst, landet deine E-Mail-Adresse in unserer Kundenliste bei Shopify und wir schicken dir ab und zu eine E-Mail über Shopify Email: neue Kaffees, Rezepte, Verpackungen, Events. Direkt nach der Anmeldung schicken wir dir eine Willkommens-Mail mit einer Karte für 10 % auf einen Kaffee oder eine Tüte an der Theke. Angemeldet bist du, wenn du das Kästchen „send me emails from antibarist“ anhakst und abschickst. Shopify Email misst, ob eine Mail geöffnet und welche Links angeklickt wurden. Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Jede Mail enthält einen Abmeldelink, du kannst die Einwilligung jederzeit widerrufen. Dann löschen wir deine Adresse.</p>
    <h3>5. Back room</h3>
    <p>Der Back room ist freiwillig. Damit andere sehen, was du dort teilst, speichern wir es bei Supabase (Supabase Inc., USA; Server in der EU): Chat-Nachrichten, Bewertungen, Fotos, private Nachrichten, Check-ins an der Theke, "i'm going" bei Events, Stimmen, Reaktionen und "I had this", jeweils mit dem Namen, den du deiner Katze gibst. Du brauchst kein Konto, dein Browser bekommt eine anonyme Kennung. Solange die Seite offen ist, sehen andere deine Katze mit ihrem Aussehen, Namen und der Musik, die du gerade hörst. Private Nachrichten können nur die zwei Beteiligten lesen. Die Programmbibliothek von Supabase wird über jsDelivr (ein CDN) geladen, dabei wird deine IP-Adresse übertragen. Chat-Nachrichten werden außerdem in unsere Telegram-Gruppe gespiegelt (Telegram FZ-LLC, VAE) und Nachrichten von dort im Back room gezeigt. Antworten und Likes speichern wir wie Beiträge. Zu jedem Beitrag speichern wir das Aussehen deiner Katze, damit sie neben dem Beitrag zu sehen ist. Tippt man auf deinen Namen, sieht man dein Profil: deine Katze, deine Beiträge, Fotos und Bewertungen, die Kaffees, bei denen du "I had this" getippt hast, und die Events, zu denen du gehst. Wenn du Telegram-Pings einschaltest, speichern wir deine Telegram-Chat-ID; unser Bot schickt dir dann über Telegram, wer dir geschrieben oder auf deinen Beitrag geantwortet hat (bei Antworten mit dem Anfang des Textes, private Nachrichten nie). Ausschalten: im Back room oder mit /stop an den Bot. In deinem Profil kannst du freiwillig eine Zeile über dich, deinen Lieblingskaffee und wie du zu Hause Kaffee machst angeben; das sehen alle, zusammen mit deinem Namen und deiner Katze. Wenn du "keep your profile" nutzt, speichern wir deine E-Mail-Adresse bei Supabase, um dir Anmelde-Links zu schicken; sie ist für andere nicht sichtbar. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (du nutzt die Funktion). Eigene Beiträge kannst du jederzeit löschen, gemeldete Beiträge werden ausgeblendet.</p>

    <h3>6. Wetter</h3>
    <p>Das Fenster bei deiner Katze zeigt das aktuelle Wetter in Kreuzberg. Dafür fragt dein Browser Open-Meteo (Schweiz) ab, gesendet wird nur der feste Ort Kreuzberg. Dabei sieht Open-Meteo deine IP-Adresse (Art. 6 Abs. 1 lit. f DSGVO).</p>

    <h3>7. Musik</h3>
    <p>Musik läuft nur, wenn du auf Play tippst. Dann lädt dein Browser den Stream direkt von NTS Radio (NTS Radio Ltd., Großbritannien), das deine IP-Adresse sieht (Art. 6 Abs. 1 lit. b DSGVO). Für Großbritannien gilt ein Angemessenheitsbeschluss der EU.</p>

    <h3>8. Statistik</h3>
    <p>Nur wenn du im Hinweis unten auf der Seite auf "ok" tippst (oder die Seite über einen Test-Link für unsere Testgruppe öffnest), nutzen wir Google Analytics 4 (Google Ireland Ltd.) und Microsoft Clarity (Microsoft Ireland Operations Ltd.), um zu sehen, wie die Seite benutzt wird: aufgerufene Seiten, Klicks, Scrollen und Aufnahmen der Sitzung, ohne Werbung und mit gekürzter IP-Adresse. Dafür werden Cookies und ähnliche Kennungen in deinem Browser gespeichert. Grundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG). Bei "no thanks" wird nichts geladen. Daten können dabei in die USA übermittelt werden (EU-US Data Privacy Framework). Du kannst deine Wahl jederzeit ändern: <button class="lglink" onclick="abConsent()">Einstellung ändern</button>.</p>

    <h3>9. Links</h3>
    <p>Links zu Google Maps, Instagram, Telegram, Frameworks und den Röstereien öffnen deren Seiten. Erst dann gelten deren Datenschutzregeln, vorher wird nichts an sie gesendet.</p>

    <h3>10. Deine Rechte</h3>
    <p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch (Art. 15 bis 21 DSGVO) und kannst Einwilligungen jederzeit für die Zukunft widerrufen. Schreib uns einfach: <a href="mailto:${L.email}">${L.email}</a>. Du kannst dich auch bei einer Aufsichtsbehörde beschweren, z. B. bei der Berliner Beauftragten für Datenschutz und Informationsfreiheit.</p>`;
}

function drawLegal(tab) {
  const L = window.LEGAL || {}, el = $('legal');
  el.innerHTML = `<button class="x" id="legalX" aria-label="close"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
    <div class="lgin">
      <div class="lgtabs" role="tablist">${['impressum', 'datenschutz'].map(t => `<button role="tab" aria-selected="${t === tab}" class="${t === tab ? 'on' : ''}" data-tab="${t}">${t}</button>`).join('')}</div>
      <div class="lgbody">${tab === 'impressum' ? lgImpressum(L) : lgDatenschutz(L)}</div>
      <p class="lgdate">stand: ${L.updated || ''}</p>
    </div>`;
  el.scrollTop = 0;
  $('legalX').onclick = () => closeLegal();
  el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { history.replaceState(null, '', '#' + b.dataset.tab); drawLegal(b.dataset.tab); });
}
function openLegal(tab) {
  hit('legal_' + tab);
  const was = lgOn();
  if (location.hash !== '#' + tab) { if (was) history.replaceState(null, '', '#' + tab); else { history.pushState(null, '', '#' + tab); LG.pushed = true; } }
  drawLegal(tab); document.body.classList.add('inlegal'); $('legal').setAttribute('aria-hidden', 'false');
}
function closeLegal(fromHistory) {
  if (!lgOn()) return;
  document.body.classList.remove('inlegal'); $('legal').setAttribute('aria-hidden', 'true');
  if (!fromHistory && /^#(impressum|datenschutz)$/.test(location.hash)) { if (LG.pushed) history.back(); else history.replaceState(null, '', location.pathname + location.search); }
  LG.pushed = false;
}
const lgHash = () => (location.hash.match(/^#(impressum|datenschutz)$/) || [])[1];
document.addEventListener('click', e => { const b = e.target.closest('[data-legal]'); if (b) { e.preventDefault(); openLegal(b.dataset.legal); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && lgOn()) closeLegal(); });
addEventListener('popstate', () => { const t = lgHash(); if (t) openLegal(t); else closeLegal(true); });
if (lgHash()) openLegal(lgHash()); // a shared link straight into it
