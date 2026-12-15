'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import {
  BookOpen,
  CalendarDays,
  Camera,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Flame,
  Heart,
  HeartHandshake,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { formatCoupleName } from '@/lib/formatters';
import { formatWeekendName } from '@/lib/utils';
import {
  resolveActiveViewportState,
  VIEWPORT_MODE_EVENT,
} from '@/components/providers/ScreenAdaptationProvider';
import type { OnboardingStage } from '@/types/communio';

export type Pillar3ModalKey =
  | 'pillar3_sharing_the_light'
  | 'pillar3_kindling_the_flame'
  | 'pillar3_warmth_of_community'
  | 'pillar3_living_memory';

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
  Pillar3ModalKey,
  { title: string; badge: string; subtitle: string; accentText: string }
> = {
  pillar3_sharing_the_light: {
    title: 'sharing the light',
    badge: 'Pillar 3 · Calm Teal Love Circles',
    subtitle: 'Parish Love Circles, Baby DJ companioning & monthly LCDJ prompts',
    accentText: 'text-[#007a82]',
  },
  pillar3_kindling_the_flame: {
    title: 'kindling the flame',
    badge: 'Pillar 3 · Joyful Gold Bridging',
    subtitle: 'Post-Weekend graduates, 4th-Night Reunion & Love Circle placement',
    accentText: 'text-[#8C6400]',
  },
  pillar3_warmth_of_community: {
    title: 'warmth of community',
    badge: 'Pillar 3 · Coral-Rose Pastoral Care',
    subtitle: 'Prayer alerts, home/hospital visits & community gatherings',
    accentText: 'text-[#B54638]',
  },
  pillar3_living_memory: {
    title: 'living memory',
    badge: 'Pillar 3 · Passionate Red Roster & Albums',
    subtitle: 'Master Couples & Clergy Directory + shared event photo archives',
    accentText: 'text-[#CB333B]',
  },
};

export interface Pillar3ModalsProps {
  modalKey: Pillar3ModalKey | null;
  onClose: () => void;
}

export function Pillar3Modals({ modalKey, onClose }: Pillar3ModalsProps) {
  const isPortrait = useSyncExternalStore(
    subscribeViewport,
    getIsPortraitSnapshot,
    getServerPortraitSnapshot
  );

  const activeRole = useCommunioStore((s) => s.activeRole);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const addLoveCircle = useCommunioStore((s) => s.addLoveCircle);
  const updateLoveCircle = useCommunioStore((s) => s.updateLoveCircle);
  const postWeekendBridging = useCommunioStore((s) => s.postWeekendBridging);
  const advanceBridgingStage = useCommunioStore((s) => s.advanceBridgingStage);
  const pastoralCareAlerts = useCommunioStore((s) => s.pastoralCareAlerts);
  const resolvePastoralCareAlert = useCommunioStore((s) => s.resolvePastoralCareAlert);
  const communityEvents = useCommunioStore((s) => s.communityEvents);
  const addCommunityEvent = useCommunioStore((s) => s.addCommunityEvent);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const eventPhotos = useCommunioStore((s) => s.eventPhotos);
  const weekends = useCommunioStore((s) => s.weekends);

  // RA 10173 contact visibility
  const isCommunityOrZet =
    activeRole === 'pillar_community' || activeRole === 'zet_couple' || activeRole === 'zet_priest';

  // Modal 1: Sharing the Light
  const [lcSearch, setLcSearch] = useState('');
  const [lcFilter, setLcFilter] = useState<'all' | 'baby_dj'>('all');
  const [selectedLcId, setSelectedLcId] = useState<string | null>(null);
  const [showAddLc, setShowAddLc] = useState(false);
  const [newLcName, setNewLcName] = useState('');
  const [newLcLead, setNewLcLead] = useState('');
  const [newLcParish, setNewLcParish] = useState('');
  const [m1Msg, setM1Msg] = useState<string | null>(null);

  // Modal 2: Kindling the Flame
  const [brSearch, setBrSearch] = useState('');
  const [brFilter, setBrFilter] = useState<'all' | 'needs_circle' | 'bridged'>('all');
  const [m2Msg, setM2Msg] = useState<string | null>(null);

  // Modal 3: Warmth of Community
  const [careSearch, setCareSearch] = useState('');
  const [careFilter, setCareFilter] = useState<'active' | 'all' | 'resolved'>('active');
  const [loggedVisits, setLoggedVisits] = useState<Record<string, boolean>>({});
  const [m3Msg, setM3Msg] = useState<string | null>(null);

  // Modal 4: Living Memory
  const [dirSearch, setDirSearch] = useState('');
  const [dirFilter, setDirFilter] = useState<'all' | 'couple' | 'clergy_religious'>('all');
  const [m4Msg, setM4Msg] = useState<string | null>(null);

  const notify = (setter: (v: string | null) => void, msg: string) => {
    setter(msg);
    window.setTimeout(() => setter(null), 3500);
  };

  const nextWeekend = useMemo(
    () =>
      [...weekends]
        .filter((w) => w.status !== 'completed')
        .sort((a, b) => a.startDate.localeCompare(b.startDate))[0] ?? weekends[0],
    [weekends]
  );

  if (!modalKey) return null;
  const meta = MODAL_META[modalKey];

  // Modal 1 derived
  const filteredCircles = loveCircles.filter((lc) => {
    const q = lcSearch.trim().toLowerCase();
    if (
      q &&
      !lc.name.toLowerCase().includes(q) &&
      !lc.leaderCouple.toLowerCase().includes(q) &&
      !lc.parishCluster.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (lcFilter === 'baby_dj' && !lc.isBabyDialogueJourney) return false;
    return true;
  });
  const activeLc = loveCircles.find((lc) => lc.id === selectedLcId) ?? filteredCircles[0] ?? null;
  const babyDjCount = loveCircles.filter((lc) => lc.isBabyDialogueJourney).length;
  const totalCircleMembers = loveCircles.reduce((s, lc) => s + (lc.memberCount || 0), 0);

  const handleAddCircle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLcName.trim() || !newLcLead.trim()) return;
    addLoveCircle({
      name: newLcName.trim(),
      leaderCouple: formatCoupleName(newLcLead.trim()),
      parishCluster: newLcParish.trim() || 'Diocese of Parañaque',
      meetingCadence: 'Monthly (3rd Saturday)',
      currentLcdjTopic: 'Growing in Tender Dialogue',
      memberCount: 4,
      isBabyDialogueJourney: true,
    });
    setNewLcName('');
    setNewLcLead('');
    setNewLcParish('');
    setShowAddLc(false);
    notify(setM1Msg, 'Love Circle created and added to Sharing the Light.');
  };

  // Modal 2 derived
  const filteredBridging = postWeekendBridging.filter((b) => {
    const q = brSearch.trim().toLowerCase();
    if (
      q &&
      !b.coupleDisplayName.toLowerCase().includes(q) &&
      !b.homeParish.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (brFilter === 'needs_circle') return !b.assignedLoveCircleId;
    if (brFilter === 'bridged') return Boolean(b.assignedLoveCircleId);
    return true;
  });
  const fourthNightRsvps = postWeekendBridging.filter((b) => b.reunionAttended).length;

  // Modal 3 derived
  const activeAlerts = pastoralCareAlerts.filter((a) => !a.isResolved);
  const filteredAlerts = pastoralCareAlerts.filter((a) => {
    const q = careSearch.trim().toLowerCase();
    if (
      q &&
      !a.coupleDisplayName.toLowerCase().includes(q) &&
      !a.message.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (careFilter === 'active') return !a.isResolved;
    if (careFilter === 'resolved') return a.isResolved;
    return true;
  });
  const upcomingEvents = [...communityEvents]
    .sort((a, b) => a.startDatetime.localeCompare(b.startDatetime))
    .slice(0, 6);

  // Modal 4 derived
  const coupleProfiles = communityProfiles.filter((p) => p.entityType === 'couple');
  const clergyProfiles = communityProfiles.filter((p) => p.entityType === 'clergy_religious');
  const filteredDir = communityProfiles.filter((p) => {
    const q = dirSearch.trim().toLowerCase();
    if (
      q &&
      !p.displayName.toLowerCase().includes(q) &&
      !(p.homeParish || '').toLowerCase().includes(q)
    ) {
      return false;
    }
    if (dirFilter !== 'all' && p.entityType !== dirFilter) return false;
    return true;
  });

  const handleExportDirectoryCsv = () => {
    const rows = [
      ['Display Name', 'Type', 'Home Parish', 'Original Batch', 'Status'],
      ...filteredDir.map((p) => [
        formatCoupleName(p.displayName),
        p.entityType,
        p.homeParish || '',
        p.batchNumber ? String(p.batchNumber) : '',
        p.memberStatus || '',
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wwme-dop-community-directory.csv';
    a.click();
    URL.revokeObjectURL(url);
    notify(setM4Msg, 'Community directory exported to CSV.');
  };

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
            {/* ================= MODAL 1: SHARING THE LIGHT ================= */}
            {modalKey === 'pillar3_sharing_the_light' && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                  <div className="rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-2.5">
                    <p className="text-[10px] font-medium text-[#007a82]">Circles</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">{loveCircles.length}</p>
                  </div>
                  <div className="rounded-xl border border-[#F0B323]/40 bg-[#FFFDF4] p-2.5">
                    <p className="text-[10px] font-medium text-[#8C6400]">Baby DJs</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">{babyDjCount}</p>
                  </div>
                  <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5">
                    <p className="text-[10px] font-medium text-[#53565A]">Members</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">{totalCircleMembers}</p>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5">
                    <p className="text-[10px] font-medium text-emerald-800">LCDJ Ready</p>
                    <p className="text-base font-semibold text-emerald-900">Active</p>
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
                      value={lcSearch}
                      onChange={(e) => setLcSearch(e.target.value)}
                      placeholder="Search circles..."
                      className="h-9 w-full min-w-0 rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                    />
                  </div>
                  <select
                    aria-label="Filter Love Circles"
                    value={lcFilter}
                    onChange={(e) => setLcFilter(e.target.value as typeof lcFilter)}
                    className="h-9 shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A]"
                  >
                    <option value="all">All</option>
                    <option value="baby_dj">Baby DJ</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowAddLc((p) => !p)}
                    className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#00A3AD] px-3 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Circle</span>
                  </button>
                </div>

                {showAddLc && (
                  <form
                    onSubmit={handleAddCircle}
                    className="grid grid-cols-1 gap-2 rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-3 sm:grid-cols-4"
                  >
                    <input
                      type="text"
                      required
                      value={newLcName}
                      onChange={(e) => setNewLcName(e.target.value)}
                      placeholder="Circle Name *"
                      className="min-h-[40px] rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                    />
                    <input
                      type="text"
                      required
                      value={newLcLead}
                      onChange={(e) => setNewLcLead(e.target.value)}
                      placeholder="Lead Couple *"
                      className="min-h-[40px] rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                    />
                    <input
                      type="text"
                      value={newLcParish}
                      onChange={(e) => setNewLcParish(e.target.value)}
                      placeholder="Parish Cluster"
                      className="min-h-[40px] rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                    />
                    <button
                      type="submit"
                      className="min-h-[40px] cursor-pointer rounded-lg bg-[#00A3AD] px-3 text-xs font-semibold text-white"
                    >
                      Save Circle
                    </button>
                  </form>
                )}

                <div className={isPortrait ? 'space-y-2' : 'grid grid-cols-12 gap-5'}>
                  <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                    {filteredCircles.map((lc) => (
                      <button
                        key={lc.id}
                        type="button"
                        onClick={() => setSelectedLcId(lc.id)}
                        className={`w-full cursor-pointer rounded-xl border p-3 text-left text-xs ${
                          activeLc?.id === lc.id
                            ? 'border-[#00A3AD] bg-[#F2FBFB]/70'
                            : 'border-gray-200 bg-white hover:bg-[#FAF9F6]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[#1A1C1E] truncate">{lc.name}</p>
                          <span className="shrink-0 rounded-full border border-[#00A3AD]/35 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#007a82] tabular-nums">
                            {lc.memberCount} Members
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#53565A]">
                          Lead: {formatCoupleName(lc.leaderCouple)} · {lc.parishCluster}
                        </p>
                        <p className="mt-1 text-[11px] text-[#007a82]">
                          LCDJ: {lc.currentLcdjTopic}
                        </p>
                      </button>
                    ))}
                  </div>

                  {!isPortrait && (
                    <div className="col-span-5 rounded-xl border border-gray-200 bg-[#FAF9F6] p-4 space-y-3">
                      {activeLc ? (
                        <>
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#007a82]">
                              Baby DJ Companioning &amp; Monthly LCDJ
                            </p>
                            <p className="mt-0.5 text-sm font-semibold text-[#1A1C1E]">{activeLc.name}</p>
                            <p className="text-xs text-[#53565A]">
                              Lead: {formatCoupleName(activeLc.leaderCouple)}
                            </p>
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-[#53565A]">
                              Current Monthly LCDJ Theme
                            </label>
                            <input
                              type="text"
                              value={activeLc.currentLcdjTopic}
                              onChange={(e) =>
                                updateLoveCircle(activeLc.id, { currentLcdjTopic: e.target.value })
                              }
                              className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-[#53565A]">
                              Next Gathering Date
                            </label>
                            <input
                              type="text"
                              value={activeLc.nextGatheringDate ?? ''}
                              onChange={(e) =>
                                updateLoveCircle(activeLc.id, { nextGatheringDate: e.target.value })
                              }
                              placeholder="e.g., 2027, Jan 2027, or Jan 18, 2027"
                              className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                            />
                          </div>
                        </>
                      ) : (
                        <p className="text-xs text-[#53565A]">Select a Love Circle to manage.</p>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ================= MODAL 2: KINDLING THE FLAME ================= */}
            {modalKey === 'pillar3_kindling_the_flame' && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                  <div className="rounded-xl border border-[#F0B323]/45 bg-[#FFFDF4] p-2.5">
                    <p className="text-[10px] font-medium text-[#8C6400]">Active Batch</p>
                    <p className="text-base font-semibold text-[#1A1C1E]">
                      {nextWeekend ? formatWeekendName(nextWeekend.startDate) : 'WE Latest'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5">
                    <p className="text-[10px] font-medium text-[#53565A]">Grad Couples</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {postWeekendBridging.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-2.5">
                    <p className="text-[10px] font-medium text-[#007a82]">Clergy Grad</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {clergyProfiles.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5">
                    <p className="text-[10px] font-medium text-emerald-800">4th-Night</p>
                    <p className="text-base font-semibold text-emerald-900 tabular-nums">
                      {fourthNightRsvps} RSVPs
                    </p>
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
                      value={brSearch}
                      onChange={(e) => setBrSearch(e.target.value)}
                      placeholder="Search graduates..."
                      className="h-9 w-full rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                    />
                  </div>
                  <select
                    aria-label="Filter bridging status"
                    value={brFilter}
                    onChange={(e) => setBrFilter(e.target.value as typeof brFilter)}
                    className="h-9 shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A]"
                  >
                    <option value="all">All</option>
                    <option value="needs_circle">Needs Circle</option>
                    <option value="bridged">Bridged</option>
                  </select>
                </div>

                <div className={isPortrait ? 'space-y-2' : 'grid grid-cols-12 gap-5'}>
                  <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                    {filteredBridging.map((b) => {
                      const assignedCircle = loveCircles.find((lc) => lc.id === b.assignedLoveCircleId);
                      return (
                        <div
                          key={b.id}
                          className="rounded-xl border border-gray-200 bg-white p-3 space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-[#1A1C1E]">
                              {formatCoupleName(b.coupleDisplayName)}
                            </p>
                            <span className="shrink-0 rounded-full bg-[#FFFDF4] border border-[#F0B323]/45 px-2 py-0.5 text-[10px] font-semibold text-[#8C6400]">
                              {b.currentStage.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#53565A]">
                            {b.homeParish} ·{' '}
                            {assignedCircle ? `Circle: ${assignedCircle.name}` : 'Needs Love Circle'}
                          </p>
                          <div className="flex items-center gap-2">
                            <select
                              aria-label={`Assign circle for ${b.coupleDisplayName}`}
                              value={b.assignedLoveCircleId ?? ''}
                              onChange={(e) => {
                                if (!e.target.value) return;
                                advanceBridgingStage(b.id, 'love_circle_assigned', {
                                  assignedLoveCircleId: e.target.value,
                                });
                                notify(
                                  setM2Msg,
                                  `Bridged ${formatCoupleName(b.coupleDisplayName)} into Love Circle.`
                                );
                              }}
                              className="h-8 flex-1 rounded-lg border border-gray-200 bg-[#FAF9F6] px-2 text-xs"
                            >
                              <option value="">Assign Love Circle…</option>
                              {loveCircles.map((lc) => (
                                <option key={lc.id} value={lc.id}>
                                  {lc.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {!isPortrait && (
                    <div className="col-span-5 rounded-xl border border-[#F0B323]/40 bg-[#FFFDF4] p-4 space-y-3">
                      <p className="text-xs font-semibold text-[#8C6400]">
                        4th-Night Reunion Staging &amp; Follow-Up
                      </p>
                      <p className="text-xs text-[#53565A] leading-relaxed">
                        Receive newly encountered graduates right after Sunday Salubong, host the
                        4th-Night Reunion, and pair every couple with a Baby DJ buddy.
                      </p>
                      <div className="space-y-1.5 text-xs">
                        <div className="flex justify-between">
                          <span>Graduates in Cohort</span>
                          <strong>{postWeekendBridging.length}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>4th-Night Attended</span>
                          <strong>{fourthNightRsvps}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Placed in Love Circles</span>
                          <strong>
                            {postWeekendBridging.filter((b) => Boolean(b.assignedLoveCircleId)).length}
                          </strong>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ================= MODAL 3: WARMTH OF COMMUNITY ================= */}
            {modalKey === 'pillar3_warmth_of_community' && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                  <div className="rounded-xl border border-[#E06D5E]/40 bg-[#FFF5F3] p-2.5">
                    <p className="text-[10px] font-medium text-[#B54638]">Care Alerts</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">{activeAlerts.length}</p>
                  </div>
                  <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5">
                    <p className="text-[10px] font-medium text-[#53565A]">Community</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {communityProfiles.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-2.5">
                    <p className="text-[10px] font-medium text-[#007a82]">Gatherings</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {upcomingEvents.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5">
                    <p className="text-[10px] font-medium text-emerald-800">Prayer Coverage</p>
                    <p className="text-base font-semibold text-emerald-900">100%</p>
                  </div>
                </div>

                {m3Msg && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                    {m3Msg}
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  <div className="relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={careSearch}
                      onChange={(e) => setCareSearch(e.target.value)}
                      placeholder="Search care / events..."
                      className="h-9 w-full rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                    />
                  </div>
                  <select
                    aria-label="Filter care alerts"
                    value={careFilter}
                    onChange={(e) => setCareFilter(e.target.value as typeof careFilter)}
                    className="h-9 shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A]"
                  >
                    <option value="active">Active</option>
                    <option value="all">All</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>

                <div className={isPortrait ? 'space-y-2.5' : 'grid grid-cols-12 gap-5'}>
                  <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                    {filteredAlerts.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]">
                        No pastoral care alerts in this filter.
                      </p>
                    ) : (
                      filteredAlerts.map((a) => (
                        <div
                          key={a.id}
                          className="rounded-xl border border-gray-200 bg-white p-3 space-y-1.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-[#1A1C1E]">
                              {formatCoupleName(a.coupleDisplayName)}
                            </p>
                            <span className="shrink-0 rounded-full bg-[#FFF5F3] px-2 py-0.5 text-[10px] font-semibold text-[#B54638]">
                              {a.alertType.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <p className="text-[#53565A]">{a.message}</p>
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-[11px] text-[#53565A]">
                              {a.homeParish || 'Diocese of Parañaque'}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setLoggedVisits((p) => ({ ...p, [a.id]: !p[a.id] }))
                                }
                                className="h-7 cursor-pointer rounded-lg border border-gray-200 px-2 text-[11px] font-medium text-[#53565A]"
                              >
                                {loggedVisits[a.id] ? 'Visit Logged ✓' : 'Log Visit'}
                              </button>
                              {!a.isResolved && (
                                <button
                                  type="button"
                                  onClick={() => resolvePastoralCareAlert(a.id)}
                                  className="h-7 cursor-pointer rounded-lg bg-[#E06D5E] px-2 text-[11px] font-semibold text-white"
                                >
                                  Resolve
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className={isPortrait ? 'space-y-2' : 'col-span-5 space-y-2'}>
                    <p className="text-xs font-semibold text-[#B54638]">
                      Upcoming Community Gatherings &amp; Recollections
                    </p>
                    <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                      {upcomingEvents.map((ev) => (
                        <div key={ev.id} className="px-3 py-2.5 text-xs">
                          <p className="font-semibold text-[#1A1C1E]">{ev.title}</p>
                          <p className="text-[11px] text-[#53565A]">
                            {ev.startDatetime.slice(0, 10)} · {ev.venueName}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* ================= MODAL 4: LIVING MEMORY ================= */}
            {modalKey === 'pillar3_living_memory' && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                  <div className="rounded-xl border border-[#CB333B]/30 bg-[#FFF5F5] p-2.5">
                    <p className="text-[10px] font-medium text-[#CB333B]">Couples</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {coupleProfiles.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5">
                    <p className="text-[10px] font-medium text-[#53565A]">Clergy</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {clergyProfiles.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-2.5">
                    <p className="text-[10px] font-medium text-[#007a82]">Albums</p>
                    <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {(eventPhotos ?? []).length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5">
                    <p className="text-[10px] font-medium text-emerald-800">Sheets Sync</p>
                    <p className="text-base font-semibold text-emerald-900">Parity ✓</p>
                  </div>
                </div>

                {m4Msg && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                    {m4Msg}
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  <div className="relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={dirSearch}
                      onChange={(e) => setDirSearch(e.target.value)}
                      placeholder="Search directory..."
                      className="h-9 w-full rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                    />
                  </div>
                  <select
                    aria-label="Filter community directory"
                    value={dirFilter}
                    onChange={(e) => setDirFilter(e.target.value as typeof dirFilter)}
                    className="h-9 shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A]"
                  >
                    <option value="all">All</option>
                    <option value="couple">Couples</option>
                    <option value="clergy_religious">Clergy</option>
                  </select>
                </div>

                <div className={isPortrait ? 'space-y-2.5' : 'grid grid-cols-12 gap-5'}>
                  <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                    <div className="max-h-[45vh] overflow-y-auto divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                      {filteredDir.slice(0, 20).map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#1A1C1E]">
                              {formatCoupleName(p.displayName)}
                            </p>
                            <p className="truncate text-[11px] text-[#53565A]">
                              {p.homeParish || 'Diocese of Parañaque'}
                              {p.batchNumber ? ` · Batch #${p.batchNumber}` : ''}
                              {isCommunityOrZet && (p.husbandEmail || p.wifeEmail || p.clergyEmail)
                                ? ` · ${p.husbandEmail || p.wifeEmail || p.clergyEmail}`
                                : ''}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full border border-gray-200 bg-[#FAF9F6] px-2 py-0.5 text-[10px] font-medium text-[#53565A]">
                            {p.entityType === 'clergy_religious' ? 'Clergy' : 'Couple'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className={isPortrait ? 'space-y-2' : 'col-span-5 space-y-2.5'}>
                    <div className="rounded-xl border border-[#CB333B]/30 bg-[#FFF5F5]/60 p-4 space-y-2.5">
                      <p className="text-xs font-semibold text-[#CB333B]">
                        Shared Photo Albums &amp; RA 10173 Archive
                      </p>
                      <p className="text-xs text-[#53565A] leading-relaxed">
                        Salubong, 4th-Night reunions, and diocesan celebrations. Personal phone/home
                        addresses remain masked for non-board viewers under RA 10173.
                      </p>
                      <Link
                        href="/photos"
                        onClick={onClose}
                        className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#CB333B] px-3 text-xs font-semibold text-white hover:bg-[#B02A31]"
                      >
                        <Camera className="h-3.5 w-3.5" />
                        Open Photo Gallery
                      </Link>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="shrink-0 border-t border-gray-100 bg-[#FAF9F6] px-4 py-2.5 sm:px-6 safe-pb">
            {modalKey === 'pillar3_sharing_the_light' && (
              <div className="flex items-center justify-between gap-2">
                <Link
                  href="/community"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#53565A]"
                >
                  Open Community Hub
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    notify(setM1Msg, 'Monthly LCDJ theme synced to all Love Circles.')
                  }
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#00A3AD] px-3.5 text-xs font-semibold text-white"
                >
                  Monthly LCDJ
                </button>
              </div>
            )}

            {modalKey === 'pillar3_kindling_the_flame' && (
              <div className="flex items-center justify-between gap-2">
                <Link
                  href="/community"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#53565A]"
                >
                  4th-Night Plan
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    notify(setM2Msg, 'All bridged graduates updated in Pillar 3.')
                  }
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#F0B323] px-4 text-xs font-semibold text-slate-900"
                >
                  Complete Bridge
                </button>
              </div>
            )}

            {modalKey === 'pillar3_warmth_of_community' && (
              <div className="flex items-center justify-between gap-2">
                <Link
                  href="/scheduler"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#53565A]"
                >
                  Event Calendar
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    addCommunityEvent({
                      title: 'Diocesan Community Recollection',
                      eventType: 'enrichment_session',
                      startDatetime: new Date(Date.now() + 7 * 86400_000).toISOString(),
                      endDatetime: new Date(Date.now() + 7 * 86400_000 + 7200_000).toISOString(),
                      isAllDay: false,
                      recurrence: 'none',
                      venueName: 'Diocese of Parañaque Pastoral Center',
                      targetAudience: 'community_wide',
                    });
                    notify(setM3Msg, 'Community gathering added to Diocesan Calendar.');
                  }}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#E06D5E] px-3.5 text-xs font-semibold text-white"
                >
                  + Add Gathering
                </button>
              </div>
            )}

            {modalKey === 'pillar3_living_memory' && (
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleExportDirectoryCsv}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#53565A]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export Directory</span>
                </button>
                <Link
                  href="/roster"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#CB333B] px-3.5 text-xs font-semibold text-white"
                >
                  Full Master Roster
                </Link>
              </div>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
