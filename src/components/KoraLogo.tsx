import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

export const KoraLogo: React.FC<{ size?: number; color?: string }> = ({
  size = 30,
  color = '#E45735',
}) => (
  <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
    <Path d="M18.5 11.5H30.5L26.2 27.6L14.4 26.2L18.5 11.5Z" fill={color} />
    <Path d="M11.8 44.6H24.6L22.2 52.5H9.2L11.8 44.6Z" fill={color} />
    <Path
      d="M44.2 11.5H55.5L38.4 29.8L54.2 52.5H41.4L29.6 35.8C23.5 33.4 16.4 31.8 8.8 30.8C18.4 29.9 25.4 28.4 30.8 24.8L44.2 11.5Z"
      fill={color}
    />
  </Svg>
);

export const MiniFlame: React.FC<{ size?: number; color?: string }> = ({
  size = 15,
  color = '#D97706',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12.6 2.2c.4 3.4-1.6 5.2-2.6 6.8-.5-1.1-.6-2.4-.2-3.6C7 7.4 5 10.6 5 14a7 7 0 0 0 14 0c0-3.2-1.8-5.7-3.4-7.4-.4 1.2-1.1 2.1-2 2.7.7-2.2.6-4.9-1-7.1Z"
      fill={color}
    />
    <Path
      d="M12 12.2c.6 1.5-.3 2.7-.8 3.5a2.8 2.8 0 0 0 5.3-1.2c0-1.5-.9-2.8-1.9-3.7-.1.9-.6 1.7-1.4 2.1.2-1.1 0-2.1-.7-2.9-.3.9-.5 1.6-.5 2.2Z"
      fill="#FEF08A"
      opacity={0.85}
    />
  </Svg>
);

export const RoaringFlame: React.FC<{ size?: number }> = ({ size = 92 }) => {
  const outerAnim = useRef(new Animated.Value(0)).current;
  const coreAnim = useRef(new Animated.Value(0)).current;
  const sparkAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const outerLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(outerAnim, {
          toValue: 1,
          duration: 520,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(outerAnim, {
          toValue: 0,
          duration: 520,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const coreLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(coreAnim, {
          toValue: 1,
          duration: 320,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(coreAnim, {
          toValue: 0,
          duration: 320,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const sparkLoop = Animated.loop(
      Animated.timing(sparkAnim, {
        toValue: 1,
        duration: 1500,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      })
    );

    outerLoop.start();
    coreLoop.start();
    sparkLoop.start();

    return () => {
      outerLoop.stop();
      coreLoop.stop();
      sparkLoop.stop();
    };
  }, [outerAnim, coreAnim, sparkAnim]);

  const outerScaleY = outerAnim.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1.07] });
  const outerRotate = outerAnim.interpolate({ inputRange: [0, 1], outputRange: ['-2.5deg', '2.5deg'] });
  const coreScale = coreAnim.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.08] });
  const sparkY = sparkAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -24] });
  const sparkOpacity = sparkAnim.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] });

  return (
    <View style={[styles.flameBox, { width: size + 24, height: size + 24 }]}>
      <Animated.View
        style={[
          styles.aura,
          {
            width: size + 16,
            height: size + 16,
            borderRadius: (size + 16) / 2,
            transform: [{ scale: outerScaleY }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.sparkLayer,
          { opacity: sparkOpacity, transform: [{ translateY: sparkY }] },
        ]}
      >
        <View style={[styles.spark, { left: 26, top: 28, backgroundColor: '#FBBF24' }]} />
        <View style={[styles.spark, { right: 24, top: 26, backgroundColor: '#FB923C', width: 5, height: 5 }]} />
        <View style={[styles.spark, { left: '50%', top: 16, backgroundColor: '#FDE047', width: 4, height: 4 }]} />
      </Animated.View>

      <Animated.View
        style={{
          transform: [{ scaleY: outerScaleY }, { rotate: outerRotate }],
        }}
      >
        <Svg width={size} height={size} viewBox="0 0 88 88" fill="none">
          <Defs>
            <LinearGradient id="rnOuter" x1="44" y1="8" x2="44" y2="78" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#FB923C" />
              <Stop offset="55%" stopColor="#F97316" />
              <Stop offset="100%" stopColor="#EA580C" />
            </LinearGradient>
            <LinearGradient id="rnMid" x1="44" y1="22" x2="44" y2="76" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#FDE047" />
              <Stop offset="55%" stopColor="#F59E0B" />
              <Stop offset="100%" stopColor="#F97316" />
            </LinearGradient>
          </Defs>
          <Path d="M29 66C19 59 17 46 24 34C25 40 28 43 32 45C31 53 33 61 29 66Z" fill="#EA580C" />
          <Path d="M59 66C69 59 71 45 64 33C63 39 59 43 55 45C56 53 55 61 59 66Z" fill="#F97316" />
          <Path
            d="M45 10C48 22 39 29 37 36C34 31 33 25 35 19C25 27 21 40 22 52C23 67 32 76 44 76C56 76 66 67 66 52C66 41 61 31 55 24C54 29 51 34 48 36C51 28 51 17 45 10Z"
            fill="url(#rnOuter)"
          />
          <Path
            d="M44 26C47 35 41 41 40 46C38 43 37 39 38 35C32 41 29 49 30 58C31 68 37 74 44 74C52 74 58 68 58 58C58 50 55 43 50 38C50 42 48 45 46 47C48 41 48 32 44 26Z"
            fill="url(#rnMid)"
          />
        </Svg>
      </Animated.View>

      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.flameBox,
          { transform: [{ scale: coreScale }] },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 88 88" fill="none">
          <Path
            d="M44 45C46 51 42 56 42 60C40 58 39 55 40 52C36 56 35 61 36 66C37 71 40 74 44 74C49 74 52 70 52 65C52 59 49 52 44 45Z"
            fill="#FEF08A"
          />
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  flameBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  aura: {
    position: 'absolute',
    backgroundColor: 'rgba(245, 158, 11, 0.18)',
  },
  sparkLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  spark: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
