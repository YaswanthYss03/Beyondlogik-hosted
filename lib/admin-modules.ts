/**
 * The admin panel's modules (/admin/<key>). Insights is the first; future Beyondlogik modules (products, careers,
 * pages, team…) are added here, get their own folder under app/(admin)/admin/<key>, API routes under
 * app/api/admin/<key>, an image folder in Cloudinary (<root>/<key>) and their own access grant
 * (admin_users.modules, see lib/server/session.ts).
 */
export interface AdminModule { key: string; label: string; description: string; links: { href: string; label: string }[]; cta?: { href: string; label: string } }

export const ADMIN_MODULES: AdminModule[] = [
  {
    key: 'insights', label: 'Insights', description: 'Write, schedule and feature insights; moderate comments.',
    links: [
      { href: '/admin/insights', label: 'All insights' },
      { href: '/admin/insights/new', label: 'New insight' },
      { href: '/admin/insights/comments', label: 'Comments' },
      { href: '/admin/insights/settings', label: 'Settings' },
    ],
  },
  {
    key: 'sirpi', label: 'Sirpi contest', description: 'The monthly Stupid Problem Prize: numbers, problems, participants, prize and winner.',
    cta: { href: '/admin/sirpi', label: 'Open dashboard' },
    links: [
      { href: '/admin/sirpi', label: 'Dashboard' },
      { href: '/admin/sirpi/problems', label: 'Problems' },
      { href: '/admin/sirpi/users', label: 'Participants' },
      { href: '/admin/sirpi/solutions', label: 'Solutions' },
      { href: '/admin/sirpi/prize', label: 'Prize & rules' },
      { href: '/admin/sirpi/emails', label: 'Emails' },
    ],
  },
];

export const visibleModules = (granted: string[]) => ADMIN_MODULES.filter((m) => granted.includes('*') || granted.includes(m.key));
