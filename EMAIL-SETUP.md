# Sirpi emails: setup

The website sends the Sirpi contest emails itself (Nodemailer → Brevo's SMTP). Replies arrive in your Hostinger
mailbox `sirpi@beyondlogik.com`. **Nothing is sent until you switch emails on in the admin.** Set this up on the live
site, not on your computer: local development uses the same database, so switching on there switches on the live one.

## 1. Brevo (free: 300 emails a day)
1. Create an account at brevo.com.
2. **Senders, Domains & Dedicated IPs → Senders → Add a sender**: `Sirpi` / `sirpi@beyondlogik.com`. Brevo emails a code
   to that address; read it in Hostinger webmail.
3. **Domains → Add a domain** → `beyondlogik.com` → copy the records Brevo shows (a Brevo code TXT, DKIM, DMARC) into
   your DNS (Hostinger: hPanel → Domains → DNS / Nameservers, if your DNS is there). Keep the existing SPF record from
   Hostinger; never add a second SPF record. Wait until Brevo shows the domain as authenticated. Without this, mail lands
   in spam.
4. **SMTP & API → SMTP**: note the **Login** and generate an **SMTP key**.

## 2. Settings on the hosting (Render environment, or Hostinger's Node.js app settings)
| Name | Value |
|---|---|
| `SMTP_HOST` | `smtp-relay.brevo.com` |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | the SMTP login from Brevo |
| `SMTP_PASS` | the SMTP key (keep it secret) |
| `MAIL_FROM` | `Sirpi <sirpi@beyondlogik.com>` |
| `MAIL_REPLY_TO` | `sirpi@beyondlogik.com` |
| `CRON_SECRET` | a long random string: `openssl rand -base64 24` |
| `MAIL_WEBHOOK_SECRET` | another one |

`SITE_URL=https://www.beyondlogik.com` and `AUTH_SECRET` must be set too (they already are for the site). The links in
emails are signed with `AUTH_SECRET`: changing it breaks the unsubscribe links in emails already sent.

On Render, SMTP works on paid plans only (the blueprint uses Starter).

## 3. The scheduler (every 5 minutes)
Something must call `POST https://www.beyondlogik.com/api/cron/mail` with the header `Authorization: Bearer <CRON_SECRET>`.
- **cron-job.org** (free): new job → that URL → every 5 minutes → Advanced: method POST, add the header.
- **or Hostinger cron** (hPanel → Advanced → Cron Jobs): **Node.js**, script `scripts/cron.js`, every 5 minutes
  (`*/5 * * * *`: set Minute to every 5, and Hour, Day, Month, Weekday to every). **View Output** shows one line per run,
  `OK` or `FAILED` with the reason; `OK {"paused":"emails are switched off"}` is normal before step 5.
- Without the script, a **Custom** job does the same and works without a deploy, but shows the secret in the job list.
  **View Output** shows the site's reply (`{"error":"not allowed"}` means the secret is wrong):
  `curl -sS -m 150 -X POST -H "Authorization: Bearer YOUR_CRON_SECRET" https://www.beyondlogik.com/api/cron/mail`

It also decides the month's winner at midnight, even if nobody is visiting.

## 4. Bounces and spam reports
Brevo → **Transactional → Settings → Webhook → Add**:
`https://www.beyondlogik.com/api/mail/brevo?key=<MAIL_WEBHOOK_SECRET>`, events: **Hard bounce, Invalid email, Blocked,
Spam, Unsubscribed**. Two bounces or one spam report stop all email to that person.

## 5. Switch on
Admin → Sirpi contest → **Emails**:
1. **Preview** each email; **Send me a test** and check it arrives in the inbox, not spam.
2. **Switch on.** Only things that happen from that moment are emailed (no backlog of old votes).
3. Watch **Last emails** and the "Scheduler" time for the first days.

## What goes out
The Emails page lists every type, when it is sent and to whom, with a switch for each.
- Emails about a person's own problems and solutions are on unless they turn them off.
- Reminders and news go only to people who ticked the box at sign-in or said yes to the question on the contest page.
  People who joined before emails existed are asked once.
- At most one email a day and three a week per person, between 8:00 and 21:00 their time (the winner is told at once).
- Every email has an unsubscribe link and a settings page (`/sirpi/email`), no sign-in needed.

## Growing past the free limit
Brevo's free plan sends 300 a day and adds a "Sent with Brevo" footer. When more people want the "new month" email than
that, either upgrade Brevo or switch to another SMTP service (for example Amazon SES) by changing only the `SMTP_*` and
`MAIL_DAILY_CAP` settings.
