'use client';

import { useEffect } from 'react';

/**
 * Global pop-up stacking manager.
 *
 * Many pop-ups in the portal share the same `z-50` class, so DOM order decided which
 * one appeared on top — sometimes hiding a newly opened pop-up underneath the previous
 * one. This watcher gives every newly mounted pop-up layer (full-screen overlays, dialog
 * panels and Radix portals) a fresh, monotonically increasing z-index, so the most
 * recently opened pop-up always renders on top of the last one.
 */
const LAYER_SELECTOR =
  '[data-radix-portal], [role="dialog"], [data-modal-overlay], [data-universal-modal], .fixed.inset-0';

let topZ = 1000;

function isLayer(el: Element): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (!el.matches(LAYER_SELECTOR)) return false;
  // Never stomp on internal layering (e.g. a backdrop child) inside an already-fixed layer.
  let ancestor = el.parentElement;
  while (ancestor && ancestor !== document.body) {
    if (
      ancestor.matches('[role="dialog"], [data-modal-overlay], [data-universal-modal], .fixed.inset-0') &&
      window.getComputedStyle(ancestor).position === 'fixed'
    ) {
      return false;
    }
    ancestor = ancestor.parentElement;
  }
  // Only fixed-position layers participate (skips inline role="dialog" markup).
  const pos = window.getComputedStyle(el).position;
  return pos === 'fixed' || el.hasAttribute('data-radix-portal') || el.parentElement === document.body;
}

function stack(nodes: Element[]) {
  // Preserve document order within a single batch (overlay first, then panel).
  for (const el of nodes) {
    topZ += 1;
    (el as HTMLElement).style.zIndex = String(topZ);
  }
}

export default function ModalStacker() {
  useEffect(() => {
    const observer = new MutationObserver((mutations) => {
      const found: Element[] = [];
      for (const m of mutations) {
        m.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) return;
          if (isLayer(node)) found.push(node);
          node.querySelectorAll(LAYER_SELECTOR).forEach((child) => {
            if (isLayer(child)) found.push(child);
          });
        });
      }
      if (found.length) stack(found);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);
  return null;
}
