'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  CalendarPlus,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  Plus,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { ChangeHistoryButton } from '@/components/audit/ChangeHistoryDrawer';
import { VenueSelect } from '@/components/weekend/VenueSelect';
import { RosterNameAutocomplete } from '@/components/weekend/RosterNameAutocomplete';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { formatWeekendName } from '@/lib/utils';
import {
  DEFAULT_WEEKEND_VENUE_ADDRESS,
  DEFAULT_WEEKEND_VENUE_NAME,
} from '@/lib/venues';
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

interface WeekendSheetManagerProps {
  weekend: WeekendBatch;
  canEdit: boolean;
}

export function WeekendSheetManager({ weekend, canEdit }: WeekendSheetManagerProps) {
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const weekendRosters = useCommunioStore((s) => s.weekendRosters);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const createManagedWeekend = useCommunioStore((s) => s.createManagedWeekend);
  const updateManagedWeekend = useCommunioStore((s) => s.updateManagedWeekend);
  const deleteManagedWeekend = useCommunioStore((s) => s.deleteManagedWeekend);
  const updateTeamAssignment = useCommunioStore((s) => s.updateTeamAssignment);
  const assignWeekendRosterMember = useCommunioStore((s) => s.assignWeekendRosterMember);
  const updateWeekendRosterMember = useCommunioStore((s) => s.updateWeekendRosterMember);
  const removeWeekendRosterMember = useCommunioStore((s) => s.removeWeekendRosterMember);

  const weekendCode = formatWeekendName(weekend.startDate);
  const rosterForWeekend = useMemo(
    () => weekendRosters.filter((r) => r.weekendId === weekend.id),
    [weekendRosters, weekend.id]
  );

  const getTeamMember = (roleType: 'set_1' | 'set_2' | 'set_3_mentor' | 'presenting_priest') =>
    weekendTeams.find((t) => t.weekendId === weekend.id && t.roleType === roleType);

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [formState, setFormState] = useState({
    title: weekend.title || `${weekendCode} Weekend`,
    format: (weekend.format ?? 'Compressed 2-Day') as WeekendFormat,
    sheetStatus: (weekend.sheetStatus ??
      (weekend.status === 'completed'
        ? 'Completed'
        : weekend.status === 'active'
        ? 'Open'
        : 'Planned')) as WeekendSheetStatus,
    startDate: weekend.startDate,
    endDate: weekend.endDate,
    venueName: weekend.venueName,
    venueAddress: weekend.venueAddress,
    notes: weekend.notes ?? '',
    set1: '',
    set1Phone: '',
    set2: '',
    set2Phone: '',
    set3: '',
    set3Phone: '',
    presentingPriest: '',
    presentingPriestPhone: '',
  });

  // Roster assignment form
  const [selectedProfileId, setSelectedProfileId] = useState('');
  const [selectedRole, setSelectedRole] = useState<WeekendRosterRole>('Team Couple');
  const [selectedAttendance, setSelectedAttendance] =
    useState<WeekendRosterAttendance>('Confirmed');

  const openModal = (mode: 'create' | 'edit') => {
    if (mode === 'create') {
      setFormState({
        title: '',
        format: 'Compressed 2-Day',
        sheetStatus: 'Planned',
        startDate: '2027-10-23',
        endDate: '2027-10-24',
        venueName: DEFAULT_WEEKEND_VENUE_NAME,
        venueAddress: DEFAULT_WEEKEND_VENUE_ADDRESS,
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
    } else {
      const t1 = getTeamMember('set_1');
      const t2 = getTeamMember('set_2');
      const t3 = getTeamMember('set_3_mentor');
      const tp = getTeamMember('presenting_priest');
      setFormState({
        title: weekend.title || `${weekendCode} Weekend`,
        format: (weekend.format ?? 'Compressed 2-Day') as WeekendFormat,
        sheetStatus: (weekend.sheetStatus ??
          (weekend.status === 'completed'
            ? 'Completed'
            : weekend.status === 'active'
            ? 'Open'
            : 'Planned')) as WeekendSheetStatus,
        startDate: weekend.startDate,
        endDate: weekend.endDate,
        venueName: weekend.venueName,
        venueAddress: weekend.venueAddress,
        notes: weekend.notes ?? '',
        set1: t1?.coupleOrPriestName ?? '',
        set1Phone: t1?.contactPhone ?? '',
        set2: t2?.coupleOrPriestName ?? '',
        set2Phone: t2?.contactPhone ?? '',
        set3: t3?.coupleOrPriestName ?? '',
        set3Phone: t3?.contactPhone ?? '',
        presentingPriest: tp?.coupleOrPriestName ?? '',
        presentingPriestPhone: tp?.contactPhone ?? '',
      });
    }
    setModalMode(mode);
  };

  const handleSaveWeekend = (e: FormEvent) => {
    e.preventDefault();
    let targetWeekendId = weekend.id;
    if (modalMode === 'create') {
      targetWeekendId = createManagedWeekend({
        title: formState.title || `${formatWeekendName(formState.startDate)} Weekend`,
        format: formState.format,
        sheetStatus: formState.sheetStatus,
        startDate: formState.startDate,
        endDate: formState.endDate,
        venueName: formState.venueName,
        venueAddress: formState.venueAddress,
        notes: formState.notes,
      });
    } else if (modalMode === 'edit') {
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
    }

    updateTeamAssignment(targetWeekendId, 'set_1', formState.set1, formState.set1Phone);
    updateTeamAssignment(targetWeekendId, 'set_2', formState.set2, formState.set2Phone);
    updateTeamAssignment(targetWeekendId, 'set_3_mentor', formState.set3, formState.set3Phone);
    updateTeamAssignment(
      targetWeekendId,
      'presenting_priest',
      formState.presentingPriest,
      formState.presentingPriestPhone
    );

    setModalMode(null);
  };

  const handleAssignMember = () => {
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

  const presentingTeamSummary = useMemo(() => {
    const slots: Array<{
      key: 'set_1' | 'set_2' | 'set_3_mentor' | 'presenting_priest';
      label: string;
      isPriest?: boolean;
    }> = [
      { key: 'set_1', label: '1st Set Presenting Couple' },
      { key: 'set_2', label: '2nd Set Presenting Couple' },
      { key: 'set_3_mentor', label: '3rd Set Presenting Couple (Mentor)' },
      { key: 'presenting_priest', label: 'Presenting Priest', isPriest: true },
    ];
    return slots.map((slot) => {
      const assigned = weekendTeams.find(
        (t) => t.weekendId === weekend.id && t.roleType === slot.key
      );
      return {
        ...slot,
        name: assigned?.coupleOrPriestName?.trim() || '',
      };
    });
  }, [weekendTeams, weekend.id]);

  const displayStatus =
    weekend.sheetStatus ??
    (weekend.status === 'completed'
      ? 'Completed'
      : weekend.status === 'active'
      ? 'Open'
      : 'Planned');

  const conductedModeMeta = WEEKEND_MODE_META[resolveWeekendMode(weekend)];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-200 bg-gradient-to-r from-[#53565A]/8 via-white to-[#00A3AD]/10 px-5 py-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <EntityTagButton
                variant="emerald"
                icon={<FileSpreadsheet className="h-3 w-3" />}
                target={{
                  kind: 'info',
                  title: 'Google Sheets Synced • Weekends & Weekend_Rosters',
                  category: 'Cloud Sheet Bridge',
                  accentStrip: 'teal',
                  summary: `Roster changes for ${weekendCode} synchronize with the WWME DOP Weekends and Weekend_Rosters tabs and verified change history.`,
                  facts: [
                    { label: 'Weekend', value: weekendCode },
                    { label: 'Roster Count', value: `${rosterForWeekend.length}` },
                  ],
                }}
              >
                Sheets Synced
              </EntityTagButton>
              <EntityTagButton
                variant={conductedModeMeta.isVirtual ? 'teal' : 'red'}
                target={{
                  kind: 'weekend',
                  weekendId: weekend.id,
                  weekendDate: weekend.startDate,
                  batchNumber: weekend.batchNumber,
                }}
              >
                {conductedModeMeta.badgeLabel}
              </EntityTagButton>
              <EntityTagButton
                variant="yellow"
                target={{
                  kind: 'weekend',
                  weekendId: weekend.id,
                  weekendDate: weekend.startDate,
                  batchNumber: weekend.batchNumber,
                }}
              >
                Status: {displayStatus}
              </EntityTagButton>
            </div>
            <h2 className="mt-1.5 font-heading text-base font-semibold text-[#53565A]">
              {weekendCode} — Presenting Team &amp; Weekend Roster
            </h2>
            <p className="text-xs text-slate-500">
              {canEdit
                ? 'Read-only overview of the Presenting Team, Priest, and Roster. Click "Edit Weekend" above to modify team or roster assignments.'
                : 'Read-only overview of the Presenting Team, Priest, and Roster for this Weekend.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <ChangeHistoryButton
              entryId={weekend.id}
              entryLabel={weekendCode}
              className="h-8 border border-[#00A3AD]/35 bg-[#00A3AD]/10 text-[#007a82] hover:bg-[#00A3AD]/20"
            />
            <Link
              href="/audit-log"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#53565A] hover:bg-slate-50 whitespace-nowrap"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#CB333B]" />
              View Change History
            </Link>
            <a
              href="https://docs.google.com/spreadsheets/d/1tC1xQafdNBzkeD7PRVjUK5OjXYob3QVsbBBuv4rfCM8/edit"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 whitespace-nowrap"
            >
              Open Sheet
              <ExternalLink className="h-3 w-3" />
            </a>
            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={() => openModal('edit')}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#53565A] hover:border-[#CB333B]/40 whitespace-nowrap"
                >
                  <Edit3 className="h-3.5 w-3.5 text-[#CB333B]" />
                  Edit Weekend
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        `Delete ${weekendCode} (${weekend.venueName})? This removes the Weekend and its roster assignments and saves immediately.`
                      )
                    ) {
                      deleteManagedWeekend(weekend.id);
                    }
                  }}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-red-50/70 px-3 text-xs font-semibold text-[#CB333B] hover:bg-[#CB333B] hover:text-white whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => openModal('create')}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-[#CB333B] hover:bg-[#a82830] px-3 text-xs font-semibold text-white shadow-xs whitespace-nowrap"
                >
                  <CalendarPlus className="h-3.5 w-3.5 text-[#F0B323]" />
                  New Weekend
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Read-Only Presenting Team, Priest & Roster */}
      <div className="p-5 space-y-5">
        {/* Presenting Teams & Priest (Read-only) */}
        <div>
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#53565A] flex items-center gap-1.5">
              <Users className="h-4 w-4 text-[#CB333B]" />
              Presenting Team &amp; Priest
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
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
                      variant={slot.isPriest ? 'teal' : 'default'}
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

        {/* Roster Table (Read-only) */}
        <div>
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#53565A] flex items-center gap-1.5">
              <Users className="h-4 w-4 text-[#00A3AD]" />
              Weekend Roster ({rosterForWeekend.length})
            </span>
          </div>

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
                            category: 'Weekend Roster Status',
                            accentStrip: 'teal',
                            summary: `${entry.participantName} is recorded as ${entry.role} (${entry.attendanceStatus}) for ${weekendCode}.`,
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
      </div>

      {/* Create / Edit Weekend Modal (Pop-up) */}
      {modalMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
          onClick={() => setModalMode(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4">
              <h3 className="font-heading text-sm font-semibold text-[#53565A]">
                {modalMode === 'create'
                  ? 'Create New Weekend (Synced to Weekends Tab)'
                  : `Edit ${weekendCode} — Details, Presenting Team & Roster`}
              </h3>
              <button aria-label="Close"
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveWeekend} className="space-y-4 p-5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Weekend Title</label>
                <input
                  type="text"
                  value={formState.title}
                  onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  placeholder="e.g., WWME DOP OCT '27 Original Weekend"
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
                <label className="block font-semibold text-slate-700 mb-1">
                  Weekend Venue Menu
                </label>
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

              {/* Presenting Team Assignment */}
              <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 space-y-2.5">
                <div>
                  <p className="font-semibold text-[#53565A] text-xs">
                    Presenting Team (Couples &amp; Priest)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Start typing a name to look up and pick from the Community Roster.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <RosterNameAutocomplete
                    label="1st Set Presenting Couple"
                    entityFilter="couple"
                    value={formState.set1}
                    placeholder="Type couple name (e.g., Dado, Jonathan)..."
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
                    placeholder="Type priest name (e.g., Fr. Edgar, Fr. Ricky)..."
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

              {/* Roster Management (only inside Edit Weekend pop-up) */}
              {modalMode === 'edit' && (
                <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 space-y-3">
                  <div>
                    <p className="font-semibold text-[#53565A] text-xs flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-[#00A3AD]" />
                      Edit Weekend Roster ({rosterForWeekend.length})
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Assign couples or priests from the directory, adjust roles/attendance, or remove entries.
                    </p>
                  </div>

                  {/* Add Roster Member */}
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
                          if (prof?.entityType === 'clergy_religious') {
                            setSelectedRole('Team Priest');
                          }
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

                  {/* Editable Roster List */}
                  {rosterForWeekend.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-slate-300 bg-white p-3 text-center text-[11px] text-slate-500">
                      No roster entries yet. Use the picker above to add couples or priests.
                    </p>
                  ) : (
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
              )}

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
                  onClick={() => setModalMode(null)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#CB333B] hover:bg-[#a82830] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {modalMode === 'create' ? 'Create & Save' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
