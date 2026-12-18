'use client';

import { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Link2, MapPin, Users, X } from 'lucide-react';
import { Button, Input, Select } from '@/components/ui/primitives';
import { RosterNameAutocomplete } from '@/components/weekend/RosterNameAutocomplete';
import { VenueSelect } from '@/components/weekend/VenueSelect';
import {
  ALL_WEEKEND_FORMAT_MODES,
  formatModeToWeekendMode,
  isLiveInFormatMode,
  resolveWeekendFormatMode,
} from '@/lib/weekend-pillar-sync';
import { DEFAULT_WEEKEND_VENUE_NAME } from '@/lib/venues';
import { formatWeekendName } from '@/lib/utils';
import type { WeekendBatch, WeekendFormatMode } from '@/types/communio';

export interface WeekendInfoDraft {
  formatMode: WeekendFormatMode;
  startDate: string;
  endDate: string;
  venueName: string;
  venueAddress: string;
  presentingCouple1: string;
  presentingCouple2: string;
  presentingCouple3: string;
  presentingPriest: string;
  adminCouple: string;
  pillar2Synced: boolean;
}

interface WeekendInfoEditModalProps {
  open: boolean;
  weekend: WeekendBatch;
  resolvedTeam: {
    presentingCouple1: string;
    presentingCouple2: string;
    presentingCouple3: string;
    presentingPriest: string;
    adminCouple: string;
    pillar2Synced: boolean;
  };
  canEdit: boolean;
  onClose: () => void;
  onSave: (draft: WeekendInfoDraft) => Promise<void> | void;
}

function WeekendInfoFormBody({
  weekend,
  resolvedTeam,
  canEdit,
  onClose,
  onSave,
}: Omit<WeekendInfoEditModalProps, 'open'>) {
  const [draft, setDraft] = useState<WeekendInfoDraft>(() => ({
    formatMode: resolveWeekendFormatMode(weekend),
    startDate: weekend.startDate || '',
    endDate: weekend.endDate || '',
    venueName: weekend.venueName || '',
    venueAddress: weekend.venueAddress || '',
    presentingCouple1: resolvedTeam.presentingCouple1,
    presentingCouple2: resolvedTeam.presentingCouple2,
    presentingCouple3: resolvedTeam.presentingCouple3,
    presentingPriest: resolvedTeam.presentingPriest,
    adminCouple: resolvedTeam.adminCouple,
    pillar2Synced: resolvedTeam.pillar2Synced,
  }));
  const [saving, setSaving] = useState(false);

  const liveIn = isLiveInFormatMode(draft.formatMode);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    try {
      await onSave({
        ...draft,
        venueName: draft.venueName.trim(),
        venueAddress: draft.venueAddress.trim(),
        presentingCouple1: draft.presentingCouple1.trim(),
        presentingCouple2: draft.presentingCouple2.trim(),
        presentingCouple3: draft.presentingCouple3.trim(),
        presentingPriest: draft.presentingPriest.trim(),
        adminCouple: draft.adminCouple.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* Format & Schedule */}
        <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#53565A]/75">
              <CalendarDays className="h-3.5 w-3.5 text-[#CB333B]" />
              Format, Dates &amp; Venue
            </p>
            <span
              className={`text-[11px] font-semibold ${
                liveIn ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {liveIn
                ? 'Rooming fields active in Attendee Dossier'
                : 'Non-residential mode — Rooming fields hidden'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>Weekend Format Mode</span>
              <Select
                value={draft.formatMode}
                disabled={!canEdit}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    formatMode: e.target.value as WeekendFormatMode,
                  }))
                }
                className="h-9 text-xs bg-white"
              >
                {ALL_WEEKEND_FORMAT_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </Select>
            </label>

            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>Start Date</span>
              <Input
                type="date"
                value={draft.startDate}
                disabled={!canEdit}
                onChange={(e) => setDraft((prev) => ({ ...prev, startDate: e.target.value }))}
                className="h-9 text-xs bg-white tabular-nums"
              />
            </label>

            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>End Date</span>
              <Input
                type="date"
                value={draft.endDate}
                disabled={!canEdit}
                onChange={(e) => setDraft((prev) => ({ ...prev, endDate: e.target.value }))}
                className="h-9 text-xs bg-white tabular-nums"
              />
            </label>
          </div>

          <div className="space-y-1 text-xs font-medium text-[#53565A]">
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#00A3AD]" />
              WWME DOP Retreat House / Venue Preset
            </span>
            <VenueSelect
              value={draft.venueName}
              mode={formatModeToWeekendMode(draft.formatMode)}
              disabled={!canEdit}
              onSelectVenue={(venue) => {
                if (!venue) return;
                setDraft((prev) => ({
                  ...prev,
                  venueName: venue.name,
                  venueAddress: venue.address,
                }));
              }}
              className="h-9 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#00A3AD]" />
                Retreat House / Venue Name
              </span>
              <Input
                value={draft.venueName}
                disabled={!canEdit}
                onChange={(e) => setDraft((prev) => ({ ...prev, venueName: e.target.value }))}
                placeholder={`e.g., ${DEFAULT_WEEKEND_VENUE_NAME}`}
                className="h-9 text-xs bg-white"
              />
            </label>

            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>Venue Location / Address</span>
              <Input
                value={draft.venueAddress}
                disabled={!canEdit}
                onChange={(e) => setDraft((prev) => ({ ...prev, venueAddress: e.target.value }))}
                placeholder="Mag-Asawang Ilat, Tagaytay City, Cavite"
                className="h-9 text-xs bg-white"
              />
            </label>
          </div>
        </div>

        {/* Presenting Teams & Weekend Admin */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#53565A]/75">
              <Users className="h-3.5 w-3.5 text-[#CB333B]" />
              Presenting Teams &amp; Weekend Admin
            </p>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#007a82]">
              <input
                type="checkbox"
                checked={draft.pillar2Synced}
                disabled={!canEdit}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, pillar2Synced: e.target.checked }))
                }
                className="h-3.5 w-3.5 accent-[#00A3AD]"
              />
              <Link2 className="h-3.5 w-3.5" />
              Coordinated with Pillar 2
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>1st Setter Couple</span>
              <RosterNameAutocomplete
                value={draft.presentingCouple1}
                onChange={(val) => setDraft((prev) => ({ ...prev, presentingCouple1: val }))}
                placeholder="Search 1st Setter couple..."
                disabled={!canEdit}
              />
            </div>

            <div className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>2nd Setter Couple</span>
              <RosterNameAutocomplete
                value={draft.presentingCouple2}
                onChange={(val) => setDraft((prev) => ({ ...prev, presentingCouple2: val }))}
                placeholder="Search 2nd Setter couple..."
                disabled={!canEdit}
              />
            </div>

            <div className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>3rd Setter Couple</span>
              <RosterNameAutocomplete
                value={draft.presentingCouple3}
                onChange={(val) => setDraft((prev) => ({ ...prev, presentingCouple3: val }))}
                placeholder="Search 3rd Setter couple..."
                disabled={!canEdit}
              />
            </div>

            <div className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>Presenting Priest</span>
              <RosterNameAutocomplete
                value={draft.presentingPriest}
                onChange={(val) => setDraft((prev) => ({ ...prev, presentingPriest: val }))}
                placeholder="Search Presenting Priest..."
                disabled={!canEdit}
              />
            </div>

            <div className="space-y-1 text-xs font-medium text-[#53565A] sm:col-span-2">
              <span>Weekend Admin Couple</span>
              <RosterNameAutocomplete
                value={draft.adminCouple}
                onChange={(val) => setDraft((prev) => ({ ...prev, adminCouple: val }))}
                placeholder="Search Weekend Admin couple..."
                disabled={!canEdit}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-[#FAFAF8] px-5 py-3.5">
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        {canEdit && (
          <Button type="submit" variant="primary" size="sm" disabled={saving}>
            <CheckCircle2 className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save Weekend Info'}
          </Button>
        )}
      </div>
    </form>
  );
}

export function WeekendInfoEditModal(props: WeekendInfoEditModalProps) {
  const { open, onClose, weekend } = props;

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
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Edit Weekend Info & Presenting Teams"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90svh] w-[calc(100vw-1.5rem)] max-w-lg sm:max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-[#FFFDF7] px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-heading text-base sm:text-lg font-semibold text-[#53565A]">
              Edit Weekend Info &amp; Team Assignments
            </h2>
            <p className="mt-0.5 text-xs text-[#53565A]/75">
              {formatWeekendName(weekend.startDate)} Weekend • Format mode, retreat venue, Presenting Teams &amp; Admin Couple
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-[#CB333B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <WeekendInfoFormBody
          key={`${weekend.id}-${weekend.startDate}-${weekend.venueName}-${weekend.formatMode ?? ''}`}
          weekend={props.weekend}
          resolvedTeam={props.resolvedTeam}
          canEdit={props.canEdit}
          onClose={props.onClose}
          onSave={props.onSave}
        />
      </div>
    </div>
  );
}
