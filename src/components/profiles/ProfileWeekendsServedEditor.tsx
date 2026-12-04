'use client';

import { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Edit3,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import { SEED_WEEKENDS } from '@/lib/seed-data';
import {
  doesNameMatchProfile,
  formatProfileDirectoryName,
  formatTeamRoleLabel,
  formatWeekendName,
} from '@/lib/utils';
import type { CommunityProfile, TeamRoleType, WeekendBatch } from '@/types/communio';

const COUPLE_ROLE_OPTIONS: Array<{ value: TeamRoleType; label: string }> = [
  { value: 'set_1', label: '1st Set Presenting Couple' },
  { value: 'set_2', label: '2nd Set Presenting Couple' },
  { value: 'set_3_mentor', label: '3rd Set Presenting Couple (Mentor)' },
  { value: 'coordinators', label: 'Coordinating Couple' },
  { value: 'bell_ringer', label: 'Bell Ringers' },
  { value: 'sacristan', label: 'Supplies / Sacristan' },
  { value: 'registration_team', label: 'Registration Team' },
];

const CLERGY_ROLE_OPTIONS: Array<{ value: TeamRoleType; label: string }> = [
  { value: 'presenting_priest', label: 'Presenting Priest' },
  { value: 'coordinators', label: 'Coordinating Priest / Team' },
  { value: 'sacristan', label: 'Liturgy / Sacristan Support' },
];

interface ProfileWeekendsServedEditorProps {
  profile: CommunityProfile;
  /** Optional phone override when editing unsaved form inputs */
  phoneOverride?: string;
  /** Optional callback whenever a Weekend is added/updated */
  onChanged?: () => void;
  compact?: boolean;
}

export function ProfileWeekendsServedEditor({
  profile,
  phoneOverride,
  onChanged,
  compact = false,
}: ProfileWeekendsServedEditorProps) {
  const storeWeekends = useCommunioStore((s) => s.weekends);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const updateTeamAssignment = useCommunioStore((s) => s.updateTeamAssignment);
  const reassignTeamAssignment = useCommunioStore((s) => s.reassignTeamAssignment);
  const removeTeamAssignmentById = useCommunioStore((s) => s.removeTeamAssignmentById);

  const isClergy = profile.entityType === 'clergy_religious';
  const roleOptions = isClergy ? CLERGY_ROLE_OPTIONS : COUPLE_ROLE_OPTIONS;
  const canonicalName = formatProfileDirectoryName(profile);
  const contactPhone =
    phoneOverride ??
    (isClergy
      ? profile.clergyPhone ?? ''
      : profile.husbandPhone || profile.wifePhone || '');

  const allWeekends = useMemo<WeekendBatch[]>(() => {
    const map = new Map(storeWeekends.map((w) => [w.id, w]));
    for (const sw of SEED_WEEKENDS) {
      if (!map.has(sw.id)) map.set(sw.id, sw);
    }
    return Array.from(map.values()).sort((a, b) =>
      (b.startDate || '').localeCompare(a.startDate || '')
    );
  }, [storeWeekends]);

  const servedAssignments = useMemo(() => {
    return weekendTeams
      .filter((t) => doesNameMatchProfile(t.coupleOrPriestName, profile))
      .sort((a, b) => {
        const wa = allWeekends.find((w) => w.id === a.weekendId)?.startDate ?? '';
        const wb = allWeekends.find((w) => w.id === b.weekendId)?.startDate ?? '';
        return wb.localeCompare(wa);
      });
  }, [weekendTeams, profile, allWeekends]);

  const [newWeekendId, setNewWeekendId] = useState('');
  const [newRoleType, setNewRoleType] = useState<TeamRoleType>(
    isClergy ? 'presenting_priest' : 'set_1'
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editWeekendId, setEditWeekendId] = useState('');
  const [editRoleType, setEditRoleType] = useState<TeamRoleType>(
    isClergy ? 'presenting_priest' : 'set_1'
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleAdd = () => {
    if (!newWeekendId) return;
    const role: TeamRoleType = newRoleType || (isClergy ? 'presenting_priest' : 'set_1');
    const wk = allWeekends.find((w) => w.id === newWeekendId);
    updateTeamAssignment(newWeekendId, role, profile.displayName, contactPhone);
    setNewWeekendId('');
    onChanged?.();
    showNotice(
      `Added ${canonicalName} to ${wk ? formatWeekendName(wk.startDate) : newWeekendId} as ${formatTeamRoleLabel(role)}.`
    );
  };

  const startEdit = (assignmentId: string, weekendId: string, roleType: TeamRoleType) => {
    setEditingId(assignmentId);
    setEditWeekendId(weekendId);
    setEditRoleType(roleType);
  };

  const saveEdit = (assignmentId: string) => {
    if (!editWeekendId) return;
    const wk = allWeekends.find((w) => w.id === editWeekendId);
    reassignTeamAssignment(assignmentId, {
      weekendId: editWeekendId,
      roleType: editRoleType,
      coupleOrPriestName: profile.displayName,
      contactPhone,
    });
    setEditingId(null);
    onChanged?.();
    showNotice(
      `Updated assignment to ${wk ? formatWeekendName(wk.startDate) : editWeekendId} • ${formatTeamRoleLabel(editRoleType)}.`
    );
  };

  const handleRemove = (assignmentId: string, weekendId: string) => {
    const wk = allWeekends.find((w) => w.id === weekendId);
    removeTeamAssignmentById(assignmentId);
    if (editingId === assignmentId) setEditingId(null);
    onChanged?.();
    showNotice(
      `Removed ${canonicalName} from ${wk ? formatWeekendName(wk.startDate) : weekendId}.`
    );
  };

  return (
    <div
      className={`rounded-xl border border-[#00A3AD]/30 bg-[#00A3AD]/[0.04] space-y-3 ${
        compact ? 'p-3' : 'p-3.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-heading text-xs font-semibold text-[#006b73]">
            Weekends Served ({servedAssignments.length})
          </p>
          <p className="text-[11px] text-[#53565A]/75">
            Add, revise the Weekend or role, or remove an entry. Changes sync live with each Weekend&apos;s Presenting Team &amp; Roster.
          </p>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-800">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Existing Weekends Served List */}
      {servedAssignments.length === 0 ? (
        <p className="rounded-lg border border-dashed border-[#00A3AD]/30 bg-white/70 px-3 py-2.5 text-[11px] text-[#53565A]/70">
          No Weekends served recorded yet for {canonicalName}. Use the selector below to add one.
        </p>
      ) : (
        <div className="space-y-1.5">
          {servedAssignments.map((assignment) => {
            const wk = allWeekends.find((w) => w.id === assignment.weekendId);
            const wkLabel = wk ? formatWeekendName(wk.startDate) : assignment.weekendId;
            const isEditingRow = editingId === assignment.id;

            if (isEditingRow) {
              return (
                <div
                  key={assignment.id}
                  className="rounded-xl border border-[#00A3AD] bg-white p-2.5 space-y-2 shadow-2xs"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <select
                      aria-label="Select Weekend"
                      value={editWeekendId}
                      onChange={(e) => setEditWeekendId(e.target.value)}
                      className="sm:col-span-6 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                    >
                      {allWeekends.map((w) => (
                        <option key={w.id} value={w.id}>
                          {formatWeekendName(w.startDate)} — {w.venueName}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Select Role"
                      value={editRoleType}
                      onChange={(e) => setEditRoleType(e.target.value as TeamRoleType)}
                      className="sm:col-span-6 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                    >
                      {roleOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                      {!roleOptions.some((o) => o.value === editRoleType) && (
                        <option value={editRoleType}>
                          {formatTeamRoleLabel(editRoleType)}
                        </option>
                      )}
                    </select>
                  </div>
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      <X className="h-3 w-3" />
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => saveEdit(assignment.id)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#00A3AD] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#00868f]"
                    >
                      <Check className="h-3 w-3" />
                      Save Revision
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={assignment.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2"
              >
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  <EntityTagButton
                    variant="teal"
                    size="xs"
                    showChevron
                    icon={<Calendar className="h-3 w-3 shrink-0" />}
                    target={{ kind: 'weekend', weekendId: assignment.weekendId, label: wkLabel }}
                  >
                    {wkLabel}
                  </EntityTagButton>
                  <span className="text-[11px] font-semibold text-[#53565A]">
                    {formatTeamRoleLabel(assignment.roleType)}
                  </span>
                  {wk?.venueName && (
                    <span className="text-[11px] text-slate-400 truncate max-w-[160px]">
                      • {wk.venueName}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      startEdit(assignment.id, assignment.weekendId, assignment.roleType)
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-[#53565A] hover:border-[#00A3AD] hover:text-[#007a82] transition-colors"
                    title="Change Weekend or role"
                  >
                    <Edit3 className="h-3 w-3" />
                    Revise
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(assignment.id, assignment.weekendId)}
                    aria-label={`Remove ${wkLabel}`}
                    className="inline-flex cursor-pointer items-center rounded-lg border border-slate-200 bg-white p-1 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-[#CB333B] transition-colors"
                    title="Remove this Weekend served"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add New Weekend Served */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-center pt-1">
        <select
          aria-label="Choose Weekend to add"
          value={newWeekendId}
          onChange={(e) => setNewWeekendId(e.target.value)}
          className="sm:col-span-5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
        >
          <option value="">Add a Weekend served...</option>
          {allWeekends.map((w) => (
            <option key={w.id} value={w.id}>
              {formatWeekendName(w.startDate)} — {w.venueName}
            </option>
          ))}
        </select>
        <select
          aria-label="Choose role served"
          value={newRoleType}
          onChange={(e) => setNewRoleType(e.target.value as TeamRoleType)}
          className="sm:col-span-4 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
        >
          {roleOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={!newWeekendId}
          onClick={handleAdd}
          className="sm:col-span-3 inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#00A3AD] hover:bg-[#00868f] disabled:opacity-45 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Weekend
        </button>
      </div>
    </div>
  );
}
