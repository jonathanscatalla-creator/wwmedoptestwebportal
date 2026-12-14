'use client';

import { useEffect } from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  Lock,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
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
      className="fixed inset-0 z-[60] flex items-center justify-end bg-slate-900/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-viewer-title"
      onClick={onClose}
    >
      <div
        className="flex h-svh w-full max-w-5xl flex-col overflow-x-clip bg-white shadow-2xl safe-pb"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          className={`relative flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pl-5 pr-16 py-4 sm:pl-6 sm:pr-16 ${
            isWeekend ? 'border-t-[4px] border-t-[#CB333B]' : 'border-t-[4px] border-t-[#00A3AD]'
          }`}
        >
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Close document viewer"
            className="absolute right-3.5 top-3.5 sm:right-4 sm:top-4 z-10 h-10 w-10 rounded-full p-0"
          >
            <X className="h-5 w-5" />
          </Button>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {isWeekend ? (
                <EntityTagButton
                  variant="red"
                  icon={<Lock className="h-3 w-3" />}
                  target={{
                    kind: 'info',
                    category: 'weekend ao2019 outline',
                    title: doc.title,
                    subtitle: `AO2019 Official Manuscript${doc.talkNumber ? ` • Talk ${String(doc.talkNumber).padStart(2, '0')}` : ''}`,
                    summary:
                      doc.description ||
                      'Official AO2019 Weekend talk outline restricted to ZET and Pillar 2 (Teams).',
                  }}
                >
                  Weekend AO2019{doc.talkNumber ? ` • Talk ${String(doc.talkNumber).padStart(2, '0')}` : ''}
                </EntityTagButton>
              ) : (
                <EntityTagButton
                  variant="teal"
                  icon={<FileText className="h-3 w-3" />}
                  target={{
                    kind: 'info',
                    category: 'enrichment guide',
                    title: doc.title,
                    subtitle: doc.subCategory ?? 'Enrichment Guide',
                    summary:
                      doc.description ||
                      'Official WWME Philippines enrichment & LCDJ formation outline.',
                  }}
                >
                  {doc.subCategory ?? 'Enrichment Guide'}
                </EntityTagButton>
              )}
              <EntityTagButton
                variant="yellow"
                target={{
                  kind: 'info',
                  category: 'document version',
                  title: doc.versionLabel,
                  subtitle: doc.title,
                  facts: [
                    { label: 'Updated', value: doc.updatedAt },
                    ...(doc.createdBy ? [{ label: 'Author', value: doc.createdBy }] : []),
                  ],
                }}
              >
                {doc.versionLabel}
              </EntityTagButton>
              <EntityTagButton
                variant="slate"
                target={{
                  kind: 'info',
                  category: 'presenter track',
                  title: TARGET_SET_LABELS[doc.targetSet],
                  subtitle: doc.title,
                  summary: 'Designated presenting team set or community track for this outline.',
                }}
              >
                {TARGET_SET_LABELS[doc.targetSet]}
              </EntityTagButton>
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
              If Google Docs prompts for Google account sign-in, click <strong>Open in Google Docs</strong> above.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
