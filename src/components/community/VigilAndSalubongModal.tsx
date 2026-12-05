'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  HeartHandshake,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { Button, Input, Select } from '@/components/ui/primitives';
import { formatWeekendName } from '@/lib/utils';
import type {
  PrayerVigilSlot,
  SundayCommunityRsvp,
  WeekendBatch,
} from '@/types/communio';

interface VigilAndSalubongModalProps {
  open: boolean;
  initialTab?: 'vigil' | 'salubong' | 'invite';
  weekend: WeekendBatch;
  vigilSlots: PrayerVigilSlot[];
  salubongRsvps: SundayCommunityRsvp[];
  canEdit: boolean;
  currentMemberName: string;
  onClose: () => void;
  onAssignVigilSlot: (slotId: string, volunteerCouple: string, parishOrCircle: string) => void;
  onAddSalubongRsvp: (rsvp: Omit<SundayCommunityRsvp, 'id' | 'createdAt'>) => void;
  onDeleteSalubongRsvp: (rsvpId: string) => void;
  onSendCommunityInvitation: (message: string) => void;
}

export function VigilAndSalubongModal({
  open,
  initialTab = 'vigil',
  weekend,
  vigilSlots,
  salubongRsvps,
  canEdit,
  currentMemberName,
  onClose,
  onAssignVigilSlot,
  onAddSalubongRsvp,
  onDeleteSalubongRsvp,
  onSendCommunityInvitation,
}: VigilAndSalubongModalProps) {
  const [activeTab, setActiveTab] = useState<'vigil' | 'salubong' | 'invite'>(initialTab);
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [slotCouple, setSlotCouple] = useState('');
  const [slotCircle, setSlotCircle] = useState('');

  // New Salubong RSVP form
  const [rsvpName, setRsvpName] = useState('');
  const [rsvpCircle, setRsvpCircle] = useState('');
  const [rsvpHeadcount, setRsvpHeadcount] = useState(2);
  const [rsvpPrayerCouple, setRsvpPrayerCouple] = useState(false);
  const [rsvpEnrichment, setRsvpEnrichment] = useState(true);

  // Community invitation text
  const weekendName = formatWeekendName(weekend.startDate);
  const openHoursCount = useMemo(
    () => vigilSlots.filter((s) => !s.confirmed).length,
    [vigilSlots]
  );

  const [inviteMessage, setInviteMessage] = useState(
    `Beloved WWME Parañaque Family! Our ${weekendName} Weekend at ${weekend.venueName} is coming up (${weekend.startDate} to ${weekend.endDate}). We warmly invite every couple, priest, and Love Circle to lift our Weekend couples in the 24-Hour Prayer Vigil and join us for Sunday Enrichment & Grand Salubong!`
  );
  const [inviteSent, setInviteSent] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const startEditSlot = (slot: PrayerVigilSlot) => {
    setEditingSlotId(slot.id);
    setSlotCouple(slot.confirmed ? slot.volunteerCouple : currentMemberName);
    setSlotCircle(slot.confirmed ? slot.parishOrCircle : '');
  };

  const handleSaveSlot = (e: FormEvent, slotId: string) => {
    e.preventDefault();
    if (!slotCouple.trim()) return;
    onAssignVigilSlot(
      slotId,
      slotCouple.trim(),
      slotCircle.trim() || 'Diocese of Parañaque'
    );
    setEditingSlotId(null);
  };

  const handleCreateRsvp = (e: FormEvent) => {
    e.preventDefault();
    if (!rsvpName.trim()) return;
    onAddSalubongRsvp({
      weekendId: weekend.id,
      coupleOrMemberName: rsvpName.trim(),
      loveCircleName: rsvpCircle.trim() || undefined,
      isPrayerCouple: rsvpPrayerCouple,
      isSponsorCouple: false,
      attendingEnrichment: rsvpEnrichment,
      attendingSalubong: true,
      headcount: Math.max(1, Number(rsvpHeadcount) || 2),
    });
    setRsvpName('');
    setRsvpCircle('');
    setRsvpHeadcount(2);
    setRsvpPrayerCouple(false);
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDispatchInvite = () => {
    onSendCommunityInvitation(inviteMessage);
    setInviteSent(true);
  };

  const totalSalubongPax = salubongRsvps.reduce((sum, r) => sum + (r.headcount || 2), 0);
  const prayerCoupleRsvps = salubongRsvps.filter((r) => r.isPrayerCouple).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vigil-salubong-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Top-Right Close Button */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-gray-100 bg-white px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
              {weekendName} Weekend · {weekend.venueName}
            </p>
            <h2
              id="vigil-salubong-modal-title"
              className="mt-0.5 font-heading text-lg font-medium lowercase text-[#53565A]"
            >
              salubong &amp; 24-hour prayer vigil
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-[#FAFAF8] text-[#53565A] transition-colors hover:border-[#CB333B] hover:text-[#CB333B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="border-b border-gray-100 bg-[#FAFAF8] px-6 py-2.5">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                {
                  key: 'vigil',
                  label: `24-Hour Prayer Vigil (${openHoursCount} open)`,
                },
                {
                  key: 'salubong',
                  label: `Salubong & Prayer Couples (${salubongRsvps.length} RSVPs)`,
                },
                {
                  key: 'invite',
                  label: 'Invite Community',
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeTab === tab.key
                    ? 'bg-white text-[#CB333B] shadow-xs border border-gray-200'
                    : 'text-[#53565A]/75 hover:text-[#53565A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 text-xs text-[#53565A]">
          {activeTab === 'vigil' && (
            <div className="space-y-3">
              <p className="text-xs text-[#53565A]/80">
                Cover every hour of the Weekend in quiet prayer. Open hours are highlighted in warm
                gold so couples and Love Circles can gently step in.
              </p>

              <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                {vigilSlots.map((slot) => {
                  const isEditing = editingSlotId === slot.id;
                  return (
                    <div
                      key={slot.id}
                      className={`px-4 py-3 ${
                        !slot.confirmed ? 'bg-[#FFFDF7]' : 'bg-white'
                      }`}
                    >
                      {isEditing ? (
                        <form
                          onSubmit={(e) => handleSaveSlot(e, slot.id)}
                          className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                        >
                          <Input
                            required
                            value={slotCouple}
                            onChange={(e) => setSlotCouple(e.target.value)}
                            placeholder="Couple or Prayer Intercessor"
                          />
                          <Input
                            value={slotCircle}
                            onChange={(e) => setSlotCircle(e.target.value)}
                            placeholder="Love Circle or Parish"
                          />
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingSlotId(null)}
                            >
                              Cancel
                            </Button>
                            <Button type="submit" size="sm" variant="teal">
                              <Check className="h-3.5 w-3.5" />
                              Confirm Hour
                            </Button>
                          </div>
                        </form>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-36 shrink-0">
                              <p className="font-semibold text-[#53565A]">{slot.dayLabel}</p>
                              <p className="font-mono text-[11px] text-[#53565A]/70 tabular-nums">
                                {slot.timeSlot}
                              </p>
                            </div>
                            <div className="min-w-0">
                              <p
                                className={`font-semibold truncate ${
                                  slot.confirmed ? 'text-[#53565A]' : 'text-[#9A7000]'
                                }`}
                              >
                                {slot.confirmed
                                  ? slot.volunteerCouple
                                  : 'Open Hour — Waiting for Intercessors'}
                              </p>
                              <p className="text-[11px] text-[#53565A]/70 truncate">
                                {slot.confirmed
                                  ? slot.parishOrCircle
                                  : 'Click to sign up a couple or Love Circle'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {slot.confirmed ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Covered
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A7000]">
                                <Clock className="h-3.5 w-3.5" />
                                Open
                              </span>
                            )}
                            {(canEdit || !slot.confirmed) && (
                              <Button
                                type="button"
                                size="sm"
                                variant={slot.confirmed ? 'outline' : 'primary'}
                                onClick={() => startEditSlot(slot)}
                              >
                                {slot.confirmed ? 'Update' : 'Sign Up'}
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'salubong' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#53565A]/80">
                <span>
                  <strong className="font-heading text-sm text-[#53565A] tabular-nums">
                    {salubongRsvps.length}
                  </strong>{' '}
                  RSVPs ({totalSalubongPax} guests)
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="font-heading text-sm text-[#007a82] tabular-nums">
                    {prayerCoupleRsvps}
                  </strong>{' '}
                  Prayer Couples confirmed for Sunday Salubong
                </span>
              </div>

              <form
                onSubmit={handleCreateRsvp}
                className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3"
              >
                <p className="flex items-center gap-1.5 font-heading text-xs font-semibold text-[#53565A]">
                  <HeartHandshake className="h-4 w-4 text-[#CB333B]" />
                  Add a Salubong &amp; Hospitality RSVP
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <Input
                    required
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder="Couple / Member Name"
                  />
                  <Input
                    value={rsvpCircle}
                    onChange={(e) => setRsvpCircle(e.target.value)}
                    placeholder="Love Circle or Parish"
                  />
                  <Select
                    value={String(rsvpHeadcount)}
                    onChange={(e) => setRsvpHeadcount(Number(e.target.value))}
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'person' : 'people'} attending
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium">
                      <input
                        type="checkbox"
                        checked={rsvpPrayerCouple}
                        onChange={(e) => setRsvpPrayerCouple(e.target.checked)}
                        className="h-4 w-4 rounded border-gray-300 text-[#CB333B]"
                      />
                      Serving as Prayer Couple
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium">
                      <input
                        type="checkbox"
                        checked={rsvpEnrichment}
                        onChange={(e) => setRsvpEnrichment(e.target.checked)}
                        className="h-4 w-4 rounded border-gray-300 text-[#00A3AD]"
                      />
                      Joining 1:30 PM Pre-Salubong Enrichment
                    </label>
                  </div>
                  <Button type="submit" size="sm" variant="primary">
                    <Plus className="h-3.5 w-3.5 text-[#F0B323]" />
                    Confirm RSVP
                  </Button>
                </div>
              </form>

              <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                {salubongRsvps.length === 0 ? (
                  <p className="p-4 text-center text-xs text-[#53565A]/70">
                    No Salubong RSVPs recorded yet for {weekendName}.
                  </p>
                ) : (
                  salubongRsvps.map((rsvp) => (
                    <div
                      key={rsvp.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
                    >
                      <div>
                        <p className="font-semibold text-[#53565A]">
                          {rsvp.coupleOrMemberName}
                        </p>
                        <p className="text-[11px] text-[#53565A]/70">
                          {rsvp.loveCircleName || 'WWME Parañaque'} ·{' '}
                          <span className="tabular-nums">{rsvp.headcount}</span> pax
                          {rsvp.isPrayerCouple ? ' · Prayer Couple' : ''}
                          {rsvp.attendingEnrichment ? ' · Joining Enrichment' : ''}
                        </p>
                      </div>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onDeleteSalubongRsvp(rsvp.id)}
                          aria-label={`Remove RSVP for ${rsvp.coupleOrMemberName}`}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-gray-200 text-[#53565A]/65 hover:border-[#CB333B] hover:text-[#CB333B]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'invite' && (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-[#53565A]/80">
                Send a warm invitation to the Parañaque WWME community so couples and Love Circles
                can take an open Prayer Vigil hour and come together for Sunday Salubong.
              </p>

              <textarea
                rows={5}
                value={inviteMessage}
                onChange={(e) => {
                  setInviteMessage(e.target.value);
                  setInviteSent(false);
                }}
                className="w-full rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 text-xs leading-relaxed text-[#53565A] focus:border-[#CB333B] focus:outline-none"
              />

              {inviteSent && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                  Warm invitation posted to community notifications! You can also copy the message
                  below for Viber, WhatsApp, or email.
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button type="button" size="sm" variant="outline" onClick={handleCopyInvite}>
                  <Copy className="h-3.5 w-3.5" />
                  {copied ? 'Copied for Messenger / Email' : 'Copy Message'}
                </Button>
                <Button type="button" size="sm" variant="primary" onClick={handleDispatchInvite}>
                  <Send className="h-3.5 w-3.5 text-[#F0B323]" />
                  Send Community Invitation
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
