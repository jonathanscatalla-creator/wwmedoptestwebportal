'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Award,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  Mic,
  Plus,
  Sparkles,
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
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import {
  UniversalCardModal,
  useUrlModalState,
} from '@/components/ui/UniversalCardModal';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';

export default function NationalDeeperHubPage() {
  const { isZET, role } = usePermissions();
  const canManage = isZET || role === 'pillar_teams';

  const deeperWeekends = useCommunioStore((s) => s.deeperWeekends);
  const deeperWeekendParticipants = useCommunioStore((s) => s.deeperWeekendParticipants);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const createDeeperWeekend = useCommunioStore((s) => s.createDeeperWeekend);
  const addDeeperWeekendParticipant = useCommunioStore((s) => s.addDeeperWeekendParticipant);
  const updateDeeperParticipantChecklist = useCommunioStore(
    (s) => s.updateDeeperParticipantChecklist
  );
  const commissionDeeperParticipant = useCommunioStore((s) => s.commissionDeeperParticipant);

  const [showNewForm, setShowNewForm] = useState(false);
  const [batchLabel, setBatchLabel] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [venueName, setVenueName] = useState('Maryridge Retreat House, Tagaytay City');
  const [presentingCoupleName, setPresentingCoupleName] = useState('');
  const [presentingPriestName, setPresentingPriestName] = useState('');
  const [hostZone, setHostZone] = useState('Diocese of Parañaque');
  const [notes, setNotes] = useState('');

  const [expandedDeeperId, setExpandedDeeperId] = useUrlModalState('deeper');
  const [candidateNameInput, setCandidateNameInput] = useState('');
  const [candidateTypeInput, setCandidateTypeInput] = useState<'couple' | 'priest_religious'>('couple');
  const [workshopperDraftById, setWorkshopperDraftById] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const handleCreateDeeper = (e: FormEvent) => {
    e.preventDefault();
    if (!batchLabel.trim() || !startDate || !presentingCoupleName.trim() || !presentingPriestName.trim()) {
      return;
    }
    const id = createDeeperWeekend({
      batchLabel: batchLabel.trim(),
      startDate,
      endDate: endDate || startDate,
      venueName: venueName.trim() || 'Maryridge Retreat House, Tagaytay City',
      presentingCoupleName: presentingCoupleName.trim(),
      presentingPriestName: presentingPriestName.trim(),
      endorsingNetLabel: 'WWME Philippine National Secretariat',
      hostZone: hostZone.trim() || 'Diocese of Parañaque',
      notes: notes.trim() || undefined,
    });
    setExpandedDeeperId(id);
    setBatchLabel('');
    setStartDate('');
    setEndDate('');
    setPresentingCoupleName('');
    setPresentingPriestName('');
    setNotes('');
    setShowNewForm(false);
    setNotice('National Deeper Weekend registered under NET authority.');
    setTimeout(() => setNotice(null), 4000);
  };

  const handleAddParticipant = (deeperWeekendId: string, e: FormEvent) => {
    e.preventDefault();
    if (!candidateNameInput.trim()) return;
    const matchedProfile = communityProfiles.find(
      (p) => p.displayName.toLowerCase() === candidateNameInput.trim().toLowerCase()
    );
    addDeeperWeekendParticipant({
      deeperWeekendId,
      profileId: matchedProfile?.id,
      participantName: matchedProfile?.displayName ?? candidateNameInput.trim(),
      participantType:
        matchedProfile?.entityType === 'clergy_religious'
          ? 'priest_religious'
          : candidateTypeInput,
      sponsoringZone: 'Diocese of Parañaque',
      discernmentVerified: true,
      kickoff1Attended: false,
      kickoff2Attended: false,
      endorsedByZet: false,
    });
    setCandidateNameInput('');
  };

  return (
    <div className="space-y-6">
      {/* Official National Secretariat Header Banner */}
      <div className="rounded-2xl border border-[#F0B323]/50 bg-gradient-to-r from-[#FFFDF7] via-white to-[#FFF7E0]/60 p-5 sm:p-6 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/teams">
              <Button size="sm" variant="ghost">
                <ArrowLeft className="h-4 w-4" />
                Pillar 2: Teams
              </Button>
            </Link>
            <EntityTagButton
              variant="gold"
              size="sm"
              target={{
                kind: 'info',
                category: 'national formation authority',
                title: 'National Ecclesial Team (NET)',
                subtitle: 'WWME Philippines National Secretariat',
                summary:
                  'Deeper Weekends are organized and presented at the national level by the NET, with local candidates discerned and prepared by ZET and Pillar 2.',
              }}
            >
              🇵🇭 National Formation | NET Authority
            </EntityTagButton>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/teams/pre-teams">
              <Button size="sm" variant="outline">
                <ClipboardCheck className="h-4 w-4" />
                Pre-Team Discernment
              </Button>
            </Link>
            {canManage && (
              <Button size="sm" variant="primary" onClick={() => setShowNewForm((v) => !v)}>
                {showNewForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {showNewForm ? 'Close Form' : 'Schedule / Log Deeper Weekend'}
              </Button>
            )}
          </div>
        </div>

        <div>
          <h1 className="font-heading text-xl sm:text-2xl font-semibold text-[#53565A]">
            National Deeper Weekend Registry &amp; Presenting Team Attribution
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#53565A]/80">
            Owned and presented at the national level by the <strong>National Ecclesial Team (NET)</strong>, coordinated locally by <strong>Pillar 2 (Teams)</strong> for Kick-Offs, ZET endorsement, and post-Deeper Set 1 Workshopping commissioning.
          </p>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {notice}
        </div>
      )}

      {/* Schedule / Log National Deeper Weekend Form */}
      {showNewForm && canManage && (
        <Card accentStrip="yellow">
          <CardHeader>
            <CardTitle className="text-base">
              Register a National Deeper Weekend (NET Secretariat Event)
            </CardTitle>
            <CardDescription>
              Capture the National Presenting Couple &amp; Presenting Priest assigned by the NET along with dates and retreat house venue.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateDeeper} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-semibold text-[#53565A]">Batch Label *</label>
                  <Input
                    required
                    value={batchLabel}
                    onChange={(e) => setBatchLabel(e.target.value)}
                    placeholder="e.g., 52nd National Deeper Weekend"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#53565A]">Start Date *</label>
                  <Input
                    type="text"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    placeholder="e.g., 2026, Nov 2026, or Nov 13, 2026"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#53565A]">End Date</label>
                  <Input
                    type="text"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    placeholder="e.g., 2026, Nov 2026, or Nov 15, 2026"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-[#53565A]">
                    National Deeper Presenting Couple *
                  </label>
                  <Input
                    required
                    value={presentingCoupleName}
                    onChange={(e) => setPresentingCoupleName(e.target.value)}
                    placeholder="NET-assigned Presenting Couple"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#53565A]">
                    National Deeper Presenting Priest *
                  </label>
                  <Input
                    required
                    value={presentingPriestName}
                    onChange={(e) => setPresentingPriestName(e.target.value)}
                    placeholder="NET-assigned Presenting Priest"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-[#53565A]">Retreat House Venue</label>
                  <Input
                    value={venueName}
                    onChange={(e) => setVenueName(e.target.value)}
                    placeholder="e.g., Maryridge Retreat House, Tagaytay City"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#53565A]">Hosting / Coordinating Zone</label>
                  <Input
                    value={hostZone}
                    onChange={(e) => setHostZone(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-[#53565A]">Notes (Optional)</label>
                <Textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="National Secretariat instructions or cluster coordination notes..."
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="ghost" onClick={() => setShowNewForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" variant="primary">
                  Save National Deeper Weekend
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Deeper Weekends Registry Cards */}
      {deeperWeekends.length === 0 ? (
        <Card accentStrip="teal">
          <CardContent className="p-8 text-center space-y-2 text-xs text-[#53565A]/80">
            <Award className="mx-auto h-9 w-9 text-[#F0B323]" />
            <p className="font-heading text-sm font-semibold text-[#53565A]">
              No National Deeper Weekends Logged Yet
            </p>
            <p>
              Click <strong>Schedule / Log Deeper Weekend</strong> above to record an upcoming or historical National Deeper Weekend with its NET-assigned Presenting Couple and Priest.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {deeperWeekends.map((dw) => {
            const roster = deeperWeekendParticipants.filter((p) => p.deeperWeekendId === dw.id);
            const isExpanded = expandedDeeperId === dw.id;
            const couplesCount = roster.filter((p) => p.participantType === 'couple').length;
            const priestsCount = roster.filter((p) => p.participantType === 'priest_religious').length;

            return (
              <Card
                key={dw.id}
                accentStrip="yellow"
                role="button"
                tabIndex={0}
                onClick={() => setExpandedDeeperId(dw.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setExpandedDeeperId(dw.id);
                  }
                }}
                className="cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
              >
                <CardContent className="p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-heading text-base sm:text-lg font-semibold text-[#53565A]">
                          {dw.batchLabel}
                        </h2>
                        <EntityTagButton
                          variant="gold"
                          target={{
                            kind: 'deeper',
                            deeperId: dw.id,
                            batchLabel: dw.batchLabel,
                            date: dw.startDate,
                            venue: dw.venueName,
                          }}
                        >
                          National NET Event
                        </EntityTagButton>
                      </div>
                      <p className="flex flex-wrap items-center gap-2 text-xs text-[#53565A]/80">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-3.5 w-3.5 text-[#CB333B]" />
                          {dw.startDate} to {dw.endDate}
                        </span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#00A3AD]" />
                          {dw.venueName}
                        </span>
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <EntityTagButton
                          variant="red"
                          showChevron
                          icon={<Mic className="h-3 w-3" />}
                          target={{ kind: 'profile', displayName: dw.presentingCoupleName }}
                        >
                          {dw.presentingCoupleName}
                        </EntityTagButton>
                        <EntityTagButton
                          variant="teal"
                          showChevron
                          target={{ kind: 'profile', displayName: dw.presentingPriestName }}
                        >
                          {dw.presentingPriestName}
                        </EntityTagButton>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <EntityTagButton
                        variant="teal"
                        icon={<Users className="h-3.5 w-3.5" />}
                        target={{
                          kind: 'deeper',
                          deeperId: dw.id,
                          batchLabel: dw.batchLabel,
                          date: dw.startDate,
                          venue: dw.venueName,
                        }}
                      >
                        {couplesCount} {couplesCount === 1 ? 'Couple' : 'Couples'}, {priestsCount}{' '}
                        {priestsCount === 1 ? 'Priest' : 'Priests'}
                      </EntityTagButton>
                    </div>
                  </div>

                  <UniversalCardModal
                    open={isExpanded}
                    onOpenChange={(open) => !open && setExpandedDeeperId(null)}
                    modalType="deeper"
                    entityId={dw.id}
                    entityCategory="Pillar 2 • National Deeper Weekend"
                    title={dw.batchLabel}
                    subtitle={`${dw.venueName} • ${dw.startDate} to ${dw.endDate} • Presenters: ${dw.presentingCoupleName} & ${dw.presentingPriestName}`}
                    maxWidthClass="max-w-3xl"
                    headerBadges={
                      <>
                        <EntityTagButton
                          variant="gold"
                          target={{
                            kind: 'info',
                            category: 'national net event',
                            title: dw.batchLabel,
                            subtitle: dw.endorsingNetLabel,
                            summary: dw.notes || `${dw.venueName} (${dw.startDate} to ${dw.endDate})`,
                          }}
                        >
                          National NET Event
                        </EntityTagButton>
                        <EntityTagButton
                          variant="teal"
                          target={{
                            kind: 'info',
                            category: 'deeper cohort headcount',
                            title: `${couplesCount} Couples, ${priestsCount} Priests`,
                            subtitle: dw.batchLabel,
                            summary: 'Total DOP pre-team candidates tracked in this Deeper Weekend cohort.',
                          }}
                        >
                          {couplesCount} {couplesCount === 1 ? 'Couple' : 'Couples'}, {priestsCount}{' '}
                          {priestsCount === 1 ? 'Priest' : 'Priests'}
                        </EntityTagButton>
                      </>
                    }
                  >
                    <div className="space-y-4">
                      {canManage && (
                        <form
                          onSubmit={(e) => handleAddParticipant(dw.id, e)}
                          className="flex flex-col sm:flex-row gap-2 text-xs"
                        >
                          <Input
                            list="dop-deeper-candidates-list"
                            value={candidateNameInput}
                            onChange={(e) => setCandidateNameInput(e.target.value)}
                            placeholder="Attach discerned couple or priest from DOP Roster..."
                            className="flex-1"
                          />
                          <Select
                            value={candidateTypeInput}
                            onChange={(e) =>
                              setCandidateTypeInput(e.target.value as 'couple' | 'priest_religious')
                            }
                            className="sm:w-44"
                          >
                            <option value="couple">Married Couple</option>
                            <option value="priest_religious">Priest / Religious</option>
                          </Select>
                          <Button type="submit" size="sm" variant="teal">
                            <Plus className="h-4 w-4" />
                            Attach Candidate
                          </Button>
                        </form>
                      )}

                      {roster.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-4 text-center text-xs text-[#53565A]/75">
                          No DOP candidates attached to this Deeper Weekend yet.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {roster.map((p) => {
                            const allGatesPassed =
                              p.discernmentVerified &&
                              p.kickoff1Attended &&
                              p.kickoff2Attended &&
                              p.endorsedByZet;
                            const isCommissioned = p.attendanceStatus === 'attended_commissioned';

                            return (
                              <div
                                key={p.id}
                                className={`rounded-xl border p-3.5 text-xs space-y-2.5 ${
                                  isCommissioned
                                    ? 'border-emerald-300 bg-emerald-50/40'
                                    : 'border-gray-200 bg-[#FAFAF8]'
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="space-y-0.5">
                                    <EntityTagButton
                                      variant="default"
                                      size="sm"
                                      showChevron
                                      target={{
                                        kind: 'profile',
                                        profileId: p.profileId,
                                        displayName: p.participantName,
                                      }}
                                    >
                                      {p.participantName}
                                    </EntityTagButton>
                                    <p className="text-[11px] text-[#53565A]/70 pl-0.5">
                                      {p.participantType === 'couple' ? 'Couple' : 'Priest / Religious'} •{' '}
                                      {p.sponsoringZone}
                                    </p>
                                  </div>
                                  <EntityTagButton
                                    variant={
                                      isCommissioned
                                        ? 'emerald'
                                        : allGatesPassed
                                        ? 'teal'
                                        : 'yellow'
                                    }
                                    target={{
                                      kind: 'info',
                                      category: 'pre-team formation journey',
                                      title: isCommissioned
                                        ? 'Commissioned • Set 1 Unlocked'
                                        : allGatesPassed
                                        ? 'Endorsed to NET Deeper'
                                        : 'Pre-Team Formation In Progress',
                                      subtitle: `${p.participantName} • ${dw.batchLabel}`,
                                      summary: `Discernment: ${
                                        p.discernmentVerified ? 'Yes' : 'Pending'
                                      } • Kick-Off 1: ${
                                        p.kickoff1Attended ? 'Yes' : 'Pending'
                                      } • Kick-Off 2: ${
                                        p.kickoff2Attended ? 'Yes' : 'Pending'
                                      } • ZET Endorsed: ${p.endorsedByZet ? 'Yes' : 'Pending'}`,
                                    }}
                                  >
                                    {isCommissioned
                                      ? 'Commissioned • Set 1 Unlocked'
                                      : allGatesPassed
                                      ? 'Endorsed to NET Deeper'
                                      : 'Formation In Progress'}
                                  </EntityTagButton>
                                </div>

                                {/* 4-Checkbox Pre-Team Formation Gatekeeper */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 rounded-lg border border-gray-200/80 bg-white p-2.5 text-[11px]">
                                  <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      disabled={!canManage || isCommissioned}
                                      checked={p.discernmentVerified}
                                      onChange={(e) =>
                                        updateDeeperParticipantChecklist(p.id, {
                                          discernmentVerified: e.target.checked,
                                        })
                                      }
                                    />
                                    Discernment Interview Completed by ZET
                                  </label>
                                  <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      disabled={!canManage || isCommissioned}
                                      checked={p.kickoff1Attended}
                                      onChange={(e) =>
                                        updateDeeperParticipantChecklist(p.id, {
                                          kickoff1Attended: e.target.checked,
                                        })
                                      }
                                    />
                                    Kick-Off Meeting 1: Intro to Team Life
                                  </label>
                                  <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      disabled={!canManage || isCommissioned}
                                      checked={p.kickoff2Attended}
                                      onChange={(e) =>
                                        updateDeeperParticipantChecklist(p.id, {
                                          kickoff2Attended: e.target.checked,
                                        })
                                      }
                                    />
                                    Kick-Off Meeting 2: Lifestyle &amp; Availability
                                  </label>
                                  <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      disabled={!canManage || isCommissioned}
                                      checked={p.endorsedByZet}
                                      onChange={(e) =>
                                        updateDeeperParticipantChecklist(p.id, {
                                          endorsedByZet: e.target.checked,
                                        })
                                      }
                                    />
                                    Zone Ecclesial Team (ZET) Formal Endorsement
                                  </label>
                                </div>

                                {canManage && !isCommissioned && (
                                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                                    <Input
                                      value={workshopperDraftById[p.id] ?? p.assignedWorkshopperCouple ?? ''}
                                      onChange={(e) =>
                                        setWorkshopperDraftById((prev) => ({
                                          ...prev,
                                          [p.id]: e.target.value,
                                        }))
                                      }
                                      placeholder="Assign Set 1 Workshopper Couple (post-Deeper)..."
                                      className="min-h-[38px] flex-1"
                                    />
                                    <Button
                                      size="sm"
                                      variant="primary"
                                      disabled={!allGatesPassed}
                                      title={
                                        allGatesPassed
                                          ? 'Mark Attended & Commissioned (auto-syncs profile & unlocks Set 1 Workshopping)'
                                          : 'Complete all 4 Pre-Team formation steps first'
                                      }
                                      onClick={() => {
                                        commissionDeeperParticipant(
                                          p.id,
                                          workshopperDraftById[p.id]
                                        );
                                        setNotice(
                                          `Commissioned ${p.participantName}! Profile Deeper milestone synced & Set 1 Workshopping unlocked.`
                                        );
                                        setTimeout(() => setNotice(null), 5000);
                                      }}
                                    >
                                      <Sparkles className="h-3.5 w-3.5 text-[#F0B323]" />
                                      Mark Attended &amp; Commissioned
                                    </Button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </UniversalCardModal>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <datalist id="dop-deeper-candidates-list">
        {communityProfiles.slice(0, 150).map((p) => (
          <option key={p.id} value={p.displayName} />
        ))}
      </datalist>
    </div>
  );
}
