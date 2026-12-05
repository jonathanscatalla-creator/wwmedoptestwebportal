'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Crown,
  KeyRound,
  LogIn,
  Mail,
  ShieldCheck,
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
  WwmeWatermark,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { refreshPortalState } from '@/lib/cloud-sync-bridge';
import { usePrivacyModal } from '@/hooks/usePrivacyModal';
import { getDefaultRouteForRole } from '@/lib/rbac';
import type { UserRole } from '@/types/communio';

export default function LoginPage() {
  const router = useRouter();
  const openPrivacyModal = usePrivacyModal((s) => s.openPrivacyModal);
  const setAuthenticatedSession = useCommunioStore((s) => s.setAuthenticatedSession);
  const verifyLocalRegisteredAccount = useCommunioStore((s) => s.verifyLocalRegisteredAccount);

  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [loginEmail, setLoginEmail] = useState('');
  const {
    signInWithGoogle,
    sendEmailSignInLink,
    isIncomingEmailSignInLink,
    completeEmailLinkSignIn,
  } = useFirebaseAuth();

  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [magicEmail, setMagicEmail] = useState('');
  const [magicLinkBusy, setMagicLinkBusy] = useState(false);
  const [magicLinkSentTo, setMagicLinkSentTo] = useState<string | null>(null);
  const [emailLinkCompleting, setEmailLinkCompleting] = useState(false);
  const [needsEmailConfirm, setNeedsEmailConfirm] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState('');
  const [confirmBusy, setConfirmBusy] = useState(false);

  const [showLegacyPassword, setShowLegacyPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handledEmailLinkRef = useRef(false);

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
        setError(res.error ?? 'Unable to complete Email Link sign-in.');
        return;
      }

      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', '/login');
      }
      router.push(
        res.role === 'zet_couple' || res.role === 'zet_priest'
          ? '/'
          : getDefaultRouteForRole(res.role ?? 'encountered_member')
      );
    });

    return () => {
      active = false;
    };
  }, [completeEmailLinkSignIn, isIncomingEmailSignInLink, router]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleSubmitting(true);
    try {
      const res = await signInWithGoogle();
      if (!res.ok) {
        setError(res.error ?? 'Unable to sign in with Google.');
        return;
      }
      router.push(res.role === 'zet_couple' || res.role === 'zet_priest' ? '/' : '/my-profile');
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleSendMagicLink = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMagicLinkBusy(true);
    try {
      const continueUrl =
        typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined;
      const res = await sendEmailSignInLink(magicEmail, continueUrl);
      if (!res.ok) {
        setError(res.error ?? 'Unable to send sign-in link.');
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
        setError(res.error ?? 'Unable to verify your email sign-in link.');
        return;
      }
      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', '/login');
      }
      setNeedsEmailConfirm(false);
      router.push(
        res.role === 'zet_couple' || res.role === 'zet_priest'
          ? '/'
          : getDefaultRouteForRole(res.role ?? 'encountered_member')
      );
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleSignInSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const resolvedEmail = loginEmail.trim().toLowerCase();
      if (!resolvedEmail.includes('@')) {
        setError('Please enter your registered email address or use Google / Email Link above.');
        return;
      }

      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          email: resolvedEmail,
          password,
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        verified?: boolean;
        error?: string;
        isMasterZet?: boolean;
        role?: UserRole;
        email?: string;
        profileId?: string;
      };

      if (!response.ok || !data.ok) {
        setError(data.error ?? 'Unable to sign in. Please check your credentials.');
        return;
      }

      if (data.verified) {
        const verifiedRole: UserRole =
          data.role ?? (data.isMasterZet ? 'zet_couple' : 'encountered_member');
        setAuthenticatedSession({
          email: data.email ?? resolvedEmail,
          role: verifiedRole,
          profileId: data.profileId ?? null,
        });
        await refreshPortalState();
        router.push(getDefaultRouteForRole(verifiedRole));
        return;
      }

      if (data.isMasterZet) {
        setAuthenticatedSession({
          email: data.email ?? resolvedEmail,
          role: 'zet_couple',
          profileId: 'cp-master-zet',
        });
        router.push(getDefaultRouteForRole('zet_couple'));
        return;
      }

      const localCheck = verifyLocalRegisteredAccount(resolvedEmail, password);
      if (localCheck.found) {
        if (!localCheck.ok) {
          setError(localCheck.error ?? 'Incorrect password for this account.');
          return;
        }
        router.push(getDefaultRouteForRole(localCheck.role ?? 'encountered_member'));
        return;
      }

      setError(
        'We could not verify that email and password. Please use Google Sign-In or a One-Tap Email Link above.'
      );
    } catch {
      setError('Unable to reach authentication service. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg py-6 space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm text-center">
        <WwmeWatermark className="absolute -right-8 -top-8 h-40 w-40" />
        <img
          src="/logos/WWME_Horizontal_Logo_RGB_1.png"
          alt="Worldwide Marriage Encounter"
          className="mx-auto h-11 w-auto object-contain"
        />
        <div className="mt-3 flex justify-center">
          <EntityTagButton
            variant="yellow"
            size="sm"
            icon={<Crown className="h-3 w-3 text-[#CB333B]" />}
            target={{
              kind: 'info',
              category: 'wwme dop portal',
              title: 'WWME Diocese of Parañaque Web Portal',
              subtitle: 'Diocesan Community & Mission Home',
              summary:
                'Sign in securely with Google Sign-In or a One-Tap Email Link (Yahoo, iCloud, Outlook, or any email), or register as a new community member.',
            }}
          >
            WWME Diocese of Parañaque Web Portal
          </EntityTagButton>
        </div>
        <h1 className="mt-2 font-heading text-xl font-semibold text-[#53565A]">
          Welcome to WWME DOP
        </h1>
        <p className="mt-1 text-xs text-[#53565A]/75">
          Sign in with Google or a One-Tap Email Link — no cellphone number or password required.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError(null);
            }}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
              mode === 'signin'
                ? 'bg-[#CB333B] text-white shadow-xs'
                : 'text-[#53565A] hover:bg-white/70'
            }`}
          >
            <LogIn className="h-3.5 w-3.5" />
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
              mode === 'register'
                ? 'bg-[#00A3AD] text-white shadow-xs'
                : 'text-[#53565A] hover:bg-white/70'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            Register / Claim
          </button>
        </div>
      </div>

      {mode === 'signin' ? (
        <Card accentStrip="red">
          <CardHeader>
            <CardTitle>Portal Sign In</CardTitle>
            <CardDescription>
              Use your Google account or request a one-tap sign-in link to any email (Yahoo, iCloud, Outlook, or Gmail).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#CB333B]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {emailLinkCompleting ? (
              <div className="rounded-xl border border-[#00A3AD]/30 bg-[#00A3AD]/[0.05] p-6 text-center text-xs font-medium text-[#006b73]">
                Completing your one-tap email sign-in...
              </div>
            ) : needsEmailConfirm ? (
              <form
                onSubmit={handleConfirmMagicEmail}
                className="space-y-3 rounded-xl border border-[#00A3AD]/30 bg-[#00A3AD]/[0.05] p-4"
              >
                <p className="text-xs font-semibold text-[#006b73]">
                  Confirm Your Email Address
                </p>
                <p className="text-[11px] leading-relaxed text-[#53565A]/80">
                  Because you opened this link on a different browser or device, please re-enter the email address where you received the link to finish signing in.
                </p>
                <Input
                  type="email"
                  required
                  value={confirmEmail}
                  onChange={(e) => setConfirmEmail(e.target.value)}
                  placeholder="name@yahoo.com or name@icloud.com"
                />
                <div className="flex items-center gap-2">
                  <Button type="submit" variant="teal" disabled={confirmBusy} className="w-full">
                    <Mail className="h-4 w-4" />
                    {confirmBusy ? 'Verifying...' : 'Confirm Email & Sign In'}
                  </Button>
                </div>
              </form>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={googleSubmitting || magicLinkBusy || submitting}
                  className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#1F2937] shadow-xs transition hover:border-[#00A3AD]/50 hover:bg-slate-50 disabled:opacity-60"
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
                  {googleSubmitting ? 'Signing in with Google…' : 'Continue with Google'}
                </button>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="mx-3 shrink text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    or use any email (no Google needed)
                  </span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>

                {magicLinkSentTo ? (
                  <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs text-emerald-950">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div className="space-y-1">
                        <p className="font-semibold">Check your email inbox!</p>
                        <p className="leading-relaxed text-emerald-900/90">
                          We sent a one-tap sign-in link to <strong>{magicLinkSentTo}</strong>. Open that email (also check Spam/Promotions just in case) and tap the link to sign in—no password needed.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={magicLinkBusy}
                        onClick={() => {
                          setMagicEmail(magicLinkSentTo);
                          setMagicLinkSentTo(null);
                        }}
                      >
                        Use a different email
                      </Button>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSendMagicLink}
                    className="space-y-3 rounded-xl border border-[#00A3AD]/25 bg-[#00A3AD]/[0.04] p-4"
                  >
                    <div className="space-y-0.5">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-[#006b73]">
                        <Mail className="h-3.5 w-3.5" />
                        One-Tap Email Link (Yahoo, iCloud, Outlook, Gmail)
                      </p>
                      <p className="text-[11px] text-[#53565A]/75">
                        Enter your email and we&apos;ll send you a secure sign-in button—no password to remember.
                      </p>
                    </div>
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
                      disabled={magicLinkBusy || googleSubmitting}
                      className="w-full"
                    >
                      <Mail className="h-4 w-4" />
                      {magicLinkBusy ? 'Sending Sign-In Link...' : 'Send One-Tap Sign-In Link'}
                    </Button>
                  </form>
                )}

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowLegacyPassword((prev) => !prev)}
                    className="flex w-full cursor-pointer items-center justify-center gap-1 text-[11px] font-medium text-[#53565A]/70 hover:text-[#CB333B]"
                  >
                    <span>Have a legacy portal password instead?</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${showLegacyPassword ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {showLegacyPassword && (
                    <form onSubmit={handleSignInSubmit} className="mt-3 space-y-3 rounded-xl border border-slate-200 bg-[#FAFAF8] p-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-[#53565A]">
                          Registered Email Address
                        </label>
                        <Input
                          type="email"
                          required
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          placeholder="you@example.com"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-[#53565A]">Password</label>
                        <Input
                          type="password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter your password"
                        />
                      </div>

                      <Button type="submit" variant="primary" disabled={submitting} className="w-full">
                        <LogIn className="h-4 w-4" />
                        {submitting ? 'Verifying...' : 'Sign In with Password'}
                      </Button>
                    </form>
                  )}
                </div>
              </>
            )}

            <p className="mt-2 text-center text-[11px] text-[#53565A]/75">
              By signing in, you agree to our{' '}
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
                RA 10173 (Data Privacy Act) ↗
              </a>
              .
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card accentStrip="teal">
          <CardHeader>
            <CardTitle>Register or Claim Your Profile</CardTitle>
            <CardDescription>
              Under RA 10173 Data Privacy protection, pre-existing community profiles are not searchable by unauthenticated visitors.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs text-[#53565A]">
            <div className="rounded-xl border border-[#00A3AD]/25 bg-[#00A3AD]/[0.05] p-4 space-y-2">
              <p className="flex items-center gap-1.5 font-semibold text-[#006b73]">
                <KeyRound className="h-4 w-4 shrink-0" />
                Already listed in our WWME DOP Community Directory?
              </p>
              <p className="leading-relaxed text-[#53565A]/80">
                Please request your personal <strong>7-day Claim Link</strong> from the{' '}
                <strong>ZET</strong> or <strong>Structure Secretariat</strong>. Once you open that link and sign in with Google, your profile will be linked 1-to-1 to your account.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-4 space-y-3">
              <p className="flex items-center gap-1.5 font-semibold text-[#53565A]">
                <ShieldCheck className="h-4 w-4 text-[#CB333B]" />
                New Encountered Couple, Priest, or Religious?
              </p>
              <p className="leading-relaxed text-[#53565A]/80">
                Submit a new member registration for Continuity Pillar &amp; ZET verification.
              </p>
              <Link
                href="/register"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#CB333B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#a82830] transition-colors"
              >
                Open New Member Registration (/register)
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="text-center">
        <Link
          href="/apply"
          className="inline-flex items-center justify-center rounded-full border border-[#CB333B]/35 bg-[#CB333B]/[0.05] px-4 py-2 text-xs font-semibold text-[#CB333B] hover:bg-[#CB333B] hover:text-white transition-colors"
        >
          Interested in attending a Weekend? Book Your Weekend (No Login Needed) →
        </Link>
      </div>
    </div>
  );
}
