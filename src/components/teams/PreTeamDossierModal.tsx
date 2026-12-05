'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, ShieldCheck, Trash2, UserPlus, X } from 'lucide-react';
import { Button, Input, Select, Textarea } from '@/components/ui/primitives';
import { ParishSelect } from '@/components/ui/ParishSelect';
import { RosterNameAutocomplete } from '@/components/weekend/RosterNameAutocomplete';
import { DOP_PARISHES } from '@/lib/parishes';
import type {
  DeeperWeekendBatch,
  PreTeamCandidate,
  PreTeamDiscernmentSource,
  PreTeamPipelineStage,
} from '@/types/communio';

function createPreTeamId(): string {
  return `pt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

interface PreTeamDossierModalProps {
  open: boolean;
  candidate: PreTeamCandidate | null;
  deeperBatches: DeeperWeekendBatch[];
  canEdit: boolean;
  isZet: boolean;
  actorName: string;
  onClose: () => void;
  onSave: (candidate: PreTeamCandidate) => Promise<void> | void;
  onDelete?: (candidateId: string) => Promise<void> | void;
}

export function PreTeamDossierModal(props: PreTeamDossierModalProps) {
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
      aria-label="Pre-Team Candidate Dossier"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
      >
        <PreTeamDossierBody key={props.candidate?.id ?? 'new-preteam'} {...props} />
      </div>
    </div>
  );
}

function PreTeamDossierBody({
  candidate,
  deeperBatches,
  canEdit,
  isZet,
  actorName,
  onClose,
  onSave,
  onDelete,
}: PreTeamDossierModalProps) {
  const isNew = !candidate;
  const [coupleName, setCoupleName] = useState(candidate?.coupleName ?? '');
  const [entityType, setEntityType] = useState<'couple' | 'priest'>(
    candidate?.entityType ?? 'couple'
  );
  const [homeParish, setHomeParish] = useState(candidate?.homeParish || DOP_PARISHES[0]);
  const [discernmentSource, setDiscernmentSource] = useState<PreTeamDiscernmentSource>(
    candidate?.discernmentSource ?? 'weekend'
  );
  const [discernedWeekendLabel, setDiscernedWeekendLabel] = useState(
    candidate?.discernedWeekendLabel ?? ''
  );
  const [catholicValidMarriage, setCatholicValidMarriage] = useState(
    candidate?.catholicValidMarriage ?? true
  );
  const [dailyDialogue, setDailyDialogue] = useState(candidate?.dailyDialogue ?? true);
  const [kickOff1Done, setKickOff1Done] = useState(candidate?.kickOff1Done ?? false);
  const [kickOff1Date, setKickOff1Date] = useState(candidate?.kickOff1Date ?? '');
  const [kickOff2Done, setKickOff2Done] = useState(candidate?.kickOff2Done ?? false);
  const [kickOff2Date, setKickOff2Date] = useState(candidate?.kickOff2Date ?? '');
  const [zetEndorsed, setZetEndorsed] = useState(candidate?.zetEndorsed ?? false);
  const [zetEndorsedBy, setZetEndorsedBy] = useState(candidate?.zetEndorsedBy ?? '');
  const [deeperBatchId, setDeeperBatchId] = useState(candidate?.deeperBatchId ?? '');
  const [status, setStatus] = useState<PreTeamPipelineStage>(candidate?.status ?? 'discerned');
  const [pastoralNotes, setPastoralNotes] = useState(candidate?.pastoralNotes ?? '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit || !coupleName.trim()) return;
    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const record: PreTeamCandidate = {
        id: candidate?.id ?? createPreTeamId(),
        profileId: candidate?.profileId ?? '',
        coupleName: coupleName.trim(),
        entityType,
        homeParish,
        discernmentSource,
        discernedWeekendLabel: discernedWeekendLabel.trim(),
        catholicValidMarriage,
        dailyDialogue,
        kickOff1Done,
        kickOff1Date: kickOff1Date.trim(),
        kickOff2Done,
        kickOff2Date: kickOff2Date.trim(),
        zetEndorsed,
        zetEndorsedBy: zetEndorsed ? zetEndorsedBy.trim() || actorName : '',
        deeperBatchId,
        status,
        pastoralNotes: pastoralNotes.trim(),
        createdAt: candidate?.createdAt ?? nowIso,
        updatedAt: nowIso,
      };
      await onSave(record);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-gray-200 bg-[#FAFAF8] px-5 py-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#53565A]/70">
            Pillar 2 Formation Pipeline · Pre-Team Dossier
          </p>
          <h2 className="mt-0.5 font-heading text-lg font-medium text-[#53565A] truncate">
            {isNew ? 'add pre-team candidate' : candidate.coupleName}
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

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* Identity & Discernment Source */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <RosterNameAutocomplete
              label="Couple or Priest Name *"
              value={coupleName}
              onChange={(name) => setCoupleName(name)}
              entityFilter={entityType === 'priest' ? 'clergy_religious' : 'couple'}
              placeholder="e.g., Jay❤️Goyi Layug or Fr. Marco Villanueva"
              disabled={!canEdit}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#53565A]">Vocation</label>
            <Select
              value={entityType}
              disabled={!canEdit}
              onChange={(e) => setEntityType(e.target.value as 'couple' | 'priest')}
            >
              <option value="couple">Married Couple</option>
              <option value="priest">Catholic Priest</option>
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#53565A]">Discernment Source</label>
            <Select
              value={discernmentSource}
              disabled={!canEdit}
              onChange={(e) => setDiscernmentSource(e.target.value as PreTeamDiscernmentSource)}
            >
              <option value="weekend">Discerned on a Weekend</option>
              <option value="love_circle">Love Circle Recommendation</option>
              <option value="bridge">Post-Weekend Bridge / Clergy Outreach</option>
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#53565A]">Home Parish</label>
            {canEdit ? (
              <ParishSelect value={homeParish} onChange={setHomeParish} />
            ) : (
              <Input value={homeParish} disabled />
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#53565A]">
              Discerned Weekend / Circle Context
            </label>
            <Input
              value={discernedWeekendLabel}
              disabled={!canEdit}
              onChange={(e) => setDiscernedWeekendLabel(e.target.value)}
              placeholder="e.g., Aug '26 Weekend or BF Homes Love Circle"
            />
          </div>
        </div>

        {/* Canonical Eligibility & Onboarding Checkboxes */}
        <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#53565A]">
              Canonical Readiness &amp; Pre-Team Onboarding Checkpoints
            </p>
            <span className="text-xs text-[#53565A]/70 tabular-nums">
              {[
                catholicValidMarriage,
                dailyDialogue,
                kickOff1Done,
                kickOff2Done,
                zetEndorsed,
              ].filter(Boolean).length}
              /5 Complete
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="flex items-center gap-2.5 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-xs text-[#53565A] cursor-pointer">
              <input
                type="checkbox"
                checked={catholicValidMarriage}
                disabled={!canEdit}
                onChange={(e) => setCatholicValidMarriage(e.target.checked)}
                className="h-4 w-4 accent-[#CB333B]"
              />
              <span>
                {entityType === 'priest'
                  ? 'Ordained Catholic Priest in Good Standing'
                  : 'Catholic & Valid Marriage (5–25 yrs)'}
              </span>
            </label>

            <label className="flex items-center gap-2.5 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-xs text-[#53565A] cursor-pointer">
              <input
                type="checkbox"
                checked={dailyDialogue}
                disabled={!canEdit}
                onChange={(e) => setDailyDialogue(e.target.checked)}
                className="h-4 w-4 accent-[#CB333B]"
              />
              <span>Faithful Daily 10/10 Dialogue Rhythm</span>
            </label>

            <div className="rounded-lg border border-gray-200 bg-white p-3 space-y-2">
              <label className="flex items-center gap-2.5 text-xs font-medium text-[#53565A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={kickOff1Done}
                  disabled={!canEdit}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setKickOff1Done(checked);
                    if (checked && status === 'discerned') setStatus('kick_off_1');
                  }}
                  className="h-4 w-4 accent-[#CB333B]"
                />
                <span>Kick-Off 1 Completed</span>
              </label>
              <Input
                type="date"
                value={kickOff1Date}
                disabled={!canEdit}
                onChange={(e) => setKickOff1Date(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="rounded-lg border border-gray-200 bg-white p-3 space-y-2">
              <label className="flex items-center gap-2.5 text-xs font-medium text-[#53565A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={kickOff2Done}
                  disabled={!canEdit}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setKickOff2Done(checked);
                    if (checked && (status === 'discerned' || status === 'kick_off_1')) {
                      setStatus('kick_off_2');
                    }
                  }}
                  className="h-4 w-4 accent-[#CB333B]"
                />
                <span>Kick-Off 2 Completed</span>
              </label>
              <Input
                type="date"
                value={kickOff2Date}
                disabled={!canEdit}
                onChange={(e) => setKickOff2Date(e.target.value)}
                className="text-xs"
              />
            </div>
          </div>

          {/* ZET Endorsement Gate */}
          <div className="rounded-lg border border-[#F0B323]/60 bg-[#FFFDF6] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2.5 text-xs font-semibold text-[#53565A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={zetEndorsed}
                  disabled={!canEdit}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setZetEndorsed(checked);
                    if (checked) {
                      if (!zetEndorsedBy) setZetEndorsedBy(actorName);
                      if (status === 'kick_off_2' || status === 'kick_off_1') {
                        setStatus('ready_for_deeper');
                      }
                    }
                  }}
                  className="h-4 w-4 accent-[#CB333B]"
                />
                <ShieldCheck className="h-4 w-4 text-[#CB333B]" />
                <span>ZET Endorsed for National Deeper Weekend</span>
              </label>
              <span className="text-[11px] text-[#53565A]/70">
                {isZet ? 'ZET Endorsement Authority' : 'Coordinated with ZET'}
              </span>
            </div>
            {zetEndorsed && (
              <Input
                value={zetEndorsedBy}
                disabled={!canEdit}
                onChange={(e) => setZetEndorsedBy(e.target.value)}
                placeholder="Endorsed by (e.g., Jonathan❤️Eden Catalla & Fr. Edgar Moron)"
                className="text-xs bg-white"
              />
            )}
          </div>
        </div>

        {/* Pipeline Stage & Deeper Weekend Target */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#53565A]">Pipeline Stage</label>
            <Select
              value={status}
              disabled={!canEdit}
              onChange={(e) => setStatus(e.target.value as PreTeamPipelineStage)}
            >
              <option value="discerned">Discerned</option>
              <option value="kick_off_1">Kick-Off 1 Complete</option>
              <option value="kick_off_2">Kick-Off 2 Complete</option>
              <option value="ready_for_deeper">Ready for Deeper Weekend</option>
              <option value="attended_deeper">Attended Deeper Weekend</option>
              <option value="writing">Active Talk Writing (Set 1)</option>
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#53565A]">
              Target National Deeper Weekend (NET)
            </label>
            <Select
              value={deeperBatchId}
              disabled={!canEdit}
              onChange={(e) => setDeeperBatchId(e.target.value)}
            >
              <option value="">Not assigned to a Deeper batch yet</option>
              {deeperBatches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.batchLabel} ({b.startDate})
                </option>
              ))}
            </Select>
          </div>
        </div>

        {/* Pastoral Discernment Notes */}
        <div className="space-y-1">
          <label className="text-xs font-semibold text-[#53565A]">
            Pastoral Accompaniment &amp; Discernment Notes
          </label>
          <Textarea
            rows={3}
            value={pastoralNotes}
            disabled={!canEdit}
            onChange={(e) => setPastoralNotes(e.target.value)}
            placeholder="Availability, spiritual readiness, and accompaniment notes..."
          />
          <p className="text-[11px] text-[#53565A]/65">
            Sacred Conjugal Boundary (RA 10173): Never record private 10/10 conjugal dialogue letters or unconsented home addresses.
          </p>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 pt-4">
          {!isNew && canEdit && onDelete ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={async () => {
                await onDelete(candidate.id);
                onClose();
              }}
              className="text-[#CB333B] border-red-200 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </Button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              {canEdit ? 'Cancel' : 'Close'}
            </Button>
            {canEdit && (
              <Button type="submit" variant="primary" size="sm" disabled={saving || !coupleName.trim()}>
                {isNew ? <UserPlus className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                {saving ? 'Saving...' : isNew ? 'Add to Pipeline' : 'Save Changes'}
              </Button>
            )}
          </div>
        </div>
      </form>
    </>
  );
}
