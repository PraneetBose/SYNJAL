/**
 * JalSetu Brand Design Tokens
 * Premium, minimal, highly accessible agricultural tech styling for Odisha Lift Irrigation
 */

export const BRAND_COLORS = {
  // Primary palette
  primary: '#123D2C',       // Primary forest green
  secondary: '#23865A',     // Secondary green
  mint: '#DCEFE3',          // Mint accent
  background: '#F6F8F4',    // Soft off-white / light earth background
  white: '#FFFFFF',

  // Typography
  textPrimary: '#17251D',   // Deep forest text
  textSecondary: '#718078', // Slate green muted text
  textMuted: '#9CA3AF',

  // Status & Feedback
  warning: '#E7A23B',       // Amber warning
  error: '#D9534F',         // Coral red error
  info: '#3979A8',          // Blue information
  success: '#23865A',       // Green success

  // UI Accents
  border: '#E3EAE5',
  cardBg: '#FFFFFF',
  surfaceHover: '#EFF6F1',
  darkAccent: '#0B2319',
} as const;

export const TYPOGRAPHY = {
  fontFamily: {
    sans: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans Oriya", sans-serif',
    odia: '"Noto Sans Oriya", "Kalinga", sans-serif',
  },
  fontSize: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
  },
  fontWeight: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
} as const;

export const SHADOWS = {
  sm: '0 1px 2px 0 rgba(18, 61, 44, 0.05)',
  md: '0 4px 6px -1px rgba(18, 61, 44, 0.08), 0 2px 4px -1px rgba(18, 61, 44, 0.04)',
  lg: '0 10px 15px -3px rgba(18, 61, 44, 0.1), 0 4px 6px -2px rgba(18, 61, 44, 0.05)',
};
