'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Coins,
  Compass,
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
import { WeekendFinancialReportModal } from '@/components/weekend/WeekendFinancialReportModal';
import { EventPhotoGallery } from '@/components/photos/EventPhotoGallery';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { getWeekendFinancialPermissions } from '@/lib/weekend-financial-report';
import { SEED_WEEKENDS } from '@/lib/seed-data';
import {
  doesNameMatchProfile,
  formatCoupleName,
  formatTeamRoleLabel,
  formatWeekendName,
} from '@/lib/utils';
import { WEEKEND_MODE_META, resolveWeekendMode } from '@/lib/weekend-modes';
import type {
  TeamRoleType,
  WeekendBatch,
  WeekendFormat,
  WeekendMode,
  WeekendRosterAttendance,
  WeekendRosterRole,
  WeekendSheetStatus,
} from '@/types/communio';

const ALL_TEAM_ROLE_OPTIONS: Array<{ value: TeamRoleType; label: string }> = [
  { value: 'set_1', label: '1st Set Presenting Couple' },
  { value: 'set_2', label: '2nd Set Presenting Couple' },
  { value: 'set_3_mentor', label: '3rd Set Presenting Couple (Mentor)' },
  { value: 'presenting_priest', label: 'Presenting Priest' },
  { value: 'coordinators', label: 'Coordinating Couple' },
  { value: 'bell_ringer', label: 'Bell Ringers' },
  { value: 'sacristan', label: 'Supplies / Sacristan' },
  { value: 'registration_team', label: 'Registration Team' },
];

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
  const activeRole = useCommunioStore((s) => s.activeRole);
  const weekends = useCommunioStore((s) => s.weekends);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const weekendRosters = useCommunioStore((s) => s.weekendRosters);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const updateManagedWeekend = useCommunioStore((s) => s.updateManagedWeekend);
  const updateWeekendModeConfig = useCommunioStore((s) => s.updateWeekendModeConfig);
  const deleteManagedWeekend = useCommunioStore((s) => s.deleteManagedWeekend);
  const updateTeamAssignment = useCommunioStore((s) => s.updateTeamAssignment);
  const reassignTeamAssignment = useCommunioStore((s) => s.reassignTeamAssignment);
  const removeTeamAssignmentById = useCommunioStore((s) => s.removeTeamAssignmentById);
  const assignWeekendRosterMember = useCommunioStore((s) => s.assignWeekendRosterMember);
  const updateWeekendRosterMember = useCommunioStore((s) => s.updateWeekendRosterMember);
  const removeWeekendRosterMember = useCommunioStore((s) => s.removeWeekendRosterMember);

  const financialPerms = getWeekendFinancialPermissions(activeRole);
  const [financialModalOpen, setFinancialModalOpen] = useState(false);

  const weekend: WeekendBatch | null = useMemo(() => {
    if (!weekendId) return null;
    return (
      weekends.find((w) => w.id === weekendId) ??
      SEED_WEEKENDS.find((w) => w.id === weekendId) ??
      null
    );
  }, [weekends, weekendId]);

  const [isEditing, setIsEditing] = useState(false);
  const [selectedProfileId, setSelectedProfileId] = useState('');
  const [selectedRole, setSelectedRole] = useState<WeekendRosterRole>('Team Couple');
  const [selectedAttendance, setSelectedAttendance] =
    useState<WeekendRosterAttendance>('Confirmed');

  // Inline quick-edit states (usable directly in View mode without opening the full Weekend form)
  const [editingTeamSlotKey, setEditingTeamSlotKey] = useState<string | null>(null);
  const [editingTeamAssignmentId, setEditingTeamAssignmentId] = useState<string | null>(null);
  const [inlineTeamRole, setInlineTeamRole] = useState<TeamRoleType>('set_1');
  const [inlineTeamName, setInlineTeamName] = useState('');
  const [inlineTeamPhone, setInlineTeamPhone] = useState('');
  const [addingExtraRole, setAddingExtraRole] = useState(false);
  const [extraRoleType, setExtraRoleType] = useState<TeamRoleType>('coordinators');
  const [extraRoleName, setExtraRoleName] = useState('');
  const [extraRolePhone, setExtraRolePhone] = useState('');

  const [editingRosterId, setEditingRosterId] = useState<string | null>(null);
  const [inlineRosterName, setInlineRosterName] = useState('');
  const [inlineRosterRole, setInlineRosterRole] = useState<WeekendRosterRole>('Team Couple');
  const [inlineRosterAttendance, setInlineRosterAttendance] =
    useState<WeekendRosterAttendance>('Confirmed');
  const [showQuickAddRoster, setShowQuickAddRoster] = useState(false);
  const [quickAddName, setQuickAddName] = useState('');
  const [quickRevisionNotice, setQuickRevisionNotice] = useState<string | null>(null);

  const notifyRevision = (msg: string) => {
    setQuickRevisionNotice(msg);
    setTimeout(() => setQuickRevisionNotice(null), 4000);
  };

  const [formState, setFormState] = useState({
    title: '',
    format: 'Compressed 2-Day' as WeekendFormat,
    conductedMode: 'live_in_2day' as WeekendMode,
    dialogueDuration: '90/90 (Standard)' as '90/90 (Standard)' | '75/75 (Compressed)',
    eveningCurfew: '9:30 PM',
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
    const coreSlots: Array<{ key: TeamRoleType; label: string }> = [
      { key: 'set_1', label: '1st Set Presenting Couple' },
      { key: 'set_2', label: '2nd Set Presenting Couple' },
      { key: 'set_3_mentor', label: '3rd Set Presenting Couple (Mentor)' },
      { key: 'presenting_priest', label: 'Presenting Priest' },
    ];
    const coreKeys = new Set<TeamRoleType>(coreSlots.map((s) => s.key));
    const coreRows = coreSlots.map((slot) => {
      const assigned = weekendTeams.find(
        (t) => t.weekendId === weekend.id && t.roleType === slot.key
      );
      return {
        slotKey: assigned?.id ?? slot.key,
        assignmentId: assigned?.id ?? null,
        roleType: slot.key,
        label: slot.label,
        name: assigned?.coupleOrPriestName?.trim() || '',
        phone: assigned?.contactPhone?.trim() || '',
        isExtra: false,
      };
    });

    const extraRows = weekendTeams
      .filter((t) => t.weekendId === weekend.id && !coreKeys.has(t.roleType))
      .map((t) => ({
        slotKey: t.id,
        assignmentId: t.id,
        roleType: t.roleType,
        label: formatTeamRoleLabel(t.roleType),
        name: t.coupleOrPriestName.trim(),
        phone: t.contactPhone.trim(),
        isExtra: true,
      }));

    return [...coreRows, ...extraRows];
  }, [weekendTeams, weekend]);

  const populateForm = (w: WeekendBatch) => {
    const code = formatWeekendName(w.startDate);
    const getTeam = (roleType: 'set_1' | 'set_2' | 'set_3_mentor' | 'presenting_priest') =>
      weekendTeams.find((t) => t.weekendId === w.id && t.roleType === roleType);
    const t1 = getTeam('set_1');
    const t2 = getTeam('set_2');
    const t3 = getTeam('set_3_mentor');
    const tp = getTeam('presenting_priest');
    const resolvedMode = resolveWeekendMode(w);
    const notesStr = w.notes ?? '';
    const is75 = notesStr.includes('75/75');
    setFormState({
      title: w.title || `${code} Weekend`,
      format: (w.format ?? 'Compressed 2-Day') as WeekendFormat,
      conductedMode: resolvedMode,
      dialogueDuration: is75 ? '75/75 (Compressed)' : '90/90 (Standard)',
      eveningCurfew: resolvedMode === 'live_out' ? '7:30 PM' : '9:30 PM',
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
      notes: notesStr,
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
    if (!weekendId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [weekendId, onClose]);

  const [prevWeekendSyncKey, setPrevWeekendSyncKey] = useState(
    `${weekend?.id ?? ''}|${initialEditMode}|${canEdit}`
  );
  const currentWeekendSyncKey = `${weekend?.id ?? ''}|${initialEditMode}|${canEdit}`;
  if (currentWeekendSyncKey !== prevWeekendSyncKey) {
    setPrevWeekendSyncKey(currentWeekendSyncKey);
    if (weekend) {
      populateForm(weekend);
      setIsEditing(Boolean(canEdit && initialEditMode));
    } else {
      setIsEditing(false);
    }
  }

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
    const scheduleTag = `[Dialogue: ${formState.dialogueDuration} • Curfew: ${formState.eveningCurfew}]`;
    const cleanedNotes = formState.notes
      .replace(/\[Dialogue:[^\]]*\]/g, '')
      .trim();
    const nextNotes = cleanedNotes ? `${cleanedNotes} ${scheduleTag}` : scheduleTag;
    updateManagedWeekend(weekend.id, {
      title: formState.title,
      format: formState.format,
      sheetStatus: formState.sheetStatus,
      startDate: formState.startDate,
      endDate: formState.endDate,
      venueName: formState.venueName,
      venueAddress: formState.venueAddress,
      notes: nextNotes,
    });
    updateWeekendModeConfig(weekend.id, { mode: formState.conductedMode });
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

  const handleSaveInlineTeamSlot = () => {
    if (!canEdit || !weekend) return;
    const trimmed = inlineTeamName.trim();
    if (editingTeamAssignmentId) {
      if (!trimmed) {
        removeTeamAssignmentById(editingTeamAssignmentId);
        notifyRevision(`Cleared ${formatTeamRoleLabel(inlineTeamRole)} on ${weekendCode}.`);
      } else {
        reassignTeamAssignment(editingTeamAssignmentId, {
          weekendId: weekend.id,
          roleType: inlineTeamRole,
          coupleOrPriestName: trimmed,
          contactPhone: inlineTeamPhone,
        });
        notifyRevision(`Updated ${formatTeamRoleLabel(inlineTeamRole)} to ${trimmed}.`);
      }
    } else if (trimmed) {
      updateTeamAssignment(weekend.id, inlineTeamRole, trimmed, inlineTeamPhone);
      notifyRevision(`Assigned ${trimmed} as ${formatTeamRoleLabel(inlineTeamRole)}.`);
    }
    setEditingTeamSlotKey(null);
    setEditingTeamAssignmentId(null);
  };

  const handleAddExtraRole = () => {
    if (!canEdit || !weekend || !extraRoleName.trim()) return;
    updateTeamAssignment(weekend.id, extraRoleType, extraRoleName.trim(), extraRolePhone);
    notifyRevision(`Added ${extraRoleName.trim()} as ${formatTeamRoleLabel(extraRoleType)}.`);
    setExtraRoleName('');
    setExtraRolePhone('');
    setAddingExtraRole(false);
  };

  const handleSaveInlineRosterRow = (rosterId: string, currentType: 'Couple' | 'Priest') => {
    if (!canEdit || !inlineRosterName.trim()) return;
    const trimmed = inlineRosterName.trim();
    const matched = communityProfiles.find((p) => doesNameMatchProfile(trimmed, p));
    const nextType: 'Couple' | 'Priest' =
      inlineRosterRole === 'Team Priest'
        ? 'Priest'
        : matched?.entityType === 'clergy_religious'
        ? 'Priest'
        : matched
        ? 'Couple'
        : currentType;
    updateWeekendRosterMember(rosterId, {
      participantName: matched?.displayName ?? trimmed,
      participantId: matched?.id,
      participantType: nextType,
      role: inlineRosterRole,
      attendanceStatus: inlineRosterAttendance,
    });
    notifyRevision(`Updated roster entry to ${matched?.displayName ?? trimmed} (${inlineRosterRole}).`);
    setEditingRosterId(null);
  };

  const handleQuickAddRosterMember = () => {
    if (!canEdit || !weekend || !quickAddName.trim()) return;
    const trimmed = quickAddName.trim();
    const matched = communityProfiles.find((p) => doesNameMatchProfile(trimmed, p));
    assignWeekendRosterMember({
      weekendId: weekend.id,
      participantType:
        selectedRole === 'Team Priest' || matched?.entityType === 'clergy_religious'
          ? 'Priest'
          : 'Couple',
      participantId: matched?.id ?? `custom-${Date.now()}`,
      participantName: matched?.displayName ?? trimmed,
      role: selectedRole,
      attendanceStatus: selectedAttendance,
    });
    notifyRevision(`Added ${matched?.displayName ?? trimmed} to ${weekendCode} as ${selectedRole}.`);
    setQuickAddName('');
    setShowQuickAddRoster(false);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-[calc(100vw-1.5rem)] max-w-lg sm:max-w-3xl max-h-[90svh] overflow-y-auto overflow-x-clip rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-[#53565A]/8 via-white to-[#00A3AD]/10 pl-4 sm:pl-5 pr-16 py-4">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Weekend details"
            className="absolute right-3 top-3 z-10 inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#CB333B]"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1 space-y-1">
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
                  category: 'Weekend Status',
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
            {financialPerms.canViewReport && !isEditing && (
              <>
                <Link
                  href={`/weekend/${weekend.id}/staging`}
                  onClick={onClose}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#53565A]/30 bg-[#53565A]/10 px-2.5 text-xs font-bold text-[#53565A] hover:bg-[#53565A] hover:text-white transition-colors"
                >
                  <Compass className="h-3.5 w-3.5 text-[#CB333B]" />
                  Weekend Prep
                </Link>
                <button
                  type="button"
                  onClick={() => setFinancialModalOpen(true)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#CB333B]/35 bg-[#CB333B]/10 px-2.5 text-xs font-bold text-[#CB333B] hover:bg-[#CB333B] hover:text-white transition-colors"
                >
                  <Coins className="h-3.5 w-3.5" />
                  Financial Report
                </button>
              </>
            )}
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
          </div>
        </div>

        {/* Body */}
        {!isEditing ? (
          <div className="space-y-5 p-5 text-xs">
            {quickRevisionNotice && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{quickRevisionNotice}</span>
              </div>
            )}

            {/* Presenting Team & Priest (with one-click ZET replace/role revision) */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-[#53565A] flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[#CB333B]" />
                  Presenting Team &amp; Support Roles
                </p>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setAddingExtraRole((v) => !v);
                      setEditingTeamSlotKey(null);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#00A3AD]/40 bg-[#00A3AD]/10 px-2.5 py-1 text-[11px] font-semibold text-[#006b73] hover:bg-[#00A3AD] hover:text-white transition-colors"
                  >
                    <Plus className="h-3 w-3" />
                    {addingExtraRole ? 'Cancel Add' : 'Add Role'}
                  </button>
                )}
              </div>

              {canEdit && addingExtraRole && (
                <div className="rounded-xl border border-[#00A3AD] bg-[#00A3AD]/[0.04] p-3 space-y-2.5">
                  <p className="text-[11px] font-semibold text-[#006b73]">
                    Assign a Team Role on {weekendCode}
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1 text-xs">
                        Role
                      </label>
                      <select
                        value={extraRoleType}
                        onChange={(e) => setExtraRoleType(e.target.value as TeamRoleType)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                      >
                        {ALL_TEAM_ROLE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <RosterNameAutocomplete
                      label="Couple or Priest Name"
                      entityFilter={extraRoleType === 'presenting_priest' ? 'clergy_religious' : 'all'}
                      value={extraRoleName}
                      placeholder="Search roster or type name..."
                      onChange={(name, phone) => {
                        setExtraRoleName(name);
                        if (phone !== undefined) setExtraRolePhone(phone);
                      }}
                    />
                  </div>
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAddingExtraRole(false)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!extraRoleName.trim()}
                      onClick={handleAddExtraRole}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#00A3AD] hover:bg-[#00868f] disabled:opacity-45 px-3 py-1.5 text-[11px] font-semibold text-white"
                    >
                      <Check className="h-3 w-3" />
                      Save Role
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {presentingTeamSummary.map((slot) => {
                  const isSlotEditing = editingTeamSlotKey === slot.slotKey;

                  if (isSlotEditing && canEdit) {
                    return (
                      <div
                        key={slot.slotKey}
                        className="rounded-xl border-2 border-[#00A3AD] bg-white p-3 space-y-2 shadow-sm sm:col-span-2"
                      >
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <div>
                            <label className="block font-semibold text-slate-700 mb-1 text-xs">
                              Role
                            </label>
                            <select
                              value={inlineTeamRole}
                              onChange={(e) => setInlineTeamRole(e.target.value as TeamRoleType)}
                              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                            >
                              {ALL_TEAM_ROLE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <RosterNameAutocomplete
                            label="Replace or Edit Name"
                            entityFilter={
                              inlineTeamRole === 'presenting_priest' ? 'clergy_religious' : 'all'
                            }
                            value={inlineTeamName}
                            placeholder="Search couple or priest, or type corrected name..."
                            onChange={(name, phone) => {
                              setInlineTeamName(name);
                              if (phone !== undefined) setInlineTeamPhone(phone);
                            }}
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          {slot.assignmentId ? (
                            <button
                              type="button"
                              onClick={() => {
                                removeTeamAssignmentById(slot.assignmentId!);
                                notifyRevision(`Removed ${slot.name} from ${slot.label}.`);
                                setEditingTeamSlotKey(null);
                                setEditingTeamAssignmentId(null);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-[#CB333B] hover:bg-[#CB333B] hover:text-white"
                            >
                              <Trash2 className="h-3 w-3" />
                              Remove Assignment
                            </button>
                          ) : (
                            <span />
                          )}
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTeamSlotKey(null);
                                setEditingTeamAssignmentId(null);
                              }}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={handleSaveInlineTeamSlot}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#00A3AD] hover:bg-[#00868f] px-3 py-1 text-[11px] font-semibold text-white"
                            >
                              <Check className="h-3 w-3" />
                              Save
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={slot.slotKey}
                      className="rounded-xl border border-slate-200 bg-[#FAFAF8] px-3.5 py-2.5 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                          {slot.label}
                        </p>
                        <div className="mt-1.5">
                          {slot.name ? (
                            <EntityTagButton
                              variant={slot.roleType === 'presenting_priest' ? 'teal' : 'default'}
                              size="sm"
                              showChevron
                              target={{
                                kind: 'profile',
                                displayName: slot.name,
                                fallbackSubtitle: `${slot.label} • ${weekendCode}`,
                              }}
                            >
                              {formatCoupleName(slot.name)}
                            </EntityTagButton>
                          ) : (
                            <span className="text-xs italic text-slate-400">Not yet assigned</span>
                          )}
                        </div>
                      </div>

                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            setAddingExtraRole(false);
                            setEditingTeamSlotKey(slot.slotKey);
                            setEditingTeamAssignmentId(slot.assignmentId);
                            setInlineTeamRole(slot.roleType);
                            setInlineTeamName(slot.name);
                            setInlineTeamPhone(slot.phone);
                          }}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-[#53565A] hover:border-[#00A3AD] hover:text-[#007a82] transition-colors"
                          title="Replace name or change role"
                        >
                          <Edit3 className="h-3 w-3" />
                          {slot.name ? 'Replace' : 'Assign'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Weekend Roster (with one-click ZET name/role revision & quick add) */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-[#53565A] flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[#00A3AD]" />
                  Weekend Roster ({rosterForWeekend.length})
                </p>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => setShowQuickAddRoster((v) => !v)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#00A3AD]/40 bg-[#00A3AD]/10 px-2.5 py-1 text-[11px] font-semibold text-[#006b73] hover:bg-[#00A3AD] hover:text-white transition-colors"
                  >
                    <UserPlus className="h-3 w-3" />
                    {showQuickAddRoster ? 'Close Add' : 'Add to Roster'}
                  </button>
                )}
              </div>

              {canEdit && showQuickAddRoster && (
                <div className="rounded-xl border border-[#00A3AD] bg-[#00A3AD]/[0.04] p-3 space-y-2.5">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-end">
                    <div className="sm:col-span-5">
                      <RosterNameAutocomplete
                        label="Couple or Priest Name"
                        entityFilter="all"
                        value={quickAddName}
                        placeholder="Search roster or type name..."
                        onChange={(name) => {
                          setQuickAddName(name);
                          const matched = communityProfiles.find((p) =>
                            doesNameMatchProfile(name, p)
                          );
                          if (matched?.entityType === 'clergy_religious') {
                            setSelectedRole('Team Priest');
                          }
                        }}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block font-semibold text-slate-700 mb-1 text-xs">
                        Role
                      </label>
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
                      <label className="block font-semibold text-slate-700 mb-1 text-xs">
                        Attendance
                      </label>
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
                        disabled={!quickAddName.trim()}
                        onClick={handleQuickAddRosterMember}
                        className="w-full inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#00A3AD] hover:bg-[#00868f] disabled:opacity-45 px-2.5 py-2 text-xs font-semibold text-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              )}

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
                        {canEdit && <th className="py-2 px-3 text-right">Revise</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rosterForWeekend.map((entry) => {
                        const isRowEditing = editingRosterId === entry.rosterId;

                        if (isRowEditing && canEdit) {
                          return (
                            <tr key={entry.rosterId} className="bg-[#00A3AD]/[0.05]">
                              <td colSpan={5} className="p-3">
                                <div className="space-y-2">
                                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-end">
                                    <div className="sm:col-span-5">
                                      <RosterNameAutocomplete
                                        label="Replace or Correct Name"
                                        entityFilter="all"
                                        value={inlineRosterName}
                                        placeholder="Search roster or type corrected name..."
                                        onChange={(name) => setInlineRosterName(name)}
                                      />
                                    </div>
                                    <div className="sm:col-span-4">
                                      <label className="block font-semibold text-slate-700 mb-1 text-xs">
                                        Role
                                      </label>
                                      <select
                                        value={inlineRosterRole}
                                        onChange={(e) =>
                                          setInlineRosterRole(e.target.value as WeekendRosterRole)
                                        }
                                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                                      >
                                        {ROSTER_ROLES.map((r) => (
                                          <option key={r} value={r}>
                                            {r}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                    <div className="sm:col-span-3">
                                      <label className="block font-semibold text-slate-700 mb-1 text-xs">
                                        Attendance
                                      </label>
                                      <select
                                        value={inlineRosterAttendance}
                                        onChange={(e) =>
                                          setInlineRosterAttendance(
                                            e.target.value as WeekendRosterAttendance
                                          )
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
                                  </div>
                                  <div className="flex justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setEditingRosterId(null)}
                                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      disabled={!inlineRosterName.trim()}
                                      onClick={() =>
                                        handleSaveInlineRosterRow(
                                          entry.rosterId,
                                          entry.participantType
                                        )
                                      }
                                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#00A3AD] hover:bg-[#00868f] disabled:opacity-45 px-3 py-1 text-[11px] font-semibold text-white"
                                    >
                                      <Check className="h-3 w-3" />
                                      Save Changes
                                    </button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          );
                        }

                        return (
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
                                {formatCoupleName(entry.participantName)}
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
                            {canEdit && (
                              <td className="py-2 px-3 text-right">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingRosterId(entry.rosterId);
                                      setInlineRosterName(entry.participantName);
                                      setInlineRosterRole(entry.role);
                                      setInlineRosterAttendance(entry.attendanceStatus);
                                    }}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-[#53565A] hover:border-[#00A3AD] hover:text-[#007a82]"
                                    title="Replace name or change role"
                                  >
                                    <Edit3 className="h-3 w-3" />
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      removeWeekendRosterMember(entry.rosterId);
                                      notifyRevision(
                                        `Removed ${entry.participantName} from ${weekendCode} roster.`
                                      );
                                    }}
                                    className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-[#CB333B]"
                                    title="Remove from Weekend roster"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })}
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

            {/* Canonical Weekend Mode, Dialogue Duration & Curfew */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-[#FAFAF8] p-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Weekend Mode (Live-In / Live-Out / Virtual)
                </label>
                <select
                  value={formState.conductedMode}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      conductedMode: e.target.value as WeekendMode,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                >
                  {(Object.keys(WEEKEND_MODE_META) as WeekendMode[]).map((m) => (
                    <option key={m} value={m}>
                      {WEEKEND_MODE_META[m].badgeLabel}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Dialogue Duration
                </label>
                <select
                  value={formState.dialogueDuration}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      dialogueDuration: e.target.value as
                        | '90/90 (Standard)'
                        | '75/75 (Compressed)',
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                >
                  <option value="90/90 (Standard)">90/90 (Standard AO2019)</option>
                  <option value="75/75 (Compressed)">75/75 (Compressed Schedule)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Evening Curfew / Send-Off
                </label>
                <input
                  type="text"
                  value={formState.eveningCurfew}
                  onChange={(e) =>
                    setFormState({ ...formState, eveningCurfew: e.target.value })
                  }
                  placeholder="e.g., 9:30 PM"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                />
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
                            <input
                              type="text"
                              aria-label={`Participant name for ${entry.participantName}`}
                              defaultValue={entry.participantName}
                              onBlur={(e) => {
                                const trimmed = e.target.value.trim();
                                if (trimmed && trimmed !== entry.participantName) {
                                  const matched = communityProfiles.find((p) =>
                                    doesNameMatchProfile(trimmed, p)
                                  );
                                  updateWeekendRosterMember(entry.rosterId, {
                                    participantName: matched?.displayName ?? trimmed,
                                    participantId: matched?.id ?? entry.participantId,
                                    participantType:
                                      matched?.entityType === 'clergy_religious'
                                        ? 'Priest'
                                        : matched
                                        ? 'Couple'
                                        : entry.participantType,
                                  });
                                }
                              }}
                              className="w-full min-w-[140px] rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-900 focus:border-[#00A3AD] focus:outline-none"
                            />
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
                Save Changes
              </button>
            </div>
          </form>
        )}
      </div>

      <WeekendFinancialReportModal
        open={financialModalOpen}
        onClose={() => setFinancialModalOpen(false)}
        weekend={weekend}
        initialMode={financialPerms.canAuditFinance ? 'audit' : 'admin'}
      />
    </div>
  );
}
