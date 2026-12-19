import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
} from 'lucide-react-native';
import { CommunityBlueprint, Language } from '../types/habit';
import {
  FONTS,
  getPastel,
  getPebbleShadowStyle,
  ThemePalette,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import {
  getDict,
  getFocusGoalLabel,
  getTimeOfDayLabel,
} from '../i18n/translations';
import { HabitIcon } from './HabitIcon';
import { KoraAvatar } from './KoraArtwork';

interface SwipeableBlueprintDeckProps {
  items: CommunityBlueprint[];
  adoptedIds: Set<string>;
  activeMatchKeys: Set<string>;
  theme: ThemePalette;
  language: Language;
  onCloneBlueprint: (bp: CommunityBlueprint) => void;
}

const SWIPE_THRESHOLD = 88;

export const SwipeableBlueprintDeck: React.FC<SwipeableBlueprintDeckProps> = ({
  items,
  adoptedIds,
  activeMatchKeys,
  theme,
  language,
  onCloneBlueprint,
}) => {
  const dict = getDict(language);
  const [cursor, setCursor] = useState(0);
  const pan = useRef(new Animated.ValueXY()).current;
  const animatingRef = useRef(false);

  useEffect(() => {
    if (items.length === 0) {
      setCursor(0);
    } else if (cursor >= items.length) {
      setCursor(0);
    }
  }, [items.length, cursor]);

  const currentIdx = items.length > 0 ? cursor % items.length : 0;
  const frontItem = items[currentIdx];
  const backItem1 = items.length > 1 ? items[(currentIdx + 1) % items.length] : undefined;
  const backItem2 = items.length > 2 ? items[(currentIdx + 2) % items.length] : undefined;

  const isItemAdopted = (bp: CommunityBlueprint) => {
    const key = bp.name.trim().toLowerCase().replace(/\s+/g, ' ');
    return adoptedIds.has(bp.id) || activeMatchKeys.has(key);
  };

  const latestRef = useRef({
    frontItem,
    itemsLength: items.length,
    onCloneBlueprint,
    alreadyAdopted: frontItem ? isItemAdopted(frontItem) : false,
  });
  latestRef.current = {
    frontItem,
    itemsLength: items.length,
    onCloneBlueprint,
    alreadyAdopted: frontItem ? isItemAdopted(frontItem) : false,
  };

  const cycleNext = () => {
    const len = latestRef.current.itemsLength;
    if (len <= 1) return;
    setCursor((c) => (c + 1) % len);
  };

  const cyclePrev = () => {
    const len = latestRef.current.itemsLength;
    if (len <= 1) return;
    setCursor((c) => (c - 1 + len) % len);
  };

  const cycleNextWithSlide = () => {
    const len = latestRef.current.itemsLength;
    if (len <= 1 || animatingRef.current) return;
    animatingRef.current = true;
    Animated.timing(pan, {
      toValue: { x: -42, y: 0 },
      duration: 110,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      cycleNext();
      pan.setValue({ x: 42, y: 0 });
      Animated.timing(pan, {
        toValue: { x: 0, y: 0 },
        duration: 180,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      }).start(() => {
        animatingRef.current = false;
      });
    });
  };

  const cyclePrevWithSlide = () => {
    const len = latestRef.current.itemsLength;
    if (len <= 1 || animatingRef.current) return;
    animatingRef.current = true;
    Animated.timing(pan, {
      toValue: { x: 42, y: 0 },
      duration: 110,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      cyclePrev();
      pan.setValue({ x: -42, y: 0 });
      Animated.timing(pan, {
        toValue: { x: 0, y: 0 },
        duration: 180,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      }).start(() => {
        animatingRef.current = false;
      });
    });
  };

  const triggerSwipeAction = (direction: 'left' | 'right') => {
    const ctx = latestRef.current;
    if (!ctx.frontItem || animatingRef.current) return;
    const item = ctx.frontItem;

    if (direction === 'right') {
      if (ctx.alreadyAdopted) {
        if (ctx.itemsLength <= 1) {
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: false,
            friction: 6,
            tension: 90,
          }).start();
          return;
        }
        animatingRef.current = true;
        Animated.timing(pan, {
          toValue: { x: 420, y: 24 },
          duration: 210,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }).start(() => {
          pan.setValue({ x: 0, y: 0 });
          animatingRef.current = false;
          cycleNext();
        });
        return;
      }

      animatingRef.current = true;
      Animated.timing(pan, {
        toValue: { x: 420, y: 24 },
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start(() => {
        pan.setValue({ x: 0, y: 0 });
        animatingRef.current = false;
        ctx.onCloneBlueprint(item);
      });
      return;
    }

    if (ctx.itemsLength <= 1) {
      Animated.spring(pan, {
        toValue: { x: 0, y: 0 },
        useNativeDriver: false,
        friction: 6,
        tension: 90,
      }).start();
      return;
    }

    animatingRef.current = true;
    Animated.timing(pan, {
      toValue: { x: -420, y: 20 },
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      pan.setValue({ x: 0, y: 0 });
      animatingRef.current = false;
      cycleNext();
    });
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          !animatingRef.current &&
          Math.abs(g.dx) > 10 &&
          Math.abs(g.dx) > Math.abs(g.dy) * 1.15,
        onPanResponderMove: (_, g) => {
          pan.setValue({ x: g.dx, y: g.dy * 0.16 });
        },
        onPanResponderRelease: (_, g) => {
          if (g.dx > SWIPE_THRESHOLD || g.vx > 0.65) {
            triggerSwipeAction('right');
          } else if (g.dx < -SWIPE_THRESHOLD || g.vx < -0.65) {
            triggerSwipeAction('left');
          } else {
            Animated.spring(pan, {
              toValue: { x: 0, y: 0 },
              useNativeDriver: false,
              friction: 6,
              tension: 90,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: false,
            friction: 6,
            tension: 90,
          }).start();
        },
      }),
    [pan]
  );

  if (!frontItem) return null;

  const rotate = pan.x.interpolate({
    inputRange: [-220, 0, 220],
    outputRange: ['-7deg', '0deg', '7deg'],
    extrapolate: 'clamp',
  });

  const rightStampOpacity = pan.x.interpolate({
    inputRange: [24, 96],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const leftStampOpacity = pan.x.interpolate({
    inputRange: [-96, -24],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const backScale1 = pan.x.interpolate({
    inputRange: [-160, 0, 160],
    outputRange: [1, 0.945, 1],
    extrapolate: 'clamp',
  });

  const backTranslateY1 = pan.x.interpolate({
    inputRange: [-160, 0, 160],
    outputRange: [0, -12, 0],
    extrapolate: 'clamp',
  });

  const pastel = getPastel(frontItem.color, theme.isDark);
  const backPastel1 = backItem1
    ? getPastel(backItem1.color, theme.isDark)
    : undefined;
  const alreadyAdopted = isItemAdopted(frontItem);
  const freqText =
    frontItem.days.length === 7
      ? dict.everyDay
      : dict.daysPerWk(frontItem.days.length);
  const modeLabel =
    frontItem.type === 'counter'
      ? `${frontItem.target} ${frontItem.unit}`
      : dict.simpleCheckin;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.deckStage,
          { paddingTop: backItem2 ? 26 : backItem1 ? 14 : 4 },
        ]}
      >
        {/* Back Card +2 */}
        {backItem2 && (
          <View
            pointerEvents="none"
            style={[
              styles.backCard,
              styles.backCard2,
              {
                backgroundColor: theme.isDark ? '#221E20' : '#E7DFD5',
              },
            ]}
          />
        )}

        {/* Back Card +1 */}
        {backItem1 && backPastel1 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.backCard,
              styles.backCard1,
              {
                backgroundColor: theme.isDark ? '#2D272A' : '#EFE9E0',
                transform: [
                  { scale: backScale1 },
                  { translateY: backTranslateY1 },
                ],
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[styles.backPeekTitle, { color: backPastel1.fg }]}
            >
              {backItem1.name}
            </Text>
          </Animated.View>
        )}

        {/* Front Hero Blueprint Card */}
        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.frontCard,
            Platform.OS === 'web' &&
              ({
                cursor: 'grab',
                touchAction: 'pan-y',
                userSelect: 'none',
              } as object),
            {
              backgroundColor: theme.isDark ? theme.surfaceSubtle : theme.card,
              borderWidth: 1,
              borderColor: theme.isDark
                ? 'rgba(255, 255, 255, 0.12)'
                : 'rgba(28, 25, 23, 0.085)',
              transform: [
                { translateX: pan.x },
                { translateY: pan.y },
                { rotate },
              ],
            },
            getPebbleShadowStyle(theme),
          ]}
        >
          {/* Swipe Right Stamp */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.dragStamp,
              styles.dragStampLeft,
              {
                backgroundColor: alreadyAdopted ? '#22C55E' : theme.brand,
                opacity: rightStampOpacity,
              },
            ]}
          >
            <Text style={styles.dragStampText}>
              {alreadyAdopted ? `✓ ${dict.discoverAdoptedBadge}` : dict.discoverStackApply}
            </Text>
          </Animated.View>

          {/* Swipe Left Stamp */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.dragStamp,
              styles.dragStampRight,
              {
                backgroundColor: theme.ink,
                opacity: leftStampOpacity,
              },
            ]}
          >
            <Text
              style={[
                styles.dragStampText,
                { color: theme.isDark ? '#1C1917' : '#FFFFFF' },
              ]}
            >
              {dict.stackSwipeLater}
            </Text>
          </Animated.View>

          {/* Author & Category Header */}
          <View style={styles.authorHeader}>
            <KoraAvatar
              size={34}
              avatarUrl={frontItem.authorAvatarUrl}
              name={frontItem.authorName}
              theme={theme}
            />
            <View style={{ flex: 1, gap: 1 }}>
              <Text
                numberOfLines={1}
                style={[styles.authorName, { color: theme.textPrimary }]}
              >
                {frontItem.authorName}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.authorMeta, { color: theme.textSecondary }]}
              >
                {getFocusGoalLabel(language, frontItem.category)} ·{' '}
                {dict.discoverAdoptions(frontItem.adoptionsCount)}
              </Text>
            </View>
          </View>

          {/* Center Habit Summary */}
          <View style={styles.centerBlock}>
            <View style={[styles.iconBox, { backgroundColor: pastel.bg }]}>
              <HabitIcon name={frontItem.icon} size={25} color={pastel.fg} />
            </View>
            <Text
              numberOfLines={2}
              style={[styles.habitTitle, { color: theme.textPrimary }]}
            >
              {frontItem.name}
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.habitMeta, { color: theme.textSecondary }]}
            >
              {getTimeOfDayLabel(language, frontItem.timeOfDay)} · {frontItem.time} ·{' '}
              {modeLabel} · {freqText}
            </Text>
            {Boolean(frontItem.note?.trim()) && (
              <Text
                numberOfLines={3}
                style={[styles.noteText, { color: theme.textSecondary }]}
              >
                “{frontItem.note.trim()}”
              </Text>
            )}
          </View>

          {/* Bottom Controls: ← | Apply | → */}
          <View style={styles.controlsRow}>
            <Pressable
              disabled={items.length <= 1}
              onPress={cyclePrevWithSlide}
              style={({ pressed }) => [
                styles.navOrbBtn,
                WEB_EASE_TRANSITION,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                {
                  backgroundColor: theme.isDark ? theme.card : theme.surfaceSubtle,
                  opacity: items.length <= 1 ? 0.35 : pressed ? 0.72 : 1,
                },
              ]}
            >
              <ArrowLeft size={18} color={theme.ink} strokeWidth={2.3} />
            </Pressable>

            <Pressable
              onPress={() => onCloneBlueprint(frontItem)}
              style={({ pressed }) => [
                styles.centerActionWrap,
                WEB_EASE_TRANSITION,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                { transform: [{ scale: pressed ? 0.96 : 1 }] },
              ]}
            >
              {alreadyAdopted ? (
                <View
                  style={[
                    styles.centerActionPill,
                    { backgroundColor: '#22C55E' },
                  ]}
                >
                  <Check size={16} color="#FFFFFF" strokeWidth={2.8} />
                  <Text style={styles.centerActionTextLight}>
                    {dict.discoverAdoptedBadge}
                  </Text>
                </View>
              ) : (
                <LinearGradient
                  colors={theme.brandGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.centerActionPill}
                >
                  <Plus size={16} color="#FFFFFF" strokeWidth={2.8} />
                  <Text style={styles.centerActionTextLight}>
                    {dict.discoverAdoptBtn}
                  </Text>
                </LinearGradient>
              )}
            </Pressable>

            <Pressable
              disabled={items.length <= 1}
              onPress={cycleNextWithSlide}
              style={({ pressed }) => [
                styles.navOrbBtn,
                WEB_EASE_TRANSITION,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                {
                  backgroundColor: theme.isDark ? theme.card : theme.surfaceSubtle,
                  opacity: items.length <= 1 ? 0.35 : pressed ? 0.72 : 1,
                },
              ]}
            >
              <ArrowRight size={18} color={theme.ink} strokeWidth={2.3} />
            </Pressable>
          </View>
        </Animated.View>
      </View>

      <View style={styles.footerRow}>
        <Text style={[styles.counterFooterText, { color: theme.textSecondary }]}>
          {currentIdx + 1}/{items.length} · {dict.discoverStackHint}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: 4,
    paddingBottom: 6,
    gap: 12,
  },
  deckStage: {
    position: 'relative',
    alignItems: 'center',
  },
  backCard: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: 22,
    height: 60,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  backCard2: {
    left: 24,
    right: 24,
    top: 4,
    zIndex: 0,
  },
  backCard1: {
    zIndex: 1,
  },
  backPeekTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    opacity: 0.75,
  },
  frontCard: {
    width: '100%',
    borderRadius: 28,
    padding: 16,
    gap: 14,
    zIndex: 2,
    position: 'relative',
    overflow: 'hidden',
  },
  dragStamp: {
    position: 'absolute',
    top: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    zIndex: 10,
  },
  dragStampLeft: {
    left: 16,
  },
  dragStampRight: {
    right: 16,
  },
  dragStampText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
  authorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  authorName: {
    fontFamily: FONTS.semiBold,
    fontSize: 13.5,
  },
  authorMeta: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
  },
  centerBlock: {
    alignItems: 'center',
    paddingVertical: 6,
    gap: 8,
  },
  iconBox: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitTitle: {
    fontFamily: FONTS.bold,
    fontSize: 19,
    textAlign: 'center',
    lineHeight: 25,
  },
  habitMeta: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    textAlign: 'center',
  },
  noteText: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    paddingHorizontal: 6,
    marginTop: 2,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 2,
  },
  navOrbBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerActionWrap: {
    flex: 1,
  },
  centerActionPill: {
    height: 44,
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
  },
  centerActionTextLight: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  footerRow: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  counterFooterText: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
