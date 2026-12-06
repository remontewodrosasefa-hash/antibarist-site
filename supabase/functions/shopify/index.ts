// Reservations -> Shopify > Customers (Remon, 6 Dec 2026: "all the emails in one place").
// When someone reserves a bag, the site (reserve() in app.js -> shopCustomer() in room.js) calls this function. It finds the
// email in Shopify > Customers or adds it, with the tag `reserved` and a line in the note ("reserved Liquid Dream · Mi Finquita
// · 100 g, 6.12.2026"). They are NOT subscribed to the postcards: they didn't ask (Shopify Email only mails subscribers anyway).
// Postcard sign-ups don't come through here: they use Shopify's own sign-up form (tag `postcard`), because that's what sends
// Shopify's "please confirm" email (double opt-in, needed in Germany).
// Hoa still gets each reservation as an email too (the Shopify contact form, see shopPost() in app.js).
//
// Setup (once):
//   1. Shopify Dev Dashboard (dev.shopify.com, log in with the store owner's account) > Apps > Create app, name "antibarist site".
//      In the new version: Access > Admin API scopes: read_customers, write_customers. Release it, then Install on the store
//      (gf1d8s-gm). The app and the store must be in the same organization. Settings: copy Client ID and Client secret.
//   2. Supabase dashboard (project oslqgxnihrzfrfdjpkhh) > Edge Functions > Secrets, add:
//        SHOPIFY_SHOP = gf1d8s-gm      SHOPIFY_CLIENT_ID = <client id>      SHOPIFY_CLIENT_SECRET = <client secret>
//   3. Edge Functions > Deploy a new function > Via editor: name it `shopify`, paste this file, turn OFF "Verify JWT"
//      (this file checks the visitor itself, below), Deploy. With the CLI instead: supabase functions deploy shopify --no-verify-jwt
//   4. room-config.js: shop: true, then build + push the site.
// Test: reserve a bag on the site, then Shopify > Customers, search the email: tag `reserved`, the coffee in the note.

import { createClient } from 'npm:@supabase/supabase-js@2';

const env = (k: string) => Deno.env.get(k) ?? '';
const SHOP = env('SHOPIFY_SHOP').replace(/\.myshopify\.com$/, ''), API = '2026-01';
const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type' };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });

// the Admin API key: the app's client id + secret are swapped for a token that lasts 24 h (client credentials grant)
let token = '', until = 0;
async function key() {
  if (token && Date.now() < until) return token;
  const r = await fetch(`https://${SHOP}.myshopify.com/admin/oauth/access_token`, { method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: env('SHOPIFY_CLIENT_ID'), client_secret: env('SHOPIFY_CLIENT_SECRET') }) });
  const j = await r.json();
  if (!j.access_token) throw new Error('shopify token: ' + JSON.stringify(j));
  token = j.access_token; until = Date.now() + ((j.expires_in || 86399) - 600) * 1000;
  return token;
}
async function gql(query: string, variables: Record<string, unknown>) {
  const r = await fetch(`https://${SHOP}.myshopify.com/admin/api/${API}/graphql.json`, { method: 'POST',
    headers: { 'content-type': 'application/json', 'x-shopify-access-token': await key() }, body: JSON.stringify({ query, variables }) });
  const j = await r.json();
  if (j.errors) throw new Error(JSON.stringify(j.errors));
  return j.data;
}
const errs = (x: { userErrors?: { message: string }[] } | undefined) => { if (x?.userErrors?.length) throw new Error(x.userErrors.map(e => e.message).join('; ')); };

// at most 5 reservations per visitor in 10 minutes (per running copy of this function: enough to stop a loop)
const recent = new Map<string, number[]>();

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST' || !SHOP) return reply({ error: 'no' }, 403);
  // only the site's visitors: every browser on the site has an anonymous Supabase account (the back room)
  const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: who } = await db.auth.getUser(jwt);
  if (!who?.user) return reply({ error: 'who' }, 401);
  const t = recent.get(who.user.id)?.filter(x => Date.now() - x < 10 * 60e3) ?? [];
  if (t.length >= 5) return reply({ error: 'slow down' }, 429);
  recent.set(who.user.id, [...t, Date.now()]);

  const body = await req.json().catch(() => null);
  const email = String(body?.email || '').trim().toLowerCase(), coffee = String(body?.coffee || '').replace(/[<>"\\\n\r]/g, '').trim().slice(0, 100);
  if (!/^[^\s@"]{1,64}@[^\s@"]{1,190}\.[a-z]{2,}$/i.test(email) || !coffee) return reply({ error: 'bad' }, 400);
  const line = `reserved ${coffee}, ${new Date().toLocaleDateString('de-DE', { timeZone: 'Europe/Berlin' })}`;

  try {
    const found = await gql(`query($q: String!) { customers(first: 1, query: $q) { nodes { id note } } }`, { q: `email:"${email}"` });
    const c = found.customers.nodes[0];
    if (c) { // already a customer (a postcard subscriber, or reserved before): add the tag + the line, leave their consent alone
      errs((await gql(`mutation($id: ID!, $tags: [String!]!) { tagsAdd(id: $id, tags: $tags) { userErrors { message } } }`, { id: c.id, tags: ['reserved'] })).tagsAdd);
      errs((await gql(`mutation($input: CustomerInput!) { customerUpdate(input: $input) { userErrors { message } } }`,
        { input: { id: c.id, note: ((c.note ? c.note + '\n' : '') + line).slice(-4000) } })).customerUpdate);
    } else { // new: not subscribed to anything
      errs((await gql(`mutation($input: CustomerInput!) { customerCreate(input: $input) { userErrors { message } } }`,
        { input: { email, tags: ['reserved'], note: line } })).customerCreate);
    }
    return reply({ ok: true });
  } catch (e) {
    console.error(e);
    return reply({ error: 'shopify' }, 502);
  }
});
