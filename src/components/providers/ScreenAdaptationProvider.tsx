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
export const TEXT_SCALE_EVENT = 'wwme-text-scale-change';

export function isValidTextScale(value: unknown): value is TextScalePreference {
  return value === 'normal' || value === 'lg' || value === 'xl';
}

export function readSavedTextScale(): TextScalePreference {
  if (typeof window === 'undefined') return 'normal';
  try {
    const saved = window.localStorage.getItem(TEXT_SCALE_STORAGE_KEY);
    if (isValidTextScale(saved)) return saved;
  } catch {
    // Ignore storage access errors in restricted iframes
  }
  return 'normal';
}

export function applyTextScalePreference(
  scale: TextScalePreference,
  persist = true
): TextScalePreference {
  if (typeof window === 'undefined') return scale;
  const root = document.documentElement;
  if (scale === 'normal') {
    delete root.dataset.textScale;
  } else {
    root.dataset.textScale = scale;
  }
  if (persist) {
    try {
      window.localStorage.setItem(TEXT_SCALE_STORAGE_KEY, scale);
    } catch {
      // Ignore storage access errors in restricted iframes
    }
  }
  window.dispatchEvent(
    new CustomEvent<{ scale: TextScalePreference }>(TEXT_SCALE_EVENT, {
      detail: { scale },
    })
  );
  return scale;
}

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
  const viewportOrientation: 'portrait' | 'landscape' = w >= h ? 'landscape' : 'portrait';
  const screenOrientType = window.screen?.orientation?.type;
  const hardwareOrientation: 'portrait' | 'landscape' = screenOrientType?.startsWith('landscape')
    ? 'landscape'
    : screenOrientType?.startsWith('portrait')
      ? 'portrait'
      : viewportOrientation;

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
    return { device: 'desktop', orientation: viewportOrientation };
  }

  // On full-screen touch handhelds, use hardware orientation so browser address-bar animations
  // or the on-screen keyboard shrinking window.innerHeight never flip portrait/landscape.
  // Inside embedded preview iframes, split-screen windows, or DevTools emulators, the physical
  // monitor's screen.orientation may be landscape even when the viewport is portrait.
  let isEmbeddedFrame = false;
  try {
    isEmbeddedFrame = window.self !== window.top;
  } catch {
    isEmbeddedFrame = true;
  }
  const isWindowedOrEmbedded =
    isEmbeddedFrame || (screenW > 0 && w < screenW * 0.9);
  const orientation = isWindowedOrEmbedded ? viewportOrientation : hardwareOrientation;

  // Use the real physical screen width when Desktop Site inflates window.innerWidth
  const effectiveW = isViewportInflatedByDesktopSite ? Math.min(w, screenW) : w;

  // Narrow cover screen on foldables (e.g. Z Fold cover ~344px, Z Flip cover)
  if (effectiveW < 360 || (isExplicitFoldableUA && effectiveW <= 430)) {
    return { device: 'foldable-cover', orientation };
  }

  // Standard bar phone in landscape — use physical short edge (screenMin) rather than
  // dynamic innerHeight so tablets opening a soft keyboard never flip to phone mode.
  if (orientation === 'landscape' && screenMin > 0 && screenMin <= 500) {
    return { device: 'bar-phone-landscape', orientation };
  }

  // Standard bar phone in portrait (all portrait handsets < 768px)
  if (effectiveW < 640 || (effectiveW < 768 && orientation === 'portrait')) {
    return { device: 'bar-phone', orientation };
  }

  // Unfolded foldable inner screens (Samsung Galaxy Z Fold, Pixel Fold, OnePlus Open,
  // Honor Magic V, Oppo Find N, Huawei Mate X): near-square HARDWARE screen ratio (~1.0–1.32),
  // dual segment, or explicit foldable UA/model. Never use dynamic window.innerHeight here,
  // because browser address-bar hide/show on 3:2 / 16:10 tablets (e.g. Huawei MatePad)
  // would otherwise oscillate between foldable-unfolded (phone) and tablet while scrolling.
  const isIPad = /iPad/i.test(ua) || isIPadOSDesktopUA;
  const isNearSquareHardware =
    !isIPad && screenAspect >= 1 && screenAspect <= 1.32 && screenMax <= 1100;
  const isCompactHighDpiFoldable =
    !isIPad && dpr >= 2 && screenAspect <= 1.32 && screenMax <= 1100 && screenMin <= 900;

  if (
    isExplicitFoldableUA ||
    hasDualSegment ||
    isNearSquareHardware ||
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
 * Full-screen unfolded foldable inner screens resolve to `'tablet'` and preserve their actual
 * portrait/landscape orientation (4x3 Bento in portrait, 6x2 Bento in landscape).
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

  if (device === 'tablet' || device === 'foldable-unfolded') {
    return 'tablet';
  }

  // Mouse/trackpad desktop or laptop window — adapt cleanly if resized narrow or emulated in portrait
  const viewportOrientation: 'portrait' | 'landscape' =
    w >= window.innerHeight ? 'landscape' : 'portrait';
  if (w < 640 || (w < 768 && viewportOrientation === 'portrait')) return 'phone';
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
  const changed =
    root.dataset.device !== detail.device ||
    root.dataset.orientation !== detail.orientation ||
    root.dataset.viewPref !== detail.preference ||
    root.dataset.viewMode !== detail.resolved;

  if (changed) {
    root.dataset.device = detail.device;
    root.dataset.orientation = detail.orientation;
    root.dataset.viewPref = detail.preference;
    root.dataset.viewMode = detail.resolved;
  }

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

  if (changed || persist) {
    window.dispatchEvent(
      new CustomEvent<ViewportModeChangeDetail>(VIEWPORT_MODE_EVENT, { detail })
    );
  }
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
    let lastInnerWidth = window.innerWidth;
    let lastScreenOrient = window.screen?.orientation?.type ?? '';
    let resizeTimer: number | null = null;

    const apply = () => {
      lastInnerWidth = window.innerWidth;
      lastScreenOrient = window.screen?.orientation?.type ?? '';
      applyViewportPreference(readSavedViewportPreference(), false);
    };

    // Ignore height-only resize events (caused by mobile/tablet browser address bar
    // showing/hiding during scroll or soft keyboard opening) so scrolling never
    // triggers layout recalculations or scroll-jump feedback loops.
    const onResize = () => {
      const currentWidth = window.innerWidth;
      const currentOrient = window.screen?.orientation?.type ?? '';
      const widthChanged = Math.abs(currentWidth - lastInnerWidth) >= 4;
      const orientChanged = currentOrient !== lastScreenOrient;
      if (!widthChanged && !orientChanged) return;

      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
        apply();
      }, 150);
    };

    applyTextScalePreference(readSavedTextScale(), false);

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

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', apply, { passive: true });
    window.screen?.orientation?.addEventListener?.('change', apply);

    const pointerMq = window.matchMedia('(pointer: coarse)');
    const anyPointerMq = window.matchMedia('(any-pointer: coarse)');
    const dualSegmentMq = window.matchMedia('(horizontal-viewport-segments: 2)');
    const orientationMq = window.matchMedia('(orientation: landscape)');
    pointerMq.addEventListener('change', apply);
    anyPointerMq.addEventListener('change', apply);
    dualSegmentMq.addEventListener('change', apply);
    orientationMq.addEventListener('change', apply);

    return () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', apply);
      window.screen?.orientation?.removeEventListener?.('change', apply);
      pointerMq.removeEventListener('change', apply);
      anyPointerMq.removeEventListener('change', apply);
      dualSegmentMq.removeEventListener('change', apply);
      orientationMq.removeEventListener('change', apply);
    };
  }, []);

  return null;
}
