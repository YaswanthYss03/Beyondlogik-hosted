// Runs the Sirpi email scheduler once. Hostinger: hPanel → Advanced → Cron Jobs → Node.js → scripts/cron.js, every
// 5 minutes (EMAIL-SETUP.md). It only calls the website's own endpoint, so the site has to be running. CRON_SECRET comes
// from the app's environment (Hostinger passes it with --env-file), so the secret is not written in the cron command.
// The one line it prints is what "View Output" shows.

async function main() {
  const site = (process.env.SITE_URL || 'https://www.beyondlogik.com').replace(/\/+$/, '');
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new Error('CRON_SECRET is not set: add it under Environment variables, then redeploy');

  const res = await fetch(`${site}/api/cron/mail`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${secret}`, 'User-Agent': 'beyondlogik-cron' },
    redirect: 'manual', // following a redirect would lose the secret: SITE_URL must be the address the site answers on
    signal: AbortSignal.timeout(150_000),
  });
  const moved = res.headers.get('location');
  const reply = moved ? `redirects to ${moved}, set SITE_URL to that address` : (await res.text()).slice(0, 300);
  if (!res.ok) throw new Error(`${res.status} from ${site}: ${reply}`);
  console.log(new Date().toISOString(), 'OK', reply);
}

main().catch((e) => {
  console.log(new Date().toISOString(), 'FAILED', e.cause?.message || e.message);
  process.exitCode = 1;
});
