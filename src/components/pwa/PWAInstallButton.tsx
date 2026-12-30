'use client';

import { useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { cn } from '@/lib/utils';

interface PWAInstallButtonProps {
  variant?: 'menu' | 'footer' | 'drawer';
  onAction?: () => void;
  className?: string;
}

export function PWAInstallButton({
  variant = 'menu',
  onAction,
  className,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isDismissed, install, dismiss } =
    usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Never show when already running as an installed standalone PWA or dismissed
  if (isInstalled || isDismissed) return null;

  // Show when Chromium/Android offers native prompt OR on iOS Safari
  if (!isInstallable && !isIOS) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onAction?.();
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'menu' && (
        <div className={cn('flex items-center gap-1', className)}>
          <button
            type="button"
            role="menuitem"
            onClick={() => void handleClick()}
            className="flex min-h-[44px] flex-1 cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-[#1A1C1E] transition-colors hover:bg-[#FAF9F6] hover:text-[#CB333B]"
          >
            <Download className="h-4 w-4 shrink-0 text-[#00A3AD]" />
            <span>Install WWME DOP App</span>
          </button>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss install option"
            title="Dismiss"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#53565A]/55 transition-colors hover:bg-gray-100 hover:text-[#53565A]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {variant === 'drawer' && (
        <div
          className={cn(
            'flex items-center gap-1.5 rounded-xl border border-[#00A3AD]/25 bg-white px-2.5 py-1.5',
            className
          )}
        >
          <button
            type="button"
            onClick={() => void handleClick()}
            className="flex min-h-[36px] flex-1 cursor-pointer items-center gap-2 text-left text-xs font-semibold text-[#1A1C1E] hover:text-[#CB333B]"
          >
            <Download className="h-3.5 w-3.5 shrink-0 text-[#00A3AD]" />
            <span>Install WWME DOP App</span>
          </button>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss install prompt"
            className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#53565A]/55 hover:bg-gray-100 hover:text-[#53565A]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {variant === 'footer' && (
        <span className={cn('inline-flex items-center gap-1.5', className)}>
          <button
            type="button"
            onClick={() => void handleClick()}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#53565A] underline underline-offset-2 transition-colors hover:text-[#00A3AD]"
          >
            <Download className="h-3.5 w-3.5 text-[#00A3AD]" />
            Install WWME DOP App
          </button>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss install option"
            title="Dismiss"
            className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded text-[#53565A]/50 hover:text-[#53565A]"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-gray-200 border-t-4 border-t-[#CB333B] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="ios-install-title"
                  className="font-heading text-base font-semibold text-[#1A1C1E]"
                >
                  Install WWME DOP on iPhone / iPad
                </h3>
                <p className="mt-1 text-xs text-[#53565A]">
                  Add the portal to your Home Screen in two quick steps:
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install instructions"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#53565A]/70 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ol className="mt-4 space-y-3 text-sm text-[#1A1C1E]">
              <li className="flex items-center gap-3 rounded-xl bg-[#FAF9F6] px-3 py-2.5">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#00A3AD] shadow-2xs">
                  <Share className="h-4 w-4" />
                </span>
                <span>
                  1. Tap the <strong>Share</strong> button in Safari.
                </span>
              </li>
              <li className="flex items-center gap-3 rounded-xl bg-[#FAF9F6] px-3 py-2.5">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#CB333B] shadow-2xs">
                  <PlusSquare className="h-4 w-4" />
                </span>
                <span>
                  2. Scroll down and tap <strong>Add to Home Screen</strong>.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => {
                setShowIOSGuide(false);
                onAction?.();
              }}
              className="mt-5 w-full cursor-pointer rounded-xl bg-[#CB333B] py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
