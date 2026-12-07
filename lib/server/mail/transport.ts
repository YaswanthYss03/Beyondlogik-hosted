/**
 * Sending, through any SMTP service with Nodemailer (Brevo by default). Env:
 *   SMTP_HOST (smtp-relay.brevo.com), SMTP_PORT (587), SMTP_USER, SMTP_PASS (the SMTP key)
 *   MAIL_FROM ("Sirpi <sirpi@beyondlogik.com>"), MAIL_REPLY_TO, MAIL_DAILY_CAP (300, Brevo's free plan)
 *   MAIL_MODE=log: nothing is sent, emails are only written to the server log (for trying things out)
 * Without SMTP_PASS (and not in log mode) nothing is sent and emails wait in the queue.
 */
import nodemailer, { type Transporter } from 'nodemailer';
import type Mail from 'nodemailer/lib/mailer';

export const mailConfig = () => {
  const host = process.env.SMTP_HOST || 'smtp-relay.brevo.com';
  const port = Number(process.env.SMTP_PORT) || 587;
  const log = process.env.MAIL_MODE === 'log';
  return {
    host, port, user: process.env.SMTP_USER || '', pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || 'Sirpi <sirpi@beyondlogik.com>',
    replyTo: process.env.MAIL_REPLY_TO || 'sirpi@beyondlogik.com',
    dailyCap: Math.max(1, Number(process.env.MAIL_DAILY_CAP) || 300),
    mode: log ? 'log' as const : process.env.SMTP_PASS && process.env.SMTP_USER ? 'send' as const : 'unset' as const,
  };
};

const G = globalThis as unknown as { __blMailer?: { key: string; t: Transporter } };
function transporter() {
  const c = mailConfig();
  const key = `${c.host}:${c.port}:${c.user}:${c.pass.length}`;
  if (G.__blMailer?.key !== key) {
    G.__blMailer = {
      key,
      t: nodemailer.createTransport({
        host: c.host, port: c.port, secure: c.port === 465, auth: { user: c.user, pass: c.pass },
        pool: true, maxConnections: 2, connectionTimeout: 15_000, greetingTimeout: 15_000, socketTimeout: 30_000,
      }),
    };
  }
  return G.__blMailer.t;
}

export interface Outgoing { to: string; subject: string; html: string; text: string; headers?: Record<string, string>; attachments?: Mail.Attachment[] }

export async function sendMail(m: Outgoing): Promise<string> {
  const c = mailConfig();
  if (c.mode === 'unset') throw Object.assign(new Error('email is not set up (SMTP_USER, SMTP_PASS)'), { status: 503 });
  if (c.mode === 'log') { console.log(`[mail:log] to ${m.to.replace(/^(.).*@/, '$1***@')} · ${m.subject}`); return 'log'; }
  const info = await transporter().sendMail({ from: c.from, replyTo: c.replyTo, to: m.to, subject: m.subject, html: m.html, text: m.text, headers: m.headers, attachments: m.attachments });
  return info.messageId || 'sent';
}
/** a refusal for this address (not a passing problem with the mail service) */
export const isHardBounce = (e: unknown) => {
  const x = e as { responseCode?: number; command?: string };
  return !!x.responseCode && x.responseCode >= 550 && x.responseCode < 560 && /RCPT/i.test(x.command || '');
};
