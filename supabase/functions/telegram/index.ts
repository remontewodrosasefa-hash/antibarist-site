// Telegram bridge: one topic of the Antibarist Telegram group <-> the back room chat.
//   Telegram -> back room: the bot sees a message in the topic and posts it as a chat line (via = 'telegram').
//   back room -> Telegram: a database webhook on new posts calls this, and chat lines go to the topic as "name: text".
//
// Setup (once, needs the Supabase CLI: https://supabase.com/docs/guides/cli):
//   1. Telegram: talk to @BotFather, /newbot, copy the token. /setprivacy -> Disable (so it can read the group).
//      Add the bot to the group. Make a topic for it (e.g. "back room") and note the topic id: open a message in it,
//      "copy link" gives https://t.me/c/<chat>/<topic>/<msg>. The chat id is -100<chat>.
//   2. Supabase: Authentication > Users > Add user (any email, e.g. bridge@antibarist.invalid). Copy its user id.
//   3. Secrets: supabase secrets set TG_TOKEN=... TG_CHAT=-100... TG_TOPIC=... BRIDGE_USER=<user id> BRIDGE_SECRET=<any long random text>
//   4. Deploy: supabase functions deploy telegram --no-verify-jwt
//   5. Telegram webhook (once, in a browser or curl):
//      https://api.telegram.org/bot<TG_TOKEN>/setWebhook?url=https://<project>.supabase.co/functions/v1/telegram&secret_token=<BRIDGE_SECRET>&allowed_updates=["message"]
//   6. Supabase: Database > Webhooks > Create: table posts, event Insert, type HTTP POST,
//      URL https://<project>.supabase.co/functions/v1/telegram, header  x-bridge-secret: <BRIDGE_SECRET>
// Leave TG_TOPIC empty to bridge the whole group instead of one topic.
//
// Telegram pings (Dec 2026, the same bot): a private message from the bot when someone writes to you or replies to your post.
//   The site's "get a ping on telegram" opens t.me/<bot>?start=<token>; /start <token> here links that visitor to their telegram chat
//   (table pings, supabase/backroom.sql). /stop turns it off. At most one ping per person every 5 minutes. Private messages are
//   never copied into telegram: the ping only says who wrote.
//   7. Supabase: Database > Webhooks > Create a second one: table dms, event Insert, same URL and header as in 6.
//   8. room-config.js: bot = the bot's username (without @). Empty = the site doesn't offer pings.
//   Optional secret SITE_URL (default https://antibarist.de/#backroom) = the link in each ping.
//   Pings only (no group bridge): leave TG_CHAT empty, skip step 2 and the BRIDGE_USER secret.

import { createClient } from 'npm:@supabase/supabase-js@2';

const env = (k: string) => Deno.env.get(k) ?? '';
const TOKEN = env('TG_TOKEN'), CHAT = env('TG_CHAT'), TOPIC = env('TG_TOPIC'), BRIDGE = env('BRIDGE_USER'), SECRET = env('BRIDGE_SECRET');
const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));
const clean = (n: string) => n.replace(/[<>"&]/g, '').trim().toLowerCase().slice(0, 12) || 'someone';
const SITE = env('SITE_URL') || 'https://antibarist.de/#backroom';
const say = (chat_id: number | string, text: string, extra = {}) => fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id, text, disable_web_page_preview: true, ...extra }) });
// a ping to one visitor, if they turned pings on; at most one every 5 minutes, so a busy conversation doesn't buzz their phone
async function ping(to: string, text: string) {
  const { data } = await db.from('pings').select('chat_id,last_ping').eq('author', to).maybeSingle();
  if (!data?.chat_id || (data.last_ping && Date.now() - Date.parse(data.last_ping) < 5 * 60e3)) return;
  await db.from('pings').update({ last_ping: new Date().toISOString() }).eq('author', to);
  await say(data.chat_id, `${text}\n${SITE}`);
}

Deno.serve(async (req) => {
  if (req.method !== 'POST' || !SECRET) return new Response('no', { status: 403 });
  const body = await req.json().catch(() => null);
  if (!body) return new Response('bad', { status: 400 });

  // back room -> Telegram (database webhook)
  if (req.headers.get('x-bridge-secret') === SECRET && body.type === 'INSERT') {
    const p = body.record;
    if (body.table === 'posts' && p && p.kind === 'chat' && !p.via && !p.hidden && p.author !== BRIDGE && CHAT) {
      await say(CHAT, `${clean(p.name)} (back room): ${String(p.body).slice(0, 600)}`, TOPIC ? { message_thread_id: +TOPIC } : {});
    }
    if (body.table === 'posts' && p && p.kind === 'reply' && p.parent) { // a reply: ping whoever posted what it answers
      const { data: par } = await db.from('posts').select('author,kind').eq('id', p.parent).maybeSingle();
      if (par && par.author !== p.author) await ping(par.author, `${clean(p.name)} replied to your ${par.kind === 'chat' ? 'post' : par.kind} in the back room: "${String(p.body).slice(0, 120)}"`);
    }
    if (body.table === 'dms' && p) await ping(p.to_id, `${clean(p.name)} sent you a message in the back room`);
    return new Response('ok');
  }

  // Telegram -> back room (bot webhook)
  if (req.headers.get('x-telegram-bot-api-secret-token') === SECRET) {
    const m = body.message;
    if (m && m.chat?.type === 'private' && typeof m.text === 'string') { // pings: /start <token> from the site, /stop
      const tok = (m.text.match(/^\/start\s+([0-9a-f]{32})$/) || [])[1];
      if (tok) {
        const { data } = await db.from('pings').update({ chat_id: m.chat.id, token: null }).eq('token', tok).select('author');
        await say(m.chat.id, data?.length ? "done. you'll get a message here when someone writes to you or replies to you in the back room. /stop turns it off."
          : 'that link is old. tap "get a ping on telegram" in the back room again.');
      } else if (/^\/stop/.test(m.text)) { await db.from('pings').delete().eq('chat_id', m.chat.id); await say(m.chat.id, 'pings off. turn them on again in the back room.'); }
      else await say(m.chat.id, `i only send pings from the back room: ${SITE}`);
      return new Response('ok');
    }
    const inTopic = m && String(m.chat?.id) === CHAT && (!TOPIC || String(m.message_thread_id) === TOPIC);
    if (inTopic && m.text && !m.from?.is_bot && !m.text.startsWith('/')) {
      const name = clean(m.from?.first_name || m.from?.username || '');
      const { error } = await db.from('posts').insert({ kind: 'chat', author: BRIDGE, name, body: m.text.slice(0, 600), via: 'telegram' });
      if (error) console.error(error);
    }
    return new Response('ok'); // always 200, or Telegram keeps retrying
  }
  return new Response('no', { status: 403 });
});
