'use client';

import { useEffect } from 'react';

export const INSTALL_READY_EVENT = 'tigerstream:install-ready';

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

declare global {
  interface Window {
    __tsInstallPrompt?: InstallPrompt | null;
  }
}

/** Registers the service worker and keeps the browser's install prompt for the Settings button. */
export function PwaRegister() {
  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      window.__tsInstallPrompt = e as InstallPrompt;
      window.dispatchEvent(new Event(INSTALL_READY_EVENT));
    };
    const onInstalled = () => {
      window.__tsInstallPrompt = null;
      window.dispatchEvent(new Event(INSTALL_READY_EVENT));
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);
  return null;
}
