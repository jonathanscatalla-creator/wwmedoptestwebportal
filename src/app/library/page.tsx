'use client';

import { useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Lock,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  Input,
  WwmeWatermark,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import {
  CLICKABLE_CARD_CLASS,
  useUrlModalState,
} from '@/components/ui/UniversalCardModal';
import { DocViewerModal } from '@/components/library/DocViewerModal';
import { DocFormDrawer } from '@/components/library/DocFormDrawer';
import { ChangeHistoryButton } from '@/components/audit/ChangeHistoryDrawer';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import {
  buildGoogleDocExportUrl,
  ENRICHMENT_FILTER_CHIPS,
  TARGET_SET_LABELS,
} from '@/lib/library-seed';
import type {
  EnrichmentSubCategory,
  LibraryDocCategory,
  LibraryDocument,
  WeekendTalkSet,
} from '@/types/communio';

const WEEKEND_SET_CHIPS: Array<{ value: 'all_sets' | WeekendTalkSet; label: string }> = [
  { value: 'all_sets', label: 'All Talks (1–12)' },
  { value: 'set_1', label: 'Set 1' },
  { value: 'set_2', label: 'Set 2' },
  { value: 'set_3', label: 'Set 3' },
];

export default function DocumentLibraryPage() {
  const {
    profile,
    isZET,
    canViewLibraryCategory,
    canManageLibraryCategory,
  } = usePermissions();

  const libraryDocuments = useCommunioStore((s) => s.libraryDocuments);
  const addLibraryDocument = useCommunioStore((s) => s.addLibraryDocument);
  const updateLibraryDocument = useCommunioStore((s) => s.updateLibraryDocument);
  const deleteLibraryDocument = useCommunioStore((s) => s.deleteLibraryDocument);

  const [activeTier, setActiveTier] = useState<LibraryDocCategory>('enrichment_module');
  const [searchQuery, setSearchQuery] = useState('');
  const [enrichmentFilter, setEnrichmentFilter] = useState<'All' | EnrichmentSubCategory>('All');
  const [weekendSetFilter, setWeekendSetFilter] = useState<'all_sets' | WeekendTalkSet>('all_sets');

  const [viewingDocId, setViewingDocId] = useUrlModalState('document');
  const viewingDoc = useMemo(
    () => libraryDocuments.find((d) => d.id === viewingDocId) ?? null,
    [libraryDocuments, viewingDocId]
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<LibraryDocument | null>(null);

  const enrichmentDocs = useMemo(
    () => libraryDocuments.filter((d) => d.category === 'enrichment_module'),
    [libraryDocuments]
  );

  const weekendDocs = useMemo(
    () =>
      libraryDocuments
        .filter((d) => d.category === 'weekend_talk_mentality')
        .sort((a, b) => (a.talkNumber ?? 99) - (b.talkNumber ?? 99)),
    [libraryDocuments]
  );

  const canViewActiveTier = canViewLibraryCategory(activeTier);
  const canManageActiveTier = canManageLibraryCategory(activeTier);

  const filteredDocs = useMemo(() => {
    if (!canViewActiveTier) return [];
    const base = activeTier === 'enrichment_module' ? enrichmentDocs : weekendDocs;
    const q = searchQuery.trim().toLowerCase();

    return base.filter((doc) => {
      if (activeTier === 'enrichment_module' && enrichmentFilter !== 'All') {
        if (doc.subCategory !== enrichmentFilter) return false;
      }
      if (activeTier === 'weekend_talk_mentality' && weekendSetFilter !== 'all_sets') {
        const isTalk12CoPresented =
          doc.talkNumber === 12 &&
          (weekendSetFilter === 'set_2' || weekendSetFilter === 'set_3');
        if (doc.targetSet !== weekendSetFilter && !isTalk12CoPresented) return false;
      }
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.description.toLowerCase().includes(q) ||
        doc.versionLabel.toLowerCase().includes(q) ||
        (doc.subCategory?.toLowerCase().includes(q) ?? false) ||
        TARGET_SET_LABELS[doc.targetSet].toLowerCase().includes(q) ||
        (doc.talkNumber ? `talk ${doc.talkNumber}`.includes(q) : false)
      );
    });
  }, [
    activeTier,
    canViewActiveTier,
    enrichmentDocs,
    weekendDocs,
    enrichmentFilter,
    weekendSetFilter,
    searchQuery,
  ]);

  const handleOpenAdd = () => {
    if (!canManageActiveTier) return;
    setEditingDoc(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (doc: LibraryDocument) => {
    if (!canManageLibraryCategory(doc.category)) return;
    setEditingDoc(doc);
    setFormOpen(true);
  };

  const handleSaveDoc = (
    payload: Omit<LibraryDocument, 'id' | 'updatedAt'>,
    editingId?: string
  ) => {
    if (!canManageLibraryCategory(payload.category)) return;
    if (editingId) {
      updateLibraryDocument(editingId, payload);
    } else {
      addLibraryDocument(payload);
    }
  };

  return (
    <div className="space-y-6">
      {/* Branded Library Hero Header */}
      <Card className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-56 w-56" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#CB333B]">
              <BookOpen className="h-3.5 w-3.5" />
              Mentality & Formation Library
            </p>
            <h1 className="mt-1 font-heading text-2xl font-semibold tracking-tight text-[#53565A] sm:text-3xl">
              Weekend Talk &amp; Enrichment Outlines and Mentality Library
            </h1>
            <p className="mt-1.5 text-sm text-[#53565A]/80">
              Central Google Docs library for Enrichment Outlines &amp; Mentality (Stewarded by ZET &amp; Pillar 3 Community) and AO2019 Weekend Talk Outlines &amp; Mentality (Stewarded by ZET &amp; Pillar 2 Teams).
            </p>
          </div>

          {canManageActiveTier && (
            <Button variant="primary" onClick={handleOpenAdd} className="shrink-0">
              <Plus className="h-4 w-4" />
              Add Document
            </Button>
          )}
        </div>
      </Card>

      {/* Segmented Dual Navigation Tabs */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Document Library Sections"
          className="inline-flex flex-wrap items-center gap-2 rounded-2xl border border-gray-100 bg-white p-1.5 shadow-xs"
        >
          <button
            role="tab"
            aria-selected={activeTier === 'enrichment_module'}
            onClick={() => setActiveTier('enrichment_module')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all ${
              activeTier === 'enrichment_module'
                ? 'bg-[#00A3AD] text-white shadow-xs'
                : 'text-[#53565A] hover:bg-[#FAFAF8]'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Enrichment Outlines &amp; Mentality</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                activeTier === 'enrichment_module'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#00A3AD]/10 text-[#00777F]'
              }`}
            >
              {enrichmentDocs.length} Guides
            </span>
          </button>

          <button
            role="tab"
            aria-selected={activeTier === 'weekend_talk_mentality'}
            onClick={() => setActiveTier('weekend_talk_mentality')}
            title={
              canManageLibraryCategory('weekend_talk_mentality')
                ? 'ZET & Pillar 2: Teams Access — AO2019 Weekend Talk Outlines & Mentality'
                : 'Restricted to Zone Ecclesial Team (ZET) & Pillar 2: Teams'
            }
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all ${
              activeTier === 'weekend_talk_mentality'
                ? canViewLibraryCategory('weekend_talk_mentality')
                  ? 'bg-[#CB333B] text-white shadow-xs'
                  : 'bg-[#53565A] text-white shadow-xs'
                : 'text-[#53565A] hover:bg-[#FAFAF8]'
            }`}
          >
            <Lock className="h-4 w-4" />
            <span>Weekend Talk Outlines &amp; Mentality (AO2019)</span>
            {canViewLibraryCategory('weekend_talk_mentality') ? (
              <span className="rounded-full bg-[#F0B323] px-2 py-0.5 text-xs font-semibold text-slate-900 tabular-nums">
                ZET &amp; Teams • {weekendDocs.length} Talks
              </span>
            ) : (
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-[#53565A]/75">
                ZET &amp; Teams Only
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#53565A]/80">
          <ShieldCheck className="h-4 w-4 text-[#00A3AD]" />
          <span>
            Signed in as <strong>{profile.coupleNickname}</strong> •{' '}
            {isZET
              ? 'ZET Stewardship (Weekend Talks & Enrichments)'
              : canManageLibraryCategory('weekend_talk_mentality')
              ? 'Pillar 2: Teams Lead (Weekend Talks)'
              : canManageLibraryCategory('enrichment_module')
              ? 'Pillar 3: Community Lead (Enrichments)'
              : 'View-Only Access (Enrichments)'}
          </span>
        </div>
      </div>

      {/* Tier 2 Locked Vault Fallback for Non-ZET / Non-Teams Roles */}
      {!canViewActiveTier ? (
        <Card accentStrip="red" className="bg-white">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#CB333B]/10 text-[#CB333B]">
              <Lock className="h-7 w-7" />
            </div>
            <EntityTagButton
              variant="red"
              className="mt-4"
              target={{
                kind: 'info',
                category: 'library access policy',
                title: 'Weekend Talk Outlines & Mentality Library',
                subtitle: '403 • Restricted to ZET & Pillar 2 (Teams)',
                summary:
                  'Official Asian Outline (AO2019) manuscripts and Talks 1–12 mentalities are entrusted exclusively to ZET and Pillar 2: Weekend Presenting Teams.',
              }}
            >
              403 • Restricted to ZET &amp; Pillar 2 (Teams)
            </EntityTagButton>
            <h2 className="mt-3 font-heading text-xl font-semibold text-[#53565A]">
              Weekend Talk Outlines &amp; Mentality Library is Locked
            </h2>
            <p className="mt-2 max-w-lg text-sm text-[#53565A]/80">
              Official World Council approved Asian Outline (AO2019) manuscripts and Talks 1–12
              mentalities are entrusted exclusively to the{' '}
              <strong className="text-[#53565A]">Zone Ecclesial Team (ZET)</strong> and{' '}
              <strong className="text-[#53565A]">Pillar 2: Weekend Presenting Teams</strong>.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button variant="primary" onClick={() => setActiveTier('enrichment_module')}>
                Return to Enrichment Outlines &amp; Mentality
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Search Bar & Filter Chips */}
          <Card className="p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#53565A]/50" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    activeTier === 'enrichment_module'
                      ? 'Search enrichments, LCDJ topics, or versions...'
                      : 'Search Talks 1–12, presenter sets, or AO2019 keywords...'
                  }
                  className="pl-10"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {activeTier === 'enrichment_module'
                  ? ENRICHMENT_FILTER_CHIPS.map((chip) => {
                      const active = enrichmentFilter === chip;
                      return (
                        <button
                          key={chip}
                          onClick={() => setEnrichmentFilter(chip)}
                          className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                            active
                              ? 'bg-[#00A3AD] text-white shadow-xs'
                              : 'border border-gray-200 bg-[#FAFAF8] text-[#53565A] hover:border-[#00A3AD]/50 hover:text-[#00A3AD]'
                          }`}
                        >
                          {chip}
                        </button>
                      );
                    })
                  : WEEKEND_SET_CHIPS.map((chip) => {
                      const active = weekendSetFilter === chip.value;
                      return (
                        <button
                          key={chip.value}
                          onClick={() => setWeekendSetFilter(chip.value)}
                          className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                            active
                              ? 'bg-[#CB333B] text-white shadow-xs'
                              : 'border border-gray-200 bg-[#FAFAF8] text-[#53565A] hover:border-[#CB333B]/50 hover:text-[#CB333B]'
                          }`}
                        >
                          {chip.label}
                        </button>
                      );
                    })}
              </div>
            </div>
          </Card>

          {/* Document Card Grid */}
          {filteredDocs.length === 0 ? (
            <Card className="p-10 text-center">
              <FileText className="mx-auto h-10 w-10 text-[#53565A]/35" />
              <p className="mt-3 font-heading text-base font-semibold text-[#53565A]">
                No matching documents found
              </p>
              <p className="mt-1 text-xs text-[#53565A]/75">
                Try adjusting your search keywords or filter chips, or add a new Google Doc link.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 fold-hinge-safe">
              {filteredDocs.map((doc) => {
                const isWeekend = doc.category === 'weekend_talk_mentality';
                const exportUrl =
                  doc.downloadBackupUrl ||
                  buildGoogleDocExportUrl(doc.googleDocUrl, 'pdf', doc.googleDocId);

                return (
                  <Card
                    key={doc.id}
                    accentStrip={isWeekend ? 'red' : 'teal'}
                    role="button"
                    tabIndex={0}
                    onClick={() => setViewingDocId(doc.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setViewingDocId(doc.id);
                      }
                    }}
                    className={`group flex flex-col justify-between p-5 ${CLICKABLE_CARD_CLASS}`}
                  >
                    <div className="space-y-3">
                      {/* Top Row: Category & Version Tags */}
                      <div
                        className="flex flex-wrap items-center justify-between gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {isWeekend ? (
                          <EntityTagButton
                            variant="red"
                            icon={<Sparkles className="h-3 w-3" />}
                            showChevron
                            target={{ kind: 'document', document: doc }}
                          >
                            Weekend AO2019
                            {doc.talkNumber ? ` • T${String(doc.talkNumber).padStart(2, '0')}` : ''}
                          </EntityTagButton>
                        ) : (
                          <EntityTagButton
                            variant="teal"
                            showChevron
                            target={{ kind: 'document', document: doc }}
                          >
                            {doc.subCategory ?? 'Enrichment'}
                          </EntityTagButton>
                        )}
                        <EntityTagButton
                          variant="yellow"
                          target={{
                            kind: 'info',
                            category: 'document version & track',
                            title: doc.title,
                            subtitle: `${doc.versionLabel} • ${TARGET_SET_LABELS[doc.targetSet]}`,
                            summary:
                              doc.description ||
                              'Official WWME formation outline linked via Google Docs.',
                            facts: [
                              { label: 'Target Track', value: TARGET_SET_LABELS[doc.targetSet] },
                              { label: 'Updated', value: doc.updatedAt },
                              ...(doc.createdBy
                                ? [{ label: 'Maintained By', value: doc.createdBy }]
                                : []),
                            ],
                            tags: [
                              {
                                label: 'Open Document Preview',
                                variant: 'teal',
                                target: { kind: 'document', document: doc },
                              },
                            ],
                          }}
                        >
                          {doc.versionLabel}
                        </EntityTagButton>
                      </div>

                      {/* Minimalist Title & Concise Summary */}
                      <div>
                        <h3 className="font-heading text-lg font-semibold leading-snug text-[#53565A] group-hover:text-[#CB333B] transition-colors">
                          {doc.title}
                        </h3>
                      </div>

                      <p className="text-xs leading-relaxed text-[#53565A]/80 line-clamp-2">
                        {doc.description || 'Official WWME formation outline linked via Google Docs.'}
                      </p>
                    </div>

                    {/* Footer Metadata & Action Buttons */}
                    <div className="mt-5 space-y-3 border-t border-gray-100 pt-3.5">
                      <div className="flex items-center justify-between text-[11px] text-[#53565A]/65">
                        <span>Updated {doc.updatedAt}</span>
                        <span>{TARGET_SET_LABELS[doc.targetSet]}</span>
                      </div>

                      <div
                        className="flex flex-wrap items-center gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => setViewingDocId(doc.id)}
                          className="flex-1"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View Outline
                        </Button>

                        <a
                          href={doc.googleDocUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 text-xs font-medium text-[#53565A] transition-colors hover:border-[#CB333B]/50 hover:text-[#CB333B]"
                          title="Open in Google Docs"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Google Docs
                        </a>

                        <a
                          href={exportUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-[#53565A] transition-colors hover:border-[#00A3AD] hover:text-[#00A3AD]"
                          title="Download / Export Offline PDF"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>

                        <ChangeHistoryButton entryId={doc.id} entryLabel={doc.title} />

                        {canManageLibraryCategory(doc.category) && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(doc)}
                              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white text-[#53565A] transition-colors hover:border-[#F0B323] hover:text-[#9A7000]"
                              title="Edit / Replace Document"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteLibraryDocument(doc.id)}
                              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white text-[#53565A]/70 transition-colors hover:border-red-300 hover:text-[#CB333B]"
                              title="Remove Document"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Embedded Google Doc Viewer Modal */}
      <DocViewerModal document={viewingDoc} onClose={() => setViewingDocId(null)} />

      {/* Add / Edit Document Drawer */}
      <DocFormDrawer
        open={formOpen}
        defaultCategory={activeTier}
        editingDoc={editingDoc}
        canManageWeekendTalks={canManageLibraryCategory('weekend_talk_mentality')}
        canManageEnrichments={canManageLibraryCategory('enrichment_module')}
        authorName={profile.coupleNickname}
        onClose={() => {
          setFormOpen(false);
          setEditingDoc(null);
        }}
        onSave={handleSaveDoc}
      />
    </div>
  );
}
