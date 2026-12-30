'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, AlertCircle, Link2, Lock, X } from 'lucide-react';
import { Button, Input, Select, Textarea } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import {
  extractGoogleDocId,
  isValidGoogleDocsUrl,
  TARGET_SET_LABELS,
} from '@/lib/library-seed';
import type {
  EnrichmentSubCategory,
  LibraryDocCategory,
  LibraryDocument,
  WeekendTalkSet,
} from '@/types/communio';

interface DocFormDrawerProps {
  open: boolean;
  defaultCategory: LibraryDocCategory;
  editingDoc: LibraryDocument | null;
  canManageWeekendTalks: boolean;
  canManageEnrichments: boolean;
  authorName: string;
  onClose: () => void;
  onSave: (
    payload: Omit<LibraryDocument, 'id' | 'updatedAt'>,
    editingId?: string
  ) => void;
}

const SUB_CATEGORIES: EnrichmentSubCategory[] = [
  'LCDJ Modules',
  'Anniversary Talks',
  'Dialogue Refreshers',
  'Liturgical Guides',
];

export function DocFormDrawer({
  open,
  defaultCategory,
  editingDoc,
  canManageWeekendTalks,
  canManageEnrichments,
  authorName,
  onClose,
  onSave,
}: DocFormDrawerProps) {
  const [category, setCategory] = useState<LibraryDocCategory>(defaultCategory);
  const [subCategory, setSubCategory] = useState<EnrichmentSubCategory>('LCDJ Modules');
  const [title, setTitle] = useState('');
  const [talkNumber, setTalkNumber] = useState<string>('');
  const [targetSet, setTargetSet] = useState<WeekendTalkSet>('all');
  const [versionLabel, setVersionLabel] = useState('');
  const [googleDocUrl, setGoogleDocUrl] = useState('');
  const [downloadBackupUrl, setDownloadBackupUrl] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [prevOpen, setPrevOpen] = useState(false);
  const [prevEditingDoc, setPrevEditingDoc] = useState(editingDoc);
  const [prevDefaultCategory, setPrevDefaultCategory] = useState(defaultCategory);
  const [prevCanManageWeekend, setPrevCanManageWeekend] = useState(canManageWeekendTalks);
  const [prevCanManageEnrich, setPrevCanManageEnrich] = useState(canManageEnrichments);
  if (
    open !== prevOpen ||
    editingDoc !== prevEditingDoc ||
    defaultCategory !== prevDefaultCategory ||
    canManageWeekendTalks !== prevCanManageWeekend ||
    canManageEnrichments !== prevCanManageEnrich
  ) {
    setPrevOpen(open);
    setPrevEditingDoc(editingDoc);
    setPrevDefaultCategory(defaultCategory);
    setPrevCanManageWeekend(canManageWeekendTalks);
    setPrevCanManageEnrich(canManageEnrichments);
    if (open) {
      if (editingDoc) {
        setCategory(editingDoc.category);
        setSubCategory(editingDoc.subCategory ?? 'LCDJ Modules');
        setTitle(editingDoc.title);
        setTalkNumber(editingDoc.talkNumber ? String(editingDoc.talkNumber) : '');
        setTargetSet(editingDoc.targetSet);
        setVersionLabel(editingDoc.versionLabel);
        setGoogleDocUrl(editingDoc.googleDocUrl);
        setDownloadBackupUrl(editingDoc.downloadBackupUrl ?? '');
        setDescription(editingDoc.description);
      } else {
        const safeCategory: LibraryDocCategory =
          defaultCategory === 'weekend_talk_mentality' && !canManageWeekendTalks
            ? 'enrichment_module'
            : defaultCategory === 'enrichment_module' && !canManageEnrichments
            ? 'weekend_talk_mentality'
            : defaultCategory;
        setCategory(safeCategory);
        setSubCategory('LCDJ Modules');
        setTitle('');
        setTalkNumber(safeCategory === 'weekend_talk_mentality' ? '1' : '');
        setTargetSet(safeCategory === 'weekend_talk_mentality' ? 'set_1' : 'all');
        setVersionLabel(
          safeCategory === 'weekend_talk_mentality' ? 'AO2019 Final Approved' : '2026 DOP Update'
        );
        setGoogleDocUrl('');
        setDownloadBackupUrl('');
        setDescription('');
      }
      setError(null);
    }
  }

  if (!open) return null;

  const extractedId = extractGoogleDocId(googleDocUrl);
  const urlValid = isValidGoogleDocsUrl(googleDocUrl);
  const isWeekend = category === 'weekend_talk_mentality';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isWeekend && !canManageWeekendTalks) {
      setError(
        'Only the Zone Ecclesial Team (ZET) and Pillar 2 (Teams) can manage Weekend Talk Outlines & Mentality.'
      );
      return;
    }
    if (!isWeekend && !canManageEnrichments) {
      setError(
        'Only the Zone Ecclesial Team (ZET) and Pillar 3 (Community) can manage Enrichment Outlines & Mentality.'
      );
      return;
    }
    if (!title.trim()) {
      setError('Please enter a document title.');
      return;
    }
    if (!urlValid || !extractedId) {
      setError('Please enter a valid Google Docs or Google Drive URL (e.g., https://docs.google.com/document/d/.../edit).');
      return;
    }
    if (!versionLabel.trim()) {
      setError('Please specify a version tag (e.g., AO2019 Approved or Ver 2026.01).');
      return;
    }

    const parsedTalk = isWeekend && talkNumber ? Number(talkNumber) : null;
    if (isWeekend && parsedTalk !== null && (parsedTalk < 1 || parsedTalk > 12)) {
      setError('Weekend Talk number must be between 1 and 12.');
      return;
    }

    onSave(
      {
        category,
        subCategory: isWeekend ? undefined : subCategory,
        title: title.trim(),
        talkNumber: parsedTalk,
        targetSet,
        versionLabel: versionLabel.trim(),
        description: description.trim(),
        googleDocUrl: googleDocUrl.trim(),
        googleDocId: extractedId,
        downloadBackupUrl: downloadBackupUrl.trim() || undefined,
        createdBy: editingDoc?.createdBy ?? authorName,
      },
      editingDoc?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-end bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-form-title"
      onClick={onClose}
    >
      <div
        className="flex h-svh w-full max-w-xl flex-col overflow-x-clip bg-white shadow-2xl safe-pb"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`flex items-start justify-between gap-3 border-b border-gray-100 px-4 py-4 sm:px-6 ${
            isWeekend ? 'border-t-[4px] border-t-[#CB333B]' : 'border-t-[4px] border-t-[#00A3AD]'
          }`}
        >
          <div className="min-w-0">
            <h2 id="doc-form-title" className="font-heading text-lg font-semibold text-[#53565A]">
              {editingDoc ? 'Edit / Replace Library Document' : 'Add Document to Library'}
            </h2>
            <p className="text-xs text-[#53565A]/75">
              Link an official Google Doc outline with version tagging and presenter targeting.
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} className="h-9 w-9 shrink-0 p-0" aria-label="Close">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto overscroll-contain space-y-4 px-4 py-5 sm:px-6">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#CB333B]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Document Tier / Category */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#53565A]">Document Library Section</label>
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value as LibraryDocCategory)}
              disabled={!(canManageEnrichments && canManageWeekendTalks)}
            >
              {canManageEnrichments && (
                <option value="enrichment_module">
                  Enrichment Outlines &amp; Mentality (ZET &amp; Pillar 3: Community)
                </option>
              )}
              {canManageWeekendTalks && (
                <option value="weekend_talk_mentality">
                  Weekend Talk Outlines &amp; Mentality (ZET &amp; Pillar 2: Teams)
                </option>
              )}
            </Select>
            {!(canManageEnrichments && canManageWeekendTalks) && (
              <p className="flex items-center gap-1 text-[11px] text-[#53565A]/70">
                <Lock className="h-3 w-3" />
                {canManageWeekendTalks
                  ? 'Weekend Talk Outlines & Mentality are managed by ZET and Pillar 2 (Teams).'
                  : 'Enrichment Outlines & Mentality are managed by ZET and Pillar 3 (Community).'}
              </p>
            )}
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#53565A]">Document Title *</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isWeekend
                  ? 'e.g., Talk 04: Feelings & Understanding Our Emotions'
                  : 'e.g., Gifted to Give — LCDJ Enrichment Guide'
              }
              required
            />
          </div>

          {/* Conditional Sub-Category OR Talk Number */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {isWeekend ? (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#53565A]">Weekend Talk Number (1–12)</label>
                <Select value={talkNumber} onChange={(e) => setTalkNumber(e.target.value)}>
                  {Array.from({ length: 12 }, (_, idx) => idx + 1).map((n) => (
                    <option key={n} value={String(n)}>
                      Talk {String(n).padStart(2, '0')}
                    </option>
                  ))}
                </Select>
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#53565A]">Enrichment Category</label>
                <Select
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value as EnrichmentSubCategory)}
                >
                  {SUB_CATEGORIES.map((sc) => (
                    <option key={sc} value={sc}>
                      {sc}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#53565A]">Version Tag *</label>
              <Input
                value={versionLabel}
                onChange={(e) => setVersionLabel(e.target.value)}
                placeholder="e.g., AO2019 Final Approved"
                required
              />
            </div>
          </div>

          {/* Target Presenter / Track */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#53565A]">Presenter / Track Target</label>
            <Select
              value={targetSet}
              onChange={(e) => setTargetSet(e.target.value as WeekendTalkSet)}
            >
              {(Object.keys(TARGET_SET_LABELS) as WeekendTalkSet[]).map((k) => (
                <option key={k} value={k}>
                  {TARGET_SET_LABELS[k]}
                </option>
              ))}
            </Select>
          </div>

          {/* Google Docs URL with Live ID Extractor */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#53565A]">Google Docs URL *</label>
            <Input
              type="url"
              value={googleDocUrl}
              onChange={(e) => setGoogleDocUrl(e.target.value)}
              placeholder="https://docs.google.com/document/d/1abcXYZ.../edit"
              required
            />
            {googleDocUrl.trim() && (
              <div className="flex items-center gap-2 pt-1 text-xs">
                {urlValid && extractedId ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#00A3AD]" />
                    <span className="text-[#00A3AD]">Valid Google Docs link • ID extracted:</span>
                    <EntityTagButton
                      variant="teal"
                      className="font-mono text-[11px]"
                      target={{
                        kind: 'info',
                        category: 'google docs document id',
                        title: extractedId,
                        subtitle: title.trim() || 'Linked Library Outline',
                        summary: 'Verified Google Docs / Drive identifier extracted from the provided URL.',
                        facts: [{ label: 'Source URL', value: googleDocUrl.trim() }],
                      }}
                    >
                      {extractedId.slice(0, 22)}
                      {extractedId.length > 22 ? '…' : ''}
                    </EntityTagButton>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5 text-[#CB333B]" />
                    <span className="text-[#CB333B]">
                      Must be a valid docs.google.com or drive.google.com link containing a document ID.
                    </span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#53565A]">Short Description</label>
            <Textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Key formation goal, audience notes, or outline highlights..."
            />
          </div>

          {/* Optional Backup Link */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#53565A]">
              Optional Offline Backup / PDF Download URL
            </label>
            <Input
              type="url"
              value={downloadBackupUrl}
              onChange={(e) => setDownloadBackupUrl(e.target.value)}
              placeholder="https://drive.google.com/... (leave blank to auto-export Google Doc as PDF)"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-gray-100 pt-4">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingDoc ? 'Save Changes' : 'Add to Library'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
