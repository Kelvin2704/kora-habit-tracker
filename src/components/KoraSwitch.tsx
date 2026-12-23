import React from 'react';
import { Platform, SwitchProps } from 'react-native';
import { Switch as PaperSwitch } from 'react-native-paper';
import { ThemePalette } from '../theme/tokens';

interface KoraSwitchProps extends Omit<SwitchProps, 'trackColor' | 'thumbColor'> {
  theme: ThemePalette;
}

/**
 * Hybrid Material Design 3 Switch powered by react-native-paper,
 * harmonized across Android, iOS, and Web with Kora's active brand palette.
 */
export const KoraSwitch: React.FC<KoraSwitchProps> = ({
  theme,
  value,
  onValueChange,
  disabled,
  ...rest
}) => {
  const webProps =
    Platform.OS === 'web'
      ? ({ activeThumbColor: '#FFFFFF' } as Record<string, string>)
      : {};

  return (
    <PaperSwitch
      {...rest}
      {...webProps}
      value={Boolean(value)}
      disabled={disabled}
      onValueChange={onValueChange}
      color={theme.brand}
      trackColor={{ false: theme.surfaceHover, true: theme.brand }}
      thumbColor="#FFFFFF"
    />
  );
};
