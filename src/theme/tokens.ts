import { PastelId } from '../types/habit';

export interface ThemePalette {
  isDark: boolean;
  bg: string;
  card: string;
  surfaceSubtle: string;
  surfaceHover: string;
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
  bg: '#FAF7F2',
  card: '#FFFFFF',
  surfaceSubtle: '#F2ECE3',
  surfaceHover: '#E7DFD3',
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
  bg: '#0D1117',
  card: '#161C24',
  surfaceSubtle: '#1F2732',
  surfaceHover: '#2A3442',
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
