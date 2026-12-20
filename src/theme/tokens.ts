import { Platform, ViewStyle } from 'react-native';
import { ColorThemeId, PastelId } from '../types/habit';

export interface ThemePalette {
  colorThemeId: ColorThemeId;
  isDark: boolean;
  isGlass: boolean;
  bg: string;
  bgGradient: [string, string, string];
  auroraGradient: [string, string, string];
  brandGradient: [string, string];
  card: string;
  surfaceSubtle: string;
  surfaceHover: string;
  glassBorder: string;
  glassHighlight: string;
  textPrimary: string;
  textSecondary: string;
  ink: string;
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
  colorThemeId: 'apricot',
  isDark: false,
  isGlass: false,
  bg: '#FAF8F5',
  bgGradient: ['#FBD9C2', '#F7D7E3', '#FAF8F5'],
  auroraGradient: ['#FBD9C2', '#F8DCE6', '#FAF8F5'],
  brandGradient: ['#E45735', '#F97316'],
  card: '#FFFFFF',
  surfaceSubtle: '#F5F1EC',
  surfaceHover: '#EAE3DA',
  glassBorder: 'transparent',
  glassHighlight: 'transparent',
  textPrimary: '#1C1917',
  textSecondary: '#78716C',
  ink: '#1C1917',
  brand: '#E45735',
  brandLight: 'rgba(228, 87, 53, 0.11)',
  mint: '#10B981',
  mintSoft: 'rgba(16, 185, 129, 0.14)',
  amber: '#D97706',
  amberSoft: 'rgba(245, 158, 11, 0.13)',
  creamAccent: '#F8F3ED',
  navBg: 'rgba(28, 25, 23, 0.94)',
  lineMuted: 'rgba(28, 25, 23, 0.065)',
  danger: '#E11D48',
  heat: ['#EFEAE3', '#FDE0CF', '#FBB694', '#F07552', '#D94826'],
};

export const DARK_THEME: ThemePalette = {
  colorThemeId: 'apricot',
  isDark: true,
  isGlass: false,
  bg: '#0E0C0D',
  bgGradient: ['#2B1B18', '#221721', '#0E0C0D'],
  auroraGradient: ['#2E1C18', '#241720', '#0E0C0D'],
  brandGradient: ['#E45735', '#FF7A59'],
  card: '#1F1B1D',
  surfaceSubtle: '#2C2528',
  surfaceHover: '#3A3135',
  glassBorder: 'transparent',
  glassHighlight: 'transparent',
  textPrimary: '#FAF8F5',
  textSecondary: '#B2ACA7',
  ink: '#FAF8F5',
  brand: '#FF7A59',
  brandLight: 'rgba(255, 122, 89, 0.19)',
  mint: '#10B981',
  mintSoft: 'rgba(16, 185, 129, 0.18)',
  amber: '#F59E0B',
  amberSoft: 'rgba(245, 158, 11, 0.16)',
  creamAccent: '#282225',
  navBg: 'rgba(28, 25, 27, 0.96)',
  lineMuted: 'rgba(255, 255, 255, 0.12)',
  danger: '#FB7185',
  heat: ['#2C2528', '#52251B', '#8C3826', '#D95A3A', '#FF7A59'],
};

export const LIQUID_GLASS_LIGHT_THEME: ThemePalette = {
  ...LIGHT_THEME,
  isGlass: true,
  bg: '#F8EFEA',
  bgGradient: ['#FCDFD0', '#F8DCE6', '#FAF7F4'],
  auroraGradient: ['#FBD9C2', '#F8DCE6', '#FAF7F4'],
  card: 'rgba(255, 255, 255, 0.66)',
  surfaceSubtle: 'rgba(255, 255, 255, 0.50)',
  surfaceHover: 'rgba(255, 255, 255, 0.78)',
  glassBorder: 'rgba(255, 255, 255, 0.85)',
  glassHighlight: 'rgba(255, 255, 255, 0.95)',
  creamAccent: 'rgba(255, 255, 255, 0.54)',
  navBg: 'rgba(28, 25, 23, 0.86)',
  lineMuted: 'rgba(28, 25, 23, 0.08)',
  heat: ['rgba(255,255,255,0.6)', '#FDE0CF', '#FBB694', '#F07552', '#D94826'],
};

export const LIQUID_GLASS_DARK_THEME: ThemePalette = {
  ...DARK_THEME,
  isGlass: true,
  bg: '#100D0F',
  bgGradient: ['#2B1815', '#211524', '#100D0F'],
  auroraGradient: ['#2E1916', '#241524', '#100D0F'],
  card: 'rgba(255, 255, 255, 0.085)',
  surfaceSubtle: 'rgba(255, 255, 255, 0.06)',
  surfaceHover: 'rgba(255, 255, 255, 0.14)',
  glassBorder: 'rgba(255, 255, 255, 0.16)',
  glassHighlight: 'rgba(255, 255, 255, 0.26)',
  creamAccent: 'rgba(255, 255, 255, 0.07)',
  navBg: 'rgba(28, 24, 26, 0.74)',
  lineMuted: 'rgba(255, 255, 255, 0.12)',
  heat: ['rgba(255,255,255,0.08)', '#52251B', '#8C3826', '#D95A3A', '#FF7A59'],
};

export const COLOR_THEME_PRESETS: Array<{
  id: ColorThemeId;
  primary: string;
  accent: string;
}> = [
  { id: 'apricot', primary: '#E45735', accent: '#FBD9C2' },
  { id: 'emerald', primary: '#0F766E', accent: '#CBEFE3' },
  { id: 'lavender', primary: '#6D28D9', accent: '#DDD6FE' },
];

export function getThemePalette(
  isDark: boolean,
  isGlass: boolean,
  colorTheme: ColorThemeId = 'apricot'
): ThemePalette {
  const base = isGlass
    ? isDark
      ? LIQUID_GLASS_DARK_THEME
      : LIQUID_GLASS_LIGHT_THEME
    : isDark
    ? DARK_THEME
    : LIGHT_THEME;

  if (colorTheme === 'emerald') {
    return {
      ...base,
      colorThemeId: 'emerald',
      bg: isDark ? '#0B1110' : isGlass ? '#EEF7F4' : '#F6FAF8',
      card: isDark ? '#182120' : base.card,
      surfaceSubtle: isDark ? '#232F2D' : base.surfaceSubtle,
      surfaceHover: isDark ? '#2F3E3B' : base.surfaceHover,
      bgGradient: isDark
        ? ['#0E2824', '#132428', '#0B1110']
        : ['#CBEFE3', '#E3F5EE', '#F6FAF8'],
      auroraGradient: isDark
        ? ['#102E29', '#14262B', '#0B1110']
        : ['#C9EFE2', '#E2F4EE', '#F6FAF8'],
      brand: isDark ? '#2DD4BF' : '#0F766E',
      brandLight: isDark ? 'rgba(45, 212, 191, 0.18)' : 'rgba(15, 118, 110, 0.10)',
      brandGradient: ['#0F766E', '#10B981'],
      heat: isDark
        ? ['#232F2D', '#134E4A', '#0F766E', '#10B981', '#34D399']
        : ['#E7F0EC', '#CCFBF1', '#99F6E4', '#2DD4BF', '#0F766E'],
    };
  }

  if (colorTheme === 'lavender') {
    return {
      ...base,
      colorThemeId: 'lavender',
      bg: isDark ? '#0E0C14' : isGlass ? '#F4EFFA' : '#F9F7FC',
      card: isDark ? '#1D1928' : base.card,
      surfaceSubtle: isDark ? '#2A2438' : base.surfaceSubtle,
      surfaceHover: isDark ? '#372F49' : base.surfaceHover,
      bgGradient: isDark
        ? ['#241938', '#29172B', '#0E0C14']
        : ['#DDD6FE', '#FCE7F3', '#F9F7FC'],
      auroraGradient: isDark
        ? ['#271A3D', '#2B182E', '#0E0C14']
        : ['#DDD6FE', '#F8DDF0', '#F9F7FC'],
      brand: isDark ? '#A78BFA' : '#6D28D9',
      brandLight: isDark ? 'rgba(167, 139, 250, 0.20)' : 'rgba(109, 40, 217, 0.10)',
      brandGradient: ['#6D28D9', '#A855F7'],
      heat: isDark
        ? ['#2A2438', '#4C1D95', '#6D28D9', '#8B5CF6', '#A78BFA']
        : ['#ECE8F5', '#EDE9FE', '#DDD6FE', '#A78BFA', '#6D28D9'],
    };
  }

  return base;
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
  bgStrong: string;
  bgStrongDark: string;
  fg: string;
  fgDark: string;
  grad: [string, string];
  gradDark: [string, string];
  softGrad: [string, string];
  softGradDark: [string, string];
  border: string;
  borderDark: string;
}

export const PASTELS: PastelSwatch[] = [
  {
    id: 'teal',
    bg: 'rgba(15, 118, 110, 0.08)',
    bgDark: 'rgba(20, 184, 166, 0.15)',
    bgStrong: 'rgba(15, 118, 110, 0.17)',
    bgStrongDark: 'rgba(20, 184, 166, 0.26)',
    fg: '#0F766E',
    fgDark: '#2DD4BF',
    grad: ['#F1FCF9', '#CEEFE8'],
    gradDark: ['#182927', '#133732'],
    softGrad: ['#FFFFFF', '#E6F8F4'],
    softGradDark: ['#1D2224', '#162C29'],
    border: 'rgba(15, 118, 110, 0.13)',
    borderDark: 'rgba(45, 212, 191, 0.16)',
  },
  {
    id: 'sky',
    bg: 'rgba(14, 165, 233, 0.08)',
    bgDark: 'rgba(56, 189, 248, 0.15)',
    bgStrong: 'rgba(14, 165, 233, 0.18)',
    bgStrongDark: 'rgba(56, 189, 248, 0.26)',
    fg: '#0284C7',
    fgDark: '#38BDF8',
    grad: ['#F2FAFF', '#D2ECFE'],
    gradDark: ['#182432', '#132D45'],
    softGrad: ['#FFFFFF', '#E8F5FE'],
    softGradDark: ['#1C2026', '#152739'],
    border: 'rgba(14, 165, 233, 0.14)',
    borderDark: 'rgba(56, 189, 248, 0.16)',
  },
  {
    id: 'amber',
    bg: 'rgba(217, 119, 6, 0.08)',
    bgDark: 'rgba(245, 158, 11, 0.15)',
    bgStrong: 'rgba(217, 119, 6, 0.18)',
    bgStrongDark: 'rgba(245, 158, 11, 0.26)',
    fg: '#B45309',
    fgDark: '#FBBF24',
    grad: ['#FFFBF0', '#FCE6B2'],
    gradDark: ['#292217', '#3B2B15'],
    softGrad: ['#FFFFFF', '#FEF4D8'],
    softGradDark: ['#221F1B', '#2F2516'],
    border: 'rgba(217, 119, 6, 0.15)',
    borderDark: 'rgba(245, 158, 11, 0.17)',
  },
  {
    id: 'emerald',
    bg: 'rgba(16, 185, 129, 0.08)',
    bgDark: 'rgba(16, 185, 129, 0.15)',
    bgStrong: 'rgba(16, 185, 129, 0.18)',
    bgStrongDark: 'rgba(16, 185, 129, 0.26)',
    fg: '#047857',
    fgDark: '#34D399',
    grad: ['#F1FCF6', '#C9F3DF'],
    gradDark: ['#162821', '#12382A'],
    softGrad: ['#FFFFFF', '#E4F9EF'],
    softGradDark: ['#1B221F', '#142C23'],
    border: 'rgba(16, 185, 129, 0.14)',
    borderDark: 'rgba(52, 211, 153, 0.16)',
  },
  {
    id: 'lavender',
    bg: 'rgba(124, 58, 237, 0.08)',
    bgDark: 'rgba(167, 139, 250, 0.15)',
    bgStrong: 'rgba(124, 58, 237, 0.17)',
    bgStrongDark: 'rgba(167, 139, 250, 0.26)',
    fg: '#6D28D9',
    fgDark: '#A78BFA',
    grad: ['#F7F4FF', '#E2D4FD'],
    gradDark: ['#231D32', '#2F2248'],
    softGrad: ['#FFFFFF', '#EFE8FE'],
    softGradDark: ['#1F1C26', '#28203B'],
    border: 'rgba(124, 58, 237, 0.13)',
    borderDark: 'rgba(167, 139, 250, 0.16)',
  },
  {
    id: 'rose',
    bg: 'rgba(225, 29, 72, 0.08)',
    bgDark: 'rgba(251, 113, 133, 0.15)',
    bgStrong: 'rgba(225, 29, 72, 0.16)',
    bgStrongDark: 'rgba(251, 113, 133, 0.25)',
    fg: '#BE123C',
    fgDark: '#FB7185',
    grad: ['#FFF3F6', '#FFD6E0'],
    gradDark: ['#2B1B21', '#401E2B'],
    softGrad: ['#FFFFFF', '#FFE8EE'],
    softGradDark: ['#221B1F', '#331C26'],
    border: 'rgba(225, 29, 72, 0.13)',
    borderDark: 'rgba(251, 113, 133, 0.16)',
  },
];

export const FONTS = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const RADII = {
  card: 28,
  hero: 32,
  sheet: 30,
  input: 18,
  pill: 999,
} as const;

/** Subtle crisp surface rim in dark mode so cards & sections separate cleanly. */
export function getDarkRimStyle(theme: ThemePalette): ViewStyle {
  if (!theme.isDark || theme.isGlass) return {};
  return {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
  };
}

/** Tactile soft pebble elevation (skipped when glass style supplies its own shadow). */
export function getPebbleShadowStyle(theme: ThemePalette): ViewStyle {
  if (theme.isGlass) return {};
  if (Platform.OS === 'web') {
    return {
      ...(theme.isDark
        ? { borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.09)' }
        : {}),
      boxShadow: theme.isDark
        ? '0 8px 24px rgba(0, 0, 0, 0.44)'
        : '0 6px 20px rgba(28, 25, 23, 0.055), 0 1px 3px rgba(28, 25, 23, 0.04)',
    } as ViewStyle;
  }
  return {
    ...(theme.isDark
      ? { borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.09)' }
      : {}),
    shadowColor: theme.isDark ? '#000000' : '#1C1917',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: theme.isDark ? 0.36 : 0.055,
    shadowRadius: 12,
    elevation: 3,
  };
}

/** Unified XS badge geometry (25px height) used across all status/count pills. */
export const BADGE_XS: ViewStyle = {
  height: 25,
  paddingHorizontal: 10,
  borderRadius: 999,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
};

export const BADGE_XS_TEXT = {
  fontFamily: FONTS.semiBold,
  fontSize: 11.5,
  lineHeight: 14,
} as const;

export const WEB_EASE_TRANSITION: ViewStyle =
  Platform.OS === 'web'
    ? ({
        transitionProperty: 'background-color, border-color, opacity, transform, box-shadow',
        transitionDuration: '220ms',
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
      } as ViewStyle)
    : {};

/** Shared subtle frosted blur overlay for bottom sheets & modals. */
export function getBlurBackdropStyle(isDark = false): ViewStyle {
  if (Platform.OS === 'web') {
    return {
      backgroundColor: isDark ? 'rgba(10, 10, 14, 0.54)' : 'rgba(18, 14, 12, 0.32)',
      backdropFilter: 'blur(9px)',
      WebkitBackdropFilter: 'blur(9px)',
    } as ViewStyle;
  }
  return {
    backgroundColor: isDark ? 'rgba(10, 10, 14, 0.54)' : 'rgba(18, 14, 12, 0.34)',
  };
}

/** Shared secondary action / active tag style: crisp white background with brand border. */
export function getOutlinedBrandStyle(theme: ThemePalette): ViewStyle {
  return {
    backgroundColor: theme.isDark ? theme.card : '#FFFFFF',
    borderColor: theme.brand,
    borderWidth: 1.25,
  };
}

export function normalizeHexColor(raw: string): string | null {
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  return null;
}

export function isCustomHexColor(colorId: string): boolean {
  return normalizeHexColor(colorId) !== null;
}

function parseHexRgb(hex: string): { r: number; g: number; b: number } | null {
  const norm = normalizeHexColor(hex);
  if (!norm) return null;
  const num = parseInt(norm.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function formatReadableForeground(r: number, g: number, b: number, isDark: boolean): string {
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  let nr = r;
  let ng = g;
  let nb = b;
  if (!isDark && lum > 0.68) {
    const scale = 0.58 / lum;
    nr = Math.round(r * scale);
    ng = Math.round(g * scale);
    nb = Math.round(b * scale);
  } else if (isDark && lum < 0.42) {
    const lift = Math.min(0.65, (0.46 - lum) * 1.4);
    nr = Math.round(r + (255 - r) * lift);
    ng = Math.round(g + (255 - g) * lift);
    nb = Math.round(b + (255 - b) * lift);
  }
  return `rgb(${nr}, ${ng}, ${nb})`;
}

function mixRgbHex(
  r: number,
  g: number,
  b: number,
  baseR: number,
  baseG: number,
  baseB: number,
  ratio: number
): string {
  const mr = Math.round(baseR + (r - baseR) * ratio);
  const mg = Math.round(baseG + (g - baseG) * ratio);
  const mb = Math.round(baseB + (b - baseB) * ratio);
  return `rgb(${mr}, ${mg}, ${mb})`;
}

export function getPastel(colorId: PastelId, isDark: boolean) {
  const found = PASTELS.find((p) => p.id === colorId);
  if (found) {
    return {
      bg: isDark ? found.bgDark : found.bg,
      bgStrong: isDark ? found.bgStrongDark : found.bgStrong,
      fg: isDark ? found.fgDark : found.fg,
      gradient: isDark ? found.gradDark : found.grad,
      softGradient: isDark ? found.softGradDark : found.softGrad,
      border: isDark ? found.borderDark : found.border,
    };
  }
  const rgb = parseHexRgb(colorId);
  if (rgb) {
    const base = isDark ? [28, 25, 29] : [255, 255, 255];
    return {
      bg: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${isDark ? 0.16 : 0.10})`,
      bgStrong: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${isDark ? 0.27 : 0.19})`,
      fg: formatReadableForeground(rgb.r, rgb.g, rgb.b, isDark),
      gradient: [
        mixRgbHex(rgb.r, rgb.g, rgb.b, base[0], base[1], base[2], isDark ? 0.10 : 0.06),
        mixRgbHex(rgb.r, rgb.g, rgb.b, base[0], base[1], base[2], isDark ? 0.24 : 0.20),
      ] as [string, string],
      softGradient: [
        mixRgbHex(rgb.r, rgb.g, rgb.b, base[0], base[1], base[2], isDark ? 0.06 : 0.02),
        mixRgbHex(rgb.r, rgb.g, rgb.b, base[0], base[1], base[2], isDark ? 0.16 : 0.11),
      ] as [string, string],
      border: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${isDark ? 0.18 : 0.14})`,
    };
  }
  const fallback = PASTELS[0];
  return {
    bg: isDark ? fallback.bgDark : fallback.bg,
    bgStrong: isDark ? fallback.bgStrongDark : fallback.bgStrong,
    fg: isDark ? fallback.fgDark : fallback.fg,
    gradient: isDark ? fallback.gradDark : fallback.grad,
    softGradient: isDark ? fallback.softGradDark : fallback.softGrad,
    border: isDark ? fallback.borderDark : fallback.border,
  };
}
