import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  LayoutChangeEvent,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Surface, TouchableRipple } from 'react-native-paper';
import { getM3RippleColor } from '../theme/m3Theme';
import { FONTS, ThemePalette, WEB_EASE_TRANSITION } from '../theme/tokens';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (val: T) => void;
  theme: ThemePalette;
  compact?: boolean;
}

const WEB_OUTLINE_NONE = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;

/**
 * Hybrid M3 Segmented Control: tonal M3 track + elevated M3 Surface pill
 * + TouchableRipple state layers with calm GPU translateX glide.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  theme,
  compact = false,
}: SegmentedControlProps<T>) {
  const [width, setWidth] = useState(0);
  const activeIdx = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const translateX = useRef(new Animated.Value(0)).current;
  const readyRef = useRef(false);

  const itemWidth = width > 0 ? (width - 8) / options.length : 0;

  useEffect(() => {
    if (itemWidth <= 0) return;
    const target = activeIdx * itemWidth;
    if (!readyRef.current) {
      translateX.setValue(target);
      readyRef.current = true;
      return;
    }
    Animated.timing(translateX, {
      toValue: target,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [activeIdx, itemWidth, translateX]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const nextW = Math.round(e.nativeEvent.layout.width);
    if (nextW > 0 && nextW !== width) setWidth(nextW);
  };

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.container,
        {
          backgroundColor: theme.surfaceSubtle,
        },
      ]}
    >
      {itemWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumbWrap,
            {
              width: itemWidth,
              transform: [{ translateX }],
            },
          ]}
        >
          <Surface
            elevation={theme.isDark ? 0 : 1}
            mode="flat"
            style={[
              styles.thumbSurface,
              {
                backgroundColor: theme.isDark ? theme.card : '#FFFFFF',
              },
            ]}
          >
            <View />
          </Surface>
        </Animated.View>
      )}
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <TouchableRipple
            key={opt.value}
            borderless
            rippleColor={getM3RippleColor(theme, true)}
            onPress={() => onChange(opt.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            style={[
              styles.btn,
              compact ? styles.btnCompact : styles.btnNormal,
              WEB_EASE_TRANSITION,
              WEB_OUTLINE_NONE,
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                {
                  fontSize: compact ? 12 : options.length >= 4 ? 12 : 13,
                  color: isActive ? theme.brand : theme.textSecondary,
                  fontFamily: isActive ? FONTS.bold : FONTS.semiBold,
                },
              ]}
            >
              {opt.label}
            </Text>
          </TouchableRipple>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 999,
    position: 'relative',
  },
  thumbWrap: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
  },
  thumbSurface: {
    flex: 1,
    borderRadius: 999,
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  btn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    zIndex: 1,
  },
  btnNormal: {
    paddingVertical: 10,
  },
  btnCompact: {
    paddingVertical: 6,
  },
  label: {
    fontFamily: FONTS.semiBold,
  },
});
