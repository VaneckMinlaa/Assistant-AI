/**
 * V.A.N.E.C.K. design tokens — bleu cyan (robot / 1ʳᵉ image), dark-first.
 */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const;

export const typography = {
  xs: { fontSize: 12, lineHeight: 16 },
  sm: { fontSize: 14, lineHeight: 20 },
  base: { fontSize: 16, lineHeight: 24 },
  lg: { fontSize: 18, lineHeight: 28 },
  xl: { fontSize: 20, lineHeight: 28 },
  '2xl': { fontSize: 24, lineHeight: 32 },
  '3xl': { fontSize: 30, lineHeight: 36 },
  '4xl': { fontSize: 36, lineHeight: 40 },
} as const;

export const lightColors = {
  bg: '#EEF6F8',
  bgElevated: '#FFFFFF',
  text: '#0B1220',
  textMuted: '#5B6B72',
  border: '#D5E3E8',
  primary: '#1A8FA8',
  primaryMuted: '#147A90',
  accent: '#7DD3EA',
  accentPressed: '#5BC4E0',
  success: '#15803D',
  warning: '#D97706',
  error: '#B91C1C',
  info: '#0EA5E9',
  overlay: 'rgba(11, 18, 32, 0.45)',
  chatUser: '#1A8FA8',
  chatAssistant: '#FFFFFF',
  focusRing: '#7DD3EA',
  card: '#FFFFFF',
  cardSoft: '#E8F7FC',
  mic: '#4FC3F7',
  mint: '#7DD3EA',
  soft: '#B9E8F7',
};

export const darkColors = {
  bg: '#0B1220',
  bgElevated: '#152033',
  text: '#F4FBFD',
  textMuted: '#8AA0A8',
  border: '#243348',
  primary: '#7DD3EA',
  primaryMuted: '#4FC3F7',
  accent: '#80DFFF',
  accentPressed: '#5BC4E0',
  success: '#4ADE80',
  warning: '#FBBF24',
  error: '#F87171',
  info: '#38BDF8',
  overlay: 'rgba(0, 0, 0, 0.55)',
  chatUser: '#1A6B7C',
  chatAssistant: '#152033',
  focusRing: '#80DFFF',
  card: '#152033',
  cardSoft: '#1A2A3A',
  mic: '#4FC3F7',
  mint: '#7DD3EA',
  soft: '#B9E8F7',
};

export type ColorToken = typeof lightColors;

export const radii = {
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const motion = {
  fast: 150,
  normal: 250,
  slow: 300,
} as const;

export const zIndex = {
  dropdown: 10,
  sticky: 20,
  overlay: 30,
  modal: 40,
  toast: 50,
  tooltip: 60,
} as const;

export const touchTarget = 44;

export const brandGradients = {
  screen: ['#0B1220', '#0F1A2E', '#152033'] as [string, string, string],
  screenLight: ['#EEF6F8', '#E4F2F6', '#D8ECF2'] as [string, string, string],
  welcomeCard: ['#7DD3EA', '#80DFFF'] as [string, string],
  wave: ['#38BDF8', '#4FC3F7', '#7DD3EA', '#80DFFF', '#A5F3FC'] as string[],
};

export function screenGradient(isDark: boolean): [string, string, string] {
  return isDark ? brandGradients.screen : brandGradients.screenLight;
}
