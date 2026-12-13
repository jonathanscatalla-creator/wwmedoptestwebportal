'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  Paperclip,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  deletePortalPhoto,
  fetchProtectedReceiptBlobUrl,
  uploadFinanceReceipt,
  type FinancialAttachmentUploadKind,
} from '@/lib/photo-client';
import { cn } from '@/lib/utils';
import type { FinanceProofPurgeStamp, FinanceReceiptAttachment } from '@/types/communio';

export interface ProofPurgedBadgeProps {
  stamp: FinanceProofPurgeStamp;
  compact?: boolean;
  className?: string;
}

/**
 * Clean RA 10173 compliance badge rendered in place of purged raw receipt/GCash images
 * while keeping the verified accounting figure, method, and SHA-256 audit log intact.
 */
export function ProofPurgedBadge({
  stamp,
  compact = false,
  className,
}: ProofPurgedBadgeProps) {
  const purgedDate = (stamp.purgedAt || '').slice(0, 10) || 'Verified';
  const roleLabel = stamp.purgedByRole || stamp.purgedByName || 'Finance / ZET';
  return (
    <span
      title={
        stamp.reason ||
        `Raw proof images (${stamp.purgedCount}) purged per RA 10173 retention policy by ${stamp.purgedByName}`
      }
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/85 font-semibold text-emerald-900',
        compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[11px]',
        className
      )}
    >
      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
      <span className="leading-snug">
        Proof Purged per RA 10173 Retention Policy — Verified by {roleLabel} ({purgedDate})
      </span>
    </span>
  );
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatUploadedAt(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export interface ReceiptCountPillProps {
  count: number;
  onClick: () => void;
  label?: string;
  emptyLabel?: string;
  showWhenEmpty?: boolean;
  compact?: boolean;
  className?: string;
  ariaLabel?: string;
}

/**
 * Clean, high-contrast attachment trigger pill (`📎 1 Receipt` / `📎 2 Images`).
 * Sized for touch ergonomics and safe wrapping at 360px / A++ text scaling.
 */
export function ReceiptCountPill({
  count,
  onClick,
  label,
  emptyLabel = '+ Receipt',
  showWhenEmpty = false,
  compact = false,
  className,
  ariaLabel,
}: ReceiptCountPillProps) {
  if (count <= 0 && !showWhenEmpty) return null;

  const displayText =
    label ??
    (count <= 0
      ? emptyLabel
      : count === 1
        ? '1 Receipt'
        : `${count} Receipts`);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel ?? (count > 0 ? `View ${displayText}` : 'Attach receipt')}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CB333B]',
        compact ? 'min-h-[38px] px-2.5 py-1 text-[11px]' : 'min-h-[44px] sm:min-h-[38px] px-3 py-1.5 text-xs',
        count > 0
          ? 'border-[#00A3AD]/35 bg-[#F0FAFB] text-[#007a82] hover:bg-[#00A3AD]/15'
          : 'border-dashed border-gray-300 bg-white text-[#53565A] hover:border-[#CB333B]/45 hover:bg-[#FFF5F5] hover:text-[#CB333B]',
        className
      )}
    >
      <Paperclip className="h-3.5 w-3.5 shrink-0" />
      <span className="whitespace-nowrap">{displayText}</span>
    </button>
  );
}

export interface ProtectedReceiptMediaProps {
  attachment: FinanceReceiptAttachment;
  maxHeightClass?: string;
}

/**
 * Loads a private Finance receipt or ZET-only anonymous proof via `/api/photos/view`
 * using authenticated headers (never putting tokens in query strings) and renders
 * either a crisp responsive image preview or PDF viewer with Download / Open Full.
 */
export function ProtectedReceiptMedia({
  attachment,
  maxHeightClass = 'max-h-[58vh]',
}: ProtectedReceiptMediaProps) {
  const [state, setState] = useState<{
    path: string;
    loading: boolean;
    objectUrl: string | null;
    mimeType: string;
    error: string | null;
  }>({
    path: attachment.path,
    loading: true,
    objectUrl: null,
    mimeType: attachment.mimeType,
    error: null,
  });

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    fetchProtectedReceiptBlobUrl(attachment.path)
      .then(({ objectUrl, mimeType }) => {
        if (!active) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
        createdUrl = objectUrl;
        setState({
          path: attachment.path,
          loading: false,
          objectUrl,
          mimeType,
          error: null,
        });
      })
      .catch((err) => {
        if (!active) return;
        setState({
          path: attachment.path,
          loading: false,
          objectUrl: null,
          mimeType: attachment.mimeType,
          error: err instanceof Error ? err.message : 'Unable to load protected file.',
        });
      });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [attachment.path, attachment.mimeType]);

  const isLoading = state.loading || state.path !== attachment.path;
  const isPdf =
    state.mimeType === 'application/pdf' ||
    attachment.mimeType === 'application/pdf' ||
    /\.pdf$/i.test(attachment.fileName);

  if (isLoading) {
    return (
      <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-[#FAFAF8] p-6 text-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#007a82]" />
        <p className="text-xs font-medium text-[#53565A]">
          Loading protected receipt from vault…
        </p>
      </div>
    );
  }

  if (state.error || !state.objectUrl) {
    return (
      <div className="flex min-h-[180px] flex-col items-center justify-center gap-2.5 rounded-2xl border border-red-200 bg-[#FFF5F5] p-6 text-center">
        <AlertCircle className="h-6 w-6 text-[#CB333B]" />
        <p className="text-sm font-semibold text-[#53565A]">Protected File Unavailable</p>
        <p className="max-w-md text-xs leading-relaxed text-[#53565A]/80">
          {state.error ?? 'Only authorized Finance or ZET stewards can view this attachment.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-slate-950/[0.04]">
        {isPdf ? (
          <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#CB333B]/10 text-[#CB333B]">
              <FileText className="h-7 w-7" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#53565A] break-all">
                {attachment.fileName}
              </p>
              <p className="text-xs text-[#53565A]/75">
                PDF Receipt{attachment.sizeBytes ? ` · ${formatFileSize(attachment.sizeBytes)}` : ''}
              </p>
            </div>
            <iframe
              src={state.objectUrl}
              title={attachment.fileName}
              className="hidden sm:block h-[44vh] w-full rounded-xl border border-gray-200 bg-white"
            />
          </div>
        ) : (
          <div className="flex items-center justify-center p-2 sm:p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={state.objectUrl}
              alt={attachment.caption || attachment.fileName}
              className={cn(
                'w-full rounded-xl object-contain bg-white shadow-xs',
                maxHeightClass
              )}
            />
          </div>
        )}
      </div>

      {/* Download / Open Full actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 text-[11px] text-[#53565A]/80">
          <p className="font-semibold text-[#53565A] break-all">{attachment.fileName}</p>
          <p>
            Uploaded by {attachment.uploadedByName}
            {attachment.uploadedAt ? ` · ${formatUploadedAt(attachment.uploadedAt)}` : ''}
            {attachment.sizeBytes ? ` · ${formatFileSize(attachment.sizeBytes)}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={state.objectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#53565A] transition-colors hover:border-[#00A3AD]/50 hover:text-[#007a82]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View Full
          </a>
          <a
            href={state.objectUrl}
            download={attachment.fileName || 'receipt'}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#53565A] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5" />
            Download
          </a>
        </div>
      </div>
    </div>
  );
}

export interface ReceiptUploaderFieldProps {
  kind: FinancialAttachmentUploadKind;
  uploadedByName: string;
  attachments: FinanceReceiptAttachment[];
  onChange: (next: FinanceReceiptAttachment[]) => void;
  disabled?: boolean;
  maxFiles?: number;
  label?: string;
  helperText?: string;
}

/**
 * Reusable mobile-friendly receipt & GCash/bank screenshot uploader.
 * Calls `/api/photos/upload` directly (zero new storage SDKs), strips image EXIF/GPS metadata,
 * and allows removing uploaded files before saving.
 */
export function ReceiptUploaderField({
  kind,
  uploadedByName,
  attachments,
  onChange,
  disabled = false,
  maxFiles = 5,
  label = 'Receipt Photos & GCash / Bank Screenshots',
  helperText = 'JPG, PNG, WebP, or PDF (max 6 MB each). Image GPS/EXIF metadata is stripped automatically.',
}: ReceiptUploaderFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remainingSlots = Math.max(0, maxFiles - attachments.length);

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || disabled) return;
    setError(null);
    setUploading(true);
    try {
      const files = Array.from(fileList).slice(0, Math.max(1, remainingSlots));
      const uploaded: FinanceReceiptAttachment[] = [];
      for (const file of files) {
        const att = await uploadFinanceReceipt(file, kind, uploadedByName);
        uploaded.push(att);
      }
      const next =
        maxFiles === 1 ? uploaded.slice(0, 1) : [...attachments, ...uploaded].slice(0, maxFiles);
      onChange(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload file.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleRemove = async (att: FinanceReceiptAttachment) => {
    setError(null);
    onChange(attachments.filter((item) => item.id !== att.id));
    try {
      await deletePortalPhoto(att.path);
    } catch {
      // Best-effort cleanup on server vault
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-[#53565A]">{label}</label>
        <span className="text-[11px] font-medium text-[#53565A]/70 tabular-nums">
          {attachments.length} / {maxFiles} attached
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*,application/pdf"
        multiple={maxFiles > 1}
        disabled={disabled || uploading || (maxFiles > 1 && remainingSlots === 0)}
        onChange={(e) => void handleFilesSelected(e.target.files)}
        className="sr-only"
      />

      <button
        type="button"
        disabled={disabled || uploading || (maxFiles > 1 && remainingSlots === 0)}
        onClick={() => inputRef.current?.click()}
        className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 bg-[#FAFAF8] px-4 py-3 text-xs font-semibold text-[#53565A] transition-colors hover:border-[#00A3AD] hover:bg-[#F0FAFB] hover:text-[#007a82] disabled:cursor-not-allowed disabled:opacity-55"
      >
        {uploading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin text-[#007a82]" />
            <span>Uploading securely to private vault…</span>
          </>
        ) : (
          <>
            <Upload className="h-4 w-4 text-[#007a82]" />
            <span>
              {maxFiles === 1 && attachments.length > 0
                ? 'Replace Receipt / Screenshot'
                : 'Take Photo, Upload GCash / Bank Screenshot, or Attach PDF'}
            </span>
          </>
        )}
      </button>

      <p className="text-[11px] leading-relaxed text-[#53565A]/75">{helperText}</p>

      <div className="flex items-start gap-2 rounded-xl border border-[#00A3AD]/25 bg-[#F4FBFB] px-3 py-2 text-[11px] leading-relaxed text-[#005f66]">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00A3AD]" />
        <span>
          <strong>RA 10173 Privacy Reminder:</strong> Before uploading GCash or bank screenshots,
          please crop or mask personal mobile numbers and non-essential account details whenever
          possible.
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-[#FFF5F5] px-3 py-2 text-xs text-[#CB333B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {attachments.length > 0 && (
        <ul className="space-y-1.5">
          {attachments.map((att) => {
            const isPdf = att.mimeType === 'application/pdf' || /\.pdf$/i.test(att.fileName);
            return (
              <li
                key={att.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2">
                  {isPdf ? (
                    <FileText className="h-4 w-4 shrink-0 text-[#CB333B]" />
                  ) : (
                    <ImageIcon className="h-4 w-4 shrink-0 text-[#007a82]" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#53565A]">{att.fileName}</p>
                    <p className="text-[10px] text-[#53565A]/70">
                      {formatFileSize(att.sizeBytes) || 'Stored in private vault'}
                    </p>
                  </div>
                </div>
                {!disabled && (
                  <button
                    type="button"
                    onClick={() => void handleRemove(att)}
                    aria-label={`Remove ${att.fileName}`}
                    className="inline-flex min-h-[38px] min-w-[38px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-gray-200 text-[#53565A] transition-colors hover:border-[#CB333B]/40 hover:bg-[#FFF5F5] hover:text-[#CB333B]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export interface SingleModalReceiptViewerPaneProps {
  attachments: FinanceReceiptAttachment[];
  initialIndex?: number;
  privacyBadgeText?: string;
  canManage?: boolean;
  uploadKind?: FinancialAttachmentUploadKind;
  uploadedByName?: string;
  maxFiles?: number;
  onAddMore?: (attachment: FinanceReceiptAttachment) => void | Promise<void>;
  onReplace?: (
    oldAttachment: FinanceReceiptAttachment,
    newAttachment: FinanceReceiptAttachment
  ) => void | Promise<void>;
  onDelete?: (attachment: FinanceReceiptAttachment) => void | Promise<void>;
}

/**
 * Single-modal receipt & screenshot viewer body rendered INSIDE an existing modal
 * (`AdaptiveWidgetCard` `detailView` or in-place view swap inside `WeekendFinancialReportModal` /
 * `KeepTheDreamAliveModal`). Never spawns a second nested dialog.
 */
export function SingleModalReceiptViewerPane({
  attachments,
  initialIndex = 0,
  privacyBadgeText = 'RA 10173 Protected · Finance & ZET Vault Only',
  canManage = false,
  uploadKind = 'finance_receipt',
  uploadedByName = 'Finance Couple',
  maxFiles = 5,
  onAddMore,
  onReplace,
  onDelete,
}: SingleModalReceiptViewerPaneProps) {
  const [selectedIndex, setSelectedIndex] = useState(
    Math.min(Math.max(0, initialIndex), Math.max(0, attachments.length - 1))
  );
  const [busyAction, setBusyAction] = useState<'add' | 'replace' | 'delete' | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const addInputRef = useRef<HTMLInputElement | null>(null);

  const safeIndex =
    attachments.length === 0 ? 0 : Math.min(selectedIndex, attachments.length - 1);
  const current = attachments[safeIndex] ?? null;

  const handleReplaceFile = async (file: File | null) => {
    if (!file || !current || !onReplace) return;
    setActionError(null);
    setBusyAction('replace');
    try {
      const uploaded = await uploadFinanceReceipt(file, uploadKind, uploadedByName);
      await onReplace(current, uploaded);
      try {
        await deletePortalPhoto(current.path);
      } catch {
        // Non-blocking old file cleanup
      }
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to replace receipt.');
    } finally {
      setBusyAction(null);
      if (replaceInputRef.current) replaceInputRef.current.value = '';
    }
  };

  const handleAddFile = async (file: File | null) => {
    if (!file || !onAddMore) return;
    setActionError(null);
    setBusyAction('add');
    try {
      const uploaded = await uploadFinanceReceipt(file, uploadKind, uploadedByName);
      await onAddMore(uploaded);
      setSelectedIndex(attachments.length);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to upload receipt.');
    } finally {
      setBusyAction(null);
      if (addInputRef.current) addInputRef.current.value = '';
    }
  };

  const handleConfirmDelete = async () => {
    if (!current || !onDelete) return;
    setActionError(null);
    setBusyAction('delete');
    try {
      await onDelete(current);
      try {
        await deletePortalPhoto(current.path);
      } catch {
        // Non-blocking storage cleanup
      }
      setConfirmDeleteId(null);
      setSelectedIndex((prev) => Math.max(0, prev - 1));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to delete receipt.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-4 p-4 sm:p-6">
      {/* Privacy banner + Add button */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#00A3AD]/25 bg-[#F0FAFB] px-3.5 py-2.5 text-xs text-[#007a82]">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{privacyBadgeText}</span>
        </span>
        {canManage && onAddMore && attachments.length < maxFiles && (
          <>
            <input
              ref={addInputRef}
              type="file"
              accept="image/*,application/pdf"
              disabled={busyAction !== null}
              onChange={(e) => void handleAddFile(e.target.files?.[0] ?? null)}
              className="sr-only"
            />
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => addInputRef.current?.click()}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#00A3AD] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#00868e] disabled:opacity-55"
            >
              {busyAction === 'add' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              <span>Add Receipt</span>
            </button>
          </>
        )}
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-[#FFF5F5] px-3.5 py-2.5 text-xs text-[#CB333B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {attachments.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-gray-200 bg-[#FAFAF8] px-5 py-10 text-center">
          <Paperclip className="h-7 w-7 text-[#53565A]/45" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#53565A]">No receipts attached yet</p>
            <p className="text-xs text-[#53565A]/75">
              Attach a retreat house OR, GCash/bank transfer screenshot, or PDF proof of payment.
            </p>
          </div>
          {canManage && onAddMore && (
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => addInputRef.current?.click()}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#CB333B] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#b02b32] disabled:opacity-55"
            >
              {busyAction === 'add' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              <span>Upload First Receipt</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Multi-file switcher */}
          {attachments.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              {attachments.map((att, idx) => (
                <button
                  key={att.id}
                  type="button"
                  onClick={() => {
                    setSelectedIndex(idx);
                    setConfirmDeleteId(null);
                  }}
                  className={cn(
                    'inline-flex min-h-[40px] max-w-[200px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                    idx === safeIndex
                      ? 'border-[#CB333B] bg-[#FFF5F5] text-[#CB333B]'
                      : 'border-gray-200 bg-white text-[#53565A] hover:border-gray-300'
                  )}
                >
                  <span className="tabular-nums">#{idx + 1}</span>
                  <span className="truncate">{att.fileName}</span>
                </button>
              ))}
            </div>
          )}

          {current && <ProtectedReceiptMedia attachment={current} />}

          {/* Finance/ZET Replace & Delete controls */}
          {canManage && current && (onReplace || onDelete) && (
            <div className="border-t border-gray-100 pt-3">
              {confirmDeleteId === current.id ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-[#FFF5F5] px-3.5 py-2.5">
                  <p className="text-xs font-semibold text-[#CB333B]">
                    Remove this receipt permanently? (Logged in SHA-256 audit trail)
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => setConfirmDeleteId(null)}
                      className="min-h-[40px] cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#53565A] hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void handleConfirmDelete()}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#CB333B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#b02b32] disabled:opacity-55"
                    >
                      {busyAction === 'delete' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      <span>Confirm Delete</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {onReplace && (
                    <>
                      <input
                        ref={replaceInputRef}
                        type="file"
                        accept="image/*,application/pdf"
                        disabled={busyAction !== null}
                        onChange={(e) => void handleReplaceFile(e.target.files?.[0] ?? null)}
                        className="sr-only"
                      />
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => replaceInputRef.current?.click()}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#53565A] transition-colors hover:border-[#00A3AD]/50 hover:text-[#007a82] disabled:opacity-55"
                      >
                        {busyAction === 'replace' ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5" />
                        )}
                        <span>Replace File</span>
                      </button>
                    </>
                  )}
                  {onDelete && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => setConfirmDeleteId(current.id)}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#CB333B] transition-colors hover:bg-[#FFF5F5] disabled:opacity-55"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete Receipt</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
