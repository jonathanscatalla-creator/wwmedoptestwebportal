'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Church,
  Crown,
  Heart,
  LogIn,
  Search,
  ShieldCheck,
  UserPlus,
  X,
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
import { refreshPortalState } from '@/lib/cloud-sync-bridge';
import { usePrivacyModal } from '@/hooks/usePrivacyModal';
import { getDefaultRouteForRole } from '@/lib/rbac';
import { isMasterZetEmail, resolvePortalRoleForProfile } from '@/lib/auth-security';
import { formatWeekendName, fuzzyMatch } from '@/lib/utils';
import type { CommunityProfile, UserRole } from '@/types/communio';

export default function LoginPage() {
  const router = useRouter();
  const openPrivacyModal = usePrivacyModal((s) => s.openPrivacyModal);
  const setAuthenticatedSession = useCommunioStore((s) => s.setAuthenticatedSession);
  const verifyLocalRegisteredAccount = useCommunioStore((s) => s.verifyLocalRegisteredAccount);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const ecclesialMandates = useCommunioStore((s) => s.ecclesialMandates);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const registeredAccounts = useCommunioStore((s) => s.registeredAccounts);
  const claimAndRegisterExistingProfile = useCommunioStore(
    (s) => s.claimAndRegisterExistingProfile
  );

  // Mode: Sign In vs. Register (with Directory Lookup & Claim)
  const [mode, setMode] = useState<'signin' | 'register'>('signin');

  // Sign-In State (accepts Email, Couple Name without heart, or Priest/Religious Name)
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [selectedSignInProfile, setSelectedSignInProfile] = useState<CommunityProfile | null>(null);
  const [showSignInSuggestions, setShowSignInSuggestions] = useState(false);
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Register + Directory Lookup & Claim State
  const [lookupName, setLookupName] = useState('');
  const [selectedProfile, setSelectedProfile] = useState<CommunityProfile | null>(null);
  const [wantsToClaim, setWantsToClaim] = useState(false);
  const [claimEmail, setClaimEmail] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [claimConfirmPassword, setClaimConfirmPassword] = useState('');
  const [claimConsent, setClaimConsent] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  const isProfileAlreadyRegistered = (p: CommunityProfile): boolean => {
    if (p.isClaimed || Boolean(p.claimedAt) || p.id === 'cp-master-zet') return true;
    const emails = [p.husbandEmail, p.wifeEmail, p.clergyEmail]
      .filter(Boolean)
      .map((e) => e!.trim().toLowerCase());
    return registeredAccounts.some(
      (a) => a.profileId === p.id || emails.includes(a.email.trim().toLowerCase())
    );
  };

  const normalizeQuery = (raw: string) =>
    raw
      .replace(/[❤️♥❤&+]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const buildProfileHaystack = (p: CommunityProfile) =>
    normalizeQuery(
      [
        p.displayName,
        p.husbandNickname,
        p.husbandFirstName,
        p.husbandLastName,
        p.wifeNickname,
        p.wifeFirstName,
        p.wifeLastName,
        p.clergyNickname,
        p.clergyFullName,
        p.religiousTitle,
        p.husbandEmail,
        p.wifeEmail,
        p.clergyEmail,
      ]
        .filter(Boolean)
        .join(' ')
    );

  const signInMatches = useMemo(() => {
    const q = normalizeQuery(loginIdentifier);
    if (q.length < 2) return [];
    return communityProfiles
      .filter((p) => {
        if (p.approvalStatus === 'rejected') return false;
        return fuzzyMatch(buildProfileHaystack(p), q);
      })
      .slice(0, 6);
  }, [communityProfiles, loginIdentifier]);

  const directoryMatches = useMemo(() => {
    const q = normalizeQuery(lookupName);
    if (q.length < 2) return [];
    return communityProfiles
      .filter((p) => {
        if (p.approvalStatus === 'rejected') return false;
        return fuzzyMatch(buildProfileHaystack(p), q);
      })
      .slice(0, 6);
  }, [communityProfiles, lookupName]);

  const handleSelectDirectoryMatch = (profile: CommunityProfile) => {
    setSelectedProfile(profile);
    setWantsToClaim(false);
    setClaimError(null);
    const defaultEmail =
      profile.entityType === 'couple'
        ? profile.husbandEmail || profile.wifeEmail || ''
        : profile.clergyEmail || '';
    setClaimEmail(defaultEmail);
    setClaimPassword('');
    setClaimConfirmPassword('');
    setClaimConsent(false);
  };

  const handleSignInSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const rawId = loginIdentifier.trim();
      let matchedProfile = selectedSignInProfile;
      let resolvedEmail = rawId.toLowerCase();

      // If user typed a couple name or priest/religious name instead of an email, resolve via fuzzy directory match
      if (!rawId.includes('@')) {
        if (!matchedProfile) {
          matchedProfile = signInMatches[0] ?? null;
        }
        if (!matchedProfile) {
          setError(
            'We could not find a matching couple, priest/religious, or email in our directory. Please select a suggested match or enter your registered email address.'
          );
          return;
        }
        const profileEmail =
          matchedProfile.entityType === 'couple'
            ? matchedProfile.husbandEmail || matchedProfile.wifeEmail || ''
            : matchedProfile.clergyEmail || '';
        resolvedEmail = profileEmail
          ? profileEmail.trim().toLowerCase()
          : `${matchedProfile.id}@wwmedop.local`;
      } else if (!matchedProfile) {
        if (isMasterZetEmail(resolvedEmail)) {
          matchedProfile =
            communityProfiles.find((p) => p.id === 'cp-master-zet') ?? null;
        }
        if (!matchedProfile) {
          matchedProfile =
            communityProfiles.find(
              (p) =>
                p.husbandEmail?.toLowerCase() === resolvedEmail ||
                p.wifeEmail?.toLowerCase() === resolvedEmail ||
                p.clergyEmail?.toLowerCase() === resolvedEmail ||
                p.personalCalendarEmail?.toLowerCase() === resolvedEmail ||
                p.survivingSpouseEmail?.toLowerCase() === resolvedEmail
            ) ?? null;
        }
      }

      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          email: resolvedEmail.includes('@') ? resolvedEmail : undefined,
          profileId: matchedProfile?.id,
          password,
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        verified?: boolean;
        error?: string;
        isMasterZet?: boolean;
        isNewAccount?: boolean;
        role?: UserRole;
        email?: string;
        profileId?: string;
      };

      if (!response.ok || !data.ok) {
        setError(data.error ?? 'Unable to sign in. Please check your credentials.');
        return;
      }

      // 1. Server-verified login (HttpOnly session cookie is now set)
      if (data.verified) {
        const verifiedRole: UserRole = data.role ?? (data.isMasterZet ? 'zet_couple' : 'encountered_member');
        setAuthenticatedSession({
          email: data.email ?? resolvedEmail,
          role: verifiedRole,
          profileId: data.profileId ?? matchedProfile?.id ?? 'cp-master-zet',
        });
        await refreshPortalState();
        router.push(getDefaultRouteForRole(verifiedRole));
        return;
      }

      // 2. Local fallback (dev without cloud storage): Master ZET direct access
      if (data.isMasterZet) {
        setAuthenticatedSession({
          email: data.email ?? resolvedEmail,
          role: 'zet_couple',
          profileId: 'cp-master-zet',
        });
        router.push(getDefaultRouteForRole('zet_couple'));
        return;
      }

      // 3. Local fallback: registered account password check
      const localCheck = verifyLocalRegisteredAccount(resolvedEmail, password);
      if (localCheck.found) {
        if (!localCheck.ok) {
          setError(localCheck.error ?? 'Incorrect password for this account.');
          return;
        }
        router.push(getDefaultRouteForRole(localCheck.role ?? 'encountered_member'));
        return;
      }

      // 4. Roster Gate: Block users who are NOT yet in the WWME DOP Community Roster
      if (!matchedProfile) {
        setError(
          'We could not find your email or name in the WWME Diocese of Parañaque Community Roster. If you are an encountered couple, priest, or religious not yet listed, please switch to the "Register" tab above to submit your profile for verification.'
        );
        return;
      }

      // 5. Approval Gate: Block profiles pending ZET / Continuity verification
      if (matchedProfile.approvalStatus === 'pending_review') {
        setError(
          `Your profile (${matchedProfile.displayName}) is currently pending verification by our Continuity Pillar & ZET. We will notify you by email once your profile is approved and live.`
        );
        return;
      }

      if (matchedProfile.approvalStatus === 'rejected') {
        setError(
          'Your registration could not be verified at this time. Please reach out to the WWME DOP Secretariat or ZET for assistance.'
        );
        return;
      }

      const resolvedRole = resolvePortalRoleForProfile(
        matchedProfile,
        ecclesialMandates,
        weekendTeams
      );
      setAuthenticatedSession({
        email: data.email ?? resolvedEmail,
        role: resolvedRole,
        profileId: matchedProfile.id,
      });

      router.push(getDefaultRouteForRole(resolvedRole));
    } catch {
      setError('Unable to reach authentication service. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaimRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProfile) return;
    setClaimError(null);

    if (claimPassword !== claimConfirmPassword) {
      setClaimError('Passwords do not match. Please re-enter your password.');
      return;
    }
    if (!claimConsent) {
      setClaimError('Please confirm your RA 10173 Data Privacy consent to continue.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          profileId: selectedProfile.id,
          email: claimEmail,
          password: claimPassword,
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        verified?: boolean;
        error?: string;
        role?: UserRole;
        email?: string;
        profileId?: string;
      };

      if (!response.ok || !data.ok) {
        setClaimError(data.error ?? 'Unable to complete registration.');
        return;
      }

      if (data.verified) {
        setAuthenticatedSession({
          email: data.email ?? claimEmail.trim().toLowerCase(),
          role: data.role ?? 'encountered_member',
          profileId: data.profileId ?? selectedProfile.id,
        });
        await refreshPortalState();
        router.push('/my-profile');
        return;
      }

      // Local dev fallback when cloud storage is not configured
      const res = claimAndRegisterExistingProfile(selectedProfile.id, {
        email: claimEmail,
        password: claimPassword,
      });
      if (!res.ok) {
        setClaimError(res.error ?? 'Unable to complete registration.');
        return;
      }
      router.push('/my-profile');
    } catch {
      setClaimError('Unable to reach authentication service. Please try again.');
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
              subtitle: 'Diocesan Community & Stewardship Hub',
              summary: 'Sign in with your registered email, couple name, or priest/religious name, or claim your WWME DOP directory profile.',
            }}
          >
            WWME Diocese of Parañaque Web Portal
          </EntityTagButton>
        </div>
        <h1 className="mt-2 font-heading text-xl font-semibold text-[#53565A]">
          Welcome to WWME DOP
        </h1>
        <p className="mt-1 text-xs text-[#53565A]/75">
          Sign in with your email, couple name, or priest/religious name — or register to claim your WWME DOP directory profile.
        </p>

        {/* Sign In vs. Register Segmented Choice */}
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
              setClaimError(null);
            }}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
              mode === 'register'
                ? 'bg-[#00A3AD] text-white shadow-xs'
                : 'text-[#53565A] hover:bg-white/70'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            Register
          </button>
        </div>
      </div>

      {mode === 'signin' ? (
        <Card accentStrip="red">
          <CardHeader>
            <CardTitle>Portal Sign In</CardTitle>
            <CardDescription>
              Enter your registered email address, couple name (no heart needed), or priest / religious name.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSignInSubmit} className="space-y-4">
              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#CB333B]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#53565A]">
                  Email Address, Couple Name, or Priest / Religious Name
                </label>
                <div className="relative">
                  <Input
                    type="text"
                    required
                    value={loginIdentifier}
                    onFocus={() => setShowSignInSuggestions(true)}
                    onChange={(e) => {
                      setLoginIdentifier(e.target.value);
                      setSelectedSignInProfile(null);
                      setShowSignInSuggestions(true);
                    }}
                    placeholder="e.g., email@domain.com, Jonathan Eden, Jay Ana, or Fr. Edgar"
                    className="pr-8"
                  />
                  {loginIdentifier && (
                    <button
                      type="button"
                      onClick={() => {
                        setLoginIdentifier('');
                        setSelectedSignInProfile(null);
                        setShowSignInSuggestions(false);
                      }}
                      aria-label="Clear input"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#CB333B]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Fuzzy Autocomplete Suggestions for Sign In */}
                {showSignInSuggestions && !selectedSignInProfile && signInMatches.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-white shadow-md divide-y divide-slate-100 overflow-hidden">
                    <p className="bg-slate-50 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Possible Matches — Tap to Select
                    </p>
                    {signInMatches.map((p) => {
                      const pEmail =
                        p.entityType === 'couple'
                          ? p.husbandEmail || p.wifeEmail || ''
                          : p.clergyEmail || '';
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSelectedSignInProfile(p);
                            setLoginIdentifier(p.displayName);
                            setShowSignInSuggestions(false);
                          }}
                          className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left hover:bg-[#FAFAF8] transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#53565A] truncate flex items-center gap-1.5">
                              {p.entityType === 'couple' ? (
                                <Heart className="h-3 w-3 shrink-0 text-[#CB333B]" />
                              ) : (
                                <Church className="h-3 w-3 shrink-0 text-[#00A3AD]" />
                              )}
                              <span>{p.displayName}</span>
                            </p>
                            <p className="text-[11px] text-[#53565A]/70 truncate">
                              {pEmail || p.homeParish}
                            </p>
                          </div>
                          <span className="shrink-0 text-[10px] font-semibold text-[#007a82]">
                            Select
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {selectedSignInProfile && (
                  <p className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    Signing in as <strong>{selectedSignInProfile.displayName}</strong>
                  </p>
                )}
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
                {submitting ? 'Verifying...' : 'Sign In'}
              </Button>
            </form>

            <p className="mt-3 text-center text-[11px] text-[#53565A]/75">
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
            <CardTitle>Register for the WWME Web Portal</CardTitle>
            <CardDescription>
              First, enter your Couple Name or Priest / Religious Name so we can check if your details are already in our WWME DOP Master Directory.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Step 1: Directory Lookup by Couple Name or Priest/Religious Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#53565A]">
                Couple Name or Priest / Religious Name
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={lookupName}
                  onChange={(e) => {
                    setLookupName(e.target.value);
                    setSelectedProfile(null);
                    setWantsToClaim(false);
                    setClaimError(null);
                  }}
                  placeholder="e.g., Dado & Cory Hipolito, Jonathan & Eden, Fr. Edgar Moron..."
                  className="pl-9 pr-8"
                />
                {lookupName && (
                  <button
                    type="button"
                    onClick={() => {
                      setLookupName('');
                      setSelectedProfile(null);
                      setWantsToClaim(false);
                    }}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#CB333B]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Matching Directory Entries List */}
            {!selectedProfile && lookupName.trim().length >= 2 && (
              <div className="space-y-2">
                {directoryMatches.length > 0 ? (
                  <>
                    <p className="text-[11px] font-semibold text-[#007a82]">
                      We found {directoryMatches.length} matching{' '}
                      {directoryMatches.length === 1 ? 'entry' : 'entries'} in the WWME DOP Master Directory — click yours to review and claim:
                    </p>
                    <div className="space-y-2">
                      {directoryMatches.map((p) => {
                        const alreadyRegistered = isProfileAlreadyRegistered(p);
                        return (
                          <div
                            key={p.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => handleSelectDirectoryMatch(p)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleSelectDirectoryMatch(p);
                              }
                            }}
                            className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#FAFAF8] p-3 text-left transition-colors hover:border-[#00A3AD] hover:bg-white"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                {p.entityType === 'couple' ? (
                                  <Heart className="h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                                ) : (
                                  <Church className="h-3.5 w-3.5 shrink-0 text-[#00A3AD]" />
                                )}
                                <span className="font-heading text-sm font-semibold text-[#53565A] truncate">
                                  {p.displayName}
                                </span>
                              </div>
                              <p className="mt-0.5 text-[11px] text-[#53565A]/75 truncate">
                                {p.entityType === 'couple' ? 'Married Couple' : 'Priest / Religious'}
                                {p.weekendDate ? ` • ${formatWeekendName(p.weekendDate)}` : ''}
                                {p.homeParish ? ` • ${p.homeParish}` : ''}
                              </p>
                            </div>
                            <EntityTagButton
                              size="xs"
                              variant={alreadyRegistered ? 'emerald' : 'teal'}
                              showChevron
                              onClick={() => handleSelectDirectoryMatch(p)}
                            >
                              {alreadyRegistered ? 'Already Registered' : 'Review Info'}
                            </EntityTagButton>
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-[#FAFAF8] p-4 text-center space-y-2.5">
                    <p className="text-xs text-[#53565A]">
                      We didn&apos;t find an existing directory entry for{' '}
                      <strong>“{lookupName.trim()}”</strong> yet.
                    </p>
                    <Link
                      href="/register"
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#CB333B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#a82830] transition-colors"
                    >
                      Continue to New Member Registration
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Present Existing Directory Info & Check if Already Registered */}
            {selectedProfile && (
              <div
                className={`rounded-2xl border p-4 space-y-3 ${
                  isProfileAlreadyRegistered(selectedProfile)
                    ? 'border-emerald-300 bg-emerald-50/40'
                    : 'border-[#00A3AD]/40 bg-[#00A3AD]/[0.04]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <EntityTagButton
                      size="sm"
                      variant={
                        isProfileAlreadyRegistered(selectedProfile) ? 'emerald' : 'teal'
                      }
                      target={{
                        kind: 'info',
                        category: 'directory status',
                        title: selectedProfile.displayName,
                        subtitle: selectedProfile.homeParish,
                        summary: isProfileAlreadyRegistered(selectedProfile)
                          ? 'This WWME DOP directory profile is already claimed and registered.'
                          : 'This profile was found in the WWME DOP Master Directory and is ready to be claimed.',
                      }}
                    >
                      {isProfileAlreadyRegistered(selectedProfile)
                        ? 'Already Registered on WWME DOP Portal'
                        : 'Found in WWME DOP Master Directory'}
                    </EntityTagButton>
                    <h3 className="mt-1.5 font-heading text-base font-semibold text-[#53565A]">
                      {selectedProfile.displayName}
                    </h3>
                    <p className="text-[11px] text-[#53565A]/75">
                      {selectedProfile.entityType === 'couple'
                        ? 'Married Couple'
                        : 'Priest / Religious'}
                      {selectedProfile.weekendDate
                        ? ` • ${formatWeekendName(selectedProfile.weekendDate)}`
                        : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProfile(null);
                      setWantsToClaim(false);
                    }}
                    className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-[#CB333B]"
                    title="Choose a different entry"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Summary of Info on File */}
                <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs space-y-1.5 text-[#53565A]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Information Currently on File
                  </p>
                  {selectedProfile.entityType === 'couple' ? (
                    <>
                      {(selectedProfile.husbandFirstName || selectedProfile.husbandLastName) && (
                        <p>
                          <strong>Husband:</strong>{' '}
                          {[selectedProfile.husbandFirstName, selectedProfile.husbandLastName]
                            .filter(Boolean)
                            .join(' ')}
                          {selectedProfile.husbandNickname
                            ? ` (${selectedProfile.husbandNickname})`
                            : ''}
                        </p>
                      )}
                      {(selectedProfile.wifeFirstName || selectedProfile.wifeLastName) && (
                        <p>
                          <strong>Wife:</strong>{' '}
                          {[selectedProfile.wifeFirstName, selectedProfile.wifeLastName]
                            .filter(Boolean)
                            .join(' ')}
                          {selectedProfile.wifeNickname
                            ? ` (${selectedProfile.wifeNickname})`
                            : ''}
                        </p>
                      )}
                      {(selectedProfile.husbandPhone || selectedProfile.wifePhone) && (
                        <p>
                          <strong>Mobile:</strong>{' '}
                          {[selectedProfile.husbandPhone, selectedProfile.wifePhone]
                            .filter(Boolean)
                            .join(' / ')}
                        </p>
                      )}
                      {(selectedProfile.husbandEmail || selectedProfile.wifeEmail) && (
                        <p>
                          <strong>Email:</strong>{' '}
                          {[selectedProfile.husbandEmail, selectedProfile.wifeEmail]
                            .filter(Boolean)
                            .join(' / ')}
                        </p>
                      )}
                      {(selectedProfile.churchWeddingDate || selectedProfile.civilWeddingDate) && (
                        <p>
                          <strong>Wedding Anniversary:</strong>{' '}
                          {selectedProfile.churchWeddingDate || selectedProfile.civilWeddingDate}
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      {selectedProfile.clergyFullName && (
                        <p>
                          <strong>Name:</strong> {selectedProfile.religiousTitle ?? ''}{' '}
                          {selectedProfile.clergyFullName}
                        </p>
                      )}
                      {selectedProfile.religiousOrder && (
                        <p>
                          <strong>Diocese / Congregation:</strong> {selectedProfile.religiousOrder}
                        </p>
                      )}
                      {selectedProfile.clergyPhone && (
                        <p>
                          <strong>Mobile:</strong> {selectedProfile.clergyPhone}
                        </p>
                      )}
                      {selectedProfile.clergyEmail && (
                        <p>
                          <strong>Email:</strong> {selectedProfile.clergyEmail}
                        </p>
                      )}
                      {selectedProfile.ordinationOrProfessionDate && (
                        <p>
                          <strong>Ordination / Vows:</strong>{' '}
                          {selectedProfile.ordinationOrProfessionDate}
                        </p>
                      )}
                    </>
                  )}
                  {selectedProfile.originalWeekendVenue && (
                    <p>
                      <strong>Original Weekend Venue:</strong>{' '}
                      {selectedProfile.originalWeekendVenue}
                    </p>
                  )}
                  {selectedProfile.homeAddress && (
                    <p>
                      <strong>Address / City:</strong> {selectedProfile.homeAddress}
                    </p>
                  )}
                  <p>
                    <strong>Parish / Diocese:</strong> {selectedProfile.homeParish}
                  </p>
                </div>

                {isProfileAlreadyRegistered(selectedProfile) ? (
                  <div className="rounded-xl border border-emerald-200 bg-white p-3.5 space-y-2.5">
                    <div className="flex items-start gap-2 text-xs text-emerald-900">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <p className="leading-relaxed">
                        <strong>You already have a registered profile!</strong> Good news,{' '}
                        <strong>{selectedProfile.displayName}</strong> — your account is already active on the WWME DOP Web Portal. Please sign in instead of registering again.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="primary"
                      className="w-full"
                      onClick={() => {
                        setSelectedSignInProfile(selectedProfile);
                        setLoginIdentifier(selectedProfile.displayName);
                        setShowSignInSuggestions(false);
                        setMode('signin');
                        setError(null);
                      }}
                    >
                      <LogIn className="h-4 w-4" />
                      Sign In as {selectedProfile.displayName}
                    </Button>
                  </div>
                ) : !wantsToClaim ? (
                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-semibold text-[#53565A]">
                      Is this you? Would you like to claim this information as you register?
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Button
                        type="button"
                        variant="teal"
                        onClick={() => setWantsToClaim(true)}
                        className="flex-1"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Yes, Claim This Info &amp; Register
                      </Button>
                      <Link
                        href="/register"
                        className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#53565A] hover:border-[#CB333B]/40 hover:text-[#CB333B]"
                      >
                        Not Me — Register Fresh
                      </Link>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleClaimRegisterSubmit} className="space-y-3 border-t border-[#00A3AD]/20 pt-3">
                    <p className="text-xs font-semibold text-[#007a82]">
                      Create your portal login to claim {selectedProfile.displayName}
                    </p>
                    {claimError && (
                      <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-[#CB333B]">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{claimError}</span>
                      </div>
                    )}
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#53565A]">
                        Portal Email Address *
                      </label>
                      <Input
                        type="email"
                        required
                        value={claimEmail}
                        onChange={(e) => setClaimEmail(e.target.value)}
                        placeholder="you@example.com"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-[#53565A]">
                          Create Password *
                        </label>
                        <Input
                          type="password"
                          required
                          minLength={6}
                          value={claimPassword}
                          onChange={(e) => setClaimPassword(e.target.value)}
                          placeholder="Min. 6 characters"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-[#53565A]">
                          Confirm Password *
                        </label>
                        <Input
                          type="password"
                          required
                          minLength={6}
                          value={claimConfirmPassword}
                          onChange={(e) => setClaimConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                        />
                      </div>
                    </div>
                    <label className="flex items-start gap-2 text-[11px] text-[#53565A] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={claimConsent}
                        onChange={(e) => setClaimConsent(e.target.checked)}
                        className="mt-0.5 h-3.5 w-3.5 accent-[#00A3AD]"
                      />
                      <span>
                        I confirm this is my WWME DOP profile and give consent under{' '}
                        <strong>RA 10173 (Data Privacy Act)</strong> to manage my details in the portal.
                      </span>
                    </label>
                    <Button type="submit" variant="teal" className="w-full">
                      <ShieldCheck className="h-4 w-4" />
                      Claim Profile &amp; Complete Registration
                    </Button>
                  </form>
                )}
              </div>
            )}

            {/* Direct Link if They Prefer Full Registration Form */}
            {!selectedProfile && (
              <div className="border-t border-gray-100 pt-3 flex items-center justify-between text-xs">
                <span className="text-[#53565A]/70">Not in the directory yet?</span>
                <Link
                  href="/register"
                  className="font-semibold text-[#CB333B] hover:underline"
                >
                  Open Full Registration Form →
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Footer Link to Public Weekend Booking */}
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
