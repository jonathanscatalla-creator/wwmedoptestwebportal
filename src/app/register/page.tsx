'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Church,
  Heart,
  ShieldCheck,
  Sparkles,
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
  Select,
  WwmeWatermark,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { ParishSelect } from '@/components/ui/ParishSelect';
import { PhoneInputWithCountryCode } from '@/components/ui/PhoneInputWithCountryCode';
import { useCommunioStore } from '@/store/useCommunioStore';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { createSelfRegisteredProfileInFirestore } from '@/lib/firebase-sync';
import { usePrivacyModal } from '@/hooks/usePrivacyModal';
import {
  describeFuzzyDate,
  formatClergyDisplayName,
  formatCoupleDisplayName,
  formatWidowedDisplayName,
} from '@/lib/utils';
import { DOP_PARISHES, DOP_VICARIATES } from '@/lib/parishes';
import { RELIGIOUS_VOCATION_LABELS } from '@/lib/profiles-seed';
import type { CommunityProfile, ProfileEntityType, ReligiousVocation } from '@/types/communio';

function PublicRegisterContent() {
  const searchParams = useSearchParams();
  const prefillEmail = searchParams.get('email') ?? '';
  const isFromNewLogin = searchParams.get('new') === '1';

  const openPrivacyModal = usePrivacyModal((s) => s.openPrivacyModal);
  const { firebaseUser, registerEmailPasswordAccount } = useFirebaseAuth();
  const registerNewMember = useCommunioStore((s) => s.registerNewMember);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const registeredAccounts = useCommunioStore((s) => s.registeredAccounts);

  const [entityType, setEntityType] = useState<ProfileEntityType>('couple');
  const [maritalStatus, setMaritalStatus] = useState<'active_married' | 'widowed'>('active_married');
  const [deceasedPartner, setDeceasedPartner] = useState<'husband' | 'wife'>('husband');
  const [dateOfPassing, setDateOfPassing] = useState('');
  const [emailDraft, setEmailDraft] = useState<string | null>(null);
  const email = emailDraft ?? prefillEmail;
  const setEmail = (next: string) => setEmailDraft(next);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Couple fields (optional independent surnames)
  const [husbandFirst, setHusbandFirst] = useState('');
  const [husbandLast, setHusbandLast] = useState('');
  const [husbandNick, setHusbandNick] = useState('');
  const [husbandBirthDate, setHusbandBirthDate] = useState('');
  const [husbandPhone, setHusbandPhone] = useState('');

  const [wifeFirst, setWifeFirst] = useState('');
  const [wifeLast, setWifeLast] = useState('');
  const [wifeNick, setWifeNick] = useState('');
  const [wifeBirthDate, setWifeBirthDate] = useState('');
  const [wifePhone, setWifePhone] = useState('');

  const [churchWeddingDate, setChurchWeddingDate] = useState('');
  const [civilWeddingDate, setCivilWeddingDate] = useState('');

  // Clergy / Religious fields (optional surname)
  const [religiousTitle, setReligiousTitle] = useState('Rev. Fr.');
  const [religiousVocation, setReligiousVocation] = useState<ReligiousVocation>('diocesan_priest');
  const [religiousOrder, setReligiousOrder] = useState('Diocesan (DOP)');
  const [clergyFirstName, setClergyFirstName] = useState('');
  const [clergyLastName, setClergyLastName] = useState('');
  const [clergyBirthDate, setClergyBirthDate] = useState('');
  const [clergyPhone, setClergyPhone] = useState('');
  const [ordinationDate, setOrdinationDate] = useState('');
  const [currentAssignment, setCurrentAssignment] = useState('');

  // Parish & WWME Status
  const [homeParish, setHomeParish] = useState(DOP_PARISHES[0]);
  const [vicariate, setVicariate] = useState(DOP_VICARIATES[0]);
  const [shareAddressOptIn, setShareAddressOptIn] = useState(false);
  const [homeAddress, setHomeAddress] = useState('');
  const [retainPhonePostWeekend, setRetainPhonePostWeekend] = useState(false);
  const [wwmeTrack, setWwmeTrack] = useState<'candidate' | 'encountered'>('candidate');

  // Conditional: Candidate vs Encountered
  const [sponsoringCouple, setSponsoringCouple] = useState('');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [dietaryRestrictions, setDietaryRestrictions] = useState('');
  const [medicalMobilityNotes, setMedicalMobilityNotes] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [originalWeekendVenue, setOriginalWeekendVenue] = useState('');

  // Mandatory RA 10173 consent
  const [consentChecked, setConsentChecked] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [submittedName, setSubmittedName] = useState<string | null>(null);

  const normStr = (raw: string) =>
    raw
      .replace(/[❤️♥❤&+]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();

  const findExistingRegisteredProfile = (candidateEmail: string, candidateName: string) => {
    const cleanEmail = candidateEmail.trim().toLowerCase();
    const cleanName = normStr(candidateName);

    return communityProfiles.find((p) => {
      if (p.approvalStatus === 'rejected') return false;
      const emails = [p.husbandEmail, p.wifeEmail, p.clergyEmail]
        .filter(Boolean)
        .map((e) => e!.trim().toLowerCase());
      const alreadyRegistered =
        p.isClaimed ||
        Boolean(p.claimedAt) ||
        p.id === 'cp-master-zet' ||
        registeredAccounts.some((a) => a.profileId === p.id || emails.includes(a.email.toLowerCase()));
      if (!alreadyRegistered) return false;

      if (cleanEmail && emails.includes(cleanEmail)) return true;
      if (cleanName.length >= 4) {
        const pNorm = normStr(p.displayName);
        if (pNorm === cleanName) return true;
        const pCoupleNick = normStr(
          [p.husbandNickname || p.husbandFirstName, p.wifeNickname || p.wifeFirstName]
            .filter(Boolean)
            .join(' ')
        );
        if (pCoupleNick.length >= 4 && (cleanName.includes(pCoupleNick) || pCoupleNick.includes(cleanName))) {
          return true;
        }
      }
      return false;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const isCouple = entityType === 'couple';
    const isWidowed = isCouple && maritalStatus === 'widowed';

    // Candidate Intake Guardrail: Widowed individuals cannot register as a Candidate Couple
    if (isWidowed && wwmeTrack === 'candidate') {
      setError(
        'An original Marriage Encounter Weekend requires both living spouses. Widowed spouses enter the portal as an Encountered Community Member honoring their past Weekend with their late spouse.'
      );
      setWwmeTrack('encountered');
      return;
    }

    const hNick = husbandNick.trim() || husbandFirst.trim();
    const wNick = wifeNick.trim() || wifeFirst.trim();
    const displayName = isCouple
      ? isWidowed
        ? formatWidowedDisplayName({
            deceasedPartner,
            husbandFirstName: husbandFirst,
            husbandNickname: hNick,
            husbandLastName: husbandLast,
            wifeFirstName: wifeFirst,
            wifeNickname: wNick,
            wifeLastName: wifeLast,
          })
        : formatCoupleDisplayName({
            husbandFirstName: husbandFirst,
            husbandNickname: hNick,
            husbandLastName: husbandLast,
            wifeFirstName: wifeFirst,
            wifeNickname: wNick,
            wifeLastName: wifeLast,
          })
      : formatClergyDisplayName({
          religiousTitle,
          clergyFirstName,
          clergyLastName,
          religiousOrder:
            religiousOrder && !religiousOrder.toLowerCase().includes('diocesan')
              ? religiousOrder.split(' ')[0]
              : '',
        });

    const existingRegistered = findExistingRegisteredProfile(email, displayName);
    if (existingRegistered) {
      setError(
        `Good news — you already have a registered profile (${existingRegistered.displayName}) on the WWME DOP Web Portal! Please go to the Sign In page instead of registering again.`
      );
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!consentChecked) {
      setError('You must accept the RA 10173 Privacy Consent statement to submit your registration.');
      return;
    }

    // Mobile numbers are strictly Optional — Opt-In Only (validate format only if user voluntarily enters one)
    const isValidOptionalMobile = (phone: string) =>
      !phone.trim() || phone.replace(/\D/g, '').length >= 7;
    if (entityType === 'couple') {
      if (!isValidOptionalMobile(husbandPhone)) {
        setError('If providing a Husband mobile number, please enter a valid number with country code.');
        return;
      }
      if (!isValidOptionalMobile(wifePhone)) {
        setError('If providing a Wife mobile number, please enter a valid number with country code.');
        return;
      }
    } else if (!isValidOptionalMobile(clergyPhone)) {
      setError('If providing a mobile number, please enter a valid number with country code.');
      return;
    }

    const combinedClergyFullName = [clergyFirstName.trim(), clergyLastName.trim()]
      .filter(Boolean)
      .join(' ');
    const nowIso = new Date().toISOString();
    const userProvidedPhone = isCouple
      ? Boolean(husbandPhone.trim() || wifePhone.trim())
      : Boolean(clergyPhone.trim());
    const userProvidedAddress = Boolean(shareAddressOptIn && homeAddress.trim());

    const profilePayload: Omit<CommunityProfile, 'id' | 'updatedAt' | 'approvalStatus'> = {
      entityType,
      displayName,
      maritalStatus: isCouple ? maritalStatus : 'active_married',
      deceasedPartner: isWidowed ? deceasedPartner : 'none',
      dateOfPassing: isWidowed ? dateOfPassing.trim() || undefined : undefined,
      survivingSpousePhone:
        isWidowed && userProvidedPhone
          ? (deceasedPartner === 'husband' ? wifePhone : husbandPhone).trim() || undefined
          : undefined,
      survivingSpouseEmail: isWidowed ? email.trim() : undefined,
      husbandFirstName: isCouple ? husbandFirst.trim() : undefined,
      husbandLastName: isCouple ? husbandLast.trim() || undefined : undefined,
      husbandNickname: isCouple ? hNick : undefined,
      husbandBirthDate: isCouple ? husbandBirthDate.trim() || undefined : undefined,
      husbandPhone: isCouple ? husbandPhone.trim() || undefined : undefined,
      husbandEmail: isCouple && (!isWidowed || deceasedPartner === 'wife') ? email.trim() : undefined,
      wifeFirstName: isCouple ? wifeFirst.trim() : undefined,
      wifeLastName: isCouple ? wifeLast.trim() || undefined : undefined,
      wifeNickname: isCouple ? wNick : undefined,
      wifeBirthDate: isCouple ? wifeBirthDate.trim() || undefined : undefined,
      wifePhone: isCouple ? wifePhone.trim() || undefined : undefined,
      wifeEmail: isCouple && (!isWidowed || deceasedPartner === 'husband') ? email.trim() : undefined,
      churchWeddingDate: isCouple ? churchWeddingDate.trim() || undefined : undefined,
      civilWeddingDate: isCouple ? civilWeddingDate.trim() || undefined : undefined,
      religiousTitle: !isCouple ? religiousTitle.trim() : undefined,
      religiousVocation: !isCouple ? religiousVocation : undefined,
      religiousOrder: !isCouple ? religiousOrder.trim() : undefined,
      clergyFirstName: !isCouple ? clergyFirstName.trim() : undefined,
      clergyLastName: !isCouple ? clergyLastName.trim() || undefined : undefined,
      clergyFullName: !isCouple ? combinedClergyFullName : undefined,
      clergyBirthDate: !isCouple ? clergyBirthDate.trim() || undefined : undefined,
      clergyPhone: !isCouple ? clergyPhone.trim() || undefined : undefined,
      clergyEmail: !isCouple ? email.trim() : undefined,
      ordinationOrProfessionDate: !isCouple ? ordinationDate.trim() || undefined : undefined,
      currentAssignment: !isCouple ? currentAssignment.trim() : undefined,
      homeParish,
      vicariate,
      homeAddress: userProvidedAddress ? homeAddress.trim() : undefined,
      memberStatus: wwmeTrack,
      sponsoringCouple: wwmeTrack === 'candidate' ? sponsoringCouple.trim() || undefined : undefined,
      emergencyContactName: wwmeTrack === 'candidate' ? emergencyName.trim() || undefined : undefined,
      emergencyContactPhone:
        wwmeTrack === 'candidate' && emergencyPhone.trim()
          ? emergencyPhone.trim()
          : undefined,
      dietaryRestrictions: dietaryRestrictions.trim() || 'None',
      medicalMobilityNotes: medicalMobilityNotes.trim() || 'None',
      batchNumber: wwmeTrack === 'encountered' && batchNumber ? Number(batchNumber) : undefined,
      originalWeekendVenue: wwmeTrack === 'encountered' ? originalWeekendVenue.trim() || undefined : undefined,
      isClaimed: true,
      consentGiven: true,
      consentTimestamp: nowIso,
      userProvidedPhone,
      userProvidedAddress,
      phoneConsentTimestamp: userProvidedPhone ? nowIso : undefined,
      addressConsentTimestamp: userProvidedAddress ? nowIso : undefined,
      retainPhonePostWeekend:
        wwmeTrack === 'candidate' ? retainPhonePostWeekend : userProvidedPhone,
      directoryOptIn: true,
      mediaOptIn: true,
    };

    const cleanEmail = email.trim().toLowerCase();
    const newProfileId = `cp-reg-${Date.now()}`;
    const cloudProfile: CommunityProfile = {
      ...profilePayload,
      id: newProfileId,
      approvalStatus: 'pending_review',
      updatedAt: nowIso.slice(0, 10),
    };

    setSubmitting(true);
    try {
      const sameSignedInUser =
        firebaseUser?.uid && (firebaseUser.email ?? '').trim().toLowerCase() === cleanEmail;

      if (sameSignedInUser && firebaseUser?.uid) {
        await createSelfRegisteredProfileInFirestore(cloudProfile, firebaseUser.uid, {
          email: cleanEmail,
          displayName,
        });
        setVerificationSent(false);
      } else {
        const authRes = await registerEmailPasswordAccount(
          cleanEmail,
          password,
          async (newUid) => {
            await createSelfRegisteredProfileInFirestore(cloudProfile, newUid, {
              email: cleanEmail,
              displayName,
            });
          }
        );
        if (!authRes.ok) {
          setSubmitting(false);
          setError(
            authRes.error ??
              'Could not create your portal account in Firebase. Please check your email and try again.'
          );
          return;
        }
        setVerificationSent(Boolean(authRes.verificationEmailSent));
      }
    } catch (err) {
      console.error('Failed to persist community registration to Firestore:', err);
      setSubmitting(false);
      setError(
        'We could not save your registration to the WWME DOP Portal right now. Please check your internet connection and try again.'
      );
      return;
    }

    const result = registerNewMember(profilePayload, { email: cleanEmail, password });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error ?? 'Registration failed.');
      return;
    }

    setSubmittedName(displayName);
  };

  if (submittedName) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <Card accentStrip="teal">
          <CardContent className="flex flex-col items-center py-10 text-center space-y-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <EntityTagButton
              variant="yellow"
              size="sm"
              target={{
                kind: 'info',
                category: 'registration review',
                title: 'Submitted for Pillar Review',
                subtitle: wwmeTrack === 'candidate' ? 'Weekend Pillar Review' : 'Continuity Pillar Review',
                summary: 'New community registrations are verified by the assigned Pillar and Zone Ecclesial Team (ZET) before directory publication.',
              }}
            >
              Submitted for Pillar Review
            </EntityTagButton>
            <h1 className="font-heading text-2xl font-semibold text-[#53565A]">
              Welcome, {submittedName}!
            </h1>
            <p className="max-w-md text-sm text-[#53565A]/80">
              Your registration has been saved to the WWME DOP Portal and flagged for review by our{' '}
              <strong>
                {wwmeTrack === 'candidate' ? 'Weekend Pillar' : 'Continuity Pillar'}
              </strong>{' '}
              and <strong>Zone Ecclesial Team (ZET)</strong>.
            </p>
            {verificationSent && (
              <p className="max-w-md rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                We sent a verification link to <strong>{email.trim()}</strong>. Please click that link in your inbox before signing in.
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
              <Link
                href="/roster?tab=pending"
                className="inline-flex items-center justify-center rounded-full bg-[#CB333B] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#B02A31]"
              >
                View Pending Verification Queue
              </Link>
              <Link
                href="/login"
                className="text-xs font-semibold text-[#53565A] hover:text-[#CB333B] hover:underline"
              >
                Go to Sign In
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Branded Header */}
      <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-52 w-52" />
        <div className="relative space-y-1.5">
          <EntityTagButton
            variant="red"
            size="sm"
            icon={<UserPlus className="h-3.5 w-3.5" />}
            target={{
              kind: 'info',
              category: 'community registration',
              title: 'WWME Diocese of Parañaque Registration',
              summary: 'Married and candidate couples share one unified conjugal entry; priests and consecrated religious register individually.',
            }}
          >
            WWME Diocese of Parañaque Registration
          </EntityTagButton>
          <h1 className="font-heading text-2xl font-semibold text-[#53565A] sm:text-3xl">
            Create Your WWME Community Profile
          </h1>
          <p className="text-sm text-[#53565A]/80">
            Married and candidate couples register together as <strong>1 unified conjugal entry</strong>; priests and consecrated religious register as <strong>1 individual entry</strong>.
          </p>
          {isFromNewLogin && prefillEmail && (
            <div className="mt-3 rounded-xl border border-[#F0B323]/60 bg-[#F0B323]/15 px-4 py-2.5 text-xs text-[#7A5800]">
              Welcome! <strong>{prefillEmail}</strong> is a new login — complete your WWME DOP profile below to finish creating your account.
            </div>
          )}
        </div>
      </div>

      {/* Dual Registration Selection */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setEntityType('couple')}
          className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 text-left transition-all ${
            entityType === 'couple'
              ? 'border-[#CB333B] bg-[#CB333B]/8 shadow-xs'
              : 'border-gray-200 bg-white hover:border-[#CB333B]/40'
          }`}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#CB333B]/10 text-[#CB333B]">
            <Heart className="h-5 w-5" />
          </span>
          <div>
            <p className="font-heading text-sm font-semibold text-[#53565A]">
              Married / Candidate Couple
            </p>
            <p className="text-xs text-[#53565A]/75">1 unified conjugal entry</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setEntityType('clergy_religious')}
          className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 text-left transition-all ${
            entityType === 'clergy_religious'
              ? 'border-[#F0B323] bg-[#F0B323]/15 shadow-xs'
              : 'border-gray-200 bg-white hover:border-[#F0B323]/60'
          }`}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0B323]/20 text-[#9A7000]">
            <Church className="h-5 w-5" />
          </span>
          <div>
            <p className="font-heading text-sm font-semibold text-[#53565A]">
              Priest or Consecrated Religious
            </p>
            <p className="text-xs text-[#53565A]/75">1 individual clergy/religious entry</p>
          </div>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-[#CB333B]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Scenario A: Marital Status Selector for Couples (Active Married vs. Widowed / Solo Encountered) */}
        {entityType === 'couple' && (
          <Card accentStrip="yellow">
            <CardHeader>
              <CardTitle className="text-base">Marital Status (Unified Conjugal Record)</CardTitle>
              <CardDescription>
                In WWME, once encountered, always family. Widowed spouses retain their unified couple record honored as &ldquo;[Surviving] of †[Deceased]&rdquo;.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMaritalStatus('active_married')}
                  className={`cursor-pointer rounded-xl border px-3.5 py-2.5 text-left font-semibold transition-colors ${
                    maritalStatus === 'active_married'
                      ? 'border-[#CB333B] bg-red-50/50 text-[#CB333B]'
                      : 'border-gray-200 bg-white text-[#53565A]'
                  }`}
                >
                  Active Married / Candidate Couple
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMaritalStatus('widowed');
                    setWwmeTrack('encountered');
                  }}
                  className={`cursor-pointer rounded-xl border px-3.5 py-2.5 text-left font-semibold transition-colors ${
                    maritalStatus === 'widowed'
                      ? 'border-[#6B21A8] bg-[#F3E8FF] text-[#6B21A8]'
                      : 'border-gray-200 bg-white text-[#53565A]'
                  }`}
                >
                  🕊️ Widowed / Solo Encountered Member
                </button>
              </div>

              {maritalStatus === 'widowed' && (
                <div className="rounded-xl border border-[#D8B4FE] bg-[#F3E8FF]/40 p-3.5 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block font-semibold text-[#6B21A8]">
                        Deceased Partner *
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setDeceasedPartner('husband')}
                          className={`cursor-pointer rounded-lg border px-2.5 py-2 font-semibold ${
                            deceasedPartner === 'husband'
                              ? 'border-[#6B21A8] bg-[#6B21A8] text-white'
                              : 'border-purple-200 bg-white text-[#53565A]'
                          }`}
                        >
                          Husband is Deceased
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeceasedPartner('wife')}
                          className={`cursor-pointer rounded-lg border px-2.5 py-2 font-semibold ${
                            deceasedPartner === 'wife'
                              ? 'border-[#6B21A8] bg-[#6B21A8] text-white'
                              : 'border-purple-200 bg-white text-[#53565A]'
                          }`}
                        >
                          Wife is Deceased
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-[#6B21A8]">
                        Date of Passing (Optional)
                      </label>
                      <Input
                        type="text"
                        value={dateOfPassing}
                        onChange={(e) => setDateOfPassing(e.target.value)}
                        placeholder="e.g., 2021, Nov 2021, or Nov 14, 2021"
                      />
                      {describeFuzzyDate(dateOfPassing).recognized && (
                        <p className="mt-1 text-[11px] font-medium text-[#6B21A8]">
                          ✓ {describeFuzzyDate(dateOfPassing).label}
                        </p>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-[#6B21A8]">
                    <strong>Canonical Name Preview:</strong>{' '}
                    {formatWidowedDisplayName({
                      deceasedPartner,
                      husbandFirstName: husbandFirst,
                      husbandNickname: husbandNick || husbandFirst || 'Husband',
                      husbandLastName: husbandLast,
                      wifeFirstName: wifeFirst,
                      wifeNickname: wifeNick || wifeFirst || 'Wife',
                      wifeLastName: wifeLast,
                    })}{' '}
                    • Automatically enrolled as an <strong>Encountered Community Member</strong> (retaining your past Weekend with your late spouse).
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Step 1: Account Credentials */}
        <Card accentStrip="red">
          <CardHeader>
            <CardTitle>1. Account Credentials</CardTitle>
            <CardDescription>
              {entityType === 'couple'
                ? 'Shared primary email address and password for your conjugal account.'
                : 'Primary email address and password for your portal account.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              type="email"
              required
              placeholder="Primary Email Address *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              type="password"
              required
              placeholder="Password (min. 8 chars) *"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Input
              type="password"
              required
              placeholder="Confirm Password *"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </CardContent>
        </Card>

        {/* Step 2: Identities */}
        <Card accentStrip={entityType === 'couple' ? 'red' : 'yellow'}>
          <CardHeader>
            <CardTitle>
              {entityType === 'couple' ? '2. Husband & Wife Identities' : '2. Clergy / Religious Identity'}
            </CardTitle>
            <CardDescription>
              {entityType === 'couple'
                ? 'Surnames are optional and entered separately — we never assume both spouses share the same surname.'
                : 'Surname and congregation/order are optional.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="rounded-xl border border-[#00A3AD]/25 bg-[#00A3AD]/[0.05] px-3.5 py-2.5 text-[11px] text-[#005f66]">
              <strong>RA 10173 Privacy Policy:</strong> We do not store your home address or mobile number unless you choose to provide them. You can remove them anytime.
            </p>
            {entityType === 'couple' ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2.5 rounded-xl border border-gray-100 bg-[#FAFAF8] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#CB333B]">
                    Husband
                  </p>
                  <Input required placeholder="First Name *" value={husbandFirst} onChange={(e) => setHusbandFirst(e.target.value)} />
                  <Input placeholder="Surname (Optional)" value={husbandLast} onChange={(e) => setHusbandLast(e.target.value)} />
                  <Input required placeholder="Nickname *" value={husbandNick} onChange={(e) => setHusbandNick(e.target.value)} />
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[#53565A]/80">
                      Mobile Number (Optional — Opt-In Only)
                    </label>
                    <PhoneInputWithCountryCode
                      ariaLabel="Husband mobile number"
                      placeholder="Optional — Opt-In Only"
                      value={husbandPhone}
                      onChange={setHusbandPhone}
                    />
                  </div>
                </div>
                <div className="space-y-2.5 rounded-xl border border-gray-100 bg-[#FAFAF8] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7000]">
                    Wife
                  </p>
                  <Input required placeholder="First Name *" value={wifeFirst} onChange={(e) => setWifeFirst(e.target.value)} />
                  <Input placeholder="Surname (Optional — own or married surname)" value={wifeLast} onChange={(e) => setWifeLast(e.target.value)} />
                  <Input required placeholder="Nickname *" value={wifeNick} onChange={(e) => setWifeNick(e.target.value)} />
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[#53565A]/80">
                      Mobile Number (Optional — Opt-In Only)
                    </label>
                    <PhoneInputWithCountryCode
                      ariaLabel="Wife mobile number"
                      placeholder="Optional — Opt-In Only"
                      value={wifePhone}
                      onChange={setWifePhone}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input required placeholder="Title (Rev. Fr., Msgr., Bro., Sr.) *" value={religiousTitle} onChange={(e) => setReligiousTitle(e.target.value)} />
                <Input required placeholder="Given / Religious Name *" value={clergyFirstName} onChange={(e) => setClergyFirstName(e.target.value)} />
                <Input placeholder="Surname (Optional)" value={clergyLastName} onChange={(e) => setClergyLastName(e.target.value)} />
                <Select value={religiousVocation} onChange={(e) => setReligiousVocation(e.target.value as ReligiousVocation)}>
                  {(Object.keys(RELIGIOUS_VOCATION_LABELS) as ReligiousVocation[]).map((v) => (
                    <option key={v} value={v}>
                      {RELIGIOUS_VOCATION_LABELS[v]}
                    </option>
                  ))}
                </Select>
                <Input placeholder="Order / Congregation (Optional — e.g., SDB, OSB, Diocesan)" value={religiousOrder} onChange={(e) => setReligiousOrder(e.target.value)} />
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[#53565A]/80">
                    Mobile Number (Optional — Opt-In Only)
                  </label>
                  <PhoneInputWithCountryCode
                    ariaLabel="Clergy mobile number"
                    placeholder="Optional — Opt-In Only"
                    value={clergyPhone}
                    onChange={setClergyPhone}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Input placeholder="Current Parish, Convent, or Seminary Assignment" value={currentAssignment} onChange={(e) => setCurrentAssignment(e.target.value)} />
                </div>
              </div>
            )}

            {/* Optional Celebration Dates with Warm Greeting Notice & Fuzzy Date Support */}
            <div className="rounded-xl border border-[#F0B323]/45 bg-[#F0B323]/[0.08] p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <Sparkles className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-950 space-y-0.5">
                  <p className="font-semibold">
                    Optional Celebration Dates &amp; Community Greetings
                  </p>
                  <p className="text-[11px] leading-relaxed text-amber-900/90">
                    {entityType === 'couple'
                      ? 'Sharing your wedding anniversary and birthdays is optional. If you choose to share them, WWME DOP may send you warm greetings on your special day (Happy Anniversary, Happy Birthday, etc.).'
                      : 'Sharing your birthday and ordination / religious profession anniversary is optional. If you choose to share them, WWME DOP may send you warm greetings on your special day (Happy Birthday, Happy Ordination / Vows Anniversary, etc.).'}{' '}
                    Flexible dates are accepted (e.g., <code className="font-mono">June 14</code>,{' '}
                    <code className="font-mono">Jun 1998</code>, <code className="font-mono">06/14</code>, or{' '}
                    <code className="font-mono">1998-06-14</code>).
                  </p>
                </div>
              </div>

              {entityType === 'couple' ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#53565A]">
                      Church Wedding Anniversary <span className="font-normal text-[#53565A]/60">(Optional)</span>
                    </label>
                    <Input
                      type="text"
                      placeholder="e.g., June 14, Jun 1998, or 1998-06-14"
                      value={churchWeddingDate}
                      onChange={(e) => setChurchWeddingDate(e.target.value)}
                    />
                    {describeFuzzyDate(churchWeddingDate).recognized && (
                      <p className="text-[11px] font-medium text-[#007a82]">
                        ✓ {describeFuzzyDate(churchWeddingDate).label}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#53565A]">
                      Civil Wedding Anniversary <span className="font-normal text-[#53565A]/60">(Optional)</span>
                    </label>
                    <Input
                      type="text"
                      placeholder="e.g., May 10, May 1997, or 1997-05-10"
                      value={civilWeddingDate}
                      onChange={(e) => setCivilWeddingDate(e.target.value)}
                    />
                    {describeFuzzyDate(civilWeddingDate).recognized && (
                      <p className="text-[11px] font-medium text-[#007a82]">
                        ✓ {describeFuzzyDate(civilWeddingDate).label}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#53565A]">
                      Husband&apos;s Birthday <span className="font-normal text-[#53565A]/60">(Optional)</span>
                    </label>
                    <Input
                      type="text"
                      placeholder="e.g., March 22, Mar 1974, or 03/22"
                      value={husbandBirthDate}
                      onChange={(e) => setHusbandBirthDate(e.target.value)}
                    />
                    {describeFuzzyDate(husbandBirthDate).recognized && (
                      <p className="text-[11px] font-medium text-[#007a82]">
                        ✓ {describeFuzzyDate(husbandBirthDate).label}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#53565A]">
                      Wife&apos;s Birthday <span className="font-normal text-[#53565A]/60">(Optional)</span>
                    </label>
                    <Input
                      type="text"
                      placeholder="e.g., October 8, Oct 1976, or 10/08"
                      value={wifeBirthDate}
                      onChange={(e) => setWifeBirthDate(e.target.value)}
                    />
                    {describeFuzzyDate(wifeBirthDate).recognized && (
                      <p className="text-[11px] font-medium text-[#007a82]">
                        ✓ {describeFuzzyDate(wifeBirthDate).label}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#53565A]">
                      Birthday <span className="font-normal text-[#53565A]/60">(Optional)</span>
                    </label>
                    <Input
                      type="text"
                      placeholder="e.g., April 15, Apr 1972, or 04/15"
                      value={clergyBirthDate}
                      onChange={(e) => setClergyBirthDate(e.target.value)}
                    />
                    {describeFuzzyDate(clergyBirthDate).recognized && (
                      <p className="text-[11px] font-medium text-[#007a82]">
                        ✓ {describeFuzzyDate(clergyBirthDate).label}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#53565A]">
                      Ordination / First Vows Anniversary{' '}
                      <span className="font-normal text-[#53565A]/60">(Optional)</span>
                    </label>
                    <Input
                      type="text"
                      placeholder="e.g., December 8, Dec 2001, or 12/08"
                      value={ordinationDate}
                      onChange={(e) => setOrdinationDate(e.target.value)}
                    />
                    {describeFuzzyDate(ordinationDate).recognized && (
                      <p className="text-[11px] font-medium text-[#007a82]">
                        ✓ {describeFuzzyDate(ordinationDate).label}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Step 3: Parish, Sacrament & WWME Status */}
        <Card accentStrip="teal">
          <CardHeader>
            <CardTitle>3. Parish, Sacrament &amp; WWME Journey Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Home Parish *</label>
                <ParishSelect value={homeParish} onChange={setHomeParish} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Vicariate *</label>
                <Select value={vicariate} onChange={(e) => setVicariate(e.target.value)}>
                  {DOP_VICARIATES.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="sm:col-span-2 rounded-xl border border-gray-200/80 bg-[#FAFAF8] p-3.5 space-y-2.5">
                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#53565A]">
                  <input
                    type="checkbox"
                    checked={shareAddressOptIn}
                    onChange={(e) => {
                      setShareAddressOptIn(e.target.checked);
                      if (!e.target.checked) setHomeAddress('');
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-[#00A3AD] shrink-0"
                  />
                  <span>
                    {wwmeTrack === 'candidate'
                      ? 'I need carpool assistance and choose to share a pickup address'
                      : 'I choose to share a residential / rectory / convent address'}{' '}
                    <span className="text-[#53565A]/65">(Optional — Opt-In Only)</span>
                  </span>
                </label>
                {shareAddressOptIn && (
                  <Input
                    placeholder={
                      wwmeTrack === 'candidate'
                        ? 'Pickup address for carpool coordination (auto-purged after Weekend)'
                        : 'Optional Residential / Rectory / Convent Address (you may remove anytime)'
                    }
                    value={homeAddress}
                    onChange={(e) => setHomeAddress(e.target.value)}
                  />
                )}
              </div>
            </div>

            <div className="space-y-2 border-t border-gray-100 pt-4">
              <label className="text-xs font-semibold text-[#53565A]">WWME Journey Status *</label>
              <Select
                value={wwmeTrack}
                onChange={(e) => setWwmeTrack(e.target.value as 'candidate' | 'encountered')}
              >
                <option value="candidate">Candidate (Registering for an upcoming Weekend)</option>
                <option value="encountered">Encountered Couple / Clergy (Joining Diocesan Directory)</option>
              </Select>
            </div>

            {wwmeTrack === 'candidate' ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input placeholder="Sponsoring Couple (e.g., Noy❤️Rona Tobias)" value={sponsoringCouple} onChange={(e) => setSponsoringCouple(e.target.value)} />
                  <Input placeholder="Emergency Contact Name" value={emergencyName} onChange={(e) => setEmergencyName(e.target.value)} />
                  <Input placeholder="Emergency Contact Mobile (Optional)" value={emergencyPhone} onChange={(e) => setEmergencyPhone(e.target.value)} />
                  <Input placeholder="Dietary Restrictions (e.g., No pork, Diabetic)" value={dietaryRestrictions} onChange={(e) => setDietaryRestrictions(e.target.value)} />
                  <div className="sm:col-span-2">
                    <Input placeholder="Medical / Mobility / Accessibility Needs" value={medicalMobilityNotes} onChange={(e) => setMedicalMobilityNotes(e.target.value)} />
                  </div>
                </div>
                <label className="flex items-start gap-2.5 cursor-pointer rounded-xl border border-[#00A3AD]/30 bg-[#00A3AD]/[0.04] p-3 text-xs text-[#53565A]">
                  <input
                    type="checkbox"
                    checked={retainPhonePostWeekend}
                    onChange={(e) => setRetainPhonePostWeekend(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-[#00A3AD] shrink-0"
                  />
                  <span>
                    Keep my mobile number in my post-Weekend profile for Love Circle updates (if unchecked, my number will be automatically deleted once the Weekend concludes).
                  </span>
                </label>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input type="number" placeholder="Original Weekend Batch #" value={batchNumber} onChange={(e) => setBatchNumber(e.target.value)} />
                <Input placeholder="Original Weekend Venue" value={originalWeekendVenue} onChange={(e) => setOriginalWeekendVenue(e.target.value)} />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Step 4: Mandatory RA 10173 Privacy Consent */}
        <Card accentStrip="yellow">
          <CardContent className="p-5">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 accent-[#CB333B]"
              />
              <span className="text-xs leading-relaxed text-[#53565A]">
                <strong className="inline-flex items-center gap-1 text-[#CB333B]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  RA 10173 Data Privacy Consent (Required):
                </strong>{' '}
                &ldquo;We consent to the collection and processing of our personal data by WWME DOP for retreat coordination and community pastoral life. Private dialogue reflections remain our inviolable property.&rdquo;
              </span>
            </label>
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/login" className="text-xs font-semibold text-[#53565A] hover:text-[#CB333B] hover:underline">
            Already registered? Sign In →
          </Link>
          <Button type="submit" variant="primary" size="lg" disabled={submitting}>
            <UserPlus className="h-4 w-4 text-[#F0B323]" />
            {submitting ? 'Saving Registration…' : 'Submit Registration for Pillar Review'}
          </Button>
        </div>

        <p className="text-center text-[11px] text-[#53565A]/75">
          By registering, you agree to our{' '}
          <button
            type="button"
            onClick={openPrivacyModal}
            className="cursor-pointer font-semibold text-[#CB333B] underline underline-offset-2 hover:text-[#a82830]"
          >
            Privacy Notice
          </button>{' '}
          •{' '}
          <a
            href="https://privacy.gov.ph/data-privacy-act/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#007a82] underline underline-offset-2 hover:text-[#CB333B]"
          >
            RA 10173 Data Privacy Act of 2012 ↗
          </a>
          .
        </p>
      </form>
    </div>
  );
}

export default function PublicRegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl py-12 text-center text-xs text-[#53565A]/70">
          Loading registration form...
        </div>
      }
    >
      <PublicRegisterContent />
    </Suspense>
  );
}

