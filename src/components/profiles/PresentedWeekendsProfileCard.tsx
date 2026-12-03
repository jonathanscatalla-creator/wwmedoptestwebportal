'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  Award,
  CalendarClock,
  CheckCircle2,
  Heart,
  MapPin,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '@/components/ui/primitives';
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
  const { isZET, isPillar, role } = usePermissions();
  const isBoardOrZet = isZET || isPillar;

  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const weekends = useCommunioStore((s) => s.weekends);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const weekendRosters = useCommunioStore((s) => s.weekendRosters);
  const updateTeamAssignment = useCommunioStore((s) => s.updateTeamAssignment);
  const createWeekend = useCommunioStore((s) => s.createWeekend);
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
  const [archiveQuery, setArchiveQuery] = useState('');
  const [selectedArchiveWeekend, setSelectedArchiveWeekend] = useState<WeekendBatch | null>(null);
  const [creatingNewWeekend, setCreatingNewWeekend] = useState(false);
  const [newStartDate, setNewStartDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');
  const [newVenueName, setNewVenueName] = useState('');
  const [statusBanner, setStatusBanner] = useState<{
    kind: 'verified' | 'pending';
    text: string;
  } | null>(null);

  // List Weekends this couple / priest is already associated with as a Presenting Team
  const myPresentedWeekends = useMemo(() => {
    const normMe = normalizeForMatch(myDisplayName);
    const items: {
      key: string;
      weekendLabel: string;
      venueName: string;
      dateStr: string;
      roleLabel: string;
    }[] = [];
    const seen = new Set<string>();

    for (const wt of weekendTeams) {
      if (normalizeForMatch(wt.coupleOrPriestName) === normMe) {
        const w = weekends.find((wk) => wk.id === wt.weekendId);
        if (!w) continue;
        const k = `${w.id}-${wt.roleType}`;
        if (seen.has(k)) continue;
        seen.add(k);
        items.push({
          key: k,
          weekendLabel: formatWeekendTitleName(w.startDate),
          venueName: w.venueName,
          dateStr: w.startDate,
          roleLabel: PRESENTING_ROLE_LABELS[wt.roleType] ?? wt.roleType,
        });
      }
    }

    for (const wr of weekendRosters) {
      if (
        (wr.participantId === myProfile?.id || normalizeForMatch(wr.participantName) === normMe) &&
        (wr.role === 'Presenting Couple' || wr.role === 'Team Couple' || wr.role === 'Team Priest')
      ) {
        const w = weekends.find((wk) => wk.id === wr.weekendId);
        if (!w) continue;
        const alreadyHasWeekend = items.some((i) => i.dateStr === w.startDate);
        if (alreadyHasWeekend) continue;
        items.push({
          key: wr.rosterId,
          weekendLabel: formatWeekendTitleName(w.startDate),
          venueName: w.venueName,
          dateStr: w.startDate,
          roleLabel: wr.role,
        });
      }
    }

    return items.sort((a, b) => b.dateStr.localeCompare(a.dateStr));
  }, [weekendTeams, weekendRosters, weekends, myDisplayName, myProfile?.id]);

  // Fuzzy search archived Weekends as the user types or enters a date
  const archiveMatches = useMemo(() => {
    const q = archiveQuery.trim();
    if (q.length < 2) return [];
    return weekends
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
  }, [weekends, archiveQuery]);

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

    if (isBoardOrZet) {
      updateTeamAssignment(wk.id, selectedRole, myDisplayName, myPhone);
      setStatusBanner({
        kind: 'verified',
        text: `Associated ${myDisplayName} with ${wkTitle} (${wk.venueName}) as ${roleLabel}.`,
      });
    } else {
      submitPillarProposal({
        module: 'teams',
        pillarRole: role,
        submittedByName: myDisplayName,
        kind: 'new_entry',
        title: `Presenting Team Weekend Association: ${wkTitle} (${roleLabel})`,
        targetRecordLabel: `${myDisplayName} → ${wkTitle}`,
        details: `${myDisplayName} confirmed they presented on archived Weekend ${wkTitle} (${wk.startDate} at ${wk.venueName}) as ${roleLabel}. Pending ZET / DOP Board verification.`,
      });
      setStatusBanner({
        kind: 'pending',
        text: 'Thanks for submitting these changes! We will get back to you once our ZET and DOP Board have verified and updated your records.',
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

    // Check if an archived Weekend already exists with this exact startDate
    const exactArchive = weekends.find((w) => w.startDate === newStartDate);
    if (exactArchive) {
      setSelectedArchiveWeekend(exactArchive);
      setCreatingNewWeekend(false);
      return;
    }

    if (isBoardOrZet) {
      const nextBatch = Math.max(0, ...weekends.map((w) => w.batchNumber || 0)) + 1;
      const newId = createWeekend({
        batchNumber: nextBatch,
        title: wkTitle,
        startDate: newStartDate,
        endDate: end,
        venueName: venue,
        venueAddress: venue,
        status: 'completed',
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
        details: `${myDisplayName} submitted a Weekend not yet in the archive: ${wkTitle} (${newStartDate} to ${end} at ${venue}) in the role of ${roleLabel}. Pending ZET / DOP Board verification.`,
      });
      setStatusBanner({
        kind: 'pending',
        text: 'Thanks for submitting these changes! We will get back to you once our ZET and DOP Board have verified and updated your records.',
      });
    }
    resetForm();
  };

  return (
    <Card accentStrip="teal">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Award className="h-5 w-5 text-[#00A3AD]" />
              Weekends {isClergy ? 'I' : 'We'} Presented
            </CardTitle>
            <CardDescription>
              Add Weekends you are sure you served on as a Presenting Couple or Team Priest, specifying your role.
              {!isBoardOrZet && ' Submissions are reviewed by the ZET and DOP Board before updating official records.'}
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
              statusBanner.kind === 'pending'
                ? 'border-[#F0B323]/60 bg-[#FFFDF7] text-[#7A5800]'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            {statusBanner.kind === 'pending' ? (
              <Heart className="mt-0.5 h-4 w-4 shrink-0 text-[#CB333B]" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            )}
            <span className="leading-relaxed">{statusBanner.text}</span>
          </div>
        )}

        {/* Add Presented Weekend Form with Archive Lookup */}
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
                  2. Search WWME DOP Weekend Archive (Month, Year, or Venue)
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
                    placeholder="e.g., Aug 25, Feb 2026, Mar 19, Villa Silvina..."
                    className="pl-9"
                  />
                </div>
              </div>
            </div>

            {/* Archive Match Confirmation Prompt */}
            {archiveMatches.length > 0 && !creatingNewWeekend && (
              <div className="rounded-xl border border-[#00A3AD]/40 bg-white p-3.5 space-y-2.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#007a82]">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#F0B323]" />
                  We found matching Weekend(s) in the WWME DOP archive — is one of these the Weekend you would like to be associated with as a Presenting Team?
                </p>
                <div className="space-y-2">
                  {archiveMatches.map((wk) => (
                    <div
                      key={wk.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
                        selectedArchiveWeekend?.id === wk.id
                          ? 'border-[#CB333B] bg-red-50/40'
                          : 'border-gray-200 bg-[#FAFAF8]'
                      }`}
                    >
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
                        variant="teal"
                        onClick={() => handleConfirmArchivedWeekend(wk)}
                      >
                        Yes, Associate as {PRESENTING_ROLE_LABELS[selectedRole].split(' ')[0]} {PRESENTING_ROLE_LABELS[selectedRole].split(' ')[1]}
                      </Button>
                    </div>
                  ))}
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

            {/* If no archive match or user clicked "Not listed above", allow adding a new historical Weekend */}
            {(creatingNewWeekend || (archiveQuery.trim().length >= 2 && archiveMatches.length === 0)) && (
              <form
                onSubmit={handleSubmitNewHistoricalWeekend}
                className="rounded-xl border border-gray-200 bg-white p-3.5 space-y-3 text-xs"
              >
                <p className="font-semibold text-[#53565A]">
                  Add a Weekend Not Yet in the Archive
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                      Start Date *
                    </label>
                    <Input
                      type="date"
                      required
                      value={newStartDate}
                      onChange={(e) => setNewStartDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                      End Date
                    </label>
                    <Input
                      type="date"
                      value={newEndDate}
                      onChange={(e) => setNewEndDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                      Venue / Retreat House
                    </label>
                    <Input
                      value={newVenueName}
                      onChange={(e) => setNewVenueName(e.target.value)}
                      placeholder="e.g., Villa Silvina, Tagaytay"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" size="sm" variant="ghost" onClick={resetForm}>
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" variant="primary">
                    {isBoardOrZet ? 'Add & Associate Weekend' : 'Submit for ZET / Board Verification'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Existing Presented Weekends List */}
        {myPresentedWeekends.length === 0 ? (
          <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-4 text-center text-xs text-[#53565A]/75">
            No presented Weekends linked to your profile yet. Click <strong>Add Presented Weekend</strong> above to add Weekends you have given.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 fold-hinge-safe">
            {myPresentedWeekends.map((item) => (
              <div
                key={item.key}
                className="flex items-start justify-between gap-2 rounded-xl border border-gray-200/80 bg-[#FAFAF8] p-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-heading font-semibold text-[#53565A] flex items-center gap-1.5">
                    <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                    <span className="truncate">{item.weekendLabel}</span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#53565A]/75 truncate">
                    {item.venueName} • {item.dateStr}
                  </p>
                </div>
                <Badge variant="teal" className="shrink-0 text-[10px]">
                  {item.roleLabel}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
