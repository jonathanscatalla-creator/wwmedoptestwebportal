'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  FileHeart,
  Heart,
  HeartHandshake,
  Mail,
  PhoneCall,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { FIVE_PRAYER_COUPLE_GUIDELINES } from '@/data/prayerVigilGuide';
import { formatWeekendName } from '@/lib/utils';
import type {
  PrayerCoupleLoveLetterMode,
  PrayerCoupleOffer,
  WeekendBatch,
} from '@/types/communio';

interface PrayerCoupleModalProps {
  open: boolean;
  weekend: WeekendBatch;
  existingOffer: PrayerCoupleOffer | null;
  displayName: string;
  isClergyOrReligious: boolean;
  onClose: () => void;
  onCreateOrUpdateOffer: (canAttendSalubong: boolean) => Promise<void> | void;
  onWithdrawOffer: (offerId: string) => Promise<void> | void;
  onSubmitLoveLetter: (
    offerId: string,
    mode: PrayerCoupleLoveLetterMode,
    letterText?: string
  ) => Promise<void> | void;
  onToggleWelcomeCall: (offerId: string, done: boolean) => Promise<void> | void;
}

export function PrayerCoupleModal({
  open,
  weekend,
  existingOffer,
  displayName,
  isClergyOrReligious,
  onClose,
  onCreateOrUpdateOffer,
  onWithdrawOffer,
  onSubmitLoveLetter,
  onToggleWelcomeCall,
}: PrayerCoupleModalProps) {
  const [canAttendSalubong, setCanAttendSalubong] = useState(
    existingOffer?.canAttendSalubong ?? true
  );
  const [letterMode, setLetterMode] = useState<'in_app' | 'handwritten'>(
    existingOffer?.loveLetterMode === 'handwritten' ? 'handwritten' : 'in_app'
  );
  const [letterText, setLetterText] = useState(existingOffer?.loveLetterText ?? '');
  const [saving, setSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const [mountedAtMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const weekendName = formatWeekendName(weekend.startDate);
  const isMatched = Boolean(existingOffer?.matchedCandidateFirstNames?.trim());
  const roleNoun = isClergyOrReligious ? '1:1 Prayer Companion' : '1:1 Prayer Couple';

  const weekendEndDatePassed = (() => {
    const end = new Date(`${weekend.endDate}T17:30:00+08:00`).getTime();
    return Number.isFinite(end) ? mountedAtMs >= end : false;
  })();

  const handleOfferSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedFeedback(null);
    try {
      await onCreateOrUpdateOffer(canAttendSalubong);
      setSavedFeedback(
        'Your loving offer has been shared with Pillar 1 (The Weekend). They will pair you with a Weekend couple or priest soon.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveLoveLetter = async (e: FormEvent) => {
    e.preventDefault();
    if (!existingOffer) return;
    if (letterMode === 'in_app' && !letterText.trim()) return;
    setSaving(true);
    setSavedFeedback(null);
    try {
      await onSubmitLoveLetter(
        existingOffer.id,
        letterMode,
        letterMode === 'in_app' ? letterText.trim() : ''
      );
      setSavedFeedback(
        letterMode === 'in_app'
          ? 'Sunday Love Letter saved securely for Pillar 1 to print and bundle by Friday night.'
          : 'Noted! Pillar 1 knows you will bring a handwritten or printed Sunday Love Letter to the venue.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCall = async () => {
    if (!existingOffer) return;
    setSaving(true);
    try {
      const next = !existingOffer.postWeekendCallDone;
      await onToggleWelcomeCall(existingOffer.id, next);
      setSavedFeedback(
        next
          ? 'Thank you for reaching out! Pillar 3 (Community) now sees that you have welcomed them to the Reunion & Love Circle.'
          : 'Welcome call check-off cleared.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 sm:p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prayer-couple-modal-title"
      onClick={onClose}
    >
      <div
        className="relative flex w-full max-w-2xl max-h-[92vh] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Top-Right Close Button */}
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 bg-white px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#CB333B]">
              {weekendName} Weekend · Batch #{weekend.batchNumber} · {weekend.venueName}
            </p>
            <h2
              id="prayer-couple-modal-title"
              className="mt-0.5 font-heading text-lg font-medium lowercase text-[#53565A] sm:text-xl"
            >
              {isMatched ? 'your 1:1 prayer companion journey' : 'be a 1:1 prayer couple'}
            </h2>
            <p className="mt-0.5 text-xs text-[#53565A]/75">
              Paying forward the gift of your Original Weekend by holding one attending couple or
              priest tenderly in prayer.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Prayer Couple modal"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-[#FAFAF8] text-[#53565A] transition-colors hover:border-[#CB333B] hover:text-[#CB333B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-5 text-xs text-[#53565A]">
          {savedFeedback && (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/75 px-4 py-3 text-emerald-950">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <p className="leading-relaxed">{savedFeedback}</p>
            </div>
          )}

          {/* =============================================================== */}
          {/* CASE A: NOT YET OFFERED (OR OFFERED & WAITING FOR PILLAR 1 MATCH) */}
          {/* =============================================================== */}
          {!isMatched ? (
            <div className="space-y-5">
              {existingOffer ? (
                <div className="rounded-xl border border-[#F0B323]/60 bg-[#FFFDF4] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 font-heading text-sm font-semibold text-[#53565A]">
                      <HeartHandshake className="h-4 w-4 text-[#CB333B]" />
                      Offer Received — Waiting for Pillar 1 Matching
                    </p>
                    <span className="text-[11px] font-semibold text-[#8A6100]">
                      Synced to Pillar 1
                    </span>
                  </div>
                  <p className="leading-relaxed text-[#53565A]/80">
                    Thank you, <strong>{existingOffer.prayerCoupleName}</strong>! Pillar 1 (The
                    Weekend) sees your offer and will lovingly pair you with a candidate couple or
                    priest. Once paired, their first names/nicknames and your Sunday Love Letter
                    box will appear right here.
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0B323]/25 pt-2.5">
                    <span className="text-[11px] text-[#53565A]/75">
                      Sunday Salubong:{' '}
                      <strong>
                        {existingOffer.canAttendSalubong
                          ? 'Yes, planning to attend'
                          : 'Praying from home'}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => void onWithdrawOffer(existingOffer.id)}
                      className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#53565A]/70 hover:text-[#CB333B]"
                    >
                      <Trash2 className="h-3 w-3" />
                      Withdraw offer
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleOfferSubmit} className="space-y-4">
                  <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-2">
                    <p className="font-heading text-sm font-semibold text-[#53565A]">
                      Companioning as {displayName}
                    </p>
                    <p className="leading-relaxed text-[#53565A]/80">
                      Every couple or priest attending a Marriage Encounter Weekend is lifted up by
                      a dedicated 1:1 Prayer Couple who prays for them by name, writes a Sunday
                      Love Letter, and warmly greets them at Sunday Salubong.
                    </p>
                  </div>

                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 transition-colors hover:border-[#CB333B]/40">
                    <input
                      type="checkbox"
                      checked={canAttendSalubong}
                      onChange={(e) => setCanAttendSalubong(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-[#CB333B]"
                    />
                    <span className="space-y-1">
                      <span className="block font-semibold text-[#53565A]">
                        We can also attend Sunday Salubong ({weekend.endDate} · 3:30 PM)
                      </span>
                      <span className="block text-[11px] leading-relaxed text-[#53565A]/75">
                        Recommended by the Weekend General Guidelines so you can pass the lighted
                        vigil candle and personally welcome your matched couple or priest home.
                        Checking this also records your Salubong RSVP automatically.
                      </span>
                    </span>
                  </label>

                  <Button
                    type="submit"
                    variant="primary"
                    disabled={saving}
                    className="w-full min-h-[44px]"
                  >
                    <Heart className="h-4 w-4 text-[#F0B323]" />
                    {saving ? 'Sharing your offer...' : `Offer to Be a ${roleNoun}`}
                  </Button>
                </form>
              )}

              {/* Preview of the 5 Prayer Couple Guidelines */}
              <div className="space-y-2.5 pt-1">
                <h3 className="font-heading text-sm font-medium lowercase text-[#53565A]">
                  the 5 prayer couple guidelines
                </h3>
                <ol className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                  {FIVE_PRAYER_COUPLE_GUIDELINES.map((g) => (
                    <li key={g.number} className="flex items-start gap-3 px-4 py-3">
                      <span className="font-heading text-xs font-bold text-[#CB333B] tabular-nums pt-0.5">
                        0{g.number}.
                      </span>
                      <div className="space-y-0.5">
                        <p className="font-semibold text-[#53565A]">{g.title}</p>
                        <p className="text-[11px] leading-relaxed text-[#53565A]/75">{g.detail}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          ) : (
            /* =============================================================== */
            /* CASE B: MATCHED COMPANION VIEW (RA 10173 FIRST NAMES ONLY)      */
            /* =============================================================== */
            <div className="space-y-5">
              {/* Matched Companion Card (First Names / Nicknames Only) */}
              <div className="rounded-xl border border-[#CB333B]/30 bg-gradient-to-br from-[#FFFDF7] to-[#FFF6F6] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-[#CB333B]">
                    Your Matched Weekend Companions
                  </p>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#007a82]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    RA 10173 First Names Only
                  </span>
                </div>
                <p className="font-heading text-2xl font-semibold text-[#53565A]">
                  {existingOffer?.matchedCandidateFirstNames}
                </p>
                <p className="text-[11px] leading-relaxed text-[#53565A]/75">
                  To protect their privacy under RA 10173, only their first names or nicknames are
                  shown here—phone numbers, emails, and residential addresses are never shared
                  until you meet in joyful fellowship at Sunday Salubong.
                </p>
              </div>

              {/* 5 Prayer Couple Guidelines */}
              <div className="space-y-2">
                <h3 className="font-heading text-sm font-medium lowercase text-[#53565A]">
                  the 5 prayer couple guidelines
                </h3>
                <ol className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                  {FIVE_PRAYER_COUPLE_GUIDELINES.map((g) => (
                    <li key={g.number} className="flex items-start gap-3 px-4 py-2.5">
                      <span className="font-heading text-xs font-bold text-[#CB333B] tabular-nums pt-0.5">
                        0{g.number}.
                      </span>
                      <div className="space-y-0.5">
                        <p className="font-semibold text-[#53565A]">{g.title}</p>
                        <p className="text-[11px] leading-relaxed text-[#53565A]/75">{g.detail}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Sunday Love Letter Submission */}
              <form
                onSubmit={handleSaveLoveLetter}
                className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 font-heading text-sm font-semibold text-[#53565A]">
                    <Mail className="h-4 w-4 text-[#CB333B]" />
                    Sunday Love Letter (Due by Friday Night)
                  </h3>
                  {existingOffer && existingOffer.loveLetterMode !== 'none' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {existingOffer.loveLetterMode === 'in_app'
                        ? 'Submitted In-App'
                        : 'Bringing Handwritten Letter'}
                    </span>
                  )}
                </div>

                {/* Delivery Mode Segmented Selector */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setLetterMode('in_app')}
                    className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      letterMode === 'in_app'
                        ? 'border-[#CB333B] bg-white text-[#CB333B] shadow-xs'
                        : 'border-gray-200 bg-white/60 text-[#53565A]/75 hover:text-[#53565A]'
                    }`}
                  >
                    <FileHeart className="h-3.5 w-3.5" />
                    Write &amp; Submit In-App
                  </button>
                  <button
                    type="button"
                    onClick={() => setLetterMode('handwritten')}
                    className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      letterMode === 'handwritten'
                        ? 'border-[#CB333B] bg-white text-[#CB333B] shadow-xs'
                        : 'border-gray-200 bg-white/60 text-[#53565A]/75 hover:text-[#53565A]'
                    }`}
                  >
                    <HeartHandshake className="h-3.5 w-3.5" />
                    Bringing Handwritten / Printed Letter
                  </button>
                </div>

                {letterMode === 'in_app' ? (
                  <div className="space-y-2">
                    <textarea
                      rows={5}
                      maxLength={5000}
                      value={letterText}
                      onChange={(e) => setLetterText(e.target.value)}
                      placeholder={`Dearest ${existingOffer?.matchedCandidateFirstNames ?? 'friends'}, we have been praying for you by name all week...`}
                      className="w-full rounded-xl border border-gray-200 bg-white p-3.5 text-xs leading-relaxed text-[#53565A] focus:border-[#CB333B] focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#53565A]/70">
                      <span>
                        Readable only by you, Pillar 1, the Weekend Team, and ZET for printing.
                      </span>
                      <span className="tabular-nums">{letterText.length} / 5000</span>
                    </div>
                  </div>
                ) : (
                  <p className="rounded-lg border border-gray-200 bg-white p-3 text-xs leading-relaxed text-[#53565A]/80">
                    Hand your sealed envelope labeled with{' '}
                    <strong>{existingOffer?.matchedCandidateFirstNames}</strong> to Pillar 1 or the
                    Weekend Admin Couple by Friday evening so it is included in Sunday’s Love
                    Letter bundle.
                  </p>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={saving || (letterMode === 'in_app' && !letterText.trim())}
                  className="min-h-[40px]"
                >
                  <Check className="h-3.5 w-3.5" />
                  {letterMode === 'in_app'
                    ? 'Submit Sunday Love Letter'
                    : 'Confirm Handwritten / Printed Letter'}
                </Button>
              </form>

              {/* Post-Weekend Welcome Call Reminder -> Syncs to Pillar 3 */}
              <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="flex items-center gap-1.5 font-heading text-sm font-semibold text-[#53565A]">
                      <PhoneCall className="h-4 w-4 text-[#00A3AD]" />
                      Post-Weekend Welcome Call Reminder
                    </p>
                    <p className="text-[11px] leading-relaxed text-[#53565A]/75">
                      {weekendEndDatePassed
                        ? 'Now that Closing Mass has concluded, reach out to warmly welcome them and invite them to the Weekend Reunion and their nearest Love Circle.'
                        : 'After Sunday Closing Mass, give your matched couple or priest a gentle welcome call to invite them to the Weekend Reunion and a parish Love Circle.'}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={existingOffer?.postWeekendCallDone ? 'emerald' : 'outline'}
                    disabled={saving}
                    onClick={() => void handleToggleCall()}
                    className="min-h-[40px] shrink-0"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {existingOffer?.postWeekendCallDone
                      ? "I've Called to Welcome Them ✓"
                      : "I've Called to Welcome Them"}
                  </Button>
                </div>
                <p className="text-[11px] text-[#53565A]/65">
                  Checking this lets Pillar 3 (Community) know you have personally welcomed them.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-gray-100 bg-[#FAFAF8] px-5 py-3 sm:px-6">
          <p className="text-[11px] text-[#53565A]/75">
            Companioning as <strong className="text-[#53565A]">{displayName}</strong>
          </p>
          <Button type="button" size="sm" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
