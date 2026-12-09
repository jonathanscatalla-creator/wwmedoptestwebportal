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
export type ViewportViewPreference = 'auto' | ViewportViewMode;

/**
 * Use a dedicated v2 storage key so every device defaults to `'auto'`
 * (hardware-aware detection) unless the user explicitly chooses a manual
 * Desktop / Tablet / Phone override.
 */
export const VIEWPORT_PREF_STORAGE_KEY = 'wwme_viewport_view_pref';
export const VIEWPORT_MODE_STORAGE_KEY = 'wwme_viewport_view_mode';
export const VIEWPORT_MODE_EVENT = 'wwme-viewport-mode-change';

export interface ViewportModeChangeDetail {
  preference: ViewportViewPreference;
  resolved: ViewportViewMode;
  device: DeviceFormFactor;
  orientation: 'portrait' | 'landscape';
}

export function isValidViewportViewMode(value: unknown): value is ViewportViewMode {
  return value === 'desktop' || value === 'tablet' || value === 'phone';
}

export function isValidViewportPreference(value: unknown): value is ViewportViewPreference {
  return value === 'auto' || isValidViewportViewMode(value);
}

export function readSavedViewportPreference(): ViewportViewPreference {
  if (typeof window === 'undefined') return 'auto';
  try {
    const saved = window.localStorage.getItem(VIEWPORT_PREF_STORAGE_KEY);
    if (isValidViewportPreference(saved)) return saved;
  } catch {
    // Ignore storage access errors in restricted iframes
  }
  return 'auto';
}

export function readSavedViewportMode(): ViewportViewMode | null {
  const pref = readSavedViewportPreference();
  return pref === 'auto' ? null : pref;
}

export function detectDeviceFormFactor(): {
  device: DeviceFormFactor;
  orientation: 'portrait' | 'landscape';
} {
  if (typeof window === 'undefined') {
    return { device: 'desktop', orientation: 'landscape' };
  }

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
  // Modern iPadOS reports "Macintosh" in UA while exposing multi-touch points
  const isIPadOSDesktopUA = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
  const hasDualSegment =
    window.matchMedia('(horizontal-viewport-segments: 2)').matches ||
    window.matchMedia('(vertical-viewport-segments: 2)').matches;

  // Distinguish touch-primary handhelds/foldables/tablets from mouse/trackpad desktops & laptops
  const isTouchPrimary =
    isMobileOrTabletUA || isIPadOSDesktopUA || isCoarsePointer || (!hasHover && hasTouch);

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
  const isCompactHighDpi = dpr >= 2 && Math.max(w, h) <= 1500 && Math.min(w, h) < 920;

  if (hasDualSegment || (isNearSquare && Math.max(w, h) <= 1100) || isCompactHighDpi) {
    return { device: 'foldable-unfolded', orientation };
  }

  return { device: 'tablet', orientation };
}

/**
 * Automatically resolves the optimal `ViewportViewMode` (`'phone'`, `'tablet'`, or `'desktop'`)
 * using both hardware form-factor detection (touch/pointer, orientation, foldable segments,
 * iPadOS multi-touch, DPR) and current viewport dimensions (so resized desktop browser windows
 * also adapt fluidly).
 */
export function detectDefaultViewportMode(): ViewportViewMode {
  if (typeof window === 'undefined') return 'desktop';
  const { device } = detectDeviceFormFactor();
  const w = window.innerWidth;

  if (
    device === 'foldable-cover' ||
    device === 'bar-phone' ||
    device === 'bar-phone-landscape'
  ) {
    return 'phone';
  }

  if (device === 'foldable-unfolded' || device === 'tablet') {
    return 'tablet';
  }

  // Mouse/trackpad desktop or laptop window — adapt cleanly if resized narrow
  if (w < 640) return 'phone';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

export function resolveActiveViewportState(prefOverride?: ViewportViewPreference): ViewportModeChangeDetail {
  const preference = prefOverride ?? readSavedViewportPreference();
  const { device, orientation } = detectDeviceFormFactor();
  const autoMode = detectDefaultViewportMode();
  const resolved: ViewportViewMode = preference === 'auto' ? autoMode : preference;
  return { preference, resolved, device, orientation };
}

export function applyViewportPreference(
  preference: ViewportViewPreference,
  persist = true
): ViewportModeChangeDetail {
  const detail = resolveActiveViewportState(preference);
  if (typeof window === 'undefined') return detail;

  const root = document.documentElement;
  root.dataset.device = detail.device;
  root.dataset.orientation = detail.orientation;
  root.dataset.viewPref = detail.preference;
  root.dataset.viewMode = detail.resolved;

  if (persist) {
    try {
      window.localStorage.setItem(VIEWPORT_PREF_STORAGE_KEY, detail.preference);
      if (detail.preference === 'auto') {
        window.localStorage.removeItem(VIEWPORT_MODE_STORAGE_KEY);
      } else {
        window.localStorage.setItem(VIEWPORT_MODE_STORAGE_KEY, detail.preference);
      }
    } catch {
      // Ignore storage access errors in restricted iframes
    }
  }

  window.dispatchEvent(
    new CustomEvent<ViewportModeChangeDetail>(VIEWPORT_MODE_EVENT, { detail })
  );
  return detail;
}

/** Backwards-compatible helper for callers passing an explicit ViewportViewMode. */
export function applyViewportViewMode(mode: ViewportViewMode, persist = true): void {
  applyViewportPreference(mode, persist);
}

/**
 * Automatically detects the user's active screen form factor (bar phone,
 * foldable cover screen, unfolded foldable in portrait/landscape, tablet/iPad, or desktop)
 * and syncs `Auto (Detected)` or manual Desktop / Tablet / Phone view mode on `<html>`.
 */
export function ScreenAdaptationProvider() {
  useEffect(() => {
    const apply = () => {
      applyViewportPreference(readSavedViewportPreference(), false);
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

    // Clear legacy v1 key once so previously-defaulted sessions automatically switch to Auto
    try {
      if (!window.localStorage.getItem(VIEWPORT_PREF_STORAGE_KEY)) {
        window.localStorage.removeItem(VIEWPORT_MODE_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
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
