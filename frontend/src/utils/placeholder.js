// A neutral inline placeholder so missing or broken images never show a broken-image icon.
const svg = (label) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#f3f4f6"/><g fill="none" stroke="#9ca3af" stroke-width="10" stroke-linejoin="round"><rect x="140" y="95" width="120" height="96" rx="8"/><path d="M150 180l34-38 26 28 18-18 32 28"/></g><circle cx="232" cy="122" r="10" fill="#9ca3af"/>${
      label ? `<text x="200" y="235" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#6b7280">${label}</text>` : ''
    }</svg>`
  )}`;

export const PLACEHOLDER_IMAGE = svg('');

/** onError handler for <img>: swaps in the placeholder once. */
export const useFallbackImage = (e) => {
  if (e.currentTarget.dataset.fallback) return;
  e.currentTarget.dataset.fallback = '1';
  e.currentTarget.src = PLACEHOLDER_IMAGE;
};
