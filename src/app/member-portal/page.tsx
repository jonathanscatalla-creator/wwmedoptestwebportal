'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Church,
  Copy,
  Heart,
  Send,
  UserCog,
  UserPlus,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '@/components/ui/primitives';
import { ParishSelect } from '@/components/ui/ParishSelect';
import { PhoneInputWithCountryCode } from '@/components/ui/PhoneInputWithCountryCode';
import { CommunityHomeCore } from '@/components/portal/CommunityHomeCore';
import { useCommunioStore } from '@/store/useCommunioStore';
import { DOP_PARISHES } from '@/lib/parishes';
import {
  formatCoupleName,
  formatWeekendTitleName,
  getNextUpcomingWeekend,
} from '@/lib/utils';

export default function CommunityHomePage() {
  const weekends = useCommunioStore((s) => s.weekends);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const authEmail = useCommunioStore((s) => s.authEmail);
  const addCandidate = useCommunioStore((s) => s.addCandidate);

  const myProfile =
    communityProfiles.find((p) => p.id === claimedProfileId) ?? communityProfiles[0];
  const nextUpcoming = getNextUpcomingWeekend(weekends);

  // Invite a Couple / Priest / Religious State
  const [inviteeType, setInviteeType] = useState<'couple' | 'religious'>('couple');
  const [inviteFriendNames, setInviteFriendNames] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);

  const [refHusband, setRefHusband] = useState('');
  const [refWife, setRefWife] = useState('');
  const [refReligiousName, setRefReligiousName] = useState('');
  const [refContact, setRefContact] = useState('');
  const [refParish, setRefParish] = useState<string>(DOP_PARISHES[0]);
  const [referralSaved, setReferralSaved] = useState(false);

  const upcomingTitle = nextUpcoming
    ? formatWeekendTitleName(nextUpcoming.startDate)
    : 'WWME DOP';
  const greetingName =
    inviteFriendNames.trim() ||
    (inviteeType === 'couple' ? 'Dear Friends' : 'Dear Father / Sister / Brother');
  const inviteMessage =
    inviteeType === 'couple'
      ? `Hi ${greetingName}! ❤️ We would love to invite you to the upcoming ${upcomingTitle} Marriage Encounter Weekend (${nextUpcoming?.startDate ?? 'upcoming dates'} at ${nextUpcoming?.venueName ?? 'our diocesan retreat venue'}). It was such a gift to our marriage—just the two of you, no group sharing, only deeper love and honest communication. You can book easily here: /apply — Love, ${myProfile?.displayName ?? 'Your WWME Friends'}`
      : `Peace be with you, ${greetingName}! ❤️ We warmly invite you to experience the upcoming ${upcomingTitle} Worldwide Marriage Encounter Weekend (${nextUpcoming?.startDate ?? 'upcoming dates'} at ${nextUpcoming?.venueName ?? 'our diocesan retreat venue'}). WWME deeply enriches the relationship of priests and consecrated religious with the People of God. You can book easily here: /apply — Gratefully, ${myProfile?.displayName ?? 'Your WWME Community'}`;

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteMessage);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2500);
    } catch {
      setCopiedInvite(false);
    }
  };

  const handleReferInvitee = (e: FormEvent) => {
    e.preventDefault();
    if (!nextUpcoming) return;
    if (inviteeType === 'couple') {
      if (!refHusband.trim() || !refWife.trim()) return;
      addCandidate({
        weekendId: nextUpcoming.id,
        husbandName: refHusband.trim(),
        husbandNickname: refHusband.trim(),
        wifeName: refWife.trim(),
        wifeNickname: refWife.trim(),
        contactNumber: refContact.trim(),
        homeParish: refParish,
        weddingAnniversary: '',
        dietaryRestrictions: 'None',
        medicalMobilityNotes: 'None',
        roomNumber: 'TBD',
        regFeeStatus: 'pending',
        amountPaid: 0,
        palancaReceived: false,
        pipelineStage: 'invited_sponsor',
        sponsorCouple: myProfile?.displayName ?? authEmail ?? 'WWME Community Sponsor',
        loveLetterCount: 0,
        checkedIn: false,
        nametagIssued: false,
        roomKeyIssued: false,
      });
      setRefHusband('');
      setRefWife('');
    } else {
      if (!refReligiousName.trim()) return;
      addCandidate({
        weekendId: nextUpcoming.id,
        husbandName: refReligiousName.trim(),
        husbandNickname: refReligiousName.trim(),
        wifeName: '(Clergy / Religious)',
        wifeNickname: 'Clergy/Religious',
        contactNumber: refContact.trim(),
        homeParish: refParish,
        weddingAnniversary: '',
        dietaryRestrictions: 'None',
        medicalMobilityNotes: 'Priest / Consecrated Religious invitee',
        roomNumber: 'TBD',
        regFeeStatus: 'pending',
        amountPaid: 0,
        palancaReceived: false,
        pipelineStage: 'invited_sponsor',
        sponsorCouple: myProfile?.displayName ?? authEmail ?? 'WWME Community Sponsor',
        loveLetterCount: 0,
        checkedIn: false,
        nametagIssued: false,
        roomKeyIssued: false,
      });
      setRefReligiousName('');
    }
    setRefContact('');
    setReferralSaved(true);
    setTimeout(() => setReferralSaved(false), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Shared Identical Core: Original Weekend Banner + Calendar + 10/10 Dialogue Generator */}
      <CommunityHomeCore mode="member" />

      {/* Secondary Split: Invite Couples / Priests / Religious + Profile */}
      <div className="grid grid-cols-1 gap-5 sm:gap-6 xl:grid-cols-3 fold-hinge-safe">
        <Card accentStrip="teal" className="xl:col-span-2">
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <CardTitle className="flex items-center gap-2">
                  <UserPlus className="h-5 w-5 shrink-0 text-[#00A3AD]" />
                  <span>Invite a Couple, Priest, or Religious to a WWME Weekend</span>
                </CardTitle>
                <CardDescription>
                  Share the gift of a WWME Weekend in seconds — send a personal invite or refer a couple, priest, or consecrated religious directly to Pillar 1 (The Weekend).
                </CardDescription>
              </div>
              <div className="inline-flex rounded-full border border-gray-200 bg-[#FAFAF8] p-1 self-start shrink-0">
                <button
                  type="button"
                  onClick={() => setInviteeType('couple')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    inviteeType === 'couple'
                      ? 'bg-[#CB333B] text-white shadow-xs'
                      : 'text-[#53565A] hover:text-[#CB333B]'
                  }`}
                >
                  <Heart className="h-3.5 w-3.5" />
                  Couple
                </button>
                <button
                  type="button"
                  onClick={() => setInviteeType('religious')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    inviteeType === 'religious'
                      ? 'bg-[#00A3AD] text-white shadow-xs'
                      : 'text-[#53565A] hover:text-[#00A3AD]'
                  }`}
                >
                  <Church className="h-3.5 w-3.5" />
                  Priest / Religious
                </button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 fold-hinge-safe">
            {/* Option 1: Shareable Personal Invite */}
            <div className="space-y-3 rounded-xl border border-gray-100 bg-[#FAFAF8] p-3.5 sm:p-4">
              <h3 className="font-heading text-sm font-semibold text-[#53565A]">
                Option 1: Send a Warm Personal Invite
              </h3>
              <Input
                value={inviteFriendNames}
                onChange={(e) => setInviteFriendNames(e.target.value)}
                placeholder={
                  inviteeType === 'couple'
                    ? 'Friends’ names (e.g., Eric & Judy)'
                    : 'Name (e.g., Fr. Edgar or Sr. Grace)'
                }
              />
              <Card className="rounded-xl border border-gray-200 bg-white p-3 text-xs leading-relaxed text-[#53565A]/85 break-words">
                {inviteMessage}
              </Card>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="primary" onClick={handleCopyInvite}>
                  {copiedInvite ? (
                    <>
                      <Check className="h-4 w-4 text-[#F0B323]" />
                      Invite Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-[#F0B323]" />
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
                  href={`mailto:?subject=${encodeURIComponent(`Invitation to ${upcomingTitle} WWME Weekend`)}&body=${encodeURIComponent(inviteMessage)}`}
                >
                  <Button size="sm" variant="outline">
                    Email
                  </Button>
                </a>
              </div>
            </div>

            {/* Option 2: Direct Referral to Pillar 1 */}
            <div className="space-y-3 rounded-xl border border-gray-100 bg-[#FAFAF8] p-3.5 sm:p-4">
              <h3 className="font-heading text-sm font-semibold text-[#53565A]">
                Option 2: Refer {inviteeType === 'couple' ? 'a Couple' : 'a Priest / Religious'} ({upcomingTitle})
              </h3>
              {referralSaved && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Thank you! Your referral has been added to Pillar 1&apos;s invitation list with you as Sponsor.
                </div>
              )}
              <form onSubmit={handleReferInvitee} className="space-y-3">
                {inviteeType === 'couple' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <Input
                      required
                      value={refHusband}
                      onChange={(e) => setRefHusband(e.target.value)}
                      placeholder="Husband's Name *"
                    />
                    <Input
                      required
                      value={refWife}
                      onChange={(e) => setRefWife(e.target.value)}
                      placeholder="Wife's Name *"
                    />
                  </div>
                ) : (
                  <Input
                    required
                    value={refReligiousName}
                    onChange={(e) => setRefReligiousName(e.target.value)}
                    placeholder="Priest / Religious Name *"
                  />
                )}
                <PhoneInputWithCountryCode
                  ariaLabel="Invitee mobile number"
                  value={refContact}
                  onChange={setRefContact}
                  placeholder="Mobile number (optional)"
                />
                <ParishSelect value={refParish} onChange={setRefParish} />
                <Button type="submit" variant="primary" size="sm" className="w-full">
                  <UserPlus className="h-4 w-4 text-[#F0B323]" />
                  Submit Referral
                  {inviteeType === 'couple' && refHusband && refWife
                    ? ` (${formatCoupleName(refHusband, refWife)})`
                    : inviteeType === 'religious' && refReligiousName
                    ? ` (${refReligiousName})`
                    : ''}
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>

        {/* Right col: Change Our / My Profile */}
        <Card accentStrip="red" className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCog className="h-4 w-4 text-[#CB333B]" />
              {myProfile?.entityType === 'clergy_religious' ? 'Change My Profile' : 'Change Our Profile'}
            </CardTitle>
            <CardDescription>
              Keep {myProfile?.entityType === 'clergy_religious' ? 'your' : 'our'} contact details, home parish, wedding anniversary, and privacy preferences up to date.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {myProfile ? (
              <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-4 space-y-1.5 text-xs text-[#53565A]">
                <p className="font-heading text-base font-semibold text-[#53565A]">
                  {myProfile.displayName}
                </p>
                <p>{myProfile.homeParish}</p>
                {myProfile.vicariate && <p className="text-[#53565A]/70">{myProfile.vicariate}</p>}
                {myProfile.husbandEmail && (
                  <p className="text-[#00A3AD] font-medium">{myProfile.husbandEmail}</p>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#53565A]/75">
                Signed in as <strong>{authEmail || 'WWME Community'}</strong>.
              </p>
            )}

            <ol className="space-y-2 rounded-xl border border-gray-100 bg-white p-3.5 text-xs text-[#53565A]/85 list-decimal list-inside">
              <li>
                Click{' '}
                <strong>
                  {myProfile?.entityType === 'clergy_religious' ? 'Open My Profile' : 'Open Our Profile'}
                </strong>{' '}
                below.
              </li>
              <li>Update mobile numbers, email, home parish, dietary notes, or RA 10173 privacy opt-ins.</li>
              <li>Click <strong>Save {myProfile?.entityType === 'clergy_religious' ? 'My' : 'Our'} Profile</strong> — updates take effect immediately.</li>
            </ol>

            <Link href="/my-profile" className="block">
              <Button variant="primary" className="w-full">
                {myProfile?.entityType === 'clergy_religious' ? 'Open My Profile' : 'Open Our Profile'}{' '}
                <ArrowRight className="h-4 w-4 text-[#F0B323]" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
