'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ArrowLeft,
  Calendar,
  Camera,
  Check,
  Edit3,
  FileSpreadsheet,
  Heart,
  HeartHandshake,
  Lock,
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
  CommunityEvent,
  CommunityProfile,
  EventPhotoCategory,
  EventType,
  LoveCircle,
  MemberStatus,
  OnboardingStage,
  PastoralCareAlert,
  PostWeekendBridgingRecord,
} from '@/types/communio';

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

const P3_META: Record<
  Pillar3ModalKey,
  { title: string; badge: string; subtitle: string; accentText: string }
> = {
  pillar3_sharing_the_light: {
    title: 'sharing the light',
    badge: 'Pillar 3 · Calm Teal Love Circles',
    subtitle: 'Love Circles & Enrichment • Parish Clusters, Baby DJ & LCDJ Themes',
    accentText: 'text-[#007a82]',
  },
  pillar3_kindling_the_flame: {
    title: 'kindling the flame',
    badge: 'Pillar 3 · Joyful Gold Bridging',
    subtitle: '4th-Night & Bridging • New Graduate Accompaniment & Circle Placement',
    accentText: 'text-[#8C6400]',
  },
  pillar3_warmth_of_community: {
    title: 'warmth of community',
    badge: 'Pillar 3 · Coral-Rose Fellowship',
    subtitle: 'Pastoral Care & Fellowship • Prayer Alerts, Visits & Gatherings',
    accentText: 'text-[#B54638]',
  },
  pillar3_living_memory: {
    title: 'living memory',
    badge: 'Pillar 3 · Passionate Red Directory',
    subtitle: 'Master Directory & Photo Albums • Couples, Clergy & Shared Memories',
    accentText: 'text-[#CB333B]',
  },
};

const BRIDGING_STAGE_LABELS: Record<OnboardingStage, string> = {
  sunday_night_grad: 'Sunday Grad',
  reunion_attended: '4th-Night Done',
  love_circle_assigned: 'Circle Assigned',
  active_dialoguing: 'Active Dialoguing',
};

// ================= EDITOR 1: SHARING THE LIGHT (LOVE CIRCLE) =================
interface LoveCircleEditorProps {
  circle: LoveCircle;
  canEdit: boolean;
  onSave: (patch: Partial<Omit<LoveCircle, 'id'>>) => void;
  onBack?: () => void;
}

function LoveCircleEditor({ circle, canEdit, onSave, onBack }: LoveCircleEditorProps) {
  const [name, setName] = useState(circle.name);
  const [leaderCouple, setLeaderCouple] = useState(circle.leaderCouple);
  const [parishCluster, setParishCluster] = useState(circle.parishCluster);
  const [meetingCadence, setMeetingCadence] = useState(circle.meetingCadence);
  const [nextGatheringDate, setNextGatheringDate] = useState(circle.nextGatheringDate || '');
  const [currentLcdjTopic, setCurrentLcdjTopic] = useState(circle.currentLcdjTopic || '');
  const [isBabyDj, setIsBabyDj] = useState(Boolean(circle.isBabyDialogueJourney));
  const [companionCouple, setCompanionCouple] = useState(circle.companionCouple || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !name.trim()) return;
    onSave({
      name: name.trim(),
      leaderCouple: formatCoupleName(leaderCouple.trim() || circle.leaderCouple),
      parishCluster: parishCluster.trim() || 'Diocese of Parañaque',
      meetingCadence: meetingCadence.trim() || 'Monthly · 2nd Saturday',
      nextGatheringDate: nextGatheringDate.trim() || undefined,
      currentLcdjTopic: currentLcdjTopic.trim() || 'Deepening Couple Dialogue',
      isBabyDialogueJourney: isBabyDj,
      companionCouple: companionCouple.trim()
        ? formatCoupleName(companionCouple.trim())
        : undefined,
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
          Back to Love Circles
        </button>
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#007a82]">
            {canEdit ? 'Pillar 3 Admin · Love Circle Editor' : 'Love Circle Details (Read-Only)'}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-[#1A1C1E] break-words">{name}</p>
        </div>
        {isBabyDj && (
          <span className="shrink-0 rounded-full bg-[#FFFDF4] border border-[#F0B323]/45 px-2 py-0.5 text-[10px] font-semibold text-[#8C6400]">
            Baby DJ
          </span>
        )}
      </div>

      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">Love Circle Name</label>
        <input
          type="text"
          disabled={!canEdit}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-50"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">Lead Couple</label>
          <input
            type="text"
            disabled={!canEdit}
            value={leaderCouple}
            onChange={(e) => setLeaderCouple(e.target.value)}
            placeholder="e.g. Tony ❤️ Marites"
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-50"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">Parish Cluster</label>
          <input
            type="text"
            disabled={!canEdit}
            value={parishCluster}
            onChange={(e) => setParishCluster(e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-50"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">Meeting Cadence</label>
          <input
            type="text"
            disabled={!canEdit}
            value={meetingCadence}
            onChange={(e) => setMeetingCadence(e.target.value)}
            placeholder="Monthly · 2nd Sat"
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-50"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">Next Gathering</label>
          <input
            type="date"
            disabled={!canEdit}
            value={nextGatheringDate}
            onChange={(e) => setNextGatheringDate(e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-50"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">
          Monthly LCDJ / Enrichment Theme
        </label>
        <input
          type="text"
          disabled={!canEdit}
          value={currentLcdjTopic}
          onChange={(e) => setCurrentLcdjTopic(e.target.value)}
          className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-50"
        />
      </div>

      <div className="space-y-2 rounded-xl border border-gray-200 bg-white p-2.5">
        <label className="flex cursor-pointer items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#1A1C1E]">
            Baby Dialogue Journey (Baby DJ) Circle
          </span>
          <input
            type="checkbox"
            disabled={!canEdit}
            checked={isBabyDj}
            onChange={(e) => setIsBabyDj(e.target.checked)}
            className="h-4 w-4 accent-[#00A3AD]"
          />
        </label>
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">
            Companion Couple (Mentoring Pair)
          </label>
          <input
            type="text"
            disabled={!canEdit}
            value={companionCouple}
            onChange={(e) => setCompanionCouple(e.target.value)}
            placeholder="e.g. Jay ❤️ Ana"
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-50"
          />
        </div>
      </div>

      {canEdit && (
        <button
          type="submit"
          className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#00A3AD] px-3.5 text-xs font-semibold text-white hover:bg-[#00868e]"
        >
          <Check className="h-4 w-4" />
          Save Love Circle
        </button>
      )}
    </form>
  );
}

// ================= EDITOR 2: KINDLING THE FLAME (BRIDGING) =================
interface BridgingEditorProps {
  record: PostWeekendBridgingRecord;
  loveCircles: LoveCircle[];
  canEdit: boolean;
  onSave: (patch: Omit<PostWeekendBridgingRecord, 'id' | 'updatedAt'> & { id: string }) => void;
  onBack?: () => void;
}

function BridgingEditor({ record, loveCircles, canEdit, onSave, onBack }: BridgingEditorProps) {
  const [currentStage, setCurrentStage] = useState<OnboardingStage>(record.currentStage);
  const [reunionDate, setReunionDate] = useState(record.reunionDate || '');
  const [reunionAttended, setReunionAttended] = useState(Boolean(record.reunionAttended));
  const [assignedLoveCircleId, setAssignedLoveCircleId] = useState(
    record.assignedLoveCircleId || ''
  );
  const [isBabyDj, setIsBabyDj] = useState(Boolean(record.isBabyDj));
  const [companionBuddy, setCompanionBuddy] = useState(record.dialogueJourneyBatch || '');
  const [notes, setNotes] = useState(record.notes || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    onSave({
      id: record.id,
      profileId: record.profileId,
      coupleDisplayName: formatCoupleName(record.coupleDisplayName),
      weekendId: record.weekendId,
      weekendLabel: record.weekendLabel,
      homeParish: record.homeParish,
      currentStage,
      reunionDate: reunionDate.trim() || undefined,
      reunionAttended,
      assignedLoveCircleId: assignedLoveCircleId || undefined,
      dialogueJourneyBatch: companionBuddy.trim()
        ? formatCoupleName(companionBuddy.trim())
        : undefined,
      isBabyDj,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#53565A] hover:border-[#F0B323]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Bridging Graduates
        </button>
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8C6400]">
            {canEdit ? 'Pillar 3 Admin · Bridging Accompaniment' : 'Graduate Bridging Status'}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-[#1A1C1E] break-words">
            {formatCoupleName(record.coupleDisplayName)}
          </p>
          <p className="text-[11px] text-[#53565A]">
            {record.weekendLabel} · {record.homeParish}
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-[#F0B323]/45 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#8C6400]">
          {BRIDGING_STAGE_LABELS[currentStage]}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">Bridging Stage</label>
          <select
            disabled={!canEdit}
            value={currentStage}
            onChange={(e) => setCurrentStage(e.target.value as OnboardingStage)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-50"
          >
            <option value="sunday_night_grad">Sunday Grad</option>
            <option value="reunion_attended">4th-Night Reunion Attended</option>
            <option value="love_circle_assigned">Love Circle Assigned</option>
            <option value="active_dialoguing">Active Dialoguing Couple</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">
            4th-Night Reunion Date
          </label>
          <input
            type="date"
            disabled={!canEdit}
            value={reunionDate}
            onChange={(e) => setReunionDate(e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-50"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">
          Assigned Parish Love Circle
        </label>
        <select
          disabled={!canEdit}
          value={assignedLoveCircleId}
          onChange={(e) => {
            setAssignedLoveCircleId(e.target.value);
            if (e.target.value && currentStage === 'sunday_night_grad') {
              setCurrentStage('love_circle_assigned');
            }
          }}
          className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-50"
        >
          <option value="">— Pending Love Circle Placement —</option>
          {loveCircles.map((lc) => (
            <option key={lc.id} value={lc.id}>
              {lc.name} ({lc.parishCluster})
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">
          Companion / Buddy Couple
        </label>
        <input
          type="text"
          disabled={!canEdit}
          value={companionBuddy}
          onChange={(e) => setCompanionBuddy(e.target.value)}
          placeholder="e.g. Carlo ❤️ Bea (Accompaniment Buddy)"
          className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-50"
        />
      </div>

      <div className="space-y-1.5 rounded-xl border border-gray-200 bg-white p-2.5 text-xs">
        <label className="flex cursor-pointer items-center justify-between gap-2">
          <span className="font-medium text-[#1A1C1E]">Attended 4th-Night Reunion</span>
          <input
            type="checkbox"
            disabled={!canEdit}
            checked={reunionAttended}
            onChange={(e) => {
              setReunionAttended(e.target.checked);
              if (e.target.checked && currentStage === 'sunday_night_grad') {
                setCurrentStage('reunion_attended');
              }
            }}
            className="h-4 w-4 accent-[#F0B323]"
          />
        </label>
        <label className="flex cursor-pointer items-center justify-between gap-2">
          <span className="font-medium text-[#1A1C1E]">Enrolled in Baby DJ Track</span>
          <input
            type="checkbox"
            disabled={!canEdit}
            checked={isBabyDj}
            onChange={(e) => setIsBabyDj(e.target.checked)}
            className="h-4 w-4 accent-[#F0B323]"
          />
        </label>
      </div>

      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">
          Accompaniment &amp; Follow-Up Notes
        </label>
        <textarea
          rows={2}
          disabled={!canEdit}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="4th-Night invite confirmed, preferred Love Circle day…"
          className="w-full rounded-lg border border-gray-200 bg-white p-2 text-xs disabled:bg-gray-50"
        />
      </div>

      {canEdit && (
        <button
          type="submit"
          className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#F0B323] px-3.5 text-xs font-semibold text-slate-900 hover:bg-[#dca21a]"
        >
          <Check className="h-4 w-4" />
          Save Bridging Record
        </button>
      )}
    </form>
  );
}

// ================= EDITOR 3A: PASTORAL CARE ALERT =================
interface PastoralAlertEditorProps {
  alert: PastoralCareAlert;
  canEdit: boolean;
  onSave: (patch: Partial<Omit<PastoralCareAlert, 'id' | 'createdAt'>>) => void;
  onBack?: () => void;
}

function PastoralAlertEditor({ alert, canEdit, onSave, onBack }: PastoralAlertEditorProps) {
  const [alertType, setAlertType] = useState<PastoralCareAlert['alertType']>(alert.alertType);
  const [message, setMessage] = useState(alert.message);
  const [visitNotes, setVisitNotes] = useState(alert.visitNotes || '');
  const [isResolved, setIsResolved] = useState(alert.isResolved);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    onSave({
      alertType,
      message: message.trim() || alert.message,
      visitNotes: visitNotes.trim() || undefined,
      isResolved,
    });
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
          Back to Pastoral Care
        </button>
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#B54638]">
            {canEdit ? 'Pillar 3 Admin · Pastoral Care & Visit Log' : 'Pastoral Care Alert'}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-[#1A1C1E] break-words">
            {formatCoupleName(alert.coupleDisplayName)}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
            isResolved ? 'bg-emerald-50 text-emerald-800' : 'bg-[#FFF5F3] text-[#B54638]'
          }`}
        >
          {isResolved ? 'Resolved' : 'Active Care'}
        </span>
      </div>

      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">Care Category</label>
        <select
          disabled={!canEdit}
          value={alertType}
          onChange={(e) => setAlertType(e.target.value as PastoralCareAlert['alertType'])}
          className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-50"
        >
          <option value="pastoral_followup">Prayer / Hospital / Home Care</option>
          <option value="bereavement">Bereavement / Memorial Accompaniment</option>
          <option value="anniversary_remembrance">Anniversary Remembrance</option>
        </select>
      </div>

      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">
          Prayer &amp; Care Notice (RA 10173 Consent Verified)
        </label>
        <textarea
          rows={2}
          disabled={!canEdit}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full rounded-lg border border-gray-200 bg-white p-2 text-xs disabled:bg-gray-50"
        />
      </div>

      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">
          Hospital / Home Visit &amp; Meal Train Log
        </label>
        <textarea
          rows={3}
          disabled={!canEdit}
          value={visitNotes}
          onChange={(e) => setVisitNotes(e.target.value)}
          placeholder="Log pastoral visits, Mass intentions, priest anointing, or Love Circle outreach…"
          className="w-full rounded-lg border border-gray-200 bg-white p-2 text-xs disabled:bg-gray-50"
        />
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white p-2.5 text-xs">
        <span className="font-medium text-[#1A1C1E]">Mark Care Alert Resolved</span>
        <input
          type="checkbox"
          disabled={!canEdit}
          checked={isResolved}
          onChange={(e) => setIsResolved(e.target.checked)}
          className="h-4 w-4 accent-[#E06D5E]"
        />
      </label>

      {canEdit && (
        <button
          type="submit"
          className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#E06D5E] px-3.5 text-xs font-semibold text-white hover:bg-[#c85b4c]"
        >
          <Check className="h-4 w-4" />
          Save Care Update
        </button>
      )}
    </form>
  );
}

// ================= EDITOR 3B: COMMUNITY GATHERING =================
interface CommunityEventEditorProps {
  event: CommunityEvent;
  canEdit: boolean;
  onSave: (patch: Partial<Omit<CommunityEvent, 'id'>>) => void;
  onDelete: () => void;
  onBack?: () => void;
}

function CommunityEventEditor({
  event,
  canEdit,
  onSave,
  onDelete,
  onBack,
}: CommunityEventEditorProps) {
  const [title, setTitle] = useState(event.title);
  const [eventType, setEventType] = useState<EventType>(event.eventType);
  const [dateStr, setDateStr] = useState((event.startDatetime || '').slice(0, 10));
  const [venueName, setVenueName] = useState(event.venueName || '');
  const [description, setDescription] = useState(event.description || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !title.trim()) return;
    const baseDate = dateStr || new Date().toISOString().slice(0, 10);
    onSave({
      title: title.trim(),
      eventType,
      startDatetime: `${baseDate}T09:00:00`,
      endDatetime: `${baseDate}T12:00:00`,
      venueName: venueName.trim() || 'Diocese of Parañaque',
      description: description.trim() || undefined,
    });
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
          Back to Gatherings
        </button>
      )}

      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#B54638]">
        {canEdit ? 'Pillar 3 Admin · Edit Community Gathering' : 'Community Gathering Details'}
      </p>

      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">Event Title</label>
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
          <label className="block text-[11px] font-semibold text-[#53565A]">Category</label>
          <select
            disabled={!canEdit}
            value={eventType}
            onChange={(e) => setEventType(e.target.value as EventType)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-50"
          >
            <option value="enrichment_session">Enrichment / Recollection</option>
            <option value="anniversary">Anniversary Celebration</option>
            <option value="family_day">Community Family Day</option>
            <option value="world_marriage_day">World Marriage Day</option>
            <option value="world_priest_day">World Priest Day</option>
            <option value="other">Fellowship Gathering</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">Date</label>
          <input
            type="date"
            disabled={!canEdit}
            value={dateStr}
            onChange={(e) => setDateStr(e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-50"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">Venue / Parish</label>
        <input
          type="text"
          disabled={!canEdit}
          value={venueName}
          onChange={(e) => setVenueName(e.target.value)}
          className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-50"
        />
      </div>

      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">Details &amp; Notes</label>
        <textarea
          rows={2}
          disabled={!canEdit}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-lg border border-gray-200 bg-white p-2 text-xs disabled:bg-gray-50"
        />
      </div>

      {canEdit && (
        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#E06D5E] px-3.5 text-xs font-semibold text-white hover:bg-[#c85b4c]"
          >
            <Check className="h-4 w-4" />
            Save Gathering
          </button>
          <button
            type="button"
            onClick={onDelete}
            title="Delete gathering"
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-red-200 bg-white px-3 text-xs font-semibold text-[#CB333B] hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )}
    </form>
  );
}

// ================= EDITOR 4: LIVING MEMORY (DIRECTORY PROFILE) =================
interface DirectoryProfileEditorProps {
  profile: CommunityProfile;
  loveCircles: LoveCircle[];
  canEdit: boolean;
  onSave: (patch: Partial<Omit<CommunityProfile, 'id'>>) => void;
  onBack?: () => void;
}

function DirectoryProfileEditor({
  profile,
  loveCircles,
  canEdit,
  onSave,
  onBack,
}: DirectoryProfileEditorProps) {
  const isClergy = profile.entityType === 'clergy_religious';
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [homeParish, setHomeParish] = useState(profile.homeParish || '');
  const [memberStatus, setMemberStatus] = useState<MemberStatus>(profile.memberStatus);
  const [loveCircleId, setLoveCircleId] = useState(profile.loveCircleId || '');
  const [phone, setPhone] = useState(
    isClergy ? profile.clergyPhone || '' : profile.husbandPhone || profile.wifePhone || ''
  );
  const [email, setEmail] = useState(
    isClergy ? profile.clergyEmail || '' : profile.husbandEmail || profile.wifeEmail || ''
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !displayName.trim()) return;
    onSave({
      displayName: isClergy ? displayName.trim() : formatCoupleName(displayName.trim()),
      homeParish: homeParish.trim() || 'Diocese of Parañaque',
      memberStatus,
      loveCircleId: loveCircleId || undefined,
      ...(isClergy
        ? { clergyPhone: phone.trim() || undefined, clergyEmail: email.trim() || undefined }
        : { husbandPhone: phone.trim() || undefined, husbandEmail: email.trim() || undefined }),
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
          Back to Master Directory
        </button>
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#CB333B]">
            {canEdit ? 'Pillar 3 Admin · Directory Editor' : 'Directory Record (RA 10173 Protected)'}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-[#1A1C1E] break-words">
            {isClergy ? displayName : formatCoupleName(displayName)}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-white border border-gray-200 px-2 py-0.5 text-[10px] font-semibold capitalize text-[#53565A]">
          {memberStatus}
        </span>
      </div>

      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">
          {isClergy ? 'Priest / Religious Name' : 'Couple Display Name'}
        </label>
        <input
          type="text"
          disabled={!canEdit}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-50"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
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
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#53565A]">Member Status</label>
          <select
            disabled={!canEdit}
            value={memberStatus}
            onChange={(e) => setMemberStatus(e.target.value as MemberStatus)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-50"
          >
            <option value="encountered">Encountered</option>
            <option value="active">Active Member</option>
            <option value="presenter">Presenting Team</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-[#53565A]">Parish Love Circle</label>
        <select
          disabled={!canEdit}
          value={loveCircleId}
          onChange={(e) => setLoveCircleId(e.target.value)}
          className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-50"
        >
          <option value="">— Unassigned —</option>
          {loveCircles.map((lc) => (
            <option key={lc.id} value={lc.id}>
              {lc.name}
            </option>
          ))}
        </select>
      </div>

      {canEdit ? (
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-gray-200 bg-white p-2.5">
          <div className="space-y-1">
            <label className="block text-[10px] font-semibold text-[#53565A]">
              Contact Phone (Admin Only)
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="09XX XXX XXXX"
              className="h-8 w-full rounded-lg border border-gray-200 px-2 text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[10px] font-semibold text-[#53565A]">
              Email (Admin Only)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="couple@example.com"
              className="h-8 w-full rounded-lg border border-gray-200 px-2 text-xs"
            />
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-900">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          <span>Phone &amp; email details are masked under R.A. 10173 for non-admin views.</span>
        </div>
      )}

      {canEdit && (
        <button
          type="submit"
          className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#CB333B] px-3.5 text-xs font-semibold text-white hover:bg-[#B02A31]"
        >
          <Check className="h-4 w-4" />
          Save Directory Record
        </button>
      )}
    </form>
  );
}

// ================= MAIN PILLAR 3 MODALS COMPONENT =================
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
  const authEmail = useCommunioStore((s) => s.authEmail);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const addLoveCircle = useCommunioStore((s) => s.addLoveCircle);
  const updateLoveCircle = useCommunioStore((s) => s.updateLoveCircle);
  const postWeekendBridging = useCommunioStore((s) => s.postWeekendBridging);
  const upsertPostWeekendBridging = useCommunioStore((s) => s.upsertPostWeekendBridging);
  const candidates = useCommunioStore((s) => s.candidates);
  const weekends = useCommunioStore((s) => s.weekends);
  const graduateCandidateToDirectory = useCommunioStore((s) => s.graduateCandidateToDirectory);
  const pastoralCareAlerts = useCommunioStore((s) => s.pastoralCareAlerts);
  const addPastoralCareAlert = useCommunioStore((s) => s.addPastoralCareAlert);
  const updatePastoralCareAlert = useCommunioStore((s) => s.updatePastoralCareAlert);
  const communityEvents = useCommunioStore((s) => s.communityEvents);
  const addCommunityEvent = useCommunioStore((s) => s.addCommunityEvent);
  const updateCommunityEvent = useCommunioStore((s) => s.updateCommunityEvent);
  const deleteCommunityEvent = useCommunioStore((s) => s.deleteCommunityEvent);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const addCommunityProfile = useCommunioStore((s) => s.addCommunityProfile);
  const updateCommunityProfile = useCommunioStore((s) => s.updateCommunityProfile);
  const eventPhotos = useCommunioStore((s) => s.eventPhotos);
  const addEventPhoto = useCommunioStore((s) => s.addEventPhoto);
  const deleteEventPhoto = useCommunioStore((s) => s.deleteEventPhoto);

  // Pillar 3 Owning Role + ZET Super-Admin
  const canManagePillar3 =
    activeRole === 'pillar_community' ||
    activeRole === 'zet_couple' ||
    activeRole === 'zet_priest';

  // Modal 1: Sharing the Light state
  const [lcSearch, setLcSearch] = useState('');
  const [lcFilter, setLcFilter] = useState<'all' | 'baby_dj'>('all');
  const [selectedCircleId, setSelectedCircleId] = useState<string | null>(null);
  const [portraitCircleId, setPortraitCircleId] = useState<string | null>(null);
  const [showNewCircle, setShowNewCircle] = useState(false);
  const [newCircleName, setNewCircleName] = useState('');
  const [newCircleLead, setNewCircleLead] = useState('');
  const [newCircleParish, setNewCircleParish] = useState('');
  const [m1Msg, setM1Msg] = useState<string | null>(null);

  // Modal 2: Kindling the Flame state
  const [brSearch, setBrSearch] = useState('');
  const [brFilter, setBrFilter] = useState<'all' | 'pending_circle' | 'fourth_night'>('all');
  const [selectedBrId, setSelectedBrId] = useState<string | null>(null);
  const [portraitBrId, setPortraitBrId] = useState<string | null>(null);
  const [m2Msg, setM2Msg] = useState<string | null>(null);

  // Modal 3: Warmth of Community state
  const [careSearch, setCareSearch] = useState('');
  const [careFilter, setCareFilter] = useState<'all' | 'alerts' | 'events'>('all');
  const [selectedCareItem, setSelectedCareItem] = useState<{
    kind: 'alert' | 'event';
    id: string;
  } | null>(null);
  const [portraitCareItem, setPortraitCareItem] = useState<{
    kind: 'alert' | 'event';
    id: string;
  } | null>(null);
  const [showPostAlert, setShowPostAlert] = useState(false);
  const [alertCouple, setAlertCouple] = useState('');
  const [alertParish, setAlertParish] = useState('');
  const [alertType, setAlertType] = useState<PastoralCareAlert['alertType']>('pastoral_followup');
  const [alertMessage, setAlertMessage] = useState('');
  const [alertConsent, setAlertConsent] = useState(true);
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [evtTitle, setEvtTitle] = useState('');
  const [evtType, setEvtType] = useState<EventType>('enrichment_session');
  const [evtDate, setEvtDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [evtVenue, setEvtVenue] = useState('');
  const [m3Msg, setM3Msg] = useState<string | null>(null);

  // Modal 4: Living Memory state
  const [dirSearch, setDirSearch] = useState('');
  const [dirTab, setDirTab] = useState<'couples' | 'clergy' | 'photos'>('couples');
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [portraitProfileId, setPortraitProfileId] = useState<string | null>(null);
  const [showAddProfile, setShowAddProfile] = useState(false);
  const [newProfName, setNewProfName] = useState('');
  const [newProfParish, setNewProfParish] = useState('');
  const [newProfType, setNewProfType] = useState<'couple' | 'clergy_religious'>('couple');
  const [showAddAlbum, setShowAddAlbum] = useState(false);
  const [albumLabel, setAlbumLabel] = useState('');
  const [albumCategory, setAlbumCategory] = useState<EventPhotoCategory>('community');
  const [albumDate, setAlbumDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [albumCaption, setAlbumCaption] = useState('');
  const [sheetsSyncing, setSheetsSyncing] = useState(false);
  const [m4Msg, setM4Msg] = useState<string | null>(null);

  if (!modalKey) return null;

  const meta = P3_META[modalKey];
  const notify = (setter: (v: string | null) => void, msg: string) => {
    setter(msg);
    window.setTimeout(() => setter(null), 3500);
  };

  // Modal 1 lists
  const filteredCircles = loveCircles.filter((lc) => {
    const q = lcSearch.trim().toLowerCase();
    if (
      q &&
      !lc.name.toLowerCase().includes(q) &&
      !lc.parishCluster.toLowerCase().includes(q) &&
      !lc.leaderCouple.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (lcFilter === 'baby_dj') return Boolean(lc.isBabyDialogueJourney);
    return true;
  });
  const activeCircle =
    loveCircles.find((lc) => lc.id === selectedCircleId) ?? filteredCircles[0] ?? null;
  const portraitCircle = portraitCircleId
    ? loveCircles.find((lc) => lc.id === portraitCircleId) ?? null
    : null;

  // Modal 2 lists & unbridged Pillar 1 candidates
  const unbridgedCandidates = candidates.filter((c) => !c.graduatedToDirectory);
  const filteredBridging = postWeekendBridging.filter((b) => {
    const q = brSearch.trim().toLowerCase();
    if (
      q &&
      !b.coupleDisplayName.toLowerCase().includes(q) &&
      !b.homeParish.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (brFilter === 'pending_circle') return !b.assignedLoveCircleId;
    if (brFilter === 'fourth_night') return b.reunionAttended;
    return true;
  });
  const activeBr =
    postWeekendBridging.find((b) => b.id === selectedBrId) ?? filteredBridging[0] ?? null;
  const portraitBr = portraitBrId
    ? postWeekendBridging.find((b) => b.id === portraitBrId) ?? null
    : null;

  // Modal 3 lists
  const activeAlerts = pastoralCareAlerts.filter((a) => {
    const q = careSearch.trim().toLowerCase();
    if (
      q &&
      !a.coupleDisplayName.toLowerCase().includes(q) &&
      !a.message.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });
  const filteredEvents = communityEvents.filter((ev) => {
    const q = careSearch.trim().toLowerCase();
    if (
      q &&
      !ev.title.toLowerCase().includes(q) &&
      !(ev.venueName || '').toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const resolvedSelectedCare =
    selectedCareItem ??
    (activeAlerts[0]
      ? { kind: 'alert' as const, id: activeAlerts[0].id }
      : filteredEvents[0]
        ? { kind: 'event' as const, id: filteredEvents[0].id }
        : null);

  // Modal 4 lists
  const couplesProfiles = communityProfiles.filter((p) => p.entityType === 'couple');
  const clergyProfiles = communityProfiles.filter((p) => p.entityType === 'clergy_religious');
  const filteredDirProfiles = (dirTab === 'clergy' ? clergyProfiles : couplesProfiles).filter(
    (p) => {
      const q = dirSearch.trim().toLowerCase();
      if (!q) return true;
      return (
        p.displayName.toLowerCase().includes(q) ||
        (p.homeParish || '').toLowerCase().includes(q)
      );
    }
  );
  const activeProfile =
    communityProfiles.find((p) => p.id === selectedProfileId) ??
    filteredDirProfiles[0] ??
    null;
  const portraitProfile = portraitProfileId
    ? communityProfiles.find((p) => p.id === portraitProfileId) ?? null
    : null;

  // Action handlers
  const handleCreateCircle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManagePillar3 || !newCircleName.trim()) return;
    addLoveCircle({
      name: newCircleName.trim(),
      leaderCouple: formatCoupleName(newCircleLead.trim() || 'Lead Couple'),
      parishCluster: newCircleParish.trim() || 'Diocese of Parañaque',
      meetingCadence: 'Monthly · 2nd Saturday',
      currentLcdjTopic: 'Listening & Dialogue in Everyday Marriage',
      memberCount: 1,
      isBabyDialogueJourney: false,
    });
    setNewCircleName('');
    setNewCircleLead('');
    setNewCircleParish('');
    setShowNewCircle(false);
    notify(setM1Msg, 'Created new parish Love Circle.');
  };

  const handleReceivePillar1Graduates = () => {
    if (!canManagePillar3 || unbridgedCandidates.length === 0) return;
    const defaultCircleId = loveCircles[0]?.id ?? 'lc-default';
    let imported = 0;
    for (const c of unbridgedCandidates) {
      const wk = weekends.find((w) => w.id === c.weekendId);
      const label = wk ? formatWeekendName(wk.startDate) : 'Recent Weekend';
      const displayName =
        c.applicantType === 'priest' || c.applicantType === 'religious'
          ? c.husbandName
          : formatCoupleName(c.husbandName, c.wifeName);
      upsertPostWeekendBridging({
        coupleDisplayName: displayName,
        weekendId: c.weekendId,
        weekendLabel: label,
        homeParish: c.homeParish || 'Diocese of Parañaque',
        currentStage: 'sunday_night_grad',
        reunionAttended: false,
        isBabyDj: true,
        notes: 'Received from Pillar 1 Weekend roster for 4th-Night & Bridging.',
      });
      graduateCandidateToDirectory(c.id, defaultCircleId);
      imported++;
    }
    notify(
      setM2Msg,
      `Received ${imported} graduated couple(s) from Pillar 1 into Kindling the Flame.`
    );
  };

  const handlePostCareAlert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManagePillar3 || !alertCouple.trim() || !alertMessage.trim() || !alertConsent) return;
    addPastoralCareAlert({
      profileId: `manual-${Date.now()}`,
      coupleDisplayName: formatCoupleName(alertCouple.trim()),
      homeParish: alertParish.trim() || 'Diocese of Parañaque',
      alertType,
      message: alertMessage.trim(),
      consentConfirmed: alertConsent,
    });
    setAlertCouple('');
    setAlertParish('');
    setAlertMessage('');
    setShowPostAlert(false);
    notify(setM3Msg, 'Posted Pastoral Care & Prayer Alert (RA 10173 consent confirmed).');
  };

  const handleCreateGathering = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManagePillar3 || !evtTitle.trim()) return;
    addCommunityEvent({
      title: evtTitle.trim(),
      eventType: evtType,
      startDatetime: `${evtDate}T09:00:00`,
      endDatetime: `${evtDate}T12:00:00`,
      isAllDay: false,
      recurrence: 'none',
      venueName: evtVenue.trim() || 'Diocese of Parañaque',
      targetAudience: 'community_wide',
      description: 'Created via Pillar 3 Warmth of Community.',
    });
    setEvtTitle('');
    setEvtVenue('');
    setShowAddEvent(false);
    notify(setM3Msg, 'Added new community gathering to diocesan calendar.');
  };

  const handleAddDirectoryProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManagePillar3 || !newProfName.trim()) return;
    const formatted =
      newProfType === 'clergy_religious'
        ? newProfName.trim()
        : formatCoupleName(newProfName.trim());
    addCommunityProfile({
      entityType: newProfType,
      displayName: formatted,
      homeParish: newProfParish.trim() || 'Diocese of Parañaque',
      memberStatus: 'encountered',
      isClaimed: false,
      consentGiven: true,
      directoryOptIn: true,
      mediaOptIn: false,
    });
    setNewProfName('');
    setNewProfParish('');
    setShowAddProfile(false);
    notify(setM4Msg, `Added ${formatted} to WWME DOP Master Directory.`);
  };

  const handleAddAlbum = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManagePillar3 || !albumLabel.trim()) return;
    addEventPhoto({
      path: `community-albums/${Date.now()}-${albumLabel.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      category: albumCategory,
      eventLabel: albumLabel.trim(),
      eventDate: albumDate,
      caption: albumCaption.trim() || 'Shared WWME DOP community celebration album.',
      uploadedByEmail: authEmail || 'pillar3@wwmedop.org',
      uploadedByName: 'Pillar 3 · Community Life',
      uploadedByRole: activeRole,
    });
    setAlbumLabel('');
    setAlbumCaption('');
    setShowAddAlbum(false);
    notify(setM4Msg, 'Created shared event Photo Album entry.');
  };

  const handleDirectorySheetsSync = async () => {
    if (sheetsSyncing) return;
    setSheetsSyncing(true);
    try {
      const res = await fetch('/api/sheets/registrations', {
        method: 'GET',
        credentials: 'same-origin',
      });
      if (res.ok) {
        notify(setM4Msg, 'Master Directory Google Sheet sync checked and up to date.');
      } else {
        notify(setM4Msg, 'Open Full Directory page to authenticate Google Sheets sync.');
      }
    } catch {
      notify(setM4Msg, 'Unable to reach Google Sheets sync endpoint.');
    } finally {
      setSheetsSyncing(false);
    }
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
            {/* ================= MODAL 1: SHARING THE LIGHT ================= */}
            {modalKey === 'pillar3_sharing_the_light' && (
              <>
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2 keep-cols">
                  <div className="min-w-0 rounded-xl border border-[#00A3AD]/35 bg-[#F2FBFB] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#007a82]">Circles</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {loveCircles.length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-[#F0B323]/40 bg-[#FFFDF4] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#8C6400]">Baby DJ</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {loveCircles.filter((lc) => lc.isBabyDialogueJourney).length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-gray-200 bg-[#FAF9F6] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#53565A]">Couples</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {loveCircles.reduce((sum, lc) => sum + (lc.memberCount || 0), 0)}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-gray-200 bg-white p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#53565A]">Parishes</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {new Set(loveCircles.map((lc) => lc.parishCluster)).size}
                    </p>
                  </div>
                </div>

                {m1Msg && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                    {m1Msg}
                  </div>
                )}

                {isPortrait && portraitCircle ? (
                  <div className="absolute inset-0 z-20 flex flex-col bg-[#FAF9F6]">
                    <div className="shrink-0 flex items-center justify-between gap-2 border-b border-gray-200 bg-white px-3.5 py-2">
                      <button
                        type="button"
                        onClick={() => setPortraitCircleId(null)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#007a82]"
                      >
                        <ArrowLeft className="h-4 w-4 shrink-0" />
                        <span>Back to Circles</span>
                      </button>
                      <span className="truncate text-xs font-medium text-[#53565A]">
                        {portraitCircle.name}
                      </span>
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 py-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
                      <LoveCircleEditor
                        key={portraitCircle.id}
                        circle={portraitCircle}
                        canEdit={canManagePillar3}
                        onSave={(patch) => {
                          updateLoveCircle(portraitCircle.id, patch);
                          notify(setM1Msg, `Updated Love Circle "${patch.name || portraitCircle.name}".`);
                          setPortraitCircleId(null);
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
                          value={lcSearch}
                          onChange={(e) => setLcSearch(e.target.value)}
                          placeholder="Search circle or parish..."
                          className="h-9 w-full min-w-0 rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                        />
                      </div>
                      {isPortrait ? (
                        <select
                          aria-label="Filter circles"
                          value={lcFilter}
                          onChange={(e) => setLcFilter(e.target.value as typeof lcFilter)}
                          className="h-9 max-w-[100px] shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A]"
                        >
                          <option value="all">All</option>
                          <option value="baby_dj">Baby DJ</option>
                        </select>
                      ) : (
                        (
                          [
                            ['all', 'All Circles'],
                            ['baby_dj', 'Baby DJ'],
                          ] as const
                        ).map(([k, label]) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setLcFilter(k)}
                            className={`h-8 shrink-0 cursor-pointer rounded-full px-2.5 text-xs font-medium whitespace-nowrap ${
                              lcFilter === k
                                ? 'bg-[#00A3AD] text-white'
                                : 'border border-gray-200 bg-white text-[#53565A]'
                            }`}
                          >
                            {label}
                          </button>
                        ))
                      )}
                      {canManagePillar3 && (
                        <button
                          type="button"
                          onClick={() => setShowNewCircle((v) => !v)}
                          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#00A3AD] px-2.5 sm:px-3 text-xs font-semibold text-white hover:bg-[#00868e]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{isPortrait ? 'Add' : 'New Circle'}</span>
                        </button>
                      )}
                    </div>

                    {showNewCircle && canManagePillar3 && (
                      <form
                        onSubmit={handleCreateCircle}
                        className="grid grid-cols-1 sm:grid-cols-4 gap-2 rounded-xl border border-[#00A3AD]/35 bg-[#F2FBFB] p-3"
                      >
                        <input
                          type="text"
                          required
                          value={newCircleName}
                          onChange={(e) => setNewCircleName(e.target.value)}
                          placeholder="Love Circle Name"
                          className="h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                        />
                        <input
                          type="text"
                          value={newCircleLead}
                          onChange={(e) => setNewCircleLead(e.target.value)}
                          placeholder="Lead Couple (e.g. Tony & Marites)"
                          className="h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                        />
                        <input
                          type="text"
                          value={newCircleParish}
                          onChange={(e) => setNewCircleParish(e.target.value)}
                          placeholder="Parish Cluster"
                          className="h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                        />
                        <button
                          type="submit"
                          className="h-9 cursor-pointer rounded-lg bg-[#00A3AD] px-3 text-xs font-semibold text-white"
                        >
                          Create Circle
                        </button>
                      </form>
                    )}

                    <div className={isPortrait ? 'space-y-2' : 'grid grid-cols-12 gap-5 items-start'}>
                      <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                        {filteredCircles.length === 0 ? (
                          <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]">
                            No Love Circles match this filter.
                          </p>
                        ) : (
                          filteredCircles.map((lc) => {
                            const selected = !isPortrait && activeCircle?.id === lc.id;
                            return (
                              <button
                                key={lc.id}
                                type="button"
                                onClick={() => {
                                  if (isPortrait) setPortraitCircleId(lc.id);
                                  else setSelectedCircleId(lc.id);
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
                                      {lc.name}
                                    </p>
                                    <p className="text-[11px] text-[#53565A] truncate">
                                      Lead: {formatCoupleName(lc.leaderCouple)} · {lc.parishCluster}
                                    </p>
                                    <p className="text-[10px] text-[#007a82] truncate">
                                      LCDJ: {lc.currentLcdjTopic}
                                    </p>
                                  </div>
                                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#00A3AD]/30 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#007a82]">
                                    {canManagePillar3 && <Edit3 className="h-2.5 w-2.5" />}
                                    {lc.isBabyDialogueJourney ? 'Baby DJ' : `${lc.memberCount} cpls`}
                                  </span>
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>

                      {!isPortrait && (
                        <div className="col-span-5 rounded-2xl border border-[#00A3AD]/30 bg-[#F2FBFB]/60 p-4">
                          {activeCircle ? (
                            <LoveCircleEditor
                              key={activeCircle.id}
                              circle={activeCircle}
                              canEdit={canManagePillar3}
                              onSave={(patch) => {
                                updateLoveCircle(activeCircle.id, patch);
                                notify(
                                  setM1Msg,
                                  `Updated Love Circle "${patch.name || activeCircle.name}".`
                                );
                              }}
                            />
                          ) : (
                            <p className="text-xs text-[#53565A]">
                              Select a Love Circle to edit lead couple, cadence, Baby DJ pairing, and monthly LCDJ theme.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </>
            )}

            {/* ================= MODAL 2: KINDLING THE FLAME ================= */}
            {modalKey === 'pillar3_kindling_the_flame' && (
              <>
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2 keep-cols">
                  <div className="min-w-0 rounded-xl border border-[#F0B323]/45 bg-[#FFFDF4] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#8C6400]">Cohort</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {postWeekendBridging.length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-gray-200 bg-[#FAF9F6] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#53565A]">4th Night</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {postWeekendBridging.filter((b) => b.reunionAttended).length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/70 p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-emerald-800">In Circle</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-emerald-900 tabular-nums">
                      {postWeekendBridging.filter((b) => Boolean(b.assignedLoveCircleId)).length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#007a82]">From P1</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {unbridgedCandidates.length}
                    </p>
                  </div>
                </div>

                {m2Msg && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                    {m2Msg}
                  </div>
                )}

                {canManagePillar3 && unbridgedCandidates.length > 0 && !portraitBr && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#00A3AD]/35 bg-[#F2FBFB] px-3 py-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#007a82]">
                        {unbridgedCandidates.length} Weekend couple(s) ready from Pillar 1
                      </p>
                      <p className="text-[11px] text-[#53565A]">
                        Import into 4th-Night Reunion &amp; Love Circle placement.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleReceivePillar1Graduates}
                      className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#00A3AD] px-3 text-xs font-semibold text-white hover:bg-[#00868e]"
                    >
                      <HeartHandshake className="h-3.5 w-3.5" />
                      Receive
                    </button>
                  </div>
                )}

                {isPortrait && portraitBr ? (
                  <div className="absolute inset-0 z-20 flex flex-col bg-[#FAF9F6]">
                    <div className="shrink-0 flex items-center justify-between gap-2 border-b border-gray-200 bg-white px-3.5 py-2">
                      <button
                        type="button"
                        onClick={() => setPortraitBrId(null)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#8C6400]"
                      >
                        <ArrowLeft className="h-4 w-4 shrink-0" />
                        <span>Back to Bridging</span>
                      </button>
                      <span className="truncate text-xs font-medium text-[#53565A]">
                        {formatCoupleName(portraitBr.coupleDisplayName)}
                      </span>
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 py-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
                      <BridgingEditor
                        key={portraitBr.id}
                        record={portraitBr}
                        loveCircles={loveCircles}
                        canEdit={canManagePillar3}
                        onSave={(payload) => {
                          upsertPostWeekendBridging(payload);
                          notify(
                            setM2Msg,
                            `Saved bridging progress for ${formatCoupleName(payload.coupleDisplayName)}.`
                          );
                          setPortraitBrId(null);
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
                          value={brSearch}
                          onChange={(e) => setBrSearch(e.target.value)}
                          placeholder="Search graduated couples..."
                          className="h-9 w-full min-w-0 rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                        />
                      </div>
                      {isPortrait ? (
                        <select
                          aria-label="Filter bridging status"
                          value={brFilter}
                          onChange={(e) => setBrFilter(e.target.value as typeof brFilter)}
                          className="h-9 max-w-[116px] shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A]"
                        >
                          <option value="all">All</option>
                          <option value="pending_circle">Needs Circle</option>
                          <option value="fourth_night">4th-Night</option>
                        </select>
                      ) : (
                        (
                          [
                            ['all', 'All Graduates'],
                            ['pending_circle', 'Needs Circle'],
                            ['fourth_night', '4th-Night Done'],
                          ] as const
                        ).map(([k, label]) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setBrFilter(k)}
                            className={`h-8 shrink-0 cursor-pointer rounded-full px-2.5 text-xs font-medium whitespace-nowrap ${
                              brFilter === k
                                ? 'bg-[#F0B323] text-slate-900'
                                : 'border border-gray-200 bg-white text-[#53565A]'
                            }`}
                          >
                            {label}
                          </button>
                        ))
                      )}
                    </div>

                    <div className={isPortrait ? 'space-y-2' : 'grid grid-cols-12 gap-5 items-start'}>
                      <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                        {filteredBridging.length === 0 ? (
                          <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]">
                            No bridging records match this filter.
                          </p>
                        ) : (
                          filteredBridging.map((rec) => {
                            const selected = !isPortrait && activeBr?.id === rec.id;
                            const circle = loveCircles.find(
                              (lc) => lc.id === rec.assignedLoveCircleId
                            );
                            return (
                              <button
                                key={rec.id}
                                type="button"
                                onClick={() => {
                                  if (isPortrait) setPortraitBrId(rec.id);
                                  else setSelectedBrId(rec.id);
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
                                      {formatCoupleName(rec.coupleDisplayName)}
                                    </p>
                                    <p className="text-[11px] text-[#53565A] truncate">
                                      {rec.weekendLabel} ·{' '}
                                      {circle ? `Circle: ${circle.name}` : 'Unassigned Circle'}
                                    </p>
                                    {rec.dialogueJourneyBatch && (
                                      <p className="text-[10px] text-[#8C6400] truncate">
                                        Buddy: {formatCoupleName(rec.dialogueJourneyBatch)}
                                      </p>
                                    )}
                                  </div>
                                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFFDF4] border border-[#F0B323]/45 px-2 py-0.5 text-[10px] font-semibold text-[#8C6400]">
                                    {canManagePillar3 && <Edit3 className="h-2.5 w-2.5" />}
                                    {BRIDGING_STAGE_LABELS[rec.currentStage]}
                                  </span>
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>

                      {!isPortrait && (
                        <div className="col-span-5 rounded-2xl border border-[#F0B323]/40 bg-[#FFFDF4]/80 p-4">
                          {activeBr ? (
                            <BridgingEditor
                              key={activeBr.id}
                              record={activeBr}
                              loveCircles={loveCircles}
                              canEdit={canManagePillar3}
                              onSave={(payload) => {
                                upsertPostWeekendBridging(payload);
                                notify(
                                  setM2Msg,
                                  `Saved bridging progress for ${formatCoupleName(payload.coupleDisplayName)}.`
                                );
                              }}
                            />
                          ) : (
                            <p className="text-xs text-[#53565A]">
                              Select a graduated couple to schedule 4th-Night Reunion, assign a parish Love Circle, or pair a companion buddy.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </>
            )}

            {/* ================= MODAL 3: WARMTH OF COMMUNITY ================= */}
            {modalKey === 'pillar3_warmth_of_community' && (
              <>
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2 keep-cols">
                  <div className="min-w-0 rounded-xl border border-[#E06D5E]/40 bg-[#FFF5F3] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#B54638]">Alerts</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {pastoralCareAlerts.filter((a) => !a.isResolved).length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-gray-200 bg-[#FAF9F6] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#53565A]">Events</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {communityEvents.length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/70 p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-emerald-800">Resolved</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-emerald-900 tabular-nums">
                      {pastoralCareAlerts.filter((a) => a.isResolved).length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#007a82]">Privacy</p>
                    <p className="truncate text-xs sm:text-sm font-semibold text-[#1A1C1E]">RA 10173</p>
                  </div>
                </div>

                {m3Msg && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                    {m3Msg}
                  </div>
                )}

                {isPortrait && portraitCareItem ? (
                  <div className="absolute inset-0 z-20 flex flex-col bg-[#FAF9F6]">
                    <div className="shrink-0 flex items-center justify-between gap-2 border-b border-gray-200 bg-white px-3.5 py-2">
                      <button
                        type="button"
                        onClick={() => setPortraitCareItem(null)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#B54638]"
                      >
                        <ArrowLeft className="h-4 w-4 shrink-0" />
                        <span>Back to Care</span>
                      </button>
                      <span className="truncate text-xs font-medium text-[#53565A]">
                        {portraitCareItem.kind === 'alert' ? 'Pastoral Care' : 'Gathering'}
                      </span>
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 py-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
                      {portraitCareItem.kind === 'alert' &&
                        (() => {
                          const alert = pastoralCareAlerts.find((a) => a.id === portraitCareItem.id);
                          if (!alert) return null;
                          return (
                            <PastoralAlertEditor
                              key={alert.id}
                              alert={alert}
                              canEdit={canManagePillar3}
                              onSave={(patch) => {
                                updatePastoralCareAlert(alert.id, patch);
                                notify(setM3Msg, 'Saved Pastoral Care update & visit log.');
                                setPortraitCareItem(null);
                              }}
                            />
                          );
                        })()}
                      {portraitCareItem.kind === 'event' &&
                        (() => {
                          const ev = communityEvents.find((e) => e.id === portraitCareItem.id);
                          if (!ev) return null;
                          return (
                            <CommunityEventEditor
                              key={ev.id}
                              event={ev}
                              canEdit={canManagePillar3}
                              onSave={(patch) => {
                                updateCommunityEvent(ev.id, patch);
                                notify(setM3Msg, `Updated gathering "${patch.title || ev.title}".`);
                                setPortraitCareItem(null);
                              }}
                              onDelete={() => {
                                deleteCommunityEvent(ev.id);
                                notify(setM3Msg, `Removed gathering "${ev.title}".`);
                                setPortraitCareItem(null);
                              }}
                            />
                          );
                        })()}
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-nowrap items-center gap-1.5">
                      <div className="relative min-w-0 flex-1">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                        <input
                          type="text"
                          value={careSearch}
                          onChange={(e) => setCareSearch(e.target.value)}
                          placeholder="Search care or events..."
                          className="h-9 w-full min-w-0 rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                        />
                      </div>
                      {isPortrait ? (
                        <select
                          aria-label="Filter care and gatherings"
                          value={careFilter}
                          onChange={(e) => setCareFilter(e.target.value as typeof careFilter)}
                          className="h-9 max-w-[96px] shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A]"
                        >
                          <option value="all">All</option>
                          <option value="alerts">Care</option>
                          <option value="events">Events</option>
                        </select>
                      ) : (
                        (
                          [
                            ['all', 'All'],
                            ['alerts', 'Pastoral Care'],
                            ['events', 'Gatherings'],
                          ] as const
                        ).map(([k, label]) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setCareFilter(k)}
                            className={`h-8 shrink-0 cursor-pointer rounded-full px-2.5 text-xs font-medium whitespace-nowrap ${
                              careFilter === k
                                ? 'bg-[#E06D5E] text-white'
                                : 'border border-gray-200 bg-white text-[#53565A]'
                            }`}
                          >
                            {label}
                          </button>
                        ))
                      )}
                      {canManagePillar3 && (
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setShowPostAlert((v) => !v);
                              setShowAddEvent(false);
                            }}
                            title="Post Pastoral Care Alert"
                            className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#E06D5E] px-2 sm:px-3 text-xs font-semibold text-white hover:bg-[#c85b4c]"
                          >
                            <Heart className="h-3.5 w-3.5" />
                            <span>{isPortrait ? 'Care' : 'Post Care Alert'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowAddEvent((v) => !v);
                              setShowPostAlert(false);
                            }}
                            title="Add Community Gathering"
                            className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-[#E06D5E]/40 bg-white px-2 sm:px-3 text-xs font-semibold text-[#B54638] hover:bg-[#FFF5F3]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Add Gathering</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {showPostAlert && canManagePillar3 && (
                      <form
                        onSubmit={handlePostCareAlert}
                        className="space-y-2 rounded-xl border border-[#E06D5E]/35 bg-[#FFF5F3] p-3"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            required
                            value={alertCouple}
                            onChange={(e) => setAlertCouple(e.target.value)}
                            placeholder="Couple or Priest Name"
                            className="h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                          />
                          <input
                            type="text"
                            value={alertParish}
                            onChange={(e) => setAlertParish(e.target.value)}
                            placeholder="Home Parish"
                            className="h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                          />
                          <select
                            value={alertType}
                            onChange={(e) =>
                              setAlertType(e.target.value as PastoralCareAlert['alertType'])
                            }
                            className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-xs"
                          >
                            <option value="pastoral_followup">Prayer / Hospital / Home Care</option>
                            <option value="bereavement">Bereavement / Memorial</option>
                            <option value="anniversary_remembrance">Anniversary Remembrance</option>
                          </select>
                        </div>
                        <textarea
                          rows={2}
                          required
                          value={alertMessage}
                          onChange={(e) => setAlertMessage(e.target.value)}
                          placeholder="Share prayer intention or pastoral care request…"
                          className="w-full rounded-lg border border-gray-200 bg-white p-2 text-xs"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="flex cursor-pointer items-center gap-2 text-[11px] font-medium text-[#1A1C1E]">
                            <input
                              type="checkbox"
                              checked={alertConsent}
                              onChange={(e) => setAlertConsent(e.target.checked)}
                              className="h-4 w-4 accent-[#E06D5E]"
                            />
                            <span>Family consent confirmed (RA 10173)</span>
                          </label>
                          <button
                            type="submit"
                            disabled={!alertConsent}
                            className="h-9 cursor-pointer rounded-lg bg-[#E06D5E] px-4 text-xs font-semibold text-white disabled:opacity-50"
                          >
                            Publish Care Alert
                          </button>
                        </div>
                      </form>
                    )}

                    {showAddEvent && canManagePillar3 && (
                      <form
                        onSubmit={handleCreateGathering}
                        className="grid grid-cols-1 sm:grid-cols-5 gap-2 rounded-xl border border-[#E06D5E]/35 bg-[#FFF5F3] p-3"
                      >
                        <input
                          type="text"
                          required
                          value={evtTitle}
                          onChange={(e) => setEvtTitle(e.target.value)}
                          placeholder="Gathering / Recollection Title"
                          className="h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-xs sm:col-span-2"
                        />
                        <select
                          value={evtType}
                          onChange={(e) => setEvtType(e.target.value as EventType)}
                          className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-xs"
                        >
                          <option value="enrichment_session">Recollection / Enrichment</option>
                          <option value="anniversary">Anniversary Celebration</option>
                          <option value="family_day">Family Day</option>
                          <option value="world_marriage_day">World Marriage Day</option>
                          <option value="other">Fellowship</option>
                        </select>
                        <input
                          type="date"
                          value={evtDate}
                          onChange={(e) => setEvtDate(e.target.value)}
                          className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-xs"
                        />
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={evtVenue}
                            onChange={(e) => setEvtVenue(e.target.value)}
                            placeholder="Venue"
                            className="h-9 flex-1 min-w-0 rounded-lg border border-gray-200 bg-white px-2 text-xs"
                          />
                          <button
                            type="submit"
                            className="h-9 shrink-0 cursor-pointer rounded-lg bg-[#E06D5E] px-3 text-xs font-semibold text-white"
                          >
                            Add
                          </button>
                        </div>
                      </form>
                    )}

                    <div className={isPortrait ? 'space-y-2' : 'grid grid-cols-12 gap-5 items-start'}>
                      <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                        {careFilter !== 'events' && activeAlerts.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B54638]">
                              Pastoral Care &amp; Prayer Alerts
                            </p>
                            {activeAlerts.map((a) => {
                              const selected =
                                !isPortrait &&
                                resolvedSelectedCare?.kind === 'alert' &&
                                resolvedSelectedCare.id === a.id;
                              return (
                                <button
                                  key={a.id}
                                  type="button"
                                  onClick={() => {
                                    if (isPortrait)
                                      setPortraitCareItem({ kind: 'alert', id: a.id });
                                    else setSelectedCareItem({ kind: 'alert', id: a.id });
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
                                        {formatCoupleName(a.coupleDisplayName)}
                                      </p>
                                      <p className="text-[11px] text-[#53565A] line-clamp-2">
                                        {a.message}
                                      </p>
                                    </div>
                                    <span
                                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                        a.isResolved
                                          ? 'bg-emerald-50 text-emerald-800'
                                          : 'bg-[#FFF5F3] text-[#B54638]'
                                      }`}
                                    >
                                      {canManagePillar3 && <Edit3 className="h-2.5 w-2.5" />}
                                      {a.isResolved ? 'Resolved' : 'Active'}
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {careFilter !== 'alerts' && (
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]">
                              Community Gatherings &amp; Celebrations
                            </p>
                            {filteredEvents.length === 0 ? (
                              <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]">
                                No gatherings scheduled yet.
                              </p>
                            ) : (
                              filteredEvents.slice(0, 12).map((ev) => {
                                const selected =
                                  !isPortrait &&
                                  resolvedSelectedCare?.kind === 'event' &&
                                  resolvedSelectedCare.id === ev.id;
                                return (
                                  <button
                                    key={ev.id}
                                    type="button"
                                    onClick={() => {
                                      if (isPortrait)
                                        setPortraitCareItem({ kind: 'event', id: ev.id });
                                      else setSelectedCareItem({ kind: 'event', id: ev.id });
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
                                          {ev.title}
                                        </p>
                                        <p className="text-[11px] text-[#53565A] truncate">
                                          {(ev.startDatetime || '').slice(0, 10)} · {ev.venueName}
                                        </p>
                                      </div>
                                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-gray-200 bg-[#FAF9F6] px-2 py-0.5 text-[10px] font-semibold text-[#53565A]">
                                        <Calendar className="h-2.5 w-2.5" />
                                        {ev.eventType.replace(/_/g, ' ')}
                                      </span>
                                    </div>
                                  </button>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>

                      {!isPortrait && (
                        <div className="col-span-5 rounded-2xl border border-[#E06D5E]/30 bg-[#FFF5F3]/60 p-4">
                          {resolvedSelectedCare?.kind === 'alert' &&
                            (() => {
                              const alert = pastoralCareAlerts.find(
                                (a) => a.id === resolvedSelectedCare.id
                              );
                              if (!alert) return null;
                              return (
                                <PastoralAlertEditor
                                  key={alert.id}
                                  alert={alert}
                                  canEdit={canManagePillar3}
                                  onSave={(patch) => {
                                    updatePastoralCareAlert(alert.id, patch);
                                    notify(setM3Msg, 'Saved Pastoral Care update & visit log.');
                                  }}
                                />
                              );
                            })()}
                          {resolvedSelectedCare?.kind === 'event' &&
                            (() => {
                              const ev = communityEvents.find(
                                (e) => e.id === resolvedSelectedCare.id
                              );
                              if (!ev) return null;
                              return (
                                <CommunityEventEditor
                                  key={ev.id}
                                  event={ev}
                                  canEdit={canManagePillar3}
                                  onSave={(patch) => {
                                    updateCommunityEvent(ev.id, patch);
                                    notify(
                                      setM3Msg,
                                      `Updated gathering "${patch.title || ev.title}".`
                                    );
                                  }}
                                  onDelete={() => {
                                    deleteCommunityEvent(ev.id);
                                    setSelectedCareItem(null);
                                    notify(setM3Msg, `Removed gathering "${ev.title}".`);
                                  }}
                                />
                              );
                            })()}
                          {!resolvedSelectedCare && (
                            <p className="text-xs text-[#53565A]">
                              Select a Pastoral Care alert or Community Gathering to view or edit details.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </>
            )}

            {/* ================= MODAL 4: LIVING MEMORY ================= */}
            {modalKey === 'pillar3_living_memory' && (
              <>
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2 keep-cols">
                  <div className="min-w-0 rounded-xl border border-[#CB333B]/35 bg-[#FFF5F5] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#CB333B]">Couples</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {couplesProfiles.length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-gray-200 bg-[#FAF9F6] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#53565A]">Clergy</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {clergyProfiles.length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-[#007a82]">Albums</p>
                    <p className="truncate text-xs sm:text-base font-semibold text-[#1A1C1E] tabular-nums">
                      {(eventPhotos ?? []).length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-amber-200 bg-amber-50/70 p-1.5 sm:p-2.5">
                    <p className="truncate text-[9.5px] sm:text-[10px] font-medium text-amber-800">Access</p>
                    <p className="truncate text-xs sm:text-sm font-semibold text-amber-900">
                      {canManagePillar3 ? 'Full' : 'Masked'}
                    </p>
                  </div>
                </div>

                {m4Msg && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                    {m4Msg}
                  </div>
                )}

                {isPortrait && portraitProfile ? (
                  <div className="absolute inset-0 z-20 flex flex-col bg-[#FAF9F6]">
                    <div className="shrink-0 flex items-center justify-between gap-2 border-b border-gray-200 bg-white px-3.5 py-2">
                      <button
                        type="button"
                        onClick={() => setPortraitProfileId(null)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#CB333B]"
                      >
                        <ArrowLeft className="h-4 w-4 shrink-0" />
                        <span>Back to Directory</span>
                      </button>
                      <span className="truncate text-xs font-medium text-[#53565A]">
                        {formatCoupleName(portraitProfile.displayName)}
                      </span>
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 py-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
                      <DirectoryProfileEditor
                        key={portraitProfile.id}
                        profile={portraitProfile}
                        loveCircles={loveCircles}
                        canEdit={canManagePillar3}
                        onSave={(patch) => {
                          updateCommunityProfile(portraitProfile.id, patch);
                          notify(
                            setM4Msg,
                            `Updated Master Directory record for ${formatCoupleName(patch.displayName || portraitProfile.displayName)}.`
                          );
                          setPortraitProfileId(null);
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
                          value={dirSearch}
                          onChange={(e) => setDirSearch(e.target.value)}
                          placeholder="Search directory..."
                          className="h-9 w-full min-w-0 rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                        />
                      </div>
                      {isPortrait ? (
                        <select
                          aria-label="Filter directory section"
                          value={dirTab}
                          onChange={(e) => setDirTab(e.target.value as typeof dirTab)}
                          className="h-9 max-w-[100px] shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A]"
                        >
                          <option value="couples">Couples</option>
                          <option value="clergy">Clergy</option>
                          <option value="photos">Albums</option>
                        </select>
                      ) : (
                        (
                          [
                            ['couples', 'Couples'],
                            ['clergy', 'Priests & Religious'],
                            ['photos', 'Photo Albums'],
                          ] as const
                        ).map(([k, label]) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setDirTab(k)}
                            className={`h-8 shrink-0 cursor-pointer rounded-full px-2.5 text-xs font-medium whitespace-nowrap ${
                              dirTab === k
                                ? 'bg-[#CB333B] text-white'
                                : 'border border-gray-200 bg-white text-[#53565A]'
                            }`}
                          >
                            {label}
                          </button>
                        ))
                      )}
                      {canManagePillar3 && dirTab !== 'photos' && (
                        <button
                          type="button"
                          onClick={() => setShowAddProfile((v) => !v)}
                          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#CB333B] px-2.5 sm:px-3 text-xs font-semibold text-white hover:bg-[#B02A31]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{isPortrait ? 'Add' : 'Add Record'}</span>
                        </button>
                      )}
                      {canManagePillar3 && dirTab === 'photos' && (
                        <button
                          type="button"
                          onClick={() => setShowAddAlbum((v) => !v)}
                          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#CB333B] px-2.5 sm:px-3 text-xs font-semibold text-white hover:bg-[#B02A31]"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          <span>{isPortrait ? 'Add' : 'Add Album'}</span>
                        </button>
                      )}
                    </div>

                    {showAddProfile && canManagePillar3 && dirTab !== 'photos' && (
                      <form
                        onSubmit={handleAddDirectoryProfile}
                        className="grid grid-cols-1 sm:grid-cols-4 gap-2 rounded-xl border border-[#CB333B]/35 bg-[#FFF5F5] p-3"
                      >
                        <input
                          type="text"
                          required
                          value={newProfName}
                          onChange={(e) => setNewProfName(e.target.value)}
                          placeholder="Couple (e.g. Noel & Grace) or Priest"
                          className="h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                        />
                        <input
                          type="text"
                          value={newProfParish}
                          onChange={(e) => setNewProfParish(e.target.value)}
                          placeholder="Home Parish"
                          className="h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                        />
                        <select
                          value={newProfType}
                          onChange={(e) =>
                            setNewProfType(e.target.value as 'couple' | 'clergy_religious')
                          }
                          className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-xs"
                        >
                          <option value="couple">Couple</option>
                          <option value="clergy_religious">Priest / Religious</option>
                        </select>
                        <button
                          type="submit"
                          className="h-9 cursor-pointer rounded-lg bg-[#CB333B] px-3 text-xs font-semibold text-white"
                        >
                          Add to Directory
                        </button>
                      </form>
                    )}

                    {showAddAlbum && canManagePillar3 && dirTab === 'photos' && (
                      <form
                        onSubmit={handleAddAlbum}
                        className="grid grid-cols-1 sm:grid-cols-4 gap-2 rounded-xl border border-[#CB333B]/35 bg-[#FFF5F5] p-3"
                      >
                        <input
                          type="text"
                          required
                          value={albumLabel}
                          onChange={(e) => setAlbumLabel(e.target.value)}
                          placeholder="Album Title (e.g. Salubong & Class Photo)"
                          className="h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                        />
                        <select
                          value={albumCategory}
                          onChange={(e) => setAlbumCategory(e.target.value as EventPhotoCategory)}
                          className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-xs"
                        >
                          <option value="weekend">Weekend</option>
                          <option value="community">Community Gathering</option>
                          <option value="enrichment">Enrichment / Love Circle</option>
                          <option value="deeper_weekend">Deeper Weekend</option>
                          <option value="other">Other</option>
                        </select>
                        <input
                          type="date"
                          value={albumDate}
                          onChange={(e) => setAlbumDate(e.target.value)}
                          className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-xs"
                        />
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={albumCaption}
                            onChange={(e) => setAlbumCaption(e.target.value)}
                            placeholder="Caption…"
                            className="h-9 flex-1 min-w-0 rounded-lg border border-gray-200 bg-white px-2 text-xs"
                          />
                          <button
                            type="submit"
                            className="h-9 shrink-0 cursor-pointer rounded-lg bg-[#CB333B] px-3 text-xs font-semibold text-white"
                          >
                            Save
                          </button>
                        </div>
                      </form>
                    )}

                    {dirTab === 'photos' ? (
                      <div className="space-y-2">
                        {(eventPhotos ?? []).length === 0 ? (
                          <p className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-xs text-[#53565A]">
                            No shared Photo Albums curated yet. Use <strong>+ Add Album</strong> to create one.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {(eventPhotos ?? []).map((ph) => (
                              <div
                                key={ph.id}
                                className="flex items-start justify-between gap-2 rounded-xl border border-gray-200 bg-white p-3 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="font-semibold text-[#1A1C1E] break-words">
                                    {ph.eventLabel}
                                  </p>
                                  <p className="text-[11px] text-[#53565A]">
                                    {ph.category.replace(/_/g, ' ')} · {ph.eventDate || ph.uploadedAt.slice(0, 10)}
                                  </p>
                                  {ph.caption && (
                                    <p className="mt-1 text-[11px] text-[#53565A]">{ph.caption}</p>
                                  )}
                                </div>
                                {canManagePillar3 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      deleteEventPhoto(ph.id);
                                      notify(setM4Msg, `Removed album "${ph.eventLabel}".`);
                                    }}
                                    title="Remove album"
                                    className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-gray-200 text-[#53565A] hover:border-[#CB333B] hover:text-[#CB333B]"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className={isPortrait ? 'space-y-2' : 'grid grid-cols-12 gap-5 items-start'}>
                        <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                          {filteredDirProfiles.length === 0 ? (
                            <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]">
                              No directory records match your search.
                            </p>
                          ) : (
                            filteredDirProfiles.slice(0, 50).map((p) => {
                              const selected = !isPortrait && activeProfile?.id === p.id;
                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => {
                                    if (isPortrait) setPortraitProfileId(p.id);
                                    else setSelectedProfileId(p.id);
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
                                        {p.entityType === 'clergy_religious'
                                          ? p.displayName
                                          : formatCoupleName(p.displayName)}
                                      </p>
                                      <p className="text-[11px] text-[#53565A] truncate">
                                        {p.homeParish}
                                        {canManagePillar3 && (p.husbandPhone || p.clergyPhone)
                                          ? ` · ${p.husbandPhone || p.clergyPhone}`
                                          : ''}
                                      </p>
                                    </div>
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-gray-200 bg-[#FAF9F6] px-2 py-0.5 text-[10px] font-semibold capitalize text-[#53565A]">
                                      {canManagePillar3 && <Edit3 className="h-2.5 w-2.5" />}
                                      {p.memberStatus}
                                    </span>
                                  </div>
                                </button>
                              );
                            })
                          )}
                        </div>

                        {!isPortrait && (
                          <div className="col-span-5 rounded-2xl border border-[#CB333B]/30 bg-[#FFF5F5]/60 p-4">
                            {activeProfile ? (
                              <DirectoryProfileEditor
                                key={activeProfile.id}
                                profile={activeProfile}
                                loveCircles={loveCircles}
                                canEdit={canManagePillar3}
                                onSave={(patch) => {
                                  updateCommunityProfile(activeProfile.id, patch);
                                  notify(
                                    setM4Msg,
                                    `Updated Master Directory record for ${formatCoupleName(patch.displayName || activeProfile.displayName)}.`
                                  );
                                }}
                              />
                            ) : (
                              <p className="text-xs text-[#53565A]">
                                Select a couple or priest to view or edit their Master Directory record.
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </div>

          {/* Sticky Action Footer (Balanced Single Row + Safe Bottom Inset) */}
          <div className="shrink-0 border-t border-gray-100 bg-[#FAF9F6] px-3.5 py-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-2.5">
            <div className="grid grid-cols-2 gap-1.5 keep-cols sm:flex sm:items-center sm:justify-between sm:gap-2">
              <Link
                href="/community"
                onClick={onClose}
                className="inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-semibold text-[#53565A] hover:border-[#00A3AD]"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#00A3AD]" />
                <span className="truncate">Pillar 3 Hub</span>
              </Link>
              {modalKey === 'pillar3_living_memory' && canManagePillar3 ? (
                <button
                  type="button"
                  onClick={handleDirectorySheetsSync}
                  disabled={sheetsSyncing}
                  className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{sheetsSyncing ? 'Sync…' : 'Sync Sheet'}</span>
                </button>
              ) : (
                <Link
                  href="/profiles"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl bg-[#CB333B] px-2.5 sm:px-4 text-[11px] sm:text-xs font-semibold text-white hover:bg-[#B02A31]"
                >
                  <span className="truncate">Master Directory</span>
                </Link>
              )}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
