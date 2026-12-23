import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Plus } from 'lucide-react-native';
import { FONTS, ThemePalette, WEB_EASE_TRANSITION } from '../theme/tokens';
import { KoraAvatar } from './KoraArtwork';

export type BottomNavTabKey = 'today' | 'habits' | 'discover' | 'account';

export interface BottomNavItem {
  key: BottomNavTabKey;
  label: string;
  Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }> | null;
}

interface KoraBottomNavProps {
  activeTab: BottomNavTabKey;
  items: readonly BottomNavItem[];
  onSelectTab: (key: BottomNavTabKey) => void;
  onPressAdd: () => void;
  addLabel: string;
  theme: ThemePalette;
  avatarUrl?: string;
  userName: string;
  bottomPadding: number;
  isWide: boolean;
  webGlassStyle?: ViewStyle | object;
  webFabShadow?: ViewStyle | object;
}

const ROW_PAD_X = 8;
const TAB_HEIGHT = 44;
const PILL_TOP = 8;
const SMOOTH_BEZIER = 'cubic-bezier(0.22, 1, 0.36, 1)';
const DURATION_MS = 360;
const WEB_OUTLINE_NONE = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;

interface SlotGeometry {
  idleW: number;
  activeW: number;
  gap: number;
  pillX: number;
  slots: Array<{ x: number; w: number }>;
}

function computeDockGeometry(
  dockWidth: number,
  itemCount: number,
  activeIndex: number
): SlotGeometry | null {
  if (dockWidth <= 0 || itemCount <= 0) return null;
  const innerW = Math.max(0, dockWidth - ROW_PAD_X * 2);
  const idleCount = Math.max(1, itemCount - 1);
  const idleW = Math.min(44, Math.max(36, Math.floor((innerW - 100) / idleCount)));
  const minGap = 4;
  const maxActiveW = Math.max(92, innerW - idleCount * idleW - idleCount * minGap);
  const activeW = Math.min(138, maxActiveW);
  const remaining = Math.max(0, innerW - activeW - idleCount * idleW);
  const gap = remaining / idleCount;

  const slots: Array<{ x: number; w: number }> = [];
  let cursor = ROW_PAD_X;
  for (let i = 0; i < itemCount; i++) {
    const w = i === activeIndex ? activeW : idleW;
    slots.push({ x: cursor, w });
    cursor += w + gap;
  }

  return {
    idleW,
    activeW,
    gap,
    pillX: slots[activeIndex]?.x ?? ROW_PAD_X,
    slots,
  };
}

export const KoraBottomNav: React.FC<KoraBottomNavProps> = React.memo(({
  activeTab,
  items,
  onSelectTab,
  onPressAdd,
  addLabel,
  theme,
  avatarUrl,
  userName,
  bottomPadding,
  isWide,
  webGlassStyle,
  webFabShadow,
}) => {
  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.key === activeTab)
  );

  const [dockWidth, setDockWidth] = useState(0);
  const [transitionsEnabled, setTransitionsEnabled] = useState(false);

  // Native smooth animated values (used when Platform.OS !== 'web')
  const nativePillX = useRef(new Animated.Value(ROW_PAD_X)).current;
  const nativeProgress = useRef(
    items.map((_, idx) => new Animated.Value(idx === activeIndex ? 1 : 0))
  ).current;
  const nativeAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const nativeReadyRef = useRef(false);

  const geometry = useMemo(
    () => computeDockGeometry(dockWidth, items.length, activeIndex),
    [dockWidth, items.length, activeIndex]
  );

  // Enable CSS transitions only after the first layout paint so initial mount never slides in from x=0
  useEffect(() => {
    if (dockWidth <= 0 || transitionsEnabled) return;
    if (Platform.OS === 'web' && typeof requestAnimationFrame === 'function') {
      const id = requestAnimationFrame(() => {
        setTransitionsEnabled(true);
      });
      return () => cancelAnimationFrame(id);
    }
    setTransitionsEnabled(true);
  }, [dockWidth, transitionsEnabled]);

  // Synchronized native animation (GPU-composited translateX for pill + clean progress for each slot)
  useEffect(() => {
    if (Platform.OS === 'web' || !geometry) return;

    if (!nativeReadyRef.current) {
      nativePillX.setValue(geometry.pillX);
      nativeProgress.forEach((val, idx) => val.setValue(idx === activeIndex ? 1 : 0));
      nativeReadyRef.current = true;
      return;
    }

    nativeAnimRef.current?.stop();
    const anim = Animated.parallel([
      Animated.timing(nativePillX, {
        toValue: geometry.pillX,
        duration: DURATION_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      ...nativeProgress.map((val, idx) =>
        Animated.timing(val, {
          toValue: idx === activeIndex ? 1 : 0,
          duration: DURATION_MS,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        })
      ),
    ]);
    nativeAnimRef.current = anim;
    anim.start();
  }, [activeIndex, geometry, nativePillX, nativeProgress]);

  const handleRowLayout = (e: LayoutChangeEvent) => {
    const nextW = Math.round(e.nativeEvent.layout.width);
    if (nextW > 0 && nextW !== dockWidth) {
      setDockWidth(nextW);
    }
  };

  const webPillTransition =
    Platform.OS === 'web' && transitionsEnabled
      ? ({
          transitionProperty: 'transform, width',
          transitionDuration: `${DURATION_MS}ms`,
          transitionTimingFunction: SMOOTH_BEZIER,
          willChange: 'transform',
        } as ViewStyle)
      : undefined;

  const webSlotTransition =
    Platform.OS === 'web' && transitionsEnabled
      ? ({
          transitionProperty: 'transform, width, background-color',
          transitionDuration: `${DURATION_MS}ms`,
          transitionTimingFunction: SMOOTH_BEZIER,
          willChange: 'transform, width',
        } as ViewStyle)
      : undefined;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.navOuter,
        isWide && styles.navOuterWide,
        { paddingBottom: Math.max(bottomPadding, 14) },
      ]}
    >
      <View style={styles.splitDockRow} pointerEvents="box-none">
        {/* Left Floating Charcoal Dock (4 Tabs, Smooth Constant-Width Ivory Pill) */}
        <View style={styles.navDockWrap}>
          <View
            pointerEvents="none"
            style={[
              styles.navPillBg,
              { backgroundColor: theme.navBg },
              Platform.OS !== 'web' && styles.navPillShadowNative,
              webGlassStyle,
            ]}
          />

          <View style={styles.navRow} onLayout={handleRowLayout}>
            {/* GPU-composited sliding white pill (constant width across all tabs!) */}
            {geometry &&
              (Platform.OS === 'web' ? (
                <View
                  pointerEvents="none"
                  style={[
                    styles.navSlidingPill,
                    {
                      width: geometry.activeW,
                      backgroundColor: '#FFFFFF',
                      transform: [{ translateX: geometry.pillX }],
                    },
                    webPillTransition,
                  ]}
                />
              ) : (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.navSlidingPill,
                    {
                      width: geometry.activeW,
                      backgroundColor: '#FFFFFF',
                      transform: [{ translateX: nativePillX }],
                    },
                  ]}
                />
              ))}

            {/* 4 Persistent Tab Buttons (zero unmount/remount, synchronized glide) */}
            {items.map((item, index) => {
              const isActive = item.key === activeTab;
              const slot = geometry?.slots[index];
              const progressVal = nativeProgress[index];

              const iconColor = isActive ? theme.brand : 'rgba(255, 255, 255, 0.72)';
              const iconNode = item.Icon ? (
                <item.Icon
                  size={18}
                  color={iconColor}
                  strokeWidth={isActive ? 2.25 : 1.95}
                />
              ) : (
                <KoraAvatar
                  size={20}
                  avatarUrl={avatarUrl}
                  name={userName}
                  theme={theme}
                  borderColor={isActive ? theme.brand : 'rgba(255, 255, 255, 0.3)'}
                  borderWidth={isActive ? 1.5 : 1.2}
                />
              );

              if (Platform.OS === 'web') {
                const webLabelStyle: ViewStyle = {
                  overflow: 'hidden',
                  maxWidth: isActive ? 92 : 0,
                  marginLeft: isActive ? 6 : 0,
                  opacity: isActive ? 1 : 0,
                  transform: [{ translateX: isActive ? 0 : 4 }],
                  ...(transitionsEnabled
                    ? ({
                        transitionProperty: 'max-width, margin-left, opacity, transform',
                        transitionDuration: isActive
                          ? `${DURATION_MS}ms, ${DURATION_MS}ms, 230ms, 280ms`
                          : `${DURATION_MS}ms, ${DURATION_MS}ms, 120ms, 160ms`,
                        transitionDelay: isActive ? '0ms, 0ms, 85ms, 70ms' : '0ms, 0ms, 0ms, 0ms',
                        transitionTimingFunction: SMOOTH_BEZIER,
                      } as ViewStyle)
                    : {}),
                };

                const webIconScaleStyle: ViewStyle = {
                  transform: [{ scale: isActive ? 1 : 0.96 }],
                  ...(transitionsEnabled
                    ? ({
                        transitionProperty: 'transform',
                        transitionDuration: '240ms',
                        transitionTimingFunction: SMOOTH_BEZIER,
                      } as ViewStyle)
                    : {}),
                };

                return (
                  <Pressable
                    key={item.key}
                    onPress={() => onSelectTab(item.key)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: isActive }}
                    accessibilityLabel={item.label}
                    style={(statePress) => {
                      const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
                      return [
                        slot ? styles.navSlotAbsolute : styles.navSlotFallback,
                        slot && {
                          width: slot.w,
                          transform: [{ translateX: slot.x }],
                        },
                        !slot && isActive && { backgroundColor: '#FFFFFF', paddingHorizontal: 12 },
                        !isActive &&
                          (statePress.pressed || hovered) && {
                            backgroundColor: 'rgba(255,255,255,0.10)',
                          },
                        webSlotTransition,
                        WEB_OUTLINE_NONE,
                      ];
                    }}
                  >
                    {({ pressed }) => (
                      <View
                        style={[
                          styles.navSlotContent,
                          {
                            transform: [{ scale: pressed ? 0.94 : 1 }],
                            ...(transitionsEnabled
                              ? ({
                                  transitionProperty: 'transform',
                                  transitionDuration: '140ms',
                                  transitionTimingFunction: SMOOTH_BEZIER,
                                } as ViewStyle)
                              : {}),
                          },
                        ]}
                      >
                        <View style={webIconScaleStyle}>{iconNode}</View>
                        <View style={[webLabelStyle, styles.labelClipWrap]}>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.navPillActiveLabel,
                              { color: '#1C1917' },
                            ]}
                          >
                            {item.label}
                          </Text>
                        </View>
                      </View>
                    )}
                  </Pressable>
                );
              }

              // Native iOS / Android synchronized slot
              const animatedWidth =
                geometry && progressVal
                  ? progressVal.interpolate({
                      inputRange: [0, 1],
                      outputRange: [geometry.idleW, geometry.activeW],
                    })
                  : isActive
                  ? 124
                  : 44;
              const labelMaxWidth = progressVal
                ? progressVal.interpolate({
                    inputRange: [0, 0.35, 1],
                    outputRange: [0, 0, 92],
                  })
                : isActive
                ? 92
                : 0;
              const labelOpacity = progressVal
                ? progressVal.interpolate({
                    inputRange: [0, 0.45, 1],
                    outputRange: [0, 0, 1],
                  })
                : isActive
                ? 1
                : 0;
              const labelMarginLeft = progressVal
                ? progressVal.interpolate({
                    inputRange: [0, 0.35, 1],
                    outputRange: [0, 0, 6],
                  })
                : isActive
                ? 6
                : 0;

              return (
                <Animated.View
                  key={item.key}
                  style={[
                    styles.navSlotNativeWrap,
                    { width: animatedWidth },
                  ]}
                >
                  <Pressable
                    onPress={() => onSelectTab(item.key)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: isActive }}
                    accessibilityLabel={item.label}
                    style={({ pressed }) => [
                      styles.navSlotNativeBtn,
                      !isActive && pressed && { backgroundColor: 'rgba(255,255,255,0.10)' },
                      { transform: [{ scale: pressed ? 0.96 : 1 }] },
                    ]}
                  >
                    {iconNode}
                    <Animated.View
                      style={{
                        overflow: 'hidden',
                        maxWidth: labelMaxWidth,
                        opacity: labelOpacity,
                        marginLeft: labelMarginLeft,
                      }}
                    >
                      <Text
                        numberOfLines={1}
                        style={[styles.navPillActiveLabel, { color: '#1C1917' }]}
                      >
                        {item.label}
                      </Text>
                    </Animated.View>
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>
        </View>

        {/* Right Detached Tactile Coral Orb (+) */}
        <Pressable
          onPress={onPressAdd}
          accessibilityLabel={addLabel}
          style={({ pressed }) => [
            styles.fabOuterOrb,
            WEB_EASE_TRANSITION,
            WEB_OUTLINE_NONE,
            {
              transform: [{ scale: pressed ? 0.92 : 1 }],
            },
            Platform.OS !== 'web' && styles.fabShadowNative,
            webFabShadow,
          ]}
        >
          <LinearGradient
            colors={theme.brandGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.fabGradient}
          >
            <Plus size={24} color="#FFFFFF" strokeWidth={2.6} />
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  navOuter: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 0,
  },
  navOuterWide: {
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
    left: undefined,
    right: undefined,
  },
  splitDockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  navDockWrap: {
    flex: 1,
    position: 'relative',
    height: 60,
    justifyContent: 'center',
  },
  navPillBg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 999,
    overflow: 'hidden',
  },
  navPillShadowNative: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ROW_PAD_X,
    height: 60,
    position: 'relative',
  },
  navSlidingPill: {
    position: 'absolute',
    top: PILL_TOP,
    left: 0,
    height: TAB_HEIGHT,
    borderRadius: 22,
    zIndex: 1,
  },
  navSlotAbsolute: {
    position: 'absolute',
    top: PILL_TOP,
    left: 0,
    height: TAB_HEIGHT,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    zIndex: 2,
  },
  navSlotFallback: {
    height: TAB_HEIGHT,
    minWidth: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  navSlotContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  navSlotNativeWrap: {
    height: TAB_HEIGHT,
    borderRadius: 22,
    overflow: 'hidden',
    zIndex: 2,
  },
  navSlotNativeBtn: {
    flex: 1,
    height: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderRadius: 22,
  },
  labelClipWrap: {
    flexShrink: 1,
    justifyContent: 'center',
  },
  navPillActiveLabel: {
    color: '#1C1917',
    fontFamily: FONTS.bold,
    fontSize: 12,
    letterSpacing: -0.1,
  },
  fabOuterOrb: {
    width: 58,
    height: 58,
    borderRadius: 29,
    overflow: 'hidden',
  },
  fabShadowNative: {
    shadowColor: '#EA580C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.34,
    shadowRadius: 16,
    elevation: 10,
  },
  fabGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
