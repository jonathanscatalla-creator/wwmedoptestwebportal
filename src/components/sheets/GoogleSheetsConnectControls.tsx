'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, FileSpreadsheet, ShieldCheck, X } from 'lucide-react';

function GoogleGIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

/**
 * Official Google-styled Connect Google Sheets button.
 * Triggers an explicit Google OAuth popup requesting the spreadsheets scope.
 */
export function ConnectGoogleSheetsButton({
  connected,
  busy,
  onClick,
  compact = false,
}: {
  connected: boolean;
  busy?: boolean;
  onClick: () => void;
  compact?: boolean;
}) {
  if (connected) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 font-semibold text-emerald-700 ${
          compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
        }`}
        title="Connected via your Google account (in-memory session token)"
      >
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
        Google Sheets Connected
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={`inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#dadce0] bg-white font-medium text-[#3c4043] shadow-2xs transition-colors hover:bg-[#f8f9fa] hover:border-[#d2e3fc] disabled:cursor-not-allowed disabled:opacity-60 ${
        compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs'
      }`}
    >
      <GoogleGIcon className="h-3.5 w-3.5 shrink-0" />
      <span>{busy ? 'Connecting Google…' : 'Connect Google Sheets'}</span>
    </button>
  );
}

export interface GoogleSheetsWriteConfirmProps {
  open: boolean;
  title: string;
  spreadsheetLabel: string;
  tabsLabel: string;
  summaryLines: string[];
  previewItems?: string[];
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Mandatory explicit confirmation modal before any mutating write/append/update
 * to Google Sheets using a user's OAuth token.
 */
export function GoogleSheetsWriteConfirmModal({
  open,
  title,
  spreadsheetLabel,
  tabsLabel,
  summaryLines,
  previewItems = [],
  busy = false,
  onConfirm,
  onCancel,
}: GoogleSheetsWriteConfirmProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px] pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheets-write-confirm-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 bg-[#FAF9F6] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <FileSpreadsheet className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="sheets-write-confirm-title"
                className="font-heading text-base font-semibold text-[#53565A]"
              >
                {title}
              </h2>
              <p className="text-[11px] text-[#53565A]/70">{spreadsheetLabel}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="cursor-pointer rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50"
            aria-label="Close confirmation dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 px-5 py-4 text-xs text-[#53565A]">
          <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3 space-y-1">
            <p className="font-semibold text-[#53565A]">Target Worksheet Tab(s)</p>
            <p className="text-[#007a82] font-medium">{tabsLabel}</p>
          </div>

          <ul className="space-y-1.5 text-xs text-[#53565A]/90">
            {summaryLines.map((line, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#CB333B]" />
                <span>{line}</span>
              </li>
            ))}
          </ul>

          {previewItems.length > 0 && (
            <div className="rounded-xl border border-gray-100 bg-white p-3">
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#53565A]/65">
                Records Included ({previewItems.length > 6 ? `showing 6 of ${previewItems.length}` : previewItems.length})
              </p>
              <ul className="space-y-1 text-[11px] text-[#53565A]/85">
                {previewItems.slice(0, 6).map((item, idx) => (
                  <li key={idx} className="truncate">
                    • {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex items-start gap-2 rounded-xl border border-[#00A3AD]/25 bg-[#00A3AD]/6 p-2.5 text-[11px] text-[#006b72]">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              RA 10173 Data Minimization applies. Existing rows with matching IDs are updated in place without creating duplicates.
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-gray-100 bg-gray-50/60 px-5 py-3">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="cursor-pointer rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-medium text-[#53565A] hover:bg-gray-100 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="cursor-pointer rounded-full bg-[#CB333B] px-4 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-[#B02A31] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? 'Writing to Google Sheet…' : 'Confirm & Write to Google Sheet'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
