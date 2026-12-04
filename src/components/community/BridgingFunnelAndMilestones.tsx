'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Baby,
  CheckCircle2,
  Heart,
  MessageSquareHeart,
  Plus,
  Send,
  Sparkles,
  Users,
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
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { formatWeekendName } from '@/lib/utils';
import type { OnboardingStage } from '@/types/communio';

const STAGE_META: Record<
  OnboardingStage,
  { step: number; label: string; next?: OnboardingStage; nextLabel?: string; badge: 'yellow' | 'teal' | 'emerald' }
> = {
  sunday_night_grad: {
    step: 1,
    label: 'Stage 1: Sunday Night Graduate',
    next: 'reunion_attended',
    nextLabel: 'Verify 4th-Night Reunion',
    badge: 'yellow',
  },
  reunion_attended: {
    step: 2,
    label: 'Stage 2: 4th-Night / 1st Reunion Attended',
    next: 'love_circle_assigned',
    nextLabel: 'Assign Love Circle',
    badge: 'teal',
  },
  love_circle_assigned: {
    step: 3,
    label: 'Stage 3: Love Circle Assigned',
    next: 'active_dialoguing',
    nextLabel: 'Mark Active Dialoguing',
    badge: 'emerald',
  },
  active_dialoguing: {
    step: 3,
    label: 'Stage 3: Active Dialoguing',
    badge: 'emerald',
  },
};

export function BridgingFunnelAndMilestones({ canManage }: { canManage: boolean }) {
  const { profile: currentUser } = usePermissions();
  const postWeekendBridging = useCommunioStore((s) => s.postWeekendBridging);
  const upsertPostWeekendBridging = useCommunioStore((s) => s.upsertPostWeekendBridging);
  const advanceBridgingStage = useCommunioStore((s) => s.advanceBridgingStage);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const toggleLoveCircleBabyDj = useCommunioStore((s) => s.toggleLoveCircleBabyDj);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const weekends = useCommunioStore((s) => s.weekends);
  const milestonePalancaNotes = useCommunioStore((s) => s.milestonePalancaNotes ?? []);
  const addMilestonePalancaNote = useCommunioStore((s) => s.addMilestonePalancaNote);

  const [activeMilestoneId, setActiveMilestoneId] = useUrlModalState('milestone');
  const [, setActiveLoveCircleId] = useUrlModalState('love_circle');
  const [palancaMessage, setPalancaMessage] = useState('');

  const [showAdd, setShowAdd] = useState(false);
  const [coupleName, setCoupleName] = useState('');
  const [weekendId, setWeekendId] = useState(weekends[0]?.id ?? '');
  const [homeParish, setHomeParish] = useState('Diocese of Parañaque');
  const [isBabyDj, setIsBabyDj] = useState(true);
  const [selectedCircleByRecord, setSelectedCircleByRecord] = useState<Record<string, string>>({});

  // Automated Sacramental Milestone Watcher: 25th Silver, 40th Ruby, 50th Golden Jubilees
  const upcomingMilestones = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const milestones: {
      id: string;
      name: string;
      kind: 'Wedding' | 'Ordination / Profession';
      years: number;
      jubileeLabel: string;
      dateStr: string;
    }[] = [];

    for (const p of communityProfiles) {
      const dateStr =
        p.entityType === 'clergy_religious'
          ? p.ordinationOrProfessionDate
          : p.churchWeddingDate;
      if (!dateStr) continue;
      const yearMatch = dateStr.match(/(19|20)\d{2}/);
      if (!yearMatch) continue;
      const startYear = Number(yearMatch[0]);
      const years = currentYear - startYear;

      let jubileeLabel = '';
      if (years === 25 || years === 24) jubileeLabel = '25th Silver Jubilee';
      else if (years === 40 || years === 39) jubileeLabel = '40th Ruby Jubilee';
      else if (years === 50 || years === 49) jubileeLabel = '50th Golden Jubilee';

      if (jubileeLabel) {
        milestones.push({
          id: p.id,
          name: p.displayName,
          kind: p.entityType === 'clergy_religious' ? 'Ordination / Profession' : 'Wedding',
          years,
          jubileeLabel,
          dateStr,
        });
      }
    }
    return milestones.sort((a, b) => b.years - a.years);
  }, [communityProfiles]);

  const handleAddBridging = (e: FormEvent) => {
    e.preventDefault();
    if (!coupleName.trim()) return;
    const wk = weekends.find((w) => w.id === weekendId);
    upsertPostWeekendBridging({
      coupleDisplayName: coupleName.trim(),
      weekendId: wk?.id ?? 'custom',
      weekendLabel: wk ? formatWeekendName(wk.startDate) : 'WWME DOP Weekend',
      homeParish: homeParish.trim() || 'Diocese of Parañaque',
      currentStage: 'sunday_night_grad',
      reunionAttended: false,
      isBabyDj,
    });
    setCoupleName('');
    setShowAdd(false);
  };

  const stage1Count = postWeekendBridging.filter((b) => b.currentStage === 'sunday_night_grad').length;
  const stage2Count = postWeekendBridging.filter((b) => b.currentStage === 'reunion_attended').length;
  const stage3Count = postWeekendBridging.filter(
    (b) => b.currentStage === 'love_circle_assigned' || b.currentStage === 'active_dialoguing'
  ).length;

  return (
    <div className="space-y-6">
      {/* 1. 3-Stage Post-Weekend Bridging Funnel */}
      <Card accentStrip="teal">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ArrowRight className="h-5 w-5 text-[#00A3AD]" />
                3-Stage Post-Weekend Accompaniment Journey
              </CardTitle>
              <CardDescription>
                Accompany newly encountered couples from Sunday Night Salubong ➔ 4th-Night Reunion ➔ Love Circle placement &amp; Baby Dialogue Journey.
              </CardDescription>
            </div>
            {canManage && (
              <Button size="sm" variant="primary" onClick={() => setShowAdd((v) => !v)}>
                <Plus className="h-4 w-4" />
                Add Graduate Couple
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Funnel Summary Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#F0B323]/40 bg-[#FFFDF7] p-3 text-center">
              <p className="text-[11px] font-semibold uppercase text-[#7A5800]">
                Stage 1: Sunday Night Grads
              </p>
              <p className="mt-1 font-heading text-2xl font-bold text-[#53565A]">{stage1Count}</p>
            </div>
            <div className="rounded-xl border border-[#00A3AD]/40 bg-[#00A3AD]/[0.05] p-3 text-center">
              <p className="text-[11px] font-semibold uppercase text-[#007a82]">
                Stage 2: 4th-Night Reunion
              </p>
              <p className="mt-1 font-heading text-2xl font-bold text-[#53565A]">{stage2Count}</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 text-center">
              <p className="text-[11px] font-semibold uppercase text-emerald-800">
                Stage 3: Love Circle Placed
              </p>
              <p className="mt-1 font-heading text-2xl font-bold text-[#53565A]">{stage3Count}</p>
            </div>
          </div>

          {showAdd && canManage && (
            <form
              onSubmit={handleAddBridging}
              className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 space-y-3 text-xs"
            >
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <Input
                  required
                  value={coupleName}
                  onChange={(e) => setCoupleName(e.target.value)}
                  placeholder="Couple Name (e.g., Eric❤️Judy)"
                />
                <Select value={weekendId} onChange={(e) => setWeekendId(e.target.value)}>
                  {[...weekends]
                    .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''))
                    .map((w) => (
                      <option key={w.id} value={w.id}>
                        {formatWeekendName(w.startDate)}
                      </option>
                    ))}
                </Select>
                <Input
                  value={homeParish}
                  onChange={(e) => setHomeParish(e.target.value)}
                  placeholder="Home Parish"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-[#53565A]">
                  <input
                    type="checkbox"
                    checked={isBabyDj}
                    onChange={(e) => setIsBabyDj(e.target.checked)}
                    className="rounded border-gray-300 text-[#00A3AD]"
                  />
                  Tag for Baby Dialogue Journey (90-Day Post-Weekend Cohort)
                </label>
                <Button type="submit" size="sm" variant="teal">
                  Add to Stage 1
                </Button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 fold-hinge-safe">
            {postWeekendBridging.map((rec) => {
              const meta = STAGE_META[rec.currentStage];
              const assignedCircle = loveCircles.find((lc) => lc.id === rec.assignedLoveCircleId);
              const chosenCircleId =
                selectedCircleByRecord[rec.id] ?? rec.assignedLoveCircleId ?? loveCircles[0]?.id ?? '';

              return (
                <div
                  key={rec.id}
                  className="rounded-2xl border border-gray-200/80 bg-[#FAFAF8] p-3.5 space-y-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <EntityTagButton
                        variant="default"
                        size="sm"
                        showChevron
                        target={{
                          kind: 'profile',
                          profileId: rec.profileId,
                          displayName: rec.coupleDisplayName,
                          fallbackParish: rec.homeParish,
                        }}
                      >
                        {rec.coupleDisplayName}
                      </EntityTagButton>
                      <p className="text-[11px] text-[#53565A]/75 truncate pl-0.5">
                        {rec.homeParish}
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
                      <EntityTagButton
                        variant={meta.badge}
                        target={{
                          kind: 'info',
                          category: 'post-weekend accompaniment',
                          title: meta.label,
                          subtitle: `${rec.coupleDisplayName} • ${rec.weekendLabel}`,
                          summary:
                            meta.nextLabel
                              ? `Next recommended step: ${meta.nextLabel}.`
                              : 'Couple is actively dialoguing in a parish Love Circle.',
                          facts: [
                            {
                              label: 'Couple Profile',
                              value: rec.coupleDisplayName,
                              target: {
                                kind: 'profile',
                                profileId: rec.profileId,
                                displayName: rec.coupleDisplayName,
                              },
                            },
                            {
                              label: 'Encountered Weekend',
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
                        Stage {meta.step}
                      </EntityTagButton>
                      {rec.isBabyDj && (
                        <EntityTagButton
                          variant="orange"
                          target={{
                            kind: 'info',
                            category: 'baby dialogue journey',
                            title: '90-Day Baby DJ Cohort',
                            subtitle: rec.coupleDisplayName,
                            summary:
                              'Accompanying newly encountered couples through their first 90 days of daily dialogue (90-Day Guarantee).',
                          }}
                        >
                          Baby DJ
                        </EntityTagButton>
                      )}
                      {assignedCircle && (
                        <EntityTagButton
                          variant="emerald"
                          showChevron
                          icon={<CheckCircle2 className="h-3 w-3" />}
                          target={{
                            kind: 'love_circle',
                            loveCircleId: assignedCircle.id,
                            name: assignedCircle.name,
                          }}
                        >
                          {assignedCircle.name}
                        </EntityTagButton>
                      )}
                    </div>
                  </div>

                  {canManage && meta.next && (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                      {meta.next === 'love_circle_assigned' && loveCircles.length > 0 && (
                        <Select
                          value={chosenCircleId}
                          onChange={(e) =>
                            setSelectedCircleByRecord((prev) => ({
                              ...prev,
                              [rec.id]: e.target.value,
                            }))
                          }
                          className="min-h-[36px] flex-1 text-xs"
                        >
                          {loveCircles.map((lc) => (
                            <option key={lc.id} value={lc.id}>
                              {lc.name} ({lc.parishCluster})
                            </option>
                          ))}
                        </Select>
                      )}
                      <Button
                        size="sm"
                        variant="teal"
                        onClick={() =>
                          advanceBridgingStage(rec.id, meta.next!, {
                            assignedLoveCircleId:
                              meta.next === 'love_circle_assigned' ? chosenCircleId : undefined,
                            reunionDate:
                              meta.next === 'reunion_attended'
                                ? new Date().toISOString().slice(0, 10)
                                : undefined,
                          })
                        }
                      >
                        {meta.nextLabel}
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 2. Automated Sacramental Milestone Watcher & Baby DJ Cell Support */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 fold-hinge-safe">
        <Card accentStrip="yellow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-5 w-5 text-[#F0B323]" />
              Sacramental Milestone Watcher (25th / 40th / 50th)
            </CardTitle>
            <CardDescription>
              Automatically celebrates Silver, Ruby, and Golden Jubilees. Tap any celebrant card to send a congratulatory Palanca note.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {upcomingMilestones.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-4 text-center text-xs text-[#53565A]/75">
                No 25th, 40th, or 50th Jubilees recorded for the current calendar year yet. Update wedding or ordination dates in the Community Roster to activate alerts.
              </p>
            ) : (
              upcomingMilestones.slice(0, 8).map((m) => {
                const noteCount = milestonePalancaNotes.filter((n) => n.profileId === m.id).length;
                return (
                  <div
                    key={m.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveMilestoneId(m.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveMilestoneId(m.id);
                      }
                    }}
                    className={`group flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F0B323]/40 bg-[#FFFDF7] px-3.5 py-2.5 text-xs ${CLICKABLE_CARD_CLASS}`}
                  >
                    <div className="space-y-0.5">
                      <div onClick={(e) => e.stopPropagation()}>
                        <EntityTagButton
                          variant="red"
                          showChevron
                          icon={<Heart className="h-3 w-3" />}
                          target={{ kind: 'profile', profileId: m.id, displayName: m.name }}
                        >
                          {m.name}
                        </EntityTagButton>
                      </div>
                      <p className="text-[11px] text-[#53565A]/70 pl-0.5">
                        {m.kind} • {m.dateStr}
                        {noteCount > 0 ? ` • ${noteCount} Palanca note${noteCount === 1 ? '' : 's'}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="inline-flex items-center rounded-full border border-[#F0B323]/60 bg-[#F0B323]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#7A5800]">
                        {m.jubileeLabel}
                      </span>
                      <CardViewDetailsCue label="Send Palanca" />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card accentStrip="orange">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Baby className="h-5 w-5 text-[#F68D2E]" />
              Baby Dialogue Journey (90-Day) Cells
            </CardTitle>
            <CardDescription>
              Tap any Love Circle to open its full group details, LCDJ topic, and schedule, or tag Baby DJ cohorts.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {loveCircles.map((lc) => (
              <div
                key={lc.id}
                role="button"
                tabIndex={0}
                onClick={() => setActiveLoveCircleId(lc.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveLoveCircleId(lc.id);
                  }
                }}
                className={`group flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200/80 bg-[#FAFAF8] px-3.5 py-2.5 text-xs ${CLICKABLE_CARD_CLASS}`}
              >
                <div className="space-y-1">
                  <div onClick={(e) => e.stopPropagation()}>
                    <EntityTagButton
                      variant="teal"
                      showChevron
                      icon={<Users className="h-3 w-3" />}
                      target={{ kind: 'love_circle', loveCircleId: lc.id, name: lc.name }}
                    >
                      {lc.name}
                    </EntityTagButton>
                  </div>
                  <p className="text-[11px] text-[#53565A]/70 pl-0.5">
                    {lc.parishCluster} • {lc.leaderCouple}
                  </p>
                </div>
                <div
                  className="flex items-center gap-1.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {lc.isBabyDialogueJourney && (
                    <EntityTagButton
                      variant="orange"
                      target={{
                        kind: 'love_circle',
                        loveCircleId: lc.id,
                        name: lc.name,
                      }}
                    >
                      Baby DJ Cell
                    </EntityTagButton>
                  )}
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => toggleLoveCircleBabyDj(lc.id)}
                      className="cursor-pointer rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#53565A] hover:border-[#F68D2E]"
                    >
                      {lc.isBabyDialogueJourney ? 'Remove Tag' : 'Tag Baby DJ'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Sacramental Milestone Celebration & Community Palanca Pop-Up */}
      {(() => {
        const selectedMilestone =
          upcomingMilestones.find((m) => m.id === activeMilestoneId) ?? null;
        const notes = selectedMilestone
          ? milestonePalancaNotes.filter((n) => n.profileId === selectedMilestone.id)
          : [];

        const handleSendPalanca = (e: FormEvent) => {
          e.preventDefault();
          if (!selectedMilestone || !palancaMessage.trim()) return;
          addMilestonePalancaNote({
            profileId: selectedMilestone.id,
            authorName: currentUser.coupleNickname,
            message: palancaMessage.trim(),
          });
          setPalancaMessage('');
        };

        return (
          <UniversalCardModal
            open={Boolean(selectedMilestone)}
            onOpenChange={(open) => {
              if (!open) {
                setActiveMilestoneId(null);
                setPalancaMessage('');
              }
            }}
            modalType="milestone"
            entityId={selectedMilestone?.id}
            entityCategory="Pillar 3 • Sacramental Jubilee Celebration"
            title={selectedMilestone ? `${selectedMilestone.jubileeLabel} — ${selectedMilestone.name}` : 'sacramental milestone'}
            subtitle={
              selectedMilestone
                ? `${selectedMilestone.kind} Anniversary (${selectedMilestone.dateStr})`
                : undefined
            }
            headerBadges={
              selectedMilestone && (
                <EntityTagButton
                  variant="red"
                  showChevron
                  target={{
                    kind: 'profile',
                    profileId: selectedMilestone.id,
                    displayName: selectedMilestone.name,
                  }}
                >
                  Open Profile: {selectedMilestone.name}
                </EntityTagButton>
              )
            }
          >
            {selectedMilestone && (
              <div className="space-y-4 text-xs">
                <div className="rounded-xl border border-[#F0B323]/40 bg-[#FFFDF7] p-4 text-[#53565A]">
                  <p className="flex items-center gap-1.5 font-heading text-sm font-semibold text-[#7A5800]">
                    <MessageSquareHeart className="h-4 w-4 text-[#CB333B]" />
                    Celebrate This Sacramental Witness
                  </p>
                  <p className="mt-1 leading-relaxed text-[#53565A]/80">
                    Share a heartfelt congratulatory Palanca note, prayer intention, or thanksgiving message to bless{' '}
                    <strong>{selectedMilestone.name}</strong> on their{' '}
                    <strong>{selectedMilestone.jubileeLabel}</strong>.
                  </p>
                </div>

                {/* Congratulatory Palanca Composer (Open to All Community Members) */}
                <form onSubmit={handleSendPalanca} className="space-y-2.5">
                  <Textarea
                    rows={3}
                    value={palancaMessage}
                    onChange={(e) => setPalancaMessage(e.target.value)}
                    placeholder={`Write a warm congratulatory Palanca note for ${selectedMilestone.name}...`}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#53565A]/70">
                      Posting as <strong>{currentUser.coupleNickname}</strong>
                    </span>
                    <Button
                      type="submit"
                      size="sm"
                      variant="primary"
                      disabled={!palancaMessage.trim()}
                    >
                      <Send className="h-3.5 w-3.5 text-[#F0B323]" />
                      Post Palanca Note
                    </Button>
                  </div>
                </form>

                {/* Community Palanca Wall */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Community Palanca Wall ({notes.length})
                  </p>
                  {notes.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 bg-[#FAFAF8] p-4 text-center text-xs text-slate-500">
                      Be the first in our Parañaque WWME family to post a joyful Palanca greeting!
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {notes.map((n) => (
                        <div
                          key={n.id}
                          className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3 space-y-1"
                        >
                          <p className="text-xs leading-relaxed text-[#53565A]">{n.message}</p>
                          <p className="text-[10px] font-medium text-[#007a82]">
                            — {n.authorName} • {n.createdAt.slice(0, 10)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </UniversalCardModal>
        );
      })()}
    </div>
  );
}
