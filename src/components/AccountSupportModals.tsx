import React, { useEffect, useState } from 'react';
import {
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Check,
  Coffee,
  Copy,
  ExternalLink,
  Star,
  X,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { KORA_SUPPORT_CONFIG } from '../config/support';
import { getDict } from '../i18n/translations';
import {
  FONTS,
  getBlurBackdropStyle,
  getOutlinedBrandStyle,
  ThemePalette,
  RADII,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { Language } from '../types/habit';

export interface SavedAppReview {
  rating: number;
  tags: string[];
  note: string;
  updatedAt: string;
}

const REVIEW_STORAGE_KEY = 'kora_app_review_v1';
const WEB_OUTLINE_NONE = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;

export async function loadSavedAppReview(): Promise<SavedAppReview | null> {
  try {
    const raw = await AsyncStorage.getItem(REVIEW_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedAppReview>;
    if (typeof parsed.rating !== 'number' || parsed.rating < 1 || parsed.rating > 5) {
      return null;
    }
    return {
      rating: parsed.rating,
      tags: Array.isArray(parsed.tags) ? parsed.tags.filter((t) => typeof t === 'string') : [],
      note: typeof parsed.note === 'string' ? parsed.note : '',
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

async function copyTextSafely(text: string): Promise<boolean> {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined') {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      if (typeof document !== 'undefined') {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(textarea);
        return ok;
      }
    } catch {
      return false;
    }
  }
  return false;
}

interface SupportCoffeeModalProps {
  visible: boolean;
  onClose: () => void;
  theme: ThemePalette;
  lang: Language;
  userName: string;
  showToast: (msg: string) => void;
}

export const SupportCoffeeModal: React.FC<SupportCoffeeModalProps> = ({
  visible,
  onClose,
  theme,
  lang,
  userName,
  showToast,
}) => {
  const dict = getDict(lang);
  const [selectedTier, setSelectedTier] = useState<'one' | 'two' | 'three'>('one');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!copiedKey) return;
    const timer = setTimeout(() => setCopiedKey(null), 1800);
    return () => clearTimeout(timer);
  }, [copiedKey]);

  const tiers: Array<{ id: 'one' | 'two' | 'three'; label: string }> = [
    { id: 'one', label: dict.coffeeTierOne },
    { id: 'two', label: dict.coffeeTierTwo },
    { id: 'three', label: dict.coffeeTierThree },
  ];

  const handleOpenSupportLink = async () => {
    const url = KORA_SUPPORT_CONFIG.buyMeACoffeeUrl;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      await Linking.openURL(url);
    } catch {
      showToast(dict.coffeeCopiedToast);
    }
  };

  const handleCopy = async (key: string, value: string) => {
    await copyTextSafely(value);
    setCopiedKey(key);
    showToast(dict.coffeeCopiedToast);
  };

  const hasDirectTransfer = Boolean(
    KORA_SUPPORT_CONFIG.directTransfer.accountNumber.trim()
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable
        style={[styles.modalBackdrop, getBlurBackdropStyle(theme.isDark)]}
        onPress={onClose}
      >
        <Pressable
          style={[styles.modalSheet, { backgroundColor: theme.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: theme.surfaceHover }]} />

          <View style={styles.modalHeader}>
            <View style={styles.titleWithIcon}>
              <View style={[styles.headerIconBox, { backgroundColor: theme.surfaceSubtle }]}>
                <Coffee size={16} color={theme.textSecondary} strokeWidth={2} />
              </View>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                {dict.coffeeModalTitle}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.modalCloseBtn,
                WEB_EASE_TRANSITION,
                WEB_OUTLINE_NONE,
                { backgroundColor: theme.surfaceSubtle, opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <X size={16} color={theme.textSecondary} strokeWidth={2.2} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.modalBody}
          >
            <Text style={[styles.bodyCopy, { color: theme.textSecondary }]}>
              {dict.coffeeModalBody(userName)}
            </Text>

            {/* Optional gentle cup tiers */}
            <View style={styles.tierRow}>
              {tiers.map((tier) => {
                const active = selectedTier === tier.id;
                return (
                  <Pressable
                    key={tier.id}
                    onPress={() => setSelectedTier(tier.id)}
                    style={({ pressed }) => [
                      styles.tierChip,
                      WEB_EASE_TRANSITION,
                      WEB_OUTLINE_NONE,
                      active
                        ? getOutlinedBrandStyle(theme)
                        : {
                            backgroundColor: theme.surfaceSubtle,
                            borderColor: 'transparent',
                            borderWidth: 1.25,
                          },
                      { opacity: pressed ? 0.78 : 1 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tierChipText,
                        { color: active ? theme.brand : theme.textSecondary },
                      ]}
                    >
                      {tier.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Optional direct transfer row (only shown when configured) */}
            {hasDirectTransfer && (
              <View
                style={[
                  styles.transferRow,
                  { backgroundColor: theme.surfaceSubtle },
                ]}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.transferLabel, { color: theme.textSecondary }]}>
                    {dict.coffeeBankLabel} · {KORA_SUPPORT_CONFIG.directTransfer.bankName}
                  </Text>
                  <Text style={[styles.transferValue, { color: theme.textPrimary }]}>
                    {KORA_SUPPORT_CONFIG.directTransfer.accountNumber} ·{' '}
                    {KORA_SUPPORT_CONFIG.directTransfer.accountName}
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    handleCopy('bank', KORA_SUPPORT_CONFIG.directTransfer.accountNumber)
                  }
                  style={({ pressed }) => [
                    styles.copyMiniBtn,
                    WEB_EASE_TRANSITION,
                    WEB_OUTLINE_NONE,
                    getOutlinedBrandStyle(theme),
                    { opacity: pressed ? 0.76 : 1 },
                  ]}
                >
                  {copiedKey === 'bank' ? (
                    <Check size={12} color={theme.brand} strokeWidth={2.4} />
                  ) : (
                    <Copy size={12} color={theme.brand} strokeWidth={2.2} />
                  )}
                  <Text style={[styles.copyMiniText, { color: theme.brand }]}>
                    {dict.coffeeCopyAccountBtn}
                  </Text>
                </Pressable>
              </View>
            )}

            <Text style={[styles.footnoteText, { color: theme.textSecondary }]}>
              {dict.coffeeFootnote}
            </Text>
          </ScrollView>

          <View style={[styles.stickyFooter, { borderTopColor: theme.lineMuted }]}>
            <Pressable
              onPress={handleOpenSupportLink}
              style={({ pressed }) => [
                WEB_EASE_TRANSITION,
                WEB_OUTLINE_NONE,
                { opacity: pressed ? 0.88 : 1 },
              ]}
            >
              <LinearGradient
                colors={theme.brandGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.primaryBtn}
              >
                <Coffee size={16} color="#FFFFFF" strokeWidth={2.1} />
                <Text style={styles.primaryBtnText}>{dict.coffeeOpenLinkBtn}</Text>
                <ExternalLink size={14} color="#FFFFFF" strokeWidth={2.1} />
              </LinearGradient>
            </Pressable>

            <Pressable
              onPress={() => handleCopy('link', KORA_SUPPORT_CONFIG.buyMeACoffeeUrl)}
              style={({ pressed }) => [
                styles.secondaryBtn,
                WEB_EASE_TRANSITION,
                WEB_OUTLINE_NONE,
                getOutlinedBrandStyle(theme),
                { opacity: pressed ? 0.78 : 1 },
              ]}
            >
              {copiedKey === 'link' ? (
                <Check size={14} color={theme.brand} strokeWidth={2.4} />
              ) : (
                <Copy size={14} color={theme.brand} strokeWidth={2.1} />
              )}
              <Text style={[styles.secondaryBtnText, { color: theme.brand }]}>
                {dict.coffeeCopyLinkBtn}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

interface AppReviewModalProps {
  visible: boolean;
  onClose: () => void;
  theme: ThemePalette;
  lang: Language;
  userName: string;
  existingReview: SavedAppReview | null;
  onSaved: (review: SavedAppReview) => void;
  showToast: (msg: string) => void;
}

export const AppReviewModal: React.FC<AppReviewModalProps> = ({
  visible,
  onClose,
  theme,
  lang,
  userName,
  existingReview,
  onSaved,
  showToast,
}) => {
  const dict = getDict(lang);
  const [rating, setRating] = useState<number>(existingReview?.rating ?? 0);
  const [selectedTags, setSelectedTags] = useState<string[]>(existingReview?.tags ?? []);
  const [note, setNote] = useState<string>(existingReview?.note ?? '');

  useEffect(() => {
    if (visible) {
      setRating(existingReview?.rating ?? 0);
      setSelectedTags(existingReview?.tags ?? []);
      setNote(existingReview?.note ?? '');
    }
  }, [visible, existingReview]);

  const ratingLabel =
    rating === 1
      ? dict.reviewRating1
      : rating === 2
      ? dict.reviewRating2
      : rating === 3
      ? dict.reviewRating3
      : rating === 4
      ? dict.reviewRating4
      : rating === 5
      ? dict.reviewRating5
      : '';

  const quickTags = [
    { id: 'easy', label: dict.reviewTagEasy },
    { id: 'calm', label: dict.reviewTagCalm },
    { id: 'streak', label: dict.reviewTagStreak },
    { id: 'feature', label: dict.reviewTagFeature },
  ];

  const toggleTag = (id: string) => {
    setSelectedTags((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async () => {
    if (rating < 1) return;
    const payload: SavedAppReview = {
      rating,
      tags: selectedTags,
      note: note.trim(),
      updatedAt: new Date().toISOString(),
    };
    try {
      await AsyncStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors gracefully
    }
    onSaved(payload);
    onClose();
    showToast(dict.reviewThankYouToast(userName));
  };

  const canSubmit = rating >= 1;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable
        style={[styles.modalBackdrop, getBlurBackdropStyle(theme.isDark)]}
        onPress={onClose}
      >
        <Pressable
          style={[styles.modalSheet, { backgroundColor: theme.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: theme.surfaceHover }]} />

          <View style={styles.modalHeader}>
            <View style={styles.titleWithIcon}>
              <View style={[styles.headerIconBox, { backgroundColor: theme.surfaceSubtle }]}>
                <Star size={16} color={theme.textSecondary} strokeWidth={2} />
              </View>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                {dict.reviewModalTitle}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.modalCloseBtn,
                WEB_EASE_TRANSITION,
                WEB_OUTLINE_NONE,
                { backgroundColor: theme.surfaceSubtle, opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <X size={16} color={theme.textSecondary} strokeWidth={2.2} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.modalBody}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={[styles.bodyCopy, { color: theme.textSecondary }]}>
              {dict.reviewModalBody(userName)}
            </Text>

            {/* Interactive 5-Star Row */}
            <View style={styles.starsBlock}>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((starValue) => {
                  const filled = starValue <= rating;
                  return (
                    <Pressable
                      key={starValue}
                      accessibilityRole="button"
                      accessibilityLabel={`${starValue} / 5`}
                      onPress={() => setRating(starValue)}
                      style={({ pressed }) => [
                        styles.starBtn,
                        WEB_EASE_TRANSITION,
                        WEB_OUTLINE_NONE,
                        {
                          backgroundColor: filled
                            ? theme.isDark
                              ? 'rgba(245, 158, 11, 0.16)'
                              : 'rgba(245, 158, 11, 0.12)'
                            : theme.surfaceSubtle,
                          transform: [{ scale: pressed ? 0.92 : 1 }],
                        },
                      ]}
                    >
                      <Star
                        size={22}
                        color={filled ? '#D97706' : theme.textSecondary}
                        fill={filled ? '#F59E0B' : 'transparent'}
                        strokeWidth={1.9}
                      />
                    </Pressable>
                  );
                })}
              </View>
              {ratingLabel ? (
                <Text style={[styles.ratingHint, { color: theme.textSecondary }]}>
                  {ratingLabel}
                </Text>
              ) : null}
            </View>

            {/* Optional quick feedback tags */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                {dict.reviewQuickTagsLabel}
              </Text>
              <View style={styles.tagsWrap}>
                {quickTags.map((tag) => {
                  const active = selectedTags.includes(tag.id);
                  return (
                    <Pressable
                      key={tag.id}
                      onPress={() => toggleTag(tag.id)}
                      style={({ pressed }) => [
                        styles.tagChip,
                        WEB_EASE_TRANSITION,
                        WEB_OUTLINE_NONE,
                        active
                          ? getOutlinedBrandStyle(theme)
                          : {
                              backgroundColor: theme.surfaceSubtle,
                              borderColor: 'transparent',
                              borderWidth: 1.25,
                            },
                        { opacity: pressed ? 0.78 : 1 },
                      ]}
                    >
                      <Text
                        style={[
                          styles.tagChipText,
                          { color: active ? theme.brand : theme.textSecondary },
                        ]}
                      >
                        {tag.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Optional short note */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                {dict.reviewNoteLabel}
              </Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder={dict.reviewNotePlaceholder}
                placeholderTextColor={theme.textSecondary}
                multiline
                maxLength={320}
                textAlignVertical="top"
                style={[
                  styles.noteInput,
                  {
                    backgroundColor: theme.surfaceSubtle,
                    color: theme.textPrimary,
                  },
                ]}
              />
            </View>
          </ScrollView>

          <View style={[styles.stickyFooter, { borderTopColor: theme.lineMuted }]}>
            <Pressable
              disabled={!canSubmit}
              onPress={handleSubmit}
              style={({ pressed }) => [
                WEB_EASE_TRANSITION,
                WEB_OUTLINE_NONE,
                { opacity: !canSubmit ? 0.45 : pressed ? 0.88 : 1 },
              ]}
            >
              <LinearGradient
                colors={theme.brandGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.primaryBtn}
              >
                <Text style={styles.primaryBtnText}>
                  {existingReview ? dict.reviewUpdateBtn : dict.reviewSubmitBtn}
                </Text>
              </LinearGradient>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.44)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    borderTopLeftRadius: RADII.sheet,
    borderTopRightRadius: RADII.sheet,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 0,
    maxHeight: '88%',
    gap: 12,
    flexShrink: 1,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIconBox: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontFamily: FONTS.bold,
    fontSize: 17,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    gap: 14,
    paddingBottom: 6,
  },
  bodyCopy: {
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    lineHeight: 20,
  },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tierChip: {
    flex: 1,
    height: 38,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  tierChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  transferRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: RADII.input,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  transferLabel: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
  },
  transferValue: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  copyMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: RADII.pill,
  },
  copyMiniText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
  },
  footnoteText: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    opacity: 0.85,
  },
  starsBlock: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 2,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  starBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratingHint: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
  },
  fieldGroup: {
    gap: 7,
  },
  fieldLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagChip: {
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  tagChipText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
  },
  noteInput: {
    minHeight: 84,
    borderRadius: RADII.input,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
  },
  stickyFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    paddingBottom: 20,
    gap: 8,
  },
  primaryBtn: {
    height: 44,
    borderRadius: RADII.input,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 14.5,
  },
  secondaryBtn: {
    height: 40,
    borderRadius: RADII.input,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secondaryBtnText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13.5,
  },
});
