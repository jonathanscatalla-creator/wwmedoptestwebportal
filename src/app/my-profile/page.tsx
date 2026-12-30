'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  Heart,
  KeyRound,
  Lock,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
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
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import { useTagPopupStore } from '@/store/useTagPopupStore';
import { PhoneInputWithCountryCode } from '@/components/ui/PhoneInputWithCountryCode';
import { PresentingAffirmationCard } from '@/components/profiles/PresentingAffirmationCard';
import { PresentedWeekendsProfileCard } from '@/components/profiles/PresentedWeekendsProfileCard';
import { DeeperFormationMilestoneCard } from '@/components/profiles/DeeperFormationMilestoneCard';
import { ReportSpousalPassingModal } from '@/components/profiles/ReportSpousalPassingModal';
import { SignInExperienceCard } from '@/components/profiles/SignInExperienceCard';
import { ProfilePhotoControl } from '@/components/photos/ProfilePhotoControl';
import { usePrivacyModal } from '@/hooks/usePrivacyModal';
import { usePermissions } from '@/hooks/usePermissions';
import { eraseProfileContactFieldInFirestore } from '@/lib/firebase-sync';
import {
  describeFuzzyDate,
  formatClergyDisplayName,
  formatCoupleDisplayName,
  formatCoupleName,
  formatProfileDirectoryName,
  formatWeekendName,
} from '@/lib/utils';
import { OriginalWeekendBanner } from '@/components/weekend/OriginalWeekendBanner';
import { WeekendDetailModal } from '@/components/weekend/WeekendDetailModal';
import { SEED_WEEKENDS } from '@/lib/seed-data';
import { MEMBER_STATUS_LABELS } from '@/lib/profiles-seed';
import { getDialectCopy, SUPPORTED_DIALECTS } from '@/lib/i18n/dialects';
import type {
  CommunityProfile,
  PersonalCalendarProvider,
  SupportedDialect,
  WeekendBatch,
} from '@/types/communio';

function resolveOriginalWeekendForProfile(
  profile: CommunityProfile | null,
  weekends: WeekendBatch[]
): WeekendBatch | null {
  if (!profile) return null;
  const allKnown = [
    ...weekends,
    ...SEED_WEEKENDS.filter((sw) => !weekends.some((w) => w.id === sw.id)),
  ];
  if (profile.batchNumber) {
    const byBatch = allKnown.find((w) => w.batchNumber === profile.batchNumber);
    if (byBatch) return byBatch;
  }
  if (profile.weekendDate) {
    const targetDate = profile.weekendDate;
    const byDate = allKnown.find(
      (w) =>
        w.startDate === targetDate ||
        w.startDate.slice(0, 7) === targetDate.slice(0, 7) ||
        formatWeekendName(w.startDate).toLowerCase() ===
          formatWeekendName(targetDate).toLowerCase()
    );
    if (byDate) return byDate;
  }
  return (
    allKnown.find((w) => w.status === 'completed') ??
    allKnown[0] ??
    null
  );
}

export default function MyProfileSelfServicePage() {
  const openPrivacyModal = usePrivacyModal((s) => s.openPrivacyModal);
  const { isZET, isPillar, role } = usePermissions();
  const isBoardOrZet = isZET || isPillar;
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const weekends = useCommunioStore((s) => s.weekends);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const setClaimedProfileId = useCommunioStore((s) => s.setClaimedProfileId);
  const updateCommunityProfile = useCommunioStore((s) => s.updateCommunityProfile);
  const eraseProfileContactField = useCommunioStore((s) => s.eraseProfileContactField);
  const submitPillarProposal = useCommunioStore((s) => s.submitPillarProposal);
  const openTagPopup = useTagPopupStore((s) => s.openTagPopup);

  const claimedProfiles = communityProfiles.filter((p) => p.isClaimed);
  const activeProfile =
    communityProfiles.find((p) => p.id === claimedProfileId && p.isClaimed) ??
    (isZET ? claimedProfiles[0] : null) ??
    null;

  const [detailWeekendId, setDetailWeekendId] = useState<string | null>(null);
  const canEditWeekend = isZET || role === 'pillar_weekend';
  const myOriginalWeekend = resolveOriginalWeekendForProfile(activeProfile, weekends);

  // Couple Name & Contact Fields (ONLY nicknames are required; everything else is optional)
  const [husbandFirstName, setHusbandFirstName] = useState('');
  const [husbandLastName, setHusbandLastName] = useState('');
  const [husbandNickname, setHusbandNickname] = useState('');
  const [husbandBirthDate, setHusbandBirthDate] = useState('');
  const [husbandPhone, setHusbandPhone] = useState('');
  const [husbandMessengerName, setHusbandMessengerName] = useState('');
  const [husbandEmail, setHusbandEmail] = useState('');

  const [wifeFirstName, setWifeFirstName] = useState('');
  const [wifeLastName, setWifeLastName] = useState('');
  const [wifeNickname, setWifeNickname] = useState('');
  const [wifeBirthDate, setWifeBirthDate] = useState('');
  const [wifePhone, setWifePhone] = useState('');
  const [wifeMessengerName, setWifeMessengerName] = useState('');
  const [wifeEmail, setWifeEmail] = useState('');

  const [churchWeddingDate, setChurchWeddingDate] = useState('');
  const [civilWeddingDate, setCivilWeddingDate] = useState('');

  // Clergy & Religious Name, Contact & Milestone Fields (ONLY preferred nickname is required)
  const [religiousTitle, setReligiousTitle] = useState('');
  const [clergyNickname, setClergyNickname] = useState('');
  const [clergyFirstName, setClergyFirstName] = useState('');
  const [clergyLastName, setClergyLastName] = useState('');
  const [religiousOrder, setReligiousOrder] = useState('');
  const [clergyBirthDate, setClergyBirthDate] = useState('');
  const [ordinationOrProfessionDate, setOrdinationOrProfessionDate] = useState('');
  const [clergyPhone, setClergyPhone] = useState('');
  const [clergyMessengerName, setClergyMessengerName] = useState('');
  const [clergyEmail, setClergyEmail] = useState('');
  const [currentAssignment, setCurrentAssignment] = useState('');

  const [homeAddress, setHomeAddress] = useState('');
  const [homeParish, setHomeParish] = useState('');
  const [deeperWeekendDate, setDeeperWeekendDate] = useState('');
  const [deeperWeekendBatchLabel, setDeeperWeekendBatchLabel] = useState('');
  const [deeperVenue, setDeeperVenue] = useState('');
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
  const [erasedBanner, setErasedBanner] = useState<string | null>(null);
  const [bereavementModalOpen, setBereavementModalOpen] = useState(false);

  const [prevActiveProfile, setPrevActiveProfile] = useState<typeof activeProfile>(null);
  if (activeProfile !== prevActiveProfile) {
    setPrevActiveProfile(activeProfile);
    if (activeProfile) {
      setHusbandFirstName(activeProfile.husbandFirstName ?? '');
      setHusbandLastName(activeProfile.husbandLastName ?? '');
      setHusbandNickname(activeProfile.husbandNickname ?? activeProfile.husbandFirstName ?? '');
      setHusbandBirthDate(activeProfile.husbandBirthDate ?? '');
      setHusbandPhone(
        activeProfile.userProvidedPhone !== false ? activeProfile.husbandPhone ?? '' : ''
      );
      setHusbandMessengerName(activeProfile.husbandMessengerName ?? '');
      setHusbandEmail(activeProfile.husbandEmail ?? '');

      setWifeFirstName(activeProfile.wifeFirstName ?? '');
      setWifeLastName(activeProfile.wifeLastName ?? '');
      setWifeNickname(activeProfile.wifeNickname ?? activeProfile.wifeFirstName ?? '');
      setWifeBirthDate(activeProfile.wifeBirthDate ?? '');
      setWifePhone(
        activeProfile.userProvidedPhone !== false ? activeProfile.wifePhone ?? '' : ''
      );
      setWifeMessengerName(activeProfile.wifeMessengerName ?? '');
      setWifeEmail(activeProfile.wifeEmail ?? '');

      setChurchWeddingDate(activeProfile.churchWeddingDate ?? '');
      setCivilWeddingDate(activeProfile.civilWeddingDate ?? '');

      // Derive initial given/surname for clergy if only clergyFullName exists
      const rawClergyParts = (activeProfile.clergyFullName ?? '').trim().split(/\s+/);
      const derivedFirst =
        activeProfile.clergyFirstName ??
        (rawClergyParts.length > 1 ? rawClergyParts.slice(0, -1).join(' ') : rawClergyParts[0] ?? '');
      const derivedLast =
        activeProfile.clergyLastName ??
        (rawClergyParts.length > 1 ? rawClergyParts[rawClergyParts.length - 1] : '');

      setReligiousTitle(activeProfile.religiousTitle ?? '');
      setClergyNickname(activeProfile.clergyNickname ?? derivedFirst ?? activeProfile.displayName ?? '');
      setClergyFirstName(derivedFirst);
      setClergyLastName(derivedLast);
      setReligiousOrder(activeProfile.religiousOrder ?? '');
      setClergyBirthDate(activeProfile.clergyBirthDate ?? '');
      setOrdinationOrProfessionDate(activeProfile.ordinationOrProfessionDate ?? '');
      setClergyPhone(
        activeProfile.userProvidedPhone !== false ? activeProfile.clergyPhone ?? '' : ''
      );
      setClergyMessengerName(activeProfile.clergyMessengerName ?? '');
      setClergyEmail(activeProfile.clergyEmail ?? '');
      setCurrentAssignment(activeProfile.currentAssignment ?? '');

      setHomeAddress(
        activeProfile.userProvidedAddress !== false ? activeProfile.homeAddress ?? '' : ''
      );
      setHomeParish(activeProfile.homeParish ?? '');
      setDeeperWeekendDate(activeProfile.deeperWeekendDate ?? '');
      setDeeperWeekendBatchLabel(activeProfile.deeperWeekendBatchLabel ?? '');
      setDeeperVenue(activeProfile.deeperVenue ?? '');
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
    }
  }

  if (!activeProfile) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Card accentStrip="red" className="p-8 text-center space-y-4">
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
        <SignInExperienceCard />
      </div>
    );
  }

  const isCouple = activeProfile.entityType === 'couple';
  const liveDisplayNamePreview = isCouple
    ? formatCoupleDisplayName({
        husbandFirstName,
        husbandNickname,
        husbandLastName,
        wifeFirstName,
        wifeNickname,
        wifeLastName,
      })
    : formatClergyDisplayName({
        religiousTitle,
        clergyFirstName: clergyNickname || clergyFirstName,
        clergyLastName,
        religiousOrder,
        fallback: activeProfile.displayName,
      });

  const warmGreetingName = isCouple
    ? formatCoupleName(
        husbandNickname || activeProfile.husbandNickname || activeProfile.husbandFirstName || 'Husband',
        wifeNickname || activeProfile.wifeNickname || activeProfile.wifeFirstName || 'Wife'
      )
    : liveDisplayNamePreview;

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (isCouple && (!husbandNickname.trim() || !wifeNickname.trim())) return;
    if (!isCouple && !clergyNickname.trim()) return;

    const combinedClergyFullName = [clergyFirstName.trim(), clergyLastName.trim()]
      .filter(Boolean)
      .join(' ');
    const nowIso = new Date().toISOString();
    const userProvidedPhone = isCouple
      ? Boolean(husbandPhone.trim() || wifePhone.trim())
      : Boolean(clergyPhone.trim());
    const userProvidedAddress = Boolean(homeAddress.trim());

    const profilePatch = {
      displayName: liveDisplayNamePreview,
      husbandFirstName: isCouple ? husbandFirstName.trim() || undefined : undefined,
      husbandLastName: isCouple ? husbandLastName.trim() || undefined : undefined,
      husbandNickname: isCouple ? husbandNickname.trim() : undefined,
      husbandBirthDate: isCouple ? husbandBirthDate.trim() || undefined : undefined,
      husbandPhone: isCouple ? husbandPhone.trim() || undefined : undefined,
      husbandMessengerName: isCouple ? husbandMessengerName.trim() || undefined : undefined,
      husbandEmail: isCouple ? husbandEmail.trim() || undefined : undefined,
      wifeFirstName: isCouple ? wifeFirstName.trim() || undefined : undefined,
      wifeLastName: isCouple ? wifeLastName.trim() || undefined : undefined,
      wifeNickname: isCouple ? wifeNickname.trim() : undefined,
      wifeBirthDate: isCouple ? wifeBirthDate.trim() || undefined : undefined,
      wifePhone: isCouple ? wifePhone.trim() || undefined : undefined,
      wifeMessengerName: isCouple ? wifeMessengerName.trim() || undefined : undefined,
      wifeEmail: isCouple ? wifeEmail.trim() || undefined : undefined,
      churchWeddingDate: isCouple ? churchWeddingDate.trim() || undefined : undefined,
      civilWeddingDate: isCouple ? civilWeddingDate.trim() || undefined : undefined,
      religiousTitle: !isCouple ? religiousTitle.trim() || undefined : undefined,
      clergyNickname: !isCouple ? clergyNickname.trim() : undefined,
      clergyFirstName: !isCouple ? clergyFirstName.trim() || undefined : undefined,
      clergyLastName: !isCouple ? clergyLastName.trim() || undefined : undefined,
      clergyFullName: !isCouple ? combinedClergyFullName || undefined : undefined,
      religiousOrder: !isCouple ? religiousOrder.trim() || undefined : undefined,
      clergyBirthDate: !isCouple ? clergyBirthDate.trim() || undefined : undefined,
      ordinationOrProfessionDate: !isCouple
        ? ordinationOrProfessionDate.trim() || undefined
        : undefined,
      clergyPhone: !isCouple ? clergyPhone.trim() || undefined : undefined,
      clergyMessengerName: !isCouple ? clergyMessengerName.trim() || undefined : undefined,
      clergyEmail: !isCouple ? clergyEmail.trim() || undefined : undefined,
      currentAssignment: !isCouple ? currentAssignment.trim() || undefined : undefined,
      homeAddress: homeAddress.trim() || undefined,
      homeParish: homeParish.trim(),
      userProvidedPhone,
      userProvidedAddress,
      phoneConsentTimestamp: userProvidedPhone
        ? activeProfile.phoneConsentTimestamp || nowIso
        : undefined,
      addressConsentTimestamp: userProvidedAddress
        ? activeProfile.addressConsentTimestamp || nowIso
        : undefined,
      retainPhonePostWeekend: userProvidedPhone
        ? activeProfile.retainPhonePostWeekend ?? true
        : false,
      deeperWeekendDate: deeperWeekendDate.trim() || undefined,
      deeperWeekendBatchLabel: deeperWeekendBatchLabel.trim() || undefined,
      deeperVenue: deeperVenue.trim() || undefined,
      preTeamStatus: deeperWeekendDate.trim()
        ? activeProfile.preTeamStatus ?? ('deeper_completed' as const)
        : activeProfile.preTeamStatus,
      dietaryRestrictions: dietaryRestrictions.trim() || 'None',
      medicalMobilityNotes: medicalMobilityNotes.trim() || 'None',
      emergencyContactName: emergencyContactName.trim() || undefined,
      emergencyContactPhone: emergencyContactPhone.trim() || undefined,
      directoryOptIn,
      mediaOptIn,
      preferredCalendarProvider,
      personalCalendarEmail: personalCalendarEmail.trim() || undefined,
    };

    if (isBoardOrZet) {
      updateCommunityProfile(activeProfile.id, profilePatch);
    } else {
      const contactEmail =
        husbandEmail.trim() ||
        wifeEmail.trim() ||
        clergyEmail.trim() ||
        personalCalendarEmail.trim() ||
        undefined;
      submitPillarProposal({
        module: 'community',
        pillarRole: role,
        submittedByName: liveDisplayNamePreview || activeProfile.displayName,
        kind: 'revision',
        title: `Profile Update Request: ${liveDisplayNamePreview || activeProfile.displayName}`,
        targetRecordLabel: activeProfile.displayName,
        targetProfileId: activeProfile.id,
        proposedProfilePatch: profilePatch,
        approverRole: 'zet_or_continuity',
        requesterEmail: contactEmail,
        details: `Requested profile updates for ${liveDisplayNamePreview} (Parish: ${homeParish.trim() || 'unchanged'}, Deeper Weekend: ${deeperWeekendDate.trim() || 'unchanged'}, Mobile: ${husbandPhone || wifePhone || clergyPhone || 'unchanged'}${contactEmail ? `, Email: ${contactEmail}` : ''}). Pending Continuity Pillar (Pillar 3: Community) / ZET approval.`,
      });
    }
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 9000);
  };

  const handleImmediateErase = async (
    field: 'husbandPhone' | 'wifePhone' | 'clergyPhone' | 'homeAddress',
    label: string
  ) => {
    eraseProfileContactField(activeProfile.id, field);
    if (field === 'husbandPhone') setHusbandPhone('');
    if (field === 'wifePhone') setWifePhone('');
    if (field === 'clergyPhone') setClergyPhone('');
    if (field === 'homeAddress') setHomeAddress('');

    await eraseProfileContactFieldInFirestore(activeProfile.id, field, {
      husbandPhone,
      wifePhone,
      clergyPhone,
    }).catch(() => {});

    setErasedBanner(`${label} permanently removed from your portal record (RA 10173 Right to Erasure).`);
    setTimeout(() => setErasedBanner(null), 6000);
  };

  const renderFuzzyHint = (value: string) => {
    const info = describeFuzzyDate(value);
    if (!info.recognized) return null;
    return (
      <p className="text-[11px] font-medium text-[#007a82]">
        ✓ {info.label}
      </p>
    );
  };

  return (
    <div className="mx-auto max-w-4xl min-w-0 space-y-6">
      {/* Shared Original Weekend Banner (unified component; hides redundant Edit button on /my-profile) */}
      {myOriginalWeekend && (
        <OriginalWeekendBanner
          originalWeekend={myOriginalWeekend}
          profile={activeProfile}
          showEditProfileButton={false}
          onOpenWeekendDetail={(id) => setDetailWeekendId(id)}
        />
      )}

      {/* Warm Welcome Banner */}
      <Card className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-52 w-52" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <EntityTagButton
                variant="emerald"
                icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                target={{
                  kind: 'profile',
                  profileId: activeProfile.id,
                  displayName: activeProfile.displayName,
                }}
              >
                Claimed &amp; Verified Self-Service Portal
              </EntityTagButton>
              {activeProfile.maritalStatus === 'widowed' && (
                <EntityTagButton
                  variant="purple"
                  target={{
                    kind: 'info',
                    category: 'memorial continuity',
                    title: 'Solo / In Memoriam',
                    subtitle: formatProfileDirectoryName(activeProfile),
                    summary:
                      'Your profile honors your sacramental bond while keeping you connected to the WWME DOP family.',
                  }}
                >
                  🕊️ Solo / In Memoriam
                </EntityTagButton>
              )}
            </div>
            <h1 className="mt-2 font-heading text-2xl font-semibold text-[#53565A] sm:text-3xl">
              Dearest {activeProfile.maritalStatus === 'widowed' ? formatProfileDirectoryName(activeProfile) : warmGreetingName}, welcome to your WWME DOP profile!
            </h1>
            <div className="mt-4">
              <ProfilePhotoControl
                profileId={activeProfile.id}
                displayName={activeProfile.displayName}
                photoPath={activeProfile.photoPath}
                canEdit={true}
              />
            </div>
            <p className="mt-1 text-sm text-[#53565A]/80">
              Only your preferred {isCouple ? 'nicknames are' : 'nickname is'} required — all other details below are completely optional.
            </p>
            {activeProfile.maritalStatus === 'widowed' && (
              <div className="mt-3 rounded-xl border border-[#D8B4FE] bg-[#F3E8FF]/55 px-3.5 py-2.5 text-xs text-[#6B21A8]">
                🕊️ Sacramentally united with{' '}
                <strong>
                  †
                  {activeProfile.deceasedPartner === 'husband'
                    ? `${activeProfile.husbandNickname || activeProfile.husbandFirstName || 'Husband'} ${activeProfile.husbandLastName || ''}`.trim()
                    : `${activeProfile.wifeNickname || activeProfile.wifeFirstName || 'Wife'} ${activeProfile.wifeLastName || ''}`.trim()}
                </strong>
                {activeProfile.churchWeddingDate ? ` on ${activeProfile.churchWeddingDate}` : ''}. Continuing the journey in community love.
              </div>
            )}
            {isCouple && (
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => setBereavementModalOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D8B4FE] bg-[#F3E8FF]/60 px-3 py-1 text-xs font-semibold text-[#6B21A8] hover:bg-[#F3E8FF] transition-colors"
                >
                  🕊️ Update Marital Status / Report Spousal Passing
                </button>
              </div>
            )}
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
                {claimedProfiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {formatProfileDirectoryName(p)}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>
      </Card>

      {erasedBanner && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{erasedBanner}</span>
        </div>
      )}

      {savedBanner && (
        <div
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold ${
            isBoardOrZet
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-[#F0B323]/60 bg-[#FFFDF7] text-[#7A5800]'
          }`}
        >
          {isBoardOrZet ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <Heart className="mt-0.5 h-4 w-4 shrink-0 text-[#CB333B]" />
          )}
          <span>
            {isBoardOrZet
              ? 'Your WWME DOP profile changes have been saved cleanly.'
              : 'Thanks for submitting these changes! Your profile update has been sent to our Continuity Pillar (Pillar 3: Community) and ZET for approval. We will get back to you by email once your changes are approved and live.'}
          </span>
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
              Locked fields (Original Weekend &amp; Sacramental Status) can only be modified by the Weekend Pillar, Continuity Pillar, or ZET.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
          {(() => {
            const matchedOriginalWeekend = activeProfile.weekendDate
              ? weekends.find(
                  (w) =>
                    w.startDate === activeProfile.weekendDate ||
                    (activeProfile.weekendDate &&
                      w.startDate.slice(0, 7) === activeProfile.weekendDate.slice(0, 7)) ||
                    formatWeekendName(w.startDate).toLowerCase() ===
                      formatWeekendName(activeProfile.weekendDate!).toLowerCase()
                )
              : undefined;

            return (
              <div className="rounded-xl border border-gray-200/70 bg-white p-3 space-y-1.5">
                <span className="text-[#53565A]/70 block">Original Weekend</span>
                {activeProfile.weekendDate || matchedOriginalWeekend ? (
                  <EntityTagButton
                    variant="teal"
                    size="sm"
                    showChevron
                    target={{
                      kind: 'weekend',
                      weekendId: matchedOriginalWeekend?.id,
                      weekendDate: activeProfile.weekendDate ?? matchedOriginalWeekend?.startDate,
                      batchNumber: activeProfile.batchNumber,
                      label: formatWeekendName(
                        activeProfile.weekendDate ?? matchedOriginalWeekend?.startDate ?? ''
                      ),
                    }}
                  >
                    {formatWeekendName(
                      activeProfile.weekendDate ?? matchedOriginalWeekend?.startDate ?? ''
                    )}
                  </EntityTagButton>
                ) : (
                  <p className="text-sm font-semibold text-[#53565A]">Recorded by Secretariat</p>
                )}
              </div>
            );
          })()}
          <div className="rounded-xl border border-gray-200/70 bg-white p-3 space-y-1">
            <span className="text-[#53565A]/70 block">Weekend Date</span>
            <p className="text-sm font-semibold text-[#53565A]">
              {activeProfile.weekendDate || 'Recorded by Secretariat'}
            </p>
          </div>
          <div className="rounded-xl border border-gray-200/70 bg-white p-3 space-y-1.5">
            <span className="text-[#53565A]/70 block">Official Member Status</span>
            <EntityTagButton
              variant="default"
              size="sm"
              onClick={() =>
                openTagPopup({
                  kind: 'info',
                  category: 'official member status',
                  title: MEMBER_STATUS_LABELS[activeProfile.memberStatus],
                  subtitle: formatProfileDirectoryName(activeProfile),
                  summary:
                    'Locked sacramental and roster status managed by Weekend Pillar, Continuity Pillar, or ZET.',
                })
              }
            >
              {MEMBER_STATUS_LABELS[activeProfile.memberStatus]}
            </EntityTagButton>
          </div>
        </CardContent>
      </Card>

      {/* Editable Self-Service Form */}
      <form onSubmit={handleSave} className="space-y-6">
        <Card accentStrip="red">
          <CardHeader>
            <CardTitle>
              {isCouple ? 'Couple Name & Contact Details' : 'Priest / Religious Name & Contact Details'}
            </CardTitle>
            <CardDescription>
              {isCouple
                ? 'Only your nicknames are required. Government names, surnames, and contact details are optional.'
                : 'Only your preferred nickname is required. Government name, surname, and contact details are optional.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Nickname & Display Name Explanation Banner */}
            <div className="rounded-xl border border-[#CB333B]/25 bg-[#CB333B]/[0.04] p-4 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-[#CB333B] flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5 fill-[#CB333B]" />
                  {isCouple
                    ? 'Only Your Nicknames Are Required'
                    : 'Only Your Preferred Nickname Is Required'}
                </p>
                <span className="rounded-full bg-white border border-[#CB333B]/25 px-3 py-0.5 text-[11px] font-semibold text-[#53565A]">
                  Displayed as: <strong className="text-[#CB333B]">{liveDisplayNamePreview}</strong>
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-[#53565A]/85">
                {isCouple
                  ? 'Your nicknames are what you will be known by in the WWME community and how your couple name will be displayed across the portal. Your government/legal names, surnames (which are never assumed to be the husband’s surname), and everything else on this page are completely optional.'
                  : 'Your preferred nickname is what you will be known by in the WWME community and how your name will be displayed across the portal. Your government/legal name, surname, title, congregation/order, and everything else on this page are completely optional.'}
              </p>
            </div>

            {/* Optional Opt-In Contact Details & Right to Erasure Notice */}
            <div className="rounded-xl border border-[#00A3AD]/30 bg-[#00A3AD]/[0.05] px-4 py-3 text-[11px] text-[#005f66] leading-relaxed space-y-1">
              <p>
                <strong className="font-semibold">Optional — Opt-In Only:</strong> We do not store
                your home address or mobile number unless you choose to provide them. You can remove
                them anytime.
              </p>
              <p className="text-[#005f66]/85">
                For Presenting Teams, Admin Couples, and ZET/NET leaders, mobile numbers remain
                optional, though sharing one helps Retreat Houses and Weekend teams coordinate
                logistics smoothly.
              </p>
            </div>

            {isCouple ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2.5 rounded-xl border border-gray-100 bg-[#FAFAF8] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#CB333B]">
                    Husband
                  </p>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#CB333B]">
                      Preferred Nickname * (Required)
                    </label>
                    <Input
                      required
                      placeholder="Nickname (how you will be known) *"
                      value={husbandNickname}
                      onChange={(e) => setHusbandNickname(e.target.value)}
                    />
                  </div>
                  <Input
                    placeholder="Government / First Name (Optional)"
                    value={husbandFirstName}
                    onChange={(e) => setHusbandFirstName(e.target.value)}
                  />
                  <Input
                    placeholder="Surname (Optional)"
                    value={husbandLastName}
                    onChange={(e) => setHusbandLastName(e.target.value)}
                  />
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[11px] font-medium text-[#53565A]/80">
                        Cellphone Number (Optional — Opt-In Only)
                      </label>
                      {husbandPhone.trim() && (
                        <button
                          type="button"
                          onClick={() => void handleImmediateErase('husbandPhone', "Husband's mobile number")}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-red-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#CB333B] hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          Remove from Record
                        </button>
                      )}
                    </div>
                    <PhoneInputWithCountryCode
                      ariaLabel="Husband mobile number"
                      placeholder="Optional — Opt-In Only"
                      value={husbandPhone}
                      onChange={setHusbandPhone}
                    />
                  </div>
                  <Input
                    placeholder="Facebook Messenger Name (Optional)"
                    value={husbandMessengerName}
                    onChange={(e) => setHusbandMessengerName(e.target.value)}
                  />
                  <Input
                    type="email"
                    placeholder="Email Address (Optional)"
                    value={husbandEmail}
                    onChange={(e) => setHusbandEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-2.5 rounded-xl border border-gray-100 bg-[#FAFAF8] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7000]">
                    Wife
                  </p>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#9A7000]">
                      Preferred Nickname * (Required)
                    </label>
                    <Input
                      required
                      placeholder="Nickname (how you will be known) *"
                      value={wifeNickname}
                      onChange={(e) => setWifeNickname(e.target.value)}
                    />
                  </div>
                  <Input
                    placeholder="Government / First Name (Optional)"
                    value={wifeFirstName}
                    onChange={(e) => setWifeFirstName(e.target.value)}
                  />
                  <Input
                    placeholder="Surname (Optional — own or married surname)"
                    value={wifeLastName}
                    onChange={(e) => setWifeLastName(e.target.value)}
                  />
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[11px] font-medium text-[#53565A]/80">
                        Cellphone Number (Optional — Opt-In Only)
                      </label>
                      {wifePhone.trim() && (
                        <button
                          type="button"
                          onClick={() => void handleImmediateErase('wifePhone', "Wife's mobile number")}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-red-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#CB333B] hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          Remove from Record
                        </button>
                      )}
                    </div>
                    <PhoneInputWithCountryCode
                      ariaLabel="Wife mobile number"
                      placeholder="Optional — Opt-In Only"
                      value={wifePhone}
                      onChange={setWifePhone}
                    />
                  </div>
                  <Input
                    placeholder="Facebook Messenger Name (Optional)"
                    value={wifeMessengerName}
                    onChange={(e) => setWifeMessengerName(e.target.value)}
                  />
                  <Input
                    type="email"
                    placeholder="Email Address (Optional)"
                    value={wifeEmail}
                    onChange={(e) => setWifeEmail(e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-semibold text-[#CB333B]">
                    Preferred Nickname / Name * (Required — how you will be known)
                  </label>
                  <Input
                    required
                    placeholder="e.g., Fr. Edgar, Fr. Ricky, or Sr. Tess *"
                    value={clergyNickname}
                    onChange={(e) => setClergyNickname(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#53565A]">
                    Title <span className="font-normal text-[#53565A]/60">(Optional)</span>
                  </label>
                  <Input
                    placeholder="e.g., Rev. Fr., Msgr., Sr., Bro."
                    value={religiousTitle}
                    onChange={(e) => setReligiousTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#53565A]">
                    Government / Legal Given Name <span className="font-normal text-[#53565A]/60">(Optional)</span>
                  </label>
                  <Input
                    placeholder="e.g., Edgar or Ricky (optional)"
                    value={clergyFirstName}
                    onChange={(e) => setClergyFirstName(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#53565A]">
                    Surname <span className="font-normal text-[#53565A]/60">(Optional)</span>
                  </label>
                  <Input
                    placeholder="Surname (optional)"
                    value={clergyLastName}
                    onChange={(e) => setClergyLastName(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#53565A]">
                    Congregation / Order <span className="font-normal text-[#53565A]/60">(Optional)</span>
                  </label>
                  <Input
                    placeholder="e.g., Diocesan, CM, SDB, OSB, FMA"
                    value={religiousOrder}
                    onChange={(e) => setReligiousOrder(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-[#53565A]">
                      Cellphone Number{' '}
                      <span className="font-normal text-[#53565A]/60">(Optional — Opt-In Only)</span>
                    </label>
                    {clergyPhone.trim() && (
                      <button
                        type="button"
                        onClick={() => void handleImmediateErase('clergyPhone', 'Mobile number')}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-red-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#CB333B] hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                        Remove from Record
                      </button>
                    )}
                  </div>
                  <PhoneInputWithCountryCode
                    ariaLabel="Clergy mobile number"
                    placeholder="Optional — Opt-In Only"
                    value={clergyPhone}
                    onChange={setClergyPhone}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#53565A]">
                    Facebook Messenger Name <span className="font-normal text-[#53565A]/60">(Optional)</span>
                  </label>
                  <Input
                    placeholder="Facebook Messenger name (optional)"
                    value={clergyMessengerName}
                    onChange={(e) => setClergyMessengerName(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#53565A]">
                    Email Address <span className="font-normal text-[#53565A]/60">(Optional)</span>
                  </label>
                  <Input
                    type="email"
                    placeholder="Email (optional)"
                    value={clergyEmail}
                    onChange={(e) => setClergyEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#53565A]">
                    Current Parish / Convent Assignment <span className="font-normal text-[#53565A]/60">(Optional)</span>
                  </label>
                  <Input
                    placeholder="Current Parish / Convent Assignment (optional)"
                    value={currentAssignment}
                    onChange={(e) => setCurrentAssignment(e.target.value)}
                  />
                </div>
              </div>
            )}

            {/* Optional Celebration & Milestone Dates (Fuzzy Date Support + Pastoral Greeting Notice) */}
            <div className="rounded-xl border border-[#F0B323]/45 bg-[#F0B323]/[0.08] p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <Sparkles className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-950 space-y-0.5">
                  <p className="font-semibold">
                    Optional Celebration Dates &amp; Community Greetings
                  </p>
                  <p className="text-[11px] leading-relaxed text-amber-900/90">
                    {isCouple
                      ? 'Sharing your wedding anniversary and birthdays is completely optional. If you choose to share these details, WWME DOP may send you warm greetings on your special day (Happy Anniversary, Happy Birthday, etc.).'
                      : 'Sharing your birthday and ordination / religious profession anniversary is completely optional. If you choose to share these details, WWME DOP may send you warm greetings on your special day (Happy Birthday, Happy Ordination / Vows Anniversary, etc.).'}{' '}
                    <strong>Flexible dates are welcome:</strong> enter a full date (e.g.,{' '}
                    <code className="font-mono">June 14, 1998</code>), just month &amp; day (
                    <code className="font-mono">June 14</code> or <code className="font-mono">06/14</code>), or just month &amp; year (
                    <code className="font-mono">June 1998</code>).
                  </p>
                </div>
              </div>

              {isCouple ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#53565A]">
                      Church Wedding Anniversary{' '}
                      <span className="font-normal text-[#53565A]/60">(Optional)</span>
                    </label>
                    <Input
                      type="text"
                      placeholder="e.g., June 14, June 1998, or 1998-06-14"
                      value={churchWeddingDate}
                      onChange={(e) => setChurchWeddingDate(e.target.value)}
                    />
                    {renderFuzzyHint(churchWeddingDate)}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#53565A]">
                      Civil Wedding Anniversary{' '}
                      <span className="font-normal text-[#53565A]/60">(Optional)</span>
                    </label>
                    <Input
                      type="text"
                      placeholder="e.g., May 10, May 1997, or 1997-05-10"
                      value={civilWeddingDate}
                      onChange={(e) => setCivilWeddingDate(e.target.value)}
                    />
                    {renderFuzzyHint(civilWeddingDate)}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#53565A]">
                      Husband&apos;s Birthday{' '}
                      <span className="font-normal text-[#53565A]/60">(Optional)</span>
                    </label>
                    <Input
                      type="text"
                      placeholder="e.g., March 22, Mar 1974, or 03/22"
                      value={husbandBirthDate}
                      onChange={(e) => setHusbandBirthDate(e.target.value)}
                    />
                    {renderFuzzyHint(husbandBirthDate)}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#53565A]">
                      Wife&apos;s Birthday{' '}
                      <span className="font-normal text-[#53565A]/60">(Optional)</span>
                    </label>
                    <Input
                      type="text"
                      placeholder="e.g., October 8, Oct 1976, or 10/08"
                      value={wifeBirthDate}
                      onChange={(e) => setWifeBirthDate(e.target.value)}
                    />
                    {renderFuzzyHint(wifeBirthDate)}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#53565A]">
                      Birthday{' '}
                      <span className="font-normal text-[#53565A]/60">(Optional)</span>
                    </label>
                    <Input
                      type="text"
                      placeholder="e.g., April 15, Apr 1972, or 04/15"
                      value={clergyBirthDate}
                      onChange={(e) => setClergyBirthDate(e.target.value)}
                    />
                    {renderFuzzyHint(clergyBirthDate)}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#53565A]">
                      Ordination / First Vows Anniversary{' '}
                      <span className="font-normal text-[#53565A]/60">(Optional)</span>
                    </label>
                    <Input
                      type="text"
                      placeholder="e.g., December 8, Dec 2001, or 12/08"
                      value={ordinationOrProfessionDate}
                      onChange={(e) => setOrdinationOrProfessionDate(e.target.value)}
                    />
                    {renderFuzzyHint(ordinationOrProfessionDate)}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Home Parish</label>
                <Input
                  value={homeParish}
                  onChange={(e) => setHomeParish(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#53565A]">
                    Residential Address{' '}
                    <span className="font-normal text-[#53565A]/65">(Optional — Opt-In Only)</span>
                  </label>
                  {homeAddress.trim() && (
                    <button
                      type="button"
                      onClick={() => void handleImmediateErase('homeAddress', 'Residential address')}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-red-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#CB333B] hover:bg-red-50"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remove from Record
                    </button>
                  )}
                </div>
                <Input
                  placeholder="Optional — Opt-In Only (we do not store unless you share)"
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

        {/* National Deeper Weekend Attended (Optional) */}
        <Card accentStrip="yellow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-[#F0B323]" />
              National Deeper Weekend Attended (Optional)
            </CardTitle>
            <CardDescription>
              If {isCouple ? 'you have' : 'you have'} attended a National Deeper Weekend, enter the date (and optional batch/venue) below.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-[#53565A]">
                Deeper Weekend Date
              </label>
              <Input
                value={deeperWeekendDate}
                onChange={(e) => setDeeperWeekendDate(e.target.value)}
                placeholder="e.g., 2025-11-14 or Nov 2025"
              />
              {renderFuzzyHint(deeperWeekendDate)}
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-[#53565A]">
                Batch Label (optional)
              </label>
              <Input
                value={deeperWeekendBatchLabel}
                onChange={(e) => setDeeperWeekendBatchLabel(e.target.value)}
                placeholder="e.g., National Deeper Batch 48"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-[#53565A]">
                Retreat Venue (optional)
              </label>
              <Input
                value={deeperVenue}
                onChange={(e) => setDeeperVenue(e.target.value)}
                placeholder="e.g., Maryridge Retreat House, Tagaytay"
              />
            </div>
          </CardContent>
        </Card>

        {/* Preferred Conversational Dialect (Multi-Dialect Engine) */}
        <Card accentStrip="teal">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-montserrat-medium">
              <Sparkles className="h-4 w-4 text-[#00A3AD]" />
              {getDialectCopy(activeProfile.spokenDialect ?? 'english').preferredDialectHeading}
            </CardTitle>
            <CardDescription className="font-montserrat-light">
              {getDialectCopy(activeProfile.spokenDialect ?? 'english').preferredDialectHelper}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2 text-xs">
            {SUPPORTED_DIALECTS.map((d) => {
              const isSelected = (activeProfile.spokenDialect ?? 'english') === d.code;
              return (
                <button
                  key={d.code}
                  type="button"
                  onClick={() => {
                    useCommunioStore.getState().setActiveDialect(d.code as SupportedDialect);
                  }}
                  className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-montserrat-medium transition-colors ${
                    isSelected
                      ? 'border-[#00A3AD] bg-[#00A3AD] text-white shadow-2xs'
                      : 'border-slate-200 bg-white text-[#53565A] hover:border-[#00A3AD]/50'
                  }`}
                >
                  {d.label}
                  <span className="ml-1.5 text-[10px] opacity-75">({d.regionHint})</span>
                </button>
              );
            })}
          </CardContent>
        </Card>

        {/* Sign-In Experience (Post-Login Choice vs. Standalone /dialogue vs. Full Portal) */}
        <SignInExperienceCard />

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
                    : 'Recorded upon profile registration'}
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
            ← Back to Home
          </Link>
          <Button type="submit" variant="primary">
            <Save className="h-4 w-4" />
            {isCouple ? 'Save Our Profile' : 'Save My Profile'}
          </Button>
        </div>
      </form>

      {/* Add / Review Weekends Presented (with Archive Matching & ZET/Board Verification) */}
      <PresentedWeekendsProfileCard />

      {/* National Deeper Weekend Formation Milestone Card */}
      <DeeperFormationMilestoneCard profile={activeProfile} />

      {/* Sacramental Witness & Presenting Team Affirmation Card */}
      <PresentingAffirmationCard />

      {/* Bereavement & Memorial Honors Transition Modal */}
      <ReportSpousalPassingModal
        open={bereavementModalOpen}
        onClose={() => setBereavementModalOpen(false)}
        profile={activeProfile}
      />

      {/* Original Weekend Detail Pop-Up */}
      <WeekendDetailModal
        weekendId={detailWeekendId}
        canEdit={canEditWeekend}
        onClose={() => setDetailWeekendId(null)}
      />
    </div>
  );
}
