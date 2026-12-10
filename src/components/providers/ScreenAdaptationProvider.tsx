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

export const VIEWPORT_PREF_STORAGE_KEY = 'wwme_viewport_view_pref';
export const VIEWPORT_MODE_STORAGE_KEY = 'wwme_viewport_view_mode';
export const VIEWPORT_MODE_EVENT = 'wwme-viewport-mode-change';

export interface ViewportModeChangeDetail {
  preference: ViewportViewPreference;
  resolved: ViewportViewMode;
  device: DeviceFormFactor;
  orientation: 'portrait' | 'landscape';
}

interface NavigatorUADataLike {
  mobile?: boolean;
  platform?: string;
  getHighEntropyValues?: (hints: string[]) => Promise<{
    model?: string;
    platform?: string;
    mobile?: boolean;
  }>;
}

interface NavigatorWithUAData extends Navigator {
  userAgentData?: NavigatorUADataLike;
}

const FOLDABLE_UA_PATTERN =
  /SM-F9|SM-F7|Fold|Flip|Pixel\s*Fold|OnePlus\s*Open|Magic\s*V|Mate\s*X|MIX\s*Fold|Find\s*N|X\s*Fold|Razr/i;

const MOBILE_OR_TABLET_UA_PATTERN =
  /Android|iPhone|iPad|iPod|Mobile|Tablet|SM-F9|SM-F7|Fold|Flip|Magic\s*V|Mate\s*X|Find\s*N|Razr/i;

let cachedHighEntropyHints: {
  isAndroidOrIOS: boolean;
  isFoldableModel: boolean;
} = {
  isAndroidOrIOS: false,
  isFoldableModel: false,
};

export function isValidViewportViewMode(value: unknown): value is ViewportViewMode {
  return value === 'desktop' || value === 'tablet' || value === 'phone';
}

export function isValidViewportPreference(value: unknown): value is ViewportViewPreference {
  return value === 'auto' || isValidViewportViewMode(value);
}

export function readSavedViewportPreference(): ViewportViewPreference {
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
  const screenW = window.screen?.width || w;
  const screenH = window.screen?.height || h;
  const dpr = window.devicePixelRatio || 1;
  const orientation: 'portrait' | 'landscape' = w >= h ? 'landscape' : 'portrait';

  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const hasAnyCoarsePointer = window.matchMedia('(any-pointer: coarse)').matches;
  const hasHover = window.matchMedia('(hover: hover)').matches;
  const hasTouch = navigator.maxTouchPoints > 0;
  const hasMultiTouch = navigator.maxTouchPoints > 1;
  const ua = navigator.userAgent || '';
  const uaData = (navigator as NavigatorWithUAData).userAgentData;

  const isExplicitFoldableUA =
    FOLDABLE_UA_PATTERN.test(ua) || cachedHighEntropyHints.isFoldableModel;
  const isMobileOrTabletUA =
    MOBILE_OR_TABLET_UA_PATTERN.test(ua) || cachedHighEntropyHints.isAndroidOrIOS;
  const isUADataMobileOrAndroid =
    uaData?.mobile === true ||
    /Android|iOS/i.test(uaData?.platform ?? '');

  // Modern iPadOS reports "Macintosh" in UA while exposing multi-touch points
  const isIPadOSDesktopUA = /Macintosh/i.test(ua) && hasMultiTouch;

  // Chrome & Samsung Internet on Android foldables/tablets frequently enable "Desktop site"
  // automatically on inner screens, spoofing "X11; Linux x86_64" while keeping multi-touch/coarse input.
  const isAndroidDesktopSiteUA =
    /Linux/i.test(ua) && !/CrOS/i.test(ua) && (hasMultiTouch || hasAnyCoarsePointer);

  const hasDualSegment =
    window.matchMedia('(horizontal-viewport-segments: 2)').matches ||
    window.matchMedia('(vertical-viewport-segments: 2)').matches;

  // When a mobile/foldable browser enables "Desktop site", window.innerWidth is artificially
  // inflated (e.g. 980px–1180px) beyond the device's real physical CSS screen width.
  const isViewportInflatedByDesktopSite =
    hasTouch && screenW > 0 && w > screenW * 1.05;

  const screenMin = Math.min(screenW, screenH);
  const screenMax = Math.max(screenW, screenH);
  const screenAspect = screenMin > 0 ? screenMax / screenMin : 1;

  // Compact touch handhelds (explicitly excluding Windows/macOS/ChromeOS touch laptops)
  const isDesktopOS = /Windows NT|Macintosh|CrOS/i.test(ua) && !isIPadOSDesktopUA;
  const isCompactTouchHandheld =
    !isDesktopOS &&
    hasTouch &&
    hasAnyCoarsePointer &&
    screenMin > 0 &&
    screenMin <= 960 &&
    screenMax <= 1400;

  const isTouchHandheld =
    isExplicitFoldableUA ||
    isMobileOrTabletUA ||
    isUADataMobileOrAndroid ||
    isAndroidDesktopSiteUA ||
    isIPadOSDesktopUA ||
    isCoarsePointer ||
    (!hasHover && hasTouch) ||
    hasDualSegment ||
    isViewportInflatedByDesktopSite ||
    isCompactTouchHandheld;

  if (!isTouchHandheld) {
    return { device: 'desktop', orientation };
  }

  // Use the real physical screen bounds when Desktop Site inflates window.innerWidth
  const effectiveW = isViewportInflatedByDesktopSite ? Math.min(w, screenW) : w;
  const effectiveH = isViewportInflatedByDesktopSite ? Math.min(h, screenH) : h;
  const effectiveMin = Math.min(effectiveW, effectiveH);
  const effectiveMax = Math.max(effectiveW, effectiveH);
  const effectiveAspect = effectiveMin > 0 ? effectiveMax / effectiveMin : 1;

  // Narrow cover screen on foldables (e.g. Z Fold cover ~344px, Z Flip cover)
  if (effectiveW < 360 || (isExplicitFoldableUA && effectiveW <= 430)) {
    return { device: 'foldable-cover', orientation };
  }

  // Standard bar phone in landscape
  if (orientation === 'landscape' && effectiveH <= 500) {
    return { device: 'bar-phone-landscape', orientation };
  }

  // Standard bar phone in portrait
  if (effectiveW < 640) {
    return { device: 'bar-phone', orientation };
  }

  // Unfolded foldable inner screens (Samsung Galaxy Z Fold, Pixel Fold, OnePlus Open,
  // Honor Magic V, Oppo Find N, Huawei Mate X): near-square ratio (~1.0–1.42), dual segment,
  // explicit foldable UA/model, or compact high-DPI inner glass (< 920px short edge).
  const isNearSquare =
    (effectiveAspect >= 1 && effectiveAspect <= 1.42) ||
    (screenAspect >= 1 && screenAspect <= 1.42);
  const isCompactHighDpiFoldable =
    dpr >= 2 && screenMax <= 1200 && screenMin <= 920;

  if (
    isExplicitFoldableUA ||
    hasDualSegment ||
    (isNearSquare && screenMax <= 1200) ||
    isCompactHighDpiFoldable
  ) {
    return { device: 'foldable-unfolded', orientation };
  }

  return { device: 'tablet', orientation };
}

/**
 * Automatically resolves the optimal `ViewportViewMode` (`'phone'`, `'tablet'`, or `'desktop'`)
 * using both hardware form-factor detection (touch/pointer, orientation, foldable screens,
 * Chrome Desktop-Site spoofing, iPadOS multi-touch, DPR) and current viewport dimensions.
 *
 * Foldable phones (both cover screen and unfolded inner screen) resolve to `'phone'`
 * so they always receive the touch-first mobile layout, compact pop-up widgets,
 * slide-over drawer, and thumb bottom bar instead of desktop chrome.
 */
export function detectDefaultViewportMode(): ViewportViewMode {
  if (typeof window === 'undefined') return 'desktop';
  const { device } = detectDeviceFormFactor();
  const w = window.innerWidth;

  if (
    device === 'foldable-cover' ||
    device === 'bar-phone' ||
    device === 'bar-phone-landscape' ||
    device === 'foldable-unfolded'
  ) {
    return 'phone';
  }

  if (device === 'tablet') {
    return 'tablet';
  }

  // Mouse/trackpad desktop or laptop window — adapt cleanly if resized narrow
  if (w < 640) return 'phone';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

export function resolveActiveViewportState(
  prefOverride?: ViewportViewPreference
): ViewportModeChangeDetail {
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
 * and syncs `data-device`, `data-orientation`, and `data-view-mode` on `<html>`.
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

    // Query Chromium UA Client Hints for real platform/model (breaks through Chrome "Desktop site" spoofing)
    const uaData = (navigator as NavigatorWithUAData).userAgentData;
    if (uaData?.getHighEntropyValues) {
      uaData
        .getHighEntropyValues(['model', 'platform', 'mobile'])
        .then((values) => {
          const isAndroidOrIOS =
            values.mobile === true || /Android|iOS/i.test(values.platform ?? '');
          const isFoldableModel = FOLDABLE_UA_PATTERN.test(values.model ?? '');
          if (
            isAndroidOrIOS !== cachedHighEntropyHints.isAndroidOrIOS ||
            isFoldableModel !== cachedHighEntropyHints.isFoldableModel
          ) {
            cachedHighEntropyHints = { isAndroidOrIOS, isFoldableModel };
            apply();
          }
        })
        .catch(() => {
          // Ignore browsers blocking high-entropy hints
        });
    }

    window.addEventListener('resize', apply, { passive: true });
    window.addEventListener('orientationchange', apply, { passive: true });
    window.visualViewport?.addEventListener('resize', apply, { passive: true });
    window.screen?.orientation?.addEventListener?.('change', apply);

    const pointerMq = window.matchMedia('(pointer: coarse)');
    const anyPointerMq = window.matchMedia('(any-pointer: coarse)');
    const dualSegmentMq = window.matchMedia('(horizontal-viewport-segments: 2)');
    pointerMq.addEventListener('change', apply);
    anyPointerMq.addEventListener('change', apply);
    dualSegmentMq.addEventListener('change', apply);

    return () => {
      window.removeEventListener('resize', apply);
      window.removeEventListener('orientationchange', apply);
      window.visualViewport?.removeEventListener('resize', apply);
      window.screen?.orientation?.removeEventListener?.('change', apply);
      pointerMq.removeEventListener('change', apply);
      anyPointerMq.removeEventListener('change', apply);
      dualSegmentMq.removeEventListener('change', apply);
    };
  }, []);

  return null;
}
