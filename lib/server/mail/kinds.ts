/**
 * Every email Sirpi sends. category: 'activity' (about their own problems: on unless turned off), 'news' (reminders and
 * win-backs: only when they opted in), 'service' (the welcome). anytime: sent at any hour (the rest only 8:00–21:00
 * where the person is). uncapped: not counted against "one a day, three a week" (lib/server/mail/outbox.ts).
 */
export type Category = 'activity' | 'news' | 'service';
export interface KindInfo { label: string; when: string; category: Category; anytime?: boolean; uncapped?: boolean; priority: number }

export const KINDS = {
  welcome: { label: 'Welcome', when: 'After someone first uses Sirpi', category: 'service', anytime: true, uncapped: true, priority: 90 },
  winner: { label: 'You won', when: 'At midnight on the last day', category: 'activity', anytime: true, uncapped: true, priority: 100 },
  milestone: { label: 'Milestone', when: '5, 10 or 25 votes, top 5, or first place', category: 'activity', priority: 80 },
  votes_first: { label: 'First vote', when: 'Within minutes of the first vote on a problem', category: 'activity', priority: 75 },
  votes_digest: { label: 'Votes today', when: 'New votes, bundled once a day (after 18:00)', category: 'activity', priority: 50 },
  close_race: { label: 'Close race', when: 'Last 3 days: a few votes behind first place', category: 'activity', priority: 60 },
  solution_for_you: { label: 'A fix for your problem', when: 'A solution to their problem is staged', category: 'activity', priority: 70 },
  solution_staged: { label: 'Your solution is staged', when: 'Their solution is staged', category: 'activity', priority: 72 },
  referral: { label: 'Extra vote earned', when: 'A friend opened their share link', category: 'activity', priority: 55 },
  month_open: { label: 'New month open', when: '1st of the month from 9:00, with last month’s results', category: 'news', priority: 40 },
  last_day_post: { label: 'Posting closes today', when: 'Last day 8:00, to people who have not posted', category: 'news', priority: 45 },
  last_day_vote: { label: 'Voting ends tonight', when: 'Last day 18:00, to posters with votes left', category: 'news', priority: 45 },
  nudge_new: { label: 'Problems waiting for you', when: '2 days after signing up with no post or vote', category: 'news', priority: 20 },
  inactive_7: { label: 'This week on Sirpi', when: '7 days without a visit, post or vote', category: 'news', priority: 15 },
  inactive_30: { label: 'New month, new prize', when: '30 days inactive', category: 'news', priority: 12 },
  // above the calendar emails: it asks before any more of them go to someone who has been away this long
  inactive_90: { label: 'Keep emailing you?', when: '90 days inactive; reminders stop unless they say yes', category: 'news', priority: 48 },
} as const satisfies Record<string, KindInfo>;

export type Kind = keyof typeof KINDS;
export const kindInfo = (k: Kind): KindInfo => KINDS[k];
export const isKind = (k: unknown): k is Kind => typeof k === 'string' && Object.prototype.hasOwnProperty.call(KINDS, k);
