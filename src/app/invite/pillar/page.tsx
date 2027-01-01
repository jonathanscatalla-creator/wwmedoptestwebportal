'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  KeyRound,
  LogIn,
  Mail,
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
  WwmeWatermark,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { ParishSelect } from '@/components/ui/ParishSelect';
import { useCommunioStore } from '@/store/useCommunioStore';
import { getDefaultRouteForRole } from '@/lib/rbac';
import { DOP_PARISHES } from '@/lib/parishes';
import type { CanonicalPillar, ProfileEntityType } from '@/types/communio';

interface VerifiedPillarInvite {
  id: string;
  entityType: ProfileEntityType;
  inviteeName: string;
  email: string;
  secondaryEmail?: string;
  homeParish: string;
  assignedRole: CanonicalPillar;
  personalNote?: string;
  invitedBy: string;
  createdAt: string;
  expiresAt: string;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  pillarTitle: string;
  pillarSubtitle: string;
  accessRights: string[];
}

function PillarInviteAcceptContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = (searchParams.get('token') ?? '').trim();

  const acceptPillarInvitation = useCommunioStore((s) => s.acceptPillarInvitation);
  const localInvites = useCommunioStore((s) => s.pillarInvitations);

  const [loading, setLoading] = useState(true);
  const [invite, setInvite] = useState<VerifiedPillarInvite | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [mode, setMode] = useState<'new_account' | 'existing_account'>('new_account');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [homeParish, setHomeParish] = useState<string>(DOP_PARISHES[0]);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!token) {
        setLoadError('No Pillar invitation token was found in this link.');
        setLoading(false);
        return;
      }
      try {
        const res = await fetch(`/api/invites/pillar?token=${encodeURIComponent(token)}`);
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          invitation?: VerifiedPillarInvite;
        };
        if (!active) return;
        if (!res.ok || !data.ok || !data.invitation) {
          setLoadError(data.error ?? 'This Pillar invitation link is invalid or has expired.');
          setLoading(false);
          return;
        }
        const localMatch = localInvites.find((i) => i.token === token);
        if (localMatch?.status === 'revoked') {
          setLoadError('This Pillar invitation has been revoked by the ZET.');
          setLoading(false);
          return;
        }
        setInvite(data.invitation);
        setDisplayName(data.invitation.inviteeName);
        setEmail(data.invitation.email);
        setHomeParish(data.invitation.homeParish || DOP_PARISHES[0]);
      } catch {
        if (active) {
          setLoadError('Unable to verify this invitation link right now. Please try again.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [token, localInvites]);

  const handleAccept = async (e: FormEvent) => {
    e.preventDefault();
    if (!invite) return;
    setSubmitError(null);

    if (!acceptedTerms) {
      setSubmitError('Please check the confirmation box to accept your Pillar assignment and access rights.');
      return;
    }

    if (mode === 'new_account') {
      if (password.length < 8) {
        setSubmitError('Please create a password with at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setSubmitError('Passwords do not match. Please re-enter to confirm.');
        return;
      }
    } else if (!password) {
      setSubmitError('Please enter your existing account password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/invites/pillar/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          mode,
          email: email.trim().toLowerCase(),
          password,
          displayName: displayName.trim() || invite.inviteeName,
          homeParish,
          phone: phone.trim(),
          acceptedTerms,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        assignedRole?: CanonicalPillar;
        email?: string;
        displayName?: string;
        homeParish?: string;
        entityType?: ProfileEntityType;
        profileId?: string;
      };

      if (!res.ok || !data.ok) {
        setSubmitError(data.error ?? 'Could not complete your Pillar setup.');
        return;
      }

      const assignedRole = data.assignedRole ?? invite.assignedRole;
      acceptPillarInvitation({
        token,
        email: data.email ?? email.trim().toLowerCase(),
        password,
        displayName: data.displayName ?? (displayName.trim() || invite.inviteeName),
        homeParish: data.homeParish ?? homeParish,
        entityType: data.entityType ?? invite.entityType,
        assignedRole,
        phone: phone.trim() || undefined,
        profileId: data.profileId,
      });

      setSuccess(true);
      setTimeout(() => {
        router.replace(getDefaultRouteForRole(assignedRole));
      }, 1200);
    } catch {
      setSubmitError('Network error while activating your Pillar access. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-xl py-12">
        <Card accentStrip="red">
          <CardContent className="py-10 text-center space-y-2">
            <p className="text-sm font-semibold text-[#53565A]">Verifying your ZET Pillar invitation...</p>
            <p className="text-xs text-[#53565A]/70">Checking cryptographic signature and assigned Pillar access rights.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loadError || !invite) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <Card accentStrip="red">
          <CardContent className="p-6 sm:p-8 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#CB333B]">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h1 className="font-heading text-xl font-semibold text-[#53565A]">
              Pillar Invitation Unavailable
            </h1>
            <p className="text-sm text-[#53565A]/80">
              {loadError ?? 'This invitation link could not be verified.'}
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <Link href="/login">
                <Button variant="primary" size="sm">Go to Portal Sign In</Button>
              </Link>
              <Link href="/register">
                <Button variant="outline" size="sm">Register as Community Member</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (success) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <Card accentStrip="teal">
          <CardContent className="p-6 sm:p-8 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <EntityTagButton
              variant="emerald"
              size="sm"
              target={{
                kind: 'info',
                category: 'pillar stewardship',
                title: invite.pillarTitle,
                subtitle: invite.pillarSubtitle,
                summary: invite.accessRights.join(' • '),
              }}
            >
              Pillar Access Activated
            </EntityTagButton>
            <h1 className="font-heading text-2xl font-semibold text-[#53565A]">
              Welcome to {invite.pillarTitle}!
            </h1>
            <p className="text-sm text-[#53565A]/80">
              Your account (<strong>{email}</strong>) is now active with full <strong>{invite.pillarTitle}</strong> access rights. Redirecting you to your Pillar Hub...
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isCouple = invite.entityType === 'couple';

  return (
    <div className="mx-auto max-w-3xl py-4 space-y-6">
      {/* Invitation Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-8 -top-8 h-48 w-48" />
        <div className="relative space-y-3">
          <img
            src="/assets/aistudio/WWME_Primary_Logo_RGB_English_bb8e2d3b.png"
            alt="Worldwide Marriage Encounter"
            className="h-11 w-auto object-contain"
          />
          <div className="flex flex-wrap items-center gap-2">
            <EntityTagButton
              variant="yellow"
              size="sm"
              icon={<Crown className="h-3.5 w-3.5 text-[#CB333B]" />}
              target={{
                kind: 'info',
                category: 'zet invitation',
                title: 'Official ZET Pillar Invitation',
                subtitle: `Issued by ${invite.invitedBy}`,
                summary: `Expires ${new Date(invite.expiresAt).toLocaleDateString()}.`,
              }}
            >
              Official ZET Pillar Invitation
            </EntityTagButton>
            <EntityTagButton
              variant="red"
              size="sm"
              target={{
                kind: 'info',
                category: 'pillar stewardship',
                title: invite.pillarTitle,
                subtitle: invite.pillarSubtitle,
                summary: invite.accessRights.join(' • '),
              }}
            >
              {invite.pillarTitle}
            </EntityTagButton>
          </div>
          <h1 className="font-heading text-2xl font-semibold text-[#53565A] sm:text-3xl">
            Dearest {invite.inviteeName}, You Are Invited to Serve!
          </h1>
          <p className="text-sm text-[#53565A]/85 leading-relaxed">
            <strong>{invite.invitedBy}</strong> has invited {isCouple ? 'you as a couple' : 'you'} to serve as{' '}
            <strong className="text-[#CB333B]">{invite.pillarTitle}</strong> ({invite.pillarSubtitle}) in the WWME Philippines Web Portal (Diocese of Parañaque).
          </p>
          {invite.personalNote && (
            <div className="rounded-xl border border-[#F0B323]/40 bg-[#F0B323]/12 p-3.5 text-xs text-[#7A5800]">
              <p className="font-semibold">Personal Note from ZET:</p>
              <p className="mt-1 leading-relaxed">{invite.personalNote}</p>
            </div>
          )}
        </div>
      </div>

      {/* Assigned Access Rights Overview */}
      <Card accentStrip="yellow">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-5 w-5 text-[#00A3AD]" />
            Access Rights Included with {invite.pillarTitle}
          </CardTitle>
          <CardDescription>
            Accepting this invitation immediately grants the following WWME DOP portal permissions:
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-xs sm:text-sm text-[#53565A]">
            {invite.accessRights.map((right) => (
              <li key={right} className="flex items-start gap-2">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#F0B323]" />
                <span>{right}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Account Creation / Existing Account Acceptance Form */}
      <Card accentStrip="red">
        <CardHeader>
          <CardTitle>Accept Pillar Role &amp; Activate Portal Access</CardTitle>
          <CardDescription>
            Create {isCouple ? 'your new couple account' : 'your new account'} below, or switch to &ldquo;Already Have an Account&rdquo; to link an existing login.
          </CardDescription>
          <div className="grid grid-cols-1 gap-2 pt-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setMode('new_account');
                setSubmitError(null);
              }}
              className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                mode === 'new_account'
                  ? 'border-[#CB333B] bg-[#CB333B] text-white'
                  : 'border-gray-200 bg-[#FAFAF8] text-[#53565A] hover:border-[#CB333B]/40'
              }`}
            >
              <UserPlus className="h-4 w-4 shrink-0" />
              Create New Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('existing_account');
                setSubmitError(null);
              }}
              className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                mode === 'existing_account'
                  ? 'border-[#00A3AD] bg-[#00A3AD] text-white'
                  : 'border-gray-200 bg-[#FAFAF8] text-[#53565A] hover:border-[#00A3AD]/40'
              }`}
            >
              <LogIn className="h-4 w-4 shrink-0" />
              Already Have an Account
            </button>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAccept} className="space-y-4">
            {submitError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#CB333B]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#53565A]">
                  {isCouple ? 'Couple Display Name *' : 'Priest / Religious Name *'}
                </label>
                <Input
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={isCouple ? 'e.g. Dado & Cory Hipolito' : 'e.g. Fr. Carlo Santos'}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#53565A]">
                  Account Email Address *
                </label>
                <div className="relative">
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="couple@example.com"
                  />
                </div>
              </div>

              {mode === 'new_account' && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#53565A]">Home Parish</label>
                    <ParishSelect value={homeParish} onChange={setHomeParish} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#53565A]">
                      Mobile Number (Optional)
                    </label>
                    <Input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+63 917 000 0000"
                    />
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#53565A]">
                  {mode === 'new_account' ? 'Create Password (min. 8 chars) *' : 'Existing Account Password *'}
                </label>
                <Input
                  type="password"
                  required
                  minLength={mode === 'new_account' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'new_account' ? 'At least 8 characters' : 'Enter your password'}
                />
              </div>

              {mode === 'new_account' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#53565A]">
                    Confirm Password *
                  </label>
                  <Input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                  />
                </div>
              )}
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 text-xs text-[#53565A] cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#CB333B]"
              />
              <span>
                {isCouple ? 'We accept' : 'I accept'} the ZET assignment to serve as{' '}
                <strong>{invite.pillarTitle}</strong> and agree to steward WWME DOP community records responsibly under Republic Act 10173 (Data Privacy Act).
              </span>
            </label>

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
              <Link href="/login" className="text-xs font-medium text-[#53565A]/75 hover:text-[#CB333B]">
                ← Back to Portal Sign In
              </Link>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={submitting}
                className="w-full sm:w-auto"
              >
                <KeyRound className="h-4 w-4 text-[#F0B323]" />
                {submitting
                  ? 'Activating Pillar Access...'
                  : mode === 'new_account'
                    ? `Create Account & Accept ${invite.pillarTitle}`
                    : `Sign In & Accept ${invite.pillarTitle}`}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <p className="text-center text-[11px] text-[#53565A]/65">
        <Mail className="mr-1 inline h-3 w-3" />
        Invitation issued to {invite.email}
        {invite.secondaryEmail ? ` & ${invite.secondaryEmail}` : ''} • Expires{' '}
        {new Date(invite.expiresAt).toLocaleDateString()}
      </p>
    </div>
  );
}

export default function PillarInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl py-12 text-center text-xs text-[#53565A]/70">
          Loading Pillar invitation...
        </div>
      }
    >
      <PillarInviteAcceptContent />
    </Suspense>
  );
}
