'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Check,
  Edit3,
  ExternalLink,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { formatCoupleName } from '@/lib/formatters';
import { formatWeekendName } from '@/lib/utils';
import {
  resolveActiveViewportState,
  VIEWPORT_MODE_EVENT,
} from '@/components/providers/ScreenAdaptationProvider';
import type {
  CommunityProfile,
  LibraryDocument,
  PresentingTeamManifest,
  PreTeamStatus,
  TalkSetWriting,
  WeekendTalkSet,
} from '@/types/communio';

export type Pillar2ModalKey =
  | 'pillar2_awakening_hearts'
  | 'pillar2_shaping_hearts'
  | 'pillar2_team_heartbeat'
  | 'pillar2_heart_of_the_weekend';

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

const P2_META: Record<
  Pillar2ModalKey,
  { title: string; badge: string; subtitle: string; accentText: string }
> = {
  pillar2_awakening_hearts: {
    title: 'awakening hearts',
    badge: 'Pillar 2 · Calm Teal Discernment',
    subtitle: 'Pre-Team & Deeper Weekend • Kick-Offs & Discernment Pipeline',
    accentText: 'text-[#007a82]',
  },
  pillar2_shaping_hearts: {
    title: 'shaping hearts',
    badge: 'Pillar 2 · Joyful Gold Workshopping',
    subtitle: 'Workshopping & Talk-Writing • AO 2019 Drafts & Commissioning',
    accentText: 'text-[#8C6400]',
  },
  pillar2_team_heartbeat: {
    title: 'team heartbeat',
    badge: 'Pillar 2 · Coral-Rose Renewal',
    subtitle: 'Active Presenting Teams • Availability, Rookies & Renewal Care',
    accentText: 'text-[#B54638]',
  },
  pillar2_heart_of_the_weekend: {
    title: 'heart of the weekend',
    badge: 'Pillar 2 · Passionate Red Library',
    subtitle: 'AO 2019 Talks & Outlines • Sets 1–3, Clergy & Workshopper Rubrics',
    accentText: 'text-[#CB333B]',
  },
};

const AO2019_DRAFTS = [
  { id: 'd1', label: '1. Encounter with Self (Set 1)' },
  { id: 'd2', label: '2. Sacrament of Matrimony / Holy Orders (Clergy)' },
  { id: 'd3', label: '3. Awareness of Feelings (Set 2)' },
  { id: 'd4', label: '4. Listening & Dialogue Technique (Set 1)' },
  { id: 'd5', label: '5. Loving & Trusting (Set 3)' },
  { id: 'd6', label: '6. God’s Plan for Our Relationship (Clergy)' },
  { id: 'd7', label: '7. Couple Prayer & Deepening (Set 2)' },
  { id: 'd8', label: '8. Living the Weekend in Community (Set 3)' },
];

const PRE_TEAM_MILESTONE_LABELS: Record<PreTeamStatus, string> = {
  discerned: 'Pre-KO1 · Discerned',
  deeper_scheduled: 'KO1 / KO2 · Deeper Scheduled',
  deeper_completed: 'Deeper WE Completed',
  writing_set_1: 'Workshopping · Set 1',
  writing_set_2: 'Workshopping · Set 2',
  writing_set_3: 'Workshopping · Set 3',
  active_presenter: 'Commissioned Presenter',
  on_leave: 'Sabbatical / Rest',
  de_teamed: 'Inactive / De-Teamed',
};

// ================= EDITOR 1: AWAKENING HEARTS =================
interface AwakeningHeartsEditorProps {
  item: PresentingTeamManifest;
  canEdit: boolean;
  onSave: (patch: Partial<Omit<PresentingTeamManifest, 'id'>>) => void;
  onBack?: () => void;
}

function AwakeningHeartsEditor({ item, canEdit, onSave, onBack }: AwakeningHeartsEditorProps) {
  const [displayName, setDisplayName] = useState(item.displayName);
  const [entityType, setEntityType] = useState<'couple' | 'priest'>(item.entityType);
  const [homeParish, setHomeParish] = useState(item.homeParish || '');
  const [status, setStatus] = useState<PreTeamStatus>(item.status);
  const [deeperWeekendDate, setDeeperWeekendDate] = useState(item.deeperWeekendDate || '');
  const [deeperWeekendVenue, setDeeperWeekendVenue] = useState(item.deeperWeekendVenue || '');
  const [notes, setNotes] = useState(item.notes || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    onSave({
      displayName: entityType === 'priest' ? displayName.trim() : formatCoupleName(displayName.trim()),
      entityType,
      homeParish: homeParish.trim() || 'Diocese of Parañaque',
      status,
      deeperWeekendDate: deeperWeekendDate.trim() || undefined,
      deeperWeekendVenue: deeperWeekendVenue.trim() || undefined,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#53565A] hover:border-[#00A3AD]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Pre-Team List
        </button>
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#007a82]">
            {canEdit ? 'Pillar 2 Admin · Pre-Team Editor' : 'Pre-Team Inspector (Read-Only)'}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-[#1A1C1E] break-words">
            {entityType === 'priest' ? displayName : formatCoupleName(displayName)}
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-[#00A3AD]/35 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#007a82]">
          {PRE_TEAM_MILESTONE_LABELS[status]}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">Couple / Priest Name</label>
          <input
            type="text"
            disabled={!canEdit}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-50"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">Vocation</label>
          <select
            disabled={!canEdit}
            value={entityType}
            onChange={(e) => setEntityType(e.target.value as 'couple' | 'priest')}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-50"
          >
            <option value="couple">Couple</option>
            <option value="priest">Priest / Religious</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">
            Discernment Milestone
          </label>
          <select
            disabled={!canEdit}
            value={status}
            onChange={(e) => setStatus(e.target.value as PreTeamStatus)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-50"
          >
            <option value="discerned">Pre-KO1 · Discerned</option>
            <option value="deeper_scheduled">KO1 / KO2 · Deeper Scheduled</option>
            <option value="deeper_completed">Deeper WE Completed</option>
            <option value="writing_set_1">Advance → Workshopping Set 1</option>
            <option value="writing_set_2">Advance → Workshopping Set 2</option>
            <option value="writing_set_3">Advance → Workshopping Set 3</option>
            <option value="active_presenter">Commissioned Active Presenter</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">Home Parish</label>
          <input
            type="text"
            disabled={!canEdit}
            value={homeParish}
            onChange={(e) => setHomeParish(e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-50"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">
            Kick-Off / Deeper Date
          </label>
          <input
            type="date"
            disabled={!canEdit}
            value={deeperWeekendDate}
            onChange={(e) => setDeeperWeekendDate(e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-50"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">
            Kick-Off / Deeper Venue
          </label>
          <input
            type="text"
            disabled={!canEdit}
            value={deeperWeekendVenue}
            onChange={(e) => setDeeperWeekendVenue(e.target.value)}
            placeholder="e.g. Villa Silvina / Parish Hall"
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-50"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">
          Discernment &amp; Kick-Off Notes (KO1 / KO2)
        </label>
        <textarea
          rows={3}
          disabled={!canEdit}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="KO1 completed, KO2 scheduled, NET Deeper endorsement notes…"
          className="w-full rounded-lg border border-gray-200 bg-white p-2 text-xs disabled:bg-gray-50"
        />
      </div>

      {canEdit && (
        <button
          type="submit"
          className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#00A3AD] px-3.5 text-xs font-semibold text-white hover:bg-[#00868e]"
        >
          <Check className="h-4 w-4" />
          Save Discernment Progress
        </button>
      )}
    </form>
  );
}

// ================= EDITOR 2: SHAPING HEARTS =================
interface ShapingHeartsEditorProps {
  item: PresentingTeamManifest;
  canEdit: boolean;
  presenterOptions: CommunityProfile[];
  onSave: (patch: Partial<Omit<PresentingTeamManifest, 'id'>>, commissionNow?: boolean) => void;
  onBack?: () => void;
}

function ShapingHeartsEditor({
  item,
  canEdit,
  presenterOptions,
  onSave,
  onBack,
}: ShapingHeartsEditorProps) {
  const [workshopper, setWorkshopper] = useState(item.assignedWorkshopperCouple || '');
  const [customWorkshopper, setCustomWorkshopper] = useState('');
  const [currentSetWriting, setCurrentSetWriting] = useState<TalkSetWriting>(
    item.currentSetWriting === 'none' ? 'set_1' : item.currentSetWriting
  );
  const [checkedCount, setCheckedCount] = useState<number>(item.talksCompletedCount || 0);
  const [checkedIds, setCheckedIds] = useState<string[]>(() =>
    AO2019_DRAFTS.slice(0, Math.min(item.talksCompletedCount || 0, AO2019_DRAFTS.length)).map(
      (d) => d.id
    )
  );
  const [feedbackNotes, setFeedbackNotes] = useState(item.notes || '');

  const toggleDraft = (id: string) => {
    if (!canEdit) return;
    setCheckedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      setCheckedCount(next.length);
      return next;
    });
  };

  const resolvedWorkshopper =
    workshopper === '__custom__' ? customWorkshopper.trim() : workshopper.trim();

  const buildPatch = (commissionNow: boolean): Partial<Omit<PresentingTeamManifest, 'id'>> => {
    const nextStatus: PreTeamStatus = commissionNow
      ? 'active_presenter'
      : currentSetWriting === 'set_1'
        ? 'writing_set_1'
        : currentSetWriting === 'set_2'
          ? 'writing_set_2'
          : currentSetWriting === 'set_3'
            ? 'writing_set_3'
            : item.status;

    return {
      assignedWorkshopperCouple: resolvedWorkshopper
        ? formatCoupleName(resolvedWorkshopper)
        : undefined,
      currentSetWriting,
      talksCompletedCount: checkedCount,
      status: nextStatus,
      notes: feedbackNotes.trim() || undefined,
    };
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!canEdit) return;
        onSave(buildPatch(false), false);
      }}
      className="space-y-3"
    >
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#53565A] hover:border-[#F0B323]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Workshopping Queue
        </button>
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8C6400]">
            {canEdit ? 'Pillar 2 Admin · Workshopping Editor' : 'Workshopping Inspector (Read-Only)'}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-[#1A1C1E] break-words">
            {item.entityType === 'priest' ? item.displayName : formatCoupleName(item.displayName)}
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-[#F0B323]/45 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#8C6400]">
          {checkedCount}/8 drafts
        </span>
      </div>

      {/* Assigned Workshopper Couple */}
      <div className="space-y-1.5">
        <label className="block text-[11px] font-semibold text-[#53565A]">
          Assigned Workshopper Couple / Priest
        </label>
        <select
          disabled={!canEdit}
          value={
            workshopper === '__custom__'
              ? '__custom__'
              : presenterOptions.some(
                    (p) => formatCoupleName(p.displayName) === formatCoupleName(workshopper)
                  )
                ? formatCoupleName(workshopper)
                : workshopper
                  ? '__existing__'
                  : ''
          }
          onChange={(e) => {
            if (e.target.value === '__existing__') return;
            setWorkshopper(e.target.value);
          }}
          className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-50"
        >
          <option value="">— Unassigned Workshopper —</option>
          {workshopper &&
            workshopper !== '__custom__' &&
            !presenterOptions.some(
              (p) => formatCoupleName(p.displayName) === formatCoupleName(workshopper)
            ) && (
              <option value="__existing__">Current: {formatCoupleName(workshopper)}</option>
            )}
          {presenterOptions.map((p) => {
            const label = p.entityType === 'clergy_religious' ? p.displayName : formatCoupleName(p.displayName);
            return (
              <option key={p.id} value={label}>
                {label}
              </option>
            );
          })}
          <option value="__custom__">+ Type Custom Workshopper Name…</option>
        </select>
        {canEdit && workshopper === '__custom__' && (
          <input
            type="text"
            value={customWorkshopper}
            onChange={(e) => setCustomWorkshopper(e.target.value)}
            placeholder="e.g. Jonathan ❤️ Eden Catalla"
            className="h-9 w-full rounded-lg border border-[#F0B323]/50 bg-white px-2.5 text-xs"
          />
        )}
      </div>

      {/* Talk Set */}
      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">
          AO 2019 Talk Set Writing
        </label>
        <select
          disabled={!canEdit}
          value={currentSetWriting}
          onChange={(e) => setCurrentSetWriting(e.target.value as TalkSetWriting)}
          className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-50"
        >
          <option value="set_1">Set 1 (Talks 1 &amp; 4)</option>
          <option value="set_2">Set 2 (Talks 3 &amp; 7)</option>
          <option value="set_3">Set 3 (Talks 5 &amp; 8)</option>
          <option value="none">Clergy Presentations / Discernment</option>
        </select>
      </div>

      {/* AO 2019 Draft Checklist */}
      <div className="space-y-1">
        <p className="text-[11px] font-semibold text-[#53565A]">
          AO 2019 Talk Drafts &amp; Dry-Runs ({checkedIds.length}/{AO2019_DRAFTS.length})
        </p>
        <div className="max-h-40 overflow-y-auto divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
          {AO2019_DRAFTS.map((d) => {
            const done = checkedIds.includes(d.id);
            return (
              <button
                key={d.id}
                type="button"
                disabled={!canEdit}
                onClick={() => toggleDraft(d.id)}
                className="flex w-full cursor-pointer items-center justify-between gap-2 px-2.5 py-2 text-left text-[11px] hover:bg-[#FAF9F6] disabled:cursor-default"
              >
                <span className="truncate font-medium text-[#1A1C1E]">{d.label}</span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    done ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {done ? 'Approved ✓' : 'Drafting'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Review Feedback */}
      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">
          Workshopping Review Feedback
        </label>
        <textarea
          rows={2}
          disabled={!canEdit}
          value={feedbackNotes}
          onChange={(e) => setFeedbackNotes(e.target.value)}
          placeholder="Outline alignment, personal sharing depth, timing fidelity…"
          className="w-full rounded-lg border border-gray-200 bg-white p-2 text-xs disabled:bg-gray-50"
        />
      </div>

      {canEdit && (
        <div className="space-y-2">
          <button
            type="submit"
            className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#F0B323] px-3.5 text-xs font-semibold text-slate-900 hover:bg-[#dca21a]"
          >
            <Check className="h-4 w-4" />
            Save Workshopping Progress
          </button>
          <button
            type="button"
            onClick={() => onSave(buildPatch(true), true)}
            className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
          >
            <Award className="h-4 w-4" />
            Mark Ready &amp; Commission as Active Presenter
          </button>
        </div>
      )}
    </form>
  );
}

// ================= EDITOR 3: TEAM HEARTBEAT =================
interface TeamHeartbeatEditorProps {
  profile: CommunityProfile;
  canEdit: boolean;
  isSabbatical: boolean;
  upcomingWeekendLabel: string;
  onSave: (patch: Partial<Omit<CommunityProfile, 'id'>>, sabbatical: boolean) => void;
  onFlagRookie: () => void;
  onBack?: () => void;
}

function TeamHeartbeatEditor({
  profile,
  canEdit,
  isSabbatical,
  upcomingWeekendLabel,
  onSave,
  onFlagRookie,
  onBack,
}: TeamHeartbeatEditorProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [homeParish, setHomeParish] = useState(profile.homeParish || '');
  const [availability, setAvailability] = useState<'active_dop' | 'active_bicol' | 'non_active'>(
    isSabbatical || profile.presentingTeamStatus === 'non_active'
      ? 'non_active'
      : profile.presentingTeamStatus === 'active_bicol'
        ? 'active_bicol'
        : 'active_dop'
  );
  const [qualifiedSets, setQualifiedSets] = useState<('set_1' | 'set_2' | 'set_3')[]>(
    profile.qualifiedTalkSets ?? []
  );
  const [presentingSetCounts, setPresentingSetCounts] = useState(
    profile.presentingSetCounts || ''
  );
  const [presentingRemarks, setPresentingRemarks] = useState(profile.presentingRemarks || '');

  const toggleSet = (s: 'set_1' | 'set_2' | 'set_3') => {
    if (!canEdit) return;
    setQualifiedSets((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    const isClergy = profile.entityType === 'clergy_religious';
    onSave(
      {
        displayName: isClergy ? displayName.trim() : formatCoupleName(displayName.trim()),
        homeParish: homeParish.trim() || 'Diocese of Parañaque',
        presentingTeamStatus: availability,
        memberStatus: availability === 'non_active' ? 'inactive' : 'presenter',
        qualifiedTalkSets: qualifiedSets,
        presentingSetCounts: presentingSetCounts.trim() || undefined,
        presentingRemarks: presentingRemarks.trim() || undefined,
      },
      availability === 'non_active'
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#53565A] hover:border-[#E06D5E]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Active Teams
        </button>
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#B54638]">
            {canEdit ? 'Pillar 2 Admin · Presenter Care Editor' : 'Presenter Profile (Read-Only)'}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-[#1A1C1E] break-words">
            {profile.entityType === 'clergy_religious'
              ? displayName
              : formatCoupleName(displayName)}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
            availability === 'non_active'
              ? 'bg-amber-50 text-amber-800'
              : 'bg-emerald-50 text-emerald-800'
          }`}
        >
          {availability === 'non_active' ? 'Sabbatical / Rest' : 'Active'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">Display Name</label>
          <input
            type="text"
            disabled={!canEdit}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-50"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">Home Parish</label>
          <input
            type="text"
            disabled={!canEdit}
            value={homeParish}
            onChange={(e) => setHomeParish(e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-50"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">
            Availability Status
          </label>
          <select
            disabled={!canEdit}
            value={availability}
            onChange={(e) =>
              setAvailability(e.target.value as 'active_dop' | 'active_bicol' | 'non_active')
            }
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-50"
          >
            <option value="active_dop">Active · Available (DOP)</option>
            <option value="active_bicol">Available · Guest / Mission</option>
            <option value="non_active">Sabbatical / Renewal Rest</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">
            Lifetime Weekends / Sets
          </label>
          <input
            type="text"
            disabled={!canEdit}
            value={presentingSetCounts}
            onChange={(e) => setPresentingSetCounts(e.target.value)}
            placeholder="e.g. 12 Weekends · Set 1 & 3"
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-50"
          />
        </div>
      </div>

      {profile.entityType === 'couple' && (
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">
            Qualified AO 2019 Talk Sets
          </label>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['set_1', 'Set 1'],
                ['set_2', 'Set 2'],
                ['set_3', 'Set 3 (Admin Ready)'],
              ] as const
            ).map(([k, label]) => {
              const active = qualifiedSets.includes(k);
              return (
                <button
                  key={k}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => toggleSet(k)}
                  className={`h-8 cursor-pointer rounded-lg border px-2.5 text-[11px] font-semibold transition-colors disabled:cursor-default ${
                    active
                      ? 'border-[#E06D5E] bg-[#E06D5E] text-white'
                      : 'border-gray-200 bg-white text-[#53565A]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">
          Renewal &amp; Pastoral Care Check-In Notes
        </label>
        <textarea
          rows={2}
          disabled={!canEdit}
          value={presentingRemarks}
          onChange={(e) => setPresentingRemarks(e.target.value)}
          placeholder="Recent team renewal retreat, rest schedule, family care notes…"
          className="w-full rounded-lg border border-gray-200 bg-white p-2 text-xs disabled:bg-gray-50"
        />
      </div>

      {canEdit && (
        <div className="space-y-2">
          <button
            type="submit"
            className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#E06D5E] px-3.5 text-xs font-semibold text-white hover:bg-[#c85b4c]"
          >
            <Check className="h-4 w-4" />
            Save Presenter Details
          </button>
          <button
            type="button"
            onClick={onFlagRookie}
            className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#F0B323]/60 bg-[#FFFDF4] px-3 text-xs font-semibold text-[#8C6400] hover:bg-[#F0B323]/15"
          >
            <Sparkles className="h-4 w-4" />
            Flag Rookie Weekend Milestone ({upcomingWeekendLabel})
          </button>
        </div>
      )}
    </form>
  );
}

// ================= EDITOR 4: HEART OF THE WEEKEND (LIBRARY) =================
interface LibraryOutlineEditorProps {
  doc: LibraryDocument;
  canEdit: boolean;
  onSave: (patch: Partial<Omit<LibraryDocument, 'id'>>) => void;
  onDelete: () => void;
  onBack?: () => void;
}

function LibraryOutlineEditor({
  doc,
  canEdit,
  onSave,
  onDelete,
  onBack,
}: LibraryOutlineEditorProps) {
  const [title, setTitle] = useState(doc.title);
  const [targetSet, setTargetSet] = useState<WeekendTalkSet>(doc.targetSet);
  const [versionLabel, setVersionLabel] = useState(doc.versionLabel || 'AO 2019');
  const [googleDocUrl, setGoogleDocUrl] = useState(doc.googleDocUrl || '');
  const [description, setDescription] = useState(doc.description || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !title.trim()) return;
    onSave({
      title: title.trim(),
      targetSet,
      versionLabel: versionLabel.trim() || 'AO 2019',
      googleDocUrl: googleDocUrl.trim(),
      description: description.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#53565A] hover:border-[#CB333B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Outlines Library
        </button>
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#CB333B]">
            {canEdit ? 'Pillar 2 Admin · Outline Editor' : 'Official AO 2019 Outline'}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-[#1A1C1E] break-words">{title}</p>
        </div>
        <span className="shrink-0 rounded-full border border-[#CB333B]/30 bg-white px-2 py-0.5 text-[10px] font-semibold uppercase text-[#CB333B]">
          {targetSet.replace(/_/g, ' ')}
        </span>
      </div>

      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">Outline Title</label>
        <input
          type="text"
          disabled={!canEdit}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-50"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">Target Set</label>
          <select
            disabled={!canEdit}
            value={targetSet}
            onChange={(e) => setTargetSet(e.target.value as WeekendTalkSet)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-50"
          >
            <option value="set_1">Set 1</option>
            <option value="set_2">Set 2</option>
            <option value="set_3">Set 3</option>
            <option value="presenting_priest">Clergy Presentations</option>
            <option value="all">All Teams / Rubrics</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">Version Label</label>
          <input
            type="text"
            disabled={!canEdit}
            value={versionLabel}
            onChange={(e) => setVersionLabel(e.target.value)}
            placeholder="AO 2019 · Rev 2025"
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-50"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">
          Official Google Doc / PDF Link
        </label>
        <input
          type="url"
          disabled={!canEdit}
          value={googleDocUrl}
          onChange={(e) => setGoogleDocUrl(e.target.value)}
          placeholder="https://docs.google.com/..."
          className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-50"
        />
      </div>

      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">
          Timing, Dialogue &amp; AO 2019 Fidelity Notes
        </label>
        <textarea
          rows={3}
          disabled={!canEdit}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Duration, dialogue question cue, workshopper fidelity reminders…"
          className="w-full rounded-lg border border-gray-200 bg-white p-2 text-xs disabled:bg-gray-50"
        />
      </div>

      {googleDocUrl && (
        <a
          href={googleDocUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#1A1C1E] hover:border-[#CB333B]"
        >
          <ExternalLink className="h-3.5 w-3.5 text-[#CB333B]" />
          Open Official AO 2019 Outline
        </a>
      )}

      {canEdit && (
        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#CB333B] px-3.5 text-xs font-semibold text-white hover:bg-[#B02A31]"
          >
            <Check className="h-4 w-4" />
            Save Outline
          </button>
          <button
            type="button"
            onClick={onDelete}
            title="Delete outline"
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-red-200 bg-white px-3 text-xs font-semibold text-[#CB333B] hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )}
    </form>
  );
}

// ================= MAIN PILLAR 2 MODALS COMPONENT =================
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

  const activeRole = useCommunioStore((s) => s.activeRole);
  const presentingTeamsManifest = useCommunioStore((s) => s.presentingTeamsManifest);
  const addPresentingTeamManifest = useCommunioStore((s) => s.addPresentingTeamManifest);
  const updatePresentingTeamManifest = useCommunioStore((s) => s.updatePresentingTeamManifest);
  const deeperWeekends = useCommunioStore((s) => s.deeperWeekends);
  const addDeeperWeekendParticipant = useCommunioStore((s) => s.addDeeperWeekendParticipant);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const addCommunityProfile = useCommunioStore((s) => s.addCommunityProfile);
  const updateCommunityProfile = useCommunioStore((s) => s.updateCommunityProfile);
  const rookieWeekendRecords = useCommunioStore((s) => s.rookieWeekendRecords);
  const addRookieWeekendRecord = useCommunioStore((s) => s.addRookieWeekendRecord);
  const weekends = useCommunioStore((s) => s.weekends);
  const libraryDocuments = useCommunioStore((s) => s.libraryDocuments);
  const addLibraryDocument = useCommunioStore((s) => s.addLibraryDocument);
  const updateLibraryDocument = useCommunioStore((s) => s.updateLibraryDocument);
  const deleteLibraryDocument = useCommunioStore((s) => s.deleteLibraryDocument);

  // Pillar 2 Owning Role + ZET Super-Admin
  const canManagePillar2 =
    activeRole === 'pillar_teams' ||
    activeRole === 'zet_couple' ||
    activeRole === 'zet_priest';

  // Modal 1: Awakening Hearts state
  const [m1Search, setM1Search] = useState('');
  const [m1Filter, setM1Filter] = useState<'all' | 'pre_ko1' | 'ko1_ko2' | 'deeper'>('all');
  const [selectedM1Id, setSelectedM1Id] = useState<string | null>(null);
  const [portraitM1Id, setPortraitM1Id] = useState<string | null>(null);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteParish, setInviteParish] = useState('');
  const [inviteType, setInviteType] = useState<'couple' | 'priest'>('couple');
  const [m1Msg, setM1Msg] = useState<string | null>(null);

  // Modal 2: Shaping Hearts state
  const [m2Search, setM2Search] = useState('');
  const [m2Filter, setM2Filter] = useState<'all' | 'set_1' | 'set_2' | 'set_3'>('all');
  const [selectedM2Id, setSelectedM2Id] = useState<string | null>(null);
  const [portraitM2Id, setPortraitM2Id] = useState<string | null>(null);
  const [m2Msg, setM2Msg] = useState<string | null>(null);

  // Modal 3: Team Heartbeat state
  const [m3Search, setM3Search] = useState('');
  const [m3Filter, setM3Filter] = useState<'all' | 'couples' | 'priests' | 'sabbatical'>('all');
  const [selectedM3Id, setSelectedM3Id] = useState<string | null>(null);
  const [portraitM3Id, setPortraitM3Id] = useState<string | null>(null);
  const [sabbaticalIds, setSabbaticalIds] = useState<Record<string, boolean>>({});
  const [showAddPresenter, setShowAddPresenter] = useState(false);
  const [newPresName, setNewPresName] = useState('');
  const [newPresParish, setNewPresParish] = useState('');
  const [newPresType, setNewPresType] = useState<'couple' | 'clergy_religious'>('couple');
  const [m3Msg, setM3Msg] = useState<string | null>(null);

  // Modal 4: Heart of the Weekend (Library) state
  const [m4Search, setM4Search] = useState('');
  const [m4Tab, setM4Tab] = useState<'all' | 'set_1' | 'set_2' | 'set_3' | 'presenting_priest'>('all');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [portraitDocId, setPortraitDocId] = useState<string | null>(null);
  const [showAddDoc, setShowAddDoc] = useState(false);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocSet, setNewDocSet] = useState<WeekendTalkSet>('set_1');
  const [newDocUrl, setNewDocUrl] = useState('');
  const [newDocDesc, setNewDocDesc] = useState('');
  const [m4Msg, setM4Msg] = useState<string | null>(null);

  if (!modalKey) return null;

  const meta = P2_META[modalKey];
  const notify = (setter: (v: string | null) => void, msg: string) => {
    setter(msg);
    window.setTimeout(() => setter(null), 3500);
  };

  const upcomingWeekend =
    [...weekends]
      .filter((w) => w.status !== 'completed')
      .sort((a, b) => a.startDate.localeCompare(b.startDate))[0] ?? weekends[0] ?? null;
  const upcomingWeekendLabel = upcomingWeekend
    ? formatWeekendName(upcomingWeekend.startDate)
    : 'Upcoming Weekend';

  // Modal 1 derived lists
  const preTeamList = presentingTeamsManifest.filter(
    (m) =>
      m.status === 'discerned' ||
      m.status === 'deeper_scheduled' ||
      m.status === 'deeper_completed'
  );
  const filteredPreTeam = preTeamList.filter((m) => {
    const q = m1Search.trim().toLowerCase();
    if (
      q &&
      !m.displayName.toLowerCase().includes(q) &&
      !(m.homeParish || '').toLowerCase().includes(q)
    ) {
      return false;
    }
    if (m1Filter === 'pre_ko1') return m.status === 'discerned';
    if (m1Filter === 'ko1_ko2') return m.status === 'deeper_scheduled';
    if (m1Filter === 'deeper') return m.status === 'deeper_completed';
    return true;
  });
  const activeM1 =
    preTeamList.find((m) => m.id === selectedM1Id) ?? filteredPreTeam[0] ?? null;
  const portraitM1 = portraitM1Id
    ? preTeamList.find((m) => m.id === portraitM1Id) ?? null
    : null;

  // Modal 2 derived lists
  const workshoppingList = presentingTeamsManifest.filter(
    (m) =>
      m.status === 'writing_set_1' ||
      m.status === 'writing_set_2' ||
      m.status === 'writing_set_3' ||
      m.status === 'deeper_completed'
  );
  const filteredWorkshopping = workshoppingList.filter((m) => {
    const q = m2Search.trim().toLowerCase();
    if (
      q &&
      !m.displayName.toLowerCase().includes(q) &&
      !(m.assignedWorkshopperCouple || '').toLowerCase().includes(q)
    ) {
      return false;
    }
    if (m2Filter === 'set_1') return m.currentSetWriting === 'set_1';
    if (m2Filter === 'set_2') return m.currentSetWriting === 'set_2';
    if (m2Filter === 'set_3') return m.currentSetWriting === 'set_3';
    return true;
  });
  const activeM2 =
    workshoppingList.find((m) => m.id === selectedM2Id) ?? filteredWorkshopping[0] ?? null;
  const portraitM2 = portraitM2Id
    ? workshoppingList.find((m) => m.id === portraitM2Id) ?? null
    : null;

  // Modal 3 derived lists (Fixed regex to include memberStatus === 'presenter'!)
  const activeTeamProfiles = communityProfiles.filter(
    (p) =>
      p.memberStatus === 'presenter' ||
      Boolean(p.presentingTeamStatus && p.presentingTeamStatus !== 'pre_team') ||
      (p.qualifiedTalkSets && p.qualifiedTalkSets.length > 0) ||
      p.entityType === 'clergy_religious' ||
      /presenter|presenting|commissioned|priest|team/i.test(p.memberStatus || '')
  );
  const filteredTeams = activeTeamProfiles.filter((p) => {
    const q = m3Search.trim().toLowerCase();
    if (
      q &&
      !p.displayName.toLowerCase().includes(q) &&
      !(p.homeParish || '').toLowerCase().includes(q)
    ) {
      return false;
    }
    const isSab = Boolean(sabbaticalIds[p.id]) || p.presentingTeamStatus === 'non_active';
    if (m3Filter === 'couples') return p.entityType === 'couple';
    if (m3Filter === 'priests') return p.entityType === 'clergy_religious';
    if (m3Filter === 'sabbatical') return isSab;
    return true;
  });
  const activeM3 =
    activeTeamProfiles.find((p) => p.id === selectedM3Id) ?? filteredTeams[0] ?? null;
  const portraitM3 = portraitM3Id
    ? activeTeamProfiles.find((p) => p.id === portraitM3Id) ?? null
    : null;
  const sabbaticalCount = activeTeamProfiles.filter(
    (p) => Boolean(sabbaticalIds[p.id]) || p.presentingTeamStatus === 'non_active'
  ).length;

  // Modal 4 derived lists
  const filteredDocs = libraryDocuments.filter((d) => {
    const q = m4Search.trim().toLowerCase();
    if (
      q &&
      !d.title.toLowerCase().includes(q) &&
      !(d.description || '').toLowerCase().includes(q)
    ) {
      return false;
    }
    if (m4Tab !== 'all') return d.targetSet === m4Tab;
    return true;
  });
  const activeDoc =
    libraryDocuments.find((d) => d.id === selectedDocId) ?? filteredDocs[0] ?? null;
  const portraitDoc = portraitDocId
    ? libraryDocuments.find((d) => d.id === portraitDocId) ?? null
    : null;

  const handleInvitePreTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManagePillar2 || !inviteName.trim()) return;
    const formatted =
      inviteType === 'priest' ? inviteName.trim() : formatCoupleName(inviteName.trim());
    addPresentingTeamManifest({
      displayName: formatted,
      entityType: inviteType,
      homeParish: inviteParish.trim() || 'Diocese of Parañaque',
      status: 'discerned',
      currentSetWriting: 'none',
      talksCompletedCount: 0,
      notes: 'Invited to Pre-Team discernment via Pillar 2 Awakening Hearts.',
    });
    if (deeperWeekends[0]) {
      addDeeperWeekendParticipant({
        deeperWeekendId: deeperWeekends[0].id,
        participantName: formatted,
        participantType: inviteType === 'priest' ? 'priest_religious' : 'couple',
        sponsoringZone: 'Diocese of Parañaque',
        discernmentVerified: false,
        kickoff1Attended: false,
        kickoff2Attended: false,
        endorsedByZet: false,
      });
    }
    setInviteName('');
    setInviteParish('');
    setShowInviteForm(false);
    notify(setM1Msg, `Invited ${formatted} into Awakening Hearts discernment.`);
  };

  const handleAddPresenter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManagePillar2 || !newPresName.trim()) return;
    const formatted =
      newPresType === 'clergy_religious'
        ? newPresName.trim()
        : formatCoupleName(newPresName.trim());
    addCommunityProfile({
      entityType: newPresType,
      displayName: formatted,
      homeParish: newPresParish.trim() || 'Diocese of Parañaque',
      memberStatus: 'presenter',
      presentingTeamStatus: 'active_dop',
      qualifiedTalkSets: newPresType === 'couple' ? ['set_1'] : undefined,
      isClaimed: false,
      consentGiven: true,
      directoryOptIn: true,
      mediaOptIn: false,
    });
    setNewPresName('');
    setNewPresParish('');
    setShowAddPresenter(false);
    notify(setM3Msg, `Added ${formatted} to Active Presenting Teams.`);
  };

  const handleAddOutline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManagePillar2 || !newDocTitle.trim()) return;
    addLibraryDocument({
      category: 'weekend_talk_mentality',
      title: newDocTitle.trim(),
      targetSet: newDocSet,
      versionLabel: 'AO 2019',
      description:
        newDocDesc.trim() ||
        'Official WWME AO 2019 presentation outline and workshopper fidelity guide.',
      googleDocUrl: newDocUrl.trim() || 'https://docs.google.com',
      createdBy: 'Pillar 2 · Teams & Formation',
    });
    setNewDocTitle('');
    setNewDocUrl('');
    setNewDocDesc('');
    setShowAddDoc(false);
    notify(setM4Msg, 'Added new AO 2019 outline to Heart of the Weekend Library.');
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
              ? 'fixed left-1/2 top-1/2 z-[61] -translate-x-1/2 -translate-y-1/2 flex w-[calc(100vw-1rem)] sm:w-[calc(100vw-1.5rem)] max-w-lg max-h-[90svh] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl border border-gray-200 focus:outline-none'
              : 'fixed left-1/2 top-1/2 z-[61] -translate-x-1/2 -translate-y-1/2 flex max-h-[88svh] w-[calc(100vw-2rem)] max-w-5xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl border border-gray-200 focus:outline-none'
          }
        >
          {/* Slim Sticky Header */}
          <div className="shrink-0 border-b border-gray-100 bg-white px-3.5 py-2 sm:px-6 sm:py-3.5">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div className="min-w-0 flex-1 space-y-0.5">
                <span className={`block truncate text-[10px] font-semibold uppercase tracking-wider ${meta.accentText}`}>
                  {meta.badge}
                </span>
                <Dialog.Title className="truncate text-base sm:text-xl font-medium lowercase tracking-tight text-[#1A1C1E]">
                  {meta.title}
                </Dialog.Title>
                <Dialog.Description className="truncate text-[11px] sm:text-xs text-[#53565A]">
                  {meta.subtitle}
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close modal"
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B] hover:text-[#CB333B]"
                >
                  <X className="h-5 w-5" />
                </button>
              </Dialog.Close>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 min-h-0 min-w-0 overflow-x-clip overflow-y-auto overscroll-contain px-3.5 py-2.5 sm:px-6 sm:py-4 space-y-2.5 sm:space-y-4">
            {/* ================= MODAL 1: AWAKENING HEARTS ================= */}
            {modalKey === 'pillar2_awakening_hearts' && (
              <>
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2 keep-cols">
                  <div className="min-w-0 rounded-xl border border-[#00A3AD]/35 bg-[#F2FBFB] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#007a82]">Discerning</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {preTeamList.length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-gray-200 bg-[#FAF9F6] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#53565A]">KO1/KO2</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {preTeamList.filter((m) => m.status === 'deeper_scheduled').length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-[#F0B323]/40 bg-[#FFFDF4] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#8C6400]">Deeper WE</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {preTeamList.filter((m) => m.status === 'deeper_completed').length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-gray-200 bg-white p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#53565A]">Batches</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {deeperWeekends.length}
                    </p>
                  </div>
                </div>

                {m1Msg && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                    {m1Msg}
                  </div>
                )}

                {isPortrait && portraitM1 ? (
                  <div className="absolute inset-0 z-20 flex flex-col bg-[#FAF9F6]">
                    <div className="shrink-0 flex items-center justify-between gap-2 border-b border-gray-200 bg-white px-3.5 py-2">
                      <button
                        type="button"
                        onClick={() => setPortraitM1Id(null)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#007a82]"
                      >
                        <ArrowLeft className="h-4 w-4 shrink-0" />
                        <span>Back to List</span>
                      </button>
                      <span className="truncate text-xs font-medium text-[#53565A]">
                        {formatCoupleName(portraitM1.displayName)}
                      </span>
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 py-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
                      <AwakeningHeartsEditor
                        key={portraitM1.id}
                        item={portraitM1}
                        canEdit={canManagePillar2}
                        onSave={(patch) => {
                          updatePresentingTeamManifest(portraitM1.id, patch);
                          notify(setM1Msg, `Saved discernment updates for ${formatCoupleName(patch.displayName || portraitM1.displayName)}.`);
                          setPortraitM1Id(null);
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-nowrap items-center gap-1.5">
                      <div className="relative min-w-0 flex-1">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                        <input
                          type="text"
                          value={m1Search}
                          onChange={(e) => setM1Search(e.target.value)}
                          placeholder="Search pre-team..."
                          className="h-9 w-full min-w-0 rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                        />
                      </div>
                      {isPortrait ? (
                        <select
                          aria-label="Filter pre-team stage"
                          value={m1Filter}
                          onChange={(e) => setM1Filter(e.target.value as typeof m1Filter)}
                          className="h-9 max-w-[104px] shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A]"
                        >
                          <option value="all">All</option>
                          <option value="pre_ko1">Pre-KO1</option>
                          <option value="ko1_ko2">KO1/KO2</option>
                          <option value="deeper">Deeper</option>
                        </select>
                      ) : (
                        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
                          {(
                            [
                              ['all', 'All'],
                              ['pre_ko1', 'Pre-KO1'],
                              ['ko1_ko2', 'KO1 / KO2'],
                              ['deeper', 'Deeper WE'],
                            ] as const
                          ).map(([k, label]) => (
                            <button
                              key={k}
                              type="button"
                              onClick={() => setM1Filter(k)}
                              className={`h-8 shrink-0 cursor-pointer rounded-full px-2.5 text-xs font-medium whitespace-nowrap ${
                                m1Filter === k
                                  ? 'bg-[#00A3AD] text-white'
                                  : 'border border-gray-200 bg-white text-[#53565A]'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      )}
                      {canManagePillar2 && (
                        <button
                          type="button"
                          onClick={() => setShowInviteForm((v) => !v)}
                          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#00A3AD] px-2.5 sm:px-3 text-xs font-semibold text-white hover:bg-[#00868e]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Invite</span>
                        </button>
                      )}
                    </div>

                    {showInviteForm && canManagePillar2 && (
                      <form
                        onSubmit={handleInvitePreTeam}
                        className="grid grid-cols-1 sm:grid-cols-4 gap-2 rounded-xl border border-[#00A3AD]/35 bg-[#F2FBFB] p-3"
                      >
                        <input
                          type="text"
                          required
                          value={inviteName}
                          onChange={(e) => setInviteName(e.target.value)}
                          placeholder="Couple (e.g. Carlo & Bea) or Priest"
                          className="h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                        />
                        <input
                          type="text"
                          value={inviteParish}
                          onChange={(e) => setInviteParish(e.target.value)}
                          placeholder="Home Parish"
                          className="h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                        />
                        <select
                          value={inviteType}
                          onChange={(e) => setInviteType(e.target.value as 'couple' | 'priest')}
                          className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-xs"
                        >
                          <option value="couple">Couple</option>
                          <option value="priest">Priest</option>
                        </select>
                        <button
                          type="submit"
                          className="h-9 cursor-pointer rounded-lg bg-[#00A3AD] px-3 text-xs font-semibold text-white"
                        >
                          Add to Pipeline
                        </button>
                      </form>
                    )}

                    <div className={isPortrait ? 'space-y-2' : 'grid grid-cols-12 gap-5 items-start'}>
                      <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                        {filteredPreTeam.length === 0 ? (
                          <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]">
                            No pre-team couples or priests in this stage yet.
                          </p>
                        ) : (
                          filteredPreTeam.map((m) => {
                            const selected = !isPortrait && activeM1?.id === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  if (isPortrait) setPortraitM1Id(m.id);
                                  else setSelectedM1Id(m.id);
                                }}
                                className={`w-full cursor-pointer rounded-xl border p-3 text-left transition-all ${
                                  selected
                                    ? 'border-[#00A3AD] bg-[#F2FBFB]'
                                    : 'border-gray-200 bg-white hover:border-[#00A3AD]/50'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-[#1A1C1E] break-words">
                                      {m.entityType === 'priest'
                                        ? m.displayName
                                        : formatCoupleName(m.displayName)}
                                    </p>
                                    <p className="text-[11px] text-[#53565A] truncate">
                                      {m.homeParish}
                                      {m.deeperWeekendDate ? ` · Target ${m.deeperWeekendDate}` : ''}
                                    </p>
                                  </div>
                                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#00A3AD]/35 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#007a82]">
                                    {canManagePillar2 && <Edit3 className="h-2.5 w-2.5" />}
                                    {PRE_TEAM_MILESTONE_LABELS[m.status]}
                                  </span>
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>

                      {!isPortrait && (
                        <div className="col-span-5 rounded-2xl border border-[#00A3AD]/30 bg-[#F2FBFB]/60 p-4">
                          {activeM1 ? (
                            <AwakeningHeartsEditor
                              key={activeM1.id}
                              item={activeM1}
                              canEdit={canManagePillar2}
                              onSave={(patch) => {
                                updatePresentingTeamManifest(activeM1.id, patch);
                                notify(
                                  setM1Msg,
                                  `Saved discernment updates for ${formatCoupleName(patch.displayName || activeM1.displayName)}.`
                                );
                              }}
                            />
                          ) : (
                            <p className="text-xs text-[#53565A]">
                              Select a couple or priest to edit milestones, Kick-Off dates, and discernment notes.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </>
            )}

            {/* ================= MODAL 2: SHAPING HEARTS ================= */}
            {modalKey === 'pillar2_shaping_hearts' && (
              <>
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2 keep-cols">
                  <div className="min-w-0 rounded-xl border border-[#F0B323]/45 bg-[#FFFDF4] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#8C6400]">Writing</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {workshoppingList.length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-gray-200 bg-[#FAF9F6] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#53565A]">Set 1</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {workshoppingList.filter((m) => m.currentSetWriting === 'set_1').length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-gray-200 bg-[#FAF9F6] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#53565A]">Set 2/3</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {
                        workshoppingList.filter(
                          (m) => m.currentSetWriting === 'set_2' || m.currentSetWriting === 'set_3'
                        ).length
                      }
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/70 p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-emerald-800">Active</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-emerald-900 tabular-nums">
                      {presentingTeamsManifest.filter((m) => m.status === 'active_presenter').length}
                    </p>
                  </div>
                </div>

                {m2Msg && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                    {m2Msg}
                  </div>
                )}

                {isPortrait && portraitM2 ? (
                  <div className="absolute inset-0 z-20 flex flex-col bg-[#FAF9F6]">
                    <div className="shrink-0 flex items-center justify-between gap-2 border-b border-gray-200 bg-white px-3.5 py-2">
                      <button
                        type="button"
                        onClick={() => setPortraitM2Id(null)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#8C6400]"
                      >
                        <ArrowLeft className="h-4 w-4 shrink-0" />
                        <span>Back to Writers</span>
                      </button>
                      <span className="truncate text-xs font-medium text-[#53565A]">
                        {formatCoupleName(portraitM2.displayName)}
                      </span>
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 py-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
                      <ShapingHeartsEditor
                        key={portraitM2.id}
                        item={portraitM2}
                        canEdit={canManagePillar2}
                        presenterOptions={activeTeamProfiles}
                        onSave={(patch, commissionNow) => {
                          updatePresentingTeamManifest(portraitM2.id, patch);
                          notify(
                            setM2Msg,
                            commissionNow
                              ? `Commissioned ${formatCoupleName(portraitM2.displayName)} as Active Presenter!`
                              : `Saved workshopping progress for ${formatCoupleName(portraitM2.displayName)}.`
                          );
                          setPortraitM2Id(null);
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-nowrap items-center gap-1.5">
                      <div className="relative min-w-0 flex-1">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                        <input
                          type="text"
                          value={m2Search}
                          onChange={(e) => setM2Search(e.target.value)}
                          placeholder="Search writer or workshopper..."
                          className="h-9 w-full min-w-0 rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                        />
                      </div>
                      {isPortrait ? (
                        <select
                          aria-label="Filter talk set"
                          value={m2Filter}
                          onChange={(e) => setM2Filter(e.target.value as typeof m2Filter)}
                          className="h-9 max-w-[104px] shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A]"
                        >
                          <option value="all">All Sets</option>
                          <option value="set_1">Set 1</option>
                          <option value="set_2">Set 2</option>
                          <option value="set_3">Set 3</option>
                        </select>
                      ) : (
                        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
                          {(
                            [
                              ['all', 'All Sets'],
                              ['set_1', 'Set 1'],
                              ['set_2', 'Set 2'],
                              ['set_3', 'Set 3'],
                            ] as const
                          ).map(([k, label]) => (
                            <button
                              key={k}
                              type="button"
                              onClick={() => setM2Filter(k)}
                              className={`h-8 shrink-0 cursor-pointer rounded-full px-2.5 text-xs font-medium whitespace-nowrap ${
                                m2Filter === k
                                  ? 'bg-[#F0B323] text-slate-900'
                                  : 'border border-gray-200 bg-white text-[#53565A]'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className={isPortrait ? 'space-y-2' : 'grid grid-cols-12 gap-5 items-start'}>
                      <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                        {filteredWorkshopping.length === 0 ? (
                          <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]">
                            No couples or priests currently writing talks in this filter.
                          </p>
                        ) : (
                          filteredWorkshopping.map((m) => {
                            const selected = !isPortrait && activeM2?.id === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  if (isPortrait) setPortraitM2Id(m.id);
                                  else setSelectedM2Id(m.id);
                                }}
                                className={`w-full cursor-pointer rounded-xl border p-3 text-left transition-all ${
                                  selected
                                    ? 'border-[#F0B323] bg-[#FFFDF4]'
                                    : 'border-gray-200 bg-white hover:border-[#F0B323]/60'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-[#1A1C1E] break-words">
                                      {m.entityType === 'priest'
                                        ? m.displayName
                                        : formatCoupleName(m.displayName)}
                                    </p>
                                    <p className="text-[11px] text-[#53565A] truncate">
                                      Workshopper:{' '}
                                      {m.assignedWorkshopperCouple
                                        ? formatCoupleName(m.assignedWorkshopperCouple)
                                        : 'Unassigned'}
                                    </p>
                                  </div>
                                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFFDF4] border border-[#F0B323]/45 px-2 py-0.5 text-[10px] font-semibold text-[#8C6400]">
                                    {canManagePillar2 && <Edit3 className="h-2.5 w-2.5" />}
                                    {m.currentSetWriting.replace(/_/g, ' ')} · {m.talksCompletedCount}/8
                                  </span>
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>

                      {!isPortrait && (
                        <div className="col-span-5 rounded-2xl border border-[#F0B323]/40 bg-[#FFFDF4]/80 p-4">
                          {activeM2 ? (
                            <ShapingHeartsEditor
                              key={activeM2.id}
                              item={activeM2}
                              canEdit={canManagePillar2}
                              presenterOptions={activeTeamProfiles}
                              onSave={(patch, commissionNow) => {
                                updatePresentingTeamManifest(activeM2.id, patch);
                                notify(
                                  setM2Msg,
                                  commissionNow
                                    ? `Commissioned ${formatCoupleName(activeM2.displayName)} as Active Presenter!`
                                    : `Saved workshopping progress for ${formatCoupleName(activeM2.displayName)}.`
                                );
                              }}
                            />
                          ) : (
                            <p className="text-xs text-[#53565A]">
                              Select a couple or priest to pair a workshopper, check off AO 2019 drafts, or commission.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </>
            )}

            {/* ================= MODAL 3: TEAM HEARTBEAT ================= */}
            {modalKey === 'pillar2_team_heartbeat' && (
              <>
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2 keep-cols">
                  <div className="min-w-0 rounded-xl border border-[#E06D5E]/40 bg-[#FFF5F3] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#B54638]">Active</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {activeTeamProfiles.length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-gray-200 bg-[#FAF9F6] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#53565A]">Couples</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {activeTeamProfiles.filter((p) => p.entityType === 'couple').length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#007a82]">Priests</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {activeTeamProfiles.filter((p) => p.entityType === 'clergy_religious').length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-amber-200 bg-amber-50/70 p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-amber-800">Rest/Rookie</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-amber-900 tabular-nums">
                      {sabbaticalCount}/{rookieWeekendRecords.length}
                    </p>
                  </div>
                </div>

                {m3Msg && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                    {m3Msg}
                  </div>
                )}

                {isPortrait && portraitM3 ? (
                  <div className="absolute inset-0 z-20 flex flex-col bg-[#FAF9F6]">
                    <div className="shrink-0 flex items-center justify-between gap-2 border-b border-gray-200 bg-white px-3.5 py-2">
                      <button
                        type="button"
                        onClick={() => setPortraitM3Id(null)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#B54638]"
                      >
                        <ArrowLeft className="h-4 w-4 shrink-0" />
                        <span>Back to Teams</span>
                      </button>
                      <span className="truncate text-xs font-medium text-[#53565A]">
                        {formatCoupleName(portraitM3.displayName)}
                      </span>
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 py-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
                      <TeamHeartbeatEditor
                        key={portraitM3.id}
                        profile={portraitM3}
                        canEdit={canManagePillar2}
                        isSabbatical={
                          Boolean(sabbaticalIds[portraitM3.id]) ||
                          portraitM3.presentingTeamStatus === 'non_active'
                        }
                        upcomingWeekendLabel={upcomingWeekendLabel}
                        onSave={(patch, sabbatical) => {
                          updateCommunityProfile(portraitM3.id, patch);
                          setSabbaticalIds((prev) => ({ ...prev, [portraitM3.id]: sabbatical }));
                          notify(
                            setM3Msg,
                            `Updated presenter record for ${formatCoupleName(patch.displayName || portraitM3.displayName)}.`
                          );
                          setPortraitM3Id(null);
                        }}
                        onFlagRookie={() => {
                          if (!upcomingWeekend) return;
                          addRookieWeekendRecord({
                            presentingProfileId: portraitM3.id,
                            presentingCoupleName: formatCoupleName(portraitM3.displayName),
                            weekendId: upcomingWeekend.id,
                            weekendLabel: upcomingWeekendLabel,
                            venueName: upcomingWeekend.venueName || 'Villa Silvina',
                            talkSet: portraitM3.qualifiedTalkSets?.[0] ?? 'set_1',
                            presentationOrder: 1,
                            observingAdminCouple:
                              upcomingWeekend.adminCouple || 'Pillar 2 Coordinator',
                            workshopperCouple: 'Pillar 2 Workshopping Team',
                            evaluationStatus: 'assigned',
                            affirmationNotes:
                              'Flagged for Rookie Weekend accompaniment via Pillar 2 Team Heartbeat.',
                            presentedAt: upcomingWeekend.startDate,
                          });
                          notify(
                            setM3Msg,
                            `Flagged ${formatCoupleName(portraitM3.displayName)} for Rookie Weekend milestone (${upcomingWeekendLabel}).`
                          );
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-nowrap items-center gap-1.5">
                      <div className="relative min-w-0 flex-1">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                        <input
                          type="text"
                          value={m3Search}
                          onChange={(e) => setM3Search(e.target.value)}
                          placeholder="Search presenters..."
                          className="h-9 w-full min-w-0 rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                        />
                      </div>
                      {isPortrait ? (
                        <select
                          aria-label="Filter presenters"
                          value={m3Filter}
                          onChange={(e) => setM3Filter(e.target.value as typeof m3Filter)}
                          className="h-9 max-w-[100px] shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A]"
                        >
                          <option value="all">All</option>
                          <option value="couples">Couples</option>
                          <option value="priests">Priests</option>
                          <option value="sabbatical">Rest</option>
                        </select>
                      ) : (
                        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
                          {(
                            [
                              ['all', 'All'],
                              ['couples', 'Couples'],
                              ['priests', 'Priests'],
                              ['sabbatical', 'Sabbatical'],
                            ] as const
                          ).map(([k, label]) => (
                            <button
                              key={k}
                              type="button"
                              onClick={() => setM3Filter(k)}
                              className={`h-8 shrink-0 cursor-pointer rounded-full px-2.5 text-xs font-medium whitespace-nowrap ${
                                m3Filter === k
                                  ? 'bg-[#E06D5E] text-white'
                                  : 'border border-gray-200 bg-white text-[#53565A]'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      )}
                      {canManagePillar2 && (
                        <button
                          type="button"
                          onClick={() => setShowAddPresenter((v) => !v)}
                          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#E06D5E] px-2.5 sm:px-3 text-xs font-semibold text-white hover:bg-[#c85b4c]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{isPortrait ? 'Add' : 'Add Presenter'}</span>
                        </button>
                      )}
                    </div>

                    {showAddPresenter && canManagePillar2 && (
                      <form
                        onSubmit={handleAddPresenter}
                        className="grid grid-cols-1 sm:grid-cols-4 gap-2 rounded-xl border border-[#E06D5E]/35 bg-[#FFF5F3] p-3"
                      >
                        <input
                          type="text"
                          required
                          value={newPresName}
                          onChange={(e) => setNewPresName(e.target.value)}
                          placeholder="Couple (e.g. Mark & Grace) or Priest"
                          className="h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                        />
                        <input
                          type="text"
                          value={newPresParish}
                          onChange={(e) => setNewPresParish(e.target.value)}
                          placeholder="Home Parish"
                          className="h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                        />
                        <select
                          value={newPresType}
                          onChange={(e) =>
                            setNewPresType(e.target.value as 'couple' | 'clergy_religious')
                          }
                          className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-xs"
                        >
                          <option value="couple">Presenting Couple</option>
                          <option value="clergy_religious">Presenting Priest</option>
                        </select>
                        <button
                          type="submit"
                          className="h-9 cursor-pointer rounded-lg bg-[#E06D5E] px-3 text-xs font-semibold text-white"
                        >
                          Add to Roster
                        </button>
                      </form>
                    )}

                    <div className={isPortrait ? 'space-y-2' : 'grid grid-cols-12 gap-5 items-start'}>
                      <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                        {filteredTeams.length === 0 ? (
                          <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]">
                            No presenting teams match this filter.
                          </p>
                        ) : (
                          filteredTeams.slice(0, 40).map((p) => {
                            const isSab =
                              Boolean(sabbaticalIds[p.id]) ||
                              p.presentingTeamStatus === 'non_active';
                            const selected = !isPortrait && activeM3?.id === p.id;
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  if (isPortrait) setPortraitM3Id(p.id);
                                  else setSelectedM3Id(p.id);
                                }}
                                className={`w-full cursor-pointer rounded-xl border p-3 text-left transition-all ${
                                  selected
                                    ? 'border-[#E06D5E] bg-[#FFF5F3]'
                                    : 'border-gray-200 bg-white hover:border-[#E06D5E]/50'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-[#1A1C1E] break-words">
                                      {p.entityType === 'clergy_religious'
                                        ? p.displayName
                                        : formatCoupleName(p.displayName)}
                                    </p>
                                    <p className="text-[11px] text-[#53565A] truncate">
                                      {p.homeParish}
                                      {p.presentingSetCounts ? ` · ${p.presentingSetCounts}` : ''}
                                    </p>
                                  </div>
                                  <span
                                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                      isSab
                                        ? 'bg-amber-50 text-amber-800'
                                        : 'bg-emerald-50 text-emerald-800'
                                    }`}
                                  >
                                    {canManagePillar2 && <Edit3 className="h-2.5 w-2.5" />}
                                    {isSab ? 'Sabbatical' : 'Active'}
                                  </span>
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>

                      {!isPortrait && (
                        <div className="col-span-5 rounded-2xl border border-[#E06D5E]/30 bg-[#FFF5F3]/60 p-4">
                          {activeM3 ? (
                            <TeamHeartbeatEditor
                              key={activeM3.id}
                              profile={activeM3}
                              canEdit={canManagePillar2}
                              isSabbatical={
                                Boolean(sabbaticalIds[activeM3.id]) ||
                                activeM3.presentingTeamStatus === 'non_active'
                              }
                              upcomingWeekendLabel={upcomingWeekendLabel}
                              onSave={(patch, sabbatical) => {
                                updateCommunityProfile(activeM3.id, patch);
                                setSabbaticalIds((prev) => ({
                                  ...prev,
                                  [activeM3.id]: sabbatical,
                                }));
                                notify(
                                  setM3Msg,
                                  `Updated presenter record for ${formatCoupleName(patch.displayName || activeM3.displayName)}.`
                                );
                              }}
                              onFlagRookie={() => {
                                if (!upcomingWeekend) return;
                                addRookieWeekendRecord({
                                  presentingProfileId: activeM3.id,
                                  presentingCoupleName: formatCoupleName(activeM3.displayName),
                                  weekendId: upcomingWeekend.id,
                                  weekendLabel: upcomingWeekendLabel,
                                  venueName: upcomingWeekend.venueName || 'Villa Silvina',
                                  talkSet: activeM3.qualifiedTalkSets?.[0] ?? 'set_1',
                                  presentationOrder: 1,
                                  observingAdminCouple:
                                    upcomingWeekend.adminCouple || 'Pillar 2 Coordinator',
                                  workshopperCouple: 'Pillar 2 Workshopping Team',
                                  evaluationStatus: 'assigned',
                                  affirmationNotes:
                                    'Flagged for Rookie Weekend accompaniment via Pillar 2 Team Heartbeat.',
                                  presentedAt: upcomingWeekend.startDate,
                                });
                                notify(
                                  setM3Msg,
                                  `Flagged ${formatCoupleName(activeM3.displayName)} for Rookie Weekend milestone (${upcomingWeekendLabel}).`
                                );
                              }}
                            />
                          ) : (
                            <p className="text-xs text-[#53565A]">
                              Select a presenting couple or priest to update availability, talk sets, or renewal care notes.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </>
            )}

            {/* ================= MODAL 4: HEART OF THE WEEKEND (LIBRARY) ================= */}
            {modalKey === 'pillar2_heart_of_the_weekend' && (
              <>
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2 keep-cols">
                  <div className="min-w-0 rounded-xl border border-[#CB333B]/35 bg-[#FFF5F5] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#CB333B]">Outlines</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {libraryDocuments.length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-gray-200 bg-[#FAF9F6] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#53565A]">Sets 1–3</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {
                        libraryDocuments.filter(
                          (d) =>
                            d.targetSet === 'set_1' ||
                            d.targetSet === 'set_2' ||
                            d.targetSet === 'set_3'
                        ).length
                      }
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#007a82]">Clergy</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {libraryDocuments.filter((d) => d.targetSet === 'presenting_priest').length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-[#F0B323]/40 bg-[#FFFDF4] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#8C6400]">Edition</p>
                    <p className="truncate text-xs sm:text-sm font-semibold text-[#1A1C1E]">AO 2019</p>
                  </div>
                </div>

                {m4Msg && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                    {m4Msg}
                  </div>
                )}

                {isPortrait && portraitDoc ? (
                  <div className="absolute inset-0 z-20 flex flex-col bg-[#FAF9F6]">
                    <div className="shrink-0 flex items-center justify-between gap-2 border-b border-gray-200 bg-white px-3.5 py-2">
                      <button
                        type="button"
                        onClick={() => setPortraitDocId(null)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#CB333B]"
                      >
                        <ArrowLeft className="h-4 w-4 shrink-0" />
                        <span>Back to Library</span>
                      </button>
                      <span className="truncate text-xs font-medium text-[#53565A]">
                        {portraitDoc.title}
                      </span>
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 py-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
                      <LibraryOutlineEditor
                        key={portraitDoc.id}
                        doc={portraitDoc}
                        canEdit={canManagePillar2}
                        onSave={(patch) => {
                          updateLibraryDocument(portraitDoc.id, patch);
                          notify(setM4Msg, `Saved changes to "${patch.title || portraitDoc.title}".`);
                          setPortraitDocId(null);
                        }}
                        onDelete={() => {
                          deleteLibraryDocument(portraitDoc.id);
                          notify(setM4Msg, `Removed "${portraitDoc.title}" from library.`);
                          setPortraitDocId(null);
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-nowrap items-center gap-1.5">
                      <div className="relative min-w-0 flex-1">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                        <input
                          type="text"
                          value={m4Search}
                          onChange={(e) => setM4Search(e.target.value)}
                          placeholder="Search AO 2019 talks..."
                          className="h-9 w-full min-w-0 rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                        />
                      </div>
                      {isPortrait ? (
                        <select
                          aria-label="Filter outline set"
                          value={m4Tab}
                          onChange={(e) => setM4Tab(e.target.value as typeof m4Tab)}
                          className="h-9 max-w-[96px] shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A]"
                        >
                          <option value="all">All</option>
                          <option value="set_1">Set 1</option>
                          <option value="set_2">Set 2</option>
                          <option value="set_3">Set 3</option>
                          <option value="presenting_priest">Clergy</option>
                        </select>
                      ) : (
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
                              onClick={() => setM4Tab(k)}
                              className={`h-8 shrink-0 cursor-pointer rounded-full px-2.5 text-xs font-medium whitespace-nowrap ${
                                m4Tab === k
                                  ? 'bg-[#CB333B] text-white'
                                  : 'border border-gray-200 bg-white text-[#53565A]'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      )}
                      {canManagePillar2 && (
                        <button
                          type="button"
                          onClick={() => setShowAddDoc((v) => !v)}
                          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#CB333B] px-2.5 sm:px-3 text-xs font-semibold text-white hover:bg-[#B02A31]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{isPortrait ? 'Add' : 'Add Outline'}</span>
                        </button>
                      )}
                    </div>

                    {showAddDoc && canManagePillar2 && (
                      <form
                        onSubmit={handleAddOutline}
                        className="space-y-2 rounded-xl border border-[#CB333B]/35 bg-[#FFF5F5] p-3"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            required
                            value={newDocTitle}
                            onChange={(e) => setNewDocTitle(e.target.value)}
                            placeholder="Outline title (e.g. Talk 5 — Loving & Trusting)"
                            className="h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                          />
                          <select
                            value={newDocSet}
                            onChange={(e) => setNewDocSet(e.target.value as WeekendTalkSet)}
                            className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-xs"
                          >
                            <option value="set_1">Set 1</option>
                            <option value="set_2">Set 2</option>
                            <option value="set_3">Set 3</option>
                            <option value="presenting_priest">Clergy Presentations</option>
                            <option value="all">Workshopper Rubric / All</option>
                          </select>
                          <input
                            type="url"
                            value={newDocUrl}
                            onChange={(e) => setNewDocUrl(e.target.value)}
                            placeholder="Google Doc / PDF URL"
                            className="h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={newDocDesc}
                            onChange={(e) => setNewDocDesc(e.target.value)}
                            placeholder="Timing & AO 2019 fidelity notes…"
                            className="h-9 flex-1 rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                          />
                          <button
                            type="submit"
                            className="h-9 shrink-0 cursor-pointer rounded-lg bg-[#CB333B] px-4 text-xs font-semibold text-white"
                          >
                            Save Outline
                          </button>
                        </div>
                      </form>
                    )}

                    <div className={isPortrait ? 'space-y-2' : 'grid grid-cols-12 gap-5 items-start'}>
                      <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                        {filteredDocs.length === 0 ? (
                          <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]">
                            No AO 2019 outlines match this filter.
                          </p>
                        ) : (
                          filteredDocs.map((d) => {
                            const selected = !isPortrait && activeDoc?.id === d.id;
                            return (
                              <button
                                key={d.id}
                                type="button"
                                onClick={() => {
                                  if (isPortrait) setPortraitDocId(d.id);
                                  else setSelectedDocId(d.id);
                                }}
                                className={`w-full cursor-pointer rounded-xl border p-3 text-left transition-all ${
                                  selected
                                    ? 'border-[#CB333B] bg-[#FFF5F5]'
                                    : 'border-gray-200 bg-white hover:border-[#CB333B]/50'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-[#1A1C1E] break-words">
                                      {d.title}
                                    </p>
                                    <p className="text-[11px] text-[#53565A] line-clamp-2">
                                      {d.description}
                                    </p>
                                  </div>
                                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#CB333B]/30 bg-white px-2 py-0.5 text-[10px] font-semibold uppercase text-[#CB333B]">
                                    {canManagePillar2 && <Edit3 className="h-2.5 w-2.5" />}
                                    {d.targetSet.replace(/_/g, ' ')}
                                  </span>
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>

                      {!isPortrait && (
                        <div className="col-span-5 rounded-2xl border border-[#CB333B]/30 bg-[#FFF5F5]/60 p-4">
                          {activeDoc ? (
                            <LibraryOutlineEditor
                              key={activeDoc.id}
                              doc={activeDoc}
                              canEdit={canManagePillar2}
                              onSave={(patch) => {
                                updateLibraryDocument(activeDoc.id, patch);
                                notify(
                                  setM4Msg,
                                  `Saved changes to "${patch.title || activeDoc.title}".`
                                );
                              }}
                              onDelete={() => {
                                deleteLibraryDocument(activeDoc.id);
                                notify(setM4Msg, `Removed "${activeDoc.title}" from library.`);
                              }}
                            />
                          ) : (
                            <p className="text-xs text-[#53565A]">
                              Select an AO 2019 outline to inspect timing notes, open the official document, or edit links.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </>
            )}
          </div>

          {/* Sticky Action Footer (Balanced Single Row + Safe Bottom Inset) */}
          <div className="shrink-0 border-t border-gray-100 bg-[#FAF9F6] px-3.5 py-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-2.5">
            <div className="grid grid-cols-2 gap-1.5 keep-cols sm:flex sm:items-center sm:justify-between sm:gap-2">
              <Link
                href="/teams"
                onClick={onClose}
                className="inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-semibold text-[#53565A] hover:border-[#00A3AD]"
              >
                <span className="truncate">Pillar 2 Hub</span>
              </Link>
              <Link
                href="/library"
                onClick={onClose}
                className="inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl bg-[#CB333B] px-2.5 sm:px-4 text-[11px] sm:text-xs font-semibold text-white hover:bg-[#B02A31]"
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">AO 2019 Library</span>
              </Link>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
