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

import { createClient } from 'npm:@supabase/supabase-js@2';

const env = (k: string) => Deno.env.get(k) ?? '';
const TOKEN = env('TG_TOKEN'), CHAT = env('TG_CHAT'), TOPIC = env('TG_TOPIC'), BRIDGE = env('BRIDGE_USER'), SECRET = env('BRIDGE_SECRET');
const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));
const clean = (n: string) => n.replace(/[<>"&]/g, '').trim().toLowerCase().slice(0, 12) || 'someone';

Deno.serve(async (req) => {
  if (req.method !== 'POST' || !SECRET) return new Response('no', { status: 403 });
  const body = await req.json().catch(() => null);
  if (!body) return new Response('bad', { status: 400 });

  // back room -> Telegram (database webhook)
  if (req.headers.get('x-bridge-secret') === SECRET && body.table === 'posts' && body.type === 'INSERT') {
    const p = body.record;
    if (p && p.kind === 'chat' && !p.via && !p.hidden && p.author !== BRIDGE) {
      await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id: CHAT, ...(TOPIC ? { message_thread_id: +TOPIC } : {}), text: `${clean(p.name)} (back room): ${String(p.body).slice(0, 600)}`, disable_web_page_preview: true }),
      });
    }
    return new Response('ok');
  }

  // Telegram -> back room (bot webhook)
  if (req.headers.get('x-telegram-bot-api-secret-token') === SECRET) {
    const m = body.message;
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
