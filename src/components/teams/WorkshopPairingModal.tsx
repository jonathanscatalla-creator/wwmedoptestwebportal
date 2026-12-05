'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  ClipboardList,
  MessageSquareHeart,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { Button, Input, Select, Textarea } from '@/components/ui/primitives';
import { RosterNameAutocomplete } from '@/components/weekend/RosterNameAutocomplete';
import {
  AO2019_TALK_SETS,
  checkRookieWeekendConflicts,
  computePairingWatchdogs,
  countChecklistProgress,
  createDefaultTalkChecklist,
  getPriorWorkshoppersForMentee,
} from '@/lib/teams-pillar-sync';
import { normalizeNameKey } from '@/lib/weekend-pillar-sync';
import { formatWeekendName } from '@/lib/utils';
import type {
  CertifiedWorkshopperRecord,
  WeekendBatch,
  WeekendTeamAssignment,
  WorkshopCheckInLog,
  WorkshopPairing,
  WorkshopPairingStatus,
  WorkshopSessionLog,
} from '@/types/communio';

function createPairingId(): string {
  return `wp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function createSessionId(): string {
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

interface WorkshopPairingModalProps {
  open: boolean;
  pairing: WorkshopPairing | null;
  allPairings: WorkshopPairing[];
  workshopperPool: CertifiedWorkshopperRecord[];
  weekends: WeekendBatch[];
  weekendTeams: WeekendTeamAssignment[];
  sessions: WorkshopSessionLog[];
  canManagePairing: boolean; // Pillar 2 & ZET (create / reassign / delete / feedback / check-in)
  canLogSessions: boolean; // Pillar 2, ZET, OR assigned Certified Workshopper
  actorName: string;
  actorUid: string;
  actorLogRole: 'pillar_teams' | 'zet' | 'workshopper';
  nowMs: number;
  onClose: () => void;
  onSavePairing: (pairing: WorkshopPairing) => Promise<void> | void;
  onUpdateChecklistAsWorkshopper?: (
    pairingId: string,
    talkSet: 'set_1' | 'set_2' | 'set_3',
    patch: {
      talkChecklists: Record<string, boolean>;
      status: WorkshopPairingStatus;
      lastSessionAt?: string;
      weekendReadyAt?: string;
    }
  ) => Promise<void> | void;
  onAddSession: (pairing: WorkshopPairing, session: WorkshopSessionLog) => Promise<void> | void;
  onSendCheckIn: (pairing: WorkshopPairing, log: WorkshopCheckInLog) => Promise<void> | void;
  onNotifyPostWeekendFeedback: (pairing: WorkshopPairing, feedback: string) => Promise<void> | void;
  onDeletePairing?: (pairingId: string) => Promise<void> | void;
}

export function WorkshopPairingModal(props: WorkshopPairingModalProps) {
  const { open, onClose } = props;

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Workshopping Pairing & Session Log"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
      >
        <WorkshopPairingBody
          key={props.pairing?.id ?? 'new-pairing'}
          {...props}
        />
      </div>
    </div>
  );
}

function WorkshopPairingBody({
  pairing,
  allPairings,
  workshopperPool,
  weekends,
  weekendTeams,
  sessions,
  canManagePairing,
  canLogSessions,
  actorName,
  actorUid,
  actorLogRole,
  nowMs,
  onClose,
  onSavePairing,
  onUpdateChecklistAsWorkshopper,
  onAddSession,
  onSendCheckIn,
  onNotifyPostWeekendFeedback,
  onDeletePairing,
}: WorkshopPairingModalProps) {
  const isNew = !pairing;
  const todayIso = useMemo(() => new Date(nowMs).toISOString().slice(0, 10), [nowMs]);

  const [menteeName, setMenteeName] = useState(pairing?.menteeName ?? '');
  const [menteeProfileId, setMenteeProfileId] = useState(pairing?.menteeProfileId ?? '');
  const [menteeEntityType, setMenteeEntityType] = useState<'couple' | 'priest'>(
    pairing?.menteeEntityType ?? 'couple'
  );
  const [talkSet, setTalkSet] = useState<'set_1' | 'set_2' | 'set_3'>(pairing?.talkSet ?? 'set_1');
  const [workshopperName, setWorkshopperName] = useState(pairing?.workshopperName ?? '');
  const [workshopperProfileId, setWorkshopperProfileId] = useState(
    pairing?.workshopperProfileId ?? ''
  );
  const [workshopperUid, setWorkshopperUid] = useState(pairing?.workshopperUid ?? '');
  const [deeperCompletedDate, setDeeperCompletedDate] = useState(
    pairing?.deeperCompletedDate ?? ''
  );
  const [startDate, setStartDate] = useState(pairing?.startDate ?? todayIso);
  const [targetWeekendId, setTargetWeekendId] = useState(pairing?.targetWeekendId ?? '');
  const [observingAdminCouple, setObservingAdminCouple] = useState(
    pairing?.observingAdminCouple ?? ''
  );
  const [status, setStatus] = useState<WorkshopPairingStatus>(pairing?.status ?? 'assigned');
  const [talkChecklists, setTalkChecklists] = useState<Record<string, boolean>>(() =>
    createDefaultTalkChecklist(pairing?.talkSet ?? 'set_1', pairing?.talkChecklists)
  );
  const [postWeekendFeedback, setPostWeekendFeedback] = useState(
    pairing?.postWeekendFeedback ?? ''
  );

  // Session composer state
  const [sessionDate, setSessionDate] = useState(todayIso);
  const [sessionTalks, setSessionTalks] = useState<string[]>([]);
  const [sessionNotes, setSessionNotes] = useState('');
  const [addingSession, setAddingSession] = useState(false);

  // 30-day check-in composer state
  const [showCheckInBox, setShowCheckInBox] = useState(false);
  const [checkInMessage, setCheckInMessage] = useState(
    'Warm greetings in Christ! Just checking in to affirm your mentoring journey and see how we can support you and your mentee couple.'
  );
  const [ccZet, setCcZet] = useState(true);
  const [sendingCheckIn, setSendingCheckIn] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const activeTalkDefs = AO2019_TALK_SETS[talkSet];
  const progress = countChecklistProgress(talkSet, talkChecklists);

  // Canonical Guardrail 1: Different Workshopper Per Set
  const priorWorkshoppers = useMemo(
    () => getPriorWorkshoppersForMentee(allPairings, menteeName, talkSet, pairing?.id),
    [allPairings, menteeName, talkSet, pairing?.id]
  );
  const priorWorkshopperKeys = useMemo(
    () => new Set(priorWorkshoppers.map((p) => p.workshopperKey)),
    [priorWorkshoppers]
  );
  const isDuplicateWorkshopper = useMemo(() => {
    const wsKey = normalizeNameKey(workshopperName);
    return Boolean(wsKey && priorWorkshopperKeys.has(wsKey));
  }, [workshopperName, priorWorkshopperKeys]);

  // Canonical Guardrail 2: Rookie Weekend Conflict Check (Workshopper on same team OR Observing Admin === Workshopper)
  const conflictWarnings = useMemo(
    () =>
      checkRookieWeekendConflicts(
        {
          workshopperName,
          targetWeekendId: targetWeekendId || undefined,
          observingAdminCouple: observingAdminCouple || undefined,
        },
        weekends,
        weekendTeams
      ),
    [workshopperName, targetWeekendId, observingAdminCouple, weekends, weekendTeams]
  );

  // Watchdogs for this pairing
  const watchdogs = useMemo(() => {
    if (!pairing) return [];
    return computePairingWatchdogs(
      {
        ...pairing,
        talkSet,
        deeperCompletedDate,
        status,
        talkChecklists,
      },
      nowMs
    );
  }, [pairing, talkSet, deeperCompletedDate, status, talkChecklists, nowMs]);

  const isSilent30Days = watchdogs.some((w) => w.code === 'checkin_30d');

  const handleSelectTalkSet = (nextSet: 'set_1' | 'set_2' | 'set_3') => {
    setTalkSet(nextSet);
    setTalkChecklists(createDefaultTalkChecklist(nextSet));
    setSessionTalks([]);
  };

  const handlePickPoolWorkshopper = (profileId: string) => {
    const match = workshopperPool.find((w) => w.profileId === profileId);
    if (!match) return;
    setWorkshopperProfileId(match.profileId);
    setWorkshopperName(match.coupleName);
    setWorkshopperUid(match.ownerUid ?? '');
  };

  const buildCurrentPairingRecord = (): WorkshopPairing => {
    const nowIso = new Date().toISOString();
    const targetWk = weekends.find((w) => w.id === targetWeekendId);
    return {
      id: pairing?.id ?? createPairingId(),
      menteeProfileId: menteeProfileId || pairing?.menteeProfileId || '',
      menteeName: menteeName.trim(),
      menteeEntityType,
      workshopperProfileId: workshopperProfileId || pairing?.workshopperProfileId || '',
      workshopperName: workshopperName.trim(),
      workshopperUid: workshopperUid || pairing?.workshopperUid || '',
      talkSet,
      deeperCompletedDate,
      startDate: startDate || todayIso,
      targetWeekendId: targetWeekendId || '',
      targetWeekendLabel: targetWk ? formatWeekendName(targetWk.startDate) : pairing?.targetWeekendLabel ?? '',
      targetWeekendDate: targetWk?.startDate ?? pairing?.targetWeekendDate ?? '',
      observingAdminCouple: observingAdminCouple.trim(),
      status,
      talkChecklists: createDefaultTalkChecklist(talkSet, talkChecklists),
      lastSessionAt: pairing?.lastSessionAt ?? '',
      weekendReadyAt:
        status === 'weekend_ready' ? pairing?.weekendReadyAt || todayIso : '',
      postWeekendFeedback: postWeekendFeedback.trim(),
      postWeekendFeedbackBy: postWeekendFeedback.trim()
        ? pairing?.postWeekendFeedbackBy || actorName
        : '',
      checkInLogs: pairing?.checkInLogs ?? [],
      createdAt: pairing?.createdAt ?? nowIso,
      updatedAt: nowIso,
    };
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!canManagePairing) {
      // Tier-2 Certified Workshopper save (only talk checklists + status)
      if (!canLogSessions || !pairing || !onUpdateChecklistAsWorkshopper) return;
      setSaving(true);
      try {
        await onUpdateChecklistAsWorkshopper(pairing.id, talkSet, {
          talkChecklists: createDefaultTalkChecklist(talkSet, talkChecklists),
          status,
          lastSessionAt: pairing.lastSessionAt || todayIso,
          weekendReadyAt: status === 'weekend_ready' ? todayIso : undefined,
        });
        onClose();
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!menteeName.trim() || !workshopperName.trim()) {
      setFormError('Both Mentee Couple/Priest and Assigned Workshopper Couple are required.');
      return;
    }
    if (isDuplicateWorkshopper) {
      setFormError(
        `Canonical Guardrail: ${workshopperName} already workshopped ${menteeName} on an earlier Talk Set. Please assign a different Certified Workshopper Couple.`
      );
      return;
    }
    const adminMatchesWorkshopper =
      observingAdminCouple.trim() &&
      normalizeNameKey(observingAdminCouple) === normalizeNameKey(workshopperName);
    if (adminMatchesWorkshopper) {
      setFormError(
        'Canonical Guardrail: The Observing Admin Couple cannot be the same couple as the assigned Workshopper.'
      );
      return;
    }

    setSaving(true);
    try {
      const nextRecord = buildCurrentPairingRecord();
      await onSavePairing(nextRecord);
      const feedbackChanged =
        postWeekendFeedback.trim() &&
        postWeekendFeedback.trim() !== (pairing?.postWeekendFeedback ?? '').trim();
      if (feedbackChanged) {
        await onNotifyPostWeekendFeedback(nextRecord, postWeekendFeedback.trim());
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleAddSession = async () => {
    if (!canLogSessions || !pairing || !sessionNotes.trim()) return;
    setAddingSession(true);
    try {
      const nowIso = new Date().toISOString();
      const newSession: WorkshopSessionLog = {
        id: createSessionId(),
        pairingId: pairing.id,
        sessionDate: sessionDate || todayIso,
        talksCovered: sessionTalks.length > 0 ? sessionTalks : ['General Accompaniment'],
        readinessNotes: sessionNotes.trim(),
        loggedByUid: actorUid || 'local-steward',
        loggedByName: actorName,
        loggedByRole: actorLogRole,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      await onAddSession(buildCurrentPairingRecord(), newSession);
      setSessionNotes('');
      setSessionTalks([]);
      setFeedbackNotice('Workshopping session logged and last-session date updated.');
      setTimeout(() => setFeedbackNotice(null), 3500);
    } finally {
      setAddingSession(false);
    }
  };

  const handleDispatchCheckIn = async () => {
    if (!canManagePairing || !pairing || !checkInMessage.trim()) return;
    setSendingCheckIn(true);
    try {
      const log: WorkshopCheckInLog = {
        sentAt: todayIso,
        sentBy: actorName,
        message: checkInMessage.trim(),
        ccZet,
      };
      await onSendCheckIn(buildCurrentPairingRecord(), log);
      setShowCheckInBox(false);
      setFeedbackNotice(
        ccZet
          ? 'Warm check-in logged & dispatched to Workshopper (CC: ZET).'
          : 'Warm check-in logged & dispatched to Workshopper.'
      );
      setTimeout(() => setFeedbackNotice(null), 4000);
    } finally {
      setSendingCheckIn(false);
    }
  };

  return (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-gray-200 bg-[#FAFAF8] px-5 py-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#53565A]/70">
            Pillar 2 Workshopper Stewardship · {talkSet.replace('_', ' ').toUpperCase()} Pairing
          </p>
          <h2 className="mt-0.5 font-heading text-lg font-medium text-[#53565A] truncate">
            {isNew ? 'assign workshopping pairing' : `${pairing.menteeName} ↔ ${pairing.workshopperName}`}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/40 hover:text-[#CB333B]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-5">
        {feedbackNotice && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            {feedbackNotice}
          </div>
        )}

        {formError && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#CB333B]">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        {/* Automated Watchdogs & 30-Day Check-In Prompt */}
        {(watchdogs.length > 0 || (canManagePairing && !isNew)) && (
          <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {watchdogs.length > 0 ? (
                  watchdogs.map((w) => (
                    <span
                      key={w.code}
                      title={w.detail}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
                        w.severity === 'red'
                          ? 'bg-red-50 text-[#CB333B] border border-red-200'
                          : 'bg-amber-50 text-amber-900 border border-amber-200'
                      }`}
                    >
                      <AlertTriangle className="h-3 w-3" />
                      {w.label}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-emerald-800 font-medium">
                    On schedule · {progress.done}/{progress.total} talks checked
                  </span>
                )}
              </div>

              {canManagePairing && !isNew && (
                <Button
                  type="button"
                  size="sm"
                  variant={isSilent30Days ? 'primary' : 'outline'}
                  onClick={() => setShowCheckInBox((v) => !v)}
                >
                  <MessageSquareHeart className="h-3.5 w-3.5" />
                  {isSilent30Days ? 'Check In with Workshopper (30d+)' : 'Check In with Workshopper'}
                </Button>
              )}
            </div>

            {watchdogs.length > 0 && (
              <ul className="space-y-1 text-xs text-[#53565A]/80">
                {watchdogs.map((w) => (
                  <li key={w.code}>• {w.detail}</li>
                ))}
              </ul>
            )}

            {showCheckInBox && canManagePairing && !isNew && (
              <div className="rounded-xl border border-[#F0B323]/60 bg-white p-3.5 space-y-2.5">
                <p className="text-xs font-semibold text-[#53565A]">
                  Warm Check-In to {workshopperName}
                </p>
                <Textarea
                  rows={2}
                  value={checkInMessage}
                  onChange={(e) => setCheckInMessage(e.target.value)}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs text-[#53565A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ccZet}
                      onChange={(e) => setCcZet(e.target.checked)}
                      className="h-4 w-4 accent-[#CB333B]"
                    />
                    <span>CC Zone Ecclesial Team (ZET) for joint discernment</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <a
                      href={`mailto:?subject=${encodeURIComponent(
                        `WWME DOP Check-In: Workshopping ${menteeName}`
                      )}&body=${encodeURIComponent(checkInMessage)}`}
                      className="text-xs font-medium text-[#53565A] underline hover:text-[#CB333B]"
                    >
                      Open Email Draft
                    </a>
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      disabled={sendingCheckIn || !checkInMessage.trim()}
                      onClick={handleDispatchCheckIn}
                    >
                      <Send className="h-3.5 w-3.5" />
                      {sendingCheckIn ? 'Sending...' : 'Send In-App Check-In'}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Pairing Assignment Fields (Strictly Pillar 2 & ZET editable; read-only for Workshoppers) */}
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#53565A]">
              Pairing Assignment &amp; Canonical Guardrails
            </h3>
            {!canManagePairing && (
              <span className="text-xs text-[#53565A]/70">
                Pairing assignment managed strictly by Pillar 2 &amp; ZET
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <RosterNameAutocomplete
                label="Mentee Couple or Priest *"
                value={menteeName}
                disabled={!canManagePairing}
                onChange={(name) => {
                  setMenteeName(name);
                  setMenteeProfileId('');
                }}
                placeholder="Select rookie or presenting couple..."
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Vocation</label>
                <Select
                  value={menteeEntityType}
                  disabled={!canManagePairing}
                  onChange={(e) => setMenteeEntityType(e.target.value as 'couple' | 'priest')}
                >
                  <option value="couple">Couple</option>
                  <option value="priest">Priest</option>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Target Talk Set</label>
                <Select
                  value={talkSet}
                  disabled={!canManagePairing}
                  onChange={(e) =>
                    handleSelectTalkSet(e.target.value as 'set_1' | 'set_2' | 'set_3')
                  }
                >
                  <option value="set_1">Set 1</option>
                  <option value="set_2">Set 2</option>
                  <option value="set_3">Set 3 (Admin)</option>
                </Select>
              </div>
            </div>

            {/* Certified Workshopper Pool Selector (disables prior workshoppers for same mentee!) */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#53565A]">
                Pick from Certified Workshopper Pool
              </label>
              <Select
                value={workshopperProfileId}
                disabled={!canManagePairing}
                onChange={(e) => handlePickPoolWorkshopper(e.target.value)}
              >
                <option value="">Select Certified 3-Setter Workshopper...</option>
                {workshopperPool.map((ws) => {
                  const key = normalizeNameKey(ws.coupleName);
                  const alreadyMentored = priorWorkshopperKeys.has(key);
                  return (
                    <option key={ws.profileId} value={ws.profileId} disabled={alreadyMentored}>
                      {ws.coupleName} —{' '}
                      {alreadyMentored
                        ? 'Blocked (Mentored Earlier Set)'
                        : ws.activeMenteeCount === 0
                          ? 'Available'
                          : `Mentoring ${ws.activeMenteeCount}`}
                    </option>
                  );
                })}
              </Select>
            </div>

            <div>
              <RosterNameAutocomplete
                label="Assigned Workshopper Couple *"
                value={workshopperName}
                entityFilter="couple"
                disabled={!canManagePairing}
                onChange={(name) => {
                  setWorkshopperName(name);
                  const matched = workshopperPool.find(
                    (w) => normalizeNameKey(w.coupleName) === normalizeNameKey(name)
                  );
                  setWorkshopperProfileId(matched?.profileId ?? '');
                  setWorkshopperUid(matched?.ownerUid ?? '');
                }}
                placeholder="Or search community roster..."
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#53565A]">
                Deeper Weekend Completed Date
              </label>
              <Input
                type="date"
                disabled={!canManagePairing}
                value={deeperCompletedDate}
                onChange={(e) => setDeeperCompletedDate(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#53565A]">
                Workshopping Start Date
              </label>
              <Input
                type="date"
                disabled={!canManagePairing}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#53565A]">
                Target Rookie Weekend
              </label>
              <Select
                value={targetWeekendId}
                disabled={!canManagePairing}
                onChange={(e) => setTargetWeekendId(e.target.value)}
              >
                <option value="">Unscheduled / TBD</option>
                {weekends.map((w) => (
                  <option key={w.id} value={w.id}>
                    {formatWeekendName(w.startDate)} ({w.startDate}) — {w.venueName}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <RosterNameAutocomplete
                label="Observing Admin Couple (≠ Workshopper)"
                value={observingAdminCouple}
                entityFilter="couple"
                disabled={!canManagePairing}
                onChange={setObservingAdminCouple}
                placeholder="Assign independent 3-setter Admin..."
              />
            </div>
          </div>

          {priorWorkshoppers.length > 0 && (
            <p className="text-xs text-[#53565A]/80">
              Prior Set Workshoppers for {menteeName}:{' '}
              <strong>
                {priorWorkshoppers
                  .map((p) => `${p.workshopperName} (${p.talkSet.replace('_', ' ').toUpperCase()})`)
                  .join(', ')}
              </strong>{' '}
              — automatically excluded for {talkSet.replace('_', ' ').toUpperCase()}.
            </p>
          )}

          {isDuplicateWorkshopper && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#CB333B]">
              Different Workshopper Per Set Violation: {workshopperName} already mentored{' '}
              {menteeName} on a previous Talk Set. Select a different couple before saving.
            </div>
          )}

          {conflictWarnings.length > 0 && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 space-y-1 text-xs text-amber-950">
              {conflictWarnings.map((warn) => (
                <p key={warn} className="flex items-start gap-1.5 font-medium">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-700" />
                  <span>{warn}</span>
                </p>
              ))}
            </div>
          )}
        </div>

        {/* Talk-by-Talk AO2019 Readiness Checklist (Editable by Pillar 2, ZET, and Assigned Workshopper) */}
        <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#53565A] flex items-center gap-1.5">
              <BookOpenCheck className="h-4 w-4 text-[#CB333B]" />
              AO2019 Talk-by-Talk Readiness ({progress.done}/{progress.total})
            </h3>
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-[#53565A]">Stage:</label>
              <Select
                value={status}
                disabled={!canLogSessions}
                onChange={(e) => setStatus(e.target.value as WorkshopPairingStatus)}
                className="min-h-[34px] py-1 text-xs bg-white"
              >
                <option value="assigned">Assigned</option>
                <option value="drafting">Drafting</option>
                <option value="in_workshopping">In Workshopping</option>
                <option value="weekend_ready">Weekend-Ready (Certified)</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {activeTalkDefs.map((def) => {
              const checked = Boolean(talkChecklists[def.key]);
              return (
                <label
                  key={def.key}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-xs cursor-pointer transition-colors ${
                    checked
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                      : 'border-gray-200 bg-white text-[#53565A]'
                  }`}
                >
                  <span className="flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={!canLogSessions}
                      onChange={(e) => {
                        const next = { ...talkChecklists, [def.key]: e.target.checked };
                        setTalkChecklists(next);
                        const nextDone = countChecklistProgress(talkSet, next).done;
                        if (nextDone > 0 && status === 'assigned') {
                          setStatus('in_workshopping');
                        }
                      }}
                      className="h-4 w-4 accent-[#CB333B]"
                    />
                    {def.label}
                  </span>
                  <span className="text-[11px] text-[#53565A]/65">{def.day}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Shared Workshopping Session Log */}
        {!isNew && (
          <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#53565A] flex items-center gap-1.5">
                <ClipboardList className="h-4 w-4 text-[#CB333B]" />
                Shared Workshopping Session Log ({sessions.length})
              </h3>
              <span className="text-[11px] text-[#53565A]/65">
                Shared by Pillar 2, ZET &amp; Assigned Workshopper
              </span>
            </div>

            {canLogSessions && (
              <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 space-y-2.5">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#53565A]">Session Date</label>
                    <Input
                      type="date"
                      value={sessionDate}
                      onChange={(e) => setSessionDate(e.target.value)}
                      className="bg-white text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-[11px] font-semibold text-[#53565A]">
                      Talks Reviewed
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {activeTalkDefs.map((def) => {
                        const active = sessionTalks.includes(def.label);
                        return (
                          <button
                            key={def.key}
                            type="button"
                            onClick={() =>
                              setSessionTalks((prev) =>
                                prev.includes(def.label)
                                  ? prev.filter((t) => t !== def.label)
                                  : [...prev, def.label]
                              )
                            }
                            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                              active
                                ? 'border-[#CB333B] bg-[#CB333B] text-white'
                                : 'border-gray-200 bg-white text-[#53565A] hover:bg-gray-50'
                            }`}
                          >
                            {def.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <Textarea
                  rows={2}
                  value={sessionNotes}
                  onChange={(e) => setSessionNotes(e.target.value)}
                  placeholder="Brief AO2019 outline fidelity, pacing, and readiness notes (never include private 10/10 conjugal dialogue letters)..."
                  className="bg-white text-xs"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-[#53565A]/65">
                    Privacy Guardrail: Do not enter private 10/10 conjugal dialogue letters.
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={addingSession || !sessionNotes.trim()}
                    onClick={handleAddSession}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {addingSession ? 'Logging...' : 'Log Session'}
                  </Button>
                </div>
              </div>
            )}

            {sessions.length === 0 ? (
              <p className="text-xs text-[#53565A]/65">
                No workshopping sessions recorded yet for this pairing.
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-lg border border-gray-200/80 bg-[#FAFAF8] px-3.5 py-2.5 text-xs space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#53565A] tabular-nums">
                        {s.sessionDate} · {s.talksCovered.join(', ')}
                      </span>
                      <span className="text-[11px] text-[#53565A]/70">
                        {s.loggedByName} ({s.loggedByRole.replace('_', ' ')})
                      </span>
                    </div>
                    <p className="text-[#53565A]/85 leading-relaxed">{s.readinessNotes}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Check-In History */}
            {pairing.checkInLogs.length > 0 && (
              <div className="border-t border-gray-100 pt-3 space-y-1.5">
                <p className="text-xs font-semibold text-[#53565A]">
                  Recent Pillar 2 Check-Ins ({pairing.checkInLogs.length})
                </p>
                {pairing.checkInLogs.slice(0, 3).map((c, idx) => (
                  <div
                    key={`${c.sentAt}-${idx}`}
                    className="rounded-lg border border-[#F0B323]/30 bg-[#FFFDF6] px-3 py-2 text-xs text-[#53565A]"
                  >
                    <span className="font-medium tabular-nums">{c.sentAt}</span> · {c.sentBy}
                    {c.ccZet ? ' (CC: ZET)' : ''}: &ldquo;{c.message}&rdquo;
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Post-Weekend Feedback Loop (Observing Admin / ZET -> Auto-notifies Pillar 2, ZET & Workshopper) */}
        <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-[#53565A]">
              Post-Rookie Weekend Feedback Loop (Observing Admin / ZET)
            </label>
            <span className="text-[11px] text-[#53565A]/65">
              Saving new feedback notifies Pillar 2, ZET &amp; Assigned Workshopper
            </span>
          </div>
          <Textarea
            rows={2}
            disabled={!canManagePairing}
            value={postWeekendFeedback}
            onChange={(e) => setPostWeekendFeedback(e.target.value)}
            placeholder="Record pastoral observations after the Rookie Weekend (e.g., if a specific talk would benefit from further mentoring)..."
            className="bg-white text-xs"
          />
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 pt-4">
          {!isNew && canManagePairing && onDeletePairing ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={async () => {
                await onDeletePairing(pairing.id);
                onClose();
              }}
              className="text-[#CB333B] border-red-200 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove Pairing
            </Button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            {canLogSessions && (
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={saving || isDuplicateWorkshopper}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {saving
                  ? 'Saving...'
                  : canManagePairing
                    ? isNew
                      ? 'Create Pairing'
                      : 'Save Pairing'
                    : 'Save Talk Readiness'}
              </Button>
            )}
          </div>
        </div>
      </form>
    </>
  );
}
