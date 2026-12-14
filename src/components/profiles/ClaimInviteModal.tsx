'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Ban,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { usePermissions } from '@/hooks/usePermissions';
import {
  createProfileClaimInvite,
  getClaimInviteAdminMeta,
  revokeProfileClaimInvite,
} from '@/lib/claim-invites';
import { buildClaimInviteMessage } from '@/lib/profiles-seed';
import type { ClaimInviteAdminMeta, CommunityProfile } from '@/types/communio';

interface ClaimInviteModalProps {
  profile: CommunityProfile | null;
  onClose: () => void;
}

function formatExpiryLabel(iso: string): string {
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

export function ClaimInviteModal({ profile, onClose }: ClaimInviteModalProps) {
  if (!profile) return null;
  return <ClaimInviteModalBody key={profile.id} profile={profile} onClose={onClose} />;
}

function ClaimInviteModalBody({
  profile,
  onClose,
}: {
  profile: CommunityProfile;
  onClose: () => void;
}) {
  const { firebaseUser, portalUser, signInWithGoogle } = useFirebaseAuth();
  const { canIssueClaimInvites } = usePermissions();

  const [metaState, setMetaState] = useState<{
    key: string;
    meta: ClaimInviteAdminMeta | null;
    checkedAtMs: number;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);

  const metaKey =
    firebaseUser?.emailVerified && canIssueClaimInvites
      ? `${profile.id}:${firebaseUser.uid}`
      : null;

  useEffect(() => {
    if (!metaKey) return;
    let cancelled = false;
    getClaimInviteAdminMeta(profile.id)
      .then((meta) => {
        if (!cancelled) {
          setMetaState({ key: metaKey, meta, checkedAtMs: Date.now() });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMetaState({ key: metaKey, meta: null, checkedAtMs: Date.now() });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [metaKey, profile.id]);

  const loadingMeta = Boolean(metaKey && metaState?.key !== metaKey);
  const adminMeta = metaKey && metaState?.key === metaKey ? metaState.meta : null;
  const checkedAtMs = metaKey && metaState?.key === metaKey ? metaState.checkedAtMs : 0;

  const isClaimed = profile.isClaimed || Boolean(profile.claimedByUid);
  const metaExpired =
    adminMeta && adminMeta.status === 'pending' && checkedAtMs > 0
      ? new Date(adminMeta.expiresAt).getTime() <= checkedAtMs
      : false;
  const hasActivePendingLink =
    Boolean(adminMeta && adminMeta.status === 'pending' && !metaExpired);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const inviteMessage = generatedUrl
    ? buildClaimInviteMessage(profile, origin, generatedUrl)
    : '';

  const handleGenerate = async () => {
    if (!firebaseUser || !metaKey) return;
    setError(null);
    setBusy(true);
    try {
      const result = await createProfileClaimInvite({
        profile,
        issuedByUid: firebaseUser.uid,
        issuedByName:
          portalUser?.displayName ||
          firebaseUser.displayName ||
          firebaseUser.email ||
          'WWME DOP Leadership',
        origin,
      });
      setGeneratedUrl(result.inviteUrl);
      setMetaState({ key: metaKey, meta: result.adminMeta, checkedAtMs: Date.now() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate claim invite link.';
      setError(
        msg.includes('permission-denied')
          ? 'Only verified ZET or Structure Secretariat accounts can issue 7-day claim links.'
          : msg
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRevoke = async () => {
    if (!firebaseUser || !metaKey) return;
    setError(null);
    setBusy(true);
    try {
      const updated = await revokeProfileClaimInvite({
        profileId: profile.id,
        revokedByUid: firebaseUser.uid,
      });
      setGeneratedUrl(null);
      if (updated) {
        setMetaState({ key: metaKey, meta: updated, checkedAtMs: Date.now() });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to revoke claim link.';
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleCopyUrl = async () => {
    if (!generatedUrl) return;
    try {
      await navigator.clipboard.writeText(generatedUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyMessage = async () => {
    if (!inviteMessage) return;
    try {
      await navigator.clipboard.writeText(inviteMessage);
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/55 p-3 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="claim-invite-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90svh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto overflow-x-clip overscroll-contain rounded-2xl border border-gray-100 bg-white shadow-2xl border-t-[4px] border-t-[#F0B323]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#CB333B]" />
              <h2 id="claim-invite-title" className="font-heading text-base font-semibold text-[#53565A]">
                1-to-1 Placeholder Claim Link (7-Day)
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#53565A]/75">
              For <strong>{profile.displayName}</strong> — single-use, verified Google or Email Link required.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1 text-[#53565A] hover:bg-gray-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5 text-xs text-[#53565A]">
          {!canIssueClaimInvites ? (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-[#CB333B]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Only ZET or Structure Secretariat may generate or revoke personal 7-day claim links.
              </span>
            </div>
          ) : !firebaseUser?.emailVerified ? (
            <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
              <p className="font-semibold text-amber-950">
                Sign in with your verified leadership account to issue a cloud-secured 7-day link.
              </p>
              <Button
                variant="gold"
                size="sm"
                onClick={() => void signInWithGoogle()}
              >
                Continue with Google
              </Button>
            </div>
          ) : isClaimed ? (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <strong>Already Claimed:</strong> {profile.displayName} has already claimed this entry.
              </span>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-[#00A3AD]/25 bg-[#00A3AD]/[0.04] p-3.5 space-y-1">
                <p className="flex items-center gap-1.5 font-semibold text-[#006b73]">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  RA 10173 Authenticated Single-Use Policy
                </p>
                <p className="text-[11px] text-[#53565A]/80 leading-relaxed">
                  Only the recipient with this link can claim <strong>{profile.displayName}</strong> after signing in with Google or a One-Tap Email Link. The link expires automatically in <strong>7 days</strong> and becomes invalid immediately once redeemed or revoked.
                </p>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#CB333B]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {loadingMeta ? (
                <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3 text-center text-[11px] text-slate-500">
                  Checking existing invite status...
                </div>
              ) : (
                adminMeta && (
                  <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#53565A]">Latest Invite Status</span>
                      {hasActivePendingLink ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                          <Clock className="h-3 w-3" />
                          Active (Pending)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                          {adminMeta.status === 'revoked'
                            ? 'Revoked'
                            : adminMeta.status === 'claimed'
                              ? 'Claimed'
                              : 'Expired'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#53565A]/75">
                      Issued by <strong>{adminMeta.issuedByName}</strong> •{' '}
                      {hasActivePendingLink ? 'Expires' : 'Expired'} {formatExpiryLabel(adminMeta.expiresAt)}
                    </p>
                  </div>
                )
              )}

              {generatedUrl ? (
                <div className="space-y-3">
                  <div className="rounded-xl border border-[#F0B323]/50 bg-[#F0B323]/10 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#7A5800]">
                        Personal 7-Day Claim Link Ready
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyUrl}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#53565A] border border-[#F0B323]/60 hover:bg-[#F0B323]/20"
                      >
                        {copiedUrl ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                        {copiedUrl ? 'Copied URL' : 'Copy URL'}
                      </button>
                    </div>
                    <p className="break-all rounded-lg border border-[#F0B323]/30 bg-white px-2.5 py-2 font-mono text-[11px] text-[#53565A]">
                      {generatedUrl}
                    </p>
                    <p className="text-[11px] text-[#7A5800]">
                      Copy and send this link now — for security, the raw token is only shown once and cannot be retrieved later without issuing a new link.
                    </p>
                  </div>

                  <pre className="whitespace-pre-wrap rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 font-sans text-xs leading-relaxed text-[#53565A]">
                    {inviteMessage}
                  </pre>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {hasActivePendingLink && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={handleRevoke}
                        className="text-[#CB333B]"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        Revoke Link
                      </Button>
                    )}
                    <div className="ml-auto flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={handleGenerate}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Revoke &amp; Re-issue
                      </Button>
                      <Button variant="primary" size="sm" onClick={handleCopyMessage}>
                        {copiedMessage ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedMessage ? 'Copied Message!' : 'Copy Invite Message'}
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  {hasActivePendingLink && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={handleRevoke}
                      className="text-[#CB333B]"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Revoke Active Link
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={onClose}>
                    Cancel
                  </Button>
                  <Button
                    variant="gold"
                    size="sm"
                    disabled={busy || loadingMeta}
                    onClick={handleGenerate}
                  >
                    {hasActivePendingLink ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5" />
                        {busy ? 'Re-issuing...' : 'Revoke & Re-issue (7-Day)'}
                      </>
                    ) : (
                      <>
                        <KeyRound className="h-3.5 w-3.5" />
                        {busy ? 'Generating...' : 'Generate Claim Link (7-Day)'}
                      </>
                    )}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
