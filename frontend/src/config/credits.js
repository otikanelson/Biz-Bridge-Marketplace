/**
 * BizBridge Credits Configuration
 * Single source of truth for all project and team information
 * Placeholders use {{VALUE}} format and should be filled in by the user
 */

export const PROJECT = {
  name: 'BizBridge',
  tagline: '{{TAGLINE}}', // optional, fallback to positioning line
  repoUrl: '{{REPO_URL}}',
  liveUrl: '{{LIVE_URL}}',
  license: 'MIT',
  startedYear: '{{YEAR_STARTED}}',
};

export const TEAM = [
  {
    name: '{{DEV_NAME}}',
    role: '{{DEV_ROLE}}', // e.g. "Lead developer · Full-stack"
    bio: '{{DEV_BIO}}', // 1–2 sentences
    avatar: '{{DEV_AVATAR_URL}}', // optional; fall back to initials
    links: {
      github: '{{DEV_GITHUB}}',
      linkedin: '{{DEV_LINKEDIN}}',
      portfolio: '{{DEV_PORTFOLIO}}',
      email: '{{DEV_EMAIL}}',
    },
  },
  {
    name: '{{CODEV_NAME}}',
    role: '{{CODEV_ROLE}}',
    bio: '{{CODEV_BIO}}',
    avatar: '{{CODEV_AVATAR_URL}}',
    links: {
      github: '{{CODEV_GITHUB}}',
      linkedin: '{{CODEV_LINKEDIN}}',
      portfolio: '{{CODEV_PORTFOLIO}}',
      email: '{{CODEV_EMAIL}}',
    },
  },
];

/**
 * Helper function to check if a value is a placeholder or missing
 * @param {any} value - The value to check
 * @returns {boolean} - True if value is missing, empty, or starts with {{
 */
export const isPlaceholder = (value) => {
  return !value || (typeof value === 'string' && value.startsWith('{{'));
};

/**
 * Helper function to get initials from a name
 * @param {string} name - Full name
 * @returns {string} - Up to 2 character initials
 */
export const getInitials = (name) => {
  if (!name || isPlaceholder(name)) return 'BZ';
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

/**
 * Positioning line for the project (used throughout the app)
 */
export const POSITIONING_LINE =
  'BizBridge is an open-source marketplace concept for Lagos artisans. It explores how flexible pricing, structured service requests and simple agreements could help independent craftspeople find and manage work. It\'s a working demo built in the open.';
