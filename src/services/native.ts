import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

export function isNativeAndroid(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export async function hideSplashSafe(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await SplashScreen.hide();
  } catch {
    // ignore
  }
}

export async function configureStatusBar(mode: 'liquid_glass' | 'light_high_contrast'): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    if (mode === 'light_high_contrast') {
      await StatusBar.setOverlaysWebView({ overlay: false });
      await StatusBar.setStyle({ style: Style.Light });
      await StatusBar.setBackgroundColor({ color: '#FFFFFF' });
    } else {
      await StatusBar.setOverlaysWebView({ overlay: true });
      await StatusBar.setStyle({ style: Style.Dark });
      await StatusBar.setBackgroundColor({ color: '#060913' });
    }
  } catch {
    // ignore in unsupported webview
  }
}

export async function triggerHaptic(
  kind: 'light' | 'medium' | 'heavy' | 'success',
  enabled: boolean = true
): Promise<void> {
  if (!enabled) return;
  try {
    if (isNativeAndroid()) {
      if (kind === 'success') {
        await Haptics.notification({ type: NotificationType.Success });
      } else {
        const style =
          kind === 'light'
            ? ImpactStyle.Light
            : kind === 'medium'
              ? ImpactStyle.Medium
              : ImpactStyle.Heavy;
        await Haptics.impact({ style });
      }
      return;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const pattern =
        kind === 'light' ? 18 : kind === 'medium' ? 35 : kind === 'heavy' ? 60 : [30, 40, 60];
      navigator.vibrate(pattern);
    }
  } catch {
    // Graceful silent downgrade
  }
}

export async function exportFileOffline(
  filename: string,
  content: string,
  mimeType: string = 'application/json'
): Promise<{ savedPath: string; method: 'native_documents' | 'web_download' }> {
  if (isNativeAndroid()) {
    try {
      const result = await Filesystem.writeFile({
        path: `FitForgePro/${filename}`,
        data: content,
        directory: Directory.Documents,
        encoding: Encoding.UTF8,
        recursive: true,
      });
      return { savedPath: result.uri || `Documents/FitForgePro/${filename}`, method: 'native_documents' };
    } catch {
      // fall through to web download
    }
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { savedPath: filename, method: 'web_download' };
}

export async function shareTextOrBackup(
  title: string,
  text: string,
  fileUri?: string
): Promise<'shared' | 'copied' | 'failed'> {
  if (isNativeAndroid()) {
    try {
      await Share.share({
        title,
        text,
        url: fileUri,
        dialogTitle: title,
      });
      return 'shared';
    } catch {
      // fallback below
    }
  }

  try {
    if (typeof navigator !== 'undefined' && navigator.share) {
      await navigator.share({ title, text });
      return 'shared';
    }
  } catch {
    // fallback to clipboard
  }

  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return 'copied';
    }
  } catch {
    // ignore
  }
  return 'failed';
}

export function playRestCompleteTone(enabled: boolean = true): void {
  if (!enabled) return;
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs = [587.33, 880]; // D5 -> A5 pleasant glass chime
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.38);
    });
  } catch {
    // ignore audio restrictions
  }
}

export function subscribeAppResume(onResume: () => void): () => void {
  const handleVisibility = () => {
    if (document.visibilityState === 'visible') {
      onResume();
    }
  };
  document.addEventListener('visibilitychange', handleVisibility);

  let removeCapListener: (() => void) | null = null;
  if (isNativeAndroid()) {
    try {
      CapApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) onResume();
      }).then((handle) => {
        removeCapListener = () => {
          handle.remove().catch(() => {});
        };
      });
    } catch {
      // ignore
    }
  }

  return () => {
    document.removeEventListener('visibilitychange', handleVisibility);
    if (removeCapListener) removeCapListener();
  };
}

export class WakeLockController {
  private sentinel: WakeLockSentinel | null = null;
  private active = false;

  async request(): Promise<void> {
    this.active = true;
    try {
      if (typeof navigator !== 'undefined' && 'wakeLock' in navigator && navigator.wakeLock) {
        this.sentinel = await navigator.wakeLock.request('screen');
        this.sentinel.addEventListener('release', () => {
          this.sentinel = null;
        });
      }
    } catch {
      // Graceful fallback
    }
  }

  async release(): Promise<void> {
    this.active = false;
    try {
      if (this.sentinel) {
        await this.sentinel.release();
        this.sentinel = null;
      }
    } catch {
      // ignore
    }
  }

  async handleVisibilityChange(): Promise<void> {
    if (typeof document === 'undefined') return;
    if (document.visibilityState === 'visible' && this.active && !this.sentinel) {
      await this.request();
    } else if (document.visibilityState === 'hidden' && this.sentinel) {
      try {
        await this.sentinel.release();
        this.sentinel = null;
      } catch {
        // ignore
      }
    }
  }
}
