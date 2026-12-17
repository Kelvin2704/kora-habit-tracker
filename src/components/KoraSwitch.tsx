import React from 'react';
import { Platform, Switch, SwitchProps } from 'react-native';
import { ThemePalette } from '../theme/tokens';

interface KoraSwitchProps extends Omit<SwitchProps, 'trackColor' | 'thumbColor'> {
  theme: ThemePalette;
}

/**
 * Shared themed Switch that keeps the active thumb white on React Native Web
 * instead of falling back to RNW's default teal activeThumbColor.
 */
export const KoraSwitch: React.FC<KoraSwitchProps> = ({ theme, ...rest }) => {
  const webProps =
    Platform.OS === 'web'
      ? ({ activeThumbColor: '#FFFFFF' } as Record<string, string>)
      : {};

  return (
    <Switch
      {...rest}
      {...webProps}
      trackColor={{ false: theme.surfaceHover, true: theme.brand }}
      thumbColor="#FFFFFF"
    />
  );
};
