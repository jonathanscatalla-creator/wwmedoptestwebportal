'use client';

import { useState, type ChangeEvent } from 'react';
import {
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Paperclip,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import type { LegacyReportAttachment, WeekendAdminReport } from '@/types/communio';

const ACCEPTED_LEGACY_FORMATS =
  'image/*,.jpg,.jpeg,.png,.webp,.heic,.heif,.tif,.tiff,.bmp,.gif,.pdf,.xlsx,.xls,.xlsm,.ods,.csv,.tsv,.numbers,.docx,.doc,.odt,.rtf,.txt,.pages';

function classifyFile(file: File): LegacyReportAttachment['category'] {
  const name = file.name.toLowerCase();
  const mime = file.type.toLowerCase();
  if (
    mime.startsWith('image/') ||
    /\.(jpg|jpeg|png|webp|heic|heif|tif|tiff|bmp|gif)$/.test(name)
  ) {
    return 'scanned_image';
  }
  if (mime === 'application/pdf' || name.endsWith('.pdf')) {
    return 'pdf';
  }
  if (/\.(xlsx|xls|xlsm|ods|csv|tsv|numbers)$/.test(name) || mime.includes('spreadsheet') || mime.includes('excel')) {
    return 'spreadsheet';
  }
  if (/\.(docx|doc|odt|rtf|txt|pages)$/.test(name) || mime.includes('word') || mime.includes('text/')) {
    return 'word_document';
  }
  return 'other';
}

const CATEGORY_LABEL: Record<LegacyReportAttachment['category'], string> = {
  scanned_image: 'Scanned Paper / Image',
  pdf: 'PDF Document',
  spreadsheet: 'Spreadsheet',
  word_document: 'Word Processor Doc',
  other: 'Legacy File',
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function tryExtractFieldsFromText(
  text: string
): Partial<Omit<WeekendAdminReport, 'id' | 'updatedAt'>> {
  const patch: Partial<Omit<WeekendAdminReport, 'id' | 'updatedAt'>> = {};
  const matchLine = (pattern: RegExp) => {
    const m = text.match(pattern);
    return m?.[1]?.trim() || '';
  };

  const priest = matchLine(/team\s*priest[:,\t\s]+([^\n\r,;|]+)/i);
  if (priest) patch.teamPriestName = priest;

  const set3 = matchLine(/3rd\s*setter[:,\t\s]+([^\n\r,;|]+)/i);
  if (set3) patch.thirdSetterName = set3;

  const set2 = matchLine(/2nd\s*setter[:,\t\s]+([^\n\r,;|]+)/i);
  if (set2) patch.secondSetterName = set2;

  const set1 = matchLine(/1st\s*setter[:,\t\s]+([^\n\r,;|]+)/i);
  if (set1) patch.firstSetterName = set1;

  const couplesMatch = text.match(/couples[:,\t\s]+(\d+)(?:[,\t\s]+(\d+))?/i);
  if (couplesMatch) {
    patch.couplesStart = Number(couplesMatch[1]);
    patch.couplesCompleted = Number(couplesMatch[2] ?? couplesMatch[1]);
  }

  const priestsMatch = text.match(/priests[:,\t\s]+(\d+)(?:[,\t\s]+(\d+))?/i);
  if (priestsMatch) {
    patch.priestsStart = Number(priestsMatch[1]);
    patch.priestsCompleted = Number(priestsMatch[2] ?? priestsMatch[1]);
  }

  const venue = matchLine(/venue[:,\t\s]+([^\n\r;|]+)/i);
  if (venue) patch.venueRecommendations = `Imported venue note: ${venue}`;

  return patch;
}

interface LegacyAdminReportImporterProps {
  attachments: LegacyReportAttachment[];
  disabled?: boolean;
  uploadedBy: string;
  onAddAttachment: (attachment: LegacyReportAttachment) => void;
  onRemoveAttachment: (id: string) => void;
  onApplyExtractedFields: (patch: Partial<Omit<WeekendAdminReport, 'id' | 'updatedAt'>>) => void;
}

export function LegacyAdminReportImporter({
  attachments,
  disabled = false,
  uploadedBy,
  onAddAttachment,
  onRemoveAttachment,
  onApplyExtractedFields,
}: LegacyAdminReportImporterProps) {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [previewAttachment, setPreviewAttachment] = useState<LegacyReportAttachment | null>(null);

  const handleFilesSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    files.forEach((file) => {
      const category = classifyFile(file);
      const id = `leg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const uploadedAt = new Date().toISOString();

      if (category === 'scanned_image') {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : undefined;
          onAddAttachment({
            id,
            fileName: file.name,
            mimeType: file.type || 'image/*',
            category,
            sizeBytes: file.size,
            uploadedAt,
            uploadedBy,
            previewDataUrl: dataUrl,
            extractedNote:
              'Scanned paper / handwritten image attached — click Preview to view side-by-side while transcribing.',
          });
          setStatusMessage(
            `Attached scanned image "${file.name}" for side-by-side handwritten review.`
          );
        };
        reader.readAsDataURL(file);
        return;
      }

      if (/\.(csv|tsv|txt)$/i.test(file.name)) {
        const reader = new FileReader();
        reader.onload = () => {
          const content = typeof reader.result === 'string' ? reader.result : '';
          const extracted = tryExtractFieldsFromText(content);
          const keys = Object.keys(extracted);
          if (keys.length > 0) {
            onApplyExtractedFields(extracted);
          }
          onAddAttachment({
            id,
            fileName: file.name,
            mimeType: file.type || 'text/plain',
            category,
            sizeBytes: file.size,
            uploadedAt,
            uploadedBy,
            extractedNote:
              keys.length > 0
                ? `Auto-extracted ${keys.length} field(s) into the report form.`
                : 'Legacy text/spreadsheet file archived with this report.',
          });
          setStatusMessage(
            keys.length > 0
              ? `Imported "${file.name}" and auto-filled ${keys.length} field(s) into the report.`
              : `Attached legacy file "${file.name}" to this Weekend Admin Report.`
          );
        };
        reader.readAsText(file);
        return;
      }

      // PDFs, .xlsx/.xls/.ods/.numbers, .docx/.doc/.odt/.rtf/.pages
      onAddAttachment({
        id,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        category,
        sizeBytes: file.size,
        uploadedAt,
        uploadedBy,
        extractedNote: `${CATEGORY_LABEL[category]} archived with this Weekend Admin Report.`,
      });
      setStatusMessage(`Attached ${CATEGORY_LABEL[category]} "${file.name}".`);
    });

    e.target.value = '';
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3.5 print:hidden">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="font-heading text-sm font-semibold text-[#53565A] flex items-center gap-1.5">
            <Paperclip className="h-4 w-4 text-[#00A3AD]" />
            Import Legacy Weekend Admin Report (All Formats Supported)
          </h2>
          <p className="text-[11px] text-slate-500">
            Accepts <strong>scanned paper reports with handwritten parts</strong>, all picture
            formats (JPG, PNG, HEIC, TIFF, WebP), <strong>PDFs</strong>, all{' '}
            <strong>spreadsheets</strong> (XLSX, XLS, ODS, CSV, Numbers), and all{' '}
            <strong>word processors</strong> (DOCX, DOC, ODT, RTF, Pages, TXT).
          </p>
        </div>

        {!disabled && (
          <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#00A3AD] hover:bg-[#00868f] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors shrink-0">
            <Upload className="h-3.5 w-3.5" />
            Upload Legacy File(s)
            <input
              type="file"
              multiple
              accept={ACCEPTED_LEGACY_FORMATS}
              onChange={handleFilesSelected}
              className="hidden"
            />
          </label>
        )}
      </div>

      {/* Format Tags */}
      <div className="flex flex-wrap items-center gap-1.5">
        <EntityTagButton
          variant="amber"
          icon={<ImageIcon className="h-3 w-3" />}
          target={{
            kind: 'info',
            category: 'supported formats',
            title: 'Scanned Paper & Handwritten Images',
            subtitle: 'JPG, PNG, HEIC, TIFF, WebP, BMP, GIF',
            summary:
              'Upload photos or scans of handwritten legacy Weekend Admin Reports for side-by-side preview and archiving.',
          }}
        >
          Scanned Images
        </EntityTagButton>
        <EntityTagButton
          variant="red"
          icon={<FileText className="h-3 w-3" />}
          target={{
            kind: 'info',
            category: 'supported formats',
            title: 'PDF & Word Processor Documents',
            subtitle: 'PDF, DOCX, DOC, ODT, RTF, Pages, TXT',
            summary:
              'TXT files auto-extract fields when formatted; PDF and Word documents are archived with this report.',
          }}
        >
          PDF &amp; Word Docs
        </EntityTagButton>
        <EntityTagButton
          variant="emerald"
          icon={<FileSpreadsheet className="h-3 w-3" />}
          target={{
            kind: 'info',
            category: 'supported formats',
            title: 'Spreadsheets & CSV Archives',
            subtitle: 'XLSX, XLS, ODS, CSV, TSV, Numbers',
            summary:
              'CSV and TSV files automatically map key fields like Setters, Team Priest, and Couple counts into the report.',
          }}
        >
          Spreadsheets &amp; CSV
        </EntityTagButton>
      </div>

      {statusMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Attached Legacy Files List */}
      {attachments.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Attached Legacy Reports ({attachments.length})
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF8] p-3 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="font-semibold text-[#53565A] truncate">{att.fileName}</p>
                  <p className="text-[11px] text-slate-500">
                    {CATEGORY_LABEL[att.category]} • {formatFileSize(att.sizeBytes)}
                  </p>
                  {att.extractedNote && (
                    <p className="text-[11px] text-[#007a82] flex items-center gap-1">
                      <Sparkles className="h-3 w-3 shrink-0" />
                      <span className="truncate">{att.extractedNote}</span>
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {att.previewDataUrl && (
                    <button
                      type="button"
                      onClick={() => setPreviewAttachment(att)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#00A3AD]/35 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#007a82] hover:bg-[#00A3AD]/10"
                    >
                      <Eye className="h-3 w-3" />
                      View Scan
                    </button>
                  )}
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() => onRemoveAttachment(att.id)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-[#CB333B]"
                      title="Remove attachment"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Scanned Paper / Handwritten Image Viewer Modal */}
      {previewAttachment?.previewDataUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={() => setPreviewAttachment(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
              <div>
                <p className="text-xs font-bold text-[#53565A]">{previewAttachment.fileName}</p>
                <p className="text-[11px] text-slate-500">
                  Scanned Paper / Handwritten Legacy Report Preview
                </p>
              </div>
              <button aria-label="Close"
                type="button"
                onClick={() => setPreviewAttachment(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-slate-900 p-4 flex items-center justify-center">
              <img
                src={previewAttachment.previewDataUrl}
                alt={previewAttachment.fileName}
                className="max-h-[75vh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
