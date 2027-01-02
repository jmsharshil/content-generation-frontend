export const NAV_GROUPS = [
  {
    id: 'create',
    label: 'Create',
    items: [
      { name: 'Dashboard', path: '/dashboard', iconName: 'LayoutDashboard', shortcut: 'G D' },
      { name: 'Brand Setup', path: '/brand-setup', iconName: 'BookOpen', shortcut: 'G B' },
      { name: 'Content Studio', path: '/studio', iconName: 'PenTool', shortcut: 'G S' },
      { name: 'History', path: '/history', iconName: 'Clock', shortcut: 'G H' },
    ],
  },
  {
    id: 'grow',
    label: 'Grow',
    items: [
      { name: 'Create Campaign', path: '/ad-campaigns/create', iconName: 'Rocket' },
      { name: 'Campaign History', path: '/ad-campaigns/history', iconName: 'List' },
      { name: 'Performance', path: '/ad-campaigns/performance', iconName: 'BarChart3' },
    ],
  },
  {
    id: 'automate',
    label: 'Automate',
    items: [
      { name: 'Reply Rules', path: '/auto-reply/settings', iconName: 'MessageSquareReply' },
      { name: 'Reply History', path: '/auto-reply/reply-history', iconName: 'History' },
      { name: 'DM History', path: '/auto-reply/dm-history', iconName: 'Send' },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    items: [
      { name: 'Profile', path: '/profile', iconName: 'User', shortcut: 'G P' },
    ],
  },
];

export const ROUTE_META = {
  '/dashboard': {
    title: 'Command Center',
    breadcrumb: ['Create', 'Dashboard'],
    subtitle: 'Overview of your automated posts, Meta ad campaigns, and engagement.',
  },
  '/brand-setup': {
    title: 'Brand Profile',
    breadcrumb: ['Create', 'Brand Setup'],
    subtitle: 'Define your brand voice, target audience, objectives, and reference assets.',
  },
  '/studio': {
    title: 'Creative Workspace',
    breadcrumb: ['Create', 'Content Studio'],
    subtitle: 'Generate AI-powered social posts, preview live feeds, and schedule in IST.',
  },
  '/history': {
    title: 'Content Library',
    breadcrumb: ['Create', 'History'],
    subtitle: 'Browse, search, edit, and track all your generated and published posts.',
  },
  '/ad-campaigns/create': {
    title: 'Growth Lab',
    breadcrumb: ['Grow', 'Create Campaign'],
    subtitle: 'Boost your published posts or launch a new Meta ad campaign from scratch.',
  },
  '/ad-campaigns/history': {
    title: 'Campaign History',
    breadcrumb: ['Grow', 'Campaign History'],
    subtitle: 'Review, sync, and inspect all your launched Meta ad campaigns.',
  },
  '/ad-campaigns/performance': {
    title: 'Campaign Performance',
    breadcrumb: ['Grow', 'Performance'],
    subtitle: 'Track reach, impressions, clicks, and ad spend insights across campaigns.',
  },
  '/auto-reply/settings': {
    title: 'Automation Hub',
    breadcrumb: ['Automate', 'Reply Rules'],
    subtitle: 'Configure automated comment replies and DM triggers for Facebook & Instagram.',
  },
  '/auto-reply/reply-history': {
    title: 'Reply History',
    breadcrumb: ['Automate', 'Reply History'],
    subtitle: 'Review automated comment replies sent on your Facebook & Instagram posts.',
  },
  '/auto-reply/dm-history': {
    title: 'DM History',
    breadcrumb: ['Automate', 'DM History'],
    subtitle: 'Track automated direct messages sent to people who engaged with your posts.',
  },
  '/profile': {
    title: 'Account & Meta Settings',
    breadcrumb: ['Settings', 'Profile'],
    subtitle: 'Manage your business account details, Facebook Page, and Meta Ad Account.',
  },
};

export const META_GLOSSARY = {
  advantagePlus:
    'Advantage+ lets Meta automatically test placements across Facebook and Instagram to find the lowest-cost results.',
  engagementObjective:
    'Best for getting more post likes, comments, shares, or conversations with people interested in your business.',
  trafficObjective:
    'Best for sending people from Facebook or Instagram directly to your website or landing page.',
  ctr: 'Click-Through Rate: percentage of people who saw your ad and clicked on it.',
  cpm: 'Cost Per 1,000 Impressions: how much you pay on average for 1,000 views of your ad.',
  cpc: 'Cost Per Click: average amount spent each time someone clicks your ad.',
};

export function formatIstTimestamp(dateStr, timeStr) {
  const paddedTime = timeStr.length === 5 ? `${timeStr}:00` : timeStr;
  return `${dateStr}T${paddedTime}+05:30`;
}
