import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Surface } from 'react-native-paper';
import {
  FONTS,
  getGlassCardStyle,
  RADII,
  ThemePalette,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';

export interface FolderTabOption<T extends string> {
  key: T;
  label: string;
  icon?: React.ReactNode;
}

interface FolderTabsSheetProps<T extends string> {
  tabs: ReadonlyArray<FolderTabOption<T>>;
  activeKey: T;
  onChange: (key: T) => void;
  theme: ThemePalette;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
}

export function FolderTabsSheet<T extends string>({
  tabs,
  activeKey,
  onChange,
  theme,
  rightSlot,
  children,
}: FolderTabsSheetProps<T>) {
  const glassCard = getGlassCardStyle(theme);
  const tabRectsRef = useRef<Record<string, { x: number; width: number }>>({});
  const slideX = useRef(new Animated.Value(0)).current;
  const slideW = useRef(new Animated.Value(0)).current;
  const leftFilletOpacity = useRef(new Animated.Value(0)).current;
  const [sheetWidth, setSheetWidth] = useState(390);
  const [leavingContent, setLeavingContent] = useState<React.ReactNode | null>(null);
  const contentSlideX = useRef(new Animated.Value(0)).current;
  const underOpacity = useRef(new Animated.Value(0)).current;
  const underScale = useRef(new Animated.Value(1)).current;
  const readyRef = useRef(false);
  const [sliderReady, setSliderReady] = useState(false);

  const activeIdx = Math.max(
    0,
    tabs.findIndex((t) => t.key === activeKey)
  );
  const prevIdxRef = useRef(activeIdx);
  const prevChildrenRef = useRef<React.ReactNode>(children);

  const animateSlider = (x: number, width: number, showLeftFillet: boolean, immediate: boolean) => {
    const targetFillet = showLeftFillet ? 1 : 0;
    if (immediate) {
      slideX.setValue(x);
      slideW.setValue(width);
      leftFilletOpacity.setValue(targetFillet);
      readyRef.current = true;
      setSliderReady(true);
      return;
    }
    Animated.parallel([
      Animated.timing(slideX, {
        toValue: x,
        duration: 380,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(slideW, {
        toValue: width,
        duration: 380,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(leftFilletOpacity, {
        toValue: targetFillet,
        duration: 320,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();
  };

  useEffect(() => {
    const rect = tabRectsRef.current[activeKey];
    if (rect) {
      animateSlider(rect.x, rect.width, activeIdx > 0, !readyRef.current);
    }
  }, [activeKey, activeIdx]);

  useEffect(() => {
    if (prevIdxRef.current === activeIdx) {
      prevChildrenRef.current = children;
      return;
    }
    const dir = activeIdx > prevIdxRef.current ? 1 : -1;
    const outgoing = prevChildrenRef.current;
    prevIdxRef.current = activeIdx;
    prevChildrenRef.current = children;

    setLeavingContent(outgoing);
    const travel = Math.max(260, sheetWidth);
    contentSlideX.setValue(-dir * travel);
    underOpacity.setValue(0.92);
    underScale.setValue(1);

    Animated.parallel([
      Animated.timing(contentSlideX, {
        toValue: 0,
        duration: 460,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(underOpacity, {
        toValue: 0,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(underScale, {
        toValue: 0.965,
        duration: 440,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setLeavingContent(null);
      }
    });
  }, [activeIdx, children, sheetWidth, contentSlideX, underOpacity, underScale]);

  const handleTabLayout = (key: string, idx: number, e: LayoutChangeEvent) => {
    const { x, width } = e.nativeEvent.layout;
    tabRectsRef.current[key] = { x, width };
    if (key === activeKey) {
      animateSlider(x, width, idx > 0, !readyRef.current);
    }
  };

  return (
    <View style={styles.section}>
      {/* Folder Tabs Row (+ optional right-side accessory like Timeline/Stack switch) */}
      <View style={styles.headerRow}>
        <View
          style={[
            styles.tabTrack,
            {
              backgroundColor: theme.isDark
                ? 'rgba(255, 255, 255, 0.13)'
                : 'rgba(255, 255, 255, 0.56)',
            },
          ]}
        >
          {sliderReady && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.slidingTabBg,
                {
                  backgroundColor: theme.card,
                  left: slideX,
                  width: slideW,
                },
              ]}
            >
              <Animated.View
                pointerEvents="none"
                style={[styles.filletLeft, { opacity: leftFilletOpacity }]}
              >
                <Svg width={16} height={16} viewBox="0 0 16 16">
                  <Path
                    d="M16 0 A16 16 0 0 1 0 16 L16 16 Z"
                    fill={theme.card}
                  />
                </Svg>
              </Animated.View>
              <View pointerEvents="none" style={styles.filletRight}>
                <Svg width={16} height={16} viewBox="0 0 16 16">
                  <Path
                    d="M0 0 A16 16 0 0 0 16 16 L0 16 Z"
                    fill={theme.card}
                  />
                </Svg>
              </View>
            </Animated.View>
          )}
          {tabs.map((tabItem, idx) => {
            const active = tabItem.key === activeKey;
            return (
              <Pressable
                key={tabItem.key}
                onLayout={(e) => handleTabLayout(tabItem.key, idx, e)}
                onPress={() => onChange(tabItem.key)}
                style={({ pressed }) => [
                  styles.tab,
                  tabs.length >= 3 ? styles.tabCompact : styles.tabRoomy,
                  WEB_EASE_TRANSITION,
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                  {
                    backgroundColor: !sliderReady && active ? theme.card : 'transparent',
                    zIndex: 3,
                    opacity: pressed && !active ? 0.78 : 1,
                  },
                ]}
              >
                {!sliderReady && active && idx > 0 && (
                  <View pointerEvents="none" style={styles.filletLeft}>
                    <Svg width={16} height={16} viewBox="0 0 16 16">
                      <Path
                        d="M16 0 A16 16 0 0 1 0 16 L16 16 Z"
                        fill={theme.card}
                      />
                    </Svg>
                  </View>
                )}
                {tabItem.icon}
                <Text
                  numberOfLines={1}
                  style={[
                    styles.tabText,
                    {
                      color: active ? theme.ink : theme.textSecondary,
                      fontFamily: active ? FONTS.bold : FONTS.medium,
                    },
                  ]}
                >
                  {tabItem.label}
                </Text>
                {!sliderReady && active && (
                  <View pointerEvents="none" style={styles.filletRight}>
                    <Svg width={16} height={16} viewBox="0 0 16 16">
                      <Path
                        d="M0 0 A16 16 0 0 0 16 16 L0 16 Z"
                        fill={theme.card}
                      />
                    </Svg>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>

        {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
      </View>

      {/* Connected Borderless White Sheet (Hybrid M3 Surface) */}
      <Surface
        elevation={theme.isDark || theme.isGlass ? 0 : 1}
        mode="flat"
        onLayout={(e) => {
          const w = Math.round(e.nativeEvent.layout.width);
          if (w > 0 && w !== sheetWidth) setSheetWidth(w);
        }}
        style={[
          styles.sheet,
          leavingContent !== null && styles.sheetClipping,
          { backgroundColor: theme.card },
          Platform.OS === 'web'
            ? ({
                boxShadow: theme.isDark
                  ? '0 10px 26px rgba(0, 0, 0, 0.35)'
                  : '0 10px 26px rgba(28, 25, 23, 0.045)',
              } as object)
            : styles.sheetShadowNative,
          glassCard,
        ]}
      >
        <View style={styles.sheetLayerHost}>
          {leavingContent !== null && (
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                styles.sheetUnderlay,
                {
                  opacity: underOpacity,
                  transform: [{ scale: underScale }],
                },
              ]}
            >
              {leavingContent}
            </Animated.View>
          )}
          <Animated.View
            style={[
              styles.sheetOverlay,
              {
                backgroundColor: theme.isGlass ? 'transparent' : theme.card,
                transform: [{ translateX: contentSlideX }],
              },
            ]}
          >
            {children}
          </Animated.View>
        </View>
      </Surface>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 2,
    marginHorizontal: -16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
    zIndex: 3,
  },
  tabTrack: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    flexShrink: 1,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    marginBottom: -1,
    position: 'relative',
  },
  slidingTabBg: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    zIndex: 2,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 13,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    position: 'relative',
  },
  tabRoomy: {
    paddingHorizontal: 18,
  },
  tabCompact: {
    paddingHorizontal: 14,
  },
  filletLeft: {
    position: 'absolute',
    left: -15.5,
    bottom: 0,
    width: 16,
    height: 16,
  },
  filletRight: {
    position: 'absolute',
    right: -15.5,
    bottom: 0,
    width: 16,
    height: 16,
  },
  tabText: {
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  rightSlot: {
    paddingBottom: 8,
    flexShrink: 0,
  },
  sheet: {
    borderTopLeftRadius: 0,
    borderTopRightRadius: 26,
    borderBottomLeftRadius: RADII.card,
    borderBottomRightRadius: RADII.card,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 22,
    zIndex: 1,
  },
  sheetClipping: {
    overflow: 'hidden',
  },
  sheetShadowNative: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 2,
  },
  sheetLayerHost: {
    position: 'relative',
  },
  sheetUnderlay: {
    zIndex: 1,
  },
  sheetOverlay: {
    zIndex: 2,
  },
});
