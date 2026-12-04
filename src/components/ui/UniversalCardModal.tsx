'use client';

import { useEffect, useState, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Pencil, X } from 'lucide-react';
import { cn } from '@/lib/utils';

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
  maxWidthClass?: string;
  children: ReactNode;
}

/**
 * Standardized Pop-Up-First Modal Dossier built on Radix UI Dialog.
 * - Fixed accessible top-right close (✕) button (`top-4 right-4` / `top-5 right-5`)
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
  editLabel = 'Edit',
  headerBadges,
  maxWidthClass = 'max-w-2xl',
  children,
}: UniversalCardModalProps) {
  // Synchronize URL query parameters (?modal=<modalType>&id=<entityId>) without triggering a page reload
  useEffect(() => {
    if (typeof window === 'undefined' || !modalType) return;
    try {
      const url = new URL(window.location.href);
      if (open && entityId) {
        url.searchParams.set('modal', modalType);
        url.searchParams.set('id', entityId);
        window.history.replaceState(null, '', url.toString());
      } else if (!open && url.searchParams.get('modal') === modalType) {
        url.searchParams.delete('modal');
        url.searchParams.delete('id');
        window.history.replaceState(null, '', url.toString());
      }
    } catch {
      // Ignore history errors in sandboxed iframes
    }
  }, [open, modalType, entityId]);

  return (
    <Dialog.Root modal={false} open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <div data-modal-overlay="true" aria-hidden="true" onClick={() => onOpenChange(false)} className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm transition-opacity" />
        <Dialog.Content
 onInteractOutside={(e) => e.preventDefault()}
          data-universal-modal="true"
          className={cn(
            'fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2',
            'flex max-h-[92dvh] w-[calc(100%-1rem)] flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl',
            maxWidthClass
          )}
        >
          {/* Standardized Sticky Header with Top-Right Close (✕) Button */}
          <div className="relative shrink-0 border-b border-gray-100 bg-gradient-to-r from-[#FFFDF7] to-white pl-5 pr-16 py-4 sm:pl-6 sm:pr-16 sm:py-5">
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close modal"
                className="absolute right-3.5 top-3.5 sm:right-4 sm:top-4 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-[#CB333B] focus:outline-none focus:ring-2 focus:ring-[#CB333B]"
              >
                <X className="h-6 w-6" />
              </button>
            </Dialog.Close>

            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 space-y-1">
                {entityCategory && (
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
                    {entityCategory}
                  </p>
                )}
                <Dialog.Title className="font-heading text-xl sm:text-2xl font-montserrat-medium lowercase text-[#53565A] leading-snug">
                  {title}
                </Dialog.Title>
                {subtitle && (
                  <Dialog.Description className="text-xs sm:text-sm font-montserrat-light text-[#53565A]/80">
                    {subtitle}
                  </Dialog.Description>
                )}
                {headerBadges && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">{headerBadges}</div>
                )}
              </div>

              {canEdit && !isEditing && onStartEdit && (
                <button
                  type="button"
                  onClick={onStartEdit}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-100 px-3.5 py-2 text-xs font-semibold text-[#53565A] transition-colors hover:border-[#CB333B]/40 hover:bg-[#CB333B]/10 hover:text-[#CB333B]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {editLabel}
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 sm:py-5 safe-pb">
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * Helper hook to hydrate a deep-linked modal from the URL query string (?modal=<modalType>&id=<id>).
 */
export function useUrlModalState(modalType: string): [string | null, (id: string | null) => void] {
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncFromUrl = () => {
      try {
        const params = new URLSearchParams(window.location.search);
        if (params.get('modal') === modalType) {
          setActiveId(params.get('id'));
        }
      } catch {
        // Ignore URL parsing errors
      }
    };
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, [modalType]);

  return [activeId, setActiveId];
}
