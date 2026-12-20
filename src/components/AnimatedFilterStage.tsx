import React, { useLayoutEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

interface AnimatedFilterStageProps {
  filterKey: string;
  orderIndex?: number;
  backgroundColor?: string;
  children: React.ReactNode;
}

/**
 * Calm upward fade-in transition for sub-tab filters and view toggles
 * (distinct from horizontal slide-in used for top folder tabs).
 */
export const AnimatedFilterStage: React.FC<AnimatedFilterStageProps> = ({
  filterKey,
  backgroundColor = 'transparent',
  children,
}) => {
  const prevKeyRef = useRef(filterKey);
  const prevChildrenRef = useRef<React.ReactNode>(children);
  const animRef = useRef<Animated.CompositeAnimation | null>(null);
  const seqRef = useRef(0);

  const [leavingNode, setLeavingNode] = useState<React.ReactNode | null>(null);
  const enterOpacity = useRef(new Animated.Value(1)).current;
  const enterY = useRef(new Animated.Value(0)).current;
  const leaveOpacity = useRef(new Animated.Value(0)).current;

  useLayoutEffect(() => {
    if (prevKeyRef.current === filterKey) {
      prevChildrenRef.current = children;
      return;
    }

    const outgoing = prevChildrenRef.current;
    prevKeyRef.current = filterKey;
    prevChildrenRef.current = children;
    const seq = ++seqRef.current;

    animRef.current?.stop();
    setLeavingNode(outgoing);
    enterOpacity.setValue(0);
    enterY.setValue(18);
    leaveOpacity.setValue(0.84);

    const anim = Animated.parallel([
      Animated.sequence([
        Animated.delay(35),
        Animated.parallel([
          Animated.timing(enterOpacity, {
            toValue: 1,
            duration: 360,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(enterY, {
            toValue: 0,
            duration: 380,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.timing(leaveOpacity, {
        toValue: 0,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    animRef.current = anim;
    anim.start(({ finished }) => {
      if (finished && seqRef.current === seq) {
        setLeavingNode(null);
      }
    });
  }, [filterKey, children, enterOpacity, enterY, leaveOpacity]);

  return (
    <View style={[styles.stage, leavingNode !== null && styles.stageClipping]}>
      {leavingNode !== null && (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.underlay,
            { opacity: leaveOpacity },
          ]}
        >
          {leavingNode}
        </Animated.View>
      )}
      <Animated.View
        style={[
          styles.overlay,
          {
            backgroundColor,
            opacity: enterOpacity,
            transform: [{ translateY: enterY }],
          },
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  stage: {
    position: 'relative',
  },
  stageClipping: {
    overflow: 'hidden',
  },
  underlay: {
    zIndex: 1,
  },
  overlay: {
    zIndex: 2,
  },
});
