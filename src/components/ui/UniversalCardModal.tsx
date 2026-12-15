'use client';

import { useCallback, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowRight, Pencil, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const CLICKABLE_CARD_CLASS =
  'cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#CB333B]/30';

export function CardViewDetailsCue({ label = 'View details' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#53565A]/65 transition-colors group-hover:text-[#CB333B]">
      {label}
      <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
    </span>
  );
}

const URL_MODAL_EVENT = 'wwme-url-modal-sync';
const fallbackModalState = new Map<string, string | null>();

function readModalIdFromUrl(modalType: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('modal') === modalType) {
      return params.get('id');
    }
    return fallbackModalState.get(modalType) ?? null;
  } catch {
    return fallbackModalState.get(modalType) ?? null;
  }
}

function writeModalIdToUrl(modalType: string, id: string | null) {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    const prevModal = url.searchParams.get('modal');
    const prevId = url.searchParams.get('id');

    if (id) {
      if (prevModal === modalType && prevId === id) {
        fallbackModalState.set(modalType, id);
        return;
      }
      url.searchParams.set('modal', modalType);
      url.searchParams.set('id', id);
      fallbackModalState.set(modalType, id);
      if (!prevModal) {
        window.history.pushState({ modal: modalType, id }, '', url.toString());
      } else {
        window.history.replaceState({ modal: modalType, id }, '', url.toString());
      }
    } else {
      fallbackModalState.delete(modalType);
      if (prevModal === modalType) {
        url.searchParams.delete('modal');
        url.searchParams.delete('id');
        window.history.replaceState(null, '', url.toString());
      }
    }
  } catch {
    if (id) fallbackModalState.set(modalType, id);
    else fallbackModalState.delete(modalType);
  }
  window.dispatchEvent(new Event(URL_MODAL_EVENT));
}

export interface UniversalCardModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  entityCategory?: string;
  subtitle?: string;
  /** Optional modal type + entity ID to synchronize deep-linkable URL state (?modal=...&id=...) */
  modalType?: string;
  entityId?: string | null;
  /** Role-based edit controls */
  canEdit?: boolean;
  isEditing?: boolean;
  onStartEdit?: () => void;
  editLabel?: string;
  /** Optional extra badges or actions rendered in the header */
  headerBadges?: ReactNode;
  /** Optional compact control rendered inline in the top-right header next to Close (✕) */
  headerRight?: ReactNode;
  /** Hide subtitle on Phone Portrait (< sm) so primary content sits above the fold */
  hideSubtitleOnPhone?: boolean;
  /** Optional sticky footer pinned to the bottom of the modal */
  footer?: ReactNode;
  maxWidthClass?: string;
  children: ReactNode;
}

/**
 * Standardized Pop-Up-First Modal built on Radix UI Dialog.
 * - Fixed accessible top-right close (✕) button (`min-h-[44px] min-w-[44px]`)
 * - Keyboard Esc + backdrop-click dismissal
 * - Deep-linkable URL query synchronization (`?modal=<type>&id=<id>`)
 * - Dynamic Read-Only vs. Role-Authorized `[ ✏️ Edit ]` header toggle
 */
export function UniversalCardModal({
  open,
  onOpenChange,
  title,
  entityCategory,
  subtitle,
  modalType,
  entityId,
  canEdit = false,
  isEditing = false,
  onStartEdit,
  editLabel = 'Edit Details',
  headerBadges,
  headerRight,
  hideSubtitleOnPhone = false,
  footer,
  maxWidthClass = 'max-w-2xl',
  children,
}: UniversalCardModalProps) {
  // Synchronize URL query parameters (?modal=<modalType>&id=<entityId>) without triggering a page reload
  useEffect(() => {
    if (typeof window === 'undefined' || !modalType) return;
    if (open && entityId) {
      writeModalIdToUrl(modalType, entityId);
    } else if (!open) {
      const current = readModalIdFromUrl(modalType);
      if (current !== null) {
        writeModalIdToUrl(modalType, null);
      }
    }
  }, [open, modalType, entityId]);

  return (
    <Dialog.Root modal={false} open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <div
          data-modal-overlay="true"
          aria-hidden="true"
          onClick={() => onOpenChange(false)}
          className="fixed inset-0 z-[60] bg-slate-900/55 backdrop-blur-sm transition-opacity"
        />
        <Dialog.Content
          onInteractOutside={(e) => e.preventDefault()}
          data-universal-modal="true"
          className={cn(
            'fixed left-1/2 top-1/2 z-[61] -translate-x-1/2 -translate-y-1/2',
            'flex max-h-[90svh] w-[calc(100vw-1.5rem)] max-w-lg sm:w-[calc(100%-2rem)] flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl',
            maxWidthClass
          )}
        >
          {/* Standardized Sticky Header with Compact Phone Portrait Chrome */}
          <div className="relative shrink-0 border-b border-gray-100 bg-gradient-to-r from-[#FFFDF7] to-white px-4 py-2.5 sm:px-6 sm:py-4">
            <div className="flex items-start justify-between gap-2 min-w-0">
              <div className="min-w-0 flex-1 space-y-0.5">
                {entityCategory && (
                  <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#CB333B] leading-tight truncate">
                    {entityCategory}
                  </p>
                )}
                <Dialog.Title className="font-heading text-base sm:text-2xl font-montserrat-medium lowercase text-[#1A1C1E] leading-tight break-words">
                  {title}
                </Dialog.Title>
                {subtitle && (
                  <Dialog.Description
                    className={cn(
                      'text-xs sm:text-sm font-normal text-[#53565A] break-words leading-snug line-clamp-1 sm:line-clamp-none',
                      hideSubtitleOnPhone && 'hidden sm:block'
                    )}
                  >
                    {subtitle}
                  </Dialog.Description>
                )}
                {headerBadges && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">{headerBadges}</div>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {headerRight}
                {canEdit && !isEditing && onStartEdit && (
                  <button
                    type="button"
                    onClick={onStartEdit}
                    className="inline-flex min-h-[38px] sm:min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-100 px-3 py-1.5 text-xs font-semibold text-[#53565A] transition-colors hover:border-[#CB333B]/40 hover:bg-[#CB333B]/10 hover:text-[#CB333B]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{editLabel}</span>
                    <span className="sm:hidden">Edit</span>
                  </button>
                )}
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Close modal"
                    className="inline-flex min-h-[44px] min-w-[44px] -mr-2 -mt-1 sm:-mr-2 sm:-mt-1 cursor-pointer items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-[#CB333B] focus:outline-none focus:ring-2 focus:ring-[#CB333B]"
                  >
                    <X className="h-5 w-5 sm:h-6 sm:w-6" />
                  </button>
                </Dialog.Close>
              </div>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 min-w-0 overflow-x-clip overflow-y-auto overscroll-contain px-4 py-3 sm:px-6 sm:py-5 safe-pb">
            {children}
          </div>

          {footer && (
            <div className="shrink-0 border-t border-gray-100 bg-[#FAF9F6] px-4 py-2.5 sm:px-6 sm:py-3 safe-pb">
              {footer}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * Deep-linkable URL modal state hook (?modal=<modalType>&id=<id>).
 * Synchronizes cleanly with browser Back/Forward, refreshes, and shareable links
 * without calling setState inside useEffect.
 */
export function useUrlModalState(modalType: string): [string | null, (id: string | null) => void] {
  const subscribe = useCallback((listener: () => void) => {
    if (typeof window === 'undefined') return () => {};
    const handlePop = () => {
      // On browser back/forward, sync fallback map with actual URL
      try {
        const params = new URLSearchParams(window.location.search);
        if (params.get('modal') !== modalType) {
          fallbackModalState.delete(modalType);
        }
      } catch {
        // Ignore URL parsing errors
      }
      listener();
    };
    window.addEventListener('popstate', handlePop);
    window.addEventListener(URL_MODAL_EVENT, listener);
    return () => {
      window.removeEventListener('popstate', handlePop);
      window.removeEventListener(URL_MODAL_EVENT, listener);
    };
  }, [modalType]);

  const activeId = useSyncExternalStore(
    subscribe,
    () => readModalIdFromUrl(modalType),
    () => null
  );

  const setActiveId = useCallback(
    (id: string | null) => {
      writeModalIdToUrl(modalType, id);
    },
    [modalType]
  );

  return [activeId, setActiveId];
}
