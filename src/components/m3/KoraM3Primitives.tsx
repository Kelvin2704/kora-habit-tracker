import React from 'react';
import {
  Platform,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import {
  Button,
  Divider,
  ProgressBar,
  Snackbar,
  Surface,
  TextInput,
  TouchableRipple,
} from 'react-native-paper';
import {
  FONTS,
  getDarkRimStyle,
  getGlassCardStyle,
  getOutlinedBrandStyle,
  RADII,
  ThemePalette,
  WEB_EASE_TRANSITION,
} from '../../theme/tokens';
import { getM3RippleColor, M3_SHAPE } from '../../theme/m3Theme';

const WEB_OUTLINE_NONE =
  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as ViewStyle) : undefined;

/**
 * Hybrid M3 Surface Card: uses react-native-paper Surface elevation on native/web
 * while preserving Kora's borderless 20px geometry, subtle warm shadow, and Liquid Glass.
 */
interface KoraM3SurfaceProps {
  theme: ThemePalette;
  elevation?: 0 | 1 | 2 | 3;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export const KoraM3Surface: React.FC<KoraM3SurfaceProps> = ({
  theme,
  elevation = 1,
  radius = RADII.card,
  style,
  children,
}) => {
  const glassStyle = getGlassCardStyle(theme);
  const darkRim = getDarkRimStyle(theme);

  return (
    <Surface
      elevation={theme.isDark || theme.isGlass ? 0 : elevation}
      mode="flat"
      style={[
        styles.surfaceBase,
        {
          backgroundColor: theme.card,
          borderRadius: radius,
        },
        !theme.isDark && !theme.isGlass && elevation > 0 && styles.surfaceLightShadow,
        darkRim,
        glassStyle,
        style,
      ]}
    >
      {children}
    </Surface>
  );
};

/**
 * Hybrid M3 Interactive List Row: native Material ripple on Android + calm press/hover
 * tint on iOS & Web, enforcing M3's 48dp minimum touch target.
 */
interface KoraM3RippleRowProps {
  theme: ThemePalette;
  onPress?: () => void;
  disabled?: boolean;
  brandRipple?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export const KoraM3RippleRow: React.FC<KoraM3RippleRowProps> = ({
  theme,
  onPress,
  disabled = false,
  brandRipple = false,
  accessibilityLabel,
  style,
  children,
}) => {
  return (
    <TouchableRipple
      onPress={onPress}
      disabled={disabled}
      rippleColor={getM3RippleColor(theme, brandRipple)}
      underlayColor={theme.surfaceSubtle}
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.rippleRowBase,
        WEB_EASE_TRANSITION,
        WEB_OUTLINE_NONE,
        disabled && { opacity: 0.55 },
        style,
      ]}
    >
      <View style={styles.rippleRowInner}>{children}</View>
    </TouchableRipple>
  );
};

/**
 * Hybrid M3 Hairline Divider aligned to Kora's borderless list inset.
 */
interface KoraM3DividerProps {
  theme: ThemePalette;
  insetLeft?: number;
  insetRight?: number;
  style?: StyleProp<ViewStyle>;
}

export const KoraM3Divider: React.FC<KoraM3DividerProps> = ({
  theme,
  insetLeft = 58,
  insetRight = 14,
  style,
}) => (
  <Divider
    style={[
      styles.divider,
      {
        backgroundColor: theme.lineMuted,
        marginLeft: insetLeft,
        marginRight: insetRight,
      },
      style,
    ]}
  />
);

/**
 * Hybrid M3 Action Button wrapping react-native-paper Button with Kora typography & shapes.
 */
interface KoraM3ButtonProps {
  theme: ThemePalette;
  mode?: 'contained' | 'contained-tonal' | 'outlined' | 'text';
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  compact?: boolean;
  pill?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  children: React.ReactNode;
}

export const KoraM3Button: React.FC<KoraM3ButtonProps> = ({
  theme,
  mode = 'contained',
  onPress,
  disabled = false,
  loading = false,
  compact = false,
  pill = false,
  icon,
  style,
  contentStyle,
  labelStyle,
  children,
}) => {
  const radius = pill ? M3_SHAPE.full : M3_SHAPE.medium;
  const buttonColor =
    mode === 'contained'
      ? theme.brand
      : mode === 'contained-tonal'
      ? theme.surfaceSubtle
      : mode === 'outlined'
      ? theme.isDark
        ? theme.card
        : '#FFFFFF'
      : 'transparent';

  const textColor =
    mode === 'contained'
      ? '#FFFFFF'
      : mode === 'contained-tonal'
      ? theme.textPrimary
      : theme.brand;

  return (
    <Button
      mode={mode}
      onPress={onPress}
      disabled={disabled}
      loading={loading}
      compact={compact}
      buttonColor={buttonColor}
      textColor={textColor}
      rippleColor={getM3RippleColor(theme, mode !== 'contained')}
      icon={icon ? () => icon : undefined}
      style={[
        {
          borderRadius: radius,
          borderColor: mode === 'outlined' ? theme.brand : 'transparent',
          borderWidth: mode === 'outlined' ? 1.25 : 0,
        },
        WEB_EASE_TRANSITION,
        WEB_OUTLINE_NONE,
        style,
      ]}
      contentStyle={[
        compact ? styles.btnContentCompact : styles.btnContentDefault,
        contentStyle,
      ]}
      labelStyle={[
        styles.btnLabel,
        compact && styles.btnLabelCompact,
        labelStyle,
      ]}
    >
      {children}
    </Button>
  );
};

/**
 * Hybrid M3 Filter / Selection Chip with crisp active brand border and subtle tonal inactive state.
 */
interface KoraM3ChipProps {
  theme: ThemePalette;
  label: string;
  selected?: boolean;
  onPress?: () => void;
  leading?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export const KoraM3Chip: React.FC<KoraM3ChipProps> = ({
  theme,
  label,
  selected = false,
  onPress,
  leading,
  style,
}) => {
  return (
    <TouchableRipple
      onPress={onPress}
      borderless
      rippleColor={getM3RippleColor(theme, true)}
      style={[
        styles.chipBase,
        WEB_EASE_TRANSITION,
        WEB_OUTLINE_NONE,
        selected
          ? getOutlinedBrandStyle(theme)
          : {
              backgroundColor: theme.surfaceSubtle,
              borderColor: 'transparent',
              borderWidth: 1.25,
            },
        style,
      ]}
    >
      <View style={styles.chipInner}>
        {leading}
        <Text
          numberOfLines={1}
          style={[
            styles.chipLabel,
            {
              color: selected ? theme.brand : theme.textSecondary,
              fontFamily: selected ? FONTS.bold : FONTS.semiBold,
            },
          ]}
        >
          {label}
        </Text>
      </View>
    </TouchableRipple>
  );
};

/**
 * Hybrid M3 Text Field wrapping react-native-paper TextInput with rounded M3 outline,
 * calm tonal fill, and clean focus ring across iOS, Android, and Web.
 */
interface KoraM3TextFieldProps {
  theme: ThemePalette;
  value: string;
  onChangeText: (text: string) => void;
  label?: string;
  placeholder?: string;
  secureTextEntry?: boolean;
  multiline?: boolean;
  numberOfLines?: number;
  maxLength?: number;
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<TextStyle>;
}

export const KoraM3TextField: React.FC<KoraM3TextFieldProps> = ({
  theme,
  value,
  onChangeText,
  label,
  placeholder,
  secureTextEntry,
  multiline = false,
  numberOfLines,
  maxLength,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  style,
  contentStyle,
}) => {
  return (
    <TextInput
      mode="outlined"
      dense={!multiline}
      label={label}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={theme.textSecondary}
      secureTextEntry={secureTextEntry}
      multiline={multiline}
      numberOfLines={numberOfLines}
      maxLength={maxLength}
      keyboardType={keyboardType}
      autoCapitalize={autoCapitalize}
      textColor={theme.textPrimary}
      activeOutlineColor={theme.brand}
      outlineColor="transparent"
      outlineStyle={styles.textFieldOutline}
      style={[
        styles.textFieldBase,
        { backgroundColor: theme.surfaceSubtle },
        multiline && styles.textFieldMultiline,
        style,
      ]}
      contentStyle={[styles.textFieldContent, contentStyle]}
    />
  );
};

/**
 * Hybrid M3 Linear Progress Bar with pill caps.
 */
interface KoraM3ProgressBarProps {
  progress: number;
  color: string;
  trackColor: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
}

export const KoraM3ProgressBar: React.FC<KoraM3ProgressBarProps> = ({
  progress,
  color,
  trackColor,
  height = 5,
  style,
}) => (
  <ProgressBar
    progress={Math.max(0, Math.min(1, progress))}
    color={color}
    style={[
      styles.progressBar,
      { height, backgroundColor: trackColor, borderRadius: height },
      style,
    ]}
  />
);

/**
 * Hybrid M3 Bottom Snackbar for global Kora toast & quick undo messages.
 */
interface KoraM3SnackbarProps {
  visible: boolean;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss: () => void;
  bottomOffset?: number;
  theme: ThemePalette;
}

export const KoraM3Snackbar: React.FC<KoraM3SnackbarProps> = ({
  visible,
  message,
  actionLabel,
  onAction,
  onDismiss,
  bottomOffset = 94,
  theme,
}) => {
  if (!visible || !message) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.snackbarHost, { bottom: bottomOffset }]}
    >
      <Snackbar
        visible={visible}
        onDismiss={onDismiss}
        duration={Snackbar.DURATION_SHORT}
        elevation={3}
        action={
          actionLabel && onAction
            ? {
                label: actionLabel,
                onPress: onAction,
                textColor: theme.isDark ? theme.brand : '#FDBA74',
                labelStyle: styles.snackbarActionLabel,
              }
            : undefined
        }
        style={[
          styles.snackbarPill,
          {
            backgroundColor: theme.isDark ? '#272326' : '#1C1917',
            borderColor: theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.08)',
          },
        ]}
      >
        <Text numberOfLines={2} style={styles.snackbarText}>
          {message}
        </Text>
      </Snackbar>
    </View>
  );
};

const styles = StyleSheet.create({
  surfaceBase: {
    overflow: 'hidden',
  },
  surfaceLightShadow: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 10,
    elevation: 2,
  },
  rippleRowBase: {
    minHeight: 48,
    justifyContent: 'center',
  },
  rippleRowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  divider: {
    height: StyleSheet.hairlineWidth > 0.5 ? StyleSheet.hairlineWidth : 1,
    opacity: 0.65,
  },
  btnContentDefault: {
    minHeight: 44,
    paddingHorizontal: 8,
  },
  btnContentCompact: {
    minHeight: 34,
    paddingHorizontal: 4,
  },
  btnLabel: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    letterSpacing: 0.1,
  },
  btnLabelCompact: {
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
  },
  chipBase: {
    borderRadius: M3_SHAPE.full,
    overflow: 'hidden',
  },
  chipInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipLabel: {
    fontSize: 12.5,
  },
  textFieldBase: {
    fontSize: 14,
  },
  textFieldMultiline: {
    minHeight: 84,
  },
  textFieldOutline: {
    borderRadius: M3_SHAPE.medium,
  },
  textFieldContent: {
    fontFamily: FONTS.medium,
    fontSize: 14,
  },
  progressBar: {
    overflow: 'hidden',
  },
  snackbarHost: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 99,
  },
  snackbarPill: {
    maxWidth: 420,
    width: '100%',
    borderRadius: M3_SHAPE.full,
    borderWidth: 1,
    margin: 0,
    paddingHorizontal: 4,
  },
  snackbarText: {
    color: '#FAF8F5',
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    lineHeight: 18,
  },
  snackbarActionLabel: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
  },
});
