import { createSignal } from 'solid-js';

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform?: string }>;
};

const [promptEvent, setPromptEvent] = createSignal<InstallPromptEvent | null>(null);
const [installed, setInstalled] = createSignal(false);

let started = false;

function checkStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaStandalone = window.matchMedia?.('(display-mode: standalone)').matches;
  // iOS Safari exposes navigator.standalone (not in the TS DOM types).
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return !!mediaStandalone || iosStandalone;
}

/** True on iPhone / iPad / iPod (iPadOS reports itself as a touch Mac). */
export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const iPadOs = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  return /iPad|iPhone|iPod/.test(ua) || iPadOs;
}

export const isStandalone = () => installed() || checkStandalone();

/** On iOS every browser uses WebKit; Safari is the reliable one for Add to Home Screen. */
export function isIosOtherBrowser(): boolean {
  if (!isIosDevice() || typeof navigator === 'undefined') return false;
  return /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|GSA/i.test(navigator.userAgent);
}

/** Listen for the browser's "you can install this app" signal. */
export function initInstallPrompt(): void {
  if (started || typeof window === 'undefined') return;
  started = true;

  if (checkStandalone()) {
    setInstalled(true);
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    setPromptEvent(e as InstallPromptEvent);
  });

  window.addEventListener('appinstalled', () => {
    setInstalled(true);
    setPromptEvent(null);
  });
}

/** Chromium-style one-tap install is available (Chrome, Edge, Android). */
export const canInstall = () => promptEvent() !== null && !isStandalone();

/** iOS/iPadOS: no install prompt API — show "Add to Home Screen" instructions instead. */
export const needsIosInstallHelp = () => isIosDevice() && !canInstall() && !isStandalone();

export async function promptInstall(): Promise<void> {
  const ev = promptEvent();
  if (!ev) return;
  try {
    await ev.prompt();
    await ev.userChoice;
  } catch {
    // ignore: browser dismissed or unsupported
  }
  setPromptEvent(null);
}
