/**
 * Sirpi email settings (site_settings { _id: 'sirpi_mail' }): the master switch (off until the admin turns it on), the
 * email types switched off, when emails were first switched on, and the scheduler's bookkeeping.
 */
import { getDb } from '../db';

export interface MailSettings {
  _id: 'sirpi_mail';
  enabled: boolean;
  launchedAt?: Date;
  off: Record<string, boolean>;
  lockedUntil?: Date;
  lastTick?: Date;
  lastResult?: { sent: number; failed: number; skipped: number; queued: number; error?: string };
  lastLifecycle?: Date;
  /** calendar emails already queued (month-open, last-day), by key */
  calendar?: Record<string, Date>;
}

export const settingsCol = async () => (await getDb()).collection<MailSettings>('site_settings');

export async function mailSettings(): Promise<MailSettings> {
  const s = await (await settingsCol()).findOne({ _id: 'sirpi_mail' });
  return { _id: 'sirpi_mail', ...(s || {}), enabled: !!s?.enabled, off: s?.off || {} };
}
