import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

interface AnimatedFilterStageProps {
  filterKey: string;
  orderIndex?: number;
  backgroundColor?: string;
  children: React.ReactNode;
}

/**
 * Dual-layer filter transition: outgoing filtered content dims/recedes underneath
 * while the incoming filtered content glides smoothly on top.
 */
export const AnimatedFilterStage: React.FC<AnimatedFilterStageProps> = ({
  filterKey,
  orderIndex = 0,
  backgroundColor = 'transparent',
  children,
}) => {
  const prevKeyRef = useRef(filterKey);
  const prevIndexRef = useRef(orderIndex);
  const prevChildrenRef = useRef<React.ReactNode>(children);

  const [leavingNode, setLeavingNode] = useState<React.ReactNode | null>(null);
  const slideX = useRef(new Animated.Value(0)).current;
  const enterOpacity = useRef(new Animated.Value(1)).current;
  const leaveOpacity = useRef(new Animated.Value(0)).current;
  const leaveScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (prevKeyRef.current === filterKey) {
      prevChildrenRef.current = children;
      return;
    }

    const dir = orderIndex >= prevIndexRef.current ? 1 : -1;
    const outgoing = prevChildrenRef.current;
    prevKeyRef.current = filterKey;
    prevIndexRef.current = orderIndex;
    prevChildrenRef.current = children;

    setLeavingNode(outgoing);
    slideX.setValue(-dir * 32);
    enterOpacity.setValue(0.25);
    leaveOpacity.setValue(0.85);
    leaveScale.setValue(1);

    Animated.parallel([
      Animated.timing(slideX, {
        toValue: 0,
        duration: 380,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(enterOpacity, {
        toValue: 1,
        duration: 350,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(leaveOpacity, {
        toValue: 0,
        duration: 320,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(leaveScale, {
        toValue: 0.97,
        duration: 360,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setLeavingNode(null);
      }
    });
  }, [filterKey, orderIndex, children, slideX, enterOpacity, leaveOpacity, leaveScale]);

  return (
    <View style={styles.stage}>
      {leavingNode !== null && (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.underlay,
            {
              opacity: leaveOpacity,
              transform: [{ scale: leaveScale }],
            },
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
            transform: [{ translateX: slideX }],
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
    overflow: 'hidden',
  },
  underlay: {
    zIndex: 1,
  },
  overlay: {
    zIndex: 2,
  },
});
