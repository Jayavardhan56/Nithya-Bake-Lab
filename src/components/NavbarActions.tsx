'use client';

import { useTheme } from 'next-themes';
import { Sun, Moon, Download, Share, PlusSquare, X } from 'lucide-react';
import { useEffect, useState, useSyncExternalStore } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const emptySubscribe = () => () => {};

function useIsMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function NavbarActions() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useIsMounted();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);

  const isIosNotStandalone =
    mounted &&
    typeof window !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !window.matchMedia('(display-mode: standalone)').matches;

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') setDeferredPrompt(null);
      return;
    }
    if (isIosNotStandalone) {
      setShowIosGuide(true);
    }
  };

  if (!mounted) {
    return <div className="w-9 h-9 rounded-full border border-[#E8DFD3] dark:border-[#2C2420]" />;
  }

  const isDark = resolvedTheme === 'dark';

  return (
    <>
      <div className="flex items-center gap-2">
        {(deferredPrompt || isIosNotStandalone) && (
          <button
            type="button"
            onClick={handleInstall}
            className="btn-tactile btn-shine flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#1C1613] text-[#F2CA7A] dark:bg-[#C89236] dark:text-[#110E0D] shadow-sm"
            title="Install Nithya Bake Lab App"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Install App</span>
            <span className="sm:hidden">Install</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setTheme(isDark ? 'light' : 'dark')}
          className="btn-tactile p-2 rounded-full border border-[#E8DFD3] dark:border-[#2C2420] bg-white/90 dark:bg-[#191513]/90 hover:border-[#C89236]/60 transition"
          aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-[#4C413A]" />
          )}
        </button>
      </div>

      {showIosGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 animate-fade-in"
          onClick={() => setShowIosGuide(false)}
        >
          <div
            className="bg-white dark:bg-[#191513] w-full max-w-sm rounded-3xl border border-[#E8DFD3] dark:border-[#2C2420] p-6 space-y-4 shadow-2xl animate-drawer-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg">Install on iPhone / iPad</h3>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                className="p-1.5 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#6F6259] dark:text-stone-400 leading-relaxed">
              Add Nithya Bake Lab to your home screen for quick cake ordering and live order tracking:
            </p>
            <ol className="space-y-2.5 text-xs text-[#1C1613] dark:text-stone-200">
              <li className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-[#B47D22] dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Share className="w-3.5 h-3.5" />
                </span>
                <span>
                  Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-[#B47D22] dark:text-amber-400 flex items-center justify-center shrink-0">
                  <PlusSquare className="w-3.5 h-3.5" />
                </span>
                <span>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="btn-tactile w-full py-2.5 rounded-xl bg-[#1C1613] dark:bg-[#C89236] text-white dark:text-[#110E0D] text-xs font-bold"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
