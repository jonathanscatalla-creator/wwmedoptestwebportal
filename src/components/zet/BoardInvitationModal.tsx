'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { CheckCircle2, Heart, Sparkles, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { useCommunioStore } from '@/store/useCommunioStore';
import { getZoneBoardPortfolioMeta } from '@/lib/zone-board';

/**
 * Non-dismissible Login Interceptor Modal for pending Zone Board invitations.
 * Automatically greets an invited couple upon landing in the portal and lets them
 * "Accept with Joy" or "Discern Further / Decline with Regrets".
 */
export function BoardInvitationModal() {
  const pathname = usePathname();
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const boardInvitations = useCommunioStore((s) => s.boardInvitations);
  const respondToBoardInvitation = useCommunioStore((s) => s.respondToBoardInvitation);

  const [responseNotes, setResponseNotes] = useState('');
  const [showDeclineBox, setShowDeclineBox] = useState(false);

  // Do not intercept on auth/public invite pages
  if (
    pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/invitations/board') ||
    pathname.startsWith('/welcome')
  ) {
    return null;
  }

  if (!claimedProfileId) return null;

  const pendingInvitation = boardInvitations.find(
    (inv) =>
      inv.profileId === claimedProfileId &&
      inv.status === 'pending' &&
      inv.deliveryChannel !== 'email'
  );

  if (!pendingInvitation) return null;

  const portfolioMeta = getZoneBoardPortfolioMeta(pendingInvitation.role);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-3 sm:p-4">
      <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[#F0B323]/60 bg-white shadow-2xl">
        {/* Soft Gold Executive Header with WWME Double-Ring Logo */}
        <div className="border-b border-[#F0B323]/40 bg-gradient-to-br from-[#FFF9E6] via-[#FFFDF5] to-white px-6 py-6 text-center">
          <img
            src="/logos/WWME_Primary_Logo_Color_English.png"
            alt="WWME Double-Ring Logo"
            className="mx-auto h-12 w-auto object-contain"
          />
          <p className="mt-3 text-[11px] font-bold uppercase tracking-widest text-[#CB333B]">
            Worldwide Marriage Encounter • Diocese of Parañaque
          </p>
          <h2 className="mt-1 font-heading text-xl font-bold text-[#53565A] sm:text-2xl">
            A Calling to Servant Leadership
          </h2>
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#F0B323] bg-[#F0B323]/20 px-4 py-1.5 text-xs font-bold text-[#7A5800]">
            <span>{portfolioMeta.icon}</span>
            <span>{portfolioMeta.label}</span>
          </div>
        </div>

        {/* Message Body */}
        <div className="space-y-4 p-6 text-sm text-[#53565A]">
          <div className="rounded-2xl border border-slate-200 bg-[#FAFAF8] p-4 leading-relaxed whitespace-pre-line text-xs sm:text-sm">
            {pendingInvitation.customMessage}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#00A3AD]/25 bg-[#00A3AD]/[0.04] px-3.5 py-2.5 text-xs text-[#006b73]">
            <span className="flex items-center gap-1.5 font-medium">
              <Sparkles className="h-4 w-4 shrink-0 text-[#F0B323]" />
              Invited by <strong>{pendingInvitation.invitedBy}</strong>
            </span>
            <span className="text-[11px] opacity-80">
              {new Date(pendingInvitation.createdAt).toLocaleDateString()}
            </span>
          </div>

          {showDeclineBox && (
            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <label className="block text-xs font-semibold text-[#53565A]">
                Optional pastoral note to the ZET (shared privately):
              </label>
              <textarea
                rows={3}
                value={responseNotes}
                onChange={(e) => setResponseNotes(e.target.value)}
                placeholder="Share any discernment thoughts or timing considerations with the ZET..."
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-[#53565A] focus:border-[#CB333B] focus:outline-none"
              />
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-2">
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
                    pendingInvitation.id,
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
              onClick={() =>
                respondToBoardInvitation(
                  pendingInvitation.id,
                  'accepted',
                  'Accepted with joy and gratitude!'
                )
              }
              className="bg-[#CB333B] text-white hover:bg-[#B02A31]"
            >
              <Heart className="h-4 w-4 fill-[#F0B323] text-[#F0B323]" />
              🕊️ Accept with Joy
            </Button>
          </div>
          <p className="text-center text-[11px] text-[#53565A]/65">
            <CheckCircle2 className="mr-1 inline h-3 w-3 text-emerald-600" />
            Accepting immediately activates your {portfolioMeta.shortLabel} portal access &amp; Zone Board membership.
          </p>
        </div>
      </div>
    </div>
  );
}
