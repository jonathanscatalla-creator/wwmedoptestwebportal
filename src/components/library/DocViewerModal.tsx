'use client';

import { useEffect } from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  Lock,
  X,
} from 'lucide-react';
import { Badge, Button } from '@/components/ui/primitives';
import {
  buildGoogleDocEmbedUrl,
  buildGoogleDocExportUrl,
  TARGET_SET_LABELS,
} from '@/lib/library-seed';
import type { LibraryDocument } from '@/types/communio';

interface DocViewerModalProps {
  document: LibraryDocument | null;
  onClose: () => void;
}

export function DocViewerModal({ document: doc, onClose }: DocViewerModalProps) {
  useEffect(() => {
    if (!doc) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [doc, onClose]);

  if (!doc) return null;

  const isWeekend = doc.category === 'weekend_talk_mentality';
  const embedUrl = buildGoogleDocEmbedUrl(doc.googleDocUrl, doc.googleDocId);
  const downloadUrl =
    doc.downloadBackupUrl || buildGoogleDocExportUrl(doc.googleDocUrl, 'pdf', doc.googleDocId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-viewer-title"
      onClick={onClose}
    >
      <div
        className="flex h-dvh w-full max-w-5xl flex-col bg-white shadow-2xl safe-pb"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          className={`flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 px-5 py-4 sm:px-6 ${
            isWeekend ? 'border-t-[4px] border-t-[#CB333B]' : 'border-t-[4px] border-t-[#00A3AD]'
          }`}
        >
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {isWeekend ? (
                <Badge variant="red">
                  <Lock className="h-3 w-3" />
                  Weekend AO2019{doc.talkNumber ? ` • Talk ${String(doc.talkNumber).padStart(2, '0')}` : ''}
                </Badge>
              ) : (
                <Badge variant="teal">
                  <FileText className="h-3 w-3" />
                  {doc.subCategory ?? 'Enrichment Module'}
                </Badge>
              )}
              <Badge variant="yellow">{doc.versionLabel}</Badge>
              <Badge variant="slate">{TARGET_SET_LABELS[doc.targetSet]}</Badge>
            </div>
            <h2
              id="doc-viewer-title"
              className="font-heading text-lg font-semibold text-[#53565A] sm:text-xl"
            >
              {doc.title}
            </h2>
            {doc.description && (
              <p className="text-xs text-[#53565A]/80 line-clamp-2">{doc.description}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-gray-200 bg-[#FAFAF8] px-3.5 text-xs font-medium text-[#53565A] transition-colors hover:border-[#00A3AD] hover:text-[#00A3AD]"
            >
              <Download className="h-3.5 w-3.5" />
              Export PDF
            </a>
            <a
              href={doc.googleDocUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#CB333B] px-4 text-xs font-medium text-white shadow-xs transition-colors hover:bg-[#B02A31]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open in Google Docs
            </a>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              aria-label="Close document viewer"
              className="h-9 w-9 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Embedded Google Docs Preview Area */}
        <div className="relative flex-1 bg-[#FAFAF8]">
          <iframe
            src={embedUrl}
            title={doc.title}
            className="h-full w-full border-0 bg-white"
            allow="autoplay; clipboard-read; clipboard-write"
          />
          <div className="border-t border-gray-100 bg-[#FAFAF8] px-5 py-2 text-[11px] text-[#53565A]/75 flex flex-wrap items-center justify-between gap-2">
            <span>
              Google Doc ID: <code className="font-mono text-[#53565A]">{doc.googleDocId ?? 'linked'}</code>
            </span>
            <span>
              If Google Docs prompts for workspace sign-in, click <strong>Open in Google Docs</strong> above.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
