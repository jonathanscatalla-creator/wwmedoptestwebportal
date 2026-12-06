'use client';

import { useEffect, useState } from 'react';
import {
  Car,
  CheckCircle2,
  Home,
  MapPin,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { formatWeekendName } from '@/lib/utils';
import type {
  WeekendBatch,
  WeekendLogisticsOffer,
  WeekendLogisticsOfferType,
  WeekendRideNeed,
} from '@/types/communio';

interface ClearTheWayModalProps {
  open: boolean;
  weekend: WeekendBatch;
  openRideNeeds: WeekendRideNeed[];
  myOffers: WeekendLogisticsOffer[];
  onClose: () => void;
  onSaveOffer: (payload: {
    generalArea: string;
    offerType: WeekendLogisticsOfferType;
    seats: number;
    notes?: string;
  }) => Promise<void> | void;
  onDeleteOffer: (offerId: string) => Promise<void> | void;
}

const AREA_SUGGESTIONS = [
  'BF Homes / Sucat',
  'Better Living / Bicutan',
  'San Antonio / Valley 1',
  'Merville / Moonwalk',
  'Alabang / Muntinlupa',
  'Las Piñas / Zapote',
];

const OFFER_TYPE_LABELS: Record<WeekendLogisticsOfferType, string> = {
  ride_to_venue: 'Ride to Venue (Friday Evening)',
  ride_home: 'Ride Home (Sunday After Salubong)',
  ride_both: 'Round-Trip Ride (Fri & Sun)',
  childcare_homecare: 'Home / Childcare / Elder Support',
};

export function ClearTheWayModal({
  open,
  weekend,
  openRideNeeds,
  myOffers,
  onClose,
  onSaveOffer,
  onDeleteOffer,
}: ClearTheWayModalProps) {
  const [helpMode, setHelpMode] = useState<'ride' | 'homecare'>('ride');
  const [generalArea, setGeneralArea] = useState('');
  const [rideDirection, setRideDirection] = useState<'ride_to_venue' | 'ride_home' | 'ride_both'>(
    'ride_both'
  );
  const [seats, setSeats] = useState(2);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmationText, setConfirmationText] = useState<string | null>(null);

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
  const canSubmit = generalArea.trim().length >= 2 && !saving;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSaving(true);
    try {
      const offerType: WeekendLogisticsOfferType =
        helpMode === 'ride' ? rideDirection : 'childcare_homecare';
      await onSaveOffer({
        generalArea: generalArea.trim(),
        offerType,
        seats: helpMode === 'ride' ? seats : 0,
        notes: notes.trim() || undefined,
      });
      setConfirmationText(
        helpMode === 'ride'
          ? `Thank you for clearing the way! Your ride offer from ${generalArea.trim()} has been flagged to Pillar 1 & Pillar 3.`
          : `Thank you for your generous care! Your home/childcare support offer in ${generalArea.trim()} has been flagged to Pillar 1 & Pillar 3.`
      );
      setGeneralArea('');
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 sm:p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="clear-the-way-title"
      onClick={onClose}
    >
      <div
        className="relative flex w-full max-w-3xl max-h-[92vh] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Top-Right Close Button */}
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 bg-white px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#CB333B]">
              {weekendName} Weekend · Batch #{weekend.batchNumber} · {weekend.venueName}
            </p>
            <h2
              id="clear-the-way-title"
              className="mt-0.5 flex items-center gap-2 font-heading text-lg font-medium lowercase text-[#53565A] sm:text-xl"
            >
              <span aria-hidden="true">🚗</span>
              <span>clear the way — rides, venue logistics &amp; home care</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-200 text-[#53565A] transition-colors hover:border-[#CB333B]/40 hover:bg-[#FFF5F5] hover:text-[#CB333B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-5">
          {/* RA 10173 Privacy Guardrail */}
          <div className="flex items-start gap-2.5 rounded-xl border border-[#007a82]/25 bg-[#F4FAFA] p-3.5 text-xs text-[#53565A]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#007a82]" />
            <p className="leading-relaxed">
              <strong className="font-semibold text-[#53565A]">RA 10173 Privacy Guardrail:</strong>{' '}
              Only general barangay or parish areas are shown below—never residential addresses or
              mobile numbers. Once matched, <strong>Pillar 1 (Weekend)</strong> shares exact pickup
              coordination privately.
            </p>
          </div>

          {/* Open Ride Needs from Pillar 1 */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-heading text-xs font-semibold uppercase tracking-wide text-[#53565A]">
                Open Ride Needs Flagged by Pillar 1 ({openRideNeeds.length})
              </h3>
              <span className="text-[11px] text-[#53565A]/75">
                Tap an area to pre-fill your ride offer
              </span>
            </div>

            {openRideNeeds.length === 0 ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 text-xs text-emerald-900">
                All currently requested Weekend rides are covered! You are still warmly welcome to
                offer a standby ride or home/childcare support below.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {openRideNeeds.map((need) => (
                  <button
                    key={need.id}
                    type="button"
                    onClick={() => {
                      setHelpMode('ride');
                      setGeneralArea(need.generalArea);
                      setRideDirection(need.direction);
                      setSeats(Math.max(2, need.seatsNeeded));
                    }}
                    className="flex cursor-pointer flex-col items-start rounded-xl border border-[#F0B323]/65 bg-[#FFFDF4] p-3.5 text-left transition-colors hover:border-[#CB333B]/50 hover:bg-white"
                  >
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#53565A]">
                      <MapPin className="h-3.5 w-3.5 text-[#CB333B]" />
                      {need.generalArea}
                    </p>
                    <p className="mt-1 text-[11px] text-[#53565A]/80">
                      {OFFER_TYPE_LABELS[need.direction]} · {need.seatsNeeded} seats needed
                    </p>
                    {need.note && (
                      <p className="mt-1 text-[11px] text-[#53565A]/70">{need.note}</p>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {confirmationText && (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/75 p-3.5 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <p>{confirmationText}</p>
            </div>
          )}

          {/* Offer Form */}
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setHelpMode('ride')}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  helpMode === 'ride'
                    ? 'border-[#CB333B] bg-[#CB333B] text-white'
                    : 'border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/40'
                }`}
              >
                <Car className="h-3.5 w-3.5" />
                Offer a Ride to / from Venue
              </button>
              <button
                type="button"
                onClick={() => setHelpMode('homecare')}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  helpMode === 'homecare'
                    ? 'border-[#CB333B] bg-[#CB333B] text-white'
                    : 'border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/40'
                }`}
              >
                <Home className="h-3.5 w-3.5" />
                Offer Home / Childcare / Elder Support
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                General Area / Barangay / Parish <span className="text-[#CB333B]">*</span>
              </label>
              <input
                type="text"
                required
                value={generalArea}
                onChange={(e) => setGeneralArea(e.target.value)}
                placeholder="e.g., BF Homes / Sucat or San Antonio Parish"
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#53565A] focus:border-[#CB333B] focus:outline-none"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {AREA_SUGGESTIONS.map((area) => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => setGeneralArea(area)}
                    className="cursor-pointer rounded-md border border-gray-200 bg-white px-2.5 py-1 text-[11px] text-[#53565A] transition-colors hover:border-[#CB333B]/40 hover:text-[#CB333B]"
                  >
                    {area}
                  </button>
                ))}
              </div>
            </div>

            {helpMode === 'ride' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                    Ride Direction
                  </label>
                  <select
                    value={rideDirection}
                    onChange={(e) =>
                      setRideDirection(
                        e.target.value as 'ride_to_venue' | 'ride_home' | 'ride_both'
                      )
                    }
                    className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#53565A] focus:border-[#CB333B] focus:outline-none"
                  >
                    <option value="ride_both">Round-Trip (Fri Evening &amp; Sun Salubong)</option>
                    <option value="ride_to_venue">To Venue Only (Friday Evening)</option>
                    <option value="ride_home">Home Only (Sunday After Salubong)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                    Available Seats
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 6].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setSeats(n)}
                        className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                          seats === n
                            ? 'border-[#CB333B] bg-[#FFF5F5] text-[#CB333B]'
                            : 'border-gray-200 bg-white text-[#53565A] hover:border-gray-300'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                Helpful Note (optional — please do not put full street addresses)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  helpMode === 'ride'
                    ? 'e.g., Leaving around 5:30 PM Friday via SLEX; happy to carry luggage.'
                    : 'e.g., Available Saturday daytime to watch kids or assist elderly parents near San Antonio.'
                }
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#53565A] focus:border-[#CB333B] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-[#53565A]/75">
                Flags <strong>Pillar 1 (Weekend)</strong> &amp; <strong>Pillar 3 (Community)</strong>.
              </p>
              <Button type="submit" disabled={!canSubmit} className="gap-2">
                {helpMode === 'ride' ? <Car className="h-3.5 w-3.5" /> : <Home className="h-3.5 w-3.5" />}
                {saving
                  ? 'Saving Offer...'
                  : helpMode === 'ride'
                    ? 'Offer This Ride'
                    : 'Offer Home / Childcare Support'}
              </Button>
            </div>
          </form>

          {/* My Active Clear the Way Offers */}
          {myOffers.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-heading text-xs font-semibold uppercase tracking-wide text-[#53565A]">
                Your Clear the Way Offers for This Weekend ({myOffers.length})
              </h3>
              <div className="space-y-2">
                {myOffers.map((offer) => (
                  <div
                    key={offer.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/45 px-4 py-3 text-xs text-[#53565A]"
                  >
                    <div className="space-y-0.5">
                      <p className="font-semibold text-[#53565A]">
                        {OFFER_TYPE_LABELS[offer.offerType]} · {offer.generalArea}
                      </p>
                      <p className="text-[11px] text-[#53565A]/80">
                        {offer.offerType !== 'childcare_homecare' && (
                          <span className="inline-flex items-center gap-1 mr-2">
                            <Users className="h-3 w-3 text-[#007a82]" />
                            {offer.seats} {offer.seats === 1 ? 'seat' : 'seats'}
                          </span>
                        )}
                        {offer.matchedCandidateId
                          ? 'Matched by Pillar 1 ✓'
                          : 'Active · Flagged to Pillar 1 & Pillar 3'}
                      </p>
                      {offer.notes && (
                        <p className="text-[11px] text-[#53565A]/70">{offer.notes}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => void onDeleteOffer(offer.id)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#53565A] hover:border-[#CB333B]/40 hover:text-[#CB333B]"
                    >
                      <Trash2 className="h-3 w-3" />
                      Withdraw
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
