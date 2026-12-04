'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Calendar,
  Edit3,
  MapPin,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { ChangeHistoryButton } from '@/components/audit/ChangeHistoryDrawer';
import { VenueSelect } from '@/components/weekend/VenueSelect';
import { RosterNameAutocomplete } from '@/components/weekend/RosterNameAutocomplete';
import { EventPhotoGallery } from '@/components/photos/EventPhotoGallery';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { formatWeekendName } from '@/lib/utils';
import { WEEKEND_MODE_META, resolveWeekendMode } from '@/lib/weekend-modes';
import type {
  WeekendBatch,
  WeekendFormat,
  WeekendRosterAttendance,
  WeekendRosterRole,
  WeekendSheetStatus,
} from '@/types/communio';

const WEEKEND_FORMATS: WeekendFormat[] = [
  'Live-in 3-Day',
  'Compressed 2-Day',
  'Non-Live-in',
];

const WEEKEND_STATUSES: WeekendSheetStatus[] = [
  'Planned',
  'Open',
  'Completed',
  'Cancelled',
];

const ROSTER_ROLES: WeekendRosterRole[] = [
  'Team Couple',
  'Team Priest',
  'Head Couple',
  'Presenting Couple',
  'Weekender',
];

const ATTENDANCE_STATUSES: WeekendRosterAttendance[] = [
  'Confirmed',
  'Pending',
  'Attended',
  'Cancelled',
];

interface WeekendDetailModalProps {
  weekendId: string | null;
  canEdit: boolean;
  initialEditMode?: boolean;
  onClose: () => void;
}

export function WeekendDetailModal({
  weekendId,
  canEdit,
  initialEditMode = false,
  onClose,
}: WeekendDetailModalProps) {
  const weekends = useCommunioStore((s) => s.weekends);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const weekendRosters = useCommunioStore((s) => s.weekendRosters);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const updateManagedWeekend = useCommunioStore((s) => s.updateManagedWeekend);
  const deleteManagedWeekend = useCommunioStore((s) => s.deleteManagedWeekend);
  const updateTeamAssignment = useCommunioStore((s) => s.updateTeamAssignment);
  const assignWeekendRosterMember = useCommunioStore((s) => s.assignWeekendRosterMember);
  const updateWeekendRosterMember = useCommunioStore((s) => s.updateWeekendRosterMember);
  const removeWeekendRosterMember = useCommunioStore((s) => s.removeWeekendRosterMember);

  const weekend: WeekendBatch | null = useMemo(
    () => (weekendId ? weekends.find((w) => w.id === weekendId) ?? null : null),
    [weekends, weekendId]
  );

  const [isEditing, setIsEditing] = useState(false);
  const [selectedProfileId, setSelectedProfileId] = useState('');
  const [selectedRole, setSelectedRole] = useState<WeekendRosterRole>('Team Couple');
  const [selectedAttendance, setSelectedAttendance] =
    useState<WeekendRosterAttendance>('Confirmed');

  const [formState, setFormState] = useState({
    title: '',
    format: 'Compressed 2-Day' as WeekendFormat,
    sheetStatus: 'Planned' as WeekendSheetStatus,
    startDate: '',
    endDate: '',
    venueName: '',
    venueAddress: '',
    notes: '',
    set1: '',
    set1Phone: '',
    set2: '',
    set2Phone: '',
    set3: '',
    set3Phone: '',
    presentingPriest: '',
    presentingPriestPhone: '',
  });

  const rosterForWeekend = useMemo(
    () => (weekend ? weekendRosters.filter((r) => r.weekendId === weekend.id) : []),
    [weekendRosters, weekend]
  );

  const presentingTeamSummary = useMemo(() => {
    if (!weekend) return [];
    const slots: Array<{
      key: 'set_1' | 'set_2' | 'set_3_mentor' | 'presenting_priest';
      label: string;
    }> = [
      { key: 'set_1', label: '1st Set Presenting Couple' },
      { key: 'set_2', label: '2nd Set Presenting Couple' },
      { key: 'set_3_mentor', label: '3rd Set Presenting Couple (Mentor)' },
      { key: 'presenting_priest', label: 'Presenting Priest' },
    ];
    return slots.map((slot) => {
      const assigned = weekendTeams.find(
        (t) => t.weekendId === weekend.id && t.roleType === slot.key
      );
      return {
        ...slot,
        name: assigned?.coupleOrPriestName?.trim() || '',
        phone: assigned?.contactPhone?.trim() || '',
      };
    });
  }, [weekendTeams, weekend]);

  const populateForm = (w: WeekendBatch) => {
    const code = formatWeekendName(w.startDate);
    const getTeam = (roleType: 'set_1' | 'set_2' | 'set_3_mentor' | 'presenting_priest') =>
      weekendTeams.find((t) => t.weekendId === w.id && t.roleType === roleType);
    const t1 = getTeam('set_1');
    const t2 = getTeam('set_2');
    const t3 = getTeam('set_3_mentor');
    const tp = getTeam('presenting_priest');
    setFormState({
      title: w.title || `${code} Weekend`,
      format: (w.format ?? 'Compressed 2-Day') as WeekendFormat,
      sheetStatus: (w.sheetStatus ??
        (w.status === 'completed'
          ? 'Completed'
          : w.status === 'active'
          ? 'Open'
          : 'Planned')) as WeekendSheetStatus,
      startDate: w.startDate,
      endDate: w.endDate,
      venueName: w.venueName,
      venueAddress: w.venueAddress,
      notes: w.notes ?? '',
      set1: t1?.coupleOrPriestName ?? '',
      set1Phone: t1?.contactPhone ?? '',
      set2: t2?.coupleOrPriestName ?? '',
      set2Phone: t2?.contactPhone ?? '',
      set3: t3?.coupleOrPriestName ?? '',
      set3Phone: t3?.contactPhone ?? '',
      presentingPriest: tp?.coupleOrPriestName ?? '',
      presentingPriestPhone: tp?.contactPhone ?? '',
    });
  };

  useEffect(() => {
    if (weekend) {
      populateForm(weekend);
      setIsEditing(Boolean(canEdit && initialEditMode));
    } else {
      setIsEditing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekend?.id, initialEditMode, canEdit]);

  if (!weekend) return null;

  const weekendCode = formatWeekendName(weekend.startDate);
  const conductedModeMeta = WEEKEND_MODE_META[resolveWeekendMode(weekend)];
  const displayStatus =
    weekend.sheetStatus ??
    (weekend.status === 'completed'
      ? 'Completed'
      : weekend.status === 'active'
      ? 'Open'
      : 'Planned');

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    updateManagedWeekend(weekend.id, {
      title: formState.title,
      format: formState.format,
      sheetStatus: formState.sheetStatus,
      startDate: formState.startDate,
      endDate: formState.endDate,
      venueName: formState.venueName,
      venueAddress: formState.venueAddress,
      notes: formState.notes,
    });
    updateTeamAssignment(weekend.id, 'set_1', formState.set1, formState.set1Phone);
    updateTeamAssignment(weekend.id, 'set_2', formState.set2, formState.set2Phone);
    updateTeamAssignment(weekend.id, 'set_3_mentor', formState.set3, formState.set3Phone);
    updateTeamAssignment(
      weekend.id,
      'presenting_priest',
      formState.presentingPriest,
      formState.presentingPriestPhone
    );
    setIsEditing(false);
  };

  const handleAssignMember = () => {
    if (!canEdit) return;
    const profile = communityProfiles.find((p) => p.id === selectedProfileId);
    if (!profile) return;
    assignWeekendRosterMember({
      weekendId: weekend.id,
      participantType: profile.entityType === 'clergy_religious' ? 'Priest' : 'Couple',
      participantId: profile.id,
      participantName: profile.displayName,
      role: selectedRole,
      attendanceStatus: selectedAttendance,
    });
    setSelectedProfileId('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-[#53565A]/8 via-white to-[#00A3AD]/10 px-5 py-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <EntityTagButton
                variant={conductedModeMeta.isVirtual ? 'teal' : 'red'}
                target={{
                  kind: 'info',
                  title: conductedModeMeta.label,
                  category: 'Conducted Mode',
                  badgeLabel: conductedModeMeta.badgeLabel,
                  accentStrip: 'red',
                  summary: conductedModeMeta.shortDescription,
                  facts: [
                    { label: 'Schedule', value: conductedModeMeta.scheduleSummary },
                    {
                      label: 'Lodging',
                      value: conductedModeMeta.requiresLodging ? 'Overnight Residential' : 'Non-Residential',
                    },
                    { label: 'Weekend', value: weekend.title || `${weekendCode} Weekend` },
                  ],
                }}
              >
                {conductedModeMeta.badgeLabel}
              </EntityTagButton>
              <EntityTagButton
                variant="yellow"
                target={{
                  kind: 'info',
                  title: `${weekendCode} • ${displayStatus}`,
                  category: 'Weekend Lifecycle Status',
                  accentStrip: 'yellow',
                  summary: `Current Weekend status is ${displayStatus}. Venue: ${weekend.venueName}.`,
                  facts: [
                    { label: 'Dates', value: `${weekend.startDate} to ${weekend.endDate}` },
                    { label: 'Roster Entries', value: `${rosterForWeekend.length}` },
                  ],
                }}
              >
                Status: {displayStatus}
              </EntityTagButton>
              {weekend.format && (
                <EntityTagButton
                  variant="slate"
                  target={{
                    kind: 'info',
                    title: `${weekend.format} Format`,
                    category: 'Weekend Structure',
                    accentStrip: 'teal',
                    summary: conductedModeMeta.scheduleSummary,
                  }}
                >
                  {weekend.format}
                </EntityTagButton>
              )}
            </div>
            <h2 className="font-heading text-lg font-semibold text-[#53565A]">
              {weekend.title || `${weekendCode} Weekend`}
            </h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-[#CB333B]" />
                {weekend.startDate}
                {weekend.endDate && weekend.endDate !== weekend.startDate
                  ? ` to ${weekend.endDate}`
                  : ''}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#00A3AD]" />
                <strong>{weekend.venueName}</strong>
                {weekend.venueAddress ? ` — ${weekend.venueAddress}` : ''}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <ChangeHistoryButton
              entryId={weekend.id}
              entryLabel={weekendCode}
              className="h-8 border border-[#00A3AD]/35 bg-[#00A3AD]/10 text-[#007a82] hover:bg-[#00A3AD]/20"
            />
            {canEdit && !isEditing && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    populateForm(weekend);
                    setIsEditing(true);
                  }}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#53565A] hover:border-[#CB333B]/40"
                >
                  <Edit3 className="h-3.5 w-3.5 text-[#CB333B]" />
                  Edit Weekend
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        `Delete ${weekendCode} (${weekend.venueName})? This removes the Weekend and its roster assignments.`
                      )
                    ) {
                      deleteManagedWeekend(weekend.id);
                      onClose();
                    }
                  }}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-red-50/70 px-2.5 text-xs font-semibold text-[#CB333B] hover:bg-[#CB333B] hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Weekend details"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!isEditing ? (
          <div className="space-y-5 p-5 text-xs">
            {/* Presenting Team & Priest (Read-only) */}
            <div>
              <p className="mb-2 font-semibold text-[#53565A] flex items-center gap-1.5">
                <Users className="h-4 w-4 text-[#CB333B]" />
                Presenting Team &amp; Priest
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {presentingTeamSummary.map((slot) => (
                  <div
                    key={slot.key}
                    className="rounded-xl border border-slate-200 bg-[#FAFAF8] px-3.5 py-2.5"
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      {slot.label}
                    </p>
                    <div className="mt-1.5">
                      {slot.name ? (
                        <EntityTagButton
                          variant={slot.key === 'presenting_priest' ? 'teal' : 'default'}
                          size="sm"
                          showChevron
                          target={{
                            kind: 'profile',
                            displayName: slot.name,
                            fallbackSubtitle: `${slot.label} • ${weekendCode}`,
                          }}
                        >
                          {slot.name}
                        </EntityTagButton>
                      ) : (
                        <span className="text-xs italic text-slate-400">Not yet assigned</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Weekend Roster (Read-only) */}
            <div>
              <p className="mb-2 font-semibold text-[#53565A] flex items-center gap-1.5">
                <Users className="h-4 w-4 text-[#00A3AD]" />
                Weekend Roster ({rosterForWeekend.length})
              </p>
              {rosterForWeekend.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-500">
                  No Couples or Priests listed in the roster for {weekendCode} yet.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                        <th className="py-2 px-3">Participant</th>
                        <th className="py-2 px-3">Type</th>
                        <th className="py-2 px-3">Role</th>
                        <th className="py-2 px-3">Attendance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rosterForWeekend.map((entry) => (
                        <tr key={entry.rosterId} className="hover:bg-slate-50/70">
                          <td className="py-2 px-3">
                            <EntityTagButton
                              variant={entry.participantType === 'Priest' ? 'teal' : 'default'}
                              showChevron
                              target={{
                                kind: 'profile',
                                profileId: entry.participantId,
                                displayName: entry.participantName,
                                fallbackSubtitle: `${entry.role} • ${weekendCode}`,
                              }}
                            >
                              {entry.participantName}
                            </EntityTagButton>
                          </td>
                          <td className="py-2 px-3">
                            <EntityTagButton
                              variant={entry.participantType === 'Priest' ? 'teal' : 'slate'}
                              target={{
                                kind: 'profile',
                                profileId: entry.participantId,
                                displayName: entry.participantName,
                                fallbackSubtitle: `${entry.participantType} • ${entry.role}`,
                              }}
                            >
                              {entry.participantType}
                            </EntityTagButton>
                          </td>
                          <td className="py-2 px-3 font-medium text-slate-700">{entry.role}</td>
                          <td className="py-2 px-3">
                            <EntityTagButton
                              variant={entry.attendanceStatus === 'Cancelled' ? 'crimson' : 'emerald'}
                              target={{
                                kind: 'info',
                                title: `${entry.participantName} — ${entry.attendanceStatus}`,
                                category: 'Roster Assignment',
                                accentStrip: 'teal',
                                summary: `${entry.participantName} is listed as ${entry.role} (${entry.attendanceStatus}) for ${weekendCode}.`,
                                tags: [
                                  {
                                    label: entry.participantName,
                                    variant: 'red',
                                    target: {
                                      kind: 'profile',
                                      profileId: entry.participantId,
                                      displayName: entry.participantName,
                                    },
                                  },
                                ],
                              }}
                            >
                              {entry.attendanceStatus}
                            </EntityTagButton>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {weekend.notes && (
              <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5">
                <p className="font-semibold text-[#53565A] mb-1">Notes</p>
                <p className="text-slate-600 whitespace-pre-wrap">{weekend.notes}</p>
              </div>
            )}

            {/* Weekend Photos */}
            <EventPhotoGallery weekendId={weekend.id} weekendLabel={weekendCode} compact />
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4 p-5 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Weekend Title</label>
              <input
                type="text"
                value={formState.title}
                onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Format *</label>
                <select
                  value={formState.format}
                  onChange={(e) =>
                    setFormState({ ...formState, format: e.target.value as WeekendFormat })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  {WEEKEND_FORMATS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status *</label>
                <select
                  value={formState.sheetStatus}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      sheetStatus: e.target.value as WeekendSheetStatus,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  {WEEKEND_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Start Date *</label>
                <input
                  type="date"
                  value={formState.startDate}
                  onChange={(e) => setFormState({ ...formState, startDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">End Date *</label>
                <input
                  type="date"
                  value={formState.endDate}
                  onChange={(e) => setFormState({ ...formState, endDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Weekend Venue Menu</label>
              <VenueSelect
                value={formState.venueName}
                mode={
                  formState.format === 'Compressed 2-Day'
                    ? 'live_in_2day'
                    : formState.format === 'Non-Live-in'
                    ? 'live_out'
                    : 'live_in_3day'
                }
                onSelectVenue={(venue) => {
                  if (venue) {
                    setFormState({
                      ...formState,
                      venueName: venue.name,
                      venueAddress: venue.address,
                    });
                  }
                }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Venue Name *</label>
                <input
                  type="text"
                  value={formState.venueName}
                  onChange={(e) => setFormState({ ...formState, venueName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Venue Address</label>
                <input
                  type="text"
                  value={formState.venueAddress}
                  onChange={(e) => setFormState({ ...formState, venueAddress: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
            </div>

            {/* Presenting Team */}
            <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 space-y-2.5">
              <p className="font-semibold text-[#53565A] text-xs">
                Presenting Team (Couples &amp; Priest)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <RosterNameAutocomplete
                  label="1st Set Presenting Couple"
                  entityFilter="couple"
                  value={formState.set1}
                  placeholder="Type couple name..."
                  onChange={(name, phone) =>
                    setFormState((prev) => ({
                      ...prev,
                      set1: name,
                      set1Phone: phone ?? prev.set1Phone,
                    }))
                  }
                />
                <RosterNameAutocomplete
                  label="2nd Set Presenting Couple"
                  entityFilter="couple"
                  value={formState.set2}
                  placeholder="Type couple name..."
                  onChange={(name, phone) =>
                    setFormState((prev) => ({
                      ...prev,
                      set2: name,
                      set2Phone: phone ?? prev.set2Phone,
                    }))
                  }
                />
                <RosterNameAutocomplete
                  label="3rd Set Presenting Couple (Mentor)"
                  entityFilter="couple"
                  value={formState.set3}
                  placeholder="Type mentor couple name..."
                  onChange={(name, phone) =>
                    setFormState((prev) => ({
                      ...prev,
                      set3: name,
                      set3Phone: phone ?? prev.set3Phone,
                    }))
                  }
                />
                <RosterNameAutocomplete
                  label="Presenting Priest"
                  entityFilter="clergy_religious"
                  value={formState.presentingPriest}
                  placeholder="Type priest name..."
                  onChange={(name, phone) =>
                    setFormState((prev) => ({
                      ...prev,
                      presentingPriest: name,
                      presentingPriestPhone: phone ?? prev.presentingPriestPhone,
                    }))
                  }
                />
              </div>
            </div>

            {/* Roster Editor */}
            <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 space-y-3">
              <p className="font-semibold text-[#53565A] text-xs flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-[#00A3AD]" />
                Edit Weekend Roster ({rosterForWeekend.length})
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-end">
                <div className="sm:col-span-5">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Add Couple or Priest
                  </label>
                  <select
                    value={selectedProfileId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setSelectedProfileId(id);
                      const prof = communityProfiles.find((p) => p.id === id);
                      if (prof?.entityType === 'clergy_religious') setSelectedRole('Team Priest');
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  >
                    <option value="">Select couple or priest...</option>
                    {communityProfiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.displayName} (
                        {p.entityType === 'clergy_religious' ? 'Priest/Religious' : 'Couple'})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className="block font-semibold text-slate-700 mb-1">Role</label>
                  <select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value as WeekendRosterRole)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  >
                    {ROSTER_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Attendance</label>
                  <select
                    value={selectedAttendance}
                    onChange={(e) =>
                      setSelectedAttendance(e.target.value as WeekendRosterAttendance)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  >
                    {ATTENDANCE_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="button"
                    onClick={handleAssignMember}
                    disabled={!selectedProfileId}
                    className="w-full inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#00A3AD] hover:bg-[#00868f] disabled:opacity-50 px-2.5 py-2 text-xs font-semibold text-white"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>
              </div>

              {rosterForWeekend.length > 0 && (
                <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                      <tr>
                        <th className="py-1.5 px-2.5">Participant</th>
                        <th className="py-1.5 px-2.5">Role</th>
                        <th className="py-1.5 px-2.5">Attendance</th>
                        <th className="py-1.5 px-2.5 text-right">Remove</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rosterForWeekend.map((entry) => (
                        <tr key={entry.rosterId} className="hover:bg-slate-50/70">
                          <td className="py-1.5 px-2.5 font-semibold text-slate-900">
                            {entry.participantName}
                          </td>
                          <td className="py-1.5 px-2.5">
                            <select
                              value={entry.role}
                              onChange={(e) =>
                                updateWeekendRosterMember(entry.rosterId, {
                                  role: e.target.value as WeekendRosterRole,
                                })
                              }
                              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px]"
                            >
                              {ROSTER_ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-1.5 px-2.5">
                            <select
                              value={entry.attendanceStatus}
                              onChange={(e) =>
                                updateWeekendRosterMember(entry.rosterId, {
                                  attendanceStatus: e.target.value as WeekendRosterAttendance,
                                })
                              }
                              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px]"
                            >
                              {ATTENDANCE_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-1.5 px-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => removeWeekendRosterMember(entry.rosterId)}
                              className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-[#CB333B]"
                              title="Remove from Weekend roster"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Notes</label>
              <textarea
                rows={2}
                value={formState.notes}
                onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#CB333B] hover:bg-[#a82830] px-4 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Save &amp; Log Audit
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
