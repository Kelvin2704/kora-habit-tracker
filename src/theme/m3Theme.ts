import {
  configureFonts,
  MD3DarkTheme,
  MD3LightTheme,
  MD3Theme,
} from 'react-native-paper';
import { ColorThemeId } from '../types/habit';
import { FONTS, ThemePalette } from './tokens';

/**
 * Material Design 3 (M3) shape & touch tokens harmonized with Kora's warm,
 * borderless cross-platform iOS + Android aesthetic.
 */
export const M3_SHAPE = {
  extraSmall: 4,
  small: 8,
  medium: 12,
  large: 16,
  extraLarge: 20,
  sheet: 28,
  full: 999,
} as const;

export const M3_TOUCH_TARGET = 48;

interface M3RoleSet {
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  inversePrimary: string;
}

const M3_ROLES_LIGHT: Record<ColorThemeId, M3RoleSet> = {
  apricot: {
    primaryContainer: '#FFE6DC',
    onPrimaryContainer: '#5C1909',
    secondary: '#77574D',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#F7E7E0',
    onSecondaryContainer: '#2C150F',
    tertiary: '#0F766E',
    onTertiary: '#FFFFFF',
    tertiaryContainer: '#CCFBF1',
    onTertiaryContainer: '#042F2E',
    inversePrimary: '#FFB5A0',
  },
  emerald: {
    primaryContainer: '#D1FAE5',
    onPrimaryContainer: '#064E3B',
    secondary: '#4A635D',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#E2F2EC',
    onSecondaryContainer: '#0B201C',
    tertiary: '#D97706',
    onTertiary: '#FFFFFF',
    tertiaryContainer: '#FEF3C7',
    onTertiaryContainer: '#451A03',
    inversePrimary: '#5EEAD4',
  },
  lavender: {
    primaryContainer: '#EDE9FE',
    onPrimaryContainer: '#3B0764',
    secondary: '#625B71',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#EFEBF8',
    onSecondaryContainer: '#1E192B',
    tertiary: '#0F766E',
    onTertiary: '#FFFFFF',
    tertiaryContainer: '#CCFBF1',
    onTertiaryContainer: '#042F2E',
    inversePrimary: '#C4B5FD',
  },
};

const M3_ROLES_DARK: Record<ColorThemeId, M3RoleSet> = {
  apricot: {
    primaryContainer: '#522217',
    onPrimaryContainer: '#FFDAD0',
    secondary: '#E7BDB1',
    onSecondary: '#442921',
    secondaryContainer: '#3B2823',
    onSecondaryContainer: '#FFE6DC',
    tertiary: '#34D399',
    onTertiary: '#022C22',
    tertiaryContainer: '#114237',
    onTertiaryContainer: '#A7F3D0',
    inversePrimary: '#E45735',
  },
  emerald: {
    primaryContainer: '#114A43',
    onPrimaryContainer: '#A7F3D0',
    secondary: '#B1CCC4',
    onSecondary: '#1C3530',
    secondaryContainer: '#1D332F',
    onSecondaryContainer: '#D1FAE5',
    tertiary: '#FBBF24',
    onTertiary: '#451A03',
    tertiaryContainer: '#4A310B',
    onTertiaryContainer: '#FDE68A',
    inversePrimary: '#0F766E',
  },
  lavender: {
    primaryContainer: '#3F236E',
    onPrimaryContainer: '#EDE9FE',
    secondary: '#CCC2DC',
    onSecondary: '#332D41',
    secondaryContainer: '#2E2640',
    onSecondaryContainer: '#E8DEF8',
    tertiary: '#34D399',
    onTertiary: '#022C22',
    tertiaryContainer: '#114237',
    onTertiaryContainer: '#A7F3D0',
    inversePrimary: '#6D28D9',
  },
};

const KORA_M3_FONTS = configureFonts({
  config: {
    displayLarge: { fontFamily: FONTS.bold, fontWeight: '700' },
    displayMedium: { fontFamily: FONTS.bold, fontWeight: '700' },
    displaySmall: { fontFamily: FONTS.bold, fontWeight: '700' },
    headlineLarge: { fontFamily: FONTS.bold, fontWeight: '700' },
    headlineMedium: { fontFamily: FONTS.bold, fontWeight: '700' },
    headlineSmall: { fontFamily: FONTS.bold, fontWeight: '700' },
    titleLarge: { fontFamily: FONTS.bold, fontWeight: '700', fontSize: 20, lineHeight: 26 },
    titleMedium: { fontFamily: FONTS.semiBold, fontWeight: '600', fontSize: 15, lineHeight: 21 },
    titleSmall: { fontFamily: FONTS.semiBold, fontWeight: '600', fontSize: 13.5, lineHeight: 19 },
    bodyLarge: { fontFamily: FONTS.regular, fontWeight: '400', fontSize: 15, lineHeight: 22 },
    bodyMedium: { fontFamily: FONTS.regular, fontWeight: '400', fontSize: 13.5, lineHeight: 20 },
    bodySmall: { fontFamily: FONTS.regular, fontWeight: '400', fontSize: 12, lineHeight: 17 },
    labelLarge: { fontFamily: FONTS.semiBold, fontWeight: '600', fontSize: 14, lineHeight: 18 },
    labelMedium: { fontFamily: FONTS.semiBold, fontWeight: '600', fontSize: 12, lineHeight: 16 },
    labelSmall: { fontFamily: FONTS.medium, fontWeight: '500', fontSize: 11, lineHeight: 14 },
  },
});

export function getM3RippleColor(theme: ThemePalette, brand = false): string {
  if (brand) {
    return theme.isDark ? 'rgba(255, 255, 255, 0.14)' : theme.brandLight;
  }
  return theme.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(28, 25, 23, 0.06)';
}

/**
 * Generates an official react-native-paper Material Design 3 theme synchronized
 * with Kora's active palette (Apricot / Emerald / Lavender), Dark mode, and Liquid Glass.
 */
export function buildKoraM3Theme(theme: ThemePalette): MD3Theme {
  const base = theme.isDark ? MD3DarkTheme : MD3LightTheme;
  const roles = (theme.isDark ? M3_ROLES_DARK : M3_ROLES_LIGHT)[theme.colorThemeId] ??
    (theme.isDark ? M3_ROLES_DARK.apricot : M3_ROLES_LIGHT.apricot);

  return {
    ...base,
    dark: theme.isDark,
    roundness: 3, // 3 * 4 = 12px base M3 roundness matching Kora inputs/buttons
    fonts: KORA_M3_FONTS,
    colors: {
      ...base.colors,
      primary: theme.brand,
      onPrimary: theme.isDark ? '#1A1110' : '#FFFFFF',
      primaryContainer: roles.primaryContainer,
      onPrimaryContainer: roles.onPrimaryContainer,
      secondary: roles.secondary,
      onSecondary: roles.onSecondary,
      secondaryContainer: roles.secondaryContainer,
      onSecondaryContainer: roles.onSecondaryContainer,
      tertiary: roles.tertiary,
      onTertiary: roles.onTertiary,
      tertiaryContainer: roles.tertiaryContainer,
      onTertiaryContainer: roles.onTertiaryContainer,
      background: theme.bg,
      onBackground: theme.textPrimary,
      surface: theme.card,
      onSurface: theme.textPrimary,
      surfaceVariant: theme.surfaceSubtle,
      onSurfaceVariant: theme.textSecondary,
      outline: theme.isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(28, 25, 23, 0.14)',
      outlineVariant: theme.lineMuted,
      error: theme.danger,
      onError: '#FFFFFF',
      errorContainer: theme.isDark ? '#4C1020' : '#FFE4E6',
      onErrorContainer: theme.isDark ? '#FECDD3' : '#881337',
      inverseSurface: theme.isDark ? '#FAF8F5' : '#1C1917',
      inverseOnSurface: theme.isDark ? '#1C1917' : '#FAF8F5',
      inversePrimary: roles.inversePrimary,
      surfaceDisabled: theme.isDark
        ? 'rgba(255, 255, 255, 0.08)'
        : 'rgba(28, 25, 23, 0.06)',
      onSurfaceDisabled: theme.isDark
        ? 'rgba(255, 255, 255, 0.36)'
        : 'rgba(28, 25, 23, 0.38)',
      backdrop: theme.isDark ? 'rgba(10, 10, 14, 0.56)' : 'rgba(18, 14, 12, 0.32)',
      elevation: {
        level0: 'transparent',
        level1: theme.card,
        level2: theme.surfaceSubtle,
        level3: theme.surfaceHover,
        level4: theme.surfaceHover,
        level5: theme.surfaceHover,
      },
    },
  };
}
