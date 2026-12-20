import React from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useKora } from '../store/useKoraStore';
import { FONTS, RADII, WEB_EASE_TRANSITION } from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { KoraMilestone } from '../utils/milestones';
import { HEX_TONE_PALETTE, HexBadgeGraphic } from './CelebrationGraphics';
import { SheetBackdrop } from './SheetBackdrop';

interface MilestoneSheetModalProps {
  milestone: KoraMilestone | null;
  onClose: () => void;
}

function formatEarnedDate(iso: string | undefined, lang: 'vi' | 'en'): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

/**
 * Image 2 style Bottom Sheet for viewing earned or in-progress Hex Badges,
 * featuring a softly blurred backdrop, curved pastel header wash, and dark OK CTA.
 */
export const MilestoneSheetModal: React.FC<MilestoneSheetModalProps> = ({
  milestone,
  onClose,
}) => {
  const { state, theme } = useKora();
  const lang = state.settings.language;
  const dict = getDict(lang);

  if (!milestone) return null;

  const palette = HEX_TONE_PALETTE[milestone.tone];
  const topWash = milestone.unlocked
    ? theme.isDark
      ? palette.washDark
      : palette.washBg
    : theme.surfaceSubtle;
  const earnedDate = formatEarnedDate(milestone.earnedAt, lang);
  const progressPct = Math.min(
    100,
    Math.round((milestone.current / Math.max(1, milestone.target)) * 100)
  );

  return (
    <Modal
      visible={!!milestone}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <SheetBackdrop onPress={onClose} isDark={theme.isDark} align="bottom">
        <Pressable
          style={[styles.sheet, { backgroundColor: theme.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Soft Curved Pastel Wash Header (Image 2 style) */}
          <LinearGradient
            colors={[topWash, theme.card]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.topGradientArch}
          >
            <View style={[styles.handle, { backgroundColor: theme.lineMuted }]} />
          </LinearGradient>

          <View style={styles.contentWrap}>
            <View style={styles.badgeStage}>
              <HexBadgeGraphic
                valueLabel={milestone.valueLabel}
                unitLabel={milestone.unitLabel}
                tone={milestone.tone}
                unlocked={milestone.unlocked}
                isDark={theme.isDark}
                size={112}
              />
            </View>

            <Text
              style={[
                styles.kickerLabel,
                {
                  color: milestone.unlocked ? palette.accent : theme.textSecondary,
                },
              ]}
            >
              {milestone.unlocked && earnedDate
                ? dict.badgeEarnedLabel(earnedDate)
                : milestone.unlocked
                ? dict.milestonesUnlockedBadge
                : dict.badgeLockedProgress(milestone.current, milestone.target)}
            </Text>

            <Text style={[styles.title, { color: theme.textPrimary }]}>
              {milestone.title}
            </Text>

            <Text style={[styles.desc, { color: theme.textSecondary }]}>
              {milestone.description}
            </Text>

            {!milestone.unlocked && (
              <View style={styles.progressWrap}>
                <View
                  style={[
                    styles.progressTrack,
                    { backgroundColor: theme.surfaceSubtle },
                  ]}
                >
                  <View
                    style={[
                      styles.progressFill,
                      {
                        backgroundColor: theme.brand,
                        width: `${progressPct}%`,
                      },
                    ]}
                  />
                </View>
              </View>
            )}

            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.okBtn,
                WEB_EASE_TRANSITION,
                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                {
                  backgroundColor: theme.ink,
                  opacity: pressed ? 0.84 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.okText,
                  { color: theme.isDark ? '#1C1917' : '#FFFFFF' },
                ]}
              >
                {dict.badgeSheetOkBtn}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </SheetBackdrop>
    </Modal>
  );
};

const styles = StyleSheet.create({
  sheet: {
    width: '100%',
    maxWidth: 440,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    overflow: 'hidden',
    paddingBottom: 26,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 14,
  },
  topGradientArch: {
    width: '100%',
    height: 110,
    paddingTop: 12,
    alignItems: 'center',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    opacity: 0.7,
  },
  contentWrap: {
    paddingHorizontal: 22,
    alignItems: 'center',
    marginTop: -68,
  },
  badgeStage: {
    marginBottom: 12,
  },
  kickerLabel: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    letterSpacing: 0.7,
    marginBottom: 6,
    fontVariant: ['tabular-nums'],
  },
  title: {
    fontFamily: FONTS.extraBold,
    fontSize: 22,
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 6,
  },
  desc: {
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 290,
    marginBottom: 20,
  },
  progressWrap: {
    width: '100%',
    marginBottom: 18,
  },
  progressTrack: {
    width: '100%',
    height: 7,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  okBtn: {
    width: '100%',
    height: 48,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  okText: {
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
});
