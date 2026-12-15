'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, Heart, ShieldCheck, X } from 'lucide-react';
import { Button, Input, Textarea } from '@/components/ui/primitives';
import { PhoneInputWithCountryCode } from '@/components/ui/PhoneInputWithCountryCode';
import { useCommunioStore } from '@/store/useCommunioStore';
import { formatWidowedDisplayName } from '@/lib/utils';
import type { CommunityProfile } from '@/types/communio';

interface ReportSpousalPassingModalProps {
  open: boolean;
  onClose: () => void;
  profile: CommunityProfile | null;
  onCompleted?: (formattedName: string) => void;
}

export function ReportSpousalPassingModal({
  open,
  onClose,
  profile,
  onCompleted,
}: ReportSpousalPassingModalProps) {
  const reportSpousalPassing = useCommunioStore((s) => s.reportSpousalPassing);

  const [deceasedPartner, setDeceasedPartner] = useState<'husband' | 'wife'>(
    profile?.deceasedPartner === 'wife' ? 'wife' : 'husband'
  );
  const [dateOfPassing, setDateOfPassing] = useState(profile?.dateOfPassing ?? '');
  const [memorialNotes, setMemorialNotes] = useState(profile?.memorialNotes ?? '');
  const [survivingPhone, setSurvivingPhone] = useState(
    profile?.survivingSpousePhone ||
      (deceasedPartner === 'husband' ? profile?.wifePhone : profile?.husbandPhone) ||
      ''
  );
  const [survivingEmail, setSurvivingEmail] = useState(
    profile?.survivingSpouseEmail ||
      (deceasedPartner === 'husband' ? profile?.wifeEmail : profile?.husbandEmail) ||
      ''
  );
  const [confirmed, setConfirmed] = useState(false);

  if (!open || !profile || profile.entityType !== 'couple') return null;

  const previewName = formatWidowedDisplayName({
    deceasedPartner,
    husbandNickname: profile.husbandNickname,
    husbandFirstName: profile.husbandFirstName,
    husbandLastName: profile.husbandLastName,
    wifeNickname: profile.wifeNickname,
    wifeFirstName: profile.wifeFirstName,
    wifeLastName: profile.wifeLastName,
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = reportSpousalPassing(profile.id, {
      deceasedPartner,
      dateOfPassing: dateOfPassing.trim() || undefined,
      memorialNotes: memorialNotes.trim() || undefined,
      survivingSpousePhone: survivingPhone.trim() || undefined,
      survivingSpouseEmail: survivingEmail.trim() || undefined,
    });
    if (res.ok && res.formattedName) {
      setConfirmed(true);
      onCompleted?.(res.formattedName);
      setTimeout(() => {
        setConfirmed(false);
        onClose();
      }, 1800);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Report Spousal Passing & Memorial Honors"
    >
      <div
        className="relative w-[calc(100vw-1.5rem)] max-w-lg max-h-[90svh] overflow-y-auto overflow-x-clip rounded-2xl border border-[#D8B4FE] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-white flex items-start justify-between gap-3 border-b border-purple-100 bg-[#F3E8FF]/60 px-5 py-4">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#D8B4FE] bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#6B21A8]">
              🕊️ Once Encountered, Always Family
            </span>
            <h2 className="mt-1.5 font-heading text-base font-semibold text-[#53565A]">
              Update Marital Status / Report Spousal Passing
            </h2>
            <p className="text-[11px] text-[#53565A]/80">
              Your single unified conjugal record, original Weekend batch, and community ties remain forever preserved.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#53565A]/70 hover:bg-white hover:text-[#CB333B]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {confirmed ? (
          <div className="p-6 text-center space-y-3">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[#6B21A8]" />
            <h3 className="font-heading text-base font-semibold text-[#53565A]">
              Memorial Honors Recorded
            </h3>
            <p className="text-xs text-[#53565A]/85 leading-relaxed">
              Updated to <strong>{previewName}</strong>. Our ZET Priest and Love Circle Coordinator have been notified for Mass intentions and pastoral accompaniment.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
            {/* Deceased Partner Toggle */}
            <div className="space-y-1.5">
              <label className="block font-semibold text-[#53565A]">
                Deceased Spouse *
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDeceasedPartner('husband');
                    if (profile.wifePhone) setSurvivingPhone(profile.wifePhone);
                    if (profile.wifeEmail) setSurvivingEmail(profile.wifeEmail);
                  }}
                  className={`cursor-pointer rounded-xl border px-3 py-2.5 font-semibold transition-colors ${
                    deceasedPartner === 'husband'
                      ? 'border-[#6B21A8] bg-[#F3E8FF] text-[#6B21A8]'
                      : 'border-gray-200 bg-white text-[#53565A] hover:border-purple-300'
                  }`}
                >
                  Husband is Deceased
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeceasedPartner('wife');
                    if (profile.husbandPhone) setSurvivingPhone(profile.husbandPhone);
                    if (profile.husbandEmail) setSurvivingEmail(profile.husbandEmail);
                  }}
                  className={`cursor-pointer rounded-xl border px-3 py-2.5 font-semibold transition-colors ${
                    deceasedPartner === 'wife'
                      ? 'border-[#6B21A8] bg-[#F3E8FF] text-[#6B21A8]'
                      : 'border-gray-200 bg-white text-[#53565A] hover:border-purple-300'
                  }`}
                >
                  Wife is Deceased
                </button>
              </div>
            </div>

            {/* Live Canonical Display Name Preview */}
            <div className="rounded-xl border border-[#D8B4FE] bg-[#F3E8FF]/45 p-3 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6B21A8]">
                Canonical WWME Directory &amp; Memorial Name
              </p>
              <p className="mt-1 font-heading text-base font-semibold text-[#53565A]">
                {previewName}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-semibold text-[#53565A]">
                  Date of Passing (Optional)
                </label>
                <Input
                  type="text"
                  value={dateOfPassing}
                  onChange={(e) => setDateOfPassing(e.target.value)}
                  placeholder="e.g., 2021, Nov 2021, or Nov 14, 2021"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#53565A]">
                  Surviving Spouse Email (Account Continuity)
                </label>
                <Input
                  type="email"
                  value={survivingEmail}
                  onChange={(e) => setSurvivingEmail(e.target.value)}
                  placeholder="surviving@email.com"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-[#53565A]">
                Surviving Spouse Mobile (For OTP &amp; Pastoral Contact)
              </label>
              <PhoneInputWithCountryCode
                ariaLabel="Surviving spouse mobile number"
                value={survivingPhone}
                onChange={setSurvivingPhone}
                placeholder="Surviving spouse mobile number"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold text-[#53565A]">
                Memorial Notes / Mass Intention Details (Optional)
              </label>
              <Textarea
                rows={2}
                value={memorialNotes}
                onChange={(e) => setMemorialNotes(e.target.value)}
                placeholder="Wake details, Mass intention requests, or loving remembrance note..."
              />
            </div>

            <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3 text-[11px] text-[#53565A]/85 space-y-1">
              <p className="flex items-center gap-1.5 font-semibold text-[#53565A]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#00A3AD]" />
                Automated Pastoral &amp; Continuity Actions:
              </p>
              <ul className="list-disc list-inside space-y-0.5">
                <li>Preserves the single unified conjugal record &amp; original Weekend batch.</li>
                <li>Alerts ZET Priest &amp; Love Circle Coordinator for Mass intentions and care.</li>
                <li>Transitions active presenting status to <strong>Presenter Emeritus / In Memoriam</strong> (fully welcome as Workshopper, Mentor, or Prayer Partner).</li>
              </ul>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" size="sm" variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" size="sm" variant="primary">
                <Heart className="h-3.5 w-3.5 text-[#F0B323]" />
                Confirm &amp; Notify Pastoral Team
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
