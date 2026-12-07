// NOT USED YET (Remon, 7 Dec 2026: the stamgast card is on hold, kept for later). Nothing on the site calls this.
// The stamgast card -> Google Wallet (Remon, 7 Dec 2026).
// Someone signs up for the postcard and gets the stamgast card (stamgast() in room.js): the deal (10%) + a code to show at the
// counter. "add to google wallet" calls this function, which signs a "save to Google Wallet" link for that card and sends it
// back; the phone opens it and Google adds the card. Only the code and the card's text go to Google, never the email.
// Apple Wallet is not here: it needs an Apple Developer account (99 $/year) and a pass certificate. Add it later if wanted.
//
// Setup (once):
//   1. pay.google.com/business/console (log in with the antibarist Google account) > Google Wallet API > sign up as an issuer.
//      Copy the Issuer ID (a long number). Until Google approves the issuer for public use, only the test accounts
//      you list there (e.g. your own) can add the card: fine for testing.
//   2. console.cloud.google.com: new project "antibarist wallet" > enable "Google Wallet API" > IAM > Service accounts > create
//      one ("wallet") > Keys > Add key > JSON. Download it. Then in the Wallet console > Users: invite the service account's
//      email as Developer.
//   3. Supabase dashboard (project oslqgxnihrzfrfdjpkhh) > Edge Functions > Secrets, add:
//        WALLET_ISSUER = <issuer id>
//        WALLET_KEY    = <the whole JSON file from step 2, pasted as it is>
//        WALLET_LOGO   = https://antibarist.de/... a square png of the logo (e.g. img/cat.png on white, pushed with the theme)
//   4. Edge Functions > Deploy a new function > Via editor: name it `wallet`, paste this file, turn OFF "Verify JWT"
//      (this file checks the visitor itself), Deploy. CLI: supabase functions deploy wallet --no-verify-jwt
//   5. room-config.js: wallet: true, then build + push the site. Update the Datenschutz is automatic (legal.js reads wallet).
// Test: sign up for the postcard on your phone, "add to google wallet" on the card.

import { createClient } from 'npm:@supabase/supabase-js@2';

const env = (k: string) => Deno.env.get(k) ?? '';
const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type' };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });

const b64url = (b: Uint8Array | string) => {
  const bytes = typeof b === 'string' ? new TextEncoder().encode(b) : b;
  let s = ''; bytes.forEach(x => s += String.fromCharCode(x));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
// sign a JWT with the service account's private key (RS256)
async function sign(claims: Record<string, unknown>, pem: string) {
  const der = Uint8Array.from(atob(pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const body = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64url(JSON.stringify(claims));
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(body)));
  return body + '.' + b64url(sig);
}
const text = (value: string) => ({ defaultValue: { language: 'en', value } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const issuer = env('WALLET_ISSUER'); let sa: { client_email?: string; private_key?: string } = {};
  try { sa = JSON.parse(env('WALLET_KEY') || '{}'); } catch { /* not set up */ }
  if (req.method !== 'POST' || !issuer || !sa.private_key) return reply({ error: 'no' }, 403);
  // only the site's visitors: every browser on the site has an anonymous Supabase account (the back room)
  const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: who } = await db.auth.getUser(jwt);
  if (!who?.user) return reply({ error: 'who' }, 401);

  const body = await req.json().catch(() => null);
  const code = String(body?.code || ''), deal = String(body?.deal || '').replace(/[<>"\\\n\r]/g, '').trim().slice(0, 60);
  if (!/^AB-[A-Z0-9]{4}$/.test(code) || !deal) return reply({ error: 'bad' }, 400);

  const classId = `${issuer}.antibarist_stamgast`;
  const object = {
    id: `${issuer}.stamgast_${code.slice(3)}_${who.user.id.slice(0, 8)}`,
    classId,
    state: 'ACTIVE',
    hexBackgroundColor: '#111111',
    ...(env('WALLET_LOGO') ? { logo: { sourceUri: { uri: env('WALLET_LOGO') } } } : {}),
    cardTitle: text('antibarist'),
    subheader: text('stamgast card'),
    header: text(deal),
    textModulesData: [
      { id: 'code', header: 'code', body: code },
      { id: 'where', header: 'where', body: 'Frameworks Berlin, Kreuzberg' },
    ],
    barcode: { type: 'QR_CODE', value: code, alternateText: code },
  };
  const url = 'https://pay.google.com/gp/v/save/' + await sign({
    iss: sa.client_email, aud: 'google', typ: 'savetowallet', iat: Math.floor(Date.now() / 1000),
    origins: ['https://antibarist.de'],
    payload: { genericClasses: [{ id: classId }], genericObjects: [object] },
  }, sa.private_key);
  return reply({ url });
});
