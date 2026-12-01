'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Edit3,
  Heart,
  MapPin,
  Plus,
  Save,
  ShieldAlert,
  Users,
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
  StatCard,
  WwmeWatermark,
} from '@/components/ui/primitives';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { getDefaultRouteForRole } from '@/lib/rbac';
import {
  formatCoupleName,
  formatWeekendTitleName,
  getDaysUntilWeekend,
} from '@/lib/utils';
import { InviteCoupleReligiousButton } from '@/components/weekend/InviteCoupleReligiousButton';
import { AddToCalendarButton } from '@/components/calendar/AddToCalendarButton';
import { ChangeHistoryButton } from '@/components/audit/ChangeHistoryDrawer';
import { WEEKEND_MODE_META, resolveWeekendMode } from '@/lib/weekend-modes';
import type { CandidateCouple } from '@/types/communio';

export default function PresentingTeamPortalPage() {
  const { canEditAssignedWeekendMinorDetails, role } = usePermissions();

  const weekends = useCommunioStore((s) => s.weekends);
  const assignedWeekendIdForTeam = useCommunioStore((s) => s.assignedWeekendIdForTeam);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const candidates = useCommunioStore((s) => s.candidates);
  const preWeekendTasks = useCommunioStore((s) => s.preWeekendTasks);
  const scheduleItems = useCommunioStore((s) => s.scheduleItems);
  const updateWeekendMinorDetails = useCommunioStore((s) => s.updateWeekendMinorDetails);
  const updateCandidateMinorDetails = useCommunioStore((s) => s.updateCandidateMinorDetails);
  const addCandidate = useCommunioStore((s) => s.addCandidate);

  const assignedWeekend =
    weekends.find((w) => w.id === assignedWeekendIdForTeam) ?? weekends[0];

  const [themeInput, setThemeInput] = useState(assignedWeekend?.theme ?? '');
  const [venueNameInput, setVenueNameInput] = useState(assignedWeekend?.venueName ?? '');
  const [venueAddressInput, setVenueAddressInput] = useState(assignedWeekend?.venueAddress ?? '');
  const [savedWeekendBanner, setSavedWeekendBanner] = useState(false);

  // Inline editing state for a participating couple
  const [editingCandidateId, setEditingCandidateId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<CandidateCouple>>({});

  // Quick-add participating couple form (for clean-slate assigned Weekend)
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
              Presenting Team Portal Access Restricted
            </h1>
            <p className="text-sm text-[#53565A]/80">
              This portal is reserved for Presenting Team members assigned to an upcoming WWME DOP Weekend, the Weekend Pillar, and ZET.
            </p>
            <div className="pt-2">
              <Link href={getDefaultRouteForRole(role)}>
                <Button variant="primary">Go to Our Portal</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!assignedWeekend) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-[#53565A]">No Weekend is currently assigned to your Presenting Team.</p>
      </Card>
    );
  }

  const teamRoster = weekendTeams.filter((t) => t.weekendId === assignedWeekend.id);
  const weekendCandidates = candidates.filter((c) => c.weekendId === assignedWeekend.id);
  const weekendTasks = preWeekendTasks.filter((t) => t.weekendId === assignedWeekend.id);
  const completedTasks = weekendTasks.filter((t) => t.status === 'completed').length;
  const weekendSchedule = scheduleItems.filter((s) => s.weekendId === assignedWeekend.id);
  const daysLeft = getDaysUntilWeekend(assignedWeekend.startDate);

  const handleSaveWeekendMinorChanges = (e: FormEvent) => {
    e.preventDefault();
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
    if (!husbandNick.trim() || !wifeNick.trim()) return;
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
      {/* Assigned Weekend Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-52 w-52" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="teal">
                <Heart className="h-3.5 w-3.5" />
                Presenting Team Assigned Weekend
              </Badge>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${WEEKEND_MODE_META[resolveWeekendMode(assignedWeekend)].badgeClasses}`}
              >
                {WEEKEND_MODE_META[resolveWeekendMode(assignedWeekend)].badgeLabel}
              </span>
            </div>
            <h1 className="mt-2 font-heading text-2xl font-semibold text-[#53565A] sm:text-3xl">
              {formatWeekendTitleName(assignedWeekend.startDate)} Weekend
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[#53565A]/80">
              <MapPin className="h-4 w-4 text-[#CB333B]" />
              <span>{assignedWeekend.venueName}</span>
              <span>•</span>
              <span>
                {assignedWeekend.startDate} to {assignedWeekend.endDate}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="yellow">
              <CalendarClock className="h-3.5 w-3.5 text-[#CB333B]" />
              {daysLeft >= 0 ? `${daysLeft} days to Weekend` : 'Completed Weekend'}
            </Badge>
            <Badge variant={assignedWeekend.status === 'completed' ? 'emerald' : 'red'}>
              Status: {assignedWeekend.status.toUpperCase()}
            </Badge>
            <AddToCalendarButton
              variant="default"
              event={{
                id: assignedWeekend.id,
                title: `${formatWeekendTitleName(assignedWeekend.startDate)} Weekend`,
                startDatetime: assignedWeekend.startDate,
                endDatetime: assignedWeekend.endDate,
                venueName: assignedWeekend.venueName,
                venueAddress: assignedWeekend.venueAddress,
                description: assignedWeekend.theme,
              }}
            />
            <Link
              href={`/weekend-admin-report?weekendId=${assignedWeekend.id}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F0B323] px-4 text-xs font-bold text-slate-900 shadow-xs hover:bg-[#D89E1A] transition-colors"
            >
              Weekend Admin Report
            </Link>
            <InviteCoupleReligiousButton weekend={assignedWeekend} variant="primary" />
          </div>
        </div>
      </div>

      {/* Status KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Participating Couples"
          value={String(weekendCandidates.length)}
          subtext="Editable details for this Weekend"
          accent="red"
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          label="Presenting Team Roster"
          value={String(teamRoster.length)}
          subtext="Assigned couples, priest & support"
          accent="teal"
          icon={<Heart className="h-5 w-5" />}
        />
        <StatCard
          label="Pre-Weekend Readiness"
          value={`${completedTasks}/${weekendTasks.length}`}
          subtext="Checklist tasks completed"
          accent="yellow"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <StatCard
          label="AO2019 Schedule Slots"
          value={String(weekendSchedule.length)}
          subtext="Talks, dialogues & liturgical moments"
          accent="orange"
          icon={<CalendarClock className="h-5 w-5" />}
        />
      </div>

      {/* Minor Weekend Updates + Participating Couples */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Left: Minor Updates to Assigned Weekend */}
        <Card accentStrip="yellow" className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Edit3 className="h-4 w-4 text-[#CB333B]" />
              Minor Weekend Updates
            </CardTitle>
            <CardDescription>
              Update venue and logistics details for your assigned Weekend ({formatWeekendTitleName(assignedWeekend.startDate)}).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveWeekendMinorChanges} className="space-y-4">
              {savedWeekendBanner && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Assigned Weekend details updated!
                </div>
              )}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Venue Name</label>
                <Input
                  value={venueNameInput}
                  onChange={(e) => setVenueNameInput(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Venue Address / Logistics Note</label>
                <Input
                  value={venueAddressInput}
                  onChange={(e) => setVenueAddressInput(e.target.value)}
                />
              </div>
              <Button type="submit" variant="primary" className="w-full">
                <Save className="h-4 w-4 text-[#F0B323]" />
                Save Minor Weekend Changes
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right: Participating Couple Details */}
        <Card accentStrip="teal" className="lg:col-span-3">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Participating Couples ({weekendCandidates.length})</CardTitle>
                <CardDescription>
                  Check and update participating couple nicknames, contact numbers, dietary/mobility needs, and arrival readiness.
                </CardDescription>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowAddCouple((v) => !v)}
              >
                <Plus className="h-4 w-4 text-[#CB333B]" />
                Add Couple
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {showAddCouple && (
              <form
                onSubmit={handleAddCouple}
                className="grid grid-cols-1 gap-3 rounded-xl border border-[#F0B323]/40 bg-[#F0B323]/5 p-4 sm:grid-cols-2"
              >
                <Input
                  required
                  value={husbandNick}
                  onChange={(e) => setHusbandNick(e.target.value)}
                  placeholder="Husband Nickname *"
                />
                <Input
                  required
                  value={wifeNick}
                  onChange={(e) => setWifeNick(e.target.value)}
                  placeholder="Wife Nickname *"
                />
                <Input
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  placeholder="Mobile Number (+63...)"
                />
                <Input
                  value={homeParish}
                  onChange={(e) => setHomeParish(e.target.value)}
                  placeholder="Home Parish"
                />
                <Input
                  value={dietary}
                  onChange={(e) => setDietary(e.target.value)}
                  placeholder="Dietary Restrictions"
                />
                <Input
                  value={mobility}
                  onChange={(e) => setMobility(e.target.value)}
                  placeholder="Medical / Mobility Notes"
                />
                <div className="flex justify-end gap-2 sm:col-span-2">
                  <Button type="button" size="sm" variant="ghost" onClick={() => setShowAddCouple(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" variant="primary">
                    Add Participating Couple
                  </Button>
                </div>
              </form>
            )}

            {weekendCandidates.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 p-8 text-center">
                <Users className="mx-auto h-8 w-8 text-[#53565A]/40" />
                <p className="mt-2 text-sm font-semibold text-[#53565A]">
                  No participating couples added yet for this Weekend
                </p>
                <p className="mt-1 text-xs text-[#53565A]/70">
                  Click &ldquo;Add Couple&rdquo; above to add a participating couple or update their arrival details.
                </p>
              </div>
            ) : (
              weekendCandidates.map((c) => {
                const isEditing = editingCandidateId === c.id;
                return (
                  <div
                    key={c.id}
                    className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-4 space-y-3"
                  >
                    {!isEditing ? (
                      <>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h4 className="font-heading text-base font-semibold text-[#53565A]">
                              {formatCoupleName(c.husbandNickname, c.wifeNickname)}
                            </h4>
                            <p className="text-xs text-[#53565A]/75">
                              {c.homeParish} {c.contactNumber ? `• ${c.contactNumber}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <ChangeHistoryButton
                              entryId={c.id}
                              entryLabel={formatCoupleName(c.husbandNickname, c.wifeNickname)}
                            />
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => startEditingCouple(c)}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit Details
                            </Button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 gap-2 text-xs text-[#53565A]/80 sm:grid-cols-3">
                          <p>
                            <strong>Room:</strong> {c.roomNumber || 'TBD'}
                          </p>
                          <p>
                            <strong>Dietary:</strong> {c.dietaryRestrictions || 'None'}
                          </p>
                          <p>
                            <strong>Mobility:</strong> {c.medicalMobilityNotes || 'None'}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant={c.checkedIn ? 'emerald' : 'slate'}>
                            {c.checkedIn ? 'Checked In' : 'Not Checked In'}
                          </Badge>
                          <Badge variant={c.nametagIssued ? 'emerald' : 'slate'}>
                            {c.nametagIssued ? 'Nametag Issued' : 'Nametag Pending'}
                          </Badge>
                          <Badge variant={c.roomKeyIssued ? 'emerald' : 'slate'}>
                            {c.roomKeyIssued ? 'Room Key Issued' : 'Room Key Pending'}
                          </Badge>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <Input
                            value={editDraft.husbandNickname ?? ''}
                            onChange={(e) =>
                              setEditDraft((d) => ({ ...d, husbandNickname: e.target.value }))
                            }
                            placeholder="Husband Nickname"
                          />
                          <Input
                            value={editDraft.wifeNickname ?? ''}
                            onChange={(e) =>
                              setEditDraft((d) => ({ ...d, wifeNickname: e.target.value }))
                            }
                            placeholder="Wife Nickname"
                          />
                          <Input
                            value={editDraft.contactNumber ?? ''}
                            onChange={(e) =>
                              setEditDraft((d) => ({ ...d, contactNumber: e.target.value }))
                            }
                            placeholder="Mobile Number"
                          />
                          <Input
                            value={editDraft.homeParish ?? ''}
                            onChange={(e) =>
                              setEditDraft((d) => ({ ...d, homeParish: e.target.value }))
                            }
                            placeholder="Home Parish"
                          />
                          <Input
                            value={editDraft.roomNumber ?? ''}
                            onChange={(e) =>
                              setEditDraft((d) => ({ ...d, roomNumber: e.target.value }))
                            }
                            placeholder="Room Number"
                          />
                          <Input
                            value={editDraft.dietaryRestrictions ?? ''}
                            onChange={(e) =>
                              setEditDraft((d) => ({ ...d, dietaryRestrictions: e.target.value }))
                            }
                            placeholder="Dietary Restrictions"
                          />
                          <Input
                            value={editDraft.medicalMobilityNotes ?? ''}
                            onChange={(e) =>
                              setEditDraft((d) => ({ ...d, medicalMobilityNotes: e.target.value }))
                            }
                            placeholder="Medical / Mobility Notes"
                            className="sm:col-span-2"
                          />
                        </div>
                        <div className="flex flex-wrap gap-4 text-xs text-[#53565A]">
                          <label className="inline-flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={Boolean(editDraft.checkedIn)}
                              onChange={(e) =>
                                setEditDraft((d) => ({ ...d, checkedIn: e.target.checked }))
                              }
                            />
                            Checked In
                          </label>
                          <label className="inline-flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={Boolean(editDraft.nametagIssued)}
                              onChange={(e) =>
                                setEditDraft((d) => ({ ...d, nametagIssued: e.target.checked }))
                              }
                            />
                            Nametag Issued
                          </label>
                          <label className="inline-flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={Boolean(editDraft.roomKeyIssued)}
                              onChange={(e) =>
                                setEditDraft((d) => ({ ...d, roomKeyIssued: e.target.checked }))
                              }
                            />
                            Room Key Issued
                          </label>
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditingCandidateId(null)}
                          >
                            Cancel
                          </Button>
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => saveCoupleMinorChanges(c.id)}
                          >
                            <Save className="h-3.5 w-3.5 text-[#F0B323]" />
                            Save Couple Details
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
