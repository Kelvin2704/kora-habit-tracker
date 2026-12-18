import { Platform } from 'react-native';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface PwaInstallSnapshot {
  canPromptInstall: boolean;
  isStandalone: boolean;
  isIosSafari: boolean;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let listeners: Array<() => void> = [];
let initialized = false;

function computeIsStandalone(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches === true ||
    nav.standalone === true
  );
}

function computeIsIosSafari(): boolean {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) || (ua.includes('Mac') && 'ontouchend' in document);
  return isIos && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
}

function notify() {
  listeners.forEach((fn) => fn());
}

export function initPwaInstallListener(): void {
  if (initialized || Platform.OS !== 'web' || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });

  // Register Service Worker early on web for offline shell + fast standalone launches
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
  }
}

export function getPwaInstallSnapshot(): PwaInstallSnapshot {
  return {
    canPromptInstall: Boolean(deferredPrompt),
    isStandalone: computeIsStandalone(),
    isIosSafari: computeIsIosSafari(),
  };
}

export function subscribePwaInstall(cb: () => void): () => void {
  initPwaInstallListener();
  listeners.push(cb);
  return () => {
    listeners = listeners.filter((l) => l !== cb);
  };
}

export async function triggerPwaInstallPrompt(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredPrompt) return 'unavailable';
  try {
    await deferredPrompt.prompt();
    const res = await deferredPrompt.userChoice;
    if (res.outcome === 'accepted') {
      deferredPrompt = null;
      notify();
    }
    return res.outcome;
  } catch {
    return 'unavailable';
  }
}
