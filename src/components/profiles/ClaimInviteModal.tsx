'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Check, Copy, ExternalLink, KeyRound, X } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { buildClaimInviteMessage } from '@/lib/profiles-seed';
import type { CommunityProfile } from '@/types/communio';

interface ClaimInviteModalProps {
  profile: CommunityProfile | null;
  onClose: () => void;
}

export function ClaimInviteModal({ profile, onClose }: ClaimInviteModalProps) {
  const [copied, setCopied] = useState(false);

  if (!profile) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const inviteText = buildClaimInviteMessage(profile, origin);
  const claimPath = `/claim?token=${encodeURIComponent(profile.claimToken ?? '')}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="claim-invite-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl border border-gray-100 bg-white shadow-2xl border-t-[4px] border-t-[#F0B323]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#CB333B]" />
              <h2 id="claim-invite-title" className="font-heading text-base font-semibold text-[#53565A]">
                Claim Invitation Ready (72-Hour Token)
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#53565A]/75">
              For <strong>{profile.displayName}</strong> — send via Facebook Messenger, SMS, or Email.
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

        <div className="space-y-4 px-6 py-5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F0B323]/40 bg-[#F0B323]/12 px-4 py-2.5 text-xs">
            <span className="font-medium text-[#7A5800]">Personal Claim Code:</span>
            <EntityTagButton
              variant="yellow"
              className="font-mono text-xs font-bold"
              target={{ kind: 'profile', profileId: profile.id }}
            >
              {profile.claimToken}
            </EntityTagButton>
          </div>

          <pre className="whitespace-pre-wrap rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 font-sans text-xs leading-relaxed text-[#53565A]">
            {inviteText}
          </pre>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Link
              href={claimPath}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00A3AD] hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Test Claim Link Now
            </Link>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={onClose}>
                Close
              </Button>
              <Button variant="primary" size="sm" onClick={handleCopy}>
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied Invite!' : 'Copy for Messenger / SMS'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
