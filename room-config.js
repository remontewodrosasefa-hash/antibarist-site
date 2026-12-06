// Back room server. Leave both empty = demo mode: everything stays in this browser, each tab is a different visitor.
// To go live: make a free project at supabase.com, run supabase/backroom.sql in its SQL editor,
// turn on Authentication > Sign In / Providers > "Allow anonymous sign-ins", then paste the two values from
// Project Settings > API here. The anon key is meant to be public: the database rules in backroom.sql do the protecting.
window.ROOM_CONFIG = {
  url: 'https://oslqgxnihrzfrfdjpkhh.supabase.co',
  key: 'sb_publishable_dlrJe1w5IktjFs76zyt5TQ_9TW8sHBH',  // the publishable key (public on purpose: the rules in backroom.sql protect the data)
  keep: false, // "keep your profile" (email link). true once Supabase can send email to anyone: Authentication > Emails > SMTP (e.g. Resend),
               // and URL Configuration: Site URL https://antibarist.de + redirect URL https://antibarist.de/**
  shop: false, // reservations also into Shopify > Customers (tag `reserved`). true once supabase/functions/shopify is set up (steps at its top)
  bot: '',  // telegram pings: the bot's username without @ (setup in supabase/functions/telegram/index.ts). Empty = no "get a ping on telegram"
};
