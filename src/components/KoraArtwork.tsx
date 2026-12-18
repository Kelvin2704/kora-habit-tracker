import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { User } from 'lucide-react-native';
import { FONTS, ThemePalette } from '../theme/tokens';
import { KoraLogo } from './KoraLogo';

export type SampleAvatarPresetId =
  | 'preset:sprout'
  | 'preset:sunrise'
  | 'preset:wave'
  | 'preset:moon'
  | 'preset:flame'
  | 'preset:leaf';

export const SAMPLE_AVATAR_PRESETS: Array<{
  id: SampleAvatarPresetId;
  bg: string;
  accent: string;
  emoji: string;
}> = [
  { id: 'preset:sprout', bg: '#CCFBF1', accent: '#0F766E', emoji: '🌱' },
  { id: 'preset:sunrise', bg: '#FEF3C7', accent: '#D97706', emoji: '☀️' },
  { id: 'preset:wave', bg: '#E0F2FE', accent: '#0284C7', emoji: '🌊' },
  { id: 'preset:moon', bg: '#EDE9FE', accent: '#6D28D9', emoji: '🌙' },
  { id: 'preset:flame', bg: '#FFE4E6', accent: '#E11D48', emoji: '🔥' },
  { id: 'preset:leaf', bg: '#D1FAE5', accent: '#047857', emoji: '🍃' },
];

interface KoraAvatarProps {
  size: number;
  avatarUrl?: string;
  name?: string;
  theme: ThemePalette;
  borderColor?: string;
  borderWidth?: number;
}

export const KoraAvatar: React.FC<KoraAvatarProps> = ({
  size,
  avatarUrl,
  name = '',
  theme,
  borderColor,
  borderWidth = 0,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const trimmedName = name.trim();
  const initial = trimmedName ? trimmedName[0].toUpperCase() : '';
  const preset = SAMPLE_AVATAR_PRESETS.find((p) => p.id === avatarUrl);
  const showRemoteImage = Boolean(
    avatarUrl && !preset && !imgFailed
  );

  return (
    <View
      style={[
        styles.avatarRoot,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: preset ? preset.bg : theme.brandLight,
          borderColor: borderColor ?? 'transparent',
          borderWidth,
        },
      ]}
    >
      {showRemoteImage ? (
        <Image
          source={{ uri: avatarUrl }}
          style={styles.avatarImage}
          resizeMode="cover"
          onError={() => setImgFailed(true)}
        />
      ) : preset ? (
        <Text
          allowFontScaling={false}
          style={{
            fontSize: Math.round(size * 0.48),
            lineHeight: Math.round(size * 0.58),
          }}
        >
          {preset.emoji}
        </Text>
      ) : initial ? (
        <Text
          style={[
            styles.avatarInitial,
            {
              color: theme.brand,
              fontSize: Math.round(size * 0.4),
            },
          ]}
        >
          {initial}
        </Text>
      ) : (
        <User size={Math.round(size * 0.45)} color={theme.brand} strokeWidth={2.2} />
      )}
    </View>
  );
};

export const ProfileCoverBanner: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  return (
    <View style={styles.coverWrap} pointerEvents="none">
      <LinearGradient
        colors={
          isDark
            ? ['#0D2F2F', '#134E4A', '#1E3A4C']
            : ['#D5EFEA', '#E7F3F8', '#F6EFE3']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Svg
        viewBox="0 0 400 120"
        preserveAspectRatio="none"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <SvgGradient id="cloudGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop
              offset="0"
              stopColor={isDark ? '#2DD4BF' : '#FFFFFF'}
              stopOpacity={isDark ? '0.14' : '0.72'}
            />
            <Stop
              offset="1"
              stopColor={isDark ? '#2DD4BF' : '#FFFFFF'}
              stopOpacity="0"
            />
          </SvgGradient>
        </Defs>
        <Circle
          cx="325"
          cy="34"
          r="28"
          fill={isDark ? '#14B8A6' : '#FDE68A'}
          opacity={isDark ? 0.16 : 0.42}
        />
        <Path
          d="M0 90 Q85 48 180 78 T400 66 L400 120 L0 120 Z"
          fill="url(#cloudGrad)"
        />
        <Path
          d="M0 105 Q130 68 250 94 T400 84 L400 120 L0 120 Z"
          fill={isDark ? 'rgba(20,184,166,0.12)' : 'rgba(255,255,255,0.55)'}
        />
      </Svg>
    </View>
  );
};

interface AuthVisualBannerProps {
  compact?: boolean;
  badgeText: string;
  title: string;
  subtitle: string;
  steps: [string, string, string];
}

export const AuthVisualBanner: React.FC<AuthVisualBannerProps> = ({
  compact = false,
  badgeText,
  title,
  subtitle,
  steps,
}) => {
  return (
    <View style={[styles.authBannerWrap, compact && styles.authBannerCompact]}>
      <LinearGradient
        colors={['#0B4F4A', '#0F766E', '#10B981']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Atmospheric sample illustration */}
      <Svg
        viewBox="0 0 420 260"
        preserveAspectRatio="none"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Circle cx="345" cy="46" r="78" fill="rgba(255,255,255,0.08)" />
        <Circle cx="65" cy="215" r="95" fill="rgba(255,255,255,0.06)" />
        <Path
          d="M0 198 Q120 142 245 186 T420 162 L420 260 L0 260 Z"
          fill="rgba(255,255,255,0.08)"
        />
      </Svg>

      <View style={styles.authBrandTop}>
        <View style={styles.authLogoRow}>
          <View style={styles.authLogoPill}>
            <KoraLogo size={24} />
          </View>
          <Text style={styles.authBrandName}>kora</Text>
        </View>
        <View style={styles.authBadge}>
          <Text style={styles.authBadgeText}>{badgeText}</Text>
        </View>
      </View>

      <View style={styles.authCopyBlock}>
        <Text style={[styles.authHeadline, compact && styles.authHeadlineCompact]}>
          {title}
        </Text>
        <Text style={styles.authSub}>{subtitle}</Text>
      </View>

      <View
        style={[
          styles.authIllustrationFrame,
          compact && styles.authIllustrationFrameCompact,
        ]}
      >
        <Image
          source={require('../../assets/illustrations/kora-morning.jpg')}
          style={styles.authIllustrationImg}
          resizeMode="cover"
        />
      </View>

      {!compact && (
        <View style={styles.authStepsRow}>
          {steps.map((label, idx) => (
            <View
              key={idx}
              style={[
                styles.authStepCard,
                idx === 0 && styles.authStepCardActive,
              ]}
            >
              <View
                style={[
                  styles.authStepNum,
                  idx === 0 && styles.authStepNumActive,
                ]}
              >
                <Text
                  style={[
                    styles.authStepNumText,
                    idx === 0 && { color: '#0F766E' },
                  ]}
                >
                  {idx + 1}
                </Text>
              </View>
              <Text
                style={[
                  styles.authStepLabel,
                  idx === 0 && { color: '#0F172A' },
                ]}
              >
                {label}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

export function resizeImageFileToAvatarDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('Empty image data'));
        return;
      }
      const img = new window.Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

const styles = StyleSheet.create({
  avatarRoot: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarInitial: {
    fontFamily: FONTS.bold,
  },
  coverWrap: {
    height: 92,
    width: '100%',
    overflow: 'hidden',
  },
  authBannerWrap: {
    borderRadius: 20,
    padding: 22,
    justifyContent: 'space-between',
    gap: 18,
    overflow: 'hidden',
    minHeight: 360,
  },
  authBannerCompact: {
    minHeight: 0,
    padding: 18,
    gap: 12,
  },
  authBrandTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  authLogoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  authLogoPill: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  authBrandName: {
    color: '#FFFFFF',
    fontFamily: FONTS.extraBold,
    fontSize: 18,
    letterSpacing: -0.4,
  },
  authBadge: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  authBadgeText: {
    color: '#FFFFFF',
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
  },
  authCopyBlock: {
    gap: 6,
  },
  authIllustrationFrame: {
    width: '100%',
    height: 150,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    backgroundColor: '#FAF7F2',
  },
  authIllustrationFrameCompact: {
    height: 112,
    borderRadius: 14,
  },
  authIllustrationImg: {
    width: '100%',
    height: '100%',
  },
  authHeadline: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 25,
    lineHeight: 31,
  },
  authHeadlineCompact: {
    fontSize: 20,
    lineHeight: 26,
  },
  authSub: {
    color: 'rgba(255,255,255,0.86)',
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    lineHeight: 20,
  },
  authStepsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  authStepCard: {
    flex: 1,
    minWidth: 96,
    borderRadius: 14,
    padding: 11,
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.20)',
  },
  authStepCardActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  authStepNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  authStepNumActive: {
    backgroundColor: 'rgba(15, 118, 110, 0.14)',
  },
  authStepNumText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 11.5,
  },
  authStepLabel: {
    color: 'rgba(255,255,255,0.92)',
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    lineHeight: 16,
  },
});
