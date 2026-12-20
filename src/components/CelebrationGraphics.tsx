import React, { useEffect, useId, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { Habit } from '../types/habit';
import { FONTS, getPastel } from '../theme/tokens';
import { HabitIcon } from './HabitIcon';

export type MilestoneTone = 'coral' | 'gold' | 'emerald' | 'violet';

const TONE_PALETTE: Record<
  MilestoneTone,
  {
    rimLight: string;
    rimMid: string;
    rimDark: string;
    faceTop: string;
    faceBottom: string;
    ear: string;
    star: string;
    subText: string;
  }
> = {
  gold: {
    rimLight: '#FEF08A',
    rimMid: '#F59E0B',
    rimDark: '#B45309',
    faceTop: '#FB923C',
    faceBottom: '#C2410C',
    ear: '#EA580C',
    star: '#FEF08A',
    subText: '#FEF3C7',
  },
  coral: {
    rimLight: '#FDBA74',
    rimMid: '#EA580C',
    rimDark: '#9A3412',
    faceTop: '#FB7185',
    faceBottom: '#E11D48',
    ear: '#BE123C',
    star: '#FFE4E6',
    subText: '#FFE4E6',
  },
  emerald: {
    rimLight: '#A7F3D0',
    rimMid: '#10B981',
    rimDark: '#047857',
    faceTop: '#34D399',
    faceBottom: '#0F766E',
    ear: '#065F46',
    star: '#ECFDF5',
    subText: '#D1FAE5',
  },
  violet: {
    rimLight: '#DDD6FE',
    rimMid: '#8B5CF6',
    rimDark: '#5B21B6',
    faceTop: '#A78BFA',
    faceBottom: '#6D28D9',
    ear: '#4C1D95',
    star: '#F5F3FF',
    subText: '#EDE9FE',
  },
};

export const HabitCompleteGraphic: React.FC<{
  habit: Habit;
  isDark: boolean;
  size?: number;
}> = ({ habit, isDark, size = 116 }) => {
  const rawUid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const pastel = getPastel(habit.color, isDark);
  const pulse = useRef(new Animated.Value(0)).current;
  const checkPop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    checkPop.setValue(0);
    Animated.spring(checkPop, {
      toValue: 1,
      damping: 12,
      stiffness: 220,
      useNativeDriver: true,
    }).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1250,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1250,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [habit.id, habit.icon, habit.color, pulse, checkPop]);

  const haloScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.07] });
  const checkScale = checkPop.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] });
  const haloId = `hcHalo_${rawUid}`;
  const checkId = `hcCheck_${rawUid}`;

  return (
    <View style={[styles.stageBox, { width: size, height: size }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.centered,
          { transform: [{ scale: haloScale }] },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 116 116" fill="none">
          <Defs>
            <RadialGradient id={haloId} cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={pastel.fg} stopOpacity={0.3} />
              <Stop offset="100%" stopColor={pastel.fg} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={58} cy={58} r={54} fill={`url(#${haloId})`} />
          <Circle
            cx={58}
            cy={58}
            r={49}
            stroke={pastel.fg}
            strokeOpacity={0.35}
            strokeWidth={2}
            strokeDasharray="4 7"
          />
          <Circle cx={17} cy={30} r={3.5} fill="#F59E0B" />
          <Circle cx={99} cy={28} r={3} fill={pastel.fg} />
          <Circle cx={96} cy={88} r={3.5} fill="#10B981" />
          <Circle cx={20} cy={86} r={2.8} fill="#FB923C" />
        </Svg>
      </Animated.View>

      {/* Center Squircle using the user's configured habit icon & pastel */}
      <View
        style={[
          styles.habitSquircle,
          {
            backgroundColor: pastel.bg,
            borderColor: pastel.bgStrong,
          },
        ]}
      >
        <View style={styles.squircleGloss} />
        <HabitIcon name={habit.icon} size={34} color={pastel.fg} strokeWidth={2.2} />
      </View>

      {/* Corner Burst Check Orb */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.checkOrbWrap,
          { transform: [{ scale: checkScale }] },
        ]}
      >
        <Svg width={36} height={36} viewBox="0 0 36 36" fill="none">
          <Defs>
            <LinearGradient id={checkId} x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#34D399" />
              <Stop offset="100%" stopColor="#059669" />
            </LinearGradient>
          </Defs>
          <Circle cx={18} cy={18} r={15} fill={`url(#${checkId})`} stroke="#FFFFFF" strokeWidth={3.2} />
          <Path
            d="M12.5 18.2L16.3 22L24 14.2"
            stroke="#FFFFFF"
            strokeWidth={2.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </Animated.View>
    </View>
  );
};

export const StreakFlameGraphic: React.FC<{
  streakCount: number;
  size?: number;
}> = ({ streakCount, size = 132 }) => {
  const rawUid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const breathe = useRef(new Animated.Value(0)).current;
  const twinkle = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const flameLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breathe, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const twinkleLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(twinkle, {
          toValue: 1,
          duration: 1050,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(twinkle, {
          toValue: 0,
          duration: 1050,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    flameLoop.start();
    twinkleLoop.start();
    return () => {
      flameLoop.stop();
      twinkleLoop.stop();
    };
  }, [breathe, twinkle]);

  const flameScale = breathe.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1.05] });
  const glintOpacity = twinkle.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] });
  const glintScale = twinkle.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1.16] });

  const auraId = `sfAura_${rawUid}`;
  const arcId = `sfArc_${rawUid}`;
  const backId = `sfBack_${rawUid}`;
  const midId = `sfMid_${rawUid}`;
  const innerId = `sfInner_${rawUid}`;
  const pillId = `sfPill_${rawUid}`;

  return (
    <View style={[styles.stageBox, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 132 128" fill="none">
        <Defs>
          <RadialGradient id={auraId} cx="50%" cy="48%" r="50%">
            <Stop offset="0%" stopColor="#F59E0B" stopOpacity={0.34} />
            <Stop offset="65%" stopColor="#EA580C" stopOpacity={0.1} />
            <Stop offset="100%" stopColor="#EA580C" stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id={arcId} x1="20" y1="16" x2="112" y2="108" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#FBBF24" />
            <Stop offset="55%" stopColor="#F97316" />
            <Stop offset="100%" stopColor="#DC2626" />
          </LinearGradient>
          <LinearGradient id={pillId} x1="48" y1="84" x2="84" y2="116" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#292524" />
            <Stop offset="100%" stopColor="#0C0A09" />
          </LinearGradient>
        </Defs>

        <Circle cx={66} cy={60} r={56} fill={`url(#${auraId})`} />
        <Circle cx={66} cy={60} r={46} stroke="#FEF3C7" strokeWidth={6} />
        <Circle
          cx={66}
          cy={60}
          r={46}
          stroke="#FDE68A"
          strokeOpacity={0.55}
          strokeWidth={1.5}
          strokeDasharray="2 6"
        />
        <Path
          d="M66 14 A46 46 0 1 1 26.5 83.5"
          stroke={`url(#${arcId})`}
          strokeWidth={6.5}
          strokeLinecap="round"
        />
        <Circle cx={26.5} cy={83.5} r={4.5} fill="#FDE047" stroke="#EA580C" strokeWidth={2} />
      </Svg>

      {/* Animated Sculpted 3-Layer Flame */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { transform: [{ scale: flameScale }] },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 132 128" fill="none">
          <Defs>
            <LinearGradient id={backId} x1="66" y1="18" x2="66" y2="92" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#FB923C" />
              <Stop offset="55%" stopColor="#EA580C" />
              <Stop offset="100%" stopColor="#C2410C" />
            </LinearGradient>
            <LinearGradient id={midId} x1="66" y1="34" x2="66" y2="88" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#FDE047" />
              <Stop offset="60%" stopColor="#FB923C" />
              <Stop offset="100%" stopColor="#EA580C" />
            </LinearGradient>
            <LinearGradient id={innerId} x1="66" y1="52" x2="66" y2="84" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#FFFBEB" />
              <Stop offset="100%" stopColor="#FDE68A" />
            </LinearGradient>
          </Defs>
          <Path
            d="M67.5 21C67.5 21 89 39.5 89 59.5C89 74.5 78.8 85 66 85C53.2 85 43 74.5 43 59.5C43 49.5 48 41 53.6 35.8C54.3 41.8 57.6 45 61 45.8C59 35.8 62.8 27 67.5 21Z"
            fill={`url(#${backId})`}
          />
          <Path
            d="M66.8 36C66.8 36 80 48.2 80 61.5C80 71.5 73.8 79 66 79C58.2 79 52 71.5 52 61.5C52 54.5 55.2 48.8 59.2 45.2C59.8 49 61.8 51.2 64.2 51.8C63.2 46 64.6 40.2 66.8 36Z"
            fill={`url(#${midId})`}
          />
          <Path
            d="M66 53C66 53 73.2 59.8 73.2 67.2C73.2 72.8 70 77 66 77C62 77 58.8 72.8 58.8 67.2C58.8 62.2 61.5 57 66 53Z"
            fill={`url(#${innerId})`}
          />
          <Path
            d="M49 56C49.5 51 51.5 46.8 54 43.8"
            stroke="#FFFBEB"
            strokeOpacity={0.55}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>

      {/* Beveled Counter Pill & Twinkling Glints */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { opacity: glintOpacity, transform: [{ scale: glintScale }] },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 132 128" fill="none">
          <Path d="M22 30L24.5 35.5L30 38L24.5 40.5L22 46L19.5 40.5L14 38L19.5 35.5Z" fill="#FBBF24" />
          <Path d="M110 38L111.8 42.2L116 44L111.8 45.8L110 50L108.2 45.8L104 44L108.2 42.2Z" fill="#FB923C" />
          <Circle cx={104} cy={84} r={2.8} fill="#F59E0B" />
        </Svg>
      </Animated.View>

      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width={size} height={size} viewBox="0 0 132 128" fill="none">
          <Rect x={44} y={84} width={44} height={28} rx={14} fill={`url(#${pillId})`} stroke="#FFFFFF" strokeWidth={3} />
          <Rect x={46} y={86} width={40} height={24} rx={12} stroke="#FCD34D" strokeOpacity={0.45} strokeWidth={1} />
          <SvgText
            x={66}
            y={103}
            textAnchor="middle"
            fill="#FEF3C7"
            fontSize={14}
            fontWeight="800"
            fontFamily={FONTS.extraBold}
          >
            {String(streakCount)}
          </SvgText>
        </Svg>
      </View>
    </View>
  );
};

export const FullDaySunburstGraphic: React.FC<{ size?: number }> = ({ size = 132 }) => {
  const rawUid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 24000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const auraId = `fdAura_${rawUid}`;
  const coinId = `fdCoin_${rawUid}`;
  const rimId = `fdRim_${rawUid}`;
  const leafLId = `fdLeafL_${rawUid}`;
  const leafRId = `fdLeafR_${rawUid}`;

  return (
    <View style={[styles.stageBox, { width: size, height: size }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { transform: [{ rotate }] },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 132 126" fill="none">
          <Circle
            cx={66}
            cy={61}
            r={50}
            stroke="#FDBA74"
            strokeOpacity={0.85}
            strokeWidth={5.5}
            strokeDasharray="2.5 10.5"
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>

      <Svg width={size} height={size} viewBox="0 0 132 126" fill="none">
        <Defs>
          <RadialGradient id={auraId} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#FB923C" stopOpacity={0.34} />
            <Stop offset="70%" stopColor="#FBBF24" stopOpacity={0.12} />
            <Stop offset="100%" stopColor="#FBBF24" stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id={coinId} x1="36" y1="30" x2="96" y2="92" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#FB923C" />
            <Stop offset="55%" stopColor="#EA580C" />
            <Stop offset="100%" stopColor="#C2410C" />
          </LinearGradient>
          <LinearGradient id={rimId} x1="34" y1="28" x2="98" y2="94" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#FDE68A" />
            <Stop offset="50%" stopColor="#F59E0B" />
            <Stop offset="100%" stopColor="#D97706" />
          </LinearGradient>
          <LinearGradient id={leafLId} x1="18" y1="38" x2="48" y2="98" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#FDE047" />
            <Stop offset="100%" stopColor="#D97706" />
          </LinearGradient>
          <LinearGradient id={leafRId} x1="114" y1="38" x2="84" y2="98" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#FDE047" />
            <Stop offset="100%" stopColor="#D97706" />
          </LinearGradient>
        </Defs>

        <Circle cx={66} cy={61} r={54} fill={`url(#${auraId})`} />

        {/* Symmetric Multi-Leaf Golden Laurel Wreath */}
        <G fill={`url(#${leafLId})`}>
          <Path d="M29 44C21 47 18 54 22 60C27 57 31 51 29 44Z" />
          <Path d="M25 58C18 63 18 71 24 76C29 72 30 64 25 58Z" />
          <Path d="M29 73C24 80 26 88 34 91C38 85 36 77 29 73Z" />
          <Path d="M39 85C37 92 42 98 50 98C51 92 46 86 39 85Z" />
        </G>
        <G fill={`url(#${leafRId})`}>
          <Path d="M103 44C111 47 114 54 110 60C105 57 101 51 103 44Z" />
          <Path d="M107 58C114 63 114 71 108 76C103 72 102 64 107 58Z" />
          <Path d="M103 73C108 80 106 88 98 91C94 85 96 77 103 73Z" />
          <Path d="M93 85C95 92 90 98 82 98C81 92 86 86 93 85Z" />
        </G>

        {/* 3-Star Crown Crest */}
        <Path
          d="M66 13L69.2 19.5L76.4 20.5L71.2 25.5L72.4 32.6L66 29.2L59.6 32.6L60.8 25.5L55.6 20.5L62.8 19.5Z"
          fill="#F59E0B"
          stroke="#FFFFFF"
          strokeWidth={1.5}
        />
        <Circle cx={48} cy={24} r={3} fill="#FBBF24" />
        <Circle cx={84} cy={24} r={3} fill="#FBBF24" />

        {/* Glossy 3D Coin Medallion */}
        <Circle cx={66} cy={61} r={31} fill={`url(#${rimId})`} />
        <Circle cx={66} cy={61} r={27} fill={`url(#${coinId})`} />
        <Path
          d="M47 45C52 39 59 36 66 36C74 36 81 39.5 85 45"
          stroke="#FFFFFF"
          strokeOpacity={0.45}
          strokeWidth={2.6}
          strokeLinecap="round"
        />
        <Path
          d="M54.5 61.5L62.2 69.2L78.5 53"
          stroke="#FFFFFF"
          strokeWidth={4.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* 100% Ribbon Pill */}
        <Rect x={44} y={92} width={44} height={22} rx={11} fill="#1C1917" stroke="#FFFFFF" strokeWidth={2.5} />
        <SvgText
          x={66}
          y={107}
          textAnchor="middle"
          fill="#FDE68A"
          fontSize={12}
          fontWeight="800"
          fontFamily={FONTS.extraBold}
        >
          100%
        </SvgText>
      </Svg>
    </View>
  );
};

export const MilestoneShieldGraphic: React.FC<{
  valueLabel: string;
  unitLabel: string;
  tone?: MilestoneTone;
  unlocked: boolean;
  isDark?: boolean;
  size?: number;
}> = ({
  valueLabel,
  unitLabel,
  tone = 'gold',
  unlocked,
  isDark = false,
  size = 86,
}) => {
  const rawUid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const p = TONE_PALETTE[tone];
  const bevelId = `msBevel_${rawUid}`;
  const faceId = `msFace_${rawUid}`;

  const lockedRim = isDark ? '#3F3A36' : '#E7E0D8';
  const lockedFace = isDark ? '#272320' : '#F5F0EB';
  const lockedText = isDark ? '#78716C' : '#A8A29E';

  return (
    <Svg width={size} height={size} viewBox="0 0 110 110" fill="none">
      <Defs>
        <LinearGradient id={bevelId} x1="22" y1="12" x2="88" y2="96" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor={unlocked ? p.rimLight : lockedRim} />
          <Stop offset="48%" stopColor={unlocked ? p.rimMid : lockedRim} />
          <Stop offset="100%" stopColor={unlocked ? p.rimDark : lockedRim} />
        </LinearGradient>
        <LinearGradient id={faceId} x1="30" y1="18" x2="82" y2="88" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor={unlocked ? p.faceTop : lockedFace} />
          <Stop offset="100%" stopColor={unlocked ? p.faceBottom : lockedFace} />
        </LinearGradient>
      </Defs>

      {unlocked && (
        <>
          <Path d="M22 28L34 22V38L20 35L24 31.5Z" fill={p.ear} />
          <Path d="M88 28L76 22V38L90 35L86 31.5Z" fill={p.ear} />
        </>
      )}

      <Path
        d="M55 12L85 23V51C85 71 71.5 86 55 95C38.5 86 25 71 25 51V23L55 12Z"
        fill={`url(#${bevelId})`}
      />
      <Path
        d="M55 18L79 27V50.5C79 67.5 68 80 55 88C42 80 31 67.5 31 50.5V27L55 18Z"
        fill={`url(#${faceId})`}
      />

      {unlocked && (
        <Path
          d="M35 28L64 21L42 74C36 67 33 58 33 49V28Z"
          fill="#FFFFFF"
          fillOpacity={0.16}
        />
      )}

      <Path
        d="M55 21L75 28.5V50C75 64 66 75 55 82C44 75 35 64 35 50V28.5L55 21Z"
        stroke={unlocked ? p.rimLight : lockedRim}
        strokeOpacity={unlocked ? 0.6 : 0.7}
        strokeWidth={1.3}
        strokeDasharray="2.5 3"
      />

      <Path
        d="M55 25L57 29L61 29.6L58 32.5L58.7 36.5L55 34.6L51.3 36.5L52 32.5L49 29.6L53 29Z"
        fill={unlocked ? p.star : lockedText}
        fillOpacity={unlocked ? 1 : 0.45}
      />

      <SvgText
        x={55}
        y={61}
        textAnchor="middle"
        fill={unlocked ? '#FFFFFF' : lockedText}
        fontSize={valueLabel.length >= 4 ? 17 : 22}
        fontWeight="800"
        fontFamily={FONTS.extraBold}
      >
        {valueLabel}
      </SvgText>
      <SvgText
        x={55}
        y={75}
        textAnchor="middle"
        fill={unlocked ? p.subText : lockedText}
        fontSize={12}
        fontWeight="700"
        fontFamily={FONTS.bold}
      >
        {unitLabel}
      </SvgText>
    </Svg>
  );
};

const styles = StyleSheet.create({
  stageBox: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitSquircle: {
    width: 72,
    height: 72,
    borderRadius: 24,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  squircleGloss: {
    position: 'absolute',
    top: 4,
    left: 10,
    right: 10,
    height: 10,
    borderRadius: 99,
    backgroundColor: 'rgba(255, 255, 255, 0.48)',
  },
  checkOrbWrap: {
    position: 'absolute',
    right: 10,
    bottom: 10,
  },
});
