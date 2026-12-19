import React, { useEffect, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { FONTS, ThemePalette } from '../theme/tokens';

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

  const itemWidth = width > 0 ? (width - 8) / options.length : 0;

  useEffect(() => {
    if (itemWidth <= 0) return;
    Animated.spring(translateX, {
      toValue: activeIdx * itemWidth,
      useNativeDriver: true,
      damping: 22,
      stiffness: 240,
      mass: 0.8,
    }).start();
  }, [activeIdx, itemWidth, translateX]);

  const handleLayout = (e: LayoutChangeEvent) => {
    setWidth(e.nativeEvent.layout.width);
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
          style={[
            styles.thumb,
            {
              width: itemWidth,
              backgroundColor: theme.card,
              transform: [{ translateX }],
            },
          ]}
        />
      )}
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={[styles.btn, compact ? styles.btnCompact : styles.btnNormal]}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                {
                  fontSize: compact ? 12 : options.length >= 4 ? 12 : 13,
                  color: isActive ? theme.brand : theme.textSecondary,
                },
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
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
  thumb: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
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
