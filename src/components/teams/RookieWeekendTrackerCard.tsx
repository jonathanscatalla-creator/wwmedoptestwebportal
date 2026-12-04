'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Heart,
  Plus,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import {
  CLICKABLE_CARD_CLASS,
  CardViewDetailsCue,
  UniversalCardModal,
  useUrlModalState,
} from '@/components/ui/UniversalCardModal';
import { MASKED_VALUE, useEntityPermissions } from '@/hooks/useEntityPermissions';
import { useCommunioStore } from '@/store/useCommunioStore';
import { formatWeekendName } from '@/lib/utils';
import type { RookiePresentationStatus, RookieWeekendRecord } from '@/types/communio';

const STATUS_BADGE: Record<
  RookiePresentationStatus,
  { label: string; variant: 'slate' | 'yellow' | 'emerald' | 'crimson' }
> = {
  assigned: { label: 'Assigned', variant: 'slate' },
  in_progress: { label: 'In Progress', variant: 'yellow' },
  completed_passed: { label: 'Completed & Passed', variant: 'emerald' },
  needs_re_evaluation: { label: 'Needs Re-Evaluation', variant: 'crimson' },
};

const SET_LABEL: Record<'set_1' | 'set_2' | 'set_3', string> = {
  set_1: 'Set 1',
  set_2: 'Set 2',
  set_3: 'Set 3',
};

export function RookieWeekendTrackerCard({ canManage }: { canManage: boolean }) {
  const rookieWeekendRecords = useCommunioStore((s) => s.rookieWeekendRecords);
  const addRookieWeekendRecord = useCommunioStore((s) => s.addRookieWeekendRecord);
  const updateRookieWeekendRecord = useCommunioStore((s) => s.updateRookieWeekendRecord);
  const weekends = useCommunioStore((s) => s.weekends);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const weekendRosters = useCommunioStore((s) => s.weekendRosters);

  const [showForm, setShowForm] = useState(false);
  const [presentingCoupleName, setPresentingCoupleName] = useState('');
  const [weekendId, setWeekendId] = useState(weekends[0]?.id ?? '');
  const [talkSet, setTalkSet] = useState<'set_1' | 'set_2' | 'set_3'>('set_1');
  const [presentationOrder, setPresentationOrder] = useState<1 | 2>(1);
  const [observingAdminCouple, setObservingAdminCouple] = useState('');
  const [workshopperCouple, setWorkshopperCouple] = useState('');
  const [evaluationStatus, setEvaluationStatus] =
    useState<RookiePresentationStatus>('assigned');
  const [evaluatorFeedback, setEvaluatorFeedback] = useState('');
  const [affirmationNotes, setAffirmationNotes] = useState('');
  const [presentingPriestNote, setPresentingPriestNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [nowTs] = useState(() => Date.now());

  // Clickable Rookie Evaluation Modal state
  const [activeRookieId, setActiveRookieId] = useUrlModalState('rookie_record');
  const [editingRookie, setEditingRookie] = useState(false);
  const [rookieDraft, setRookieDraft] = useState({
    evaluationStatus: 'assigned' as RookiePresentationStatus,
    observingAdminCouple: '',
    workshopperCouple: '',
    evaluatorFeedback: '',
    affirmationNotes: '',
  });
  const selectedRookie =
    rookieWeekendRecords.find((r) => r.id === activeRookieId) ?? null;
  const rookiePerms = useEntityPermissions(
    'rookie_record',
    selectedRookie ? { observingAdminCouple: selectedRookie.observingAdminCouple } : null
  );
  const canEditSelectedRookie = canManage || rookiePerms.canEdit;

  const openRookieModal = (rec: RookieWeekendRecord) => {
    setEditingRookie(false);
    setRookieDraft({
      evaluationStatus: rec.evaluationStatus,
      observingAdminCouple: rec.observingAdminCouple,
      workshopperCouple: rec.workshopperCouple,
      evaluatorFeedback: rec.evaluatorFeedback ?? '',
      affirmationNotes: rec.affirmationNotes ?? '',
    });
    setActiveRookieId(rec.id);
  };

  // Recency & Workshopping Governance Alerts
  // Unifies couple names ("Jay❤️Ana" & "Jay❤️Ana Mangussad" -> "jay ana") across ALL sources
  const recencyAlerts = useMemo(() => {
    const coupleKey = (raw: string) => {
      const tokens = raw
        .replace(/[❤️♥❤&+]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase()
        .split(' ')
        .filter(Boolean);
      return tokens.slice(0, 2).join(' ');
    };

    const lastPresentedByCouple = new Map<string, { date: string; name: string }>();

    const recordDate = (name: string, date: string) => {
      if (!name.trim() || !date) return;
      const key = coupleKey(name);
      if (!key) return;
      const prev = lastPresentedByCouple.get(key);
      if (!prev || date > prev.date) {
        lastPresentedByCouple.set(key, {
          date,
          name: name.length >= (prev?.name.length ?? 0) ? name : prev!.name,
        });
      }
    };

    for (const r of rookieWeekendRecords) {
      recordDate(r.presentingCoupleName, r.presentedAt);
    }

    for (const wt of weekendTeams) {
      const w = weekends.find((wk) => wk.id === wt.weekendId);
      if (w) recordDate(wt.coupleOrPriestName, w.startDate);
    }

    for (const wr of weekendRosters) {
      if (
        wr.role === 'Presenting Couple' ||
        wr.role === 'Team Couple' ||
        wr.role === 'Team Priest' ||
        wr.role === 'Head Couple'
      ) {
        const w = weekends.find((wk) => wk.id === wr.weekendId);
        if (w) recordDate(wr.participantName, w.startDate);
      }
    }

    const alerts: { coupleName: string; monthsSince: number; level: 'warn_12' | 'redeeper_24'; lastDate: string }[] = [];
    for (const { date, name } of lastPresentedByCouple.values()) {
      const ts = new Date(date).getTime();
      if (Number.isNaN(ts) || ts > nowTs) continue;
      const months = Math.floor((nowTs - ts) / (1000 * 60 * 60 * 24 * 30.4375));
      if (months >= 24) {
        alerts.push({ coupleName: name, monthsSince: months, level: 'redeeper_24', lastDate: date });
      } else if (months >= 12) {
        alerts.push({ coupleName: name, monthsSince: months, level: 'warn_12', lastDate: date });
      }
    }
    return alerts.sort((a, b) => b.monthsSince - a.monthsSince);
  }, [rookieWeekendRecords, weekendTeams, weekendRosters, weekends, nowTs]);

  // Detect duplicate workshoppers across Sets 1-3 for the same couple
  const duplicateWorkshopperCouples = useMemo(() => {
    const byCouple = new Map<string, Set<string>>();
    const flagged = new Set<string>();
    for (const r of rookieWeekendRecords) {
      const cKey = r.presentingCoupleName.trim().toLowerCase();
      const wKey = r.workshopperCouple.trim().toLowerCase();
      if (!byCouple.has(cKey)) byCouple.set(cKey, new Set());
      const seen = byCouple.get(cKey)!;
      if (seen.has(wKey)) {
        flagged.add(r.presentingCoupleName);
      } else {
        seen.add(wKey);
      }
    }
    return Array.from(flagged);
  }, [rookieWeekendRecords]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!presentingCoupleName.trim()) {
      setFormError('Presenting Couple name is required.');
      return;
    }
    const wk = weekends.find((w) => w.id === weekendId);
    const res = addRookieWeekendRecord({
      presentingCoupleName: presentingCoupleName.trim(),
      weekendId: wk?.id ?? 'custom',
      weekendLabel: wk ? formatWeekendName(wk.startDate) : 'WWME DOP Weekend',
      venueName: wk?.venueName ?? 'Diocese of Parañaque',
      talkSet,
      presentationOrder,
      observingAdminCouple: observingAdminCouple.trim(),
      workshopperCouple: workshopperCouple.trim(),
      evaluationStatus,
      evaluatorFeedback: evaluatorFeedback.trim() || undefined,
      affirmationNotes: affirmationNotes.trim() || undefined,
      presentingPriestNote: presentingPriestNote.trim() || undefined,
      presentedAt: wk?.startDate ?? new Date().toISOString().slice(0, 10),
    });

    if (!res.ok) {
      setFormError(res.error ?? 'Could not save Rookie Weekend record.');
      return;
    }

    setPresentingCoupleName('');
    setObservingAdminCouple('');
    setWorkshopperCouple('');
    setEvaluatorFeedback('');
    setAffirmationNotes('');
    setPresentingPriestNote('');
    setShowForm(false);
    setSavedNotice('Rookie Weekend presentation & affirmation saved.');
    setTimeout(() => setSavedNotice(null), 4000);
  };

  return (
    <Card accentStrip="yellow">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5 text-[#F0B323]" />
              Rookie Weekend Tracking &amp; Affirmations
            </CardTitle>
            <CardDescription>
              Track 1st &amp; 2nd presentations across Sets 1–3, uphold the Observing Admin ≠ Workshopper guideline, and publish encouraging affirmations to couples&apos; profiles.
            </CardDescription>
          </div>
          {canManage && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                setFormError(null);
                setShowForm((v) => !v);
              }}
            >
              {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {showForm ? 'Close' : 'Log Rookie Presentation'}
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {savedNotice && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {savedNotice}
          </div>
        )}

        {/* Recency & Distinct Workshopper Governance Alerts */}
        {(recencyAlerts.length > 0 || duplicateWorkshopperCouples.length > 0) && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 fold-hinge-safe">
            {recencyAlerts.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-950">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                  Presenting Team Recency Watch ({recencyAlerts.length})
                </p>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {recencyAlerts.slice(0, 6).map((a) => (
                    <div
                      key={a.coupleName}
                      className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg bg-white/80 px-2.5 py-1.5 text-[11px]"
                    >
                      <EntityTagButton
                        variant="default"
                        showChevron
                        target={{ kind: 'profile', displayName: a.coupleName }}
                      >
                        {a.coupleName}
                      </EntityTagButton>
                      <EntityTagButton
                        variant={a.level === 'redeeper_24' ? 'crimson' : 'yellow'}
                        target={{
                          kind: 'info',
                          category: 'presenting team recency watch',
                          title:
                            a.level === 'redeeper_24'
                              ? 'Re-Deepering Recommended (24+ Months)'
                              : 'Recency Check (12+ Months)',
                          subtitle: a.coupleName,
                          summary: `Last recorded presentation date: ${a.lastDate} (${a.monthsSince} months ago).`,
                          facts: [
                            {
                              label: 'Couple Profile',
                              value: a.coupleName,
                              target: { kind: 'profile', displayName: a.coupleName },
                            },
                          ],
                        }}
                      >
                        {a.level === 'redeeper_24'
                          ? `Re-Deepering (${a.monthsSince}m)`
                          : `Inactive ${a.monthsSince}m`}
                      </EntityTagButton>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {duplicateWorkshopperCouples.length > 0 && (
              <div className="rounded-xl border border-red-200 bg-red-50/60 p-3.5 space-y-1.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#CB333B]">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  Distinct Workshopper Check
                </p>
                <p className="text-[11px] text-[#53565A]/85">
                  Sets 1, 2, and 3 should be mentored by distinct workshopping couples. Review mentors for:{' '}
                  <strong>{duplicateWorkshopperCouples.join(', ')}</strong>.
                </p>
              </div>
            )}
          </div>
        )}

        {/* New Rookie Evaluation Form */}
        {showForm && canManage && (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[#F0B323]/50 bg-[#FFFDF7] p-4 space-y-3"
          >
            <p className="text-xs font-semibold text-[#53565A]">
              Record Rookie Weekend Evaluation &amp; Couple Affirmation
            </p>
            {formError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#CB333B]">
                {formError}
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                  Presenting Couple *
                </label>
                <Input
                  required
                  value={presentingCoupleName}
                  onChange={(e) => setPresentingCoupleName(e.target.value)}
                  placeholder="e.g., Jay❤️Ana Mangussad"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                  Weekend
                </label>
                <Select value={weekendId} onChange={(e) => setWeekendId(e.target.value)}>
                  {[...weekends]
                    .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''))
                    .map((w) => (
                      <option key={w.id} value={w.id}>
                        {formatWeekendName(w.startDate)} — {w.venueName}
                      </option>
                    ))}
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                    Talk Set
                  </label>
                  <Select
                    value={talkSet}
                    onChange={(e) => setTalkSet(e.target.value as 'set_1' | 'set_2' | 'set_3')}
                  >
                    <option value="set_1">Set 1</option>
                    <option value="set_2">Set 2</option>
                    <option value="set_3">Set 3</option>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                    Presentation #
                  </label>
                  <Select
                    value={String(presentationOrder)}
                    onChange={(e) => setPresentationOrder(Number(e.target.value) as 1 | 2)}
                  >
                    <option value="1">1st (Rookie)</option>
                    <option value="2">2nd (Full)</option>
                  </Select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                  Workshopper Couple *
                </label>
                <Input
                  required
                  value={workshopperCouple}
                  onChange={(e) => setWorkshopperCouple(e.target.value)}
                  placeholder="e.g., Dado❤️Cory Hipolito"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                  Observing Admin Couple * (≠ Workshopper)
                </label>
                <Input
                  required
                  value={observingAdminCouple}
                  onChange={(e) => setObservingAdminCouple(e.target.value)}
                  placeholder="e.g., Enjie❤️Edna Vargas"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                  Evaluation Status
                </label>
                <Select
                  value={evaluationStatus}
                  onChange={(e) => setEvaluationStatus(e.target.value as RookiePresentationStatus)}
                >
                  <option value="assigned">Assigned</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed_passed">Completed &amp; Passed</option>
                  <option value="needs_re_evaluation">Needs Re-Evaluation</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                  Admin Couple Affirmation Note (Displayed on Couple&apos;s Profile)
                </label>
                <Textarea
                  rows={2}
                  value={affirmationNotes}
                  onChange={(e) => setAffirmationNotes(e.target.value)}
                  placeholder="Warm encouraging message affirming their sacramental witness..."
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                  Presenting Priest / Evaluator Feedback
                </label>
                <Textarea
                  rows={2}
                  value={evaluatorFeedback}
                  onChange={(e) => setEvaluatorFeedback(e.target.value)}
                  placeholder="Outline adherence, pacing, and pastoral observations..."
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" size="sm" variant="ghost" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" variant="primary">
                <Sparkles className="h-3.5 w-3.5 text-[#F0B323]" />
                Save Rookie Record
              </Button>
            </div>
          </form>
        )}

        {/* Minimalist Rookie Records List */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 fold-hinge-safe">
          {rookieWeekendRecords.map((rec) => {
            const meta = STATUS_BADGE[rec.evaluationStatus];
            const setBadgeText = `${
              rec.presentationOrder === 1 ? '🎖️ Rookie' : '🌟 2nd'
            } ${SET_LABEL[rec.talkSet]}`;
            return (
              <div
                key={rec.id}
                role="button"
                tabIndex={0}
                onClick={() => openRookieModal(rec)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openRookieModal(rec);
                  }
                }}
                className={`group rounded-2xl border border-gray-200/80 bg-[#FAFAF8] p-4 space-y-2.5 hover:border-[#F0B323] hover:bg-white ${CLICKABLE_CARD_CLASS}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <EntityTagButton
                      variant="default"
                      size="sm"
                      showChevron
                      target={{ kind: 'profile', displayName: rec.presentingCoupleName }}
                    >
                      {rec.presentingCoupleName}
                    </EntityTagButton>
                    <p className="text-[11px] text-[#53565A]/75 truncate pl-0.5">
                      {rec.venueName} • {rec.presentedAt}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <EntityTagButton
                      variant="teal"
                      showChevron
                      target={{
                        kind: 'weekend',
                        weekendId: rec.weekendId,
                        label: rec.weekendLabel,
                      }}
                    >
                      {rec.weekendLabel}
                    </EntityTagButton>
                  </div>
                </div>

                {/* Minimalist Interactive Tag Strip (Evaluators & Status open popups) */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <EntityTagButton
                    variant="gold"
                    target={{
                      kind: 'info',
                      category: 'rookie presentation evaluation',
                      title: `${rec.presentingCoupleName} — ${setBadgeText}`,
                      subtitle: `${rec.weekendLabel} • ${meta.label}`,
                      summary:
                        rec.affirmationNotes ||
                        rec.evaluatorFeedback ||
                        `Mentored by ${rec.workshopperCouple} and observed by ${rec.observingAdminCouple}.`,
                      notes: rec.evaluatorFeedback,
                      facts: [
                        {
                          label: 'Workshopper Couple',
                          value: rec.workshopperCouple,
                          target: { kind: 'profile', displayName: rec.workshopperCouple },
                        },
                        {
                          label: 'Observing Admin Couple',
                          value: rec.observingAdminCouple,
                          target: { kind: 'profile', displayName: rec.observingAdminCouple },
                        },
                        {
                          label: 'Weekend Batch',
                          value: rec.weekendLabel,
                          target: {
                            kind: 'weekend',
                            weekendId: rec.weekendId,
                            label: rec.weekendLabel,
                          },
                        },
                      ],
                    }}
                  >
                    {setBadgeText}
                  </EntityTagButton>
                  <EntityTagButton
                    variant={meta.variant}
                    target={{
                      kind: 'info',
                      category: 'evaluation status',
                      title: meta.label,
                      subtitle: `${rec.presentingCoupleName} • ${rec.weekendLabel}`,
                      summary:
                        rec.affirmationNotes ||
                        rec.evaluatorFeedback ||
                        'Verified under the Observing Admin ≠ Workshopper guideline.',
                    }}
                  >
                    {meta.label}
                  </EntityTagButton>
                  {rec.workshopperCouple && (
                    <EntityTagButton
                      variant="slate"
                      showChevron
                      target={{ kind: 'profile', displayName: rec.workshopperCouple }}
                    >
                      Mentor: {rec.workshopperCouple}
                    </EntityTagButton>
                  )}
                  {rec.observingAdminCouple && (
                    <EntityTagButton
                      variant="emerald"
                      showChevron
                      target={{ kind: 'profile', displayName: rec.observingAdminCouple }}
                    >
                      Admin: {rec.observingAdminCouple}
                    </EntityTagButton>
                  )}
                  {rec.affirmationNotes && (
                    <EntityTagButton
                      variant="red"
                      icon={<Heart className="h-2.5 w-2.5" />}
                      target={{
                        kind: 'info',
                        category: 'presenting affirmation',
                        title: `Affirmation — ${rec.presentingCoupleName}`,
                        subtitle: `${rec.weekendLabel} (${setBadgeText})`,
                        summary: `"${rec.affirmationNotes}"`,
                        notes: rec.evaluatorFeedback
                          ? `Evaluator Notes: ${rec.evaluatorFeedback}`
                          : undefined,
                      }}
                    >
                      Affirmation Note
                    </EntityTagButton>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {canManage && rec.evaluationStatus !== 'completed_passed' ? (
                    <div onClick={(e) => e.stopPropagation()}>
                      <Button
                        size="sm"
                        variant="teal"
                        onClick={() =>
                          updateRookieWeekendRecord(rec.id, {
                            evaluationStatus: 'completed_passed',
                          })
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark Passed
                      </Button>
                    </div>
                  ) : (
                    <span />
                  )}
                  <CardViewDetailsCue label="Evaluation & Affirmation" />
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>

      {/* Rookie Weekend Evaluation & Affirmation Pop-Up Modal */}
      <UniversalCardModal
        open={Boolean(selectedRookie)}
        onOpenChange={(open) => {
          if (!open) {
            setEditingRookie(false);
            setActiveRookieId(null);
          }
        }}
        modalType="rookie_record"
        entityId={selectedRookie?.id}
        entityCategory="Pillar 2 • Rookie Presentation & Affirmation"
        title={
          selectedRookie
            ? `${selectedRookie.presentingCoupleName} — ${SET_LABEL[selectedRookie.talkSet]}`
            : 'rookie presentation'
        }
        subtitle={
          selectedRookie
            ? `${selectedRookie.weekendLabel} • ${selectedRookie.venueName} • ${rookiePerms.roleSummary}`
            : undefined
        }
        canEdit={canEditSelectedRookie}
        isEditing={editingRookie}
        onStartEdit={() => {
          if (!selectedRookie) return;
          setRookieDraft({
            evaluationStatus: selectedRookie.evaluationStatus,
            observingAdminCouple: selectedRookie.observingAdminCouple,
            workshopperCouple: selectedRookie.workshopperCouple,
            evaluatorFeedback: selectedRookie.evaluatorFeedback ?? '',
            affirmationNotes: selectedRookie.affirmationNotes ?? '',
          });
          setEditingRookie(true);
        }}
        editLabel="Edit Evaluation"
      >
        {selectedRookie && (
          <div className="space-y-4 text-xs">
            {!editingRookie ? (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3">
                    <p className="text-[11px] text-slate-500">Status</p>
                    <p className="mt-1 font-semibold text-emerald-700">
                      {STATUS_BADGE[selectedRookie.evaluationStatus].label}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3">
                    <p className="text-[11px] text-slate-500">Workshopper Mentor</p>
                    <p className="mt-1 font-semibold text-[#53565A]">
                      {selectedRookie.workshopperCouple || '—'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3">
                    <p className="text-[11px] text-slate-500">Observing Admin Couple</p>
                    <p className="mt-1 font-semibold text-[#007a82]">
                      {selectedRookie.observingAdminCouple || '—'}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#F0B323]/50 bg-[#FFFDF7] p-4 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9A7000]">
                    Celebratory Affirmation Letter
                  </p>
                  <p className="text-sm italic text-[#53565A] leading-relaxed">
                    {selectedRookie.affirmationNotes
                      ? `"${selectedRookie.affirmationNotes}"`
                      : 'Joyful witness affirmed by the Diocese of Parañaque community!'}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Observing Admin / Evaluator Pastoral Notes
                  </p>
                  <p className="text-[#53565A]/90 leading-relaxed">
                    {canEditSelectedRookie
                      ? selectedRookie.evaluatorFeedback || 'No evaluator feedback recorded yet.'
                      : MASKED_VALUE}
                  </p>
                </div>
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateRookieWeekendRecord(selectedRookie.id, {
                    evaluationStatus: rookieDraft.evaluationStatus,
                    observingAdminCouple: rookieDraft.observingAdminCouple.trim(),
                    workshopperCouple: rookieDraft.workshopperCouple.trim(),
                    evaluatorFeedback: rookieDraft.evaluatorFeedback.trim() || undefined,
                    affirmationNotes: rookieDraft.affirmationNotes.trim() || undefined,
                  });
                  setEditingRookie(false);
                }}
                className="space-y-3"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Evaluation Status
                    </label>
                    <Select
                      value={rookieDraft.evaluationStatus}
                      onChange={(e) =>
                        setRookieDraft((d) => ({
                          ...d,
                          evaluationStatus: e.target.value as RookiePresentationStatus,
                        }))
                      }
                    >
                      <option value="assigned">Assigned</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed_passed">Completed &amp; Passed</option>
                      <option value="needs_re_evaluation">Needs Re-Evaluation</option>
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Workshopper Couple
                    </label>
                    <Input
                      value={rookieDraft.workshopperCouple}
                      onChange={(e) =>
                        setRookieDraft((d) => ({ ...d, workshopperCouple: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Observing Admin Couple
                    </label>
                    <Input
                      value={rookieDraft.observingAdminCouple}
                      onChange={(e) =>
                        setRookieDraft((d) => ({ ...d, observingAdminCouple: e.target.value }))
                      }
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Public Affirmation Letter (Shown on Couple&apos;s Profile)
                  </label>
                  <Textarea
                    rows={2}
                    value={rookieDraft.affirmationNotes}
                    onChange={(e) =>
                      setRookieDraft((d) => ({ ...d, affirmationNotes: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Evaluator Pastoral Feedback (Restricted to Evaluators &amp; ZET)
                  </label>
                  <Textarea
                    rows={3}
                    value={rookieDraft.evaluatorFeedback}
                    onChange={(e) =>
                      setRookieDraft((d) => ({ ...d, evaluatorFeedback: e.target.value }))
                    }
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setEditingRookie(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" variant="primary">
                    Save Evaluation
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
      </UniversalCardModal>
    </Card>
  );
}
