'use client';

import { useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Church,
  Copy,
  Heart,
  Mail,
  Send,
  UserPlus,
  X,
} from 'lucide-react';
import {
  Button,
  Input,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { ParishSelect } from '@/components/ui/ParishSelect';
import { useCommunioStore } from '@/store/useCommunioStore';
import { DOP_PARISHES } from '@/lib/parishes';
import { cn, formatCoupleName, formatWeekendTitleName } from '@/lib/utils';
import type { WeekendBatch } from '@/types/communio';

interface InviteCoupleReligiousButtonProps {
  weekend: WeekendBatch;
  variant?: 'strip' | 'gold' | 'primary' | 'outline' | 'compact';
  className?: string;
}

export function InviteCoupleReligiousButton({
  weekend,
  variant = 'gold',
  className,
}: InviteCoupleReligiousButtonProps) {
  const [open, setOpen] = useState(false);
  const [inviteeType, setInviteeType] = useState<'couple' | 'religious'>('couple');
  const [recipientName, setRecipientName] = useState('');
  const [copied, setCopied] = useState(false);

  // Quick referral fields
  const [husbandName, setHusbandName] = useState('');
  const [wifeName, setWifeName] = useState('');
  const [religiousName, setReligiousName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [homeParish, setHomeParish] = useState<string>(DOP_PARISHES[0]);
  const [referralSaved, setReferralSaved] = useState(false);

  const addCandidate = useCommunioStore((s) => s.addCandidate);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const authEmail = useCommunioStore((s) => s.authEmail);

  const myProfile =
    communityProfiles.find((p) => p.id === claimedProfileId) ?? communityProfiles[0];
  const sponsorName = myProfile?.displayName || authEmail || 'WWME DOP Member';
  const weekendTitle = formatWeekendTitleName(weekend.startDate);

  const greeting =
    recipientName.trim() ||
    (inviteeType === 'couple' ? 'Dear Friends' : 'Dear Father / Sister / Brother');

  const inviteMessage =
    inviteeType === 'couple'
      ? `Hi ${greeting}! ❤️ We would love to invite you to the ${weekendTitle} Marriage Encounter Weekend (${weekend.startDate} to ${weekend.endDate} at ${weekend.venueName}). It is a beautiful gift of deeper love, honest communication, and quiet couple time—no group sharing. Register or inquire easily here: /register — With love, ${sponsorName}`
      : `Peace be with you, ${greeting}! ❤️ We warmly invite you to experience the ${weekendTitle} Worldwide Marriage Encounter Weekend (${weekend.startDate} to ${weekend.endDate} at ${weekend.venueName}). WWME deeply enriches the relationship of priests and consecrated religious with the People of God. Register or inquire here: /register — Gratefully, ${sponsorName}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmitReferral = (e: FormEvent) => {
    e.preventDefault();
    if (inviteeType === 'couple') {
      if (!husbandName.trim() || !wifeName.trim()) return;
      addCandidate({
        weekendId: weekend.id,
        husbandName: husbandName.trim(),
        husbandNickname: husbandName.trim(),
        wifeName: wifeName.trim(),
        wifeNickname: wifeName.trim(),
        contactNumber: contactInfo.trim(),
        homeParish,
        weddingAnniversary: '',
        dietaryRestrictions: 'None',
        medicalMobilityNotes: 'None',
        roomNumber: 'TBD',
        regFeeStatus: 'pending',
        amountPaid: 0,
        palancaReceived: false,
        pipelineStage: 'invited_sponsor',
        sponsorCouple: sponsorName,
        loveLetterCount: 0,
        checkedIn: false,
        nametagIssued: false,
        roomKeyIssued: false,
      });
      setHusbandName('');
      setWifeName('');
    } else {
      if (!religiousName.trim()) return;
      addCandidate({
        weekendId: weekend.id,
        husbandName: religiousName.trim(),
        husbandNickname: religiousName.trim(),
        wifeName: '(Clergy / Religious)',
        wifeNickname: 'Clergy/Religious',
        contactNumber: contactInfo.trim(),
        homeParish,
        weddingAnniversary: '',
        dietaryRestrictions: 'None',
        medicalMobilityNotes: 'Priest / Consecrated Religious invitee',
        roomNumber: 'TBD',
        regFeeStatus: 'pending',
        amountPaid: 0,
        palancaReceived: false,
        pipelineStage: 'invited_sponsor',
        sponsorCouple: sponsorName,
        loveLetterCount: 0,
        checkedIn: false,
        nametagIssued: false,
        roomKeyIssued: false,
      });
      setReligiousName('');
    }
    setContactInfo('');
    setReferralSaved(true);
    setTimeout(() => setReferralSaved(false), 4000);
  };

  const triggerClasses =
    variant === 'strip'
      ? 'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-white px-3 py-0.5 text-xs font-semibold text-[#CB333B] shadow-xs transition-colors hover:bg-[#F0B323] hover:text-slate-900 whitespace-nowrap'
      : variant === 'compact'
      ? 'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#00A3AD]/40 bg-[#00A3AD]/10 px-3 py-1 text-xs font-semibold text-[#00777F] transition-colors hover:bg-[#00A3AD] hover:text-white whitespace-nowrap'
      : variant === 'outline'
      ? 'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border-2 border-[#00A3AD] bg-white px-4 py-2 text-xs font-semibold text-[#00777F] transition-colors hover:bg-[#00A3AD] hover:text-white whitespace-nowrap'
      : variant === 'primary'
      ? 'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#CB333B] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#B02A31] whitespace-nowrap'
      : 'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#F0B323] px-4 py-2 text-xs font-semibold text-slate-900 shadow-sm transition-colors hover:bg-[#D89E1A] whitespace-nowrap';

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        className={cn(triggerClasses, className)}
      >
        <UserPlus className="h-3.5 w-3.5 shrink-0" />
        <span>Invite a Couple/Religious</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/55 p-3 sm:p-4 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            className="max-h-[90svh] w-[calc(100vw-1.5rem)] max-w-lg sm:max-w-xl overflow-y-auto overflow-x-clip rounded-2xl border border-gray-100 bg-white text-[#53565A] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 border-b border-gray-100 bg-[#FAFAF8] px-5 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <EntityTagButton
                    variant="yellow"
                    showChevron
                    target={{
                      kind: 'weekend',
                      weekendId: weekend.id,
                      weekendDate: weekend.startDate,
                      batchNumber: weekend.batchNumber,
                    }}
                  >
                    {weekendTitle} Weekend
                  </EntityTagButton>
                  <EntityTagButton
                    variant="teal"
                    target={{
                      kind: 'weekend',
                      weekendId: weekend.id,
                      weekendDate: weekend.startDate,
                      batchNumber: weekend.batchNumber,
                    }}
                  >
                    {weekend.startDate}
                  </EntityTagButton>
                </div>
                <h2 className="mt-1.5 font-heading text-lg font-semibold text-[#53565A]">
                  Invite a Couple or Priest / Religious
                </h2>
                <p className="text-xs text-[#53565A]/75">
                  {weekend.venueName} • Share a warm invite or refer directly to Pillar 1 (The Weekend).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Invite Modal"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white text-[#53565A] hover:text-[#CB333B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5 p-5">
              {/* Couple vs Priest/Religious Toggle */}
              <div className="inline-flex rounded-full border border-gray-200 bg-[#FAFAF8] p-1">
                <button
                  type="button"
                  onClick={() => setInviteeType('couple')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    inviteeType === 'couple'
                      ? 'bg-[#CB333B] text-white shadow-xs'
                      : 'text-[#53565A] hover:text-[#CB333B]'
                  }`}
                >
                  <Heart className="h-3.5 w-3.5" />
                  Married Couple
                </button>
                <button
                  type="button"
                  onClick={() => setInviteeType('religious')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    inviteeType === 'religious'
                      ? 'bg-[#00A3AD] text-white shadow-xs'
                      : 'text-[#53565A] hover:text-[#00A3AD]'
                  }`}
                >
                  <Church className="h-3.5 w-3.5" />
                  Priest / Religious
                </button>
              </div>

              {/* 1. Quick Shareable Personal Invite */}
              <div className="space-y-2.5 rounded-xl border border-gray-100 bg-[#FAFAF8] p-4">
                <p className="font-heading text-sm font-semibold text-[#53565A]">
                  1. Send an Instant Personal Invite
                </p>
                <Input
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder={
                    inviteeType === 'couple'
                      ? "Couple's names (e.g., Mark & Joy) — optional"
                      : 'Name (e.g., Fr. Marco or Sr. Maria) — optional'
                  }
                />
                <p className="rounded-xl border border-gray-200 bg-white p-3 text-xs leading-relaxed text-[#53565A]">
                  {inviteMessage}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="primary" onClick={handleCopy}>
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#F0B323]" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#F0B323]" />
                        Copy Invite
                      </>
                    )}
                  </Button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(inviteMessage)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Button size="sm" variant="teal">
                      <Send className="h-3.5 w-3.5" />
                      WhatsApp
                    </Button>
                  </a>
                  <a
                    href={`mailto:?subject=${encodeURIComponent(`Invitation to ${weekendTitle} WWME Weekend`)}&body=${encodeURIComponent(inviteMessage)}`}
                  >
                    <Button size="sm" variant="outline">
                      <Mail className="h-3.5 w-3.5" />
                      Email
                    </Button>
                  </a>
                </div>
              </div>

              {/* 2. Quick Direct Referral to Pillar 1 */}
              <div className="space-y-2.5 rounded-xl border border-gray-100 bg-[#FAFAF8] p-4">
                <p className="font-heading text-sm font-semibold text-[#53565A]">
                  2. Refer Directly to Pillar 1 ({weekendTitle})
                </p>
                {referralSaved && (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    Added to Pillar 1&apos;s invitation list for {weekendTitle} with you as Sponsor!
                  </div>
                )}
                <form onSubmit={handleSubmitReferral} className="space-y-2.5">
                  {inviteeType === 'couple' ? (
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        required
                        value={husbandName}
                        onChange={(e) => setHusbandName(e.target.value)}
                        placeholder="Husband's Name *"
                      />
                      <Input
                        required
                        value={wifeName}
                        onChange={(e) => setWifeName(e.target.value)}
                        placeholder="Wife's Name *"
                      />
                    </div>
                  ) : (
                    <Input
                      required
                      value={religiousName}
                      onChange={(e) => setReligiousName(e.target.value)}
                      placeholder="Priest / Religious Full Name (e.g., Fr. Marco Reyes) *"
                    />
                  )}
                  <Input
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                    placeholder="Mobile Number or Email (+63...)"
                  />
                  <ParishSelect value={homeParish} onChange={setHomeParish} />
                  <Button type="submit" variant="primary" size="sm" className="w-full">
                    <UserPlus className="h-4 w-4 text-[#F0B323]" />
                    Submit Referral
                    {inviteeType === 'couple' && husbandName && wifeName
                      ? ` (${formatCoupleName(husbandName, wifeName)})`
                      : ''}
                  </Button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
