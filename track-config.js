// Tracking for the testing group: Microsoft Clarity (heatmaps + session recordings) and Google Analytics 4 (events, funnels).
// Leave an id empty = that tool stays off.
//   Clarity: clarity.microsoft.com > New project > Settings > Overview: the project id (10 letters/numbers, e.g. 'abcd123xyz').
//   GA4: analytics.google.com > Admin > Data streams > Web: the measurement id ('G-XXXXXXXXXX').
//
// Who gets tracked (onlyTesters):
//   true  = only people who opened the site once with ?test=<name> in the link, e.g.
//           https://remontewodrosasefa-hash.github.io/antibarist-site/?test=lena
//           It's remembered in that browser. ?test=off turns it off again. Their name is attached to their sessions.
//   false = every visitor who says ok in the banner (track.js asks once). Testers' links still count as a yes.
window.TRACK_CONFIG = {
  clarity: 'zmsregrj4a',
  ga4: 'G-56F3F1D6Q8',
  onlyTesters: false, // everyone, after a yes in the banner (Remon, Dec 2026)
};
