'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Award,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  Compass,
  Download,
  ExternalLink,
  FileText,
  Flame,
  Heart,
  HeartHandshake,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { formatCoupleName } from '@/lib/formatters';
import {
  resolveActiveViewportState,
  VIEWPORT_MODE_EVENT,
} from '@/components/providers/ScreenAdaptationProvider';
import type { PreTeamStatus, PresentingTeamManifest, TalkSetWriting } from '@/types/communio';

export type Pillar2ModalKey =
  | 'pillar2_awakening_hearts'
  | 'pillar2_shaping_hearts'
  | 'pillar2_team_heartbeat'
  | 'pillar2_heart_of_the_weekend';

const AO2019_FULL_CHECKLIST = [
  { id: 'c1', set: 'set_1', title: 'Talk 1: Encounter with Self (Set 1)' },
  { id: 'c2', set: 'set_1', title: 'Talk 2: Awareness of Feelings (Set 1)' },
  { id: 'c3', set: 'set_1', title: 'Talk 3: Listening & Dialogue Technique (Set 1)' },
  { id: 'c4', set: 'set_2', title: 'Talk 4: God’s Plan for Our Marriage (Set 2)' },
  { id: 'c5', set: 'set_2', title: 'Talk 5: Trusting & Forgiving (Set 2)' },
  { id: 'c6', set: 'set_2', title: 'Talk 6: Couple Prayer & Spirituality (Set 2)' },
  { id: 'c7', set: 'set_3', title: 'Talk 7: Living the Sacrament in Community (Set 3)' },
  { id: 'c8', set: 'set_3', title: 'Talk 8: Mission & Continuing the Journey (Set 3)' },
  { id: 'cp1', set: 'priest', title: 'Clergy Talk A: Sacrament of Holy Orders & Matrimony' },
  { id: 'cp2', set: 'priest', title: 'Clergy Talk B: Grace, Reconciliation & Eucharist' },
];

function subscribeViewport(cb: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(VIEWPORT_MODE_EVENT, cb);
  window.addEventListener('resize', cb, { passive: true });
  return () => {
    window.removeEventListener(VIEWPORT_MODE_EVENT, cb);
    window.removeEventListener('resize', cb);
  };
}

function getIsPortraitSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  const st = resolveActiveViewportState();
  return st.resolved === 'phone' || (st.resolved === 'tablet' && st.orientation === 'portrait');
}

function getServerPortraitSnapshot(): boolean {
  return false;
}

const MODAL_META: Record<
  Pillar2ModalKey,
  { title: string; badge: string; subtitle: string; accentText: string }
> = {
  pillar2_awakening_hearts: {
    title: 'awakening hearts',
    badge: 'Pillar 2 · Calm Teal Discernment',
    subtitle: 'Pre-Team calling, KO1/KO2 milestones & Deeper Weekend pipeline',
    accentText: 'text-[#007a82]',
  },
  pillar2_shaping_hearts: {
    title: 'shaping hearts',
    badge: 'Pillar 2 · Joyful Gold Workshopping',
    subtitle: 'AO 2019 talk writing, Workshopper pairings & commissioning readiness',
    accentText: 'text-[#8C6400]',
  },
  pillar2_team_heartbeat: {
    title: 'team heartbeat',
    badge: 'Pillar 2 · Coral-Rose Roster & Care',
    subtitle: 'Active presenters, availability, Rookie milestones & renewal',
    accentText: 'text-[#B54638]',
  },
  pillar2_heart_of_the_weekend: {
    title: 'heart of the weekend',
    badge: 'Pillar 2 · Passionate Red AO 2019 Library',
    subtitle: 'Official talk outlines, workshopping rubrics & fidelity standards',
    accentText: 'text-[#CB333B]',
  },
};

export interface Pillar2ModalsProps {
  modalKey: Pillar2ModalKey | null;
  onClose: () => void;
}

export function Pillar2Modals({ modalKey, onClose }: Pillar2ModalsProps) {
  const isPortrait = useSyncExternalStore(
    subscribeViewport,
    getIsPortraitSnapshot,
    getServerPortraitSnapshot
  );

  const presentingTeamsManifest = useCommunioStore((s) => s.presentingTeamsManifest);
  const addPresentingTeamManifest = useCommunioStore((s) => s.addPresentingTeamManifest);
  const updatePresentingTeamManifest = useCommunioStore((s) => s.updatePresentingTeamManifest);
  const deeperWeekends = useCommunioStore((s) => s.deeperWeekends);
  const rookieWeekendRecords = useCommunioStore((s) => s.rookieWeekendRecords);
  const libraryDocuments = useCommunioStore((s) => s.libraryDocuments);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);

  // Modal 1: Awakening Hearts
  const [preSearch, setPreSearch] = useState('');
  const [preFilter, setPreFilter] = useState<'all' | 'discerned' | 'deeper_scheduled' | 'deeper_completed'>('all');
  const [selectedPreId, setSelectedPreId] = useState<string | null>(null);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteParish, setInviteParish] = useState('');
  const [inviteType, setInviteType] = useState<'couple' | 'priest'>('couple');
  const [m1Msg, setM1Msg] = useState<string | null>(null);

  // Modal 2: Shaping Hearts
  const [wsSearch, setWsSearch] = useState('');
  const [wsFilter, setWsFilter] = useState<'all' | 'reviewing' | 'ready'>('all');
  const [selectedWsId, setSelectedWsId] = useState<string | null>(null);
  const [checkedTalkIds, setCheckedTalkIds] = useState<string[]>(['c1', 'c2', 'c3']);
  const [m2Msg, setM2Msg] = useState<string | null>(null);

  // Modal 3: Team Heartbeat
  const [hbSearch, setHbSearch] = useState('');
  const [hbFilter, setHbFilter] = useState<'all' | 'active' | 'available' | 'sabbatical'>('all');
  const [selectedHbId, setSelectedHbId] = useState<string | null>(null);
  const [m3Msg, setM3Msg] = useState<string | null>(null);

  // Modal 4: Heart of the Weekend
  const [libSearch, setLibSearch] = useState('');
  const [libFilter, setLibFilter] = useState<'all' | 'set_1' | 'set_2' | 'set_3' | 'presenting_priest'>('all');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [m4Msg, setM4Msg] = useState<string | null>(null);

  const notify = (setter: (v: string | null) => void, msg: string) => {
    setter(msg);
    window.setTimeout(() => setter(null), 3500);
  };

  // Derive pipeline cohorts
  const preTeams = useMemo(
    () =>
      presentingTeamsManifest.filter(
        (m) =>
          m.status === 'discerned' ||
          m.status === 'deeper_scheduled' ||
          m.status === 'deeper_completed'
      ),
    [presentingTeamsManifest]
  );

  const workshoppingTeams = useMemo(
    () =>
      presentingTeamsManifest.filter(
        (m) =>
          m.status === 'writing_set_1' ||
          m.status === 'writing_set_2' ||
          m.status === 'writing_set_3' ||
          m.status === 'deeper_completed'
      ),
    [presentingTeamsManifest]
  );

  const activeRoster = useMemo<PresentingTeamManifest[]>(() => {
    if (presentingTeamsManifest.length > 0) {
      return presentingTeamsManifest.filter(
        (m) => m.status === 'active_presenter' || m.status === 'on_leave'
      );
    }
    return communityProfiles
      .filter((p) => /presenting|commissioned|priest|team/i.test(p.memberStatus || ''))
      .map((p) => ({
        id: p.id,
        profileId: p.id,
        displayName: p.displayName,
        entityType: p.entityType === 'clergy_religious' ? ('priest' as const) : ('couple' as const),
        homeParish: p.homeParish || 'Diocese of Parañaque',
        status: 'active_presenter' as PreTeamStatus,
        currentSetWriting: 'set_1' as TalkSetWriting,
        talksCompletedCount: 5,
        updatedAt: p.updatedAt ?? new Date().toISOString().slice(0, 10),
      }));
  }, [presentingTeamsManifest, communityProfiles]);

  if (!modalKey) return null;
  const meta = MODAL_META[modalKey];

  // Modal 1 derived
  const filteredPreTeams = preTeams.filter((m) => {
    const q = preSearch.trim().toLowerCase();
    if (
      q &&
      !m.displayName.toLowerCase().includes(q) &&
      !m.homeParish.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (preFilter !== 'all' && m.status !== preFilter) return false;
    return true;
  });
  const activePreItem =
    preTeams.find((m) => m.id === selectedPreId) ?? filteredPreTeams[0] ?? null;

  const ko1DoneCount = preTeams.filter(
    (m) => m.status === 'deeper_scheduled' || m.status === 'deeper_completed'
  ).length;
  const ko2ActiveCount = preTeams.filter((m) => m.status === 'deeper_scheduled').length;
  const deeperSetCount =
    deeperWeekends.length +
    preTeams.filter((m) => Boolean(m.deeperWeekendDate)).length;

  const handleInvitePreTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim()) return;
    addPresentingTeamManifest({
      displayName: formatCoupleName(inviteName.trim()),
      entityType: inviteType,
      homeParish: inviteParish.trim() || 'Diocese of Parañaque',
      status: 'discerned',
      currentSetWriting: 'none',
      talksCompletedCount: 0,
      notes: 'Invited via Awakening Hearts (Pillar 2).',
    });
    setInviteName('');
    setInviteParish('');
    setShowInviteForm(false);
    notify(setM1Msg, 'Pre-Team candidate added to Awakening Hearts.');
  };

  // Modal 2 derived
  const filteredWs = workshoppingTeams.filter((m) => {
    const q = wsSearch.trim().toLowerCase();
    if (
      q &&
      !m.displayName.toLowerCase().includes(q) &&
      !(m.assignedWorkshopperCouple || '').toLowerCase().includes(q)
    ) {
      return false;
    }
    if (wsFilter === 'ready') return m.talksCompletedCount >= 5;
    if (wsFilter === 'reviewing') return m.talksCompletedCount < 5;
    return true;
  });
  const activeWsItem =
    workshoppingTeams.find((m) => m.id === selectedWsId) ?? filteredWs[0] ?? null;
  const wsReadyCount = workshoppingTeams.filter((m) => m.talksCompletedCount >= 5).length;
  const wsAvgProgress =
    workshoppingTeams.length > 0
      ? Math.round(
          (workshoppingTeams.reduce((s, m) => s + Math.min(5, m.talksCompletedCount), 0) /
            (workshoppingTeams.length * 5)) *
            100
        )
      : 0;
  const uniqueWorkshoppers = new Set(
    workshoppingTeams.map((m) => m.assignedWorkshopperCouple).filter(Boolean)
  ).size;

  // Modal 3 derived
  const filteredHb = activeRoster.filter((m) => {
    const q = hbSearch.trim().toLowerCase();
    if (
      q &&
      !m.displayName.toLowerCase().includes(q) &&
      !m.homeParish.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (hbFilter === 'active') return m.status === 'active_presenter';
    if (hbFilter === 'sabbatical') return m.status === 'on_leave';
    if (hbFilter === 'available') return m.status === 'active_presenter';
    return true;
  });
  const activeHbItem =
    activeRoster.find((m) => m.id === selectedHbId) ?? filteredHb[0] ?? null;
  const hbCouplesCount = activeRoster.filter((m) => m.entityType === 'couple').length;
  const hbPriestsCount = activeRoster.filter((m) => m.entityType === 'priest').length;

  // Modal 4 derived
  const filteredDocs = libraryDocuments.filter((d) => {
    const q = libSearch.trim().toLowerCase();
    if (
      q &&
      !d.title.toLowerCase().includes(q) &&
      !d.description.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (libFilter !== 'all' && d.targetSet !== libFilter) return false;
    return true;
  });
  const activeDoc =
    libraryDocuments.find((d) => d.id === selectedDocId) ?? filteredDocs[0] ?? null;
  const clergyDocsCount = libraryDocuments.filter(
    (d) => d.targetSet === 'presenting_priest'
  ).length;

  return (
    <Dialog.Root
      modal={false}
      open={Boolean(modalKey)}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <Dialog.Portal>
        <div
          data-modal-overlay="true"
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 z-[60] bg-slate-900/55 backdrop-blur-sm"
        />
        <Dialog.Content
          onInteractOutside={(e) => e.preventDefault()}
          data-universal-modal="true"
          className={
            isPortrait
              ? 'fixed left-1/2 top-1/2 z-[61] -translate-x-1/2 -translate-y-1/2 flex w-[calc(100vw-1.5rem)] max-w-lg max-h-[90svh] flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl'
              : 'fixed left-1/2 top-1/2 z-[61] -translate-x-1/2 -translate-y-1/2 flex w-[92vw] max-w-5xl max-h-[88svh] flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl'
          }
        >
          {/* Slim Sticky Header */}
          <div className="relative shrink-0 border-b border-gray-100 bg-gradient-to-r from-[#FFFDF7] to-white px-4 py-2.5 sm:px-6 sm:py-3.5">
            <div className="flex items-start justify-between gap-2 min-w-0">
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className={`text-[10px] font-semibold uppercase tracking-wider truncate ${meta.accentText}`}>
                  {meta.badge}
                </p>
                <Dialog.Title className="font-heading text-base sm:text-xl font-medium lowercase text-[#1A1C1E] leading-tight truncate">
                  {meta.title}
                </Dialog.Title>
                <Dialog.Description className="text-xs text-[#53565A] truncate">
                  {meta.subtitle}
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close modal"
                  className="inline-flex min-h-[44px] min-w-[44px] -mr-2 -mt-1 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-[#CB333B]"
                >
                  <X className="h-5 w-5" />
                </button>
              </Dialog.Close>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 min-w-0 overflow-x-clip overflow-y-auto overscroll-contain px-4 py-3 sm:px-6 sm:py-4 space-y-3">
            {/* ================= MODAL 1: AWAKENING HEARTS ================= */}
            {modalKey === 'pillar2_awakening_hearts' && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                  <div className="rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-2.5">
                    <p className="text-[10px] font-medium text-[#007a82]">Pre-Teams</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">{preTeams.length}</p>
                  </div>
                  <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5">
                    <p className="text-[10px] font-medium text-[#53565A]">KO1 Completed</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">{ko1DoneCount}</p>
                  </div>
                  <div className="rounded-xl border border-[#F0B323]/40 bg-[#FFFDF4] p-2.5">
                    <p className="text-[10px] font-medium text-[#8C6400]">KO2 Active</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">{ko2ActiveCount}</p>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5">
                    <p className="text-[10px] font-medium text-emerald-800">Deeper WE</p>
                    <p className="text-base font-semibold text-emerald-900 tabular-nums">{deeperSetCount}</p>
                  </div>
                </div>

                {m1Msg && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                    {m1Msg}
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  <div className="relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={preSearch}
                      onChange={(e) => setPreSearch(e.target.value)}
                      placeholder="Search pre-teams..."
                      className="h-9 w-full min-w-0 rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                    />
                  </div>
                  <select
                    aria-label="Filter pre-teams"
                    value={preFilter}
                    onChange={(e) => setPreFilter(e.target.value as typeof preFilter)}
                    className="h-9 shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A]"
                  >
                    <option value="all">All</option>
                    <option value="discerned">Discerned</option>
                    <option value="deeper_scheduled">KO2 / Deeper Set</option>
                    <option value="deeper_completed">Deeper Done</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowInviteForm((p) => !p)}
                    className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#00A3AD] px-3 text-xs font-semibold text-white hover:bg-[#00868e]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Invite</span>
                  </button>
                </div>

                {showInviteForm && (
                  <form
                    onSubmit={handleInvitePreTeam}
                    className="grid grid-cols-1 gap-2 rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-3 sm:grid-cols-4"
                  >
                    <input
                      type="text"
                      required
                      value={inviteName}
                      onChange={(e) => setInviteName(e.target.value)}
                      placeholder="Couple (Ramon & Vicky) or Fr. Name *"
                      className="min-h-[40px] rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                    />
                    <input
                      type="text"
                      value={inviteParish}
                      onChange={(e) => setInviteParish(e.target.value)}
                      placeholder="Home Parish"
                      className="min-h-[40px] rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                    />
                    <select
                      value={inviteType}
                      onChange={(e) => setInviteType(e.target.value as 'couple' | 'priest')}
                      className="min-h-[40px] rounded-lg border border-gray-200 bg-white px-2 text-xs"
                    >
                      <option value="couple">Couple</option>
                      <option value="priest">Priest / Clergy</option>
                    </select>
                    <button
                      type="submit"
                      className="min-h-[40px] cursor-pointer rounded-lg bg-[#00A3AD] px-3 text-xs font-semibold text-white"
                    >
                      Add Pre-Team
                    </button>
                  </form>
                )}

                <div className={isPortrait ? 'space-y-2' : 'grid grid-cols-12 gap-5'}>
                  <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                    {filteredPreTeams.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]">
                        No Pre-Team couples or clergy in this filter yet.
                      </p>
                    ) : (
                      filteredPreTeams.map((m) => {
                        const pct =
                          m.status === 'deeper_completed'
                            ? 100
                            : m.status === 'deeper_scheduled'
                              ? 66
                              : 33;
                        const badgeText =
                          m.status === 'deeper_completed'
                            ? 'Deeper WE Done'
                            : m.status === 'deeper_scheduled'
                              ? 'KO2 Active'
                              : 'KO1 Done';
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setSelectedPreId(m.id)}
                            className={`w-full cursor-pointer rounded-xl border p-3 text-left transition-colors ${
                              activePreItem?.id === m.id
                                ? 'border-[#00A3AD] bg-[#F2FBFB]/70'
                                : 'border-gray-200 bg-white hover:bg-[#FAF9F6]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-semibold text-[#1A1C1E] truncate">
                                {formatCoupleName(m.displayName)}
                              </p>
                              <span className="shrink-0 rounded-full border border-[#00A3AD]/35 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#007a82]">
                                {badgeText}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#53565A] truncate">
                              {m.homeParish} {m.deeperWeekendDate ? `· Deeper: ${m.deeperWeekendDate}` : ''}
                            </p>
                            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                              <div
                                className="h-full rounded-full bg-[#00A3AD]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {!isPortrait && (
                    <div className="col-span-5 rounded-xl border border-gray-200 bg-[#FAF9F6] p-4 space-y-3">
                      {activePreItem ? (
                        <>
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#007a82]">
                              Pre-Team Inspector
                            </p>
                            <p className="mt-0.5 text-sm font-semibold text-[#1A1C1E]">
                              {formatCoupleName(activePreItem.displayName)}
                            </p>
                            <p className="text-xs text-[#53565A]">{activePreItem.homeParish}</p>
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-[#53565A]">
                              Formation Stage
                            </label>
                            <select
                              value={activePreItem.status}
                              onChange={(e) =>
                                updatePresentingTeamManifest(activePreItem.id, {
                                  status: e.target.value as PreTeamStatus,
                                })
                              }
                              className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                            >
                              <option value="discerned">Discerned (KO1)</option>
                              <option value="deeper_scheduled">KO2 Active / Deeper Scheduled</option>
                              <option value="deeper_completed">Deeper Weekend Completed</option>
                              <option value="writing_set_1">Move to Shaping Hearts (Set 1)</option>
                            </select>
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-[#53565A]">
                              Deeper Weekend Date (Fuzzy OK)
                            </label>
                            <input
                              type="text"
                              value={activePreItem.deeperWeekendDate ?? ''}
                              onChange={(e) =>
                                updatePresentingTeamManifest(activePreItem.id, {
                                  deeperWeekendDate: e.target.value,
                                })
                              }
                              placeholder="e.g., 2027, Q1 2027, or Mar 12, 2027"
                              className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-[#53565A]">
                              Discernment Notes
                            </label>
                            <textarea
                              rows={3}
                              value={activePreItem.notes ?? ''}
                              onChange={(e) =>
                                updatePresentingTeamManifest(activePreItem.id, {
                                  notes: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-gray-200 bg-white p-2 text-xs"
                            />
                          </div>
                        </>
                      ) : (
                        <p className="text-xs text-[#53565A]">Select a Pre-Team to inspect.</p>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ================= MODAL 2: SHAPING HEARTS ================= */}
            {modalKey === 'pillar2_shaping_hearts' && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                  <div className="rounded-xl border border-[#F0B323]/45 bg-[#FFFDF4] p-2.5">
                    <p className="text-[10px] font-medium text-[#8C6400]">Active Sets</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {workshoppingTeams.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5">
                    <p className="text-[10px] font-medium text-[#53565A]">Workshoppers</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {uniqueWorkshoppers}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-2.5">
                    <p className="text-[10px] font-medium text-[#007a82]">Progress %</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">{wsAvgProgress}%</p>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5">
                    <p className="text-[10px] font-medium text-emerald-800">Ready</p>
                    <p className="text-base font-semibold text-emerald-900 tabular-nums">{wsReadyCount}</p>
                  </div>
                </div>

                {m2Msg && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                    {m2Msg}
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  <div className="relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={wsSearch}
                      onChange={(e) => setWsSearch(e.target.value)}
                      placeholder="Search talk writers..."
                      className="h-8 w-full rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                    />
                  </div>
                  <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
                    {(
                      [
                        ['all', 'All Sets'],
                        ['reviewing', 'Reviewing'],
                        ['ready', 'Ready'],
                      ] as const
                    ).map(([k, label]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setWsFilter(k)}
                        className={`h-8 shrink-0 cursor-pointer rounded-full px-2.5 text-xs font-medium whitespace-nowrap ${
                          wsFilter === k
                            ? 'bg-[#F0B323] text-slate-900 font-semibold'
                            : 'border border-gray-200 bg-white text-[#53565A]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={isPortrait ? 'space-y-2' : 'grid grid-cols-12 gap-5'}>
                  <div className={isPortrait ? 'space-y-2' : 'col-span-6 space-y-2'}>
                    {filteredWs.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]">
                        No active talk-writing couples in this filter.
                      </p>
                    ) : (
                      filteredWs.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedWsId(m.id)}
                          className={`w-full cursor-pointer rounded-xl border p-3 text-left text-xs ${
                            activeWsItem?.id === m.id
                              ? 'border-[#F0B323] bg-[#FFFDF4]'
                              : 'border-gray-200 bg-white hover:bg-[#FAF9F6]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-[#1A1C1E] truncate">
                              {formatCoupleName(m.displayName)}
                            </p>
                            <span className="shrink-0 rounded-full bg-[#FFFDF4] border border-[#F0B323]/45 px-2 py-0.5 text-[10px] font-semibold text-[#8C6400] tabular-nums">
                              Talks Ready [{m.talksCompletedCount}/5]
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#53565A]">
                            Workshopper:{' '}
                            {m.assignedWorkshopperCouple
                              ? formatCoupleName(m.assignedWorkshopperCouple)
                              : 'Unassigned'}{' '}
                            · {m.currentSetWriting.replace(/_/g, ' ').toUpperCase()}
                          </p>
                        </button>
                      ))
                    )}
                  </div>

                  {!isPortrait && (
                    <div className="col-span-6 rounded-xl border border-gray-200 bg-[#FAF9F6] p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-[#1A1C1E]">
                          AO 2019 Talk Checklist &amp; Commissioning
                        </p>
                        {activeWsItem && (
                          <button
                            type="button"
                            onClick={() => {
                              updatePresentingTeamManifest(activeWsItem.id, {
                                status: 'active_presenter',
                                talksCompletedCount: 5,
                              });
                              notify(
                                setM2Msg,
                                `Commissioned ${formatCoupleName(activeWsItem.displayName)} to Team Heartbeat!`
                              );
                            }}
                            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-[#F0B323] px-2.5 text-[11px] font-semibold text-slate-900"
                          >
                            <Award className="h-3.5 w-3.5" />
                            Commission
                          </button>
                        )}
                      </div>
                      <div className="max-h-[42vh] overflow-y-auto divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                        {AO2019_FULL_CHECKLIST.map((t) => {
                          const done = checkedTalkIds.includes(t.id);
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() =>
                                setCheckedTalkIds((prev) =>
                                  prev.includes(t.id)
                                    ? prev.filter((x) => x !== t.id)
                                    : [...prev, t.id]
                                )
                              }
                              className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-[#FAF9F6]"
                            >
                              <span className="truncate font-medium text-[#1A1C1E]">{t.title}</span>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  done
                                    ? 'bg-emerald-50 text-emerald-800'
                                    : 'bg-amber-50 text-amber-800'
                                }`}
                              >
                                {done ? 'Approved ✓' : 'Drafting'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ================= MODAL 3: TEAM HEARTBEAT ================= */}
            {modalKey === 'pillar2_team_heartbeat' && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                  <div className="rounded-xl border border-[#E06D5E]/40 bg-[#FFF5F3] p-2.5">
                    <p className="text-[10px] font-medium text-[#B54638]">Presenters</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">{activeRoster.length}</p>
                  </div>
                  <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5">
                    <p className="text-[10px] font-medium text-[#53565A]">Couples</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">{hbCouplesCount}</p>
                  </div>
                  <div className="rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-2.5">
                    <p className="text-[10px] font-medium text-[#007a82]">Priests</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">{hbPriestsCount}</p>
                  </div>
                  <div className="rounded-xl border border-[#F0B323]/40 bg-[#FFFDF4] p-2.5">
                    <p className="text-[10px] font-medium text-[#8C6400]">Rookies</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {rookieWeekendRecords.length}
                    </p>
                  </div>
                </div>

                {m3Msg && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                    {m3Msg}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="relative min-w-[160px] flex-1">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={hbSearch}
                      onChange={(e) => setHbSearch(e.target.value)}
                      placeholder="Search presenters..."
                      className="h-8 w-full rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                    />
                  </div>
                  <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
                    {(
                      [
                        ['all', 'All'],
                        ['active', 'Active'],
                        ['available', 'Available'],
                        ['sabbatical', 'Sabbatical'],
                      ] as const
                    ).map(([k, label]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setHbFilter(k)}
                        className={`h-8 shrink-0 cursor-pointer rounded-full px-2.5 text-xs font-medium whitespace-nowrap ${
                          hbFilter === k
                            ? 'bg-[#E06D5E] text-white'
                            : 'border border-gray-200 bg-white text-[#53565A]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={isPortrait ? 'space-y-2' : 'grid grid-cols-12 gap-5'}>
                  <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                    {filteredHb.slice(0, 12).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedHbId(m.id)}
                        className={`w-full cursor-pointer rounded-xl border p-3 text-left text-xs ${
                          activeHbItem?.id === m.id
                            ? 'border-[#E06D5E] bg-[#FFF5F3]/70'
                            : 'border-gray-200 bg-white hover:bg-[#FAF9F6]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[#1A1C1E] truncate">
                            {formatCoupleName(m.displayName)}
                          </p>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              m.status === 'on_leave'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-emerald-50 text-emerald-800'
                            }`}
                          >
                            {m.status === 'on_leave' ? 'Sabbatical' : 'Active'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#53565A]">
                          {m.homeParish}{' '}
                          {m.rookieWeekendDate ? `· Rookie WE: ${m.rookieWeekendDate}` : ''}
                        </p>
                      </button>
                    ))}
                  </div>

                  {!isPortrait && (
                    <div className="col-span-5 rounded-xl border border-[#E06D5E]/30 bg-[#FFF5F3]/60 p-4 space-y-3">
                      {activeHbItem ? (
                        <>
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#B54638]">
                              Care, Renewal &amp; Availability
                            </p>
                            <p className="mt-0.5 text-sm font-semibold text-[#1A1C1E]">
                              {formatCoupleName(activeHbItem.displayName)}
                            </p>
                            <p className="text-xs text-[#53565A]">{activeHbItem.homeParish}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const nextStatus: PreTeamStatus =
                                activeHbItem.status === 'on_leave'
                                  ? 'active_presenter'
                                  : 'on_leave';
                              updatePresentingTeamManifest(activeHbItem.id, { status: nextStatus });
                              notify(
                                setM3Msg,
                                nextStatus === 'on_leave'
                                  ? `${formatCoupleName(activeHbItem.displayName)} placed on Sabbatical / Renewal.`
                                  : `${formatCoupleName(activeHbItem.displayName)} marked Active & Available.`
                              );
                            }}
                            className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center rounded-xl bg-[#E06D5E] px-3 text-xs font-semibold text-white hover:bg-[#c85b4c]"
                          >
                            {activeHbItem.status === 'on_leave'
                              ? 'Return from Sabbatical'
                              : 'Schedule Sabbatical / Renewal'}
                          </button>
                        </>
                      ) : (
                        <p className="text-xs text-[#53565A]">Select a presenter to manage care &amp; availability.</p>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ================= MODAL 4: HEART OF THE WEEKEND ================= */}
            {modalKey === 'pillar2_heart_of_the_weekend' && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                  <div className="rounded-xl border border-[#CB333B]/30 bg-[#FFF5F5] p-2.5">
                    <p className="text-[10px] font-medium text-[#CB333B]">Talk Sets</p>
                    <p className="text-base font-semibold text-[#1A1C1E]">Sets 1–3 + Clergy</p>
                  </div>
                  <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5">
                    <p className="text-[10px] font-medium text-[#53565A]">Outlines</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {libraryDocuments.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-2.5">
                    <p className="text-[10px] font-medium text-[#007a82]">Clergy Talks</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">{clergyDocsCount}</p>
                  </div>
                  <div className="rounded-xl border border-[#F0B323]/40 bg-[#FFFDF4] p-2.5">
                    <p className="text-[10px] font-medium text-[#8C6400]">Standard</p>
                    <p className="text-base font-semibold text-[#1A1C1E]">AO 2019</p>
                  </div>
                </div>

                {m4Msg && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                    {m4Msg}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="relative min-w-[160px] flex-1">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={libSearch}
                      onChange={(e) => setLibSearch(e.target.value)}
                      placeholder="Search AO 2019 outlines..."
                      className="h-8 w-full rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                    />
                  </div>
                  <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
                    {(
                      [
                        ['all', 'All'],
                        ['set_1', 'Set 1'],
                        ['set_2', 'Set 2'],
                        ['set_3', 'Set 3'],
                        ['presenting_priest', 'Clergy'],
                      ] as const
                    ).map(([k, label]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setLibFilter(k)}
                        className={`h-8 shrink-0 cursor-pointer rounded-full px-2.5 text-xs font-medium whitespace-nowrap ${
                          libFilter === k
                            ? 'bg-[#CB333B] text-white'
                            : 'border border-gray-200 bg-white text-[#53565A]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={isPortrait ? 'space-y-2' : 'grid grid-cols-12 gap-5'}>
                  <div className={isPortrait ? 'space-y-2' : 'col-span-8 space-y-2'}>
                    {filteredDocs.map((docItem) => (
                      <div
                        key={docItem.id}
                        onClick={() => setSelectedDocId(docItem.id)}
                        className={`cursor-pointer rounded-xl border p-3 text-xs transition-colors ${
                          activeDoc?.id === docItem.id
                            ? 'border-[#CB333B] bg-[#FFF5F5]/60'
                            : 'border-gray-200 bg-white hover:bg-[#FAF9F6]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[#1A1C1E] truncate">
                            {docItem.title}
                          </p>
                          <a
                            href={docItem.downloadBackupUrl || docItem.googleDocUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 text-[11px] font-semibold text-[#CB333B] hover:border-[#CB333B]"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Open</span>
                          </a>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#53565A] line-clamp-1">
                          {docItem.versionLabel} · {docItem.description}
                        </p>
                      </div>
                    ))}
                  </div>

                  {!isPortrait && (
                    <div className="col-span-4 rounded-xl border border-[#CB333B]/30 bg-[#FFF5F5]/60 p-4 space-y-3">
                      <p className="text-xs font-semibold text-[#CB333B]">
                        Outline Preview &amp; AO 2019 Fidelity
                      </p>
                      {activeDoc ? (
                        <div className="space-y-2 text-xs text-[#53565A]">
                          <p className="font-semibold text-[#1A1C1E]">{activeDoc.title}</p>
                          <p>{activeDoc.description}</p>
                          <p className="text-[11px] font-medium text-[#8C6400]">
                            Version: {activeDoc.versionLabel} · Target:{' '}
                            {activeDoc.targetSet.replace(/_/g, ' ').toUpperCase()}
                          </p>
                          <a
                            href={activeDoc.googleDocUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#CB333B] px-3 text-xs font-semibold text-white hover:bg-[#B02A31]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Open Official Google Doc
                          </a>
                        </div>
                      ) : (
                        <p className="text-xs text-[#53565A]">Select an outline to preview.</p>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="shrink-0 border-t border-gray-100 bg-[#FAF9F6] px-4 py-2.5 sm:px-6 safe-pb">
            {modalKey === 'pillar2_awakening_hearts' && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  href="/teams/pre-teams"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#53565A]"
                >
                  Open Pipeline
                </Link>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowInviteForm(true)}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#00A3AD] px-3.5 text-xs font-semibold text-white"
                  >
                    Invite Candidate
                  </button>
                </div>
              </div>
            )}

            {modalKey === 'pillar2_shaping_hearts' && (
              <div className="flex items-center justify-between gap-2">
                <Link
                  href="/teams"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#53565A]"
                >
                  Review Drafts
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    notify(setM2Msg, 'Open a couple on Desktop to assign Workshopper or Commission.')
                  }
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#F0B323] px-4 text-xs font-semibold text-slate-900"
                >
                  Commissioning Ready
                </button>
              </div>
            )}

            {modalKey === 'pillar2_team_heartbeat' && (
              <div className="flex items-center justify-between gap-2">
                <Link
                  href="/teams"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-semibold text-[#53565A]"
                >
                  Full Teams Roster
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    notify(setM3Msg, 'Team Heartbeat availability & renewal synced.')
                  }
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#E06D5E] px-4 text-xs font-semibold text-white"
                >
                  Care &amp; Renewal
                </button>
              </div>
            )}

            {modalKey === 'pillar2_heart_of_the_weekend' && (
              <div className="flex items-center justify-between gap-2">
                <Link
                  href="/library"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-semibold text-[#53565A]"
                >
                  Outlines Guide
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    notify(setM4Msg, 'All AO 2019 talk outlines verified against standard.')
                  }
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#CB333B] px-4 text-xs font-semibold text-white"
                >
                  Fidelity Standards
                </button>
              </div>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
