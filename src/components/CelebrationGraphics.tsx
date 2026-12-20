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
import { FONTS } from '../theme/tokens';

export type MilestoneTone = 'coral' | 'gold' | 'emerald' | 'violet';

export const HEX_TONE_PALETTE: Record<
  MilestoneTone,
  {
    rimLight: string;
    rimMid: string;
    rimDark: string;
    faceTop: string;
    faceBottom: string;
    washBg: string;
    washDark: string;
    accent: string;
  }
> = {
  gold: {
    rimLight: '#FEF08A',
    rimMid: '#F59E0B',
    rimDark: '#D97706',
    faceTop: '#FBBF24',
    faceBottom: '#EA580C',
    washBg: '#FEF3C7',
    washDark: 'rgba(245, 158, 11, 0.22)',
    accent: '#D97706',
  },
  coral: {
    rimLight: '#FBCFE8',
    rimMid: '#F43F5E',
    rimDark: '#E11D48',
    faceTop: '#FB7185',
    faceBottom: '#EA580C',
    washBg: '#FFE4E6',
    washDark: 'rgba(244, 63, 94, 0.22)',
    accent: '#E11D48',
  },
  emerald: {
    rimLight: '#A7F3D0',
    rimMid: '#10B981',
    rimDark: '#047857',
    faceTop: '#34D399',
    faceBottom: '#0D9488',
    washBg: '#D1FAE5',
    washDark: 'rgba(16, 185, 129, 0.22)',
    accent: '#059669',
  },
  violet: {
    rimLight: '#E9D5FF',
    rimMid: '#A855F7',
    rimDark: '#7E22CE',
    faceTop: '#C084FC',
    faceBottom: '#7C3AED',
    washBg: '#F3E8FF',
    washDark: 'rgba(168, 85, 247, 0.24)',
    accent: '#7C3AED',
  },
};

/**
 * Gold Medal on vibrant Hexagon + Diagonal Ribbons (Image 3 style)
 * Used for individual habit / slot completion celebrations.
 */
export const MedalCompleteGraphic: React.FC<{ size?: number }> = ({ size = 128 }) => {
  const rawUid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const popAnim = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    popAnim.setValue(0);
    Animated.spring(popAnim, {
      toValue: 1,
      damping: 12,
      stiffness: 200,
      useNativeDriver: true,
    }).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 1350,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1350,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [popAnim, floatAnim]);

  const hexId = `mcHex_${rawUid}`;
  const goldId = `mcGold_${rawUid}`;
  const rimId = `mcRim_${rawUid}`;
  const auraId = `mcAura_${rawUid}`;

  const floatY = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -4] });

  return (
    <Animated.View
      style={[
        styles.stageBox,
        {
          width: size,
          height: size,
          transform: [{ scale: popAnim }, { translateY: floatY }],
        },
      ]}
    >
      <Svg width={size} height={size} viewBox="0 0 132 132" fill="none">
        <Defs>
          <RadialGradient id={auraId} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#10B981" stopOpacity={0.22} />
            <Stop offset="100%" stopColor="#10B981" stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id={hexId} x1="28" y1="22" x2="104" y2="110" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#34D399" />
            <Stop offset="100%" stopColor="#10B981" />
          </LinearGradient>
          <LinearGradient id={rimId} x1="40" y1="42" x2="92" y2="96" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#FEF08A" />
            <Stop offset="100%" stopColor="#D97706" />
          </LinearGradient>
          <LinearGradient id={goldId} x1="44" y1="46" x2="88" y2="92" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#FDE047" />
            <Stop offset="55%" stopColor="#FBBF24" />
            <Stop offset="100%" stopColor="#F59E0B" />
          </LinearGradient>
        </Defs>

        <Circle cx={66} cy={66} r={58} fill={`url(#${auraId})`} />

        {/* Geometric Confetti Shapes around Medal */}
        <Circle cx={20} cy={38} r={3.5} fill="#F59E0B" />
        <Circle cx={112} cy={42} r={3} fill="#FB7185" />
        <Circle cx={22} cy={92} r={3} fill="#38BDF8" />
        <Circle cx={108} cy={96} r={3.5} fill="#10B981" />
        <Rect x={14} y={64} width={8} height={3.5} rx={1.8} fill="#A855F7" transform="rotate(-24 18 66)" />
        <Rect x={110} y={68} width={8} height={3.5} rx={1.8} fill="#F59E0B" transform="rotate(28 114 70)" />

        {/* Rounded Green Hexagon Backdrop */}
        <Path
          d="M60 22C63.7 19.9 68.3 19.9 72 22L101 38.7C104.7 40.9 107 44.8 107 49.1V82.9C107 87.2 104.7 91.1 101 93.3L72 110C68.3 112.1 63.7 112.1 60 110L31 93.3C27.3 91.1 25 87.2 25 82.9V49.1C25 44.8 27.3 40.9 31 38.7L60 22Z"
          fill={`url(#${hexId})`}
        />

        {/* Diagonal Coral Ribbons */}
        <Path d="M40 34L54 27L66 56L52 63L40 34Z" fill="#FB923C" />
        <Path d="M92 34L78 27L66 56L80 63L92 34Z" fill="#EA580C" />
        <Path d="M45 32L51 29L61 52L55 55L45 32Z" fill="#FDBA74" fillOpacity={0.55} />
        <Path d="M87 32L81 29L71 52L77 55L87 32Z" fill="#FDBA74" fillOpacity={0.35} />

        {/* Gold Circular Medal */}
        <Circle cx={66} cy={70} r={26} fill={`url(#${rimId})`} stroke="#FFFFFF" strokeWidth={2.5} />
        <Circle cx={66} cy={70} r={21} fill={`url(#${goldId})`} />
        <Path
          d="M52 57C56 52 61 50 66 50C72 50 77 52.5 81 57"
          stroke="#FFFFFF"
          strokeOpacity={0.48}
          strokeWidth={2.4}
          strokeLinecap="round"
        />

        {/* Crisp White Star in Medal */}
        <Path
          d="M66 56L69.9 64.1L78.8 65.4L72.4 71.7L73.9 80.6L66 76.4L58.1 80.6L59.6 71.7L53.2 65.4L62.1 64.1Z"
          fill="#FFFFFF"
        />
      </Svg>
    </Animated.View>
  );
};

/**
 * Clean Iconic Kora Flame with embedded Streak Number (Image 4 style)
 */
export const StreakFlameGraphic: React.FC<{
  streakCount: number;
  size?: number;
}> = ({ streakCount, size = 128 }) => {
  const rawUid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const breathe = useRef(new Animated.Value(0)).current;
  const emberAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const flameLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, {
          toValue: 1,
          duration: 950,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breathe, {
          toValue: 0,
          duration: 950,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const emberLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(emberAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(emberAnim, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    flameLoop.start();
    emberLoop.start();
    return () => {
      flameLoop.stop();
      emberLoop.stop();
    };
  }, [breathe, emberAnim]);

  const flameScale = breathe.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1.04] });
  const emberY = emberAnim.interpolate({ inputRange: [0, 1], outputRange: [1, -4] });
  const emberOpacity = emberAnim.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1] });

  const outerId = `sfOut_${rawUid}`;
  const innerId = `sfIn_${rawUid}`;
  const auraId = `sfAu_${rawUid}`;
  const numText = String(streakCount);
  const numSize = numText.length >= 3 ? 25 : numText.length === 2 ? 30 : 33;

  return (
    <View style={[styles.stageBox, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 128 128" fill="none">
        <Defs>
          <RadialGradient id={auraId} cx="50%" cy="56%" r="50%">
            <Stop offset="0%" stopColor="#FF7A1A" stopOpacity={0.22} />
            <Stop offset="100%" stopColor="#FF7A1A" stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id={outerId} x1="64" y1="16" x2="64" y2="112" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#FF8A2B" />
            <Stop offset="100%" stopColor="#FF6200" />
          </LinearGradient>
          <LinearGradient id={innerId} x1="64" y1="44" x2="64" y2="108" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#FFD84D" />
            <Stop offset="100%" stopColor="#FFB020" />
          </LinearGradient>
        </Defs>

        <Circle cx={64} cy={70} r={54} fill={`url(#${auraId})`} />
      </Svg>

      {/* Floating Ember Droplets */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { opacity: emberOpacity, transform: [{ translateY: emberY }] },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 128 128" fill="none">
          <Path d="M40 28C41 23 44 20 44 16C46 19 46 24 44 28C43 30 40 30 40 28Z" fill="#FF7A1A" />
          <Path d="M98 48C100 44 102 41 102 38C104 41 104 45 102 48C101 50 98 50 98 48Z" fill="#FF8A2B" />
        </Svg>
      </Animated.View>

      {/* Clean Rounded Flame + Embedded Number (Image 4) */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { transform: [{ scale: flameScale }] },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 128 128" fill="none">
          {/* Outer Flame Silhouette */}
          <Path
            d="M66 18C66 18 96 42 96 72C96 93.5 82 110 64 110C46 110 31 94 31 73C31 59 37 46 45 38C45.5 46 49 51 53.5 52C52 39 58 27 66 18Z"
            fill={`url(#${outerId})`}
          />
          {/* Right Flick */}
          <Path
            d="M84 52C91 58 96 67 96 76C96 94 82 110 64 110C75 105 83 93 83 78C83 68 83 59 84 52Z"
            fill="#FF6200"
            fillOpacity={0.35}
          />
          {/* Inner Bright Golden Flame */}
          <Path
            d="M64.5 46C64.5 46 82 61 82 79C82 94.5 74 105 64 105C54 105 46 94.5 46 79C46 69 50.5 60 56 55C56.8 60.5 59.5 63.5 62.5 64.2C61.5 56.5 62.5 51 64.5 46Z"
            fill={`url(#${innerId})`}
          />
          {/* Pale Cream Core Teardrop */}
          <Path
            d="M64 68C64 68 72 75 72 84C72 91 68.5 96 64 96C59.5 96 56 91 56 84C56 77.5 60 72 64 68Z"
            fill="#FFF7D6"
          />

          {/* Bold White Streak Number Integrated at Flame Belly */}
          <SvgText
            x={64}
            y={101}
            textAnchor="middle"
            fill="#FFFFFF"
            stroke="#FF6200"
            strokeWidth={4}
            fontSize={numSize}
            fontWeight="900"
            fontFamily={FONTS.extraBold}
          >
            {numText}
          </SvgText>
          <SvgText
            x={64}
            y={101}
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize={numSize}
            fontWeight="900"
            fontFamily={FONTS.extraBold}
          >
            {numText}
          </SvgText>
        </Svg>
      </Animated.View>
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

        <Path
          d="M66 13L69.2 19.5L76.4 20.5L71.2 25.5L72.4 32.6L66 29.2L59.6 32.6L60.8 25.5L55.6 20.5L62.8 19.5Z"
          fill="#F59E0B"
          stroke="#FFFFFF"
          strokeWidth={1.5}
        />
        <Circle cx={48} cy={24} r={3} fill="#FBBF24" />
        <Circle cx={84} cy={24} r={3} fill="#FBBF24" />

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

/**
 * Faceted Hexagon Collector Badge (Images 1 & 2 style)
 */
export const HexBadgeGraphic: React.FC<{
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
  const p = HEX_TONE_PALETTE[tone];
  const bevelId = `hxBevel_${rawUid}`;
  const faceId = `hxFace_${rawUid}`;

  const lockedRim = isDark ? '#3F3A36' : '#E5DFD7';
  const lockedFace = isDark ? '#272320' : '#F3EFEA';
  const lockedText = isDark ? '#78716C' : '#A8A29E';

  return (
    <Svg width={size} height={size} viewBox="0 0 112 112" fill="none">
      <Defs>
        <LinearGradient id={bevelId} x1="20" y1="12" x2="92" y2="100" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor={unlocked ? p.rimLight : lockedRim} />
          <Stop offset="50%" stopColor={unlocked ? p.rimMid : lockedRim} />
          <Stop offset="100%" stopColor={unlocked ? p.rimDark : lockedRim} />
        </LinearGradient>
        <LinearGradient id={faceId} x1="26" y1="18" x2="86" y2="94" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor={unlocked ? p.faceTop : lockedFace} />
          <Stop offset="100%" stopColor={unlocked ? p.faceBottom : lockedFace} />
        </LinearGradient>
      </Defs>

      {/* Outer Faceted Rounded Hexagon */}
      <Path
        d="M50 13C53.7 10.9 58.3 10.9 62 13L92 30.3C95.7 32.5 98 36.4 98 40.7V71.3C98 75.6 95.7 79.5 92 81.7L62 99C58.3 101.1 53.7 101.1 50 99L20 81.7C16.3 79.5 14 75.6 14 71.3V40.7C14 36.4 16.3 32.5 20 30.3L50 13Z"
        fill={`url(#${bevelId})`}
      />

      {/* Inner Jewel Hexagon */}
      <Path
        d="M51 20C54.1 18.2 57.9 18.2 61 20L85.5 34.1C88.6 35.9 90.5 39.2 90.5 42.8V69.2C90.5 72.8 88.6 76.1 85.5 77.9L61 92C57.9 93.8 54.1 93.8 51 92L26.5 77.9C23.4 76.1 21.5 72.8 21.5 69.2V42.8C21.5 39.2 23.4 35.9 26.5 34.1L51 20Z"
        fill={`url(#${faceId})`}
      />

      {/* Soft Upper Facet Sheen */}
      {unlocked && (
        <Path
          d="M27 38L56 21L85 38L72 56H40L27 38Z"
          fill="#FFFFFF"
          fillOpacity={0.18}
        />
      )}

      {/* Subtle Inner Center Crest Shape */}
      <Circle
        cx={56}
        cy={55}
        r={22}
        fill="#FFFFFF"
        fillOpacity={unlocked ? 0.16 : 0.35}
      />

      <SvgText
        x={56}
        y={59}
        textAnchor="middle"
        fill={unlocked ? '#FFFFFF' : lockedText}
        fontSize={valueLabel.length >= 4 ? 17 : 24}
        fontWeight="900"
        fontFamily={FONTS.extraBold}
      >
        {valueLabel}
      </SvgText>
      <SvgText
        x={56}
        y={75}
        textAnchor="middle"
        fill={unlocked ? '#FFFFFF' : lockedText}
        fillOpacity={unlocked ? 0.92 : 0.85}
        fontSize={11}
        fontWeight="700"
        fontFamily={FONTS.bold}
      >
        {unitLabel}
      </SvgText>
    </Svg>
  );
};

// Keep backwards compatibility alias if referenced anywhere
export const MilestoneShieldGraphic = HexBadgeGraphic;

const styles = StyleSheet.create({
  stageBox: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
});
