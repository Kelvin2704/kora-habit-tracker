import { Platform, ViewStyle } from 'react-native';
import { PastelId } from '../types/habit';

export interface ThemePalette {
  isDark: boolean;
  isGlass: boolean;
  bg: string;
  bgGradient: [string, string, string];
  card: string;
  surfaceSubtle: string;
  surfaceHover: string;
  glassBorder: string;
  glassHighlight: string;
  textPrimary: string;
  textSecondary: string;
  brand: string;
  brandLight: string;
  mint: string;
  mintSoft: string;
  amber: string;
  amberSoft: string;
  creamAccent: string;
  navBg: string;
  lineMuted: string;
  danger: string;
  heat: [string, string, string, string, string];
}

export const LIGHT_THEME: ThemePalette = {
  isDark: false,
  isGlass: false,
  bg: '#FAF7F2',
  bgGradient: ['#FAF7F2', '#FAF7F2', '#FAF7F2'],
  card: '#FFFFFF',
  surfaceSubtle: '#F2ECE3',
  surfaceHover: '#E7DFD3',
  glassBorder: 'transparent',
  glassHighlight: 'transparent',
  textPrimary: '#1C1917',
  textSecondary: '#78716C',
  brand: '#0F766E',
  brandLight: 'rgba(15, 118, 110, 0.10)',
  mint: '#10B981',
  mintSoft: 'rgba(16, 185, 129, 0.14)',
  amber: '#D97706',
  amberSoft: 'rgba(245, 158, 11, 0.13)',
  creamAccent: '#F6F1E9',
  navBg: 'rgba(255, 253, 249, 0.88)',
  lineMuted: '#E3DBD0',
  danger: '#E11D48',
  heat: ['#EDE6DB', '#A7F3D0', '#34D399', '#10B981', '#0F766E'],
};

export const DARK_THEME: ThemePalette = {
  isDark: true,
  isGlass: false,
  bg: '#0D1117',
  bgGradient: ['#0D1117', '#0D1117', '#0D1117'],
  card: '#161C24',
  surfaceSubtle: '#1F2732',
  surfaceHover: '#2A3442',
  glassBorder: 'transparent',
  glassHighlight: 'transparent',
  textPrimary: '#F9FAFB',
  textSecondary: '#9CA3AF',
  brand: '#14B8A6',
  brandLight: 'rgba(20, 184, 166, 0.16)',
  mint: '#10B981',
  mintSoft: 'rgba(16, 185, 129, 0.16)',
  amber: '#F59E0B',
  amberSoft: 'rgba(245, 158, 11, 0.14)',
  creamAccent: '#1C232D',
  navBg: 'rgba(22, 28, 36, 0.88)',
  lineMuted: '#2A3442',
  danger: '#FB7185',
  heat: ['#1F2732', '#064E3B', '#047857', '#10B981', '#34D399'],
};

export const LIQUID_GLASS_LIGHT_THEME: ThemePalette = {
  ...LIGHT_THEME,
  isGlass: true,
  bg: '#EDF3F1',
  bgGradient: ['#E5F2EE', '#F6F1E9', '#E7F0F7'],
  card: 'rgba(255, 255, 255, 0.56)',
  surfaceSubtle: 'rgba(255, 255, 255, 0.44)',
  surfaceHover: 'rgba(255, 255, 255, 0.72)',
  glassBorder: 'rgba(255, 255, 255, 0.82)',
  glassHighlight: 'rgba(255, 255, 255, 0.92)',
  creamAccent: 'rgba(255, 255, 255, 0.48)',
  navBg: 'rgba(255, 255, 255, 0.52)',
  lineMuted: 'rgba(120, 113, 108, 0.28)',
  heat: ['rgba(255,255,255,0.55)', '#A7F3D0', '#34D399', '#10B981', '#0F766E'],
};

export const LIQUID_GLASS_DARK_THEME: ThemePalette = {
  ...DARK_THEME,
  isGlass: true,
  bg: '#081216',
  bgGradient: ['#07191C', '#0C1524', '#121728'],
  card: 'rgba(255, 255, 255, 0.085)',
  surfaceSubtle: 'rgba(255, 255, 255, 0.06)',
  surfaceHover: 'rgba(255, 255, 255, 0.14)',
  glassBorder: 'rgba(255, 255, 255, 0.18)',
  glassHighlight: 'rgba(255, 255, 255, 0.28)',
  creamAccent: 'rgba(255, 255, 255, 0.07)',
  navBg: 'rgba(18, 28, 38, 0.58)',
  lineMuted: 'rgba(255, 255, 255, 0.18)',
  heat: ['rgba(255,255,255,0.08)', '#064E3B', '#047857', '#10B981', '#34D399'],
};

export function getThemePalette(isDark: boolean, isGlass: boolean): ThemePalette {
  if (isGlass) {
    return isDark ? LIQUID_GLASS_DARK_THEME : LIQUID_GLASS_LIGHT_THEME;
  }
  return isDark ? DARK_THEME : LIGHT_THEME;
}

export function getGlassCardStyle(theme: ThemePalette): ViewStyle {
  if (!theme.isGlass) return {};
  const base: ViewStyle = {
    borderWidth: 1,
    borderColor: theme.glassBorder,
  };
  if (Platform.OS === 'web') {
    return {
      ...base,
      backdropFilter: 'blur(22px) saturate(185%)',
      WebkitBackdropFilter: 'blur(22px) saturate(185%)',
      boxShadow: theme.isDark
        ? 'inset 0 1px 0 rgba(255,255,255,0.20), 0 12px 32px rgba(0,0,0,0.42)'
        : 'inset 0 1px 0 rgba(255,255,255,0.88), 0 10px 28px rgba(15, 42, 40, 0.075)',
    } as ViewStyle;
  }
  return {
    ...base,
    shadowColor: theme.isDark ? '#000000' : '#0F2A28',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: theme.isDark ? 0.35 : 0.08,
    shadowRadius: 18,
    elevation: 4,
  };
}

export interface PastelSwatch {
  id: PastelId;
  bg: string;
  bgDark: string;
  fg: string;
  fgDark: string;
}

export const PASTELS: PastelSwatch[] = [
  { id: 'teal', bg: 'rgba(15, 118, 110, 0.08)', bgDark: 'rgba(20, 184, 166, 0.15)', fg: '#0F766E', fgDark: '#2DD4BF' },
  { id: 'sky', bg: 'rgba(14, 165, 233, 0.08)', bgDark: 'rgba(56, 189, 248, 0.15)', fg: '#0284C7', fgDark: '#38BDF8' },
  { id: 'amber', bg: 'rgba(217, 119, 6, 0.08)', bgDark: 'rgba(245, 158, 11, 0.15)', fg: '#B45309', fgDark: '#FBBF24' },
  { id: 'emerald', bg: 'rgba(16, 185, 129, 0.08)', bgDark: 'rgba(16, 185, 129, 0.15)', fg: '#047857', fgDark: '#34D399' },
  { id: 'lavender', bg: 'rgba(124, 58, 237, 0.08)', bgDark: 'rgba(167, 139, 250, 0.15)', fg: '#6D28D9', fgDark: '#A78BFA' },
  { id: 'rose', bg: 'rgba(225, 29, 72, 0.08)', bgDark: 'rgba(251, 113, 133, 0.15)', fg: '#BE123C', fgDark: '#FB7185' },
];

export const FONTS = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const RADII = {
  card: 20,
  input: 12,
  pill: 999,
} as const;

export function getPastel(colorId: PastelId, isDark: boolean) {
  const found = PASTELS.find((p) => p.id === colorId) ?? PASTELS[0];
  return {
    bg: isDark ? found.bgDark : found.bg,
    fg: isDark ? found.fgDark : found.fg,
  };
}
