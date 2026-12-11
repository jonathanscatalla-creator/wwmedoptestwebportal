'use client';

import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  EyeOff,
  Heart,
  Lock,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import {
  ReceiptCountPill,
  ReceiptUploaderField,
  SingleModalReceiptViewerPane,
} from '@/components/structure/FinanceReceiptVaultUI';
import { deletePortalPhoto } from '@/lib/photo-client';
import { formatWeekendName } from '@/lib/utils';
import type {
  FinanceReceiptAttachment,
  WeekendBatch,
  WeekendGift,
  WeekendGiftType,
} from '@/types/communio';

interface KeepTheDreamAliveModalProps {
  open: boolean;
  weekend: WeekendBatch;
  myGifts: WeekendGift[];
  donorDisplayName?: string;
  onClose: () => void;
  onCreateGift: (payload: {
    giftType: WeekendGiftType;
    amountOrScope: string;
    estimatedAmountPhp?: number;
    isAnonymous: boolean;
    notes?: string;
    proofAttachment?: FinanceReceiptAttachment;
  }) => Promise<void> | void;
  onDeleteGift?: (giftId: string) => void;
}

const SPONSOR_PRESETS = [
  { label: 'Full Couple Sponsorship', scope: 'Full Couple Sponsorship (₱8,500)', php: 8500 },
  { label: 'Half Couple Sponsorship', scope: 'Half Couple Sponsorship (₱4,250)', php: 4250 },
  { label: 'Priest / Religious Sponsorship', scope: 'Priest / Religious Sponsorship (₱5,000)', php: 5000 },
];

const SUPPORT_PRESETS = [
  { label: 'Weekend Meals & Coffee', scope: 'Meals & Coffee Breaks Support (₱3,500)', php: 3500 },
  { label: 'Venue & Retreat House Care', scope: 'Retreat Venue & Supplies Support (₱5,000)', php: 5000 },
  { label: 'Any Love Offering', scope: 'Love Offering Toward Weekend Expenses', php: 2000 },
];

export function KeepTheDreamAliveModal({
  open,
  weekend,
  myGifts,
  donorDisplayName = 'Encountered Member',
  onClose,
  onCreateGift,
  onDeleteGift,
}: KeepTheDreamAliveModalProps) {
  const [giftType, setGiftType] = useState<WeekendGiftType>('sponsor_couple');
  const [amountOrScope, setAmountOrScope] = useState('Full Couple Sponsorship (₱8,500)');
  const [estimatedAmountPhp, setEstimatedAmountPhp] = useState('8500');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [notes, setNotes] = useState('');
  const [proofAttachments, setProofAttachments] = useState<FinanceReceiptAttachment[]>([]);
  const [privacyNotice, setPrivacyNotice] = useState<string | null>(null);
  const [viewingGiftProof, setViewingGiftProof] = useState<WeekendGift | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    message: string;
    wasAnonymous: boolean;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (viewingGiftProof) {
          setViewingGiftProof(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose, viewingGiftProof]);

  if (!open) return null;

  const weekendName = formatWeekendName(weekend.startDate);
  const presets = giftType === 'sponsor_couple' ? SPONSOR_PRESETS : SUPPORT_PRESETS;
  const canSubmit = amountOrScope.trim().length >= 3 && !saving;

  const handleGiftTypeChange = (nextType: WeekendGiftType) => {
    setGiftType(nextType);
    const defaultPreset =
      nextType === 'sponsor_couple' ? SPONSOR_PRESETS[0] : SUPPORT_PRESETS[0];
    setAmountOrScope(defaultPreset.scope);
    setEstimatedAmountPhp(String(defaultPreset.php));
  };

  /**
   * When toggling Anonymous ↔ Named after already uploading a proof screenshot,
   * immediately remove the file from the previous vault prefix so an anonymous gift
   * can NEVER reside in `named_gifts/*` (and vice versa).
   */
  const handleToggleAnonymous = (checked: boolean) => {
    setIsAnonymous(checked);
    if (proofAttachments.length > 0) {
      const toCleanup = [...proofAttachments];
      setProofAttachments([]);
      setPrivacyNotice(
        checked
          ? 'Privacy mode switched to Strict ZET-Only Anonymous. Please re-attach your screenshot so it is saved in the ZET-only vault.'
          : 'Privacy mode switched to Named Gift. Please re-attach your screenshot if you want to share proof with Finance.'
      );
      for (const att of toCleanup) {
        void deletePortalPhoto(att.path).catch(() => {});
      }
    } else {
      setPrivacyNotice(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSaving(true);
    try {
      const parsedPhp = Number(estimatedAmountPhp.replace(/[^0-9.]/g, ''));
      await onCreateGift({
        giftType,
        amountOrScope: amountOrScope.trim(),
        estimatedAmountPhp: Number.isFinite(parsedPhp) && parsedPhp > 0 ? Math.round(parsedPhp) : undefined,
        isAnonymous,
        notes: notes.trim() || undefined,
        proofAttachment: proofAttachments[0],
      });
      setConfirmation({
        wasAnonymous: isAnonymous,
        message: isAnonymous
          ? 'Thank you for your quiet gift of love. Your pledge and any attached proof screenshot have been routed strictly to the Zone Ecclesial Team (ZET) only—your name and file will never be visible to Pillar 1, Pillar 3, or Pillar 4 (Finance).'
          : 'Thank you for keeping the dream alive! Pillar 4 (Finance) and Pillar 1 (Weekend) have been gently notified to coordinate your gift.',
      });
      setNotes('');
      setProofAttachments([]);
      setPrivacyNotice(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 sm:p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="keep-dream-alive-title"
      onClick={() => {
        setViewingGiftProof(null);
        onClose();
      }}
    >
      <div
        className="relative flex w-full max-w-3xl max-h-[92vh] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Optional Single-Modal ← Back + Top-Right 44×44 Close Button */}
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 bg-white px-5 py-4 sm:px-6">
          <div className="min-w-0">
            {viewingGiftProof ? (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setViewingGiftProof(null)}
                  className="inline-flex min-h-[44px] -ml-2 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[#CB333B] transition-colors hover:bg-[#FFF5F5]"
                >
                  <ArrowLeft className="h-4 w-4 shrink-0" />
                  <span>Back to Gift Form</span>
                </button>
                <h2
                  id="keep-dream-alive-title"
                  className="font-heading text-base font-medium text-[#53565A] sm:text-lg break-words"
                >
                  Proof of Transfer · {viewingGiftProof.amountOrScope}
                </h2>
              </div>
            ) : (
              <>
                <p className="text-xs font-medium text-[#CB333B]">
                  {weekendName} Weekend · {weekend.venueName}
                </p>
                <h2
                  id="keep-dream-alive-title"
                  className="mt-0.5 flex items-center gap-2 font-heading text-lg font-medium lowercase text-[#53565A] sm:text-xl"
                >
                  <span aria-hidden="true">💛</span>
                  <span>keep the dream alive — sponsor or support the weekend</span>
                </h2>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setViewingGiftProof(null);
              onClose();
            }}
            aria-label="Close modal"
            className="flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-200 text-[#53565A] transition-colors hover:border-[#CB333B]/40 hover:bg-[#FFF5F5] hover:text-[#CB333B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Single-Modal Body: Proof Viewer OR Gift Pledge Form */}
        {viewingGiftProof?.proofAttachment ? (
          <div className="flex-1 overflow-y-auto">
            <SingleModalReceiptViewerPane
              attachments={[viewingGiftProof.proofAttachment]}
              canManage={false}
              privacyBadgeText={
                viewingGiftProof.isAnonymous
                  ? 'Strict ZET-Only Anonymous Gift Proof · Hidden from Pillar 4 Finance'
                  : 'Protected Gift Proof · Visible to Donor, Pillar 4 Finance & ZET'
              }
            />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-5">
            <p className="text-sm leading-relaxed text-[#53565A]/85">
              In WWME, no couple, priest, or religious is ever turned away because of finances. Every
              Weekend is a <strong>pre-paid gift of love</strong> made possible by encountered members
              paying forward what we once received.
            </p>

            {confirmation && (
              <div
                className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
                  confirmation.wasAnonymous
                    ? 'border-amber-300 bg-[#FFFDF4] text-[#53565A]'
                    : 'border-emerald-200 bg-emerald-50/75 text-emerald-900'
                }`}
              >
                {confirmation.wasAnonymous ? (
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#D49A14]" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                )}
                <p>{confirmation.message}</p>
              </div>
            )}

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              {/* Gift Type Choice */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleGiftTypeChange('sponsor_couple')}
                  className={`cursor-pointer rounded-xl border p-4 text-left transition-all ${
                    giftType === 'sponsor_couple'
                      ? 'border-[#CB333B] bg-[#FFF7F7]'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <p className="flex items-center gap-2 font-heading text-sm font-semibold text-[#53565A]">
                    <Heart className="h-4 w-4 text-[#CB333B]" />
                    Sponsor a Couple, Priest, or Religious
                  </p>
                  <p className="mt-1 text-xs text-[#53565A]/80">
                    Full or partial &ldquo;pre-paid gift of love&rdquo; toward a candidate&apos;s Weekend.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleGiftTypeChange('support_weekend')}
                  className={`cursor-pointer rounded-xl border p-4 text-left transition-all ${
                    giftType === 'support_weekend'
                      ? 'border-[#CB333B] bg-[#FFF7F7]'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <p className="flex items-center gap-2 font-heading text-sm font-semibold text-[#53565A]">
                    <Sparkles className="h-4 w-4 text-[#D49A14]" />
                    Support the Weekend
                  </p>
                  <p className="mt-1 text-xs text-[#53565A]/80">
                    Help cover retreat house venue, meals, supplies, or presenting team care.
                  </p>
                </button>
              </div>

              {/* Preset Chips */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#53565A]">Quick Gift Options</p>
                <div className="flex flex-wrap gap-2">
                  {presets.map((p) => (
                    <button
                      key={p.scope}
                      type="button"
                      onClick={() => {
                        setAmountOrScope(p.scope);
                        setEstimatedAmountPhp(String(p.php));
                      }}
                      className={`min-h-[44px] sm:min-h-[36px] cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        amountOrScope === p.scope
                          ? 'border-[#CB333B] bg-[#FFF5F5] text-[#CB333B]'
                          : 'border-gray-200 bg-white text-[#53565A] hover:border-gray-300'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scope & Estimated PHP */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                    Gift Description / Scope <span className="text-[#CB333B]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={amountOrScope}
                    onChange={(e) => setAmountOrScope(e.target.value)}
                    placeholder="e.g., Full Couple Sponsorship (₱8,500)"
                    className="min-h-[44px] w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#53565A] focus:border-[#CB333B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                    Est. Amount (₱ PHP)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={500000}
                    step={100}
                    value={estimatedAmountPhp}
                    onChange={(e) => setEstimatedAmountPhp(e.target.value)}
                    placeholder="Optional"
                    className="min-h-[44px] w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#53565A] tabular-nums focus:border-[#CB333B] focus:outline-none"
                  />
                </div>
              </div>

              {/* Prominent Strict ZET-Only Anonymous Gift Toggle */}
              <label
                className={`flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                  isAnonymous
                    ? 'border-[#F0B323] bg-[#FFFDF4]'
                    : 'border-gray-200 bg-[#FAFAF8] hover:border-gray-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => handleToggleAnonymous(e.target.checked)}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[#CB333B]"
                />
                <div className="space-y-1">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-[#53565A]">
                    <EyeOff className="h-4 w-4 text-[#D49A14]" />
                    Keep my gift anonymous
                  </p>
                  {isAnonymous ? (
                    <p className="text-xs leading-relaxed text-[#53565A]/85">
                      <strong className="text-[#A6780D]">Strict ZET-Only Confidentiality:</strong>{' '}
                      Your name, pledge, and any proof-of-transfer screenshot are visible{' '}
                      <strong>only to the Zone Ecclesial Team (ZET)</strong> for private confirmation.
                      Pillar 1, Pillar 3, and Pillar 4 (Finance) will never see your identity or image—once
                      ZET confirms receipt, Finance &amp; Pillar 1 see only an unattributed line item
                      (e.g., <em>&ldquo;Anonymous Gift: 1 Couple Slot Sponsored&rdquo;</em>).
                    </p>
                  ) : (
                    <p className="text-xs leading-relaxed text-[#53565A]/75">
                      Unchecked: Your pledge gently flags <strong>Pillar 4 (Finance)</strong> and{' '}
                      <strong>Pillar 1 (Weekend)</strong> so they can coordinate deposit details and
                      thank you personally. Check this box if you prefer ZET-only anonymity.
                    </p>
                  )}
                </div>
              </label>

              {/* Optional GCash / Bank Transfer Proof Upload (Vault-Isolated by Anonymity) */}
              <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-2">
                {privacyNotice && (
                  <p className="rounded-lg border border-amber-200 bg-[#FFFDF4] px-3 py-2 text-xs text-[#8A6200]">
                    {privacyNotice}
                  </p>
                )}
                <ReceiptUploaderField
                  kind={isAnonymous ? 'anonymous_gift_proof' : 'named_gift_proof'}
                  uploadedByName={donorDisplayName}
                  attachments={proofAttachments}
                  onChange={(next) => {
                    setProofAttachments(next);
                    setPrivacyNotice(null);
                  }}
                  maxFiles={1}
                  label="GCash / Bank Transfer Proof Screenshot (Optional)"
                  helperText={
                    isAnonymous
                      ? 'Stored strictly in the ZET-only private vault (hidden from Pillar 4 Finance and all other pillars).'
                      : 'Optional deposit slip or GCash screenshot to help Pillar 4 Finance confirm your gift smoothly.'
                  }
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                  Private Note (optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={
                    isAnonymous
                      ? 'Only ZET will read this note (e.g., preferred private bank transfer timing).'
                      : 'e.g., In thanksgiving for our 25th wedding anniversary.'
                  }
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#53565A] focus:border-[#CB333B] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="flex items-center gap-1.5 text-[11px] text-[#53565A]/75">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#007a82]" />
                  {isAnonymous
                    ? 'Routes strictly to ZET only (zero Pillar 1/3/4 identity or proof visibility)'
                    : 'Routes to Pillar 4 (Finance) & Pillar 1 (Weekend)'}
                </p>
                <Button type="submit" disabled={!canSubmit} className="gap-2 min-h-[44px]">
                  <Heart className="h-3.5 w-3.5" />
                  {saving
                    ? 'Saving Pledge...'
                    : isAnonymous
                      ? 'Pledge Anonymously to ZET'
                      : 'Pledge Gift of Love'}
                </Button>
              </div>
            </form>

            {/* My Gifts for this Weekend */}
            {myGifts.length > 0 && (
              <div className="space-y-2 border-t border-gray-100 pt-4">
                <h3 className="font-heading text-xs font-semibold uppercase tracking-wide text-[#53565A]">
                  Your Gifts for This Weekend ({myGifts.length})
                </h3>
                <div className="space-y-2">
                  {myGifts.map((gift) => (
                    <div
                      key={gift.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-[#FAFAF8] px-4 py-3 text-xs text-[#53565A]"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-semibold text-[#53565A]">{gift.amountOrScope}</p>
                        <p className="text-[11px] text-[#53565A]/80">
                          {gift.isAnonymous ? (
                            <span className="font-semibold text-[#A6780D]">
                              Anonymous (ZET-Only)
                            </span>
                          ) : (
                            <span>Shared with Pillar 4 Finance &amp; Pillar 1</span>
                          )}
                          <span aria-hidden="true"> · </span>
                          <span
                            className={
                              gift.status === 'confirmed'
                                ? 'font-semibold text-emerald-700'
                                : 'text-[#53565A]/80'
                            }
                          >
                            {gift.status === 'confirmed' ? 'Confirmed ✓' : 'Pledged · Awaiting Confirmation'}
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {gift.proofAttachment && (
                          <ReceiptCountPill
                            count={1}
                            label="View Proof"
                            compact
                            onClick={() => setViewingGiftProof(gift)}
                          />
                        )}
                        {gift.status === 'pledged' && onDeleteGift && (
                          <button
                            type="button"
                            onClick={() => onDeleteGift(gift.id)}
                            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#53565A] hover:border-[#CB333B]/40 hover:text-[#CB333B]"
                          >
                            <Trash2 className="h-3 w-3" />
                            Withdraw
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
