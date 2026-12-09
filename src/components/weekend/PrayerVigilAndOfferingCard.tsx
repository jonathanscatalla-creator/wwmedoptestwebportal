'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  HeartHandshake,
  Lock,
  Mail,
  Save,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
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
import { formatCoupleName, formatWeekendName } from '@/lib/utils';

export function PrayerVigilAndOfferingCard({
  weekendId,
  canManage,
}: {
  weekendId: string;
  canManage: boolean;
}) {
  const weekends = useCommunioStore((s) => s.weekends);
  const candidates = useCommunioStore((s) => s.candidates);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const candidatePrayerMatches = useCommunioStore((s) => s.candidatePrayerMatches);
  const upsertCandidatePrayerMatch = useCommunioStore((s) => s.upsertCandidatePrayerMatch);
  const toggleCandidatePrayerMatchFlag = useCommunioStore((s) => s.toggleCandidatePrayerMatchFlag);
  const updateWeekendAnonymousOffering = useCommunioStore((s) => s.updateWeekendAnonymousOffering);

  const financePerms = useEntityPermissions('financial_transaction');
  const canViewOffering = canManage || financePerms.canViewSensitive;

  const weekend = weekends.find((w) => w.id === weekendId);
  const weekendCandidates = candidates.filter((c) => c.weekendId === weekendId);

  const [activeMatchCandidateId, setActiveMatchCandidateId] = useUrlModalState('prayer_match');
  const [draftPrayerByCandidate, setDraftPrayerByCandidate] = useState<Record<string, string>>({});
  const [offeringInput, setOfferingInput] = useState<string>(
    String(weekend?.anonymousOfferingCollected ?? 0)
  );
  const [offeringSaved, setOfferingSaved] = useState(false);

  const selectedCandidate =
    weekendCandidates.find((c) => c.id === activeMatchCandidateId) ?? null;
  const selectedMatch = selectedCandidate
    ? candidatePrayerMatches.find((m) => m.candidateId === selectedCandidate.id) ?? null
    : null;

  const prayerPerms = useEntityPermissions(
    'prayer_match',
    selectedMatch ? { ownerProfileId: selectedMatch.prayerProfileId } : null
  );
  const canToggleMatch = canManage || prayerPerms.canEdit;

  if (!weekend) return null;

  const unmatchedCount = weekendCandidates.filter(
    (c) => !candidatePrayerMatches.some((m) => m.candidateId === c.id && m.prayerCoupleDisplayName.trim())
  ).length;

  const handleSaveOffering = () => {
    updateWeekendAnonymousOffering(weekend.id, Number(offeringInput) || 0);
    setOfferingSaved(true);
    setTimeout(() => setOfferingSaved(false), 3000);
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 fold-hinge-safe">
      {/* 1:1 Candidate-Prayer Couple Matcher */}
      <Card accentStrip="teal" className="lg:col-span-2">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <HeartHandshake className="h-5 w-5 text-[#00A3AD]" />
                1:1 Candidate–Prayer Couple Matcher ({formatWeekendName(weekend.startDate)})
              </CardTitle>
              <CardDescription>
                Pair every candidate couple with a dedicated community Prayer Couple. Click any match card to open its full Palanca &amp; Salubong checklist.
              </CardDescription>
            </div>
            <EntityTagButton
              variant={unmatchedCount > 0 ? 'amber' : 'emerald'}
              size="sm"
              icon={
                unmatchedCount > 0 ? (
                  <AlertTriangle className="h-3.5 w-3.5" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )
              }
              target={{
                kind: 'info',
                title:
                  unmatchedCount > 0
                    ? `${unmatchedCount} Unmatched Candidate Couples`
                    : 'All Candidate Couples Matched',
                category: `1:1 Prayer Couple Coverage • ${formatWeekendName(weekend.startDate)}`,
                accentStrip: 'teal',
                summary:
                  unmatchedCount > 0
                    ? 'Every candidate couple attending the Weekend needs an assigned community Prayer Couple for Palanca and Sunday Salubong.'
                    : 'All registered candidate couples have a paired Prayer Couple.',
                tags: weekendCandidates.slice(0, 6).map((c) => {
                  const m = candidatePrayerMatches.find((x) => x.candidateId === c.id);
                  const lbl = formatCoupleName(c.husbandNickname, c.wifeNickname);
                  return {
                    label: m?.prayerCoupleDisplayName
                      ? `${lbl} ✓`
                      : `${lbl} (Needs Prayer Couple)`,
                    variant: m?.prayerCoupleDisplayName ? 'emerald' : 'amber',
                    target: {
                      kind: 'profile',
                      displayName: lbl,
                      fallbackParish: c.homeParish,
                    },
                  };
                }),
              }}
            >
              {unmatchedCount > 0 ? `${unmatchedCount} Unmatched` : 'All Matched'}
            </EntityTagButton>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {weekendCandidates.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-5 text-center text-xs text-[#53565A]/75">
              No candidate couples registered for {formatWeekendName(weekend.startDate)} yet.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-0.5">
              {weekendCandidates.map((cand) => {
                const match = candidatePrayerMatches.find((m) => m.candidateId === cand.id);
                const candidateLabel = formatCoupleName(cand.husbandNickname, cand.wifeNickname);

                return (
                  <div
                    key={cand.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveMatchCandidateId(cand.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveMatchCandidateId(cand.id);
                      }
                    }}
                    className={`group rounded-xl border p-3 text-xs space-y-2 ${CLICKABLE_CARD_CLASS} ${
                      match?.prayerCoupleDisplayName
                        ? 'border-emerald-200/80 bg-white hover:border-[#00A3AD]'
                        : 'border-amber-300 bg-amber-50/40 hover:border-[#CB333B]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div
                        className="min-w-0 flex flex-wrap items-center gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <EntityTagButton
                          variant="default"
                          size="sm"
                          showChevron
                          target={{
                            kind: 'profile',
                            displayName: candidateLabel,
                            fallbackParish: cand.homeParish,
                            fallbackSubtitle: `Candidate Couple • ${formatWeekendName(weekend.startDate)}`,
                          }}
                        >
                          {candidateLabel}
                        </EntityTagButton>
                        <span className="text-[11px] text-[#53565A]/70 truncate">{cand.homeParish}</span>
                      </div>
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        {match?.prayerCoupleDisplayName ? (
                          <EntityTagButton
                            variant="emerald"
                            showChevron
                            target={{
                              kind: 'profile',
                              profileId: match.prayerProfileId,
                              displayName: match.prayerCoupleDisplayName,
                              fallbackSubtitle: `Prayer Couple for ${candidateLabel}`,
                            }}
                          >
                            Prayer Couple: {match.prayerCoupleDisplayName}
                          </EntityTagButton>
                        ) : (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                            Needs Prayer Couple
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-[#53565A]/80">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className={match?.palancaLetterReceived ? 'font-semibold text-[#007a82]' : ''}>
                          {match?.palancaLetterReceived ? '✓ Palanca Written' : '○ Palanca Pending'}
                        </span>
                        <span className={match?.confirmedAttendingSalubong ? 'font-semibold text-emerald-700' : ''}>
                          {match?.confirmedAttendingSalubong ? '✓ Attending Salubong' : '○ Salubong Unconfirmed'}
                        </span>
                      </div>
                      <CardViewDetailsCue label="Open Match" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <datalist id="dop-prayer-couples-list">
            {communityProfiles.slice(0, 120).map((p) => (
              <option key={p.id} value={p.displayName} />
            ))}
          </datalist>
        </CardContent>
      </Card>

      {/* Anonymous Talk 12 Love Offering Ledger */}
      <Card accentStrip="yellow" className="h-fit">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Coins className="h-5 w-5 text-[#F0B323]" />
            Anonymous Talk 12 Love Offering
          </CardTitle>
          <CardDescription>
            Record aggregate Sunday voluntary love offerings without linking gift amounts to individual couples.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-xl border border-[#00A3AD]/30 bg-[#00A3AD]/[0.06] p-3 text-[11px] text-[#53565A] flex items-start gap-2">
            <Lock className="h-4 w-4 shrink-0 text-[#007a82] mt-0.5" />
            <span>
              <strong>WWME Anonymity Guardrail:</strong> Individual donor identities are never collected or stored—only the Weekend&apos;s aggregate offering total is recorded.
            </span>
          </div>

          <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3.5 text-center">
            <p className="text-[11px] uppercase tracking-wider text-[#53565A]/70 font-semibold">
              Aggregate Offering Recorded
            </p>
            <p className="mt-1 font-heading text-2xl font-bold text-[#53565A] tabular-nums">
              {canViewOffering
                ? `₱${(weekend.anonymousOfferingCollected ?? 0).toLocaleString('en-PH', {
                    minimumFractionDigits: 2,
                  })}`
                : MASKED_VALUE}
            </p>
            {!canViewOffering && (
              <p className="mt-1 text-[10px] text-slate-500">
                Restricted to Finance Couple, Pillar 1 &amp; ZET
              </p>
            )}
          </div>

          {canManage && (
            <div className="space-y-2">
              <label className="block text-[11px] font-semibold text-[#53565A]">
                Update Aggregate Total (PHP)
              </label>
              <Input
                type="number"
                min={0}
                step="100"
                value={offeringInput}
                onChange={(e) => setOfferingInput(e.target.value)}
              />
              <Button size="sm" variant="primary" className="w-full" onClick={handleSaveOffering}>
                <Save className="h-3.5 w-3.5" />
                Save Anonymous Tally
              </Button>
              {offeringSaved && (
                <p className="text-center text-[11px] font-semibold text-emerald-700">
                  Aggregate Love Offering updated!
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 1:1 Prayer Vigil Match Pop-Up Modal */}
      <UniversalCardModal
        open={Boolean(selectedCandidate)}
        onOpenChange={(open) => {
          if (!open) setActiveMatchCandidateId(null);
        }}
        modalType="prayer_match"
        entityId={selectedCandidate?.id}
        entityCategory="Pillar 1 • 1:1 Prayer Vigil & Palanca Match"
        title={
          selectedCandidate
            ? formatCoupleName(selectedCandidate.husbandNickname, selectedCandidate.wifeNickname)
            : 'prayer vigil match'
        }
        subtitle={
          selectedCandidate
            ? `${selectedCandidate.homeParish} • ${formatWeekendName(weekend.startDate)} • ${prayerPerms.roleSummary}`
            : undefined
        }
      >
        {selectedCandidate && (() => {
          const draftName =
            draftPrayerByCandidate[selectedCandidate.id] ??
            selectedMatch?.prayerCoupleDisplayName ??
            '';
          return (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5">
                  <p className="text-[11px] text-slate-500">
                    {selectedCandidate.wifeName.trim() ? 'Candidate Couple' : 'Candidate Priest / Religious'}
                  </p>
                  <p className="mt-1 font-heading text-sm font-semibold text-[#53565A]">
                    {selectedCandidate.wifeName.trim()
                      ? `${selectedCandidate.husbandName} ❤️ ${selectedCandidate.wifeName}`
                      : selectedCandidate.husbandName}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Sponsor: {selectedCandidate.sponsorCouple}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5">
                  <p className="text-[11px] text-slate-500">Assigned Prayer Couple</p>
                  <p className="mt-1 font-heading text-sm font-semibold text-[#007a82]">
                    {selectedMatch?.prayerCoupleDisplayName || 'Not yet assigned'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Lifts this couple in prayer &amp; Palanca letters
                  </p>
                </div>
              </div>

              {canManage && (
                <div className="rounded-xl border border-[#00A3AD]/30 bg-[#00A3AD]/[0.04] p-3.5 space-y-2">
                  <label className="block font-semibold text-[#53565A]">
                    Assign or Reassign Prayer Couple
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Input
                      list="dop-prayer-couples-list"
                      value={draftName}
                      onChange={(e) =>
                        setDraftPrayerByCandidate((prev) => ({
                          ...prev,
                          [selectedCandidate.id]: e.target.value,
                        }))
                      }
                      placeholder="Select community couple from roster..."
                      className="flex-1"
                    />
                    <Button
                      size="sm"
                      variant="teal"
                      onClick={() => {
                        if (!draftName.trim()) return;
                        const profile = communityProfiles.find(
                          (p) => p.displayName.toLowerCase() === draftName.trim().toLowerCase()
                        );
                        upsertCandidatePrayerMatch({
                          weekendId: weekend.id,
                          candidateId: selectedCandidate.id,
                          prayerProfileId: profile?.id,
                          prayerCoupleDisplayName: draftName.trim(),
                        });
                      }}
                    >
                      Save Assignment
                    </Button>
                  </div>
                </div>
              )}

              {selectedMatch?.prayerCoupleDisplayName ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
                  <p className="font-semibold text-[#53565A]">
                    Palanca &amp; Sunday Salubong Checklist
                  </p>
                  <label className="flex items-center gap-2.5 cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
                    <input
                      type="checkbox"
                      disabled={!canToggleMatch}
                      checked={selectedMatch.palancaLetterReceived}
                      onChange={() =>
                        toggleCandidatePrayerMatchFlag(
                          selectedCandidate.id,
                          'palancaLetterReceived'
                        )
                      }
                      className="h-4 w-4 rounded border-gray-300 text-[#00A3AD]"
                    />
                    <Mail className="h-4 w-4 text-[#00A3AD]" />
                    <span className="font-medium text-[#53565A]">
                      Palanca Letter Written &amp; Received
                    </span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
                    <input
                      type="checkbox"
                      disabled={!canToggleMatch}
                      checked={selectedMatch.confirmedAttendingSalubong}
                      onChange={() =>
                        toggleCandidatePrayerMatchFlag(
                          selectedCandidate.id,
                          'confirmedAttendingSalubong'
                        )
                      }
                      className="h-4 w-4 rounded border-gray-300 text-[#CB333B]"
                    />
                    <HeartHandshake className="h-4 w-4 text-[#CB333B]" />
                    <span className="font-medium text-[#53565A]">
                      Confirmed Attending Sunday Salubong
                    </span>
                  </label>
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-amber-300 bg-amber-50/50 p-3.5 text-center text-amber-900">
                  Assign a Prayer Couple above to activate Palanca &amp; Salubong check-offs.
                </p>
              )}
            </div>
          );
        })()}
      </UniversalCardModal>
    </div>
  );
}
