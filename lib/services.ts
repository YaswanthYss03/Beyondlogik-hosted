/**
 * What Beyondlogik offers as services, as data: the structured data of /services (lib/seo.ts servicesLd) and the
 * Markdown version for AI agents (lib/server/agent.ts) read it. Keep it in step with the Services page.
 */
export const SERVICES = [
  {
    name: 'Digital design', path: '/design-page', serviceType: 'UX and UI design',
    description: 'A process of assumption and validation, taking into account all the necessary variables, which are always custom and are to be uncovered.',
    groups: [
      { name: 'Platforms', items: ['UX audit', 'Wireframes', 'User flows', 'Prototyping'] },
      { name: 'Websites', items: ['Interactive experiences', 'Design system', 'Wireframes', 'Art direction', 'Responsive design', 'UI kit'] },
      { name: 'Mobile apps', items: ['Research', 'UX design', 'Prototyping', 'Design system', 'Visual design'] },
    ],
  },
  {
    name: 'Development', path: '/development-page', serviceType: 'Software development',
    description: 'Efficiency and scalability: the two factors every decision is filtered through: programming language, framework, library, each line of code, and server side.',
    groups: [{ name: 'Development', items: ['Full stack', 'Integration', 'Front end', 'Back end', 'CMS', 'Webflow'] }],
  },
  {
    name: 'Industry–academia collaboration', path: '/services', serviceType: 'Industry–academia collaboration',
    description: 'We bring industry and classrooms together: students work on real products through on-campus internships, and institutions get technology built with them, not just for them.',
    groups: [
      { name: 'Campus programs', items: ['On-campus internships', 'Real product work', 'Industry-oriented challenges', 'Project-based experiences', 'Practical knowledge sharing'] },
      { name: 'For institutions', items: ['Technology initiatives', 'Collaborative learning'] },
    ],
  },
] as const;
