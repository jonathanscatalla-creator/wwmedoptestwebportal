'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  KeyRound,
  Lock,
  Save,
  ShieldCheck,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
  WwmeWatermark,
} from '@/components/ui/primitives';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePrivacyModal } from '@/hooks/usePrivacyModal';
import { formatCoupleName } from '@/lib/utils';
import { MEMBER_STATUS_LABELS } from '@/lib/profiles-seed';
import type { PersonalCalendarProvider } from '@/types/communio';

export default function MyProfileSelfServicePage() {
  const openPrivacyModal = usePrivacyModal((s) => s.openPrivacyModal);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const setClaimedProfileId = useCommunioStore((s) => s.setClaimedProfileId);
  const updateCommunityProfile = useCommunioStore((s) => s.updateCommunityProfile);

  const claimedProfiles = communityProfiles.filter((p) => p.isClaimed);
  const activeProfile =
    communityProfiles.find((p) => p.id === claimedProfileId && p.isClaimed) ??
    claimedProfiles[0] ??
    null;

  const [husbandNickname, setHusbandNickname] = useState('');
  const [husbandPhone, setHusbandPhone] = useState('');
  const [husbandEmail, setHusbandEmail] = useState('');
  const [wifeNickname, setWifeNickname] = useState('');
  const [wifePhone, setWifePhone] = useState('');
  const [wifeEmail, setWifeEmail] = useState('');
  const [clergyPhone, setClergyPhone] = useState('');
  const [clergyEmail, setClergyEmail] = useState('');
  const [currentAssignment, setCurrentAssignment] = useState('');
  const [churchWeddingDate, setChurchWeddingDate] = useState('');
  const [homeAddress, setHomeAddress] = useState('');
  const [homeParish, setHomeParish] = useState('');
  const [dietaryRestrictions, setDietaryRestrictions] = useState('');
  const [medicalMobilityNotes, setMedicalMobilityNotes] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [directoryOptIn, setDirectoryOptIn] = useState(true);
  const [mediaOptIn, setMediaOptIn] = useState(true);
  const [preferredCalendarProvider, setPreferredCalendarProvider] =
    useState<PersonalCalendarProvider>('google');
  const [personalCalendarEmail, setPersonalCalendarEmail] = useState('');
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (!activeProfile) return;
    setHusbandNickname(activeProfile.husbandNickname ?? '');
    setHusbandPhone(activeProfile.husbandPhone ?? '');
    setHusbandEmail(activeProfile.husbandEmail ?? '');
    setWifeNickname(activeProfile.wifeNickname ?? '');
    setWifePhone(activeProfile.wifePhone ?? '');
    setWifeEmail(activeProfile.wifeEmail ?? '');
    setClergyPhone(activeProfile.clergyPhone ?? '');
    setClergyEmail(activeProfile.clergyEmail ?? '');
    setCurrentAssignment(activeProfile.currentAssignment ?? '');
    setChurchWeddingDate(activeProfile.churchWeddingDate ?? '');
    setHomeAddress(activeProfile.homeAddress ?? '');
    setHomeParish(activeProfile.homeParish ?? '');
    setDietaryRestrictions(activeProfile.dietaryRestrictions ?? '');
    setMedicalMobilityNotes(activeProfile.medicalMobilityNotes ?? '');
    setEmergencyContactName(activeProfile.emergencyContactName ?? '');
    setEmergencyContactPhone(activeProfile.emergencyContactPhone ?? '');
    setDirectoryOptIn(activeProfile.directoryOptIn);
    setMediaOptIn(activeProfile.mediaOptIn);
    setPreferredCalendarProvider(activeProfile.preferredCalendarProvider ?? 'google');
    setPersonalCalendarEmail(
      activeProfile.personalCalendarEmail ??
        activeProfile.husbandEmail ??
        activeProfile.clergyEmail ??
        ''
    );
    setSavedBanner(false);
  }, [activeProfile]);

  if (!activeProfile) {
    return (
      <Card accentStrip="red" className="mx-auto max-w-xl p-8 text-center space-y-4">
        <KeyRound className="mx-auto h-10 w-10 text-[#CB333B]" />
        <h1 className="font-heading text-xl font-semibold text-[#53565A]">
          No Claimed Profile Active Yet
        </h1>
        <p className="text-sm text-[#53565A]/80">
          Claim your pre-registered couple or clergy/religious profile to view and update your personal details.
        </p>
        <Link
          href="/claim"
          className="inline-flex items-center justify-center rounded-full bg-[#CB333B] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#B02A31]"
        >
          Go to Claim Your Entry (/claim)
        </Link>
      </Card>
    );
  }

  const isCouple = activeProfile.entityType === 'couple';
  const warmGreetingName = isCouple
    ? formatCoupleName(
        activeProfile.husbandNickname || activeProfile.husbandFirstName || 'Husband',
        activeProfile.wifeNickname || activeProfile.wifeFirstName || 'Wife'
      )
    : activeProfile.displayName;

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const updatedDisplayName = isCouple
      ? `${formatCoupleName(
          husbandNickname || activeProfile.husbandFirstName || 'Husband',
          wifeNickname || activeProfile.wifeFirstName || 'Wife'
        )}${activeProfile.husbandLastName ? ` ${activeProfile.husbandLastName}` : ''}`
      : activeProfile.displayName;

    updateCommunityProfile(activeProfile.id, {
      displayName: updatedDisplayName,
      husbandNickname: isCouple ? husbandNickname.trim() : undefined,
      husbandPhone: isCouple ? husbandPhone.trim() : undefined,
      husbandEmail: isCouple ? husbandEmail.trim() : undefined,
      wifeNickname: isCouple ? wifeNickname.trim() : undefined,
      wifePhone: isCouple ? wifePhone.trim() : undefined,
      wifeEmail: isCouple ? wifeEmail.trim() : undefined,
      churchWeddingDate: isCouple ? churchWeddingDate || undefined : undefined,
      clergyPhone: !isCouple ? clergyPhone.trim() : undefined,
      clergyEmail: !isCouple ? clergyEmail.trim() : undefined,
      currentAssignment: !isCouple ? currentAssignment.trim() : undefined,
      homeAddress: homeAddress.trim(),
      homeParish: homeParish.trim(),
      dietaryRestrictions: dietaryRestrictions.trim() || 'None',
      medicalMobilityNotes: medicalMobilityNotes.trim() || 'None',
      emergencyContactName: emergencyContactName.trim(),
      emergencyContactPhone: emergencyContactPhone.trim(),
      directoryOptIn,
      mediaOptIn,
      preferredCalendarProvider,
      personalCalendarEmail: personalCalendarEmail.trim() || undefined,
    });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Warm Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-52 w-52" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge variant="emerald">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Claimed &amp; Verified Self-Service Portal
            </Badge>
            <h1 className="mt-2 font-heading text-2xl font-semibold text-[#53565A] sm:text-3xl">
              Dearest {warmGreetingName}, welcome to your WWME DOP profile!
            </h1>
            <p className="mt-1 text-sm text-[#53565A]/80">
              Review and update your contact information, anniversary date, care notes, and RA 10173 privacy preferences anytime.
            </p>
          </div>
          {claimedProfiles.length > 1 && (
            <div className="w-full sm:w-56">
              <label className="mb-1 block text-[11px] font-semibold text-[#53565A]/70">
                Preview Claimed Account
              </label>
              <Select
                value={activeProfile.id}
                onChange={(e) => setClaimedProfileId(e.target.value)}
              >
                {claimedProfiles.map((cp) => (
                  <option key={cp.id} value={cp.id}>
                    {cp.displayName}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>
      </div>

      {savedBanner && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          Your WWME DOP profile changes have been saved cleanly.
        </div>
      )}

      {/* Immutable Fields (Locked to Weekend Pillar, Continuity Pillar, or ZET) */}
      <Card accentStrip="yellow" className="bg-[#FAFAF8]">
        <CardHeader className="flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Lock className="h-4 w-4 text-[#9A7000]" />
              Official WWME Journey Record (Locked)
            </CardTitle>
            <CardDescription>
              Locked fields (Batch #, Weekend Date &amp; Sacramental Status) can only be modified by the Weekend Pillar, Continuity Pillar, or ZET.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
          <div className="rounded-xl border border-gray-200/70 bg-white p-3">
            <span className="text-[#53565A]/70">Weekend Batch #</span>
            <p className="mt-0.5 text-sm font-semibold text-[#53565A]">
              {activeProfile.batchNumber ? `Batch ${activeProfile.batchNumber}` : 'Pending'}
            </p>
          </div>
          <div className="rounded-xl border border-gray-200/70 bg-white p-3">
            <span className="text-[#53565A]/70">Weekend Date</span>
            <p className="mt-0.5 text-sm font-semibold text-[#53565A]">
              {activeProfile.weekendDate || 'Recorded by Secretariat'}
            </p>
          </div>
          <div className="rounded-xl border border-gray-200/70 bg-white p-3">
            <span className="text-[#53565A]/70">Official Member Status</span>
            <p className="mt-0.5 text-sm font-semibold text-[#00A3AD]">
              {MEMBER_STATUS_LABELS[activeProfile.memberStatus]}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Editable Self-Service Form */}
      <form onSubmit={handleSave} className="space-y-6">
        <Card accentStrip="red">
          <CardHeader>
            <CardTitle>
              {isCouple ? 'Couple Contact & Conjugal Details' : 'Clergy / Religious Contact Details'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {isCouple ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2.5 rounded-xl border border-gray-100 bg-[#FAFAF8] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#CB333B]">
                    Husband ({activeProfile.husbandFirstName} {activeProfile.husbandLastName})
                  </p>
                  <Input
                    placeholder="Nickname"
                    value={husbandNickname}
                    onChange={(e) => setHusbandNickname(e.target.value)}
                  />
                  <Input
                    placeholder="Mobile"
                    value={husbandPhone}
                    onChange={(e) => setHusbandPhone(e.target.value)}
                  />
                  <Input
                    type="email"
                    placeholder="Email"
                    value={husbandEmail}
                    onChange={(e) => setHusbandEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-2.5 rounded-xl border border-gray-100 bg-[#FAFAF8] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7000]">
                    Wife ({activeProfile.wifeFirstName} {activeProfile.wifeLastName})
                  </p>
                  <Input
                    placeholder="Nickname"
                    value={wifeNickname}
                    onChange={(e) => setWifeNickname(e.target.value)}
                  />
                  <Input
                    placeholder="Mobile"
                    value={wifePhone}
                    onChange={(e) => setWifePhone(e.target.value)}
                  />
                  <Input
                    type="email"
                    placeholder="Email"
                    value={wifeEmail}
                    onChange={(e) => setWifeEmail(e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  placeholder="Mobile"
                  value={clergyPhone}
                  onChange={(e) => setClergyPhone(e.target.value)}
                />
                <Input
                  type="email"
                  placeholder="Email"
                  value={clergyEmail}
                  onChange={(e) => setClergyEmail(e.target.value)}
                />
                <div className="sm:col-span-2">
                  <Input
                    placeholder="Current Parish / Convent Assignment"
                    value={currentAssignment}
                    onChange={(e) => setCurrentAssignment(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {isCouple && (
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#53565A]">Wedding Anniversary</label>
                  <Input
                    type="date"
                    value={churchWeddingDate}
                    onChange={(e) => setChurchWeddingDate(e.target.value)}
                  />
                </div>
              )}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Home Parish</label>
                <Input
                  value={homeParish}
                  onChange={(e) => setHomeParish(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Home Address</label>
                <Input
                  value={homeAddress}
                  onChange={(e) => setHomeAddress(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Dietary Restrictions</label>
                <Input
                  value={dietaryRestrictions}
                  onChange={(e) => setDietaryRestrictions(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Medical / Mobility Notes</label>
                <Input
                  value={medicalMobilityNotes}
                  onChange={(e) => setMedicalMobilityNotes(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Emergency Contact Name</label>
                <Input
                  value={emergencyContactName}
                  onChange={(e) => setEmergencyContactName(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Emergency Contact Mobile</label>
                <Input
                  value={emergencyContactPhone}
                  onChange={(e) => setEmergencyContactPhone(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* RA 10173 Privacy & Consent Opt-Ins */}
        <Card accentStrip="teal">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-[#00A3AD]" />
              Privacy &amp; Consent Preferences (RA 10173)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={directoryOptIn}
                onChange={(e) => setDirectoryOptIn(e.target.checked)}
                className="mt-1 accent-[#00A3AD]"
              />
              <span>
                <strong className="text-[#53565A]">Community Directory Listing</strong>
                <span className="block text-xs text-[#53565A]/75">
                  Allow our parish and Love Circle leaders to see our contact details inside the WWME DOP portal.
                </span>
              </span>
            </label>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={mediaOptIn}
                onChange={(e) => setMediaOptIn(e.target.checked)}
                className="mt-1 accent-[#00A3AD]"
              />
              <span>
                <strong className="text-[#53565A]">Community Photos &amp; Media Release</strong>
                <span className="block text-xs text-[#53565A]/75">
                  Allow batch class photos and anniversary milestone greetings to be shared with the DOP community.
                </span>
              </span>
            </label>
          </CardContent>
        </Card>

        {/* Personal Calendar Sync Preferences */}
        <Card accentStrip="yellow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarPlus className="h-4 w-4 text-[#CB333B]" />
              {isCouple ? 'Our Personal Calendar Sync' : 'My Personal Calendar Sync'}
            </CardTitle>
            <CardDescription>
              Choose your preferred personal calendar so every &ldquo;Add to Calendar&rdquo; button across WWME DOP schedules syncs straight to your account.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#53565A]">
                Preferred Calendar App
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(
                  [
                    { id: 'google', label: 'Google Calendar', hint: 'Opens in your Google account' },
                    { id: 'outlook', label: 'Microsoft Outlook', hint: 'Opens in Outlook / Office 365' },
                    { id: 'apple_ics', label: 'Apple Calendar / .ICS', hint: 'Instant .ics file for iOS/Mac' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPreferredCalendarProvider(opt.id)}
                    className={`cursor-pointer rounded-xl border p-3 text-left transition-colors ${
                      preferredCalendarProvider === opt.id
                        ? 'border-[#CB333B] bg-[#CB333B]/8 ring-1 ring-[#CB333B]/25'
                        : 'border-gray-200 bg-[#FAFAF8] hover:border-gray-300'
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#53565A]">{opt.label}</p>
                    <p className="mt-0.5 text-[11px] text-[#53565A]/70">{opt.hint}</p>
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#53565A]">
                Personal Calendar Account Email
              </label>
              <Input
                type="email"
                value={personalCalendarEmail}
                onChange={(e) => setPersonalCalendarEmail(e.target.value)}
                placeholder="e.g., couple@gmail.com or name@outlook.com"
              />
              <p className="text-[11px] text-[#53565A]/70">
                Used to target your preferred calendar account automatically when adding WWME DOP Weekends, Enrichments, and community events.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Privacy & Legal (RA 10173 Consent Timestamp & Full Notice) */}
        <Card accentStrip="teal">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-[#00A3AD]" />
              Privacy &amp; Legal (RA 10173)
            </CardTitle>
            <CardDescription>
              Review our WWME DOP Data Privacy Notice and inspect your active consent record.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs">
            <div className="space-y-1">
              <p className="font-semibold text-[#53565A]">
                RA 10173 Consent Status:{' '}
                <span className="text-emerald-700">
                  {activeProfile.consentGiven ? 'Active & Recorded' : 'Pending'}
                </span>
              </p>
              <p className="text-[11px] text-[#53565A]/75">
                Consent Timestamp:{' '}
                <span className="font-mono">
                  {activeProfile.consentTimestamp
                    ? new Date(activeProfile.consentTimestamp).toLocaleString('en-PH')
                    : 'Recorded upon profile onboarding'}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openPrivacyModal}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#CB333B]/35 bg-[#CB333B]/8 px-4 py-2 text-xs font-semibold text-[#CB333B] hover:bg-[#CB333B] hover:text-white transition-colors"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Read Privacy Notice
              </button>
              <a
                href="https://privacy.gov.ph/data-privacy-act/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1 rounded-full border border-[#00A3AD]/35 bg-[#00A3AD]/10 px-4 py-2 text-xs font-semibold text-[#007a82] hover:bg-[#00A3AD] hover:text-white transition-colors"
              >
                Data Privacy Act (RA 10173) ↗
              </a>
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center justify-between gap-3">
          <Link
            href="/member-portal"
            className="text-xs font-semibold text-[#53565A] hover:text-[#CB333B] hover:underline"
          >
            ← Back to Member Portal
          </Link>
          <Button type="submit" variant="primary">
            <Save className="h-4 w-4" />
            {isCouple ? 'Save Our Profile' : 'Save My Profile'}
          </Button>
        </div>
      </form>
    </div>
  );
}
