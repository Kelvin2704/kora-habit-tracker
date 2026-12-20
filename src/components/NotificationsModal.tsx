import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Award, Bell, CheckCheck, Sparkles, Trash2, X } from 'lucide-react-native';
import { useKora } from '../store/useKoraStore';
import { FONTS, getBlurBackdropStyle, getPastel, WEB_EASE_TRANSITION } from '../theme/tokens';
import { getDict } from '../i18n/translations';
import { HabitIconName, NotificationKind, PastelId } from '../types/habit';
import { HabitIcon } from './HabitIcon';
import { MiniFlame } from './KoraLogo';

interface NotificationsModalProps {
  visible: boolean;
  onClose: () => void;
}

function formatNotifTime(iso: string, lang: 'vi' | 'en'): string {
  try {
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.max(0, Math.floor(diffMs / 60000));
    if (mins < 1) return lang === 'vi' ? 'Vừa xong' : 'Just now';
    if (mins < 60) return lang === 'vi' ? `${mins} phút trước` : `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return lang === 'vi' ? `${hours} giờ trước` : `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return lang === 'vi' ? `${days} ngày trước` : `${days}d ago`;
  } catch {
    return '';
  }
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  visible,
  onClose,
}) => {
  const {
    state,
    theme,
    unreadNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
  } = useKora();

  const lang = state.settings.language;
  const dict = getDict(lang);

  const resolveHabitVisual = (n: (typeof state.notifications)[number]): {
    icon: HabitIconName;
    color: PastelId;
  } | null => {
    if (n.habitIcon && n.habitColor) {
      return { icon: n.habitIcon, color: n.habitColor };
    }
    if (n.habitId) {
      const byId = state.habits.find((h) => h.id === n.habitId);
      if (byId) return { icon: byId.icon, color: byId.color };
    }
    // Match saved historical notifications by habit name inside title/body
    const haystack = `${n.title} ${n.body}`.toLowerCase();
    const matched = state.habits.find((h) => {
      const needle = h.name.trim().toLowerCase();
      return needle.length >= 2 && haystack.includes(needle);
    });
    if (matched) return { icon: matched.icon, color: matched.color };
    return null;
  };

  const renderFallbackIcon = (kind: NotificationKind) => {
    switch (kind) {
      case 'streak':
        return <MiniFlame size={17} color={theme.amber} />;
      case 'milestone':
        return <Award size={17} color={theme.mint} strokeWidth={2.2} />;
      case 'reminder':
        return <Bell size={16} color={theme.brand} strokeWidth={2.1} />;
      default:
        return <Sparkles size={16} color={theme.brand} strokeWidth={2.1} />;
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={[styles.backdrop, getBlurBackdropStyle(theme.isDark)]} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: theme.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: theme.surfaceHover }]} />

          <View style={styles.sheetHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: theme.textPrimary }]}>
                {dict.notifTitle}
              </Text>
              <Text style={[styles.sub, { color: theme.textSecondary }]}>
                {dict.notifSub}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.surfaceSubtle }]}
            >
              <X size={18} color={theme.textSecondary} strokeWidth={2.2} />
            </Pressable>
          </View>

          {state.notifications.length > 0 && (
            <View style={styles.toolbar}>
              <Pressable
                onPress={markAllNotificationsRead}
                disabled={unreadNotifications === 0}
                style={({ pressed }) => [
                  styles.toolBtn,
                  {
                    backgroundColor: theme.surfaceSubtle,
                    opacity: unreadNotifications === 0 ? 0.45 : pressed ? 0.7 : 1,
                  },
                ]}
              >
                <CheckCheck size={14} color={theme.brand} strokeWidth={2.2} />
                <Text style={[styles.toolBtnText, { color: theme.brand }]}>
                  {dict.notifMarkAll}
                </Text>
              </Pressable>

              <Pressable
                onPress={clearNotifications}
                style={({ pressed }) => [
                  styles.toolBtn,
                  {
                    backgroundColor: theme.surfaceSubtle,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Trash2 size={14} color={theme.textSecondary} strokeWidth={2} />
                <Text
                  style={[styles.toolBtnText, { color: theme.textSecondary }]}
                >
                  {dict.notifClear}
                </Text>
              </Pressable>
            </View>
          )}

          <ScrollView
            style={styles.listScroll}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            {state.notifications.length === 0 ? (
              <View style={styles.emptyBox}>
                <View
                  style={[
                    styles.emptyIcon,
                    { backgroundColor: theme.surfaceSubtle },
                  ]}
                >
                  <Bell size={22} color={theme.textSecondary} strokeWidth={1.9} />
                </View>
                <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                  {dict.notifEmpty}
                </Text>
                <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                  {dict.notifEmptySub}
                </Text>
              </View>
            ) : (
              state.notifications.map((n, index) => {
                const habitVisual = resolveHabitVisual(n);
                const habitPastel = habitVisual
                  ? getPastel(habitVisual.color, theme.isDark)
                  : null;
                return (
                <Pressable
                  key={n.id}
                  onPress={() => markNotificationRead(n.id)}
                  style={(statePress) => {
                    const hovered = Boolean((statePress as { hovered?: boolean }).hovered);
                    return [
                      styles.item,
                      WEB_EASE_TRANSITION,
                      {
                        backgroundColor:
                          statePress.pressed || hovered
                            ? theme.surfaceSubtle
                            : 'transparent',
                        borderBottomWidth:
                          index === state.notifications.length - 1
                            ? 0
                            : StyleSheet.hairlineWidth,
                        borderBottomColor: theme.surfaceSubtle,
                      },
                    ];
                  }}
                >
                  <View
                    style={[
                      styles.itemIcon,
                      {
                        backgroundColor: habitPastel
                          ? habitPastel.bgStrong
                          : n.kind === 'streak'
                          ? theme.amberSoft
                          : theme.brandLight,
                      },
                    ]}
                  >
                    {habitVisual && habitPastel ? (
                      <HabitIcon
                        name={habitVisual.icon}
                        size={17}
                        color={habitPastel.fg}
                        strokeWidth={2.1}
                      />
                    ) : (
                      renderFallbackIcon(n.kind)
                    )}
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={styles.itemHead}>
                      <Text
                        style={[styles.itemTitle, { color: theme.textPrimary }]}
                      >
                        {n.title}
                      </Text>
                      {!n.read && (
                        <View
                          style={[
                            styles.unreadDot,
                            { backgroundColor: theme.brand },
                          ]}
                        />
                      )}
                    </View>
                    <Text
                      style={[styles.itemBody, { color: theme.textSecondary }]}
                    >
                      {n.body}
                    </Text>
                    <Text
                      style={[styles.itemTime, { color: theme.textSecondary }]}
                    >
                      {formatNotifTime(n.createdAt, lang)}
                    </Text>
                  </View>
                </Pressable>
                );
              })
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.42)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '78%',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 16,
    paddingBottom: 24,
    gap: 12,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 19,
  },
  sub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },
  toolBtnText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
  },
  listScroll: {
    maxHeight: 380,
  },
  listContent: {
    gap: 2,
    paddingBottom: 8,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRadius: 14,
  },
  itemIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  itemHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemTitle: {
    flex: 1,
    fontFamily: FONTS.semiBold,
    fontSize: 14,
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  itemBody: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  itemTime: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    opacity: 0.7,
    marginTop: 3,
  },
  emptyBox: {
    paddingVertical: 36,
    alignItems: 'center',
    gap: 8,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 15,
  },
  emptySub: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 16,
    lineHeight: 19,
  },
});
