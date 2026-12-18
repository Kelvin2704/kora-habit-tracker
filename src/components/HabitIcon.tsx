import React from 'react';
import { Text } from 'react-native';
import {
  BookOpen,
  Coffee,
  Droplets,
  Dumbbell,
  Footprints,
  Heart,
  Leaf,
  Moon,
  Music,
  Sparkles,
  Sun,
  Zap,
} from 'lucide-react-native';
import { HabitIconName, HabitIconPreset } from '../types/habit';

export const HABIT_ICON_LIST: HabitIconPreset[] = [
  'droplets',
  'sparkles',
  'zap',
  'footprints',
  'book-open',
  'sun',
  'moon',
  'heart',
  'dumbbell',
  'leaf',
  'coffee',
  'music',
];

export const HABIT_EMOJI_SUGGESTIONS: string[] = [
  '💧',
  '🧘',
  '🏃',
  '📚',
  '💪',
  '☀️',
  '🌙',
  '🎯',
  '🍎',
  '✍️',
  '🌿',
  '☕',
  '🎧',
  '💤',
  '🧠',
  '✨',
];

const PRESET_ICON_SET = new Set<string>(HABIT_ICON_LIST);

export function isPresetHabitIcon(name: string): name is HabitIconPreset {
  return PRESET_ICON_SET.has(name);
}

interface HabitIconProps {
  name: HabitIconName;
  size?: number;
  color: string;
  strokeWidth?: number;
}

export const HabitIcon: React.FC<HabitIconProps> = ({
  name,
  size = 20,
  color,
  strokeWidth = 2,
}) => {
  const props = { size, color, strokeWidth };
  switch (name) {
    case 'droplets':
      return <Droplets {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'zap':
      return <Zap {...props} />;
    case 'footprints':
      return <Footprints {...props} />;
    case 'book-open':
      return <BookOpen {...props} />;
    case 'sun':
      return <Sun {...props} />;
    case 'moon':
      return <Moon {...props} />;
    case 'heart':
      return <Heart {...props} />;
    case 'dumbbell':
      return <Dumbbell {...props} />;
    case 'leaf':
      return <Leaf {...props} />;
    case 'coffee':
      return <Coffee {...props} />;
    case 'music':
      return <Music {...props} />;
    default:
      if (name && name.trim()) {
        return (
          <Text
            allowFontScaling={false}
            style={{
              fontSize: Math.round(size * 0.96),
              lineHeight: Math.round(size * 1.18),
              textAlign: 'center',
            }}
          >
            {name.trim()}
          </Text>
        );
      }
      return <Sparkles {...props} />;
  }
};
