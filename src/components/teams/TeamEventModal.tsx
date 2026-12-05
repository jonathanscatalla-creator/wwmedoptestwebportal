'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, CheckCircle2, Plus, Trash2, Users, X } from 'lucide-react';
import { Button, Input, Select, Textarea } from '@/components/ui/primitives';
import { RosterNameAutocomplete } from '@/components/weekend/RosterNameAutocomplete';
import type { TeamHeartbeatRow } from '@/lib/teams-pillar-sync';
import type { TeamFormationEvent, TeamFormationEventType } from '@/types/communio';

function createFormationEventId(): string {
  return `tfe-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export const EVENT_TYPE_LABELS: Record<TeamFormationEventType, string> = {
  team_meeting: 'Team Community Meeting (10/10 & Emmaus)',
  team_enrichment: 'Daylong Team Enrichment / LCDJ Refresher',
  deeper_sweep: 'Harana / Deeper Sweep',
  workshoppers_workshop: "Workshopper's Workshop",
};

interface TeamEventModalProps {
  open: boolean;
  event: TeamFormationEvent | null;
  activeTeams: TeamHeartbeatRow[];
  canEdit: boolean;
  onClose: () => void;
  onSave: (event: TeamFormationEvent) => Promise<void> | void;
  onDelete?: (eventId: string) => Promise<void> | void;
}

export function TeamEventModal(props: TeamEventModalProps) {
  const { open, onClose } = props;

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Team Formation Event Details"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
      >
        <TeamEventModalBody key={props.event?.id ?? 'new-tfe'} {...props} />
      </div>
    </div>
  );
}

function TeamEventModalBody({
  event,
  activeTeams,
  canEdit,
  onClose,
  onSave,
  onDelete,
}: TeamEventModalProps) {
  const isNew = !event;
  const [eventType, setEventType] = useState<TeamFormationEventType>(
    event?.eventType ?? 'team_meeting'
  );
  const [title, setTitle] = useState(event?.title ?? '');
  const [date, setDate] = useState(event?.date ?? '');
  const [venue, setVenue] = useState(event?.venue ?? '');
  const [theme, setTheme] = useState(event?.theme ?? '');
  const [facilitator, setFacilitator] = useState(event?.facilitator ?? '');
  const [notes, setNotes] = useState(event?.notes ?? '');
  const [attendeeIds, setAttendeeIds] = useState<string[]>(event?.attendeeIds ?? []);
  const [attendeeNames, setAttendeeNames] = useState<string[]>(event?.attendeeNames ?? []);
  const [newAttendeeName, setNewAttendeeName] = useState('');
  const [saving, setSaving] = useState(false);

  const toggleTeamAttendance = (team: TeamHeartbeatRow) => {
    if (!canEdit) return;
    const teamKey = team.profileId || team.id;
    const exists = attendeeIds.includes(teamKey) || attendeeNames.includes(team.displayName);
    if (exists) {
      setAttendeeIds((prev) => prev.filter((id) => id !== teamKey));
      setAttendeeNames((prev) => prev.filter((n) => n !== team.displayName));
    } else {
      setAttendeeIds((prev) => Array.from(new Set([...prev, teamKey])));
      setAttendeeNames((prev) => Array.from(new Set([...prev, team.displayName])));
    }
  };

  const handleAddCustomAttendee = () => {
    const clean = newAttendeeName.trim();
    if (!canEdit || !clean) return;
    if (!attendeeNames.includes(clean)) {
      setAttendeeNames((prev) => [...prev, clean]);
    }
    setNewAttendeeName('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit || !title.trim()) return;
    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const nextEvent: TeamFormationEvent = {
        id: event?.id ?? createFormationEventId(),
        eventType,
        title: title.trim(),
        date,
        venue: venue.trim(),
        theme: theme.trim(),
        facilitator: facilitator.trim(),
        attendeeIds,
        attendeeNames,
        notes: notes.trim(),
        createdAt: event?.createdAt ?? nowIso,
        updatedAt: nowIso,
      };
      await onSave(nextEvent);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-gray-200 bg-[#FAFAF8] px-5 py-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#53565A]/70">
            Keeping Hearts Burning · Team Formation Event &amp; Attendance
          </p>
          <h2 className="mt-0.5 font-heading text-lg font-medium text-[#53565A] truncate">
            {isNew ? 'schedule team formation event' : event.title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/40 hover:text-[#CB333B]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#53565A]">Event Type</label>
            <Select
              value={eventType}
              disabled={!canEdit}
              onChange={(e) => setEventType(e.target.value as TeamFormationEventType)}
            >
              {(Object.keys(EVENT_TYPE_LABELS) as TeamFormationEventType[]).map((k) => (
                <option key={k} value={k}>
                  {EVENT_TYPE_LABELS[k]}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#53565A]">Event Date</label>
            <Input
              type="date"
              disabled={!canEdit}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="sm:col-span-2 space-y-1">
            <label className="text-xs font-semibold text-[#53565A]">Event Title *</label>
            <Input
              required
              disabled={!canEdit}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Diocesan Team Community Meeting — Lenten Emmaus Sharing"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#53565A]">Venue / Parish Hall</label>
            <Input
              disabled={!canEdit}
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g., St. Andrew's Cathedral Pastoral Hall"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#53565A]">Facilitator / Host Team</label>
            <Input
              disabled={!canEdit}
              value={facilitator}
              onChange={(e) => setFacilitator(e.target.value)}
              placeholder="e.g., Pillar 2 Core & ZET"
            />
          </div>

          <div className="sm:col-span-2 space-y-1">
            <label className="text-xs font-semibold text-[#53565A]">
              10/10 / Emmaus Sharing Topic or Formation Theme
            </label>
            <Input
              disabled={!canEdit}
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="e.g., Keeping Our Sacramental Fire Alive through Daily Dialogue"
            />
          </div>
        </div>

        {/* Attendance & RSVP Checklist */}
        <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-[#53565A] flex items-center gap-1.5">
              <Users className="h-4 w-4 text-[#CB333B]" />
              RSVPs &amp; Attendance Log ({attendeeNames.length} Attending)
            </h3>
            <span className="text-[11px] text-[#53565A]/65">
              Updates Team Meeting heartbeat automatically
            </span>
          </div>

          {canEdit && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="flex-1">
                <RosterNameAutocomplete
                  value={newAttendeeName}
                  onChange={setNewAttendeeName}
                  placeholder="Add presenting couple or priest from roster..."
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!newAttendeeName.trim()}
                onClick={handleAddCustomAttendee}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Attendee
              </Button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-48 overflow-y-auto pr-1">
            {activeTeams.slice(0, 16).map((team) => {
              const teamKey = team.profileId || team.id;
              const checked =
                attendeeIds.includes(teamKey) || attendeeNames.includes(team.displayName);
              return (
                <label
                  key={team.id}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs cursor-pointer ${
                    checked
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950 font-medium'
                      : 'border-gray-200 bg-white text-[#53565A]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!canEdit}
                    onChange={() => toggleTeamAttendance(team)}
                    className="h-4 w-4 accent-[#CB333B]"
                  />
                  <span className="truncate">{team.displayName}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-[#53565A]">
            Preparation &amp; Hospitality Notes
          </label>
          <Textarea
            rows={2}
            disabled={!canEdit}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Merienda potluck, liturgy coordination, or special invitations..."
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 pt-4">
          {!isNew && canEdit && onDelete ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={async () => {
                await onDelete(event.id);
                onClose();
              }}
              className="text-[#CB333B] border-red-200 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Event
            </Button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              {canEdit ? 'Cancel' : 'Close'}
            </Button>
            {canEdit && (
              <Button type="submit" variant="primary" size="sm" disabled={saving || !title.trim()}>
                {isNew ? (
                  <CalendarDays className="h-3.5 w-3.5" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                {saving ? 'Saving...' : isNew ? 'Create Event' : 'Save Event'}
              </Button>
            )}
          </div>
        </div>
      </form>
    </>
  );
}
