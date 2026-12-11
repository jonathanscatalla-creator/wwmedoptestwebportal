'use client';

import Link from 'next/link';
import { useMemo, useState, type FormEvent } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Compass,
  Edit3,
  HandHeart,
  Heart,
  MapPin,
  Plus,
  Save,
  ShieldAlert,
  Users,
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
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { AdaptiveWidgetCard } from '@/components/AdaptiveWidgetCard';
import { CommunityHomeCore } from '@/components/portal/CommunityHomeCore';
import { PhoneInputWithCountryCode } from '@/components/ui/PhoneInputWithCountryCode';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { getDefaultRouteForRole } from '@/lib/rbac';
import {
  formatCoupleName,
  formatWeekendName,
  formatWeekendTitleName,
  getDaysUntilWeekend,
} from '@/lib/utils';
import { WEEKEND_MODE_META, resolveWeekendMode } from '@/lib/weekend-modes';
import type { CandidateCouple, TeamRoleType } from '@/types/communio';

const ROLE_LABELS: Record<TeamRoleType, string> = {
  set_1: '1st Set Presenting Couple',
  set_2: '2nd Set Presenting Couple',
  set_3_mentor: '3rd Set Couple (Mentor)',
  presenting_priest: 'Presenting Priest',
  coordinators: 'Coordinating Couple',
  bell_ringer: 'Bell Ringers',
  sacristan: 'Supplies / Sacristan',
  registration_team: 'Registration Team',
};

export default function PresentingTeamPortalPage() {
  const { canEditAssignedWeekendMinorDetails, role } = usePermissions();

  const weekends = useCommunioStore((s) => s.weekends);
  const assignedWeekendIdForTeam = useCommunioStore((s) => s.assignedWeekendIdForTeam);
  const setAssignedWeekendIdForTeam = useCommunioStore((s) => s.setAssignedWeekendIdForTeam);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const rookieWeekendRecords = useCommunioStore((s) => s.rookieWeekendRecords);
  const updateTeamAssignment = useCommunioStore((s) => s.updateTeamAssignment);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const candidates = useCommunioStore((s) => s.candidates);
  const updateWeekendMinorDetails = useCommunioStore((s) => s.updateWeekendMinorDetails);
  const updateCandidateMinorDetails = useCommunioStore((s) => s.updateCandidateMinorDetails);
  const addCandidate = useCommunioStore((s) => s.addCandidate);

  const myProfile =
    communityProfiles.find((p) => p.id === claimedProfileId) ?? communityProfiles[0];
  const isClergy = myProfile?.entityType === 'clergy_religious';
  const myDisplayName = myProfile?.displayName ?? 'Presenting Team';
  const myPhone = isClergy
    ? myProfile?.clergyPhone ?? ''
    : myProfile?.husbandPhone || myProfile?.wifePhone || '';

  const isFirstTimeVolunteeringForSet = (roleType: TeamRoleType): string | null => {
    if (isClergy) return null;
    const setLabel =
      roleType === 'set_1' ? 'Set 1' : roleType === 'set_2' ? 'Set 2' : roleType === 'set_3_mentor' ? 'Set 3' : null;
    if (!setLabel) return null;
    const normMe = myDisplayName.replace(/[❤️♥❤&+]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
    const hasPriorTeam = weekendTeams.some(
      (t) =>
        t.roleType === roleType &&
        t.coupleOrPriestName.replace(/[❤️♥❤&+]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase() === normMe
    );
    const targetTalkSet = roleType === 'set_1' ? 'set_1' : roleType === 'set_2' ? 'set_2' : 'set_3';
    const hasPriorRookie = rookieWeekendRecords.some(
      (r) =>
        r.talkSet === targetTalkSet &&
        (r.presentingProfileId === myProfile?.id ||
          r.presentingCoupleName.replace(/[❤️♥❤&+]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase() === normMe)
    );
    return !hasPriorTeam && !hasPriorRookie ? setLabel : null;
  };

  const scheduledWeekends = useMemo(
    () =>
      weekends
        .filter((w) => w.status === 'active' || w.status === 'planning')
        .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [weekends]
  );

  const [volunteerRoleByWeekend, setVolunteerRoleByWeekend] = useState<
    Record<string, TeamRoleType>
  >({});
  const [volunteerNotice, setVolunteerNotice] = useState<string | null>(null);

  const assignedWeekend =
    weekends.find((w) => w.id === assignedWeekendIdForTeam) ??
    scheduledWeekends[0] ??
    weekends[0];

  const [themeInput, setThemeInput] = useState(assignedWeekend?.theme ?? '');
  const [venueNameInput, setVenueNameInput] = useState(assignedWeekend?.venueName ?? '');
  const [venueAddressInput, setVenueAddressInput] = useState(assignedWeekend?.venueAddress ?? '');
  const [savedWeekendBanner, setSavedWeekendBanner] = useState(false);

  const [editingCandidateId, setEditingCandidateId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<CandidateCouple>>({});

  const [showAddCouple, setShowAddCouple] = useState(false);
  const [husbandNick, setHusbandNick] = useState('');
  const [wifeNick, setWifeNick] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [homeParish, setHomeParish] = useState('');
  const [dietary, setDietary] = useState('');
  const [mobility, setMobility] = useState('');

  if (!canEditAssignedWeekendMinorDetails) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <Card accentStrip="red">
          <CardContent className="p-8 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#CB333B]">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h1 className="font-heading text-xl font-semibold text-[#53565A]">
              Presenting Team Access Restricted
            </h1>
            <p className="text-sm text-[#53565A]/80">
              This space is reserved for Presenting Teams serving on WWME DOP Weekends, the Weekend Pillar, and ZET.
            </p>
            <div className="pt-2">
              <Link href={getDefaultRouteForRole(role)}>
                <Button variant="primary">Go to Our Home</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleVolunteer = (weekendId: string, weekendLabel: string) => {
    const selectedRole: TeamRoleType = isClergy
      ? 'presenting_priest'
      : volunteerRoleByWeekend[weekendId] ?? 'set_1';
    const rookieSet = isFirstTimeVolunteeringForSet(selectedRole);
    updateTeamAssignment(weekendId, selectedRole, myDisplayName, myPhone);
    setAssignedWeekendIdForTeam(weekendId);
    setVolunteerNotice(
      rookieSet
        ? `🎉 Woohoo!! Congratulations on volunteering for your Rookie ${rookieSet} Weekend (${weekendLabel}), ${myDisplayName}! We are cheering you on!`
        : `Thank you, ${myDisplayName}! You are now volunteered as ${ROLE_LABELS[selectedRole]} for ${weekendLabel}.`
    );
    setTimeout(() => setVolunteerNotice(null), 6000);
  };

  const handleWithdraw = (weekendId: string, roleType: TeamRoleType, weekendLabel: string) => {
    updateTeamAssignment(weekendId, roleType, '', '');
    setVolunteerNotice(`Removed ${myDisplayName} from ${weekendLabel} (${ROLE_LABELS[roleType]}).`);
    setTimeout(() => setVolunteerNotice(null), 4000);
  };

  const weekendCandidates = assignedWeekend
    ? candidates.filter((c) => c.weekendId === assignedWeekend.id)
    : [];

  const handleSaveWeekendMinorChanges = (e: FormEvent) => {
    e.preventDefault();
    if (!assignedWeekend) return;
    updateWeekendMinorDetails(assignedWeekend.id, {
      theme: themeInput.trim() || assignedWeekend.theme,
      venueName: venueNameInput.trim() || assignedWeekend.venueName,
      venueAddress: venueAddressInput.trim() || assignedWeekend.venueAddress,
    });
    setSavedWeekendBanner(true);
    setTimeout(() => setSavedWeekendBanner(false), 3000);
  };

  const startEditingCouple = (c: CandidateCouple) => {
    setEditingCandidateId(c.id);
    setEditDraft({
      husbandNickname: c.husbandNickname,
      wifeNickname: c.wifeNickname,
      contactNumber: c.contactNumber,
      homeParish: c.homeParish,
      dietaryRestrictions: c.dietaryRestrictions,
      medicalMobilityNotes: c.medicalMobilityNotes,
      roomNumber: c.roomNumber,
      checkedIn: c.checkedIn,
      nametagIssued: c.nametagIssued,
      roomKeyIssued: c.roomKeyIssued,
    });
  };

  const saveCoupleMinorChanges = (candidateId: string) => {
    updateCandidateMinorDetails(candidateId, {
      husbandNickname: editDraft.husbandNickname ?? '',
      wifeNickname: editDraft.wifeNickname ?? '',
      contactNumber: editDraft.contactNumber ?? '',
      homeParish: editDraft.homeParish ?? '',
      dietaryRestrictions: editDraft.dietaryRestrictions ?? '',
      medicalMobilityNotes: editDraft.medicalMobilityNotes ?? '',
      roomNumber: editDraft.roomNumber ?? '',
      checkedIn: Boolean(editDraft.checkedIn),
      nametagIssued: Boolean(editDraft.nametagIssued),
      roomKeyIssued: Boolean(editDraft.roomKeyIssued),
    });
    setEditingCandidateId(null);
  };

  const handleAddCouple = (e: FormEvent) => {
    e.preventDefault();
    if (!assignedWeekend || !husbandNick.trim() || !wifeNick.trim()) return;
    addCandidate({
      weekendId: assignedWeekend.id,
      husbandName: husbandNick.trim(),
      husbandNickname: husbandNick.trim(),
      wifeName: wifeNick.trim(),
      wifeNickname: wifeNick.trim(),
      contactNumber: contactNumber.trim(),
      homeParish: homeParish.trim() || 'Diocese of Parañaque',
      weddingAnniversary: '',
      dietaryRestrictions: dietary.trim() || 'None',
      medicalMobilityNotes: mobility.trim() || 'None',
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
    });
    setHusbandNick('');
    setWifeNick('');
    setContactNumber('');
    setHomeParish('');
    setDietary('');
    setMobility('');
    setShowAddCouple(false);
  };

  return (
    <div className="space-y-6">
      {/* IDENTICAL TOP EXPERIENCE: Original Weekend Banner + Calendar + 10/10 Dialogue Generator */}
      <CommunityHomeCore mode="team" />

      {/* BOTTOM PORTION: PRESENTING TEAM SERVICE & VOLUNTEERING */}
      <div className="space-y-5 border-t border-gray-200/80 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#00A3AD]">
              Presenting Team Service
            </p>
            <h2 className="font-heading text-xl font-semibold text-[#53565A]">
              Volunteer &amp; Manage Presenting Team Assignments
            </h2>
            <p className="text-xs text-[#53565A]/75">
              Signed in as <strong className="text-[#53565A]">{myDisplayName}</strong> — volunteer to serve on upcoming scheduled Weekends and coordinate your assigned Weekend.
            </p>
            {(myProfile?.qualifiedTalkSets?.length ||
              myProfile?.ao2019UpdatedSets?.length ||
              myProfile?.workshopperStatus) && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                {myProfile.qualifiedTalkSets && myProfile.qualifiedTalkSets.length > 0 && (
                  <span className="rounded-full border border-[#00A3AD]/35 bg-[#00A3AD]/10 px-2.5 py-0.5 font-semibold text-[#007a82]">
                    Qualified: {myProfile.qualifiedTalkSets.map((s) => s.replace('set_', 'Set ')).join(' · ')}
                  </span>
                )}
                {myProfile.writingTalkSet && (
                  <span className="rounded-full border border-[#CB333B]/30 bg-rose-50 px-2.5 py-0.5 font-semibold text-[#CB333B]">
                    Writing {myProfile.writingTalkSet.replace('set_', 'Set ')}
                  </span>
                )}
                {myProfile.ao2019UpdatedSets && myProfile.ao2019UpdatedSets.length > 0 && (
                  <span className="rounded-full border border-[#F0B323]/60 bg-[#FFFDF2] px-2.5 py-0.5 font-semibold text-amber-900">
                    AO 2019 Updated: {myProfile.ao2019UpdatedSets.map((s) => s.replace('set_', 'S')).join(' · ')}
                  </span>
                )}
                {myProfile.workshopperStatus && myProfile.workshopperStatus !== 'none' && (
                  <span className="rounded-full bg-sky-100 px-2.5 py-0.5 font-semibold text-sky-800">
                    {myProfile.workshopperStatus === 'facilitator'
                      ? 'Workshopper Facilitator'
                      : myProfile.workshopperStatus === 'attended'
                        ? 'Workshopper Certified'
                        : 'Workshopper Invited'}
                  </span>
                )}
              </div>
            )}
          </div>
          {assignedWeekend && (
            <Link
              href={`/weekend-admin-report?weekendId=${assignedWeekend.id}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F0B323] px-4 text-xs font-bold text-slate-900 shadow-xs hover:bg-[#D89E1A] transition-colors"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Weekend Admin Report
            </Link>
          )}
        </div>

        {volunteerNotice && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {volunteerNotice}
            </span>
            <button
              type="button"
              onClick={() => setVolunteerNotice(null)}
              className="text-emerald-700 hover:text-emerald-950"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* 1. Volunteer to be a Presenting Team on Scheduled Weekends */}
        <AdaptiveWidgetCard
          title="volunteer for scheduled weekends"
          category="Presenting Team · Serve"
          subtitle="Pick an upcoming Weekend and volunteer for an open presenting role"
          icon={<HandHeart className="h-5 w-5" />}
          iconContainerClass="bg-[#00A3AD]/12 text-[#007a82]"
          accent="teal"
          metrics={[
            { value: scheduledWeekends.length, label: 'Upcoming', tone: 'teal' },
            {
              value: weekendTeams.filter(
                (t) => t.coupleOrPriestName.toLowerCase() === myDisplayName.toLowerCase()
              ).length,
              label: 'Assigned',
              tone: 'gold',
            },
          ]}
          modalMaxWidthClass="sm:max-w-3xl"
          inlineClassName="border-0 bg-transparent shadow-none"
        >
        <Card accentStrip="teal">
          <CardHeader className="py-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <HandHeart className="h-4 w-4 text-[#00A3AD]" />
              Volunteer for Scheduled Weekends
            </CardTitle>
            <CardDescription>
              Pick an upcoming WWME DOP Weekend and volunteer for an open Presenting Team role. Your sign-up updates the Weekend&apos;s Presenting Team &amp; Roster immediately.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2 fold-hinge-safe">
            {scheduledWeekends.length === 0 ? (
              <p className="col-span-full rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-6 text-center text-xs text-[#53565A]/75">
                No upcoming Weekends are currently scheduled.
              </p>
            ) : (
              scheduledWeekends.map((w) => {
                const wkLabel = formatWeekendName(w.startDate);
                const modeMeta = WEEKEND_MODE_META[resolveWeekendMode(w)];
                const daysLeft = getDaysUntilWeekend(w.startDate);
                const wTeams = weekendTeams.filter((t) => t.weekendId === w.id);
                const myAssignment = wTeams.find(
                  (t) => t.coupleOrPriestName.toLowerCase() === myDisplayName.toLowerCase()
                );
                const isSelectedAssigned = assignedWeekend?.id === w.id;

                return (
                  <div
                    key={w.id}
                    className={`rounded-2xl border p-3.5 sm:p-4 space-y-3 transition-colors ${
                      myAssignment
                        ? 'border-emerald-300 bg-emerald-50/35'
                        : isSelectedAssigned
                        ? 'border-[#00A3AD]/50 bg-[#00A3AD]/[0.04]'
                        : 'border-gray-200 bg-[#FAFAF8]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <EntityTagButton
                            variant="default"
                            size="sm"
                            showChevron
                            target={{ kind: 'weekend', weekendId: w.id }}
                          >
                            {wkLabel}
                          </EntityTagButton>
                          <EntityTagButton
                            variant="teal"
                            target={{
                              kind: 'info',
                              category: 'weekend delivery format',
                              title: modeMeta.badgeLabel,
                              subtitle: wkLabel,
                              summary: `${w.venueName} (${w.startDate} to ${w.endDate})`,
                            }}
                          >
                            {modeMeta.badgeLabel}
                          </EntityTagButton>
                        </div>
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-[#53565A]/80">
                          <MapPin className="h-3 w-3 shrink-0 text-[#CB333B]" />
                          <span className="truncate">
                            {w.venueName} • {w.startDate}
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <EntityTagButton
                          variant="yellow"
                          icon={<CalendarClock className="h-3 w-3 text-[#CB333B]" />}
                          target={{ kind: 'weekend', weekendId: w.id }}
                        >
                          {daysLeft}d away
                        </EntityTagButton>
                        <Link
                          href={`/weekend/${w.id}/staging`}
                          className="inline-flex items-center gap-1 rounded-full bg-[#53565A] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#CB333B] transition-colors"
                        >
                          <Compass className="h-3 w-3 text-[#F0B323]" />
                          Weekend Prep
                        </Link>
                      </div>
                    </div>

                    {/* Minimalist Presenting Team Tag Strip */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {wTeams.filter((t) =>
                        ['set_1', 'set_2', 'set_3_mentor', 'presenting_priest', 'coordinators'].includes(
                          t.roleType
                        )
                      ).length === 0 ? (
                        <span className="text-[11px] text-[#53565A]/60">
                          Presenting team slots open — volunteer below
                        </span>
                      ) : (
                        wTeams
                          .filter((t) =>
                            ['set_1', 'set_2', 'set_3_mentor', 'presenting_priest', 'coordinators'].includes(
                              t.roleType
                            )
                          )
                          .map((t) => (
                            <EntityTagButton
                              key={t.id}
                              variant={t.roleType === 'presenting_priest' ? 'teal' : 'slate'}
                              showChevron
                              target={{ kind: 'profile', displayName: t.coupleOrPriestName }}
                            >
                              {ROLE_LABELS[t.roleType].split(' ')[0]}: {t.coupleOrPriestName}
                            </EntityTagButton>
                          ))
                      )}
                    </div>

                    {/* Volunteer / Withdraw Controls */}
                    {myAssignment ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          <span>Serving as {ROLE_LABELS[myAssignment.roleType]}</span>
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setAssignedWeekendIdForTeam(w.id)}
                            className="cursor-pointer rounded-lg border border-[#00A3AD]/40 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#007a82] hover:bg-[#00A3AD]/10"
                          >
                            Manage Below
                          </button>
                          <button
                            type="button"
                            onClick={() => handleWithdraw(w.id, myAssignment.roleType, wkLabel)}
                            className="cursor-pointer rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#CB333B] hover:bg-red-50"
                          >
                            Withdraw
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 pt-1">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <select
                            aria-label={`Select presenting role for ${wkLabel}`}
                            value={
                              isClergy
                                ? 'presenting_priest'
                                : volunteerRoleByWeekend[w.id] ?? 'set_1'
                            }
                            disabled={isClergy}
                            onChange={(e) =>
                              setVolunteerRoleByWeekend((prev) => ({
                                ...prev,
                                [w.id]: e.target.value as TeamRoleType,
                              }))
                            }
                            className="min-h-[40px] min-w-0 w-full sm:flex-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-[#53565A]"
                          >
                            {isClergy ? (
                              <option value="presenting_priest">Presenting Priest</option>
                            ) : (
                              <>
                                <option value="set_1">1st Set Presenting Couple</option>
                                <option value="set_2">2nd Set Presenting Couple</option>
                                <option value="set_3_mentor">3rd Set Couple (Mentor)</option>
                                <option value="coordinators">Coordinating Couple</option>
                              </>
                            )}
                          </select>
                          <Button
                            type="button"
                            size="sm"
                            variant="teal"
                            className="w-full sm:w-auto shrink-0"
                            onClick={() => handleVolunteer(w.id, wkLabel)}
                          >
                            <Heart className="h-3.5 w-3.5" />
                            Volunteer
                          </Button>
                        </div>
                        {(() => {
                          const chosenRole: TeamRoleType = isClergy
                            ? 'presenting_priest'
                            : volunteerRoleByWeekend[w.id] ?? 'set_1';
                          const rookieSet = isFirstTimeVolunteeringForSet(chosenRole);
                          if (!rookieSet) return null;
                          return (
                            <p className="rounded-xl border border-[#F0B323] bg-[#FFFDF2] px-3 py-2 text-[11px] font-semibold text-[#7A5800]">
                              🎉 <span className="text-[#CB333B]">How exciting — is this your Rookie {rookieSet} Weekend?!</span>{' '}
                              We&apos;re cheering you on as you say YES!
                            </p>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
        </AdaptiveWidgetCard>

        {/* 2. Active Assigned Weekend Quick Management */}
        {assignedWeekend && (
          <div className="grid grid-cols-1 gap-4 lg:gap-5 lg:grid-cols-2 fold-hinge-safe">
            {/* Minor Weekend Logistics Updates */}
            <AdaptiveWidgetCard
              title="assigned weekend details"
              category={formatWeekendTitleName(assignedWeekend.startDate)}
              subtitle="Update theme or venue notes for your assigned Weekend"
              icon={<Edit3 className="h-5 w-5" />}
              iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
              accent="red"
              metrics={[
                { value: formatWeekendName(assignedWeekend.startDate), label: 'Weekend', tone: 'red' },
                { value: assignedWeekend.venueName || 'Venue TBD', label: 'Venue', tone: 'default' },
              ]}
              modalMaxWidthClass="sm:max-w-xl"
              inlineClassName="border-0 bg-transparent shadow-none"
            >
            <Card accentStrip="red">
              <CardHeader className="py-4">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Edit3 className="h-4 w-4 shrink-0 text-[#CB333B]" />
                  <span>Assigned Weekend Details ({formatWeekendTitleName(assignedWeekend.startDate)})</span>
                </CardTitle>
                <CardDescription>
                  Update theme or venue notes for your assigned Weekend.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {savedWeekendBanner && (
                  <div className="mb-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" />
                    Weekend details saved!
                  </div>
                )}
                <form onSubmit={handleSaveWeekendMinorChanges} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold text-[#53565A] mb-1">Weekend Theme</label>
                    <Input
                      value={themeInput}
                      onChange={(e) => setThemeInput(e.target.value)}
                      placeholder="Weekend theme"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#53565A] mb-1">Venue Name</label>
                    <Input
                      value={venueNameInput}
                      onChange={(e) => setVenueNameInput(e.target.value)}
                      placeholder="Venue name"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#53565A] mb-1">Venue Address</label>
                    <Input
                      value={venueAddressInput}
                      onChange={(e) => setVenueAddressInput(e.target.value)}
                      placeholder="Venue address"
                    />
                  </div>
                  <Button type="submit" size="sm" variant="primary" className="w-full sm:w-auto">
                    <Save className="h-3.5 w-3.5" />
                    Save Weekend Updates
                  </Button>
                </form>
              </CardContent>
            </Card>
            </AdaptiveWidgetCard>

            {/* Participating Couples on Assigned Weekend */}
            <AdaptiveWidgetCard
              title="participating couples"
              category={formatWeekendTitleName(assignedWeekend.startDate)}
              subtitle="Check in couples and keep dietary or rooming notes current"
              icon={<Users className="h-5 w-5" />}
              iconContainerClass="bg-[#F0B323]/20 text-[#8C6400]"
              accent="gold"
              metrics={[
                { value: weekendCandidates.length, label: 'Couples', tone: 'gold' },
                {
                  value: weekendCandidates.filter((c) => c.checkedIn).length,
                  label: 'Checked In',
                  tone: 'emerald',
                },
              ]}
              modalMaxWidthClass="sm:max-w-2xl"
              inlineClassName="border-0 bg-transparent shadow-none"
            >
            <Card accentStrip="yellow">
              <CardHeader className="py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Users className="h-4 w-4 shrink-0 text-[#CB333B]" />
                      <span>Participating Couples ({weekendCandidates.length})</span>
                    </CardTitle>
                    <CardDescription>
                      Check in couples and keep dietary or rooming notes current.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setShowAddCouple((v) => !v)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Couple
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {showAddCouple && (
                  <form
                    onSubmit={handleAddCouple}
                    className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3 space-y-2 text-xs"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Input
                        required
                        value={husbandNick}
                        onChange={(e) => setHusbandNick(e.target.value)}
                        placeholder="Husband nickname *"
                      />
                      <Input
                        required
                        value={wifeNick}
                        onChange={(e) => setWifeNick(e.target.value)}
                        placeholder="Wife nickname *"
                      />
                    </div>
                    <PhoneInputWithCountryCode
                      ariaLabel="Candidate couple mobile number"
                      value={contactNumber}
                      onChange={setContactNumber}
                      placeholder="Mobile number (optional)"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Input
                        value={homeParish}
                        onChange={(e) => setHomeParish(e.target.value)}
                        placeholder="Home Parish"
                      />
                      <Input
                        value={dietary}
                        onChange={(e) => setDietary(e.target.value)}
                        placeholder="Dietary notes"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setShowAddCouple(false)}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" size="sm" variant="primary">
                        Save Couple
                      </Button>
                    </div>
                  </form>
                )}

                {weekendCandidates.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-5 text-center text-xs text-[#53565A]/70">
                    No participating couples listed for {formatWeekendName(assignedWeekend.startDate)} yet.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {weekendCandidates.map((c) => {
                      const isEditing = editingCandidateId === c.id;
                      return (
                        <div
                          key={c.id}
                          className="rounded-xl border border-gray-200 bg-white p-3 text-xs space-y-2"
                        >
                          {isEditing ? (
                            <div className="space-y-2">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <Input
                                  value={editDraft.husbandNickname ?? ''}
                                  onChange={(e) =>
                                    setEditDraft((d) => ({ ...d, husbandNickname: e.target.value }))
                                  }
                                  placeholder="Husband"
                                />
                                <Input
                                  value={editDraft.wifeNickname ?? ''}
                                  onChange={(e) =>
                                    setEditDraft((d) => ({ ...d, wifeNickname: e.target.value }))
                                  }
                                  placeholder="Wife"
                                />
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <Input
                                  value={editDraft.roomNumber ?? ''}
                                  onChange={(e) =>
                                    setEditDraft((d) => ({ ...d, roomNumber: e.target.value }))
                                  }
                                  placeholder="Room #"
                                />
                                <Input
                                  value={editDraft.dietaryRestrictions ?? ''}
                                  onChange={(e) =>
                                    setEditDraft((d) => ({
                                      ...d,
                                      dietaryRestrictions: e.target.value,
                                    }))
                                  }
                                  placeholder="Dietary notes"
                                />
                              </div>
                              <div className="flex justify-end gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setEditingCandidateId(null)}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="teal"
                                  onClick={() => saveCoupleMinorChanges(c.id)}
                                >
                                  Save
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <p className="font-semibold text-[#53565A]">
                                  {formatCoupleName(c.husbandNickname, c.wifeNickname)}
                                </p>
                                <p className="text-[11px] text-[#53565A]/70">
                                  Room {c.roomNumber || 'TBD'} • {c.dietaryRestrictions || 'No dietary notes'}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => startEditingCouple(c)}
                                className="cursor-pointer rounded-lg border border-gray-200 px-2.5 py-1 text-[11px] font-semibold text-[#53565A] hover:border-[#00A3AD]"
                              >
                                Edit
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
            </AdaptiveWidgetCard>
          </div>
        )}
      </div>
    </div>
  );
}
