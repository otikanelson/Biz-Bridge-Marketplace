// The website's Tailwind colours, by role. Light is the website; dark is its counterpart for phones.
export const light = {
  background: '#f3f4f6', // gray-100
  surface: '#ffffff',
  surfaceAlt: '#f9fafb', // gray-50
  muted: '#e5e7eb', // gray-200, skeletons and count pills
  border: '#e5e7eb',
  borderStrong: '#d1d5db', // gray-300
  text: '#111827', // gray-900
  textMuted: '#4b5563', // gray-600
  textSubtle: '#6b7280', // gray-500
  placeholder: '#9ca3af', // gray-400

  header: '#000000',
  onHeader: '#ffffff',
  brand: '#ef4444', // red-500
  brandText: '#dc2626', // red-600
  brandSoft: '#fee2e2', // red-100
  onBrand: '#ffffff',

  primary: '#fbbf24', // amber-400, the main button
  primaryPressed: '#fcd34d', // amber-300
  primaryBorder: '#f59e0b', // amber-500
  onPrimary: '#111827',

  inverse: '#111827',
  onInverse: '#ffffff',
  link: '#0369a1', // sky-700
  star: '#fbbf24',

  success: '#047857',
  successSolid: '#059669',
  successBg: '#ecfdf5',
  successBorder: '#a7f3d0',
  danger: '#b91c1c',
  dangerSolid: '#dc2626',
  dangerBg: '#fef2f2',
  dangerBorder: '#fca5a5',
  warning: '#b45309',
  warningBg: '#fffbeb',
  warningBorder: '#fcd34d',
  info: '#0369a1',
  infoBg: '#f0f9ff',
  infoBorder: '#bae6fd',

  overlay: 'rgba(0,0,0,0.5)',
};

export type Colors = typeof light;

export const dark: Colors = {
  background: '#0c0e12',
  surface: '#171a21',
  surfaceAlt: '#1e222b',
  muted: '#2b303b',
  border: '#2b303b',
  borderStrong: '#414958',
  text: '#f3f4f6',
  textMuted: '#b8bfcc',
  textSubtle: '#959dad',
  placeholder: '#7c8596',

  header: '#000000',
  onHeader: '#ffffff',
  brand: '#ef4444',
  brandText: '#f87171',
  brandSoft: '#3a1719',
  onBrand: '#ffffff',

  primary: '#fbbf24',
  primaryPressed: '#fcd34d',
  primaryBorder: '#f59e0b',
  onPrimary: '#111827',

  inverse: '#f3f4f6',
  onInverse: '#111827',
  link: '#7dd3fc',
  star: '#fbbf24',

  success: '#6ee7b7',
  successSolid: '#059669',
  successBg: '#0d2a20',
  successBorder: '#14532d',
  danger: '#fca5a5',
  dangerSolid: '#dc2626',
  dangerBg: '#2c1416',
  dangerBorder: '#7f1d1d',
  warning: '#fcd34d',
  warningBg: '#2a2110',
  warningBorder: '#6b4f0f',
  info: '#7dd3fc',
  infoBg: '#0c2331',
  infoBorder: '#164e63',

  overlay: 'rgba(0,0,0,0.7)',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 6, md: 8, lg: 12, pill: 999 } as const;

/** Plus Jakarta Sans, the website's font. Each weight is its own family in React Native. */
export const fonts = {
  '400': 'PlusJakartaSans_400Regular',
  '500': 'PlusJakartaSans_500Medium',
  '600': 'PlusJakartaSans_600SemiBold',
  '700': 'PlusJakartaSans_700Bold',
  '800': 'PlusJakartaSans_800ExtraBold',
} as const;
export type FontWeight = keyof typeof fonts;
