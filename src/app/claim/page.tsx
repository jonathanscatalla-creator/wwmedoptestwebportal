'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Ban,
  Calendar,
  CheckCircle2,
  Church,
  Clock,
  KeyRound,
  LogIn,
  Mail,
  ShieldCheck,
  UserCheck,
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
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import {
  isValidRawClaimToken,
  redeemProfileClaimInvite,
  verifyClaimInviteToken,
  type VerifyClaimTokenResult,
} from '@/lib/claim-invites';
import { useCommunioStore } from '@/store/useCommunioStore';

function formatDateTimeLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function ClaimEntryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawToken = (searchParams.get('token') ?? '').trim();

  const {
    firebaseUser,
    authReady,
    signInWithGoogle,
    sendEmailSignInLink,
    isIncomingEmailSignInLink,
    completeEmailLinkSignIn,
    refreshPortalUser,
  } = useFirebaseAuth();
  const claimCommunityProfile = useCommunioStore((s) => s.claimCommunityProfile);

  const [verifyState, setVerifyState] = useState<{
    key: string;
    result: VerifyClaimTokenResult | null;
    verifyError?: string | null;
  } | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [magicEmail, setMagicEmail] = useState('');
  const [magicLinkBusy, setMagicLinkBusy] = useState(false);
  const [magicLinkSentTo, setMagicLinkSentTo] = useState<string | null>(null);
  const [emailLinkCompleting, setEmailLinkCompleting] = useState(false);
  const [needsEmailConfirm, setNeedsEmailConfirm] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState('');
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [claimingBusy, setClaimingBusy] = useState(false);
  const [claimedDone, setClaimedDone] = useState<{
    displayName: string;
    entityType: 'couple' | 'clergy_religious';
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handledEmailLinkRef = useRef(false);

  const tokenFormatValid = rawToken.length > 0 && isValidRawClaimToken(rawToken);
  const currentVerifyKey =
    tokenFormatValid && authReady && firebaseUser?.emailVerified && !claimedDone
      ? `${firebaseUser.uid}:${rawToken}`
      : null;

  useEffect(() => {
    if (handledEmailLinkRef.current) return;
    if (!isIncomingEmailSignInLink()) return;
    handledEmailLinkRef.current = true;

    let active = true;
    void Promise.resolve().then(async () => {
      if (!active) return;
      setEmailLinkCompleting(true);
      setError(null);
      const res = await completeEmailLinkSignIn();
      if (!active) return;
      setEmailLinkCompleting(false);

      if (res.needsEmailConfirmation) {
        setNeedsEmailConfirm(true);
        if (res.error) setError(res.error);
        return;
      }

      if (!res.ok) {
        setError(res.error ?? 'Unable to complete your email verification link.');
        return;
      }

      if (typeof window !== 'undefined') {
        const cleanUrl = rawToken
          ? `/claim?token=${encodeURIComponent(rawToken)}`
          : '/claim';
        window.history.replaceState(null, '', cleanUrl);
      }
    });

    return () => {
      active = false;
    };
  }, [completeEmailLinkSignIn, isIncomingEmailSignInLink, rawToken]);

  useEffect(() => {
    if (!currentVerifyKey || !firebaseUser?.emailVerified) {
      return;
    }
    let active = true;
    verifyClaimInviteToken(rawToken, firebaseUser.uid)
      .then((result) => {
        if (!active) return;
        setVerifyState({ key: currentVerifyKey, result, verifyError: null });
      })
      .catch(() => {
        if (!active) return;
        setVerifyState({
          key: currentVerifyKey,
          result: null,
          verifyError: 'Unable to verify your invite link right now. Please refresh and try again.',
        });
      });
    return () => {
      active = false;
    };
  }, [currentVerifyKey, firebaseUser, rawToken]);

  const verifying = Boolean(currentVerifyKey && verifyState?.key !== currentVerifyKey);
  const verifyResult =
    currentVerifyKey && verifyState?.key === currentVerifyKey ? verifyState.result : null;
  const activeError =
    error ??
    (currentVerifyKey && verifyState?.key === currentVerifyKey ? verifyState.verifyError ?? null : null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleBusy(true);
    try {
      const res = await signInWithGoogle();
      if (!res.ok) {
        setError(res.error ?? 'Unable to sign in with Google.');
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleSendMagicLink = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMagicLinkBusy(true);
    try {
      const continueUrl =
        typeof window !== 'undefined'
          ? `${window.location.origin}/claim?token=${encodeURIComponent(rawToken)}`
          : undefined;
      const res = await sendEmailSignInLink(magicEmail, continueUrl);
      if (!res.ok) {
        setError(res.error ?? 'Unable to send verification email link.');
        return;
      }
      setMagicLinkSentTo(magicEmail.trim().toLowerCase());
    } finally {
      setMagicLinkBusy(false);
    }
  };

  const handleConfirmMagicEmail = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setConfirmBusy(true);
    try {
      const res = await completeEmailLinkSignIn(confirmEmail);
      if (!res.ok) {
        setError(res.error ?? 'Unable to complete your email verification link.');
        return;
      }
      setNeedsEmailConfirm(false);
      if (typeof window !== 'undefined') {
        const cleanUrl = rawToken
          ? `/claim?token=${encodeURIComponent(rawToken)}`
          : '/claim';
        window.history.replaceState(null, '', cleanUrl);
      }
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleConfirmClaim = async () => {
    if (!firebaseUser || !tokenFormatValid || !currentVerifyKey) return;
    setError(null);
    setClaimingBusy(true);
    try {
      const redeemed = await redeemProfileClaimInvite(rawToken, firebaseUser);
      claimCommunityProfile(
        redeemed.targetProfileId,
        firebaseUser.uid,
        redeemed.inviteId
      );
      await refreshPortalUser();
      setClaimedDone({
        displayName: redeemed.displayName,
        entityType: redeemed.entityType,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to complete your profile claim. Please request a fresh invite link from ZET or Structure Secretariat.';
      setError(msg);
      try {
        const refreshed = await verifyClaimInviteToken(rawToken, firebaseUser.uid);
        setVerifyState({ key: currentVerifyKey, result: refreshed, verifyError: null });
      } catch {
        // ignore secondary verification error
      }
    } finally {
      setClaimingBusy(false);
    }
  };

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
              title: 'Authenticated 1-to-1 Profile Claim',
              subtitle: 'RA 10173 Data Privacy Act Protection',
              summary:
                'To protect member privacy, directory entries cannot be searched or claimed publicly. Only an authenticated member holding a 7-day single-use invite link from ZET or Structure Secretariat can claim a placeholder.',
            }}
          >
            RA 10173 Authenticated Profile Claim
          </EntityTagButton>
          <h1 className="font-heading text-2xl font-semibold text-[#53565A] sm:text-3xl">
            Claim Your WWME DOP Profile
          </h1>
          <p className="text-sm text-[#53565A]/80">
            Pre-registered directory entries are protected by 1-to-1 leadership-issued, 7-day expiring invite links and require a verified Google or Email Link sign-in.
          </p>
        </div>
      </Card>

      {activeError && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-[#CB333B]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{activeError}</span>
        </div>
      )}

      {/* Case 1: Completed Claim */}
      {claimedDone ? (
        <Card accentStrip="teal">
          <CardContent className="flex flex-col items-center py-10 text-center space-y-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="font-heading text-xl font-semibold text-[#53565A]">
              Profile Claimed &amp; Linked!
            </h2>
            <p className="max-w-md text-sm text-[#53565A]/80">
              Welcome, <strong>{claimedDone.displayName}</strong>! Your directory entry is now securely linked to your verified account. Residential addresses and phone numbers remain blank unless you choose to opt in inside your profile.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button variant="primary" onClick={() => router.push('/my-profile')}>
                {claimedDone.entityType === 'clergy_religious'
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
      ) : !rawToken ? (
        /* Case 2: No ?token= provided — zero open search */
        <Card accentStrip="red">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#CB333B]" />
              Invitation Link Required
            </CardTitle>
            <CardDescription>
              Public directory search and self-service claiming are disabled under RA 10173 to protect our community&apos;s privacy.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs text-[#53565A]">
            <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-4 space-y-2 leading-relaxed">
              <p>
                <strong>Already a WWME Diocese of Parañaque member?</strong> Ask the{' '}
                <strong>ZET</strong> or <strong>Structure Secretariat</strong> to send you your personal{' '}
                <strong>7-day Claim Link</strong> from the Community Roster.
              </p>
              <p>
                <strong>Already claimed your profile?</strong> Sign in with Google or a One-Tap Email Link.
              </p>
              <p>
                <strong>New to the community directory?</strong> Submit a new member registration for Continuity Pillar &amp; ZET verification.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#CB333B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B02A31]"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In (Google or Email Link)
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#53565A] hover:border-[#00A3AD] hover:text-[#007a82]"
              >
                New Member Registration
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : !tokenFormatValid ? (
        /* Case 3: Malformed token */
        <Card accentStrip="red">
          <CardContent className="py-8 text-center space-y-3">
            <AlertCircle className="mx-auto h-10 w-10 text-[#CB333B]" />
            <h2 className="font-heading text-lg font-semibold text-[#53565A]">
              Invalid Claim Link
            </h2>
            <p className="mx-auto max-w-md text-xs text-[#53565A]/80">
              This claim URL appears incomplete or malformed. Please open the full link sent to you by the ZET or Structure Secretariat, or request a fresh 7-day link.
            </p>
          </CardContent>
        </Card>
      ) : !authReady || emailLinkCompleting ? (
        /* Case 4: Waiting for Firebase Auth or completing incoming Email Link */
        <Card className="p-8 text-center text-xs text-[#53565A]/70">
          {emailLinkCompleting
            ? 'Completing your one-tap email verification...'
            : 'Checking authentication status...'}
        </Card>
      ) : !firebaseUser || !firebaseUser.emailVerified ? (
        /* Case 5: Mandatory Authentication Gate BEFORE viewing or claiming */
        <Card accentStrip="yellow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#00A3AD]" />
              Step 1: Verify Your Identity to Claim
            </CardTitle>
            <CardDescription>
              Before viewing or claiming your pre-registered directory entry, please sign in with Google or verify any email address (Yahoo, iCloud, Outlook, or Gmail).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {needsEmailConfirm ? (
              <form
                onSubmit={handleConfirmMagicEmail}
                className="space-y-3 rounded-xl border border-[#00A3AD]/30 bg-[#00A3AD]/[0.05] p-4"
              >
                <p className="text-xs font-semibold text-[#006b73]">
                  Confirm Your Email Address
                </p>
                <p className="text-[11px] leading-relaxed text-[#53565A]/80">
                  Because you opened this link on a different browser or device, please re-enter the email address where you received your verification link to continue claiming.
                </p>
                <Input
                  type="email"
                  required
                  value={confirmEmail}
                  onChange={(e) => setConfirmEmail(e.target.value)}
                  placeholder="name@yahoo.com or name@icloud.com"
                />
                <Button type="submit" variant="teal" disabled={confirmBusy} className="w-full">
                  <Mail className="h-4 w-4" />
                  {confirmBusy ? 'Verifying...' : 'Confirm Email & View Profile'}
                </Button>
              </form>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={googleBusy || magicLinkBusy}
                  className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-[#1F2937] shadow-xs transition hover:border-[#00A3AD]/60 hover:bg-slate-50 disabled:opacity-60"
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  {googleBusy ? 'Signing in with Google…' : 'Continue with Google'}
                </button>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="mx-3 shrink text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    or use Yahoo, iCloud, Outlook, or any email
                  </span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>

                {magicLinkSentTo ? (
                  <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs text-emerald-950">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div className="space-y-1">
                        <p className="font-semibold">Verification link sent!</p>
                        <p className="leading-relaxed text-emerald-900/90">
                          Open the email sent to <strong>{magicLinkSentTo}</strong> and tap the sign-in button. It will bring you right back here to finish claiming your profile.
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setMagicEmail(magicLinkSentTo);
                        setMagicLinkSentTo(null);
                      }}
                    >
                      Use a different email
                    </Button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSendMagicLink}
                    className="space-y-3 rounded-xl border border-[#00A3AD]/25 bg-[#00A3AD]/[0.04] p-4"
                  >
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#006b73]">
                      <Mail className="h-3.5 w-3.5" />
                      Don&apos;t want to use a Google account?
                    </p>
                    <Input
                      type="email"
                      required
                      value={magicEmail}
                      onChange={(e) => setMagicEmail(e.target.value)}
                      placeholder="you@yahoo.com, you@icloud.com, or any email"
                    />
                    <Button
                      type="submit"
                      variant="teal"
                      disabled={magicLinkBusy || googleBusy}
                      className="w-full"
                    >
                      <Mail className="h-4 w-4" />
                      {magicLinkBusy ? 'Sending Verification Link...' : 'Send One-Tap Verification Link'}
                    </Button>
                  </form>
                )}
              </>
            )}

            <p className="text-center text-[11px] text-[#53565A]/70">
              No cellphone number or separate password is required.
            </p>
          </CardContent>
        </Card>
      ) : verifying || !verifyResult ? (
        <Card className="p-8 text-center text-xs text-[#53565A]/75">
          Verifying your 7-day claim invitation...
        </Card>
      ) : verifyResult.status === 'valid' ? (
        /* Case 6: Authenticated & Valid Pending Invite */
        <Card accentStrip="teal">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-[#00A3AD]" />
              Confirm &amp; Claim Your Directory Profile
            </CardTitle>
            <CardDescription>
              Signed in as <strong>{firebaseUser.email}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs text-[#53565A]">
            <div className="rounded-xl border border-[#00A3AD]/30 bg-[#00A3AD]/[0.05] p-4 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#006b73]">
                Invited Directory Entry
              </p>
              <p className="font-heading text-lg font-semibold text-[#53565A]">
                {verifyResult.targetProfile?.displayName ?? 'WWME Member'}
              </p>
              <div className="flex flex-wrap items-center gap-3 text-[#53565A]/80">
                {verifyResult.targetProfile?.homeParish && (
                  <span className="inline-flex items-center gap-1">
                    <Church className="h-3.5 w-3.5 text-[#CB333B]" />
                    {verifyResult.targetProfile.homeParish}
                  </span>
                )}
                {typeof verifyResult.targetProfile?.batchNumber === 'number' &&
                  verifyResult.targetProfile.batchNumber > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#00A3AD]" />
                      Batch {verifyResult.targetProfile.batchNumber}
                    </span>
                  )}
              </div>
              <p className="pt-1 text-[11px] text-[#53565A]/70">
                Issued by <strong>{verifyResult.issuedByName}</strong> • Valid until{' '}
                {formatDateTimeLabel(verifyResult.expiresAt)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 text-[11px] text-[#53565A]/80 leading-relaxed">
              By claiming this profile under <strong>RA 10173</strong>, this entry will be linked 1-to-1 with your verified account and this invite link will be permanently invalidated.
            </div>

            <Button
              variant="primary"
              className="w-full"
              disabled={claimingBusy}
              onClick={() => void handleConfirmClaim()}
            >
              <ShieldCheck className="h-4 w-4" />
              {claimingBusy
                ? 'Linking Your Profile...'
                : verifyResult.targetProfile?.entityType === 'clergy_religious'
                  ? 'Confirm & Claim My Profile'
                  : 'Confirm & Claim Our Profile'}
            </Button>
          </CardContent>
        </Card>
      ) : (
        /* Case 7: Terminal / Rejected / Expired / Already Claimed Invite States */
        <Card accentStrip="red">
          <CardContent className="py-8 text-center space-y-3">
            {verifyResult.status === 'claimed_by_self' ? (
              <>
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                <h2 className="font-heading text-lg font-semibold text-[#53565A]">
                  You Already Claimed This Profile
                </h2>
                <p className="mx-auto max-w-md text-xs text-[#53565A]/80">
                  Your account ({firebaseUser.email}) is already linked to{' '}
                  <strong>{verifyResult.targetProfile?.displayName ?? 'this profile'}</strong>.
                </p>
                <div className="pt-2">
                  <Button variant="primary" onClick={() => router.push('/my-profile')}>
                    Open My WWME Profile <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </>
            ) : verifyResult.status === 'expired' ? (
              <>
                <Clock className="mx-auto h-10 w-10 text-amber-600" />
                <h2 className="font-heading text-lg font-semibold text-[#53565A]">
                  This 7-Day Claim Link Has Expired
                </h2>
                <p className="mx-auto max-w-md text-xs text-[#53565A]/80">
                  For your privacy, claim links expire 7 days after issuance (expired{' '}
                  {formatDateTimeLabel(verifyResult.expiresAt)}). Please contact the ZET or Structure Secretariat to issue a fresh link.
                </p>
              </>
            ) : verifyResult.status === 'revoked' ? (
              <>
                <Ban className="mx-auto h-10 w-10 text-[#CB333B]" />
                <h2 className="font-heading text-lg font-semibold text-[#53565A]">
                  This Claim Link Was Revoked
                </h2>
                <p className="mx-auto max-w-md text-xs text-[#53565A]/80">
                  Leadership revoked this link (or issued a newer replacement link). Please check for a more recent link or contact the ZET or Structure Secretariat.
                </p>
              </>
            ) : verifyResult.status === 'user_already_has_profile' ? (
              <>
                <AlertCircle className="mx-auto h-10 w-10 text-amber-600" />
                <h2 className="font-heading text-lg font-semibold text-[#53565A]">
                  Account Already Linked
                </h2>
                <p className="mx-auto max-w-md text-xs text-[#53565A]/80">
                  <strong>{firebaseUser.email}</strong> is already linked to a WWME community profile. Sign in with a different verified email if you are claiming a different entry, or open your profile below.
                </p>
                <div className="pt-2">
                  <Button variant="outline" onClick={() => router.push('/my-profile')}>
                    Go to My Profile
                  </Button>
                </div>
              </>
            ) : (
              <>
                <AlertCircle className="mx-auto h-10 w-10 text-[#CB333B]" />
                <h2 className="font-heading text-lg font-semibold text-[#53565A]">
                  {verifyResult.status === 'claimed' ||
                  verifyResult.status === 'profile_already_claimed'
                    ? 'This Profile Has Already Been Claimed'
                    : 'Invite Link Not Found'}
                </h2>
                <p className="mx-auto max-w-md text-xs text-[#53565A]/80">
                  {verifyResult.status === 'claimed' ||
                  verifyResult.status === 'profile_already_claimed'
                    ? 'Single-use claim links are invalidated as soon as a profile is claimed. If you need access restored, please contact the ZET or Structure Secretariat.'
                    : 'We could not find an active claim invitation for this URL. Please confirm you opened the full link sent by ZET or Structure Secretariat.'}
                </p>
              </>
            )}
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
