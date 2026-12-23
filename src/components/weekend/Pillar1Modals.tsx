'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Download,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  HeartHandshake,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { isBootstrappedMasterZetEmail } from '@/lib/firebase';
import { formatCoupleName } from '@/lib/formatters';
import { formatWeekendName } from '@/lib/utils';
import { canAccessFinanceStewardship } from '@/lib/rbac';
import { resolveWeekendMode } from '@/lib/weekend-modes';
import {
  DEFAULT_WEEKEND_VENUE_NAME,
  resolveWeekendVenueMapsUrl,
} from '@/lib/venues';
import { readLocalAdminReportDraft } from '@/lib/weekend-admin-report-firestore';
import {
  candidateCoupleToWeekendRegistration,
  deleteRegistrationAcrossFirestoreAndAudit,
  upsertWeekendRegistrationInFirestore,
} from '@/lib/weekend-pillar-sync';
import {
  isAfterNov30_2026,
  mapGoogleFormsRowToCandidate,
  mergeLiveCandidatesIntoStore,
  resolveWeekendIdForSheetRow,
  type HarvestedSheetRegistrationRow,
} from '@/lib/weekend-registration-merge';
import {
  resolveActiveViewportState,
  VIEWPORT_MODE_EVENT,
} from '@/components/providers/ScreenAdaptationProvider';
import { VenueSelect } from '@/components/weekend/VenueSelect';
import { WeekendAdminReportBuilderModal } from '@/components/weekend/WeekendAdminReportBuilderModal';
import type {
  CandidateCouple,
  CandidatePipelineStage,
  CommunityProfile,
  PrayerCoupleOffer,
  RegFeeStatus,
  WeekendBatch,
} from '@/types/communio';

export type Pillar1ModalKey =
  | 'pillar1_candidates_roster'
  | 'pillar1_presenting_team'
  | 'pillar1_prayer_couples'
  | 'pillar1_weekend_staging';

const AO2019_TALK_CHECKLIST = [
  { id: 't1', slot: 'Set 1', title: '1. Encounter with Self (Fri PM)' },
  { id: 't2', slot: 'Presenting Priest', title: '2. Sacrament of Matrimony / Holy Orders' },
  { id: 't3', slot: 'Set 2', title: '3. Awareness of Feelings (Sat AM)' },
  { id: 't4', slot: 'Set 1', title: '4. Listening & Dialogue Technique' },
  { id: 't5', slot: 'Set 3', title: '5. Loving & Trusting (Sat PM)' },
  { id: 't6', slot: 'Presenting Priest', title: '6. God’s Plan for Our Relationship' },
  { id: 't7', slot: 'Set 2', title: '7. Couple Prayer & Deepening (Sun AM)' },
  { id: 't8', slot: 'Set 3', title: '8. Living the Weekend / Community (Sun PM)' },
];

const WEEKEND_TIMETABLE = [
  { day: 'Fri', time: '6:30 PM', item: 'Check-In, Rooming & Opening Welcome' },
  { day: 'Fri', time: '8:00 PM', item: 'Talk 1: Encounter with Self & First Dialogue' },
  { day: 'Sat', time: '8:30 AM', item: 'Morning Prayer, Awareness of Feelings & Dialogue' },
  { day: 'Sat', time: '4:00 PM', item: 'Trust, Forgiveness & Evening Reconciliation' },
  { day: 'Sun', time: '9:30 AM', item: 'Love Letters / Palanca & Couple Prayer' },
  { day: 'Sun', time: '3:30 PM', item: 'Closing Eucharist & Salubong Community Welcome' },
];

const DIETARY_QUICK_CHIPS = ['None', 'No Pork', 'Vegetarian', 'Low Sugar', 'Seafood Allergy'];

function normalizeCoupleKey(name?: string | null): string {
  return formatCoupleName(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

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

const MODAL_HEADER_META: Record<
  Pillar1ModalKey,
  {
    title: string;
    badge: string;
    subtitle: string;
    accentBorder: string;
    accentText: string;
    accentBg: string;
  }
> = {
  pillar1_candidates_roster: {
    title: 'answering the call',
    badge: 'Pillar 1 · The Encounter',
    subtitle: 'Welcome Path • Live Applications & Sheets Sync',
    accentBorder: 'border-[#00A3AD]/45',
    accentText: 'text-[#007a82]',
    accentBg: 'bg-[#00A3AD]',
  },
  pillar1_presenting_team: {
    title: 'guiding the journey',
    badge: 'Pillar 1 · The Encounter',
    subtitle: 'Candidate Preparation • Presenting Team, Pre-Weekend & Outreach',
    accentBorder: 'border-[#F0B323]/55',
    accentText: 'text-[#8C6400]',
    accentBg: 'bg-[#F0B323]',
  },
  pillar1_prayer_couples: {
    title: 'surrounding in love',
    badge: 'Pillar 1 · The Encounter',
    subtitle: 'Prayer Couples • 1:1 Pairs, 24h Vigil, Salubong & Venue Pin',
    accentBorder: 'border-[#E06D5E]/45',
    accentText: 'text-[#B54638]',
    accentBg: 'bg-[#E06D5E]',
  },
  pillar1_weekend_staging: {
    title: 'sending forth',
    badge: 'Pillar 1 · The Encounter',
    subtitle: 'Weekend Staging • Venue Pins, Rooming & Welcoming Forward',
    accentBorder: 'border-[#CB333B]/45',
    accentText: 'text-[#CB333B]',
    accentBg: 'bg-[#CB333B]',
  },
};

interface CandidateAdminEditorProps {
  candidate: CandidateCouple;
  canEdit: boolean;
  canSeeAssistanceFlag: boolean;
  canSeeFinancial: boolean;
  matchedOffer: PrayerCoupleOffer | null;
  wkPrayerOffers: PrayerCoupleOffer[];
  communityCouples: CommunityProfile[];
  onSave: (
    patch: Partial<Omit<CandidateCouple, 'id' | 'weekendId'>>,
    prayerSelection: { mode: 'unchanged' | 'clear' | 'offer' | 'custom'; offerId?: string; customName?: string; profileId?: string }
  ) => void;
  canDelete?: boolean;
  onDelete?: (reason: string) => Promise<{ ok: boolean; error?: string }>;
  onTriggerFinanceHandoff?: () => void;
  onBack?: () => void;
}

function CandidateAdminEditor({
  candidate,
  canEdit,
  canSeeAssistanceFlag,
  canSeeFinancial,
  matchedOffer,
  wkPrayerOffers,
  communityCouples,
  onSave,
  canDelete,
  onDelete,
  onTriggerFinanceHandoff,
  onBack,
}: CandidateAdminEditorProps) {
  const [applicantType, setApplicantType] = useState<'couple' | 'priest' | 'religious'>(
    candidate.applicantType ?? 'couple'
  );
  const [husbandName, setHusbandName] = useState(candidate.husbandName);
  const [husbandNickname, setHusbandNickname] = useState(candidate.husbandNickname || '');
  const [wifeName, setWifeName] = useState(candidate.wifeName);
  const [wifeNickname, setWifeNickname] = useState(candidate.wifeNickname || '');
  const [pipelineStage, setPipelineStage] = useState<CandidatePipelineStage>(candidate.pipelineStage);
  const [roomNumber, setRoomNumber] = useState(candidate.roomNumber || '');
  const [homeParish, setHomeParish] = useState(candidate.homeParish || '');
  const [contactNumber, setContactNumber] = useState(candidate.contactNumber || '');
  const [weddingAnniversary, setWeddingAnniversary] = useState(candidate.weddingAnniversary || '');
  const [sponsorCouple, setSponsorCouple] = useState(candidate.sponsorCouple || '');
  const [dietaryRestrictions, setDietaryRestrictions] = useState(
    candidate.dietaryRestrictions || 'None'
  );
  const [medicalMobilityNotes, setMedicalMobilityNotes] = useState(
    candidate.medicalMobilityNotes || ''
  );
  const [checkedIn, setCheckedIn] = useState(Boolean(candidate.checkedIn));
  const [palancaReceived, setPalancaReceived] = useState(Boolean(candidate.palancaReceived));
  const [regFeeStatus, setRegFeeStatus] = useState<RegFeeStatus>(
    candidate.regFeeStatus ?? 'pending'
  );
  const [needsFinancialAssistance, setNeedsFinancialAssistance] = useState(
    Boolean(candidate.needsFinancialAssistance)
  );
  const isLiveOut = roomNumber.trim().toUpperCase() === 'N/A';

  // Prayer Couple assignment state
  const initialPrayerVal = matchedOffer ? `offer:${matchedOffer.id}` : '';
  const [prayerSelectValue, setPrayerSelectValue] = useState<string>(initialPrayerVal);
  const [customPrayerCoupleName, setCustomPrayerCoupleName] = useState('');

  // Safe 2-step registration removal state (Pillar 1 & ZET only)
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteReason, setDeleteReason] = useState<
    'Test submission' | 'Duplicate entry' | 'Cancelled' | 'Other'
  >('Test submission');
  const [deleteReasonNote, setDeleteReasonNote] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const isClergy = applicantType === 'priest' || applicantType === 'religious';

  const handleConfirmDelete = async () => {
    if (!canDelete || !onDelete || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    const trimmedNote = deleteReasonNote.trim();
    const composedReason =
      deleteReason === 'Other'
        ? trimmedNote || 'Other'
        : trimmedNote
          ? `${deleteReason} — ${trimmedNote}`
          : deleteReason;
    try {
      const result = await onDelete(composedReason);
      if (!result.ok) {
        setDeleteError(
          result.error || 'Could not remove this registration from Cloud Firestore.'
        );
      }
    } catch {
      setDeleteError('Unable to complete deletion right now. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;

    let prayerSelection: {
      mode: 'unchanged' | 'clear' | 'offer' | 'custom';
      offerId?: string;
      customName?: string;
      profileId?: string;
    } = { mode: 'unchanged' };

    if (prayerSelectValue === '__clear__') {
      prayerSelection = { mode: 'clear' };
    } else if (prayerSelectValue.startsWith('offer:')) {
      const offerId = prayerSelectValue.slice('offer:'.length);
      if (offerId !== matchedOffer?.id) {
        prayerSelection = { mode: 'offer', offerId };
      }
    } else if (prayerSelectValue.startsWith('profile:')) {
      const profileId = prayerSelectValue.slice('profile:'.length);
      const prof = communityCouples.find((p) => p.id === profileId);
      if (prof) {
        prayerSelection = {
          mode: 'custom',
          customName: prof.displayName,
          profileId: prof.id,
        };
      }
    } else if (prayerSelectValue === '__custom__' && customPrayerCoupleName.trim()) {
      prayerSelection = {
        mode: 'custom',
        customName: customPrayerCoupleName.trim(),
      };
    }

    onSave(
      {
        applicantType,
        husbandName: husbandName.trim() || candidate.husbandName,
        husbandNickname:
          husbandNickname.trim() || (husbandName.trim() || candidate.husbandName).split(' ')[0],
        wifeName: isClergy ? '' : wifeName.trim() || candidate.wifeName,
        wifeNickname: isClergy
          ? ''
          : wifeNickname.trim() || (wifeName.trim() || candidate.wifeName).split(' ')[0],
        pipelineStage,
        roomNumber: roomNumber.trim() || 'TBD',
        homeParish: homeParish.trim(),
        contactNumber: contactNumber.trim(),
        weddingAnniversary: weddingAnniversary.trim(),
        sponsorCouple: sponsorCouple.trim(),
        dietaryRestrictions: dietaryRestrictions.trim() || 'None',
        medicalMobilityNotes: medicalMobilityNotes.trim(),
        checkedIn,
        palancaReceived,
        regFeeStatus,
        ...(canSeeAssistanceFlag ? { needsFinancialAssistance } : {}),
      },
      prayerSelection
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#53565A] hover:border-[#00A3AD] hover:text-[#007a82]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Candidate List
        </button>
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#007a82]">
            {canEdit ? 'Pillar 1 Admin · Couple Editor' : 'Attendee Inspector (Read-Only)'}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-[#1A1C1E] break-words">
            {isClergy ? husbandName : formatCoupleName(husbandName, wifeName)}
          </p>
          {matchedOffer && (
            <p className="mt-0.5 text-xs font-medium text-[#B54638] break-words">
              Prayer Couple: {formatCoupleName(matchedOffer.prayerCoupleName)}
            </p>
          )}
        </div>
        <span className="shrink-0 rounded-full border border-[#00A3AD]/35 bg-white px-2.5 py-1 text-xs font-semibold text-[#007a82]">
          {pipelineStage.replace(/_/g, ' ')}
        </span>
      </div>

      {/* Status & Applicant Type */}
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[#53565A]">Status / Stage</label>
          <select
            disabled={!canEdit}
            value={pipelineStage}
            onChange={(e) => setPipelineStage(e.target.value as CandidatePipelineStage)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs text-[#1A1C1E] disabled:bg-gray-50 disabled:text-gray-500"
          >
            <option value="inquired">Inquired</option>
            <option value="invited_sponsor">Invited / Sponsor</option>
            <option value="confirmed">Confirmed</option>
            <option value="waitlisted">Waitlisted</option>
            <option value="cancelled">Cancelled</option>
            <option value="deposit_paid">Deposit Paid</option>
            <option value="room_assigned">Room Assigned</option>
            <option value="ready">Ready</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[#53565A]">Participant Type</label>
          <select
            disabled={!canEdit}
            value={applicantType}
            onChange={(e) =>
              setApplicantType(e.target.value as 'couple' | 'priest' | 'religious')
            }
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs text-[#1A1C1E] disabled:bg-gray-50 disabled:text-gray-500"
          >
            <option value="couple">Couple</option>
            <option value="priest">Priest</option>
            <option value="religious">Religious</option>
          </select>
        </div>
      </div>

      {/* Names & Nicknames */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[#53565A]">
            {isClergy ? 'Priest / Religious Name' : 'Husband Full Name'}
          </label>
          <input
            type="text"
            disabled={!canEdit}
            value={husbandName}
            onChange={(e) => setHusbandName(e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs text-[#1A1C1E] disabled:bg-gray-50"
          />
        </div>
        {!isClergy && (
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[#53565A]">
              Wife Full Name
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={wifeName}
              onChange={(e) => setWifeName(e.target.value)}
              className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs text-[#1A1C1E] disabled:bg-gray-50"
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[#53565A]">
            {isClergy ? 'Preferred First Name' : 'Husband First / Nickname'}
          </label>
          <input
            type="text"
            disabled={!canEdit}
            value={husbandNickname}
            onChange={(e) => setHusbandNickname(e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs text-[#1A1C1E] disabled:bg-gray-50"
          />
        </div>
        {!isClergy && (
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[#53565A]">
              Wife First / Nickname
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={wifeNickname}
              onChange={(e) => setWifeNickname(e.target.value)}
              className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs text-[#1A1C1E] disabled:bg-gray-50"
            />
          </div>
        )}
      </div>

      {/* Prayer Couple Assignment (Synced with Surrounding in Love) */}
      <div className="space-y-1.5 rounded-xl border border-[#E06D5E]/30 bg-[#FFF5F3]/60 p-2.5">
        <label className="block text-xs font-semibold text-[#B54638]">
          Assigned Prayer Couple (1:1 Sync with Surrounding in Love)
        </label>
        <select
          disabled={!canEdit}
          aria-label="Assign Prayer Couple"
          value={prayerSelectValue}
          onChange={(e) => setPrayerSelectValue(e.target.value)}
          className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs text-[#1A1C1E] disabled:bg-gray-50"
        >
          <option value="">
            {matchedOffer
              ? `Keep current: ${formatCoupleName(matchedOffer.prayerCoupleName)}`
              : '— Unassigned —'}
          </option>
          {matchedOffer && <option value="__clear__">✕ Remove Prayer Couple Assignment</option>}
          {wkPrayerOffers.length > 0 && (
            <optgroup label="Weekend Prayer Couple Volunteers">
              {wkPrayerOffers.map((o) => {
                const takenByOther =
                  Boolean(o.matchedCandidateId) && o.matchedCandidateId !== candidate.id;
                return (
                  <option key={o.id} value={`offer:${o.id}`}>
                    {formatCoupleName(o.prayerCoupleName)}
                    {o.matchedCandidateId === candidate.id
                      ? ' (Assigned)'
                      : takenByOther
                        ? ' (Paired — Reassign)'
                        : ' (Available)'}
                  </option>
                );
              })}
            </optgroup>
          )}
          {communityCouples.length > 0 && (
            <optgroup label="Community Roster Couples">
              {communityCouples.slice(0, 60).map((cp) => (
                <option key={cp.id} value={`profile:${cp.id}`}>
                  {formatCoupleName(cp.displayName)}
                </option>
              ))}
            </optgroup>
          )}
          <option value="__custom__">+ Type Custom Prayer Couple Name…</option>
        </select>
        {canEdit && prayerSelectValue === '__custom__' && (
          <input
            type="text"
            value={customPrayerCoupleName}
            onChange={(e) => setCustomPrayerCoupleName(e.target.value)}
            placeholder="e.g. Tony ❤️ Marites Reyes"
            className="h-9 w-full rounded-lg border border-[#E06D5E]/40 bg-white px-2.5 text-xs text-[#1A1C1E]"
          />
        )}
      </div>

      {/* Attendance Mode (Live-In / Live-Out), Room & Payment Verification */}
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[#53565A]">
            Attendance Mode
          </label>
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-gray-200 bg-white p-0.5">
            <button
              type="button"
              disabled={!canEdit}
              onClick={() => {
                if (roomNumber.trim().toUpperCase() === 'N/A') setRoomNumber('TBD');
              }}
              className={`h-8 cursor-pointer rounded-md text-xs font-semibold transition-colors disabled:cursor-default ${
                !isLiveOut
                  ? 'bg-[#00A3AD] text-white'
                  : 'text-[#53565A] hover:bg-gray-50'
              }`}
            >
              Live-In
            </button>
            <button
              type="button"
              disabled={!canEdit}
              onClick={() => setRoomNumber('N/A')}
              className={`h-8 cursor-pointer rounded-md text-xs font-semibold transition-colors disabled:cursor-default ${
                isLiveOut
                  ? 'bg-[#53565A] text-white'
                  : 'text-[#53565A] hover:bg-gray-50'
              }`}
            >
              Live-Out
            </button>
          </div>
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[#53565A]">
            Registration Fee Status
          </label>
          <select
            disabled={!canEdit}
            aria-label="Registration Fee Status"
            value={regFeeStatus}
            onChange={(e) => setRegFeeStatus(e.target.value as RegFeeStatus)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs text-[#1A1C1E] disabled:bg-gray-50"
          >
            <option value="pending">Pending Verification</option>
            <option value="partial">Partial / Deposit</option>
            <option value="paid">Verified Paid</option>
          </select>
        </div>
      </div>

      {/* Room & Contact */}
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[#53565A]">
            Room Assignment
          </label>
          <input
            type="text"
            disabled={!canEdit || isLiveOut}
            value={roomNumber}
            onChange={(e) => setRoomNumber(e.target.value)}
            placeholder="Rm 201 / TBD"
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs text-[#1A1C1E] disabled:bg-gray-50"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[#53565A]">Contact Number</label>
          <input
            type="text"
            disabled={!canEdit}
            value={contactNumber}
            onChange={(e) => setContactNumber(e.target.value)}
            placeholder="09XX XXX XXXX"
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs text-[#1A1C1E] disabled:bg-gray-50"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[#53565A]">Home Parish</label>
          <input
            type="text"
            disabled={!canEdit}
            value={homeParish}
            onChange={(e) => setHomeParish(e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs text-[#1A1C1E] disabled:bg-gray-50"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[#53565A]">
            Sponsor / Inviting Couple
          </label>
          <input
            type="text"
            disabled={!canEdit}
            value={sponsorCouple}
            onChange={(e) => setSponsorCouple(e.target.value)}
            placeholder="e.g. Jay ❤️ Ana"
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs text-[#1A1C1E] disabled:bg-gray-50"
          />
        </div>
      </div>

      {!isClergy && (
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[#53565A]">
            Wedding Anniversary
          </label>
          <input
            type="text"
            disabled={!canEdit}
            value={weddingAnniversary}
            onChange={(e) => setWeddingAnniversary(e.target.value)}
            placeholder="e.g. May 18, 2012"
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs text-[#1A1C1E] disabled:bg-gray-50"
          />
        </div>
      )}

      {/* Dietary Restrictions + Quick Chips */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-[#53565A]">
          Dietary Restrictions &amp; Allergies
        </label>
        <input
          type="text"
          disabled={!canEdit}
          value={dietaryRestrictions}
          onChange={(e) => setDietaryRestrictions(e.target.value)}
          placeholder="None, No Pork, Vegetarian, Nut Allergy…"
          className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs text-[#1A1C1E] disabled:bg-gray-50"
        />
        {canEdit && (
          <div className="flex flex-wrap gap-1">
            {DIETARY_QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setDietaryRestrictions(chip)}
                className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  dietaryRestrictions.toLowerCase() === chip.toLowerCase()
                    ? 'border-[#00A3AD] bg-[#F2FBFB] text-[#007a82]'
                    : 'border-gray-200 bg-white text-[#53565A] hover:border-[#00A3AD]/50'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Medical / Mobility Notes */}
      <div className="space-y-1">
        <label className="block text-xs font-semibold text-[#53565A]">
          Medical / Mobility &amp; Pastoral Care Notes
        </label>
        <textarea
          rows={2}
          disabled={!canEdit}
          value={medicalMobilityNotes}
          onChange={(e) => setMedicalMobilityNotes(e.target.value)}
          placeholder="Ground-floor room needed, wheelchair access, maintenance meds…"
          className="w-full rounded-lg border border-gray-200 bg-white p-2 text-xs text-[#1A1C1E] disabled:bg-gray-50"
        />
      </div>

      {/* Quick Boolean Flags */}
      <div className="space-y-1.5 rounded-xl border border-gray-200 bg-white p-2.5 text-xs">
        <label className="flex cursor-pointer items-center justify-between gap-2">
          <span className="font-medium text-[#1A1C1E]">Checked In at Venue</span>
          <input
            type="checkbox"
            disabled={!canEdit}
            checked={checkedIn}
            onChange={(e) => setCheckedIn(e.target.checked)}
            className="h-4 w-4 accent-[#00A3AD]"
          />
        </label>
        <label className="flex cursor-pointer items-center justify-between gap-2">
          <span className="font-medium text-[#1A1C1E]">Love Letters / Palanca Received</span>
          <input
            type="checkbox"
            disabled={!canEdit}
            checked={palancaReceived}
            onChange={(e) => setPalancaReceived(e.target.checked)}
            className="h-4 w-4 accent-[#00A3AD]"
          />
        </label>
        {canSeeAssistanceFlag && (
          <label className="flex cursor-pointer items-center justify-between gap-2">
            <span className="font-medium text-[#8C6400]">
              Needs Financial Assistance (Quiet Flag → Finance)
            </span>
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={needsFinancialAssistance}
              onChange={(e) => setNeedsFinancialAssistance(e.target.checked)}
              className="h-4 w-4 accent-[#F0B323]"
            />
          </label>
        )}
      </div>

      {canEdit && (
        <button
          type="submit"
          className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#00A3AD] px-3.5 text-xs font-semibold text-white hover:bg-[#00868e]"
        >
          <Check className="h-4 w-4" />
          Save Couple Info
        </button>
      )}

      {canSeeFinancial && onTriggerFinanceHandoff && (
        <button
          type="button"
          onClick={onTriggerFinanceHandoff}
          className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#F0B323]/60 bg-[#FFF7E0] px-3 text-xs font-semibold text-[#7A5800] hover:bg-[#F0B323]/25"
        >
          <Wallet className="h-3.5 w-3.5" />
          Trigger Finance Handoff
        </button>
      )}

      {canDelete && onDelete && (
        <div className="border-t border-gray-200 pt-2.5">
          {!confirmingDelete ? (
            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setConfirmingDelete(true);
              }}
              className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50/75 px-3.5 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              <Trash2 className="h-4 w-4 shrink-0" />
              Remove Registration
            </button>
          ) : (
            <div className="space-y-2 rounded-xl border border-red-200 bg-red-50/80 p-3">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-red-900">
                  Remove this registration permanently?
                </p>
                <p className="text-xs text-red-800/90">
                  Deletes from Cloud Firestore, blocks re-import on Google Sheets sync, and
                  records a zero-PII audit entry.
                </p>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-red-900">
                  Reason (optional)
                </label>
                <select
                  aria-label="Removal reason"
                  disabled={deleting}
                  value={deleteReason}
                  onChange={(e) =>
                    setDeleteReason(
                      e.target.value as
                        | 'Test submission'
                        | 'Duplicate entry'
                        | 'Cancelled'
                        | 'Other'
                    )
                  }
                  className="min-h-[40px] w-full rounded-lg border border-red-200 bg-white px-2.5 text-xs text-[#1A1C1E]"
                >
                  <option value="Test submission">Test submission</option>
                  <option value="Duplicate entry">Duplicate entry</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Other">Other</option>
                </select>
                <input
                  type="text"
                  disabled={deleting}
                  maxLength={120}
                  value={deleteReasonNote}
                  onChange={(e) => setDeleteReasonNote(e.target.value)}
                  placeholder="Optional short note (no phone/email PII)"
                  className="min-h-[40px] w-full rounded-lg border border-red-200 bg-white px-2.5 text-xs text-[#1A1C1E]"
                />
              </div>

              {deleteError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-300 bg-white px-2.5 py-2 text-xs font-medium text-red-800"
                >
                  {deleteError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleConfirmDelete()}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Trash2 className="h-3.5 w-3.5 shrink-0" />
                  {deleting ? 'Removing…' : 'Confirm Remove'}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => {
                    setConfirmingDelete(false);
                    setDeleteError(null);
                  }}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border border-gray-300 bg-white px-3 text-xs font-semibold text-[#53565A] hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Keep
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </form>
  );
}

export interface Pillar1ModalsProps {
  modalKey: Pillar1ModalKey | null;
  onClose: () => void;
  nextWeekend: WeekendBatch | null;
  onOpenCalendarModal: () => void;
  onOpenWeekendDetail: (weekendId: string) => void;
}

export function Pillar1Modals({
  modalKey,
  onClose,
  nextWeekend,
  onOpenCalendarModal,
  onOpenWeekendDetail,
}: Pillar1ModalsProps) {
  const isPortrait = useSyncExternalStore(
    subscribeViewport,
    getIsPortraitSnapshot,
    getServerPortraitSnapshot
  );

  // Lazy mount timestamp to keep countdown computation pure during render
  const [mountNowMs] = useState<number>(() => Date.now());

  const {
    firebaseUser,
    portalUser,
    googleAccessToken,
    connectGoogleSheets,
    clearGoogleAccessToken,
    publicAppsSyncNotice,
    hasLiveRegistrationsSync,
  } = useFirebaseAuth();

  const activeRole = useCommunioStore((s) => s.activeRole);
  const weekends = useCommunioStore((s) => s.weekends);
  const candidates = useCommunioStore((s) => s.candidates);
  const addCandidate = useCommunioStore((s) => s.addCandidate);
  const removeCandidate = useCommunioStore((s) => s.removeCandidate);
  const auditLogs = useCommunioStore((s) => s.auditLogs);
  const updateCandidatePipelineStage = useCommunioStore((s) => s.updateCandidatePipelineStage);
  const updateCandidateRoom = useCommunioStore((s) => s.updateCandidateRoom);
  const updateCandidateMinorDetails = useCommunioStore((s) => s.updateCandidateMinorDetails);
  const toggleCandidatePalanca = useCommunioStore((s) => s.toggleCandidatePalanca);
  const toggleCandidatePrayerMatchFlag = useCommunioStore(
    (s) => s.toggleCandidatePrayerMatchFlag
  );
  const graduateCandidateToDirectory = useCommunioStore((s) => s.graduateCandidateToDirectory);
  const updateWeekendMinorDetails = useCommunioStore((s) => s.updateWeekendMinorDetails);
  const prayerCoupleOffers = useCommunioStore((s) => s.prayerCoupleOffers);
  const upsertPrayerCoupleOffer = useCommunioStore((s) => s.upsertPrayerCoupleOffer);
  const matchPrayerCoupleOffer = useCommunioStore((s) => s.matchPrayerCoupleOffer);
  const clearCandidatePrayerMatch = useCommunioStore((s) => s.clearCandidatePrayerMatch);
  const prayerVigilSlots = useCommunioStore((s) => s.prayerVigilSlots);
  const addPrayerVigilSlot = useCommunioStore((s) => s.addPrayerVigilSlot);
  const assignPrayerVigilSlot = useCommunioStore((s) => s.assignPrayerVigilSlot);
  const liturgyChecklist = useCommunioStore((s) => s.liturgyChecklist);
  const toggleLiturgyChecklist = useCommunioStore((s) => s.toggleLiturgyChecklist);
  const salubongTasks = useCommunioStore((s) => s.salubongTasks);
  const toggleSalubongTask = useCommunioStore((s) => s.toggleSalubongTask);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const rookieWeekendRecords = useCommunioStore((s) => s.rookieWeekendRecords);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const addPortalNotification = useCommunioStore((s) => s.addPortalNotification);

  // Pillar 1 & ZET have full admin edit rights across Answering the Call & Guiding the Journey
  const canManagePillar1 =
    activeRole === 'pillar_weekend' ||
    activeRole === 'zet_couple' ||
    activeRole === 'zet_priest';
  const canSeeFinancial = canAccessFinanceStewardship(activeRole);
  const canSeeAssistanceFlag = canManagePillar1 || canSeeFinancial;

  const upcomingWeekends = useMemo<WeekendBatch[]>(
    () =>
      [...weekends]
        .filter((w) => w.status !== 'completed')
        .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [weekends]
  );

  const upcomingWeekendIdSet = useMemo(
    () => new Set(upcomingWeekends.map((w) => w.id)),
    [upcomingWeekends]
  );

  const weekendById = useMemo(
    () => new Map(weekends.map((w) => [w.id, w])),
    [weekends]
  );

  const activeWeekend = useMemo<WeekendBatch | null>(() => {
    if (nextWeekend) {
      return weekends.find((w) => w.id === nextWeekend.id) ?? nextWeekend;
    }
    return upcomingWeekends[0] ?? weekends[0] ?? null;
  }, [nextWeekend, weekends, upcomingWeekends]);

  // Modal 1: Weekend batch selector ('default' = activeWeekend, 'all_upcoming' = all non-completed Weekends, or a specific weekendId)
  const [selectedRosterWeekendId, setSelectedRosterWeekendId] = useState<string>('default');

  const isAllUpcomingSelected = selectedRosterWeekendId === 'all_upcoming';
  const rosterTargetWeekend = useMemo<WeekendBatch | null>(() => {
    if (isAllUpcomingSelected) return activeWeekend;
    if (selectedRosterWeekendId !== 'default') {
      const matched = weekends.find((w) => w.id === selectedRosterWeekendId);
      if (matched) return matched;
    }
    return activeWeekend;
  }, [isAllUpcomingSelected, selectedRosterWeekendId, weekends, activeWeekend]);

  const wkCandidates = useMemo(() => {
    if (modalKey === 'pillar1_candidates_roster' && isAllUpcomingSelected) {
      return candidates.filter((c) => upcomingWeekendIdSet.has(c.weekendId));
    }
    const targetId =
      modalKey === 'pillar1_candidates_roster'
        ? rosterTargetWeekend?.id
        : activeWeekend?.id;
    return targetId ? candidates.filter((c) => c.weekendId === targetId) : [];
  }, [
    modalKey,
    isAllUpcomingSelected,
    candidates,
    upcomingWeekendIdSet,
    rosterTargetWeekend,
    activeWeekend,
  ]);

  const wkPrayerOffers = useMemo(() => {
    if (modalKey === 'pillar1_candidates_roster' && isAllUpcomingSelected) {
      return (prayerCoupleOffers ?? []).filter((o) => upcomingWeekendIdSet.has(o.weekendId));
    }
    const targetId =
      modalKey === 'pillar1_candidates_roster'
        ? rosterTargetWeekend?.id
        : activeWeekend?.id;
    return targetId ? (prayerCoupleOffers ?? []).filter((o) => o.weekendId === targetId) : [];
  }, [
    modalKey,
    isAllUpcomingSelected,
    prayerCoupleOffers,
    upcomingWeekendIdSet,
    rosterTargetWeekend,
    activeWeekend,
  ]);

  const coveredVigilHours = useMemo(() => {
    if (!activeWeekend) return 0;
    return new Set(
      prayerVigilSlots
        .filter((s) => s.weekendId === activeWeekend.id && s.confirmed)
        .map((s) => s.slotHour ?? s.timeSlot)
    ).size;
  }, [prayerVigilSlots, activeWeekend]);

  // Modal 1: Candidates & Roster local state
  const [candSearch, setCandSearch] = useState('');
  const [candFilter, setCandFilter] = useState<'all' | 'confirmed' | 'inquired' | 'clergy' | 'assisted'>('all');
  const [selectedCandId, setSelectedCandId] = useState<string | null>(null);
  const [portraitEditingCandId, setPortraitEditingCandId] = useState<string | null>(null);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickHusband, setQuickHusband] = useState('');
  const [quickWife, setQuickWife] = useState('');
  const [quickParish, setQuickParish] = useState('');
  const [m1StatusMsg, setM1StatusMsg] = useState<string | null>(null);
  const [sheetsSyncing, setSheetsSyncing] = useState(false);
  const [lastSheetSyncLabel, setLastSheetSyncLabel] = useState<string | null>(null);

  // Non-blocking notice when previewing Pillar 1 under a non-board Firebase account or if Firestore listener reported an issue
  const hasRealPillar1FirebaseRole = Boolean(
    firebaseUser?.emailVerified &&
      (isBootstrappedMasterZetEmail(firebaseUser.email) ||
        portalUser?.role === 'pillar_weekend' ||
        portalUser?.role === 'zet_couple' ||
        portalUser?.role === 'zet_priest')
  );
  const effectiveSyncNotice =
    publicAppsSyncNotice ||
    (canManagePillar1 && !hasRealPillar1FirebaseRole
      ? 'Preview mode: sign in with a verified Pillar 1 or ZET Firebase account to stream live Firestore registrations.'
      : null);

  // Modal 2: Presenting Team local state
  const [teamFilter, setTeamFilter] = useState<'all' | 'couples' | 'priest' | 'talks'>('all');
  const [talkReadyIds, setTalkReadyIds] = useState<string[]>(['t1', 't2', 't4']);
  const [teamStatusMsg, setTeamStatusMsg] = useState<string | null>(null);
  const [customSlotKey, setCustomSlotKey] = useState<string | null>(null);
  const [customSlotValue, setCustomSlotValue] = useState('');

  // Modal 3: Prayer Couples & 24h Vigil local state
  const [prayerSearch, setPrayerSearch] = useState('');
  const [prayerFilter, setPrayerFilter] = useState<'all' | 'unmatched' | 'letters_pending' | 'vigil'>('all');
  const [welcomeCallsDone, setWelcomeCallsDone] = useState<Record<string, boolean>>({});
  const [prayerStatusMsg, setPrayerStatusMsg] = useState<string | null>(null);
  const [newVigilDay, setNewVigilDay] = useState<'Friday Night' | 'Saturday' | 'Sunday'>('Saturday');
  const [newVigilTime, setNewVigilTime] = useState('10:00 AM - 11:00 AM');
  const [newVigilCouple, setNewVigilCouple] = useState('');
  const [newVigilParish, setNewVigilParish] = useState('');

  // Modal 4: Weekend Calendar & Staging local state
  const [stagingTab, setStagingTab] = useState<'schedule' | 'rooming' | 'salubong' | 'handoff'>(
    'schedule'
  );
  const [reportBuilderOpen, setReportBuilderOpen] = useState(false);
  const [handoffStatusMsg, setHandoffStatusMsg] = useState<string | null>(null);
  const [copiedPinScope, setCopiedPinScope] = useState<string | null>(null);

  if (!modalKey) return null;

  const meta = MODAL_HEADER_META[modalKey];
  const headerWeekend =
    modalKey === 'pillar1_candidates_roster' ? rosterTargetWeekend : activeWeekend;
  const weekendTitle =
    modalKey === 'pillar1_candidates_roster' && isAllUpcomingSelected
      ? `All Upcoming Weekends (${upcomingWeekends.length} scheduled)`
      : headerWeekend
        ? `${formatWeekendName(headerWeekend.startDate)} · ${headerWeekend.venueName || DEFAULT_WEEKEND_VENUE_NAME}`
        : 'No active Weekend scheduled';

  const activeWeekendMapsUrl = activeWeekend
    ? resolveWeekendVenueMapsUrl(activeWeekend.venueName, activeWeekend.venueMapsUrl)
    : '';

  const handleCopyVenuePin = (mapsUrl: string, scopeKey: string) => {
    if (!mapsUrl || typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard.writeText(mapsUrl).then(() => {
      setCopiedPinScope(scopeKey);
      window.setTimeout(() => {
        setCopiedPinScope((prev) => (prev === scopeKey ? null : prev));
      }, 2200);
    });
  };

  const notify = (setter: (v: string | null) => void, msg: string) => {
    setter(msg);
    window.setTimeout(() => setter(null), 5000);
  };

  // Shared helper for first names only (strict privacy in Prayer Couples)
  const firstNamesOnly = (h: string, w: string, hNick?: string, wNick?: string) => {
    const hFirst = (hNick || h.split(/\s+/)[0] || 'Husband').trim();
    const wFirst = (wNick || w.split(/\s+/)[0] || 'Wife').trim();
    return `${hFirst} ❤️ ${wFirst}`;
  };

  // Community couples list (used in Modal 1 Prayer Couple picker and Modal 2 Team picker)
  const commissionedPresenters = communityProfiles.filter(
    (p) =>
      p.entityType === 'couple' &&
      (p.memberStatus === 'presenter' ||
        (p.qualifiedTalkSets && p.qualifiedTalkSets.length > 0) ||
        (p.ao2019UpdatedSets && p.ao2019UpdatedSets.length > 0) ||
        /presenter|presenting|commissioned|team/i.test(p.memberStatus || ''))
  );
  const commissionedIds = new Set(commissionedPresenters.map((p) => p.id));
  const otherCommunityCouples = communityProfiles.filter(
    (p) => p.entityType === 'couple' && !commissionedIds.has(p.id)
  );
  const allCommunityCouples = [...commissionedPresenters, ...otherCommunityCouples];
  const activePriests = communityProfiles.filter(
    (p) =>
      p.entityType === 'clergy_religious' ||
      Boolean(p.religiousTitle) ||
      Boolean(p.religiousVocation)
  );

  // Filtered candidates for Modal 1
  const filteredCandidates = wkCandidates.filter((c) => {
    const q = candSearch.trim().toLowerCase();
    const matchesQ =
      !q ||
      c.husbandName.toLowerCase().includes(q) ||
      c.wifeName.toLowerCase().includes(q) ||
      (c.homeParish || '').toLowerCase().includes(q) ||
      (c.dietaryRestrictions || '').toLowerCase().includes(q);
    if (!matchesQ) return false;
    if (candFilter === 'confirmed') return c.pipelineStage === 'confirmed' || c.checkedIn;
    if (candFilter === 'inquired') return c.pipelineStage === 'inquired';
    if (candFilter === 'clergy') return c.applicantType === 'priest' || c.applicantType === 'religious';
    if (candFilter === 'assisted') return canSeeAssistanceFlag && Boolean(c.needsFinancialAssistance);
    return true;
  });

  const activeSelectedCand =
    wkCandidates.find((c) => c.id === selectedCandId) ?? filteredCandidates[0] ?? null;

  const activePortraitCand = portraitEditingCandId
    ? wkCandidates.find((c) => c.id === portraitEditingCandId) ?? null
    : null;

  const confirmedCount = wkCandidates.filter(
    (c) => c.pipelineStage === 'confirmed' || c.checkedIn
  ).length;
  const clergyCount = wkCandidates.filter(
    (c) => c.applicantType === 'priest' || c.applicantType === 'religious'
  ).length;
  const assistedCount = wkCandidates.filter((c) => Boolean(c.needsFinancialAssistance)).length;
  const liveInDefault = activeWeekend
    ? resolveWeekendMode(activeWeekend).startsWith('live_in')
    : true;
  const liveInCount = wkCandidates.filter((c) =>
    c.roomNumber ? c.roomNumber.toUpperCase() !== 'N/A' : liveInDefault
  ).length;
  const liveOutCount = Math.max(0, wkCandidates.length - liveInCount);

  const persistCandidateRegistration = async (
    updatedCand: CandidateCouple,
    prayerCoupleName?: string
  ) => {
    if (!hasRealPillar1FirebaseRole || !firebaseUser?.uid) return;
    const targetWk = weekendById.get(updatedCand.weekendId) ?? activeWeekend;
    if (!targetWk) return;
    try {
      const reg = candidateCoupleToWeekendRegistration(updatedCand, { prayerCoupleName });
      await upsertWeekendRegistrationInFirestore(targetWk, reg, firebaseUser.uid);
    } catch (err) {
      console.warn('Firestore registration sync failed:', err);
      notify(
        setM1StatusMsg,
        'Saved locally, but Cloud Firestore sync failed. Check Pillar 1 / ZET permissions.'
      );
    }
  };

  const handleSaveCandidateAdminEdit = (
    cand: CandidateCouple,
    patch: Partial<Omit<CandidateCouple, 'id' | 'weekendId'>>,
    prayerSelection: {
      mode: 'unchanged' | 'clear' | 'offer' | 'custom';
      offerId?: string;
      customName?: string;
      profileId?: string;
    }
  ) => {
    updateCandidateMinorDetails(cand.id, patch);

    let resolvedPrayerCoupleName: string | undefined;
    if (activeWeekend) {
      const nextFirstNames = firstNamesOnly(
        patch.husbandName ?? cand.husbandName,
        patch.wifeName ?? cand.wifeName,
        patch.husbandNickname ?? cand.husbandNickname,
        patch.wifeNickname ?? cand.wifeNickname
      );

      if (prayerSelection.mode === 'clear') {
        clearCandidatePrayerMatch(activeWeekend.id, cand.id);
        resolvedPrayerCoupleName = '';
      } else if (prayerSelection.mode === 'offer' && prayerSelection.offerId) {
        matchPrayerCoupleOffer(prayerSelection.offerId, cand.id, nextFirstNames);
        const matchedOffer = (prayerCoupleOffers ?? []).find(
          (o) => o.id === prayerSelection.offerId
        );
        resolvedPrayerCoupleName = matchedOffer?.prayerCoupleName;
      } else if (prayerSelection.mode === 'custom' && prayerSelection.customName) {
        const savedOffer = upsertPrayerCoupleOffer({
          weekendId: activeWeekend.id,
          prayerProfileId:
            prayerSelection.profileId ||
            `p1-custom-${normalizeCoupleKey(prayerSelection.customName).replace(/[^a-z0-9]+/g, '-')}`,
          prayerCoupleName: formatCoupleName(prayerSelection.customName),
          canAttendSalubong: false,
        });
        matchPrayerCoupleOffer(savedOffer.id, cand.id, nextFirstNames);
        resolvedPrayerCoupleName = savedOffer.prayerCoupleName;
      }
    }

    const mergedCandidate: CandidateCouple = {
      ...cand,
      ...patch,
      source: 'firestore_weekend_reg',
    };
    void persistCandidateRegistration(mergedCandidate, resolvedPrayerCoupleName);

    const displayLabel =
      (patch.applicantType ?? cand.applicantType) === 'priest' ||
      (patch.applicantType ?? cand.applicantType) === 'religious'
        ? patch.husbandName ?? cand.husbandName
        : formatCoupleName(patch.husbandName ?? cand.husbandName, patch.wifeName ?? cand.wifeName);

    notify(setM1StatusMsg, `Saved updates for ${displayLabel}.`);
  };

  const handleDeleteCandidate = async (
    cand: CandidateCouple,
    reason: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const actorRole = portalUser?.role || activeRole;
    const result = await deleteRegistrationAcrossFirestoreAndAudit({
      weekendId: cand.weekendId,
      registrationId: cand.id,
      applicantType: cand.applicantType,
      husbandName: cand.husbandName,
      wifeName: cand.wifeName,
      source: cand.source,
      reason,
      actorRole,
      existingAuditLogs: auditLogs,
    });

    if (!result.ok) {
      return {
        ok: false,
        error:
          result.error ||
          'Permission denied or unable to delete this registration in Cloud Firestore.',
      };
    }

    removeCandidate(cand.weekendId, cand.id, undefined, {
      reason,
      tombstoneKeys: result.tombstoneKeys,
    });

    if (selectedCandId === cand.id) {
      setSelectedCandId(null);
    }
    if (portraitEditingCandId === cand.id) {
      setPortraitEditingCandId(null);
    }

    const isClergy = cand.applicantType === 'priest' || cand.applicantType === 'religious';
    const displayLabel = isClergy
      ? cand.husbandName
      : formatCoupleName(cand.husbandName, cand.wifeName);
    const cameFromSheets =
      cand.source === 'google_sheets' || cand.id.startsWith('gforms-');

    notify(
      setM1StatusMsg,
      cameFromSheets
        ? `Removed ${displayLabel} and blocked future re-imports. Tip: this entry came from Google Sheets (Form responses 1) — you may also delete the raw test row in the spreadsheet if desired.`
        : `Removed ${displayLabel} from Cloud Firestore and recorded a zero-PII audit entry.`
    );

    return { ok: true };
  };

  const handleQuickAddCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    const targetWk = rosterTargetWeekend ?? activeWeekend;
    if (!targetWk || !quickHusband.trim() || !quickWife.trim()) return;
    const newCandidateInput: Omit<CandidateCouple, 'id'> = {
      weekendId: targetWk.id,
      applicantType: 'couple',
      husbandName: quickHusband.trim(),
      husbandNickname: quickHusband.trim().split(' ')[0],
      wifeName: quickWife.trim(),
      wifeNickname: quickWife.trim().split(' ')[0],
      contactNumber: '',
      homeParish: quickParish.trim() || 'Diocese of Parañaque',
      weddingAnniversary: '',
      dietaryRestrictions: 'None',
      medicalMobilityNotes: '',
      roomNumber: 'TBD',
      regFeeStatus: 'pending',
      amountPaid: 0,
      palancaReceived: false,
      pipelineStage: 'confirmed',
      sponsorCouple: '',
      loveLetterCount: 0,
      checkedIn: false,
      nametagIssued: false,
      roomKeyIssued: false,
      source: 'portal_manual',
      submittedAt: new Date().toISOString(),
    };
    addCandidate(newCandidateInput);
    const createdInStore = useCommunioStore.getState().candidates[0];
    if (createdInStore && createdInStore.weekendId === targetWk.id) {
      void persistCandidateRegistration(createdInStore);
    }
    setQuickHusband('');
    setQuickWife('');
    setQuickParish('');
    setShowQuickAdd(false);
    notify(setM1StatusMsg, 'Candidate couple added to Weekend roster.');
  };

  const handleSheetsSync = async () => {
    if (sheetsSyncing) return;
    setSheetsSyncing(true);
    try {
      const idToken = firebaseUser
        ? await firebaseUser.getIdToken().catch(() => null)
        : null;

      const buildHeaders = (oauthToken: string | null): Record<string, string> => {
        const headers: Record<string, string> = {};
        if (idToken) {
          headers['x-firebase-id-token'] = idToken;
        }
        if (oauthToken) {
          headers.Authorization = `Bearer ${oauthToken}`;
        } else if (idToken) {
          headers.Authorization = `Bearer ${idToken}`;
        }
        return headers;
      };

      const fetchSheetRows = async (oauthToken: string | null) => {
        const res = await fetch('/api/sheets/registrations?source=google_forms', {
          method: 'GET',
          credentials: 'same-origin',
          headers: buildHeaders(oauthToken),
        });
        const payload = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          configured?: boolean;
          needsReconnect?: boolean;
          error?: string;
          rows?: HarvestedSheetRegistrationRow[];
        };
        return { res, payload };
      };

      let { res, payload } = await fetchSheetRows(googleAccessToken);

      // If Sheets access requires user Google OAuth (or expired token), prompt reconnect once
      if ((!res.ok || !payload.ok || !payload.configured) && (payload.needsReconnect || !payload.configured)) {
        if (payload.needsReconnect) clearGoogleAccessToken();
        const connected = await connectGoogleSheets();
        if (connected.ok && connected.accessToken) {
          ({ res, payload } = await fetchSheetRows(connected.accessToken));
        } else if (connected.error) {
          notify(setM1StatusMsg, connected.error);
          return;
        }
      }

      if (!res.ok || !payload.ok) {
        if (res.status === 401 || res.status === 403) {
          notify(
            setM1StatusMsg,
            payload.error || 'Please sign in with a verified Pillar 1 or ZET account to sync Google Sheets.'
          );
        } else {
          notify(
            setM1StatusMsg,
            payload.error || 'Could not pull registrations from Master Directory right now.'
          );
        }
        return;
      }

      const allRows = Array.isArray(payload.rows) ? payload.rows : [];
      const postCutoffRows = allRows.filter((row) => isAfterNov30_2026(row.submittedAt));
      const historicalSkipped = allRows.length - postCutoffRows.length;

      const harvestedCandidates = postCutoffRows.map((row) => {
        const targetWeekendId = resolveWeekendIdForSheetRow(
          row,
          weekends,
          rosterTargetWeekend ?? activeWeekend
        );
        return mapGoogleFormsRowToCandidate(row, targetWeekendId);
      });

      let addedCount = 0;
      let skippedDuplicates = 0;
      let skippedTombstones = 0;
      useCommunioStore.setState((prev) => {
        const merged = mergeLiveCandidatesIntoStore(
          prev.candidates,
          harvestedCandidates,
          prev.weekends,
          {
            stripUpcomingSeeds: harvestedCandidates.length > 0,
            tombstoneKeys: prev.deletedRegistrationTombstones,
          }
        );
        addedCount = merged.addedCount;
        skippedDuplicates = merged.skippedDuplicates;
        skippedTombstones = merged.skippedTombstones;
        return { candidates: merged.candidates };
      });

      setLastSheetSyncLabel(
        addedCount > 0 ? `+${addedCount} New` : `${postCutoffRows.length} Live`
      );

      const tombstoneSuffix =
        skippedTombstones > 0
          ? `, ${skippedTombstones} previously deleted suppressed`
          : '';

      if (addedCount > 0) {
        notify(
          setM1StatusMsg,
          `Synced ${addedCount} new registration${addedCount === 1 ? '' : 's'} from Nov 30, 2026 onward${
            historicalSkipped > 0 ? ` (${historicalSkipped} earlier historical skipped${tombstoneSuffix})` : tombstoneSuffix ? ` (${skippedTombstones} previously deleted suppressed)` : ''
          }.`
        );
      } else if (postCutoffRows.length > 0) {
        notify(
          setM1StatusMsg,
          `Up to date — checked ${postCutoffRows.length} post-Nov 30, 2026 registration${
            postCutoffRows.length === 1 ? '' : 's'
          } (${skippedDuplicates} already in roster${tombstoneSuffix}).`
        );
      } else {
        notify(
          setM1StatusMsg,
          `Checked Form responses 1 — 0 registrations submitted after Nov 30, 2026 (${historicalSkipped} earlier rows skipped).`
        );
      }
    } catch {
      notify(setM1StatusMsg, 'Unable to reach Google Sheets sync endpoint.');
    } finally {
      setSheetsSyncing(false);
    }
  };

  const handleExportRosterCsv = () => {
    if (wkCandidates.length === 0) {
      notify(setM1StatusMsg, 'No candidates to export yet.');
      return;
    }
    const rows = [
      ['Husband', 'Wife', 'Parish', 'Stage', 'Room', 'Dietary Restrictions', 'Prayer Couple'],
      ...wkCandidates.map((c) => {
        const offer = wkPrayerOffers.find((o) => o.matchedCandidateId === c.id);
        return [
          c.husbandName,
          c.wifeName,
          c.homeParish || '',
          c.pipelineStage,
          c.roomNumber || 'TBD',
          c.dietaryRestrictions || 'None',
          offer ? formatCoupleName(offer.prayerCoupleName) : 'Unassigned',
        ];
      }),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wwme-roster-${activeWeekend?.startDate || 'weekend'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(setM1StatusMsg, 'Roster exported to CSV.');
  };

  const handleFinanceHandoff = () => {
    if (!canSeeAssistanceFlag || !activeWeekend) return;
    addPortalNotification({
      recipientRoles: ['pillar_structure', 'zet_couple', 'zet_priest'],
      eventType: 'general',
      title: `Pillar 4 Finance Handoff — ${formatWeekendName(activeWeekend.startDate)}`,
      message: `Pillar 1 flagged ${assistedCount} assisted couple(s) and ${confirmedCount} confirmed attendees for stewardship review.`,
      weekendCode: formatWeekendName(activeWeekend.startDate),
      href: '/structure/finance/weekends',
      channelsDispatched: ['in_app'],
    });
    notify(setM1StatusMsg, 'Finance handoff sent to Pillar 4 Finance & ZET.');
  };

  // Modal 2: Presenting Team slots (Decoupled from Admin Couple!)
  const rookieNames = activeWeekend
    ? rookieWeekendRecords
        .filter((r) => r.weekendId === activeWeekend.id)
        .map((r) => formatCoupleName(r.presentingCoupleName))
    : [];

  const teamSlots = activeWeekend
    ? [
        {
          key: 'presentingCouple1' as const,
          setLabel: 'Set 1',
          roleLabel: 'Presenting Couple · Set 1',
          subLabel: 'Talks 1 & 4',
          kind: 'couple' as const,
          name: activeWeekend.presentingCouple1 || '',
          talks: ['t1', 't4'],
        },
        {
          key: 'presentingCouple2' as const,
          setLabel: 'Set 2',
          roleLabel: 'Presenting Couple · Set 2',
          subLabel: 'Talks 3 & 7',
          kind: 'couple' as const,
          name: activeWeekend.presentingCouple2 || '',
          talks: ['t3', 't7'],
        },
        {
          key: 'presentingCouple3' as const,
          setLabel: 'Set 3',
          roleLabel: 'Presenting Couple · Set 3',
          subLabel: 'Talks 5 & 8 · Typical Admin Slot',
          kind: 'couple' as const,
          name: activeWeekend.presentingCouple3 || '',
          talks: ['t5', 't8'],
        },
        {
          key: 'presentingPriest' as const,
          setLabel: 'Priest',
          roleLabel: 'Presenting Priest',
          subLabel: 'Talks 2 & 6',
          kind: 'priest' as const,
          name: activeWeekend.presentingPriest || '',
          talks: ['t2', 't6'],
        },
      ]
    : [];

  const assignedSlotsCount = teamSlots.filter((s) => Boolean(s.name.trim())).length;
  const currentAdminCouple = activeWeekend?.adminCouple?.trim() || '';
  const currentAdminKey = normalizeCoupleKey(currentAdminCouple);

  const handleAssignTeamSlot = (
    slotKey: 'presentingCouple1' | 'presentingCouple2' | 'presentingCouple3' | 'presentingPriest',
    value: string,
    roleLabel: string
  ) => {
    if (!activeWeekend || !canManagePillar1) return;
    const trimmed = value.trim();
    const patch: Partial<Omit<WeekendBatch, 'id'>> = {
      [slotKey]: trimmed,
    };
    // If assigning Set 3 and no Admin Couple is designated yet, default-designate Set 3 as Admin
    if (slotKey === 'presentingCouple3' && trimmed && !activeWeekend.adminCouple?.trim()) {
      patch.adminCouple = trimmed;
      updateWeekendMinorDetails(activeWeekend.id, patch);
      notify(
        setTeamStatusMsg,
        `Assigned ${formatCoupleName(trimmed)} to ${roleLabel} & designated as Admin Couple.`
      );
      return;
    }
    updateWeekendMinorDetails(activeWeekend.id, patch);
    notify(
      setTeamStatusMsg,
      trimmed
        ? `Assigned ${slotKey === 'presentingPriest' ? trimmed : formatCoupleName(trimmed)} to ${roleLabel}.`
        : `Cleared ${roleLabel}.`
    );
  };

  const handleAssignAdminCouple = (value: string) => {
    if (!activeWeekend || !canManagePillar1) return;
    const trimmed = value.trim();
    updateWeekendMinorDetails(activeWeekend.id, { adminCouple: trimmed });
    notify(
      setTeamStatusMsg,
      trimmed
        ? `Designated ${formatCoupleName(trimmed)} as Weekend Admin Couple.`
        : 'Cleared Weekend Admin Couple designation.'
    );
  };

  // Modal 3 helpers (Strict First-Names-Only Privacy!)
  const pairingRows = wkCandidates.map((cand) => {
    const matchedOffer = wkPrayerOffers.find((o) => o.matchedCandidateId === cand.id) ?? null;
    const firstLabel = firstNamesOnly(
      cand.husbandName,
      cand.wifeName,
      cand.husbandNickname,
      cand.wifeNickname
    );
    return {
      cand,
      firstLabel,
      matchedOffer,
      welcomeDone: Boolean(welcomeCallsDone[cand.id]),
    };
  });

  const matchedPairsCount = pairingRows.filter((r) => Boolean(r.matchedOffer)).length;
  const lettersCollected = wkCandidates.filter((c) => c.palancaReceived).length;
  const welcomeDoneCount = pairingRows.filter((r) => r.welcomeDone).length;

  const filteredPairings = pairingRows.filter((r) => {
    const q = prayerSearch.trim().toLowerCase();
    if (
      q &&
      !r.firstLabel.toLowerCase().includes(q) &&
      !(r.matchedOffer?.prayerCoupleName || '').toLowerCase().includes(q)
    ) {
      return false;
    }
    if (prayerFilter === 'unmatched') return !r.matchedOffer;
    if (prayerFilter === 'letters_pending') return !r.cand.palancaReceived;
    return true;
  });

  const handleAutoMatchPrayerPairs = () => {
    const unmatchedOffers = wkPrayerOffers.filter((o) => !o.matchedCandidateId);
    const unmatchedCands = pairingRows.filter((r) => !r.matchedOffer);
    let count = 0;
    for (let i = 0; i < Math.min(unmatchedOffers.length, unmatchedCands.length); i++) {
      matchPrayerCoupleOffer(
        unmatchedOffers[i].id,
        unmatchedCands[i].cand.id,
        unmatchedCands[i].firstLabel
      );
      count++;
    }
    notify(
      setPrayerStatusMsg,
      count > 0
        ? `Auto-matched ${count} Prayer Couple pair(s) (first names only).`
        : 'All available Prayer Couple offers are already paired.'
    );
  };

  // Modal 4 helpers
  const daysToGo = activeWeekend
    ? Math.max(
        0,
        Math.ceil(
          (new Date(`${activeWeekend.startDate}T00:00:00`).getTime() - mountNowMs) /
            (1000 * 60 * 60 * 24)
        )
      )
    : 0;
  const roomsAssignedCount = wkCandidates.filter(
    (c) => c.roomNumber && c.roomNumber !== 'TBD' && c.roomNumber !== 'N/A'
  ).length;
  const salubongCount = wkPrayerOffers.filter((o) => o.canAttendSalubong).length;
  const adminReportStatus = activeWeekend
    ? readLocalAdminReportDraft(activeWeekend.id)?.status ?? 'draft'
    : 'draft';

  const handleGraduateAllToPillar3 = () => {
    const targetCircleId = loveCircles[0]?.id ?? 'lc-default';
    let graduated = 0;
    for (const c of wkCandidates) {
      if (!c.graduatedToDirectory) {
        graduateCandidateToDirectory(c.id, targetCircleId);
        graduated++;
      }
    }
    notify(
      setHandoffStatusMsg,
      graduated > 0
        ? `Handed off ${graduated} graduate couple(s) to Pillar 3 Kindling the Flame (4th-Night & Bridging).`
        : 'All candidates are already handed off to Pillar 3 Kindling the Flame.'
    );
  };

  return (
    <>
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
                ? 'fixed left-1/2 top-1/2 z-[61] -translate-x-1/2 -translate-y-1/2 flex w-[calc(100vw-1rem)] sm:w-[calc(100vw-1.5rem)] max-w-lg max-h-[90svh] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl'
                : 'fixed left-1/2 top-1/2 z-[61] -translate-x-1/2 -translate-y-1/2 flex w-[92vw] max-w-5xl max-h-[88svh] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl'
            }
          >
            {/* Slim Sticky Header */}
            <div className="shrink-0 border-b border-gray-100 bg-gradient-to-r from-[#FFFDF7] to-white px-3.5 py-2 sm:px-6 sm:py-3.5">
              <div className="flex items-center justify-between gap-2 min-w-0">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className={`text-xs font-semibold uppercase tracking-wider truncate ${meta.accentText}`}>
                    {meta.badge}
                  </p>
                  <Dialog.Title className="font-heading text-base sm:text-xl font-medium lowercase text-[#1A1C1E] leading-tight truncate">
                    {meta.title}
                  </Dialog.Title>
                  <Dialog.Description className="text-xs sm:text-sm text-[#53565A] truncate">
                    {meta.subtitle} · {weekendTitle}
                  </Dialog.Description>
                </div>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Close modal"
                    className="inline-flex min-h-[44px] min-w-[44px] -mr-1.5 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-[#CB333B]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </Dialog.Close>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 min-h-0 min-w-0 overflow-x-clip overflow-y-auto overscroll-contain px-3.5 py-2.5 sm:px-6 sm:py-4 space-y-2.5 sm:space-y-3">
              {/* ================= MODAL 1: ANSWERING THE CALL (CANDIDATES & ROSTER) ================= */}
              {modalKey === 'pillar1_candidates_roster' && (
                <>
                  {/* 4 Compact Single-Row Stat Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                    <div className="min-w-0 rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-2.5 sm:p-3">
                      <p className="truncate text-xs font-medium text-[#007a82]">Confirmed</p>
                      <p className="truncate text-base sm:text-lg font-semibold text-[#1A1C1E] tabular-nums">
                        {confirmedCount}
                        <span className="hidden sm:inline text-xs font-normal text-[#53565A]">
                          {' '}({liveInCount} in/{liveOutCount} out)
                        </span>
                      </p>
                    </div>
                    <div className="min-w-0 rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5 sm:p-3">
                      <p className="truncate text-xs font-medium text-[#53565A]">Clergy</p>
                      <p className="truncate text-base sm:text-lg font-semibold text-[#1A1C1E] tabular-nums">
                        {clergyCount}
                      </p>
                    </div>
                    {canSeeAssistanceFlag ? (
                      <div className="min-w-0 rounded-xl border border-[#F0B323]/40 bg-[#FFFDF4] p-2.5 sm:p-3">
                        <p className="truncate text-xs font-medium text-[#8C6400]">Assisted</p>
                        <p className="truncate text-base sm:text-lg font-semibold text-[#1A1C1E] tabular-nums">
                          {assistedCount}
                        </p>
                      </div>
                    ) : (
                      <div className="min-w-0 rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5 sm:p-3">
                        <p className="truncate text-xs font-medium text-[#53565A]">Checked In</p>
                        <p className="truncate text-base sm:text-lg font-semibold text-[#1A1C1E] tabular-nums">
                          {wkCandidates.filter((c) => c.checkedIn).length}
                        </p>
                      </div>
                    )}
                    <div className="min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 sm:p-3">
                      <p className="truncate text-xs font-medium text-emerald-800">Sync</p>
                      <p className="truncate text-base sm:text-lg font-semibold text-emerald-900">
                        {sheetsSyncing
                          ? 'Syncing…'
                          : lastSheetSyncLabel || (hasLiveRegistrationsSync ? 'Live' : 'Ready')}
                      </p>
                    </div>
                  </div>

                  {effectiveSyncNotice && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50/90 px-3 py-1.5 text-xs font-medium text-amber-900">
                      {effectiveSyncNotice}
                    </div>
                  )}

                  {m1StatusMsg && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                      {m1StatusMsg}
                    </div>
                  )}

                  {/* Portrait Mode: Full-Height Overlay Sheet for Couple Editor */}
                  {isPortrait && activePortraitCand ? (
                    <div className="absolute inset-0 z-20 flex flex-col bg-[#FAF9F6]">
                      <div className="shrink-0 flex items-center justify-between gap-2 border-b border-gray-200 bg-white px-3.5 py-2">
                        <button
                          type="button"
                          onClick={() => setPortraitEditingCandId(null)}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#007a82]"
                        >
                          <ArrowLeft className="h-4 w-4 shrink-0" />
                          <span>Back to Couples</span>
                        </button>
                        <span className="truncate text-xs font-medium text-[#53565A]">
                          {activePortraitCand.applicantType === 'priest' ||
                          activePortraitCand.applicantType === 'religious'
                            ? activePortraitCand.husbandName
                            : formatCoupleName(
                                activePortraitCand.husbandName,
                                activePortraitCand.wifeName
                              )}
                        </span>
                      </div>
                      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 py-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
                        <CandidateAdminEditor
                          key={activePortraitCand.id}
                          candidate={activePortraitCand}
                          canEdit={canManagePillar1}
                          canSeeAssistanceFlag={canSeeAssistanceFlag}
                          canSeeFinancial={canSeeFinancial}
                          matchedOffer={
                            wkPrayerOffers.find((o) => o.matchedCandidateId === activePortraitCand.id) ??
                            null
                          }
                          wkPrayerOffers={wkPrayerOffers}
                          communityCouples={allCommunityCouples}
                          onSave={(patch, prayerSelection) => {
                            handleSaveCandidateAdminEdit(activePortraitCand, patch, prayerSelection);
                          }}
                          canDelete={canManagePillar1}
                          onDelete={(reason) => handleDeleteCandidate(activePortraitCand, reason)}
                          onTriggerFinanceHandoff={handleFinanceHandoff}
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Weekend Batch Selector + Search/Filter Toolbar */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <select
                          aria-label="Select upcoming Weekend batch"
                          value={
                            selectedRosterWeekendId === 'default'
                              ? activeWeekend?.id ?? 'all_upcoming'
                              : selectedRosterWeekendId
                          }
                          onChange={(e) => {
                            setSelectedRosterWeekendId(e.target.value);
                            setSelectedCandId(null);
                            setPortraitEditingCandId(null);
                          }}
                          className="h-9 max-w-full shrink-0 rounded-xl border border-[#00A3AD]/40 bg-[#F2FBFB] px-2.5 text-xs font-semibold text-[#007a82] focus:border-[#00A3AD] focus:outline-none"
                        >
                          {upcomingWeekends.map((w) => {
                            const count = candidates.filter((c) => c.weekendId === w.id).length;
                            const shortLabel = formatWeekendName(w.startDate).replace(
                              /^WWME DOP\s+/i,
                              ''
                            );
                            return (
                              <option key={w.id} value={w.id}>
                                {shortLabel} ({count})
                              </option>
                            );
                          })}
                          <option value="all_upcoming">
                            All Upcoming (
                            {candidates.filter((c) => upcomingWeekendIdSet.has(c.weekendId)).length})
                          </option>
                        </select>
                        <div className="relative min-w-[140px] flex-1">
                          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                          <input
                            type="text"
                            value={candSearch}
                            onChange={(e) => setCandSearch(e.target.value)}
                            placeholder="Search couple, priest, parish..."
                            className="h-9 w-full min-w-0 rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs text-[#1A1C1E] focus:border-[#00A3AD] focus:outline-none"
                          />
                        </div>
                        <select
                          aria-label="Filter candidates"
                          value={candFilter}
                          onChange={(e) => setCandFilter(e.target.value as typeof candFilter)}
                          className="h-9 shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A] focus:outline-none"
                        >
                          <option value="all">All</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="inquired">Inquired</option>
                          <option value="clergy">Clergy</option>
                          {canSeeAssistanceFlag && <option value="assisted">Assisted</option>}
                        </select>
                        {canManagePillar1 && (
                          <button
                            type="button"
                            onClick={() => setShowQuickAdd((p) => !p)}
                            className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#00A3AD] px-3 text-xs font-semibold text-white hover:bg-[#00868e]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add</span>
                          </button>
                        )}
                      </div>

                      {canManagePillar1 && showQuickAdd && (
                        <form
                          onSubmit={handleQuickAddCandidate}
                          className="grid grid-cols-1 gap-2 rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-3 sm:grid-cols-4"
                        >
                          <input
                            type="text"
                            required
                            value={quickHusband}
                            onChange={(e) => setQuickHusband(e.target.value)}
                            placeholder="Husband Name *"
                            className="min-h-[40px] rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                          />
                          <input
                            type="text"
                            required
                            value={quickWife}
                            onChange={(e) => setQuickWife(e.target.value)}
                            placeholder="Wife Name *"
                            className="min-h-[40px] rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                          />
                          <input
                            type="text"
                            value={quickParish}
                            onChange={(e) => setQuickParish(e.target.value)}
                            placeholder="Parish / Notes"
                            className="min-h-[40px] rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                          />
                          <button
                            type="submit"
                            className="min-h-[40px] cursor-pointer rounded-lg bg-[#00A3AD] px-3 text-xs font-semibold text-white hover:bg-[#00868e]"
                          >
                            Save Couple
                          </button>
                        </form>
                      )}

                      {isPortrait ? (
                        <div className="space-y-2">
                          {canManagePillar1 && filteredCandidates.length > 0 && (
                            <p className="text-xs text-[#53565A]">
                              Tap any couple card below to edit status, prayer couple, dietary
                              restrictions, rooming, and notes.
                            </p>
                          )}
                          {filteredCandidates.length === 0 ? (
                            <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]">
                              No candidates match your filter.
                            </p>
                          ) : (
                            filteredCandidates.map((c) => {
                              const isClergy =
                                c.applicantType === 'priest' || c.applicantType === 'religious';
                              const matchedOffer = wkPrayerOffers.find(
                                (o) => o.matchedCandidateId === c.id
                              );
                              const hasDietNote =
                                Boolean(c.dietaryRestrictions?.trim()) &&
                                c.dietaryRestrictions.trim().toLowerCase() !== 'none';
                              return (
                                <div
                                  key={c.id}
                                  role="button"
                                  tabIndex={0}
                                  onClick={() => {
                                    setSelectedCandId(c.id);
                                    setPortraitEditingCandId(c.id);
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      setSelectedCandId(c.id);
                                      setPortraitEditingCandId(c.id);
                                    }
                                  }}
                                  className="cursor-pointer rounded-xl border border-gray-200 bg-white p-3 space-y-1.5 transition-colors hover:border-[#00A3AD]/60 hover:bg-[#F2FBFB]/40"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="min-w-0 flex-1 text-sm font-semibold text-[#1A1C1E] break-words">
                                      {isClergy
                                        ? c.husbandName
                                        : formatCoupleName(c.husbandName, c.wifeName)}
                                    </p>
                                    <span className="shrink-0 rounded-full border border-[#00A3AD]/35 bg-[#F2FBFB] px-2.5 py-1 text-xs font-semibold text-[#007a82]">
                                      {c.pipelineStage.replace(/_/g, ' ')}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#53565A]">
                                    <span>{c.homeParish || 'Diocese of Parañaque'}</span>
                                    <span>· Room: {c.roomNumber || 'TBD'}</span>
                                    {matchedOffer && (
                                      <span className="text-[#B54638] font-medium">
                                        · Prayer: {formatCoupleName(matchedOffer.prayerCoupleName)}
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                    {isAllUpcomingSelected && (
                                      <span className="rounded-full bg-[#00A3AD]/12 px-2 py-0.5 text-xs font-semibold text-[#007a82]">
                                        {weekendById.get(c.weekendId)
                                          ? formatWeekendName(
                                              weekendById.get(c.weekendId)!.startDate
                                            ).replace(/^WWME DOP\s+/i, '')
                                          : c.weekendId}
                                      </span>
                                    )}
                                    {isClergy && (
                                      <span className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-800">
                                        Clergy
                                      </span>
                                    )}
                                    {hasDietNote && (
                                      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                                        Diet: {c.dietaryRestrictions}
                                      </span>
                                    )}
                                    {canSeeFinancial && c.regFeeStatus === 'paid' && (
                                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                                        Paid
                                      </span>
                                    )}
                                    {canSeeAssistanceFlag && c.needsFinancialAssistance && (
                                      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                                        Assisted
                                      </span>
                                    )}
                                    <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[#007a82]">
                                      <Edit3 className="h-3 w-3" />
                                      {canManagePillar1 ? 'Edit' : 'View'}
                                    </span>
                                    {canManagePillar1 && c.pipelineStage !== 'confirmed' && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          updateCandidatePipelineStage(c.id, 'confirmed');
                                          void persistCandidateRegistration({
                                            ...c,
                                            pipelineStage: 'confirmed',
                                            source: 'firestore_weekend_reg',
                                          });
                                        }}
                                        className="inline-flex h-8 cursor-pointer items-center rounded-lg bg-[#00A3AD] px-2.5 text-xs font-semibold text-white"
                                      >
                                        Confirm
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      ) : (
                        <div className="grid grid-cols-12 gap-5 items-start">
                          <div className="col-span-7 overflow-hidden rounded-xl border border-gray-200 bg-white">
                            <div className="border-b border-gray-100 bg-[#FAF9F6] px-3.5 py-2 text-xs font-medium text-[#53565A] flex items-center justify-between">
                              <span>
                                {filteredCandidates.length} Candidate
                                {filteredCandidates.length === 1 ? '' : 's'}
                              </span>
                              <span>
                                {canManagePillar1
                                  ? 'Click a couple to edit details →'
                                  : 'Click a couple to inspect →'}
                              </span>
                            </div>
                            <div className="max-h-[54vh] overflow-y-auto divide-y divide-gray-100">
                              {filteredCandidates.length === 0 ? (
                                <p className="p-5 text-center text-xs text-[#53565A]">
                                  No candidates match your filter.
                                </p>
                              ) : (
                                filteredCandidates.map((c) => {
                                  const isSelected = activeSelectedCand?.id === c.id;
                                  const isClergy =
                                    c.applicantType === 'priest' || c.applicantType === 'religious';
                                  const matchedOffer = wkPrayerOffers.find(
                                    (o) => o.matchedCandidateId === c.id
                                  );
                                  const hasDietNote =
                                    Boolean(c.dietaryRestrictions?.trim()) &&
                                    c.dietaryRestrictions.trim().toLowerCase() !== 'none';
                                  return (
                                    <button
                                      key={c.id}
                                      type="button"
                                      onClick={() => setSelectedCandId(c.id)}
                                      className={`flex w-full cursor-pointer items-start justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors ${
                                        isSelected
                                          ? 'bg-[#F2FBFB] border-l-2 border-l-[#00A3AD]'
                                          : 'hover:bg-[#FAF9F6]'
                                      }`}
                                    >
                                      <div className="min-w-0 flex-1 space-y-0.5">
                                        <p className="truncate font-semibold text-[#1A1C1E]">
                                          {isClergy
                                            ? c.husbandName
                                            : formatCoupleName(c.husbandName, c.wifeName)}
                                        </p>
                                        <p className="truncate text-xs text-[#53565A]">
                                          {c.homeParish || 'Diocese of Parañaque'} · Room{' '}
                                          {c.roomNumber || 'TBD'}
                                        </p>
                                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                          {isAllUpcomingSelected && (
                                            <span className="rounded bg-[#00A3AD]/12 px-1.5 py-0.5 font-semibold text-[#007a82]">
                                              {weekendById.get(c.weekendId)
                                                ? formatWeekendName(
                                                    weekendById.get(c.weekendId)!.startDate
                                                  ).replace(/^WWME DOP\s+/i, '')
                                                : c.weekendId}
                                            </span>
                                          )}
                                          {matchedOffer && (
                                            <span className="font-medium text-[#B54638]">
                                              Prayer: {formatCoupleName(matchedOffer.prayerCoupleName)}
                                            </span>
                                          )}
                                          {hasDietNote && (
                                            <span className="rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-800">
                                              Diet: {c.dietaryRestrictions}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                      <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                                        {canSeeAssistanceFlag && c.needsFinancialAssistance && (
                                          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                                            Assisted
                                          </span>
                                        )}
                                        {canSeeFinancial && c.regFeeStatus === 'paid' && (
                                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                                            Paid
                                          </span>
                                        )}
                                        <span className="rounded-full border border-[#00A3AD]/35 bg-white px-2.5 py-1 text-xs font-semibold text-[#007a82]">
                                          {c.pipelineStage.replace(/_/g, ' ')}
                                        </span>
                                      </div>
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          </div>

                          {/* Right Pane: Full Pillar 1 Admin Couple Editor */}
                          <div className="col-span-5 rounded-xl border border-gray-200 bg-[#FAF9F6] p-3.5 max-h-[58vh] overflow-y-auto">
                            {activeSelectedCand ? (
                              <CandidateAdminEditor
                                key={activeSelectedCand.id}
                                candidate={activeSelectedCand}
                                canEdit={canManagePillar1}
                                canSeeAssistanceFlag={canSeeAssistanceFlag}
                                canSeeFinancial={canSeeFinancial}
                                matchedOffer={
                                  wkPrayerOffers.find(
                                    (o) => o.matchedCandidateId === activeSelectedCand.id
                                  ) ?? null
                                }
                                wkPrayerOffers={wkPrayerOffers}
                                communityCouples={allCommunityCouples}
                                onSave={(patch, prayerSelection) =>
                                  handleSaveCandidateAdminEdit(
                                    activeSelectedCand,
                                    patch,
                                    prayerSelection
                                  )
                                }
                                canDelete={canManagePillar1}
                                onDelete={(reason) =>
                                  handleDeleteCandidate(activeSelectedCand, reason)
                                }
                                onTriggerFinanceHandoff={handleFinanceHandoff}
                              />
                            ) : (
                              <p className="text-xs text-[#53565A]">
                                Select a candidate couple to view or edit their details.
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </>
              )}

              {/* ================= MODAL 2: GUIDING THE JOURNEY (PRESENTING TEAM) ================= */}
              {modalKey === 'pillar1_presenting_team' && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                    <div className="min-w-0 rounded-xl border border-[#F0B323]/45 bg-[#FFFDF4] p-2.5 sm:p-3">
                      <p className="truncate text-xs font-medium text-[#8C6400]">Team</p>
                      <p className="truncate text-base sm:text-lg font-semibold text-[#1A1C1E] tabular-nums">
                        {assignedSlotsCount}/4
                      </p>
                    </div>
                    <div className="min-w-0 rounded-xl border border-[#F0B323]/55 bg-[#FFF8E1] p-2.5 sm:p-3">
                      <p className="truncate text-xs font-medium text-[#8C6400]">Admin</p>
                      <p className="truncate text-xs sm:text-sm font-semibold text-[#1A1C1E]">
                        {currentAdminCouple ? formatCoupleName(currentAdminCouple) : 'Open'}
                      </p>
                    </div>
                    <div className="min-w-0 rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-2.5 sm:p-3">
                      <p className="truncate text-xs font-medium text-[#007a82]">Talks</p>
                      <p className="truncate text-base sm:text-lg font-semibold text-[#1A1C1E] tabular-nums">
                        {talkReadyIds.length}/{AO2019_TALK_CHECKLIST.length}
                      </p>
                    </div>
                    <div className="min-w-0 rounded-xl border border-[#CB333B]/30 bg-[#FFF5F5] p-2.5 sm:p-3">
                      <p className="truncate text-xs font-medium text-[#CB333B]">Rookie</p>
                      <p className="truncate text-xs sm:text-sm font-semibold text-[#1A1C1E]">
                        {rookieNames.length > 0 ? rookieNames[0] : 'None'}
                      </p>
                    </div>
                  </div>

                  {teamStatusMsg && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                      {teamStatusMsg}
                    </div>
                  )}

                  {/* Independent Admin Couple Designation Banner (Decoupled from Talk Sets!) */}
                  {activeWeekend && (
                    <div className="rounded-xl border border-[#F0B323]/55 bg-[#FFFDF4] p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Crown className="h-4 w-4 shrink-0 text-[#B7791F]" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#1A1C1E]">
                              Weekend Admin Couple{' '}
                              <span className="font-normal text-[#8C6400]">
                                (independent of Talk Set)
                              </span>
                            </p>
                            <p className="text-xs text-[#53565A]">
                              Usually the most experienced couple presenting Set 3, though they may
                              also present Set 1 or Set 2.
                            </p>
                          </div>
                        </div>
                        {currentAdminCouple && canManagePillar1 && (
                          <button
                            type="button"
                            onClick={() => handleAssignAdminCouple('')}
                            className="shrink-0 cursor-pointer rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-[#53565A] hover:border-[#CB333B] hover:text-[#CB333B]"
                          >
                            Clear Admin
                          </button>
                        )}
                      </div>

                      {canManagePillar1 ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label="Designate Weekend Admin Couple"
                            value={
                              allCommunityCouples.some(
                                (p) => normalizeCoupleKey(p.displayName) === currentAdminKey
                              )
                                ? allCommunityCouples.find(
                                    (p) => normalizeCoupleKey(p.displayName) === currentAdminKey
                                  )?.displayName ?? ''
                                : teamSlots.some(
                                      (s) =>
                                        s.kind === 'couple' &&
                                        normalizeCoupleKey(s.name) === currentAdminKey
                                    )
                                  ? currentAdminCouple
                                  : ''
                            }
                            onChange={(e) => {
                              if (e.target.value === '__custom__') {
                                setCustomSlotKey('adminCouple');
                                setCustomSlotValue(currentAdminCouple);
                                return;
                              }
                              handleAssignAdminCouple(e.target.value);
                            }}
                            className="h-9 min-w-[210px] flex-1 rounded-lg border border-[#F0B323]/60 bg-white px-2.5 text-xs text-[#1A1C1E]"
                          >
                            <option value="">
                              {currentAdminCouple
                                ? `Current Admin: ${formatCoupleName(currentAdminCouple)}`
                                : 'Select Weekend Admin Couple…'}
                            </option>
                            {teamSlots.some((s) => s.kind === 'couple' && s.name.trim()) && (
                              <optgroup label="Assigned Presenting Couples (Recommended: Set 3)">
                                {[teamSlots[2], teamSlots[1], teamSlots[0]]
                                  .filter((s) => s && s.name.trim())
                                  .map((s) => (
                                    <option key={`admin-${s.key}`} value={s.name}>
                                      {formatCoupleName(s.name)} — {s.setLabel}
                                      {s.key === 'presentingCouple3' ? ' (Recommended)' : ''}
                                    </option>
                                  ))}
                              </optgroup>
                            )}
                            {commissionedPresenters.length > 0 && (
                              <optgroup label="Commissioned Presenting Couples">
                                {commissionedPresenters.map((p) => (
                                  <option key={`admin-cp-${p.id}`} value={p.displayName}>
                                    {formatCoupleName(p.displayName)}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            {otherCommunityCouples.length > 0 && (
                              <optgroup label="Other Community Couples">
                                {otherCommunityCouples.slice(0, 50).map((p) => (
                                  <option key={`admin-other-${p.id}`} value={p.displayName}>
                                    {formatCoupleName(p.displayName)}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            <option value="__custom__">+ Type Custom Admin Couple Name…</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              setCustomSlotKey(customSlotKey === 'adminCouple' ? null : 'adminCouple');
                              setCustomSlotValue(currentAdminCouple);
                            }}
                            className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#F0B323]/60 bg-white px-2.5 text-xs font-semibold text-[#8C6400] hover:bg-[#FFF8E1]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Custom
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs font-semibold text-[#1A1C1E]">
                          Designated Admin:{' '}
                          {currentAdminCouple ? formatCoupleName(currentAdminCouple) : 'TBA'}
                        </p>
                      )}

                      {canManagePillar1 && customSlotKey === 'adminCouple' && (
                        <div className="flex items-center gap-1.5 pt-1">
                          <input
                            type="text"
                            value={customSlotValue}
                            onChange={(e) => setCustomSlotValue(e.target.value)}
                            placeholder="Enter Admin Couple name (e.g. Rico ❤️ Grace)"
                            className="h-9 flex-1 rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              handleAssignAdminCouple(customSlotValue);
                              setCustomSlotKey(null);
                              setCustomSlotValue('');
                            }}
                            className="h-9 shrink-0 cursor-pointer rounded-lg bg-[#F0B323] px-3 text-xs font-semibold text-slate-900"
                          >
                            Save
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {isPortrait && (
                    <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-0.5">
                      {(
                        [
                          ['all', 'All Team'],
                          ['couples', 'Couples'],
                          ['priest', 'Priest'],
                          ['talks', 'Talk Checklist'],
                        ] as const
                      ).map(([k, label]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setTeamFilter(k)}
                          className={`h-8 shrink-0 cursor-pointer rounded-full px-3 text-xs font-medium whitespace-nowrap ${
                            teamFilter === k
                              ? 'bg-[#F0B323] text-slate-900 font-semibold'
                              : 'border border-gray-200 bg-white text-[#53565A]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className={isPortrait ? 'space-y-3' : 'grid grid-cols-12 gap-5'}>
                    {(!isPortrait || teamFilter !== 'talks') && (
                      <div className={isPortrait ? 'space-y-2' : 'col-span-6 space-y-2.5'}>
                        {teamSlots
                          .filter((s) => {
                            if (!isPortrait || teamFilter === 'all') return true;
                            if (teamFilter === 'couples') return s.kind === 'couple';
                            return s.kind === 'priest';
                          })
                          .map((slot) => {
                            const isCoupleSlot = slot.kind === 'couple';
                            const isThisSlotAdmin =
                              isCoupleSlot &&
                              Boolean(slot.name.trim()) &&
                              Boolean(currentAdminKey) &&
                              normalizeCoupleKey(slot.name) === currentAdminKey;

                            const matchedProfile = isCoupleSlot
                              ? allCommunityCouples.find(
                                  (p) =>
                                    normalizeCoupleKey(p.displayName) ===
                                    normalizeCoupleKey(slot.name)
                                )
                              : activePriests.find(
                                  (p) =>
                                    p.displayName.trim().toLowerCase() ===
                                    slot.name.trim().toLowerCase()
                                );

                            return (
                              <div
                                key={slot.key}
                                className={`rounded-xl border p-3 space-y-2 ${
                                  isThisSlotAdmin
                                    ? 'border-[#F0B323] bg-[#FFFDF4]'
                                    : 'border-gray-200 bg-white'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-xs font-semibold text-[#8C6400]">
                                      {slot.roleLabel}
                                    </p>
                                    <p className="text-xs text-[#53565A]">{slot.subLabel}</p>
                                  </div>
                                  <div className="flex shrink-0 items-center gap-1.5">
                                    {isThisSlotAdmin && (
                                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F0B323] px-2.5 py-1 text-xs font-semibold text-slate-900">
                                        <Crown className="h-3 w-3" />
                                        Admin
                                      </span>
                                    )}
                                    <span className="rounded-full bg-[#FFFDF4] border border-[#F0B323]/40 px-2.5 py-1 text-xs font-medium text-[#8C6400]">
                                      {slot.talks.length} Talks
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between gap-2">
                                  <p className="min-w-0 flex-1 text-sm font-semibold text-[#1A1C1E] break-words">
                                    {slot.name
                                      ? isCoupleSlot
                                        ? formatCoupleName(slot.name)
                                        : slot.name
                                      : 'Open Slot · TBA'}
                                  </p>
                                  {canManagePillar1 && isCoupleSlot && slot.name.trim() && !isThisSlotAdmin && (
                                    <button
                                      type="button"
                                      onClick={() => handleAssignAdminCouple(slot.name)}
                                      className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#F0B323]/60 bg-[#FFF8E1] px-2 text-xs font-semibold text-[#8C6400] hover:bg-[#F0B323]/30"
                                    >
                                      <Crown className="h-3 w-3" />
                                      Set as Admin
                                    </button>
                                  )}
                                </div>

                                {activeWeekend && canManagePillar1 && (
                                  <div className="space-y-1.5">
                                    <div className="flex items-center gap-1.5">
                                      <select
                                        aria-label={`Assign ${slot.roleLabel}`}
                                        value={matchedProfile?.displayName ?? ''}
                                        onChange={(e) => {
                                          if (e.target.value === '__custom__') {
                                            setCustomSlotKey(slot.key);
                                            setCustomSlotValue(slot.name);
                                            return;
                                          }
                                          handleAssignTeamSlot(
                                            slot.key,
                                            e.target.value,
                                            slot.roleLabel
                                          );
                                        }}
                                        className="h-9 min-w-0 flex-1 rounded-lg border border-gray-200 bg-[#FAF9F6] px-2.5 text-xs text-[#1A1C1E]"
                                      >
                                        <option value="">
                                          {slot.name
                                            ? `Assigned: ${isCoupleSlot ? formatCoupleName(slot.name) : slot.name}`
                                            : isCoupleSlot
                                              ? 'Select Couple or Type Name…'
                                              : 'Select Priest or Type Name…'}
                                        </option>
                                        {isCoupleSlot ? (
                                          <>
                                            {commissionedPresenters.length > 0 && (
                                              <optgroup label="Commissioned Presenting Couples">
                                                {commissionedPresenters.map((p) => (
                                                  <option key={p.id} value={p.displayName}>
                                                    {formatCoupleName(p.displayName)}
                                                  </option>
                                                ))}
                                              </optgroup>
                                            )}
                                            {otherCommunityCouples.length > 0 && (
                                              <optgroup label="Other Community Couples">
                                                {otherCommunityCouples.slice(0, 60).map((p) => (
                                                  <option key={p.id} value={p.displayName}>
                                                    {formatCoupleName(p.displayName)}
                                                  </option>
                                                ))}
                                              </optgroup>
                                            )}
                                          </>
                                        ) : (
                                          <optgroup label="Presenting Priests & Clergy">
                                            {activePriests.map((p) => (
                                              <option key={p.id} value={p.displayName}>
                                                {p.displayName}
                                              </option>
                                            ))}
                                          </optgroup>
                                        )}
                                        <option value="__custom__">
                                          + Type Custom {isCoupleSlot ? 'Couple' : 'Priest'} Name…
                                        </option>
                                      </select>

                                      <button
                                        type="button"
                                        onClick={() => {
                                          setCustomSlotKey(
                                            customSlotKey === slot.key ? null : slot.key
                                          );
                                          setCustomSlotValue(slot.name);
                                        }}
                                        title={`Type custom ${isCoupleSlot ? 'couple' : 'priest'} name`}
                                        className="inline-flex h-9 shrink-0 cursor-pointer items-center rounded-lg border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A] hover:border-[#F0B323] hover:text-[#8C6400]"
                                      >
                                        <Edit3 className="h-3.5 w-3.5" />
                                      </button>

                                      {slot.name.trim() && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleAssignTeamSlot(slot.key, '', slot.roleLabel)
                                          }
                                          title={`Clear ${slot.roleLabel}`}
                                          className="inline-flex h-9 shrink-0 cursor-pointer items-center rounded-lg border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A] hover:border-[#CB333B] hover:text-[#CB333B]"
                                        >
                                          <X className="h-3.5 w-3.5" />
                                        </button>
                                      )}
                                    </div>

                                    {customSlotKey === slot.key && (
                                      <div className="flex items-center gap-1.5">
                                        <input
                                          type="text"
                                          value={customSlotValue}
                                          onChange={(e) => setCustomSlotValue(e.target.value)}
                                          placeholder={
                                            isCoupleSlot
                                              ? 'e.g. Paolo ❤️ Bianca Cruz'
                                              : 'e.g. Fr. Lorenz Talangan, CM'
                                          }
                                          className="h-9 flex-1 rounded-lg border border-[#F0B323]/60 bg-white px-2.5 text-xs"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => {
                                            handleAssignTeamSlot(
                                              slot.key,
                                              customSlotValue,
                                              slot.roleLabel
                                            );
                                            setCustomSlotKey(null);
                                            setCustomSlotValue('');
                                          }}
                                          className="h-9 shrink-0 cursor-pointer rounded-lg bg-[#F0B323] px-3 text-xs font-semibold text-slate-900"
                                        >
                                          Assign
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    )}

                    {(!isPortrait || teamFilter === 'talks') && (
                      <div className={isPortrait ? 'space-y-2' : 'col-span-6 space-y-2'}>
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold text-[#1A1C1E]">
                            AO 2019 Talk Readiness Checklist
                          </p>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#53565A]">
                            <UserCheck className="h-3 w-3 text-[#00A3AD]" />
                            Tap to toggle ready
                          </span>
                        </div>
                        <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                          {AO2019_TALK_CHECKLIST.map((t) => {
                            const ready = talkReadyIds.includes(t.id);
                            return (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() =>
                                  setTalkReadyIds((prev) =>
                                    prev.includes(t.id)
                                      ? prev.filter((id) => id !== t.id)
                                      : [...prev, t.id]
                                  )
                                }
                                className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-left text-xs hover:bg-[#FAF9F6]"
                              >
                                <div className="min-w-0">
                                  <p className="font-medium text-[#1A1C1E] truncate">{t.title}</p>
                                  <p className="text-xs text-[#53565A]">{t.slot}</p>
                                </div>
                                <span
                                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                    ready
                                      ? 'bg-emerald-50 text-emerald-800'
                                      : 'bg-amber-50 text-amber-800'
                                  }`}
                                >
                                  {ready ? 'Ready ✓' : 'Preparing'}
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

              {/* ================= MODAL 3: SURROUNDING IN LOVE (PRAYER COUPLES) ================= */}
              {modalKey === 'pillar1_prayer_couples' && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                    <div className="min-w-0 rounded-xl border border-[#E06D5E]/40 bg-[#FFF5F3] p-2.5 sm:p-3">
                      <p className="truncate text-xs font-medium text-[#B54638]">Matched</p>
                      <p className="truncate text-base sm:text-lg font-semibold text-[#1A1C1E] tabular-nums">
                        {matchedPairsCount}/{wkCandidates.length}
                      </p>
                    </div>
                    <div className="min-w-0 rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5 sm:p-3">
                      <p className="truncate text-xs font-medium text-[#53565A]">Letters</p>
                      <p className="truncate text-base sm:text-lg font-semibold text-[#1A1C1E] tabular-nums">
                        {lettersCollected}/{wkCandidates.length}
                      </p>
                    </div>
                    <div className="min-w-0 rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-2.5 sm:p-3">
                      <p className="truncate text-xs font-medium text-[#007a82]">Vigil</p>
                      <p className="truncate text-base sm:text-lg font-semibold text-[#1A1C1E] tabular-nums">
                        {coveredVigilHours}/24h
                      </p>
                    </div>
                    <div className="min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 sm:p-3">
                      <p className="truncate text-xs font-medium text-emerald-800">Calls</p>
                      <p className="truncate text-base sm:text-lg font-semibold text-emerald-900 tabular-nums">
                        {welcomeDoneCount}/{wkCandidates.length}
                      </p>
                    </div>
                  </div>

                  {activeWeekend && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E06D5E]/25 bg-[#FFF9F8] px-3 py-2 text-xs">
                      <div className="flex min-w-0 items-center gap-1.5 text-[#53565A]">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                        <span className="truncate font-semibold text-[#1A1C1E]">
                          {activeWeekend.venueName || DEFAULT_WEEKEND_VENUE_NAME}
                        </span>
                        {activeWeekend.venueAddress && (
                          <span className="hidden sm:inline truncate text-[#53565A]">
                            · {activeWeekend.venueAddress}
                          </span>
                        )}
                      </div>
                      {activeWeekendMapsUrl && (
                        <div className="flex shrink-0 items-center gap-1.5">
                          <a
                            href={activeWeekendMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#00A3AD]/35 bg-white px-2 text-xs font-semibold text-[#007a82] hover:border-[#CB333B]/45 hover:text-[#CB333B] transition-colors"
                          >
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span>Map Pin</span>
                            <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyVenuePin(activeWeekendMapsUrl, 'surrounding_love')
                            }
                            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-gray-200 bg-white px-2 text-xs font-semibold text-[#53565A] hover:border-[#E06D5E] hover:text-[#B54638] transition-colors"
                          >
                            {copiedPinScope === 'surrounding_love' ? (
                              <>
                                <Check className="h-3 w-3 shrink-0 text-emerald-600" />
                                <span className="text-emerald-700">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3 shrink-0" />
                                <span>Copy Pin</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {prayerStatusMsg && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                      {prayerStatusMsg}
                    </div>
                  )}

                  {/* Single-Row Search + Compact Filter Toolbar */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <div className="relative min-w-0 flex-1">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={prayerSearch}
                        onChange={(e) => setPrayerSearch(e.target.value)}
                        placeholder="Search first names..."
                        className="h-9 w-full min-w-0 rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                      />
                    </div>
                    {isPortrait ? (
                      <select
                        aria-label="Filter prayer pairings"
                        value={prayerFilter}
                        onChange={(e) => setPrayerFilter(e.target.value as typeof prayerFilter)}
                        className="h-9 max-w-[120px] shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A]"
                      >
                        <option value="all">All Pairs</option>
                        <option value="unmatched">Unmatched</option>
                        <option value="letters_pending">Letters</option>
                        <option value="vigil">24h Vigil</option>
                      </select>
                    ) : (
                      <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
                        {(
                          [
                            ['all', 'All Pairs'],
                            ['unmatched', 'Unmatched'],
                            ['letters_pending', 'Letters Pending'],
                            ['vigil', '24h Vigil'],
                          ] as const
                        ).map(([k, label]) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setPrayerFilter(k)}
                            className={`h-9 shrink-0 cursor-pointer rounded-full px-2.5 text-xs font-medium whitespace-nowrap ${
                              prayerFilter === k
                                ? 'bg-[#E06D5E] text-white'
                                : 'border border-gray-200 bg-white text-[#53565A]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className={isPortrait ? 'space-y-2' : 'grid grid-cols-12 gap-5'}>
                    {(!isPortrait || prayerFilter !== 'vigil') && (
                      <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                        {filteredPairings.length === 0 ? (
                          <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]">
                            No candidate pairs match this filter.
                          </p>
                        ) : (
                          filteredPairings.map(({ cand, firstLabel, matchedOffer, welcomeDone }) => (
                            <div
                              key={cand.id}
                              className="rounded-xl border border-gray-200 bg-white p-3 space-y-2 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="font-semibold text-[#1A1C1E]">{firstLabel}</p>
                                <span className="text-xs font-medium text-[#B54638]">
                                  {matchedOffer
                                    ? `Prayer: ${formatCoupleName(matchedOffer.prayerCoupleName)}`
                                    : 'Unmatched'}
                                </span>
                              </div>
                              {canManagePillar1 && (
                                <div className="flex items-center gap-1.5">
                                  <select
                                    aria-label={`Assign or swap prayer couple for ${firstLabel}`}
                                    value={matchedOffer ? `offer:${matchedOffer.id}` : ''}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      if (!activeWeekend) return;
                                      if (!val || val === '__clear__') {
                                        clearCandidatePrayerMatch(activeWeekend.id, cand.id);
                                        notify(setPrayerStatusMsg, `Cleared Prayer Couple for ${firstLabel}.`);
                                        return;
                                      }
                                      if (val.startsWith('offer:')) {
                                        const offerId = val.slice('offer:'.length);
                                        matchPrayerCoupleOffer(offerId, cand.id, firstLabel);
                                        notify(setPrayerStatusMsg, `Paired Prayer Couple for ${firstLabel}.`);
                                      } else if (val.startsWith('profile:')) {
                                        const profId = val.slice('profile:'.length);
                                        const prof = allCommunityCouples.find((p) => p.id === profId);
                                        if (prof) {
                                          const saved = upsertPrayerCoupleOffer({
                                            weekendId: activeWeekend.id,
                                            prayerProfileId: prof.id,
                                            prayerCoupleName: formatCoupleName(prof.displayName),
                                            canAttendSalubong: false,
                                          });
                                          matchPrayerCoupleOffer(saved.id, cand.id, firstLabel);
                                          notify(
                                            setPrayerStatusMsg,
                                            `Assigned ${formatCoupleName(prof.displayName)} to ${firstLabel}.`
                                          );
                                        }
                                      }
                                    }}
                                    className="h-9 flex-1 min-w-0 rounded-lg border border-gray-200 bg-[#FAF9F6] px-2 text-xs"
                                  >
                                    <option value="">
                                      {matchedOffer ? 'Swap Prayer Couple…' : 'Assign Prayer Couple…'}
                                    </option>
                                    {matchedOffer && (
                                      <option value="__clear__">✕ Unassign Prayer Couple</option>
                                    )}
                                    {wkPrayerOffers.length > 0 && (
                                      <optgroup label="Weekend Prayer Volunteers">
                                        {wkPrayerOffers.map((o) => (
                                          <option key={o.id} value={`offer:${o.id}`}>
                                            {formatCoupleName(o.prayerCoupleName)}
                                            {o.matchedCandidateId === cand.id
                                              ? ' (Current)'
                                              : o.matchedCandidateId
                                                ? ' (Reassign)'
                                                : ' (Available)'}
                                          </option>
                                        ))}
                                      </optgroup>
                                    )}
                                    {allCommunityCouples.length > 0 && (
                                      <optgroup label="Community Roster Couples">
                                        {allCommunityCouples.slice(0, 50).map((cp) => (
                                          <option key={cp.id} value={`profile:${cp.id}`}>
                                            {formatCoupleName(cp.displayName)}
                                          </option>
                                        ))}
                                      </optgroup>
                                    )}
                                  </select>
                                  {matchedOffer && (
                                    <button
                                      type="button"
                                      title={`Clear prayer couple for ${firstLabel}`}
                                      onClick={() => {
                                        if (!activeWeekend) return;
                                        clearCandidatePrayerMatch(activeWeekend.id, cand.id);
                                        notify(setPrayerStatusMsg, `Unassigned Prayer Couple for ${firstLabel}.`);
                                      }}
                                      className="inline-flex h-9 shrink-0 cursor-pointer items-center rounded-lg border border-gray-200 bg-white px-2 text-[#53565A] hover:border-[#CB333B] hover:text-[#CB333B]"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              )}
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={!canManagePillar1}
                                  onClick={() => toggleCandidatePalanca(cand.id)}
                                  className={`h-8 cursor-pointer rounded-lg px-2.5 text-xs font-medium disabled:cursor-default ${
                                    cand.palancaReceived
                                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                      : 'border border-gray-200 bg-white text-[#53565A]'
                                  }`}
                                >
                                  {cand.palancaReceived ? 'Letters Received ✓' : 'Mark Letters'}
                                </button>
                                <button
                                  type="button"
                                  disabled={!canManagePillar1}
                                  onClick={() =>
                                    setWelcomeCallsDone((p) => ({ ...p, [cand.id]: !p[cand.id] }))
                                  }
                                  className={`h-8 cursor-pointer rounded-lg px-2.5 text-xs font-medium disabled:cursor-default ${
                                    welcomeDone
                                      ? 'bg-[#F2FBFB] text-[#007a82] border border-[#00A3AD]/35'
                                      : 'border border-gray-200 bg-white text-[#53565A]'
                                  }`}
                                >
                                  {welcomeDone ? 'Welcome Call ✓' : 'Welcome Call'}
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {(!isPortrait || prayerFilter === 'vigil') && (
                      <div className={isPortrait ? 'space-y-3' : 'col-span-5 space-y-3'}>
                        <div className="rounded-xl border border-[#E06D5E]/30 bg-[#FFF5F3]/60 p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-[#B54638]">
                              24-Hour Weekend Prayer Vigil &amp; Privacy Guard
                            </p>
                            <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-[#B54638]">
                              {coveredVigilHours}/24 hrs
                            </span>
                          </div>
                          <p className="text-xs text-[#53565A] leading-relaxed">
                            Candidate privacy is strictly enforced: Prayer Couples only ever see{' '}
                            <strong>first names</strong> ({firstNamesOnly('Juan', 'Maria')}).
                          </p>
                          {canManagePillar1 && (
                            <button
                              type="button"
                              onClick={handleAutoMatchPrayerPairs}
                              className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#E06D5E] px-3 text-xs font-semibold text-white hover:bg-[#c85b4c]"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              Auto-Match Unpaired Couples
                            </button>
                          )}

                          {/* 24-Hour Vigil Slot Admin Controls */}
                          <div className="space-y-1.5 pt-1 border-t border-[#E06D5E]/20">
                            <p className="text-xs font-semibold text-[#1A1C1E]">
                              Prayer Vigil Time Slots
                            </p>
                            <div className="max-h-44 overflow-y-auto space-y-1.5 pr-0.5">
                              {prayerVigilSlots
                                .filter((s) => !activeWeekend || s.weekendId === activeWeekend.id)
                                .slice(0, 12)
                                .map((slot) => (
                                  <div
                                    key={slot.id}
                                    className="rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-xs space-y-1"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-semibold text-[#1A1C1E]">
                                        {slot.dayLabel} · {slot.timeSlot}
                                      </span>
                                      <span
                                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                                          slot.confirmed
                                            ? 'bg-emerald-50 text-emerald-800'
                                            : 'bg-amber-50 text-amber-800'
                                        }`}
                                      >
                                        {slot.confirmed ? 'Covered' : 'Open'}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-[#53565A] truncate">
                                        {slot.volunteerCouple
                                          ? formatCoupleName(slot.volunteerCouple)
                                          : 'Awaiting intercessor couple'}
                                      </span>
                                      {canManagePillar1 && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (slot.confirmed) {
                                              assignPrayerVigilSlot(slot.id, '', '');
                                              notify(setPrayerStatusMsg, `Opened vigil slot ${slot.timeSlot}.`);
                                            } else {
                                              assignPrayerVigilSlot(
                                                slot.id,
                                                slot.volunteerCouple || 'DOP Prayer Intercessors',
                                                slot.parishOrCircle || 'Diocese of Parañaque'
                                              );
                                              notify(setPrayerStatusMsg, `Confirmed vigil slot ${slot.timeSlot}.`);
                                            }
                                          }}
                                          className="shrink-0 cursor-pointer rounded-md border border-gray-200 bg-[#FAF9F6] px-2.5 py-1 text-xs font-semibold text-[#B54638] hover:border-[#E06D5E]"
                                        >
                                          {slot.confirmed ? 'Clear' : 'Confirm'}
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                ))}
                            </div>

                            {canManagePillar1 && activeWeekend && (
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  if (!newVigilCouple.trim()) return;
                                  addPrayerVigilSlot({
                                    weekendId: activeWeekend.id,
                                    dayLabel: newVigilDay,
                                    timeSlot: newVigilTime.trim() || '10:00 AM - 11:00 AM',
                                    slotHour: `${newVigilDay}-${newVigilTime.trim()}`,
                                    volunteerCouple: formatCoupleName(newVigilCouple.trim()),
                                    parishOrCircle: newVigilParish.trim() || 'Diocese of Parañaque',
                                    confirmed: true,
                                  });
                                  setNewVigilCouple('');
                                  setNewVigilParish('');
                                  notify(setPrayerStatusMsg, 'Added confirmed 24-Hour Prayer Vigil slot.');
                                }}
                                className="space-y-1.5 rounded-lg border border-[#E06D5E]/25 bg-white p-2.5"
                              >
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#B54638]">
                                  + Add Vigil Intercessor Slot
                                </p>
                                <div className="grid grid-cols-2 gap-1.5">
                                  <select
                                    value={newVigilDay}
                                    onChange={(e) =>
                                      setNewVigilDay(
                                        e.target.value as 'Friday Night' | 'Saturday' | 'Sunday'
                                      )
                                    }
                                    className="h-8 rounded-lg border border-gray-200 bg-white px-2 text-xs"
                                  >
                                    <option value="Friday Night">Friday Night</option>
                                    <option value="Saturday">Saturday</option>
                                    <option value="Sunday">Sunday</option>
                                  </select>
                                  <input
                                    type="text"
                                    value={newVigilTime}
                                    onChange={(e) => setNewVigilTime(e.target.value)}
                                    placeholder="e.g. 2:00 PM - 3:00 PM"
                                    className="h-8 rounded-lg border border-gray-200 px-2 text-xs"
                                  />
                                </div>
                                <div className="grid grid-cols-2 gap-1.5">
                                  <input
                                    type="text"
                                    value={newVigilCouple}
                                    onChange={(e) => setNewVigilCouple(e.target.value)}
                                    placeholder="Couple (e.g. Ben & Luz)"
                                    className="h-8 rounded-lg border border-gray-200 px-2 text-xs"
                                  />
                                  <input
                                    type="text"
                                    value={newVigilParish}
                                    onChange={(e) => setNewVigilParish(e.target.value)}
                                    placeholder="Parish / Love Circle"
                                    className="h-8 rounded-lg border border-gray-200 px-2 text-xs"
                                  />
                                </div>
                                <button
                                  type="submit"
                                  className="inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#E06D5E] text-xs font-semibold text-white hover:bg-[#c85b4c]"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                  Add Confirmed Vigil Slot
                                </button>
                              </form>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* ================= MODAL 4: SENDING FORTH (WEEKEND STAGING) ================= */}
              {modalKey === 'pillar1_weekend_staging' && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                    <div className="min-w-0 rounded-xl border border-[#CB333B]/30 bg-[#FFF5F5] p-2.5 sm:p-3">
                      <p className="truncate text-xs font-medium text-[#CB333B]">Countdown</p>
                      <p className="truncate text-base sm:text-lg font-semibold text-[#1A1C1E] tabular-nums">
                        {daysToGo}d
                      </p>
                    </div>
                    <div className="min-w-0 rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5 sm:p-3">
                      <p className="truncate text-xs font-medium text-[#53565A]">Rooms</p>
                      <p className="truncate text-base sm:text-lg font-semibold text-[#1A1C1E] tabular-nums">
                        {roomsAssignedCount}/{wkCandidates.length}
                      </p>
                    </div>
                    <div className="min-w-0 rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-2.5 sm:p-3">
                      <p className="truncate text-xs font-medium text-[#007a82]">Salubong</p>
                      <p className="truncate text-base sm:text-lg font-semibold text-[#1A1C1E] tabular-nums">
                        {salubongCount}
                      </p>
                    </div>
                    <div className="min-w-0 rounded-xl border border-[#F0B323]/40 bg-[#FFFDF4] p-2.5 sm:p-3">
                      <p className="truncate text-xs font-medium text-[#8C6400]">Report</p>
                      <p className="truncate text-xs sm:text-sm font-semibold capitalize text-[#1A1C1E]">
                        {adminReportStatus.replace(/_/g, ' ')}
                      </p>
                    </div>
                  </div>

                  {handoffStatusMsg && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                      {handoffStatusMsg}
                    </div>
                  )}

                  {/* Sleek 4-Tab Bar (Nametags removed) */}
                  <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-xl bg-slate-100 p-1">
                    {(
                      [
                        ['schedule', 'Schedule'],
                        ['rooming', 'Rooming'],
                        ['salubong', 'Salubong'],
                        ['handoff', 'Report & Handoff'],
                      ] as const
                    ).map(([tabKey, label]) => (
                      <button
                        key={tabKey}
                        type="button"
                        onClick={() => setStagingTab(tabKey)}
                        className={`h-8 flex-1 shrink-0 cursor-pointer rounded-lg px-2.5 text-xs font-medium whitespace-nowrap transition-all ${
                          stagingTab === tabKey
                            ? 'bg-[#CB333B] text-white shadow-xs'
                            : 'text-[#53565A] hover:text-[#CB333B]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className={isPortrait ? 'space-y-3' : 'grid grid-cols-12 gap-5'}>
                    <div className={isPortrait ? 'space-y-2.5' : 'col-span-7 space-y-3'}>
                      {stagingTab === 'schedule' && (
                        <div className="space-y-3">
                          {activeWeekend && (
                            <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <label className="text-xs font-semibold text-[#1A1C1E]">
                                  Retreat House / Weekend Venue
                                </label>
                                <span className="text-xs text-[#53565A]">
                                  WWME DOP Weekend_Venues
                                </span>
                              </div>
                              <VenueSelect
                                value={activeWeekend.venueName || DEFAULT_WEEKEND_VENUE_NAME}
                                mode={resolveWeekendMode(activeWeekend)}
                                disabled={!canManagePillar1}
                                onSelectVenue={(venue) => {
                                  if (!venue || !canManagePillar1) return;
                                  updateWeekendMinorDetails(activeWeekend.id, {
                                    venueName: venue.name,
                                    venueAddress: venue.address,
                                    venueMapsUrl: venue.mapsUrl ?? '',
                                  });
                                  notify(
                                    setHandoffStatusMsg,
                                    `Updated Weekend venue to ${venue.name}.`
                                  );
                                }}
                                className="min-h-[40px]"
                              />
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                {activeWeekend.venueAddress ? (
                                  <p className="min-w-0 flex-1 text-xs text-[#53565A]">
                                    {activeWeekend.venueAddress}
                                  </p>
                                ) : (
                                  <span />
                                )}
                                {activeWeekendMapsUrl && (
                                  <div className="flex shrink-0 items-center gap-1.5">
                                    <a
                                      href={activeWeekendMapsUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#00A3AD]/35 bg-white px-2 text-xs font-semibold text-[#007a82] hover:border-[#CB333B]/45 hover:text-[#CB333B] transition-colors"
                                    >
                                      <MapPin className="h-3 w-3 shrink-0" />
                                      <span>Map Pin</span>
                                      <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleCopyVenuePin(activeWeekendMapsUrl, 'sending_forth')
                                      }
                                      className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-gray-200 bg-white px-2 text-xs font-semibold text-[#53565A] hover:border-[#CB333B]/50 hover:text-[#CB333B] transition-colors"
                                    >
                                      {copiedPinScope === 'sending_forth' ? (
                                        <>
                                          <Check className="h-3 w-3 shrink-0 text-emerald-600" />
                                          <span className="text-emerald-700">Copied</span>
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="h-3 w-3 shrink-0" />
                                          <span>Copy Pin</span>
                                        </>
                                      )}
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                            {WEEKEND_TIMETABLE.map((row) => (
                              <div
                                key={row.item}
                                className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="shrink-0 rounded-md bg-[#FFF5F5] px-2.5 py-1 text-xs font-semibold text-[#CB333B]">
                                    {row.day}
                                  </span>
                                  <span className="truncate font-medium text-[#1A1C1E]">
                                    {row.item}
                                  </span>
                                </div>
                                <span className="shrink-0 text-xs text-[#53565A] tabular-nums">
                                  {row.time}
                                </span>
                              </div>
                            ))}
                          </div>

                          {/* Venue Staging & Sacristy Checklist */}
                          <div className="rounded-xl border border-gray-200 bg-white p-3 space-y-2">
                            <p className="text-xs font-semibold text-[#1A1C1E]">
                              {activeWeekend?.venueName || DEFAULT_WEEKEND_VENUE_NAME} Staging &amp;
                              Liturgy Checklist
                            </p>
                            <div className="space-y-1.5">
                              {liturgyChecklist
                                .filter((item) => !activeWeekend || item.weekendId === activeWeekend.id)
                                .slice(0, 6)
                                .map((item) => (
                                  <button
                                    key={item.id}
                                    type="button"
                                    disabled={!canManagePillar1}
                                    onClick={() => toggleLiturgyChecklist(item.id)}
                                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-gray-100 bg-[#FAF9F6] px-2.5 py-2 text-left text-xs hover:border-[#CB333B]/40 disabled:cursor-default"
                                  >
                                    <span className="min-w-0 truncate text-[#1A1C1E]">
                                      <strong className="text-[#53565A]">{item.category}:</strong>{' '}
                                      {item.item}
                                    </span>
                                    <span
                                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                        item.ready
                                          ? 'bg-emerald-50 text-emerald-800'
                                          : 'bg-amber-50 text-amber-800'
                                      }`}
                                    >
                                      {item.ready ? 'Ready ✓' : 'Pending'}
                                    </span>
                                  </button>
                                ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {stagingTab === 'rooming' && (
                        <div className="space-y-2">
                          <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                            {wkCandidates.slice(0, 12).map((c) => (
                              <div
                                key={c.id}
                                className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-[#1A1C1E]">
                                    {formatCoupleName(c.husbandName, c.wifeName)}
                                  </p>
                                  <p className="truncate text-xs text-[#53565A]">
                                    Dietary: {c.dietaryRestrictions || 'None'}
                                  </p>
                                </div>
                                <input
                                  type="text"
                                  disabled={!canManagePillar1}
                                  aria-label={`Room for ${c.husbandName}`}
                                  value={c.roomNumber}
                                  onChange={(e) => updateCandidateRoom(c.id, e.target.value)}
                                  onBlur={(e) => {
                                    void persistCandidateRegistration({
                                      ...c,
                                      roomNumber: e.target.value,
                                      source: 'firestore_weekend_reg',
                                    });
                                  }}
                                  className="h-8 w-20 rounded-lg border border-gray-200 px-2 text-center text-xs disabled:bg-gray-50"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {stagingTab === 'salubong' && (
                        <div className="space-y-2.5">
                          {salubongTasks.filter(
                            (t) => !activeWeekend || t.weekendId === activeWeekend.id
                          ).length > 0 && (
                            <div className="rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB]/60 p-3 space-y-1.5">
                              <p className="text-xs font-semibold text-[#007a82]">
                                Sunday Salubong Coordination Tasks
                              </p>
                              {salubongTasks
                                .filter((t) => !activeWeekend || t.weekendId === activeWeekend.id)
                                .slice(0, 6)
                                .map((t) => (
                                  <button
                                    key={t.id}
                                    type="button"
                                    disabled={!canManagePillar1}
                                    onClick={() => toggleSalubongTask(t.id)}
                                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-left text-xs disabled:cursor-default"
                                  >
                                    <div className="min-w-0">
                                      <p className="font-medium text-[#1A1C1E] truncate">{t.task}</p>
                                      <p className="text-xs text-[#53565A]">
                                        {t.area} · {formatCoupleName(t.assignedTo)}
                                      </p>
                                    </div>
                                    <span
                                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                        t.completed
                                          ? 'bg-emerald-50 text-emerald-800'
                                          : 'bg-amber-50 text-amber-800'
                                      }`}
                                    >
                                      {t.completed ? 'Done ✓' : 'Open'}
                                    </span>
                                  </button>
                                ))}
                            </div>
                          )}

                          {wkCandidates.length === 0 ? (
                            <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]">
                              No candidates scheduled for Salubong yet.
                            </p>
                          ) : (
                            wkCandidates.map((c) => (
                              <div
                                key={c.id}
                                className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs"
                              >
                                <span className="font-semibold text-[#1A1C1E]">
                                  {formatCoupleName(c.husbandName, c.wifeName)}
                                </span>
                                <button
                                  type="button"
                                  disabled={!canManagePillar1}
                                  onClick={() =>
                                    toggleCandidatePrayerMatchFlag(
                                      c.id,
                                      'confirmedAttendingSalubong'
                                    )
                                  }
                                  className={`h-8 cursor-pointer rounded-lg px-2.5 text-xs font-semibold disabled:cursor-default ${
                                    c.graduatedToDirectory
                                      ? 'bg-emerald-50 text-emerald-800'
                                      : 'border border-gray-200 text-[#53565A]'
                                  }`}
                                >
                                  {c.graduatedToDirectory ? 'Graduated ✓' : 'Welcome Ready'}
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      )}

                      {stagingTab === 'handoff' && isPortrait && (
                        <div className="rounded-xl border border-[#CB333B]/30 bg-[#FFF5F5]/60 p-3.5 space-y-2.5 text-xs">
                          <p className="font-semibold text-[#CB333B]">
                            Weekend Admin Report &amp; Welcoming Newly Encountered
                          </p>
                          <p className="text-[#53565A] leading-relaxed">
                            Compile the official Weekend Admin Report with Presenting Team &amp; Priest
                            inputs, then welcome newly encountered couples into Pillar 3&apos;s{' '}
                            <strong>Kindling the Flame</strong> (4th-Night &amp; Graduate Welcome).
                          </p>
                          {canManagePillar1 && (
                            <div className="space-y-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setReportBuilderOpen(true)}
                                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#CB333B] px-3 text-xs font-semibold text-white"
                              >
                                <FileText className="h-4 w-4" />
                                Open Weekend Admin Report
                              </button>
                              <button
                                type="button"
                                onClick={handleGraduateAllToPillar3}
                                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#00A3AD] bg-white px-3 text-xs font-semibold text-[#007a82]"
                              >
                                <HeartHandshake className="h-4 w-4" />
                                Welcome Forward to Kindling the Flame (Pillar 3)
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {!isPortrait && (
                      <div className="col-span-5 rounded-xl border border-[#CB333B]/30 bg-[#FFF5F5]/60 p-4 space-y-3">
                        <p className="text-xs font-semibold text-[#CB333B]">
                          Weekend Admin Report &amp; Welcoming Forward
                        </p>
                        <p className="text-xs text-[#53565A] leading-relaxed">
                          Open the official Weekend Admin Report or welcome newly encountered couples
                          and priests into Pillar 3&apos;s <strong>Kindling the Flame</strong>{' '}
                          (4th-Night &amp; Graduate Welcome).
                        </p>
                        <button
                          type="button"
                          onClick={() => setReportBuilderOpen(true)}
                          className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#CB333B] px-3 text-xs font-semibold text-white hover:bg-[#B02A31]"
                        >
                          <FileText className="h-4 w-4" />
                          Open Weekend Admin Report
                        </button>
                        <button
                          type="button"
                          onClick={handleGraduateAllToPillar3}
                          className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#00A3AD] bg-white px-3 text-xs font-semibold text-[#007a82] hover:bg-[#F2FBFB]"
                        >
                          <HeartHandshake className="h-4 w-4" />
                          Welcome Forward to Kindling the Flame (Pillar 3)
                        </button>
                        {activeWeekend && (
                          <div className="flex items-center justify-between pt-1 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenCalendarModal();
                              }}
                              className="cursor-pointer font-semibold text-[#53565A] underline"
                            >
                              Full Month Calendar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenWeekendDetail(activeWeekend.id);
                              }}
                              className="cursor-pointer font-semibold text-[#CB333B] underline"
                            >
                              Weekend Dossier →
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Sticky Action Footer (Balanced Single Row + Safe Bottom Inset) */}
            <div className="shrink-0 border-t border-gray-100 bg-[#FAF9F6] px-3.5 py-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-2.5">
              {modalKey === 'pillar1_candidates_roster' && (
                <div className={`grid gap-1.5 keep-cols ${canSeeAssistanceFlag ? 'grid-cols-3' : 'grid-cols-2'} sm:flex sm:items-center sm:justify-between sm:gap-2`}>
                  <button
                    type="button"
                    onClick={handleExportRosterCsv}
                    className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1 rounded-xl border border-gray-200 bg-white px-2 sm:px-3 text-xs sm:text-sm font-semibold text-[#53565A] hover:border-[#00A3AD]"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Export</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSheetsSync}
                    disabled={sheetsSyncing}
                    className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2 sm:px-3 text-xs sm:text-sm font-semibold text-emerald-800"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{sheetsSyncing ? 'Sync…' : 'Sync'}</span>
                  </button>
                  {canSeeAssistanceFlag && (
                    <button
                      type="button"
                      onClick={handleFinanceHandoff}
                      className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#00A3AD] px-2 sm:px-3.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#00868e]"
                    >
                      <Wallet className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">Handoff</span>
                    </button>
                  )}
                </div>
              )}

              {modalKey === 'pillar1_presenting_team' && (
                <div className="grid grid-cols-2 gap-1.5 keep-cols sm:flex sm:items-center sm:justify-between sm:gap-2">
                  <Link
                    href="/teams"
                    onClick={onClose}
                    className="inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-2.5 sm:px-3.5 text-xs sm:text-sm font-semibold text-[#53565A]"
                  >
                    <span className="truncate">Pillar 2 Roster</span>
                  </Link>
                  <Link
                    href="/library"
                    onClick={onClose}
                    className="inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl bg-[#F0B323] px-2.5 sm:px-4 text-xs sm:text-sm font-semibold text-slate-900"
                  >
                    <span className="truncate">AO2019 Outlines</span>
                  </Link>
                </div>
              )}

              {modalKey === 'pillar1_prayer_couples' && (
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleAutoMatchPrayerPairs}
                    className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#E06D5E] px-4 text-xs font-semibold text-white hover:bg-[#c85b4c]"
                  >
                    <Sparkles className="h-4 w-4 shrink-0" />
                    <span className="truncate">Auto-Match Prayer Pairs</span>
                  </button>
                </div>
              )}

              {modalKey === 'pillar1_weekend_staging' && (
                <div className="grid grid-cols-2 gap-1.5 keep-cols sm:flex sm:items-center sm:justify-end sm:gap-2">
                  <button
                    type="button"
                    onClick={() => setReportBuilderOpen(true)}
                    className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#CB333B] px-2.5 sm:px-3.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#B02A31]"
                  >
                    <FileText className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Admin Report</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleGraduateAllToPillar3}
                    className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#00A3AD] bg-white px-2.5 sm:px-3 text-xs sm:text-sm font-semibold text-[#007a82]"
                  >
                    <HeartHandshake className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Handoff P3</span>
                  </button>
                </div>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <WeekendAdminReportBuilderModal
        open={reportBuilderOpen}
        onClose={() => setReportBuilderOpen(false)}
        weekendId={activeWeekend?.id ?? null}
      />
    </>
  );
}
