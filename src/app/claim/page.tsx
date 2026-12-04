'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  WwmeWatermark,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import type { CommunityProfile } from '@/types/communio';

function normalizeLookup(val: string): string {
  return val.trim().toLowerCase().replace(/[\s\-()+]/g, '');
}

function ClaimEntryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenParam = searchParams.get('token') ?? '';

  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimCommunityProfile = useCommunioStore((s) => s.claimCommunityProfile);

  const [step, setStep] = useState<'lookup' | 'otp' | 'link' | 'done'>('lookup');
  const [identifier, setIdentifier] = useState(tokenParam);
  const [matchedProfile, setMatchedProfile] = useState<CommunityProfile | null>(null);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tokenParam) return;
    const match = communityProfiles.find(
      (p) => p.claimToken?.toLowerCase() === tokenParam.trim().toLowerCase()
    );
    if (match && !match.isClaimed) {
      setMatchedProfile(match);
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      setGeneratedOtp(otp);
      setStep('otp');
    }
  }, [tokenParam, communityProfiles]);

  const handleLookup = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const raw = identifier.trim();
    const norm = normalizeLookup(raw);
    if (!raw) {
      setError('Please enter your registered mobile number, email address, or 72-hour claim code.');
      return;
    }

    const found = communityProfiles.find((p) => {
      if (p.claimToken && p.claimToken.toLowerCase() === raw.toLowerCase()) return true;
      const candidates = [
        p.husbandEmail,
        p.wifeEmail,
        p.clergyEmail,
        p.husbandPhone,
        p.wifePhone,
        p.clergyPhone,
      ].filter(Boolean) as string[];
      return candidates.some((c) => normalizeLookup(c) === norm || c.toLowerCase() === raw.toLowerCase());
    });

    if (!found) {
      setError(
        'No pre-registered entry matched that mobile number, email, or claim code. Please check with the Weekend or Continuity Pillar.'
      );
      return;
    }
    if (found.isClaimed) {
      setError(
        `This entry (${found.displayName}) has already been claimed. Sign in to My WWME Profile or contact the ZET if you need your account reset.`
      );
      return;
    }

    setMatchedProfile(found);
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(otp);
    setOtpInput('');
    setStep('otp');
  };

  const handleVerifyOtp = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (otpInput.trim() !== generatedOtp) {
      setError('The 6-digit verification code does not match. Please double-check and try again.');
      return;
    }
    setStep('link');
  };

  const handleCompleteClaim = (method: 'password' | 'google') => {
    setError(null);
    if (!matchedProfile) return;
    if (method === 'password') {
      if (password.length < 8) {
        setError('Please choose a shared password of at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }
    claimCommunityProfile(matchedProfile.id, `usr-${method}-${matchedProfile.id}`);
    setStep('done');
  };

  const unclaimedExamples = communityProfiles.filter((p) => !p.isClaimed).slice(0, 3);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Header Banner */}
      <Card className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <WwmeWatermark className="absolute -right-6 -top-8 h-48 w-48" />
        <div className="relative space-y-1.5">
          <EntityTagButton
            variant="yellow"
            size="sm"
            icon={<ShieldCheck className="h-3.5 w-3.5" />}
            target={{
              kind: 'info',
              category: 'data privacy',
              title: 'RA 10173 Right to Access & Rectification',
              subtitle: 'Data Privacy Act of 2012',
              summary: 'Encountered couples, priests, and religious may claim their pre-registered directory entry to review, verify, and manage their contact and privacy preferences.',
            }}
          >
            RA 10173 Right to Access &amp; Rectification
          </EntityTagButton>
          <h1 className="font-heading text-2xl font-semibold text-[#53565A] sm:text-3xl">
            Claim Your WWME DOP Entry
          </h1>
          <p className="text-sm text-[#53565A]/80">
            Take ownership of your pre-registered couple or clergy/religious profile to review and keep your contact details, anniversaries, and privacy preferences up to date.
          </p>
        </div>
      </Card>

      {/* Stepper */}
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-center text-[11px] sm:text-xs">
        {[
          { k: 'lookup', label: '1. Find Entry' },
          { k: 'otp', label: '2. Verify Code' },
          { k: 'link', label: '3. Link Account' },
        ].map((s, idx) => {
          const order = { lookup: 0, otp: 1, link: 2, done: 3 }[step];
          const active = order === idx;
          const completed = order > idx;
          return (
            <div
              key={s.k}
              className={`rounded-xl border px-2 py-2 sm:px-3 font-semibold ${
                active
                  ? 'border-[#CB333B] bg-[#CB333B]/10 text-[#CB333B]'
                  : completed
                    ? 'border-[#00A3AD]/40 bg-[#00A3AD]/10 text-[#00777F]'
                    : 'border-gray-100 bg-white text-[#53565A]/60'
              }`}
            >
              {completed ? '✓ ' : ''}
              {s.label}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-[#CB333B]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* STEP 1: LOOKUP */}
      {step === 'lookup' && (
        <Card accentStrip="red">
          <CardHeader>
            <CardTitle>Verify Your Pre-Registered Contact</CardTitle>
            <CardDescription>
              Enter either spouse&apos;s registered mobile number or email address, or paste your 72-hour Claim Code.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleLookup} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#53565A]">
                  Registered Mobile, Email, or Claim Code
                </label>
                <Input
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g., jay.layug@wwmedop.org or +63 917 221 4401 or DOP-FEB27CAL"
                  required
                />
              </div>
              <Button type="submit" variant="primary" className="w-full">
                <KeyRound className="h-4 w-4" />
                Send 6-Digit Verification Code
              </Button>
            </form>

            {unclaimedExamples.length > 0 && (
              <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3.5 text-xs space-y-2">
                <p className="font-semibold text-[#53565A]">
                  Quick Test (Unclaimed Seed Entries):
                </p>
                <div className="flex flex-wrap gap-2">
                  {unclaimedExamples.map((ex) => {
                    const sampleVal =
                      ex.claimToken || ex.husbandEmail || ex.clergyEmail || ex.husbandPhone || '';
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => setIdentifier(sampleVal)}
                        className="cursor-pointer rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-[#53565A] hover:border-[#CB333B] hover:text-[#CB333B]"
                      >
                        {ex.displayName} ({sampleVal})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* STEP 2: 6-DIGIT OTP */}
      {step === 'otp' && matchedProfile && (
        <Card accentStrip="yellow">
          <CardHeader>
            <CardTitle>Enter 6-Digit Verification Code</CardTitle>
            <CardDescription>
              We found your profile for <strong>{matchedProfile.displayName}</strong> ({matchedProfile.homeParish}).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-[#F0B323]/50 bg-[#F0B323]/15 p-3.5 text-xs text-[#7A5800] flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-4 w-4 shrink-0" />
                Demo OTP Code (simulated SMS/Email):
              </span>
              <span className="font-mono text-base font-bold tracking-widest text-[#53565A]">
                {generatedOtp}
              </span>
            </div>

            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <Input
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
                placeholder="Enter 6-digit code"
                maxLength={6}
                className="text-center font-mono text-lg tracking-widest"
                required
              />
              <div className="flex items-center gap-2">
                <Button variant="ghost" onClick={() => setStep('lookup')}>
                  Back
                </Button>
                <Button type="submit" variant="primary" className="flex-1">
                  Verify Code &amp; Continue
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* STEP 3: LINK ACCOUNT */}
      {step === 'link' && matchedProfile && (
        <Card accentStrip="teal">
          <CardHeader>
            <CardTitle>Link Your Account</CardTitle>
            <CardDescription>
              Set a shared password for <strong>{matchedProfile.displayName}</strong> or link via Google Sign-In.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              variant="gold"
              className="w-full"
              onClick={() => handleCompleteClaim('google')}
            >
              Continue with Google Auth (Instant Link)
            </Button>

            <div className="relative py-1 text-center text-xs text-[#53565A]/60">
              <span className="bg-white px-2">or set a shared password</span>
            </div>

            <div className="space-y-3">
              <Input
                type="password"
                placeholder="Shared Password (min. 8 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Input
                type="password"
                placeholder="Confirm Shared Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              <Button
                variant="primary"
                className="w-full"
                onClick={() => handleCompleteClaim('password')}
              >
                <Lock className="h-4 w-4" />
                {matchedProfile.entityType === 'clergy_religious'
                  ? 'Claim & Link My Profile'
                  : 'Claim & Link Our Profile'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 4: DONE */}
      {step === 'done' && matchedProfile && (
        <Card accentStrip="teal">
          <CardContent className="flex flex-col items-center py-10 text-center space-y-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="font-heading text-xl font-semibold text-[#53565A]">
              Profile Claimed &amp; Linked!
            </h2>
            <p className="max-w-md text-sm text-[#53565A]/80">
              Welcome, <strong>{matchedProfile.displayName}</strong>! Your entry is now marked{' '}
              <strong>Claimed &amp; Verified</strong> and linked to your self-service portal.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button variant="primary" onClick={() => router.push('/my-profile')}>
                {matchedProfile.entityType === 'clergy_religious'
                  ? 'Open My WWME Profile'
                  : 'Open Our WWME Profile'}{' '}
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Link
                href="/member-portal"
                className="text-xs font-semibold text-[#53565A] hover:text-[#CB333B] hover:underline"
              >
                Open Member Portal
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function ClaimEntryPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl py-12 text-center text-xs text-[#53565A]/70">
          Loading profile verification...
        </div>
      }
    >
      <ClaimEntryContent />
    </Suspense>
  );
}

