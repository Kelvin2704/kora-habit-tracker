import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from '../types/habit';
import { getTodayKey } from '../utils/dates';
import {
  getHabitReminderTimes,
  getHabitSlots,
  getSlotValue,
  isHabitLogComplete,
} from '../utils/schedule';
import {
  getSupabaseFunctionsBaseUrl,
  getSupabasePublicKey,
  supabase,
  VAPID_PUBLIC_KEY,
} from './supabase';

const PUSH_CLIENT_TOKEN_KEY = 'kora_push_client_token_v1';

export interface WebPushReminderItem {
  habitId: string;
  habitName: string;
  slots: string[];
  detail: string;
  days: number[];
  createdAt: string;
}

export type WebPushStateStatus =
  | 'unsupported'
  | 'denied'
  | 'subscribed'
  | 'ready';

function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray.buffer;
}

async function getOrCreateClientToken(): Promise<string> {
  try {
    const existing = await AsyncStorage.getItem(PUSH_CLIENT_TOKEN_KEY);
    if (existing) return existing;
    const generated = `kora_${Date.now().toString(36)}_${Math.random()
      .toString(36)
      .slice(2, 12)}`;
    await AsyncStorage.setItem(PUSH_CLIENT_TOKEN_KEY, generated);
    return generated;
  } catch {
    return `kora_${Date.now().toString(36)}`;
  }
}

export function isWebPushSupported(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  return (
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window &&
    Boolean(VAPID_PUBLIC_KEY)
  );
}

export async function getWebPushStatus(): Promise<WebPushStateStatus> {
  if (!isWebPushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  try {
    const reg = await navigator.serviceWorker.getRegistration('/sw.js');
    if (!reg) return 'ready';
    const sub = await reg.pushManager.getSubscription();
    return sub ? 'subscribed' : 'ready';
  } catch {
    return 'ready';
  }
}

function buildRemindersSnapshot(state: AppState) {
  const todayKey = getTodayKey();
  const minUnit = state.settings.language === 'vi' ? 'phút' : 'min';

  const reminders: WebPushReminderItem[] = state.habits
    .filter((h) => !h.archived && h.reminderEnabled !== false)
    .map((h) => {
      const slots = getHabitReminderTimes(h);
      const detail =
        h.type === 'counter' ? `${h.target} ${h.unit}` : `${h.duration} ${minUnit}`;
      return {
        habitId: h.id,
        habitName: h.name,
        slots,
        detail,
        days: h.days,
        createdAt: h.createdAt || state.profile.createdAt || todayKey,
      };
    })
    .filter((item) => item.slots.length > 0);

  const completedSlotKeys: string[] = [];
  const todayLogs = state.logs[todayKey] ?? {};

  state.habits.forEach((h) => {
    if (h.archived) return;
    const log = todayLogs[h.id];
    if (!log) return;
    if (log.skipped || isHabitLogComplete(h, log)) {
      getHabitReminderTimes(h).forEach((slot) => {
        completedSlotKeys.push(`${h.id}:${slot}`);
      });
      return;
    }
    const slots = getHabitSlots(h);
    slots.forEach((slot) => {
      if (getSlotValue(log, slot) >= slot.target) {
        completedSlotKeys.push(`${h.id}:${slot.time}`);
      }
    });
  });

  return {
    reminders,
    completedTodayDate: todayKey,
    completedSlotKeys,
  };
}

async function postPushRegister(
  action: 'upsert' | 'delete',
  subscription: PushSubscription,
  state?: AppState
): Promise<{ ok: boolean; error?: string }> {
  const baseUrl = getSupabaseFunctionsBaseUrl();
  const publicKey = getSupabasePublicKey();
  if (!baseUrl || !publicKey) return { ok: false, error: 'Missing Supabase config' };

  const clientToken = await getOrCreateClientToken();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  const subJson = subscription.toJSON();
  const endpoint = subscription.endpoint;
  const p256dh = subJson.keys?.p256dh ?? '';
  const auth = subJson.keys?.auth ?? '';

  const snapshot = state ? buildRemindersSnapshot(state) : undefined;

  const res = await fetch(`${baseUrl}/push-register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: publicKey,
      Authorization: session?.access_token
        ? `Bearer ${session.access_token}`
        : `Bearer ${publicKey}`,
    },
    body: JSON.stringify({
      action,
      clientToken,
      subscription: { endpoint, p256dh, auth },
      displayName: state?.profile.name.trim() ?? '',
      language: state?.settings.language ?? 'vi',
      timezoneOffsetMinutes: new Date().getTimezoneOffset(),
      notificationsEnabled: state?.settings.notificationsEnabled ?? true,
      reminders: snapshot?.reminders ?? [],
      completedTodayDate: snapshot?.completedTodayDate,
      completedSlotKeys: snapshot?.completedSlotKeys ?? [],
    }),
  });

  if (!res.ok) {
    const msg = await res.text().catch(() => 'Failed to sync push subscription');
    return { ok: false, error: msg };
  }
  return { ok: true };
}

export async function enableWebPushForBrowser(
  state: AppState
): Promise<{ ok: boolean; status: WebPushStateStatus; error?: string }> {
  if (!isWebPushSupported()) {
    return { ok: false, status: 'unsupported', error: 'Browser does not support Web Push' };
  }

  const permission =
    Notification.permission === 'granted'
      ? 'granted'
      : await Notification.requestPermission();

  if (permission !== 'granted') {
    return {
      ok: false,
      status: permission === 'denied' ? 'denied' : 'ready',
      error: 'Notification permission not granted',
    };
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    await navigator.serviceWorker.ready;

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
    }

    const res = await postPushRegister('upsert', subscription, state);
    if (!res.ok) {
      return { ok: false, status: 'ready', error: res.error };
    }
    return { ok: true, status: 'subscribed' };
  } catch (err) {
    return {
      ok: false,
      status: 'ready',
      error: err instanceof Error ? err.message : 'Push subscription failed',
    };
  }
}

export async function syncWebPushSchedule(state: AppState): Promise<void> {
  if (!isWebPushSupported() || Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker.getRegistration('/sw.js');
    if (!reg) return;
    const subscription = await reg.pushManager.getSubscription();
    if (!subscription) return;
    await postPushRegister('upsert', subscription, state);
  } catch {
    // Silent background schedule sync
  }
}

export async function disableWebPushForBrowser(): Promise<void> {
  if (!isWebPushSupported()) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration('/sw.js');
    if (!reg) return;
    const subscription = await reg.pushManager.getSubscription();
    if (!subscription) return;
    await postPushRegister('delete', subscription);
    await subscription.unsubscribe();
  } catch {
    // Silent cleanup
  }
}

export async function sendBackgroundPushTest(state: AppState): Promise<{ ok: boolean; error?: string }> {
  if (!isWebPushSupported()) return { ok: false, error: 'Unsupported' };
  const baseUrl = getSupabaseFunctionsBaseUrl();
  const publicKey = getSupabasePublicKey();
  if (!baseUrl || !publicKey) return { ok: false, error: 'Missing Supabase config' };

  const enableRes = await enableWebPushForBrowser(state);
  if (!enableRes.ok) {
    return { ok: false, error: enableRes.error };
  }

  const reg = await navigator.serviceWorker.getRegistration('/sw.js');
  const subscription = await reg?.pushManager.getSubscription();
  if (!subscription) return { ok: false, error: 'No subscription found' };

  const clientToken = await getOrCreateClientToken();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;

  const res = await fetch(`${baseUrl}/push-dispatch`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: publicKey,
      Authorization: session?.access_token
        ? `Bearer ${session.access_token}`
        : `Bearer ${publicKey}`,
    },
    body: JSON.stringify({
      mode: 'test',
      endpoint: subscription.endpoint,
      clientToken,
    }),
  });

  if (!res.ok) {
    const msg = await res.text().catch(() => 'Dispatch test failed');
    return { ok: false, error: msg };
  }
  return { ok: true };
}

export async function dispatchPodCheerWebPush(params: {
  podId: string;
  targetUserId: string;
  senderName: string;
  emoji: '👏' | '🔥' | '👋';
}): Promise<void> {
  if (Platform.OS !== 'web') return;
  const baseUrl = getSupabaseFunctionsBaseUrl();
  const publicKey = getSupabasePublicKey();
  if (!baseUrl || !publicKey || !supabase) return;

  try {
    const session = (await supabase.auth.getSession()).data.session;
    if (!session?.access_token) return;
    await fetch(`${baseUrl}/push-dispatch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: publicKey,
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        mode: 'pod_cheer',
        podId: params.podId,
        targetUserId: params.targetUserId,
        senderName: params.senderName,
        emoji: params.emoji,
      }),
    });
  } catch {
    // non-blocking background push
  }
}

export async function dispatchPodNoteWebPush(params: {
  podId: string;
  senderName: string;
  notePreview: string;
}): Promise<void> {
  if (Platform.OS !== 'web') return;
  const baseUrl = getSupabaseFunctionsBaseUrl();
  const publicKey = getSupabasePublicKey();
  if (!baseUrl || !publicKey || !supabase) return;

  try {
    const session = (await supabase.auth.getSession()).data.session;
    if (!session?.access_token) return;
    await fetch(`${baseUrl}/push-dispatch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: publicKey,
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        mode: 'pod_note',
        podId: params.podId,
        senderName: params.senderName,
        notePreview: params.notePreview,
      }),
    });
  } catch {
    // non-blocking background push
  }
}
