// Loads Clarity + GA4 (ids in track-config.js) and gives the page one call: hit('event_name', { ...details }).
// Loaded before app.js. When tracking is off, hit() does nothing, so app.js can call it everywhere.
// Everyone (Remon, Dec 2026: onlyTesters false), but only after a yes: a small banner asks once (localStorage.consent =
// 'yes' / 'no'), "no thanks" is as easy as "ok". A ?test= link counts as a yes. abConsent() (Datenschutz) asks again.
(() => {
  const C = window.TRACK_CONFIG || {}, q = new URLSearchParams(location.search), p = q.get('test');
  if (p !== null) { // ?test=lena turns it on for this browser, ?test=off turns it off
    if (p === 'off' || p === '0') localStorage.removeItem('tester');
    else localStorage.setItem('tester', p.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30) || 'tester');
    q.delete('test'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); // clean link if they share it
  }
  const tester = localStorage.getItem('tester') || '';
  window.hit = () => {};
  window.TESTER = '';
  window.abConsent = () => { localStorage.removeItem('consent'); location.reload(); };
  if (!(C.clarity || C.ga4)) return;
  const said = localStorage.getItem('consent');
  if (tester || said === 'yes') start();
  else if (!C.onlyTesters && !said) ask();

  function ask() {
    const b = document.createElement('div');
    b.className = 'consent'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'statistics');
    b.innerHTML = `<p>can we count visits? with your ok, Google Analytics and Microsoft Clarity show us how the site gets used (taps, scrolling, recordings of the visit). <button data-legal="datenschutz">datenschutz</button></p>
      <div><button class="cno">no thanks</button><button class="cok">ok</button></div>`;
    const done = yes => { localStorage.setItem('consent', yes ? 'yes' : 'no'); b.remove(); if (yes) start(); };
    b.querySelector('.cok').onclick = () => done(true);
    b.querySelector('.cno').onclick = () => done(false);
    document.body.appendChild(b);
  }

  function start() {
  window.TESTER = tester;
  const load = src => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); };
  const base = { tester: tester || 'public', screen: innerWidth < 900 ? 'phone' : 'desktop' };

  if (C.clarity) {
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    load('https://www.clarity.ms/tag/' + C.clarity);
    clarity('consent'); // they said yes (or came with a test link)
    if (tester) { clarity('identify', tester, null, null, tester); clarity('set', 'tester', tester); }
    clarity('set', 'screen', base.screen);
  }
  if (C.ga4) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    load('https://www.googletagmanager.com/gtag/js?id=' + C.ga4);
    gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    gtag('js', new Date());
    gtag('config', C.ga4, { anonymize_ip: true, user_properties: base });
  }
  // every event goes to both: GA4 as an event with its details, Clarity as an event (filter recordings by it) + tags
  window.hit = (name, d = {}) => {
    try {
      if (window.gtag) gtag('event', name, d);
      if (window.clarity) { clarity('event', name); Object.entries(d).forEach(([k, v]) => v != null && clarity('set', k, String(v).slice(0, 100))); }
    } catch (e) { /* never break the page for tracking */ }
  };
  // outbound links (maps, directions, instagram, telegram)
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="http"]'); if (!a) return;
    hit(a.id === 'chip' ? 'directions' : a.classList.contains('findus') ? 'find_us' : 'outbound', { url: a.href.slice(0, 100) });
  }, true);
  // how far into the visit: fires at 30 s, 1, 3 and 5 min while the tab is open
  [30, 60, 180, 300].forEach(s => setTimeout(() => !document.hidden && hit('time_on_site', { seconds: s }), s * 1000));
  // JS errors, so testers' broken moments show up
  addEventListener('error', e => hit('js_error', { msg: String(e.message).slice(0, 100), where: (e.filename || '').split('/').pop() + ':' + e.lineno }));
  }
})();
