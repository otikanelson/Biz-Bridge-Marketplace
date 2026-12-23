/**
 * bizzbridge Credits Configuration
 * Single source of truth for all project and team information
 * Placeholders use {{VALUE}} format and should be filled in by the user
 */

export const PROJECT = {
  name: "bizzbridge",
  tagline: "{{TAGLINE}}", // optional, fallback to positioning line
  repoUrl: "https://github.com/otikanelson/Biz-Bridge-Marketplace",
  liveUrl: "{{LIVE_URL}}",
  license: "MIT",
  startedYear: "{{YEAR_STARTED}}",
};

export const TEAM = [
  {
    name: "Opara Chukwemeka Victor",
    role: "Backend Specialist",
    bio: "Full-stack developer passionate about solving real-world problems through technology. Focused on creating intuitive user experiences and robust backend systems.",
    avatar:
      "https://media.licdn.com/dms/image/v2/D4D03AQGSd-O2NGRsAg/profile-displayphoto-scale_400_400/B4DZiEs0ciHsAg-/0/1754573000427?e=1798675200&v=beta&t=kccQdmjIHbHbaDO4pRH01jXBBstfUHzpvTPJhkYehPM",
    links: {
      github: "https://github.com/whitebl3ck",
      linkedin: "https://www.linkedin.com/in/vopara/",
      portfolio: "{{CODEV_PORTFOLIO}}",
      email: "{{CODEV_EMAIL}}",
    },
  },
  {
    name: "Otika Somto Nelson",
    role: "Mobile Developer",
    bio: "Full-stack developer building scalable mobile applications with modern tech stacks. Experienced in building feature-rich applications with clean, maintainable code.",
    avatar:
      "https://media.licdn.com/dms/image/v2/D4E03AQFZv7eiFmkxog/profile-displayphoto-scale_400_400/B4EZ3VjNSjIcAg-/0/1777404283172?e=1798675200&v=beta&t=Hze6wBZdE8Beo93YQa3Ev3u7LqMUJFB-1CJTSpELgX8",
    links: {
      github: "https://github.com/otikanelson",
      linkedin: "https://www.linkedin.com/in/otika-somtochukwu-0318622b2/",
      portfolio: "https://nelsonotika.vercel.app/",
      email: "{{DEV_EMAIL}}",
    },
  },
];

/**
 * Helper function to check if a value is a placeholder or missing
 * @param {any} value - The value to check
 * @returns {boolean} - True if value is missing, empty, or starts with {{
 */
export const isPlaceholder = (value) => {
  return !value || (typeof value === "string" && value.startsWith("{{"));
};

/**
 * Helper function to get initials from a name
 * @param {string} name - Full name
 * @returns {string} - Up to 2 character initials
 */
export const getInitials = (name) => {
  if (!name || isPlaceholder(name)) return "BZ";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

/**
 * Positioning line for the project (used throughout the app)
 */
export const POSITIONING_LINE =
  "bizzbridge is an open-source marketplace concept for Lagos artisans. It explores how flexible pricing, structured service requests and simple agreements could help independent craftspeople find and manage work. It's a working demo built in the open.";
