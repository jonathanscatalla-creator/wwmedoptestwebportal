'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Award,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Heart,
  MapPin,
  Plus,
  Search,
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
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { formatWeekendName, formatWeekendTitleName, fuzzyMatch } from '@/lib/utils';
import type { TeamRoleType, WeekendBatch } from '@/types/communio';

const PRESENTING_ROLE_LABELS: Record<TeamRoleType, string> = {
  set_1: '1st Set Presenting Couple (Set 1)',
  set_2: '2nd Set Presenting Couple (Set 2)',
  set_3_mentor: '3rd Set Couple (Mentor / Set 3)',
  presenting_priest: 'Presenting Team Priest',
  coordinators: 'Coordinating Couple',
  bell_ringer: 'Bell Ringers',
  sacristan: 'Supplies / Sacristan',
  registration_team: 'Registration Team',
};

function normalizeForMatch(raw: string): string {
  return raw
    .replace(/[❤️♥❤&+]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function PresentedWeekendsProfileCard() {
  const { isZET, role } = usePermissions();
  const isCoApprover = isZET || role === 'pillar_teams';

  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const weekends = useCommunioStore((s) => s.weekends);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const weekendRosters = useCommunioStore((s) => s.weekendRosters);
  const rookieWeekendRecords = useCommunioStore((s) => s.rookieWeekendRecords);
  const updateTeamAssignment = useCommunioStore((s) => s.updateTeamAssignment);
  const createManagedWeekend = useCommunioStore((s) => s.createManagedWeekend);
  const submitPillarProposal = useCommunioStore((s) => s.submitPillarProposal);

  const myProfile =
    communityProfiles.find((p) => p.id === claimedProfileId) ?? communityProfiles[0];
  const isClergy = myProfile?.entityType === 'clergy_religious';
  const myDisplayName = myProfile?.displayName ?? 'Presenting Team';
  const myPhone = isClergy
    ? myProfile?.clergyPhone ?? ''
    : myProfile?.husbandPhone || myProfile?.wifePhone || '';

  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedRole, setSelectedRole] = useState<TeamRoleType>(
    isClergy ? 'presenting_priest' : 'set_1'
  );
  const [confirmAsRookie, setConfirmAsRookie] = useState(true);
  const [archiveQuery, setArchiveQuery] = useState('');
  const [selectedArchiveWeekend, setSelectedArchiveWeekend] = useState<WeekendBatch | null>(null);
  const [creatingNewWeekend, setCreatingNewWeekend] = useState(false);
  const [newStartDate, setNewStartDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');
  const [newVenueName, setNewVenueName] = useState('');
  const [statusBanner, setStatusBanner] = useState<{
    kind: 'verified' | 'pending' | 'mismatch';
    text: string;
  } | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);

  // Detect if this couple is presenting the selected Set (Set 1 / Set 2 / Set 3) for the very first time!
  const selectedSetShortLabel =
    selectedRole === 'set_1'
      ? 'Set 1'
      : selectedRole === 'set_2'
      ? 'Set 2'
      : selectedRole === 'set_3_mentor'
      ? 'Set 3'
      : null;

  const isFirstTimeForSelectedSet = useMemo(() => {
    if (isClergy || !selectedSetShortLabel) return false;
    const normMe = normalizeForMatch(myDisplayName);
    const hasPriorTeamSlot = weekendTeams.some(
      (t) =>
        t.roleType === selectedRole &&
        normalizeForMatch(t.coupleOrPriestName) === normMe
    );
    const targetTalkSet =
      selectedRole === 'set_1' ? 'set_1' : selectedRole === 'set_2' ? 'set_2' : 'set_3';
    const hasPriorRookie = rookieWeekendRecords.some(
      (r) =>
        r.talkSet === targetTalkSet &&
        (r.presentingProfileId === myProfile?.id ||
          normalizeForMatch(r.presentingCoupleName) === normMe)
    );
    return !hasPriorTeamSlot && !hasPriorRookie;
  }, [
    isClergy,
    selectedSetShortLabel,
    selectedRole,
    myDisplayName,
    myProfile?.id,
    weekendTeams,
    rookieWeekendRecords,
  ]);

  // Split associated Weekends cleanly into:
  // 1) Past "Weekends We/I Presented" vs. 2) "Upcoming Weekends"
  const { pastPresentedWeekends, upcomingAssignedWeekends } = useMemo(() => {
    const normMe = normalizeForMatch(myDisplayName);
    const past: {
      key: string;
      weekendId: string;
      weekendLabel: string;
      venueName: string;
      dateStr: string;
      roleLabel: string;
    }[] = [];
    const upcoming: {
      key: string;
      weekendId: string;
      weekendLabel: string;
      venueName: string;
      dateStr: string;
      roleLabel: string;
    }[] = [];
    const seen = new Set<string>();

    const pushEntry = (
      w: WeekendBatch,
      key: string,
      roleLabel: string
    ) => {
      const entry = {
        key,
        weekendId: w.id,
        weekendLabel: formatWeekendTitleName(w.startDate),
        venueName: w.venueName,
        dateStr: w.startDate,
        roleLabel,
      };
      const isPast = w.status === 'completed' || w.startDate < todayIso;
      if (isPast) past.push(entry);
      else upcoming.push(entry);
    };

    for (const wt of weekendTeams) {
      if (normalizeForMatch(wt.coupleOrPriestName) === normMe) {
        const w = weekends.find((wk) => wk.id === wt.weekendId);
        if (!w) continue;
        const k = `${w.id}-${wt.roleType}`;
        if (seen.has(k)) continue;
        seen.add(k);
        pushEntry(w, k, PRESENTING_ROLE_LABELS[wt.roleType] ?? wt.roleType);
      }
    }

    for (const wr of weekendRosters) {
      if (
        (wr.participantId === myProfile?.id || normalizeForMatch(wr.participantName) === normMe) &&
        (wr.role === 'Presenting Couple' || wr.role === 'Team Couple' || wr.role === 'Team Priest')
      ) {
        const w = weekends.find((wk) => wk.id === wr.weekendId);
        if (!w) continue;
        const alreadyListed = [...past, ...upcoming].some((i) => i.dateStr === w.startDate);
        if (alreadyListed) continue;
        pushEntry(w, wr.rosterId, wr.role);
      }
    }

    return {
      pastPresentedWeekends: past.sort((a, b) => b.dateStr.localeCompare(a.dateStr)),
      upcomingAssignedWeekends: upcoming.sort((a, b) => a.dateStr.localeCompare(b.dateStr)),
    };
  }, [weekendTeams, weekendRosters, weekends, myDisplayName, myProfile?.id, todayIso]);

  // Check whether the user's claimed Set mismatches the official archive record for a Weekend
  const getSetMismatchInfo = (wk: WeekendBatch, claimedRole: TeamRoleType): string | null => {
    const wTeams = weekendTeams.filter((t) => t.weekendId === wk.id);
    const normMe = normalizeForMatch(myDisplayName);
    const claimedLabel = PRESENTING_ROLE_LABELS[claimedRole];

    // 1. Official record already lists THIS couple under a DIFFERENT Set on this Weekend
    const myDifferentOfficialRole = wTeams.find(
      (t) =>
        normalizeForMatch(t.coupleOrPriestName) === normMe &&
        t.roleType !== claimedRole
    );
    if (myDifferentOfficialRole) {
      return `Official archive lists ${myDisplayName} as ${PRESENTING_ROLE_LABELS[myDifferentOfficialRole.roleType]}, whereas ${claimedLabel} was claimed.`;
    }

    // 2. Official record lists a DIFFERENT couple/priest for the claimed Set
    const officialHolder = wTeams.find(
      (t) =>
        t.roleType === claimedRole &&
        t.coupleOrPriestName.trim().length > 0 &&
        normalizeForMatch(t.coupleOrPriestName) !== normMe
    );
    if (officialHolder) {
      return `Official archive lists ${officialHolder.coupleOrPriestName} as ${claimedLabel}, whereas ${myDisplayName} claimed ${claimedLabel}.`;
    }

    return null;
  };

  // Fuzzy search archived (completed / past) Weekends as the user types
  const archiveMatches = useMemo(() => {
    const q = archiveQuery.trim();
    if (q.length < 2) return [];
    return weekends
      .filter((w) => w.status === 'completed' || w.startDate < todayIso)
      .filter((w) => {
        const haystack = [
          formatWeekendTitleName(w.startDate),
          formatWeekendName(w.startDate),
          w.title,
          w.startDate,
          w.endDate,
          w.venueName,
          `Batch ${w.batchNumber}`,
        ]
          .filter(Boolean)
          .join(' ');
        return fuzzyMatch(haystack, q);
      })
      .sort((a, b) => b.startDate.localeCompare(a.startDate))
      .slice(0, 5);
  }, [weekends, archiveQuery, todayIso]);

  const resetForm = () => {
    setArchiveQuery('');
    setSelectedArchiveWeekend(null);
    setCreatingNewWeekend(false);
    setNewStartDate('');
    setNewEndDate('');
    setNewVenueName('');
    setShowAddForm(false);
  };

  const handleConfirmArchivedWeekend = (wk: WeekendBatch) => {
    const wkTitle = formatWeekendTitleName(wk.startDate);
    const roleLabel = PRESENTING_ROLE_LABELS[selectedRole];
    const mismatchReason = getSetMismatchInfo(wk, selectedRole);
    const rookieTag =
      isFirstTimeForSelectedSet && confirmAsRookie && selectedSetShortLabel
        ? ` 🎉 [Rookie ${selectedSetShortLabel} Weekend]`
        : '';

    // If a Set mismatch exists against the official record, ALWAYS flag to ZET & Teams Pillar co-approvers
    if (mismatchReason) {
      submitPillarProposal({
        module: 'teams',
        pillarRole: role,
        submittedByName: myDisplayName,
        kind: 'revision',
        title: `⚠️ SET MISMATCH FLAG — ${wkTitle} (${roleLabel})${rookieTag}`,
        targetRecordLabel: `${myDisplayName} → ${wkTitle}`,
        details: `⚠️ SET MISMATCH FLAGGED FOR ZET & TEAMS PILLAR CO-APPROVERS:\n${mismatchReason}\nSubmitted by: ${myDisplayName} claiming ${roleLabel} for ${wkTitle} (${wk.startDate} at ${wk.venueName}).${rookieTag ? `\nAlso flagged as their Rookie ${selectedSetShortLabel} Weekend!` : ''}`,
      });
      setStatusBanner({
        kind: 'mismatch',
        text: `Thanks for submitting these changes! Note: Our official archive currently shows a different Set/presenter for ${wkTitle}, so we have flagged this for our ZET and Teams Pillar co-approvers to verify and update your records.`,
      });
      resetForm();
      return;
    }

    if (isCoApprover) {
      updateTeamAssignment(wk.id, selectedRole, myDisplayName, myPhone);
      setStatusBanner({
        kind: 'verified',
        text: rookieTag
          ? `🎉 Congratulations on your Rookie ${selectedSetShortLabel} Weekend! Associated ${myDisplayName} with ${wkTitle} (${wk.venueName}) as ${roleLabel}.`
          : `Associated ${myDisplayName} with ${wkTitle} (${wk.venueName}) as ${roleLabel}.`,
      });
    } else {
      submitPillarProposal({
        module: 'teams',
        pillarRole: role,
        submittedByName: myDisplayName,
        kind: 'new_entry',
        title: `Presenting Team Weekend Association: ${wkTitle} (${roleLabel})${rookieTag}`,
        targetRecordLabel: `${myDisplayName} → ${wkTitle}`,
        details: `${myDisplayName} confirmed they presented on archived Weekend ${wkTitle} (${wk.startDate} at ${wk.venueName}) as ${roleLabel}.${rookieTag ? ` 🎉 Marked as their Rookie ${selectedSetShortLabel} Weekend!` : ''} Pending ZET & Teams Pillar co-approval.`,
      });
      setStatusBanner({
        kind: 'pending',
        text: rookieTag
          ? `🎉 Woohoo — congrats on your Rookie ${selectedSetShortLabel} Weekend! Thanks for submitting these changes; we will get back to you once our ZET and Teams Pillar have verified and updated your records.`
          : 'Thanks for submitting these changes! We will get back to you once our ZET and Teams Pillar have verified and updated your records.',
      });
    }
    resetForm();
  };

  const handleSubmitNewHistoricalWeekend = (e: FormEvent) => {
    e.preventDefault();
    if (!newStartDate.trim()) return;

    const end = newEndDate.trim() || newStartDate.trim();
    const venue = newVenueName.trim() || 'Diocese of Parañaque Retreat Venue';
    const wkTitle = formatWeekendTitleName(newStartDate);
    const roleLabel = PRESENTING_ROLE_LABELS[selectedRole];

    const exactArchive = weekends.find((w) => w.startDate === newStartDate);
    if (exactArchive) {
      setSelectedArchiveWeekend(exactArchive);
      setCreatingNewWeekend(false);
      return;
    }

    if (isCoApprover) {
      const newId = createManagedWeekend({
        title: wkTitle,
        format: 'Live-in 3-Day',
        startDate: newStartDate,
        endDate: end,
        venueName: venue,
        venueAddress: venue,
        sheetStatus: 'Completed',
      });
      if (newId) {
        updateTeamAssignment(newId, selectedRole, myDisplayName, myPhone);
      }
      setStatusBanner({
        kind: 'verified',
        text: `Added ${wkTitle} (${venue}) to the archive and associated ${myDisplayName} as ${roleLabel}.`,
      });
    } else {
      submitPillarProposal({
        module: 'teams',
        pillarRole: role,
        submittedByName: myDisplayName,
        kind: 'new_entry',
        title: `New Presented Weekend Record: ${wkTitle} (${roleLabel})`,
        targetRecordLabel: `${myDisplayName} → ${wkTitle}`,
        details: `${myDisplayName} submitted a Weekend not yet in the archive: ${wkTitle} (${newStartDate} to ${end} at ${venue}) in the role of ${roleLabel}. Pending ZET & Teams Pillar co-approval.`,
      });
      setStatusBanner({
        kind: 'pending',
        text: 'Thanks for submitting these changes! We will get back to you once our ZET and Teams Pillar have verified and updated your records.',
      });
    }
    resetForm();
  };

  return (
    <div className="space-y-5">
      {/* SECTION 1: PAST / COMPLETED WEEKENDS WE PRESENTED */}
      <Card accentStrip="teal">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Award className="h-5 w-5 text-[#00A3AD]" />
                Weekends {isClergy ? 'I' : 'We'} Presented ({pastPresentedWeekends.length})
              </CardTitle>
              <CardDescription>
                Completed Weekends you have served on as a Presenting Couple or Team Priest.
                {!isCoApprover && ' Changes are co-approved by the ZET and Teams Pillar.'}
              </CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={() => {
                setShowAddForm((v) => !v);
                setSelectedArchiveWeekend(null);
                setCreatingNewWeekend(false);
              }}
            >
              {showAddForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {showAddForm ? 'Close' : 'Add Presented Weekend'}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {statusBanner && (
            <div
              className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs font-medium ${
                statusBanner.kind === 'mismatch'
                  ? 'border-amber-300 bg-amber-50 text-amber-950'
                  : statusBanner.kind === 'pending'
                  ? 'border-[#F0B323]/60 bg-[#FFFDF7] text-[#7A5800]'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              {statusBanner.kind === 'mismatch' ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              ) : statusBanner.kind === 'pending' ? (
                <Heart className="mt-0.5 h-4 w-4 shrink-0 text-[#CB333B]" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              )}
              <span className="leading-relaxed">{statusBanner.text}</span>
            </div>
          )}

          {/* Add Presented Weekend Form with Archive Lookup & Set Mismatch Detection */}
          {showAddForm && (
            <div className="rounded-2xl border border-[#00A3AD]/35 bg-[#FAFAF8] p-4 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                    1. {isClergy ? 'My' : 'Our'} Presenting Role *
                  </label>
                  <Select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value as TeamRoleType)}
                  >
                    {isClergy ? (
                      <option value="presenting_priest">Presenting Team Priest</option>
                    ) : (
                      <>
                        <option value="set_1">1st Set Presenting Couple (Set 1)</option>
                        <option value="set_2">2nd Set Presenting Couple (Set 2)</option>
                        <option value="set_3_mentor">3rd Set Couple (Mentor / Set 3)</option>
                        <option value="coordinators">Coordinating Couple</option>
                      </>
                    )}
                  </Select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                    2. Search Completed Weekend Archive (Month, Year, or Venue)
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      value={archiveQuery}
                      onChange={(e) => {
                        setArchiveQuery(e.target.value);
                        setSelectedArchiveWeekend(null);
                        setCreatingNewWeekend(false);
                      }}
                      placeholder="e.g., Aug 25, Feb 2026, Mar 19, St. Joseph Friary..."
                      className="pl-9"
                    />
                  </div>
                </div>
              </div>

              {/* Excited First-Time Set / Rookie Weekend Celebration Prompt */}
              {isFirstTimeForSelectedSet && selectedSetShortLabel && (
                <div className="rounded-xl border border-[#F0B323] bg-gradient-to-r from-[#FFFDF2] via-[#FFF6D6] to-[#FFFDF2] p-3.5 text-xs space-y-2 shadow-2xs">
                  <p className="font-heading text-sm font-bold text-[#CB333B] flex items-center gap-1.5">
                    <span>🎉</span>
                    <span>Woohoo!! Is this your Rookie {selectedSetShortLabel} Weekend?!</span>
                  </p>
                  <p className="text-[#53565A] leading-relaxed">
                    We don&apos;t have a prior <strong>{selectedSetShortLabel}</strong> presentation on file for{' '}
                    <strong>{myDisplayName}</strong> yet — what an exciting milestone in your sacramental witness!
                  </p>
                  <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-[#7A5800]">
                    <input
                      type="checkbox"
                      checked={confirmAsRookie}
                      onChange={(e) => setConfirmAsRookie(e.target.checked)}
                      className="rounded border-amber-400 text-[#CB333B]"
                    />
                    <span>Yes! Mark this as our Rookie {selectedSetShortLabel} Weekend 🎖️</span>
                  </label>
                </div>
              )}

              {/* Archive Match Confirmation Prompt with Live Set Mismatch Check */}
              {archiveMatches.length > 0 && !creatingNewWeekend && (
                <div className="rounded-xl border border-[#00A3AD]/40 bg-white p-3.5 space-y-2.5">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#007a82]">
                    <Sparkles className="h-4 w-4 shrink-0 text-[#F0B323]" />
                    We found matching Weekend(s) in the WWME DOP archive — is one of these the Weekend you would like to be associated with as a Presenting Team?
                  </p>
                  <div className="space-y-2">
                    {archiveMatches.map((wk) => {
                      const mismatch = getSetMismatchInfo(wk, selectedRole);
                      return (
                        <div
                          key={wk.id}
                          className={`rounded-xl border p-3 text-xs space-y-2 ${
                            mismatch
                              ? 'border-amber-300 bg-amber-50/45'
                              : selectedArchiveWeekend?.id === wk.id
                              ? 'border-[#CB333B] bg-red-50/40'
                              : 'border-gray-200 bg-[#FAFAF8]'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <p className="font-heading font-semibold text-[#53565A]">
                                {formatWeekendTitleName(wk.startDate)}
                              </p>
                              <p className="text-[11px] text-[#53565A]/75 flex items-center gap-1">
                                <MapPin className="h-3 w-3 text-[#CB333B]" />
                                {wk.venueName} • {wk.startDate} to {wk.endDate}
                              </p>
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              variant={mismatch ? 'gold' : 'teal'}
                              onClick={() => handleConfirmArchivedWeekend(wk)}
                            >
                              {mismatch
                                ? 'Submit & Flag to Approvers'
                                : `Yes, Associate (${PRESENTING_ROLE_LABELS[selectedRole].split(' ')[0]} ${PRESENTING_ROLE_LABELS[selectedRole].split(' ')[1]})`}
                            </Button>
                          </div>
                          {mismatch && (
                            <p className="flex items-start gap-1.5 rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-[11px] text-amber-900">
                              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                              <span>
                                <strong>Set Difference Noted:</strong> {mismatch} Submitting will flag this to ZET &amp; Teams Pillar approvers for verification.
                              </span>
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setCreatingNewWeekend(true)}
                    className="cursor-pointer text-[11px] font-semibold text-[#53565A] underline underline-offset-2 hover:text-[#CB333B]"
                  >
                    Not listed above? Enter a Weekend not yet in the archive →
                  </button>
                </div>
              )}

              {/* New Historical Weekend Form */}
              {(creatingNewWeekend || (archiveQuery.trim().length >= 2 && archiveMatches.length === 0)) && (
                <form
                  onSubmit={handleSubmitNewHistoricalWeekend}
                  className="rounded-xl border border-gray-200 bg-white p-3.5 space-y-3 text-xs"
                >
                  <p className="font-semibold text-[#53565A]">
                    Add a Completed Weekend Not Yet in the Archive
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                        Start Date *
                      </label>
                      <Input
                        type="text"
                        required
                        value={newStartDate}
                        onChange={(e) => setNewStartDate(e.target.value)}
                        placeholder="e.g., 2019, Aug 2019, or Aug 16, 2019"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                        End Date
                      </label>
                      <Input
                        type="text"
                        value={newEndDate}
                        onChange={(e) => setNewEndDate(e.target.value)}
                        placeholder="e.g., 2019, Aug 2019, or Aug 18, 2019"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                        Venue / Retreat House
                      </label>
                      <Input
                        value={newVenueName}
                        onChange={(e) => setNewVenueName(e.target.value)}
                        placeholder="e.g., St. Joseph Friary, Tagaytay"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" size="sm" variant="ghost" onClick={resetForm}>
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" variant="primary">
                      {isCoApprover ? 'Add & Associate Weekend' : 'Submit for ZET & Teams Pillar Verification'}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Completed Presented Weekends List */}
          {pastPresentedWeekends.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-4 text-center text-xs text-[#53565A]/75">
              No past presented Weekends linked yet. Click <strong>Add Presented Weekend</strong> above to add Weekends you have given.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 fold-hinge-safe">
              {pastPresentedWeekends.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200/80 bg-[#FAFAF8] p-3 text-xs"
                >
                  <div className="min-w-0 space-y-1">
                    <EntityTagButton
                      variant="default"
                      size="sm"
                      showChevron
                      icon={<CalendarClock className="h-3.5 w-3.5 text-[#00A3AD]" />}
                      target={{ kind: 'weekend', weekendId: item.weekendId }}
                    >
                      {item.weekendLabel}
                    </EntityTagButton>
                    <p className="text-[11px] text-[#53565A]/75 truncate pl-0.5">
                      {item.venueName} • {item.dateStr}
                    </p>
                  </div>
                  <EntityTagButton
                    variant="teal"
                    target={{
                      kind: 'info',
                      category: 'presenting assignment',
                      title: item.roleLabel,
                      subtitle: `${item.weekendLabel} • ${item.venueName}`,
                      facts: [
                        { label: 'Weekend Date', value: item.dateStr },
                        { label: 'Venue', value: item.venueName },
                      ],
                      tags: [
                        {
                          label: `Open ${item.weekendLabel}`,
                          variant: 'teal',
                          target: { kind: 'weekend', weekendId: item.weekendId },
                        },
                      ],
                    }}
                  >
                    {item.roleLabel}
                  </EntityTagButton>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* SECTION 2: UPCOMING WEEKENDS ASSIGNED / VOLUNTEERED */}
      <Card accentStrip="yellow">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarDays className="h-5 w-5 text-[#F0B323]" />
            Upcoming Weekends ({upcomingAssignedWeekends.length})
          </CardTitle>
          <CardDescription>
            Scheduled future Weekends where {isClergy ? 'you are' : 'you are'} currently assigned or volunteered as part of the Presenting Team.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {upcomingAssignedWeekends.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-4 text-center text-xs text-[#53565A]/75">
              No upcoming presenting assignments yet. Visit the <strong>Presenting Team</strong> page to volunteer for scheduled Weekends.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 fold-hinge-safe">
              {upcomingAssignedWeekends.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F0B323]/40 bg-[#FFFDF7] p-3 text-xs"
                >
                  <div className="min-w-0 space-y-1">
                    <EntityTagButton
                      variant="default"
                      size="sm"
                      showChevron
                      icon={<CalendarClock className="h-3.5 w-3.5 text-[#CB333B]" />}
                      target={{ kind: 'weekend', weekendId: item.weekendId }}
                    >
                      {item.weekendLabel}
                    </EntityTagButton>
                    <p className="text-[11px] text-[#53565A]/75 truncate pl-0.5">
                      {item.venueName} • {item.dateStr}
                    </p>
                  </div>
                  <EntityTagButton
                    variant="yellow"
                    target={{
                      kind: 'info',
                      category: 'upcoming assignment',
                      title: item.roleLabel,
                      subtitle: `${item.weekendLabel} • ${item.venueName}`,
                      tags: [
                        {
                          label: `Open ${item.weekendLabel}`,
                          variant: 'yellow',
                          target: { kind: 'weekend', weekendId: item.weekendId },
                        },
                      ],
                    }}
                  >
                    {item.roleLabel}
                  </EntityTagButton>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
