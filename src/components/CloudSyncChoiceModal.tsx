import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CloudDownload, Layers } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useKora } from '../store/useKoraStore';
import {
  FONTS,
  getOutlinedBrandStyle,
  RADII,
  WEB_EASE_TRANSITION,
} from '../theme/tokens';
import { getDict } from '../i18n/translations';

const WEB_OUTLINE_NONE =
  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : undefined;

export const CloudSyncChoiceModal: React.FC = () => {
  const {
    state,
    theme,
    cloudSyncChoice,
    isSyncingCloud,
    resolveCloudSyncChoice,
  } = useKora();

  if (!cloudSyncChoice) return null;

  const dict = getDict(state.settings.language);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => {}}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <View style={[styles.iconWrap, { backgroundColor: theme.brandLight }]}>
            <CloudDownload size={24} color={theme.brand} strokeWidth={2.2} />
          </View>

          <Text style={[styles.title, { color: theme.textPrimary }]}>
            {dict.syncChoiceTitle}
          </Text>

          <Text style={[styles.body, { color: theme.textSecondary }]}>
            {dict.syncChoiceBody(
              cloudSyncChoice.remoteDisplayName,
              cloudSyncChoice.remoteHabitCount,
              cloudSyncChoice.guestHabitCount
            )}
          </Text>

          {/* Option 1 (Recommended): Load Clean Cloud Data Only */}
          <Pressable
            disabled={isSyncingCloud}
            onPress={() => {
              void resolveCloudSyncChoice('cloud_only');
            }}
            style={({ pressed }) => [
              WEB_EASE_TRANSITION,
              WEB_OUTLINE_NONE,
              { opacity: isSyncingCloud ? 0.65 : pressed ? 0.88 : 1 },
            ]}
          >
            <LinearGradient
              colors={['#0F766E', '#10B981']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.primaryOption}
            >
              <View style={styles.optionRow}>
                {isSyncingCloud ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <CloudDownload size={17} color="#FFFFFF" strokeWidth={2.2} />
                )}
                <View style={styles.optionTextCol}>
                  <Text style={styles.primaryTitle}>
                    {dict.syncChoiceUseCloudBtn(cloudSyncChoice.remoteHabitCount)}
                  </Text>
                  <Text style={styles.primarySub}>{dict.syncChoiceUseCloudSub}</Text>
                </View>
              </View>
            </LinearGradient>
          </Pressable>

          {/* Option 2: Merge Guest Habits with Deduplication */}
          <Pressable
            disabled={isSyncingCloud}
            onPress={() => {
              void resolveCloudSyncChoice('merge_guest');
            }}
            style={({ pressed }) => [
              styles.secondaryOption,
              WEB_EASE_TRANSITION,
              WEB_OUTLINE_NONE,
              getOutlinedBrandStyle(theme),
              { opacity: isSyncingCloud ? 0.65 : pressed ? 0.78 : 1 },
            ]}
          >
            <View style={styles.optionRow}>
              <Layers size={17} color={theme.brand} strokeWidth={2.2} />
              <View style={styles.optionTextCol}>
                <Text style={[styles.secondaryTitle, { color: theme.brand }]}>
                  {dict.syncChoiceMergeBtn(cloudSyncChoice.guestHabitCount)}
                </Text>
                <Text
                  style={[styles.secondarySub, { color: theme.textSecondary }]}
                >
                  {dict.syncChoiceMergeSub}
                </Text>
              </View>
            </View>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 21, 0.52)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 22,
    padding: 16,
    gap: 12,
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 2,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 18,
    textAlign: 'center',
  },
  body: {
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
  },
  primaryOption: {
    borderRadius: RADII.input,
    padding: 13,
  },
  secondaryOption: {
    borderRadius: RADII.input,
    padding: 13,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  optionTextCol: {
    flex: 1,
    gap: 2,
  },
  primaryTitle: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  primarySub: {
    color: 'rgba(255,255,255,0.86)',
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 16.5,
  },
  secondaryTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  secondarySub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 16.5,
  },
});
