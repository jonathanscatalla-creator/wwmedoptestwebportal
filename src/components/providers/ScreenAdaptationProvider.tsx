'use client';

import { useEffect } from 'react';

export type DeviceFormFactor =
  | 'foldable-cover'
  | 'bar-phone'
  | 'bar-phone-landscape'
  | 'foldable-unfolded'
  | 'tablet'
  | 'desktop';

export type TextScalePreference = 'normal' | 'lg' | 'xl';
export const TEXT_SCALE_STORAGE_KEY = 'wwme_text_scale';

export type ViewportViewMode = 'desktop' | 'tablet' | 'phone';
export const VIEWPORT_MODE_STORAGE_KEY = 'wwme_viewport_view_mode';
export const VIEWPORT_MODE_EVENT = 'wwme-viewport-mode-change';

export function isValidViewportViewMode(value: unknown): value is ViewportViewMode {
  return value === 'desktop' || value === 'tablet' || value === 'phone';
}

export function readSavedViewportMode(): ViewportViewMode | null {
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.localStorage.getItem(VIEWPORT_MODE_STORAGE_KEY);
    if (isValidViewportViewMode(saved)) return saved;
  } catch {
    // Ignore storage access errors in restricted iframes
  }
  return null;
}

export function detectDefaultViewportMode(): ViewportViewMode {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 640) return 'phone';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

export function applyViewportViewMode(mode: ViewportViewMode, persist = true): void {
  if (typeof window === 'undefined') return;
  document.documentElement.dataset.viewMode = mode;
  if (persist) {
    try {
      window.localStorage.setItem(VIEWPORT_MODE_STORAGE_KEY, mode);
    } catch {
      // Ignore storage access errors in restricted iframes
    }
  }
  window.dispatchEvent(new CustomEvent<ViewportViewMode>(VIEWPORT_MODE_EVENT, { detail: mode }));
}

function detectDeviceFormFactor(): {
  device: DeviceFormFactor;
  orientation: 'portrait' | 'landscape';
} {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = window.devicePixelRatio || 1;
  const orientation: 'portrait' | 'landscape' = w >= h ? 'landscape' : 'portrait';
  const aspect = h > 0 ? w / h : 1;

  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const hasHover = window.matchMedia('(hover: hover)').matches;
  const hasTouch = navigator.maxTouchPoints > 0;
  const ua = navigator.userAgent || '';
  const isMobileOrTabletUA = /Android|iPhone|iPad|iPod|Mobile|SM-F9|Fold|Tablet/i.test(ua);
  const hasDualSegment =
    window.matchMedia('(horizontal-viewport-segments: 2)').matches ||
    window.matchMedia('(vertical-viewport-segments: 2)').matches;

  // Distinguish touch-primary handhelds/foldables/tablets from mouse/trackpad desktops & laptops
  const isTouchPrimary = isMobileOrTabletUA || isCoarsePointer || (!hasHover && hasTouch);

  if (!isTouchPrimary) {
    return { device: 'desktop', orientation };
  }

  if (w < 360) {
    return { device: 'foldable-cover', orientation };
  }

  if (orientation === 'landscape' && h <= 500) {
    return { device: 'bar-phone-landscape', orientation };
  }

  if (w < 640) {
    return { device: 'bar-phone', orientation };
  }

  // Unfolded foldables (e.g. Samsung Galaxy Z Fold6, Pixel Fold, OnePlus Open)
  // have a near-square aspect ratio (0.65–1.55), dual segments, or high DPR compact glass
  const isNearSquare = aspect >= 0.65 && aspect <= 1.55;
  const isCompactHighDpi = dpr >= 2 && Math.max(w, h) <= 1500;

  if (hasDualSegment || isNearSquare || isCompactHighDpi) {
    return { device: 'foldable-unfolded', orientation };
  }

  return { device: 'tablet', orientation };
}

/**
 * Automatically detects the user's active screen form factor (bar phone,
 * foldable cover screen, unfolded foldable in portrait/landscape, tablet, or desktop)
 * and syncs manual Desktop / Tablet / Phone view mode selections on `<html>`.
 */
export function ScreenAdaptationProvider() {
  useEffect(() => {
    const apply = () => {
      const { device, orientation } = detectDeviceFormFactor();
      const root = document.documentElement;
      root.dataset.device = device;
      root.dataset.orientation = orientation;

      const savedViewMode = readSavedViewportMode();
      root.dataset.viewMode = savedViewMode ?? detectDefaultViewportMode();
    };

    try {
      const savedScale = window.localStorage.getItem(TEXT_SCALE_STORAGE_KEY);
      if (savedScale === 'lg' || savedScale === 'xl') {
        document.documentElement.dataset.textScale = savedScale;
      } else {
        delete document.documentElement.dataset.textScale;
      }
    } catch {
      // Ignore storage access errors in restricted browsers
    }

    apply();

    window.addEventListener('resize', apply, { passive: true });
    window.addEventListener('orientationchange', apply, { passive: true });
    window.visualViewport?.addEventListener('resize', apply, { passive: true });

    const pointerMq = window.matchMedia('(pointer: coarse)');
    pointerMq.addEventListener('change', apply);

    return () => {
      window.removeEventListener('resize', apply);
      window.removeEventListener('orientationchange', apply);
      window.visualViewport?.removeEventListener('resize', apply);
      pointerMq.removeEventListener('change', apply);
    };
  }, []);

  return null;
}
