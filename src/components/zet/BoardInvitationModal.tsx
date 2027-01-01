'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { CheckCircle2, Heart, LogOut, Sparkles, X, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import { getZoneBoardPortfolioMeta } from '@/lib/zone-board';

/**
 * Login Interceptor Modal for pending Zone Board invitations.
 * Automatically greets an invited couple upon landing in the portal and lets them
 * "Accept with Joy" or "Discern Further / Decline with Regrets".
 * Upon acceptance, prompts them to log out and log back in so their collapsible
 * left sidebar reflects their new Pillar access.
 */
export function BoardInvitationModal() {
  const pathname = usePathname();
  const router = useRouter();
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const boardInvitations = useCommunioStore((s) => s.boardInvitations);
  const respondToBoardInvitation = useCommunioStore((s) => s.respondToBoardInvitation);
  const logout = useCommunioStore((s) => s.logout);

  const [responseNotes, setResponseNotes] = useState('');
  const [showDeclineBox, setShowDeclineBox] = useState(false);
  const [dismissedForSession, setDismissedForSession] = useState(false);
  const [acceptedMeta, setAcceptedMeta] = useState<{
    icon: string;
    label: string;
    shortLabel: string;
  } | null>(null);

  // Do not intercept on auth/public invite pages
  if (
    pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/invitations/board') ||
    pathname.startsWith('/welcome')
  ) {
    return null;
  }

  // Show the post-acceptance "Log Out & Log Back In" prompt until the user logs out or closes
  if (acceptedMeta) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-3 sm:p-4">
        <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-2xl">
          <button
            type="button"
            onClick={() => setAcceptedMeta(null)}
            aria-label="Close"
            className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-[#CB333B]"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="border-b border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-[#FFFDF5] px-6 py-6 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h2 className="mt-3 font-heading text-xl font-bold text-[#53565A]">
              Welcome to the Zone Board!
            </h2>
            <div className="mt-2.5 flex justify-center">
              <EntityTagButton
                size="sm"
                variant="gold"
                target={{
                  kind: 'info',
                  category: 'zone board role',
                  title: acceptedMeta.label,
                  subtitle: 'Diocese of Parañaque Zone Board',
                  summary: `Your ${acceptedMeta.shortLabel} access has been activated.`,
                }}
              >
                {acceptedMeta.icon} {acceptedMeta.label}
              </EntityTagButton>
            </div>
          </div>

          <div className="space-y-4 p-6 text-center text-sm text-[#53565A]">
            <p className="leading-relaxed">
              Thank you for saying <strong>&ldquo;Yes&rdquo;</strong> to servant leadership! Your{' '}
              <strong>{acceptedMeta.shortLabel}</strong> access has been activated.
            </p>
            <div className="rounded-xl border border-[#F0B323]/60 bg-[#FFFDF4] p-4 text-xs text-[#7A5800] leading-relaxed">
              <strong>One quick step:</strong> Please <strong>log out and log back in</strong> so your collapsible left panel and ZET &amp; Board portal update to reflect your new access.
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
              <Button
                variant="primary"
                onClick={() => {
                  setAcceptedMeta(null);
                  logout();
                  router.push('/login');
                }}
                className="w-full sm:w-auto bg-[#CB333B] text-white hover:bg-[#B02A31]"
              >
                <LogOut className="h-4 w-4 text-[#F0B323]" />
                Log Out &amp; Sign In Again
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!claimedProfileId || dismissedForSession) return null;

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
      <div className="relative flex w-full max-w-xl max-h-[92vh] flex-col overflow-hidden rounded-2xl border border-[#F0B323]/60 bg-white shadow-2xl">
        <button
          type="button"
          onClick={() => setDismissedForSession(true)}
          aria-label="Close"
          className="absolute right-3.5 top-3.5 z-20 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/85 text-slate-500 shadow-2xs backdrop-blur-xs hover:bg-slate-100 hover:text-[#CB333B]"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="flex-1 overflow-y-auto overscroll-contain">
        {/* Soft Gold Executive Header with WWME Double-Ring Logo */}
        <div className="border-b border-[#F0B323]/40 bg-gradient-to-br from-[#FFF9E6] via-[#FFFDF5] to-white px-6 py-6 text-center">
          <img
            src="/assets/aistudio/WWME_Vertical_Logo_RGB_English_c6b0dfc2.png"
            alt="WWME Double-Ring Logo"
            className="mx-auto h-16 w-auto object-contain"
          />
          <p className="mt-3 text-[11px] font-bold uppercase tracking-widest text-[#CB333B]">
            Worldwide Marriage Encounter • Diocese of Parañaque
          </p>
          <h2 className="mt-1 font-heading text-xl font-bold text-[#53565A] sm:text-2xl">
            A Calling to Servant Leadership
          </h2>
          <div className="mt-3 flex justify-center">
            <EntityTagButton
              size="sm"
              variant="gold"
              target={{
                kind: 'info',
                category: 'zone board role',
                title: portfolioMeta.label,
                subtitle: 'Diocese of Parañaque Zone Board',
                summary: pendingInvitation.customMessage,
              }}
            >
              {portfolioMeta.icon} {portfolioMeta.label}
            </EntityTagButton>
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
              onClick={() => {
                setAcceptedMeta({
                  icon: portfolioMeta.icon,
                  label: portfolioMeta.label,
                  shortLabel: portfolioMeta.shortLabel,
                });
                respondToBoardInvitation(
                  pendingInvitation.id,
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
          <p className="text-center text-[11px] text-[#53565A]/65">
            <CheckCircle2 className="mr-1 inline h-3 w-3 text-emerald-600" />
            After accepting, please log out and log back in so your left sidebar updates to {portfolioMeta.shortLabel}.
          </p>
        </div>
        </div>
      </div>
    </div>
  );
}
