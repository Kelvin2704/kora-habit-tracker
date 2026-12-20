import React from 'react';
import { Platform, Pressable, StyleSheet, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { getBlurBackdropStyle } from '../theme/tokens';

interface SheetBackdropProps {
  onPress: () => void;
  isDark?: boolean;
  align?: 'bottom' | 'center';
  style?: ViewStyle;
  children: React.ReactNode;
}

export const SheetBackdrop: React.FC<SheetBackdropProps> = ({
  onPress,
  isDark = false,
  align = 'bottom',
  style,
  children,
}) => {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.base,
        align === 'center' ? styles.centerAlign : styles.bottomAlign,
        getBlurBackdropStyle(isDark),
        style,
      ]}
    >
      {Platform.OS !== 'web' && (
        <BlurView
          intensity={24}
          tint={isDark ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
      )}
      {children}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    flex: 1,
  },
  bottomAlign: {
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  centerAlign: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
});
