'use client';

import { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  MapPin,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { SALUBONG_TRADITIONS } from '@/data/prayerVigilGuide';
import { formatWeekendName } from '@/lib/utils';
import type { SalubongRsvpRecord, WeekendBatch } from '@/types/communio';

interface SalubongRsvpModalProps {
  open: boolean;
  weekend: WeekendBatch;
  rsvp: SalubongRsvpRecord | null;
  displayName: string;
  isPrayerCouple: boolean;
  totalAttendingFamilies: number;
  onClose: () => void;
  onUpdateRsvp: (attending: boolean, headcount: number) => Promise<void> | void;
}

export function SalubongRsvpModal({
  open,
  weekend,
  rsvp,
  displayName,
  isPrayerCouple,
  totalAttendingFamilies,
  onClose,
  onUpdateRsvp,
}: SalubongRsvpModalProps) {
  const [headcount, setHeadcount] = useState(rsvp?.headcount ?? 2);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const isGoing = Boolean(rsvp?.attending);
  const weekendName = formatWeekendName(weekend.startDate);

  const handleSaveHeadcount = async (nextCount: number) => {
    setHeadcount(nextCount);
    if (!isGoing) return;
    setSaving(true);
    try {
      await onUpdateRsvp(true, nextCount);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAttendance = async () => {
    setSaving(true);
    try {
      await onUpdateRsvp(!isGoing, headcount);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 sm:p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="salubong-rsvp-modal-title"
      onClick={onClose}
    >
      <div
        className="relative flex w-full max-w-xl max-h-[90vh] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Top-Right Close Button */}
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 bg-white px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#CB333B]">
              {weekendName} Weekend · Batch #{weekend.batchNumber}
            </p>
            <h2
              id="salubong-rsvp-modal-title"
              className="mt-0.5 font-heading text-lg font-medium lowercase text-[#53565A] sm:text-xl"
            >
              sunday salubong &amp; closing mass
            </h2>
            <p className="mt-0.5 text-xs text-[#53565A]/75">
              Welcoming our newest encountered couples, priests, and religious home in joy.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Sunday Salubong modal"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-[#FAFAF8] text-[#53565A] transition-colors hover:border-[#CB333B] hover:text-[#CB333B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-5 text-xs text-[#53565A]">
          {/* Confirmation Status Banner */}
          <div
            className={`rounded-xl border p-4 space-y-3 ${
              isGoing
                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                : 'border-gray-200 bg-[#FAFAF8] text-[#53565A]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 font-heading text-sm font-semibold">
                {isGoing ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    We&apos;ll see you at Sunday Salubong, {displayName}!
                  </>
                ) : (
                  <>
                    <Flame className="h-4 w-4 text-[#F0B323]" />
                    Will you join us for Sunday Salubong?
                  </>
                )}
              </p>
              {isPrayerCouple && (
                <span className="text-[11px] font-semibold text-[#CB333B]">
                  1:1 Prayer Couple · Pillar 1 Cross-Check Ready
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
              <div className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                <div>
                  <p className="font-semibold">Sunday, {weekend.endDate}</p>
                  <p className="text-[11px] opacity-80">
                    1:30 PM Pre-Salubong Enrichment · 3:30 PM Grand Salubong
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                <div>
                  <p className="font-semibold">{weekend.venueName}</p>
                  <p className="text-[11px] opacity-80">
                    {weekend.venueAddress || 'Diocese of Parañaque Retreat Venue'}
                  </p>
                </div>
              </div>
            </div>

            {/* Headcount Selector */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/5 pt-3">
              <div className="flex items-center gap-2">
                <Users className="h-3.5 w-3.5 text-[#00A3AD]" />
                <span className="font-medium">Party size:</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4].map((n) => (
                    <button
                      key={n}
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSaveHeadcount(n)}
                      className={`h-8 w-8 cursor-pointer rounded-md border text-xs font-semibold tabular-nums transition-colors ${
                        headcount === n
                          ? 'border-[#CB333B] bg-[#CB333B] text-white'
                          : 'border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/40'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <span className="text-[11px] opacity-75 tabular-nums">
                {totalAttendingFamilies}{' '}
                {totalAttendingFamilies === 1 ? 'family' : 'families'} welcoming so far
              </span>
            </div>
          </div>

          {/* Warm Reminder of Salubong Traditions */}
          <div className="space-y-2.5">
            <h3 className="flex items-center gap-1.5 font-heading text-sm font-medium lowercase text-[#53565A]">
              <Clock className="h-4 w-4 text-[#F0B323]" />
              our sunday salubong traditions
            </h3>
            <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
              {SALUBONG_TRADITIONS.map((item) => (
                <div key={item.title} className="px-4 py-3 space-y-0.5">
                  <p className="font-semibold text-[#53565A]">{item.title}</p>
                  <p className="text-[11px] leading-relaxed text-[#53565A]/80">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-[#53565A]/70">
            Your RSVP updates Pillar 1&apos;s Salubong headcount and Prayer-Couple Cross-Check Flag,
            plus Pillar 3&apos;s Community Salubong board automatically.
          </p>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 bg-[#FAFAF8] px-5 py-3 sm:px-6">
          <Button
            type="button"
            size="sm"
            variant={isGoing ? 'outline' : 'primary'}
            disabled={saving}
            onClick={() => void handleToggleAttendance()}
          >
            {isGoing ? 'Cancel My RSVP' : "Confirm — I'll Be There"}
          </Button>
          <Button type="button" size="sm" variant="primary" onClick={onClose}>
            <Check className="h-3.5 w-3.5" />
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
