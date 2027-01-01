'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  CheckCircle2,
  Heart,
  LogOut,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Button, Card } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import { getZoneBoardPortfolioMeta } from '@/lib/zone-board';

export default function BoardInvitationAcceptancePage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const token = decodeURIComponent(params?.token ?? '');

  const boardInvitations = useCommunioStore((s) => s.boardInvitations);
  const respondToBoardInvitation = useCommunioStore((s) => s.respondToBoardInvitation);
  const setClaimedProfileId = useCommunioStore((s) => s.setClaimedProfileId);
  const logout = useCommunioStore((s) => s.logout);

  const [responseNotes, setResponseNotes] = useState('');
  const [showDeclineBox, setShowDeclineBox] = useState(false);

  const invitation = boardInvitations.find((inv) => inv.invitationToken === token);

  if (!invitation) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <Card accentStrip="red" className="p-8 text-center space-y-4">
          <img
            src="/assets/aistudio/WWME_Vertical_Logo_RGB_English_c6b0dfc2.png"
            alt="WWME Logo"
            className="mx-auto h-16 w-auto object-contain"
          />
          <h1 className="font-heading text-xl font-semibold text-[#53565A]">
            Board Invitation Link Not Found
          </h1>
          <p className="text-sm text-[#53565A]/80">
            This invitation link may have expired, been rescinded, or belongs to a different browser session. Sign in to the portal to check for any pending Board invitations.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Link href="/login">
              <Button variant="primary">Sign In to Portal</Button>
            </Link>
            <Link href="/zet/board">
              <Button variant="outline">View Zone Board</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const portfolioMeta = getZoneBoardPortfolioMeta(invitation.role);

  return (
    <div className="mx-auto max-w-2xl py-6">
      <div className="overflow-hidden rounded-2xl border border-[#F0B323]/60 bg-white shadow-xl">
        {/* Soft Gold Header */}
        <div className="border-b border-[#F0B323]/40 bg-gradient-to-br from-[#FFF9E6] via-[#FFFDF5] to-white px-6 py-7 text-center">
          <img
            src="/assets/aistudio/WWME_Vertical_Logo_RGB_English_c6b0dfc2.png"
            alt="WWME Double-Ring Logo"
            className="mx-auto h-16 w-auto object-contain"
          />
          <p className="mt-3 text-[11px] font-bold uppercase tracking-widest text-[#CB333B]">
            Worldwide Marriage Encounter • Diocese of Parañaque
          </p>
          <h1 className="mt-1 font-heading text-2xl font-bold text-[#53565A]">
            A Calling to Servant Leadership
          </h1>
          <div className="mt-3 flex justify-center">
            <EntityTagButton
              variant="gold"
              size="sm"
              target={{
                kind: 'info',
                category: 'zone board role',
                title: portfolioMeta.label,
                subtitle: 'Diocese of Parañaque Zone Board',
                summary: invitation.customMessage,
              }}
            >
              {portfolioMeta.icon} {portfolioMeta.label}
            </EntityTagButton>
          </div>
        </div>

        <div className="space-y-5 p-6 text-sm text-[#53565A]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>
              Prepared for <strong>{invitation.coupleDisplayName}</strong>
            </span>
            <EntityTagButton
              size="sm"
              variant={
                invitation.status === 'accepted'
                  ? 'emerald'
                  : invitation.status === 'declined'
                  ? 'crimson'
                  : invitation.status === 'rescinded'
                  ? 'slate'
                  : 'amber'
              }
              target={{
                kind: 'info',
                category: 'board invitation status',
                title:
                  invitation.status === 'pending'
                    ? 'Awaiting Your Response'
                    : invitation.status === 'accepted'
                    ? 'Accepted with Joy'
                    : invitation.status === 'declined'
                    ? 'Declined with Regrets'
                    : 'Rescinded',
                subtitle: `${portfolioMeta.label} • ${invitation.coupleDisplayName}`,
                summary: `Invited by ${invitation.invitedBy} on ${new Date(invitation.createdAt).toLocaleDateString()}.`,
              }}
            >
              {invitation.status === 'pending'
                ? 'Awaiting Your Response'
                : invitation.status === 'accepted'
                ? '🕊️ Accepted with Joy'
                : invitation.status === 'declined'
                ? 'Declined with Regrets'
                : 'Rescinded'}
            </EntityTagButton>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-[#FAFAF8] p-5 leading-relaxed whitespace-pre-line text-xs sm:text-sm">
            {invitation.customMessage}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#00A3AD]/25 bg-[#00A3AD]/[0.04] px-4 py-3 text-xs text-[#006b73]">
            <span className="flex items-center gap-1.5 font-medium">
              <Sparkles className="h-4 w-4 shrink-0 text-[#F0B323]" />
              Invited by <strong>{invitation.invitedBy}</strong>
            </span>
            <span className="text-[11px] opacity-80">
              {new Date(invitation.createdAt).toLocaleDateString()}
            </span>
          </div>

          {invitation.status === 'pending' ? (
            <div className="space-y-4 pt-2">
              {showDeclineBox && (
                <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <label className="block text-xs font-semibold text-[#53565A]">
                    Optional pastoral note to the ZET:
                  </label>
                  <textarea
                    rows={3}
                    value={responseNotes}
                    onChange={(e) => setResponseNotes(e.target.value)}
                    placeholder="Share any discernment thoughts with the ZET..."
                    className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-[#53565A] focus:border-[#CB333B] focus:outline-none"
                  />
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
                {!showDeclineBox ? (
                  <Button
                    variant="outline"
                    onClick={() => setShowDeclineBox(true)}
                    className="border-gray-300 text-gray-600"
                  >
                    <XCircle className="h-4 w-4" />
                    Discern Further / Decline with Regrets
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() =>
                      respondToBoardInvitation(
                        invitation.id,
                        'declined',
                        responseNotes
                      )
                    }
                    className="border-red-200 text-[#CB333B] hover:bg-red-50"
                  >
                    Confirm Decline &amp; Send Note
                  </Button>
                )}

                <Button
                  variant="primary"
                  onClick={() => {
                    setClaimedProfileId(invitation.profileId);
                    respondToBoardInvitation(
                      invitation.id,
                      'accepted',
                      'Accepted with joy and gratitude!'
                    );
                  }}
                  className="bg-[#CB333B] text-white hover:bg-[#B02A31]"
                >
                  <Heart className="h-4 w-4 fill-[#F0B323] text-[#F0B323]" />
                  🕊️ Accept with Joy
                </Button>
              </div>
            </div>
          ) : invitation.status === 'accepted' ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center space-y-3">
              <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
              <p className="font-heading text-base font-semibold text-emerald-950">
                Welcome to the Diocese of Parañaque Zone Board!
              </p>
              <p className="text-xs text-emerald-900 leading-relaxed">
                Your <strong>{portfolioMeta.label}</strong> assignment is now active.
              </p>
              <div className="rounded-xl border border-[#F0B323]/60 bg-[#FFFDF4] p-3.5 text-xs text-[#7A5800] leading-relaxed">
                <strong>One quick step:</strong> Please <strong>log out and log back in</strong> so your collapsible left panel and ZET &amp; Board portal update to reflect your new access.
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    logout();
                    router.push('/login');
                  }}
                  className="bg-[#CB333B] text-white hover:bg-[#B02A31]"
                >
                  <LogOut className="h-3.5 w-3.5 text-[#F0B323]" />
                  Log Out &amp; Sign In Again
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center space-y-2 text-xs text-[#53565A]">
              <p className="font-semibold">
                Thank you for prayerfully discerning this invitation. Your response has been shared with the ZET.
              </p>
              <Link href="/member-portal" className="inline-block text-[#007a82] underline">
                Return to Community Home
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
