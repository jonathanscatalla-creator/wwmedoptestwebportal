'use client';

import Link from 'next/link';
import { ArrowRight, Lock, SlidersHorizontal } from 'lucide-react';
import { DailyDialogueGeneratorCard } from '@/components/portal/DailyDialogueGeneratorCard';
import { useCommunioStore } from '@/store/useCommunioStore';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { getPortalHomeRoute } from '@/lib/entry-mode';
import { detectDefaultDialogueVocation } from '@/lib/dialogue-questions';
import { formatCoupleName } from '@/lib/formatters';
import { getTestRolePreset } from '@/lib/testing-roles';

/**
 * Distraction-Free Standalone 10/10 Dialogue "Sacred Space" View (`/dialogue`).
 * Intentionally rendered without the main portal sidebar, nav badges, notification
 * bells, or operational banners so couples, priests, and religious can focus calmly
 * on their daily 10/10 dialogue — and enter the Full Portal whenever they are ready.
 */
export default function StandaloneDialoguePage() {
  const activeRole = useCommunioStore((s) => s.activeRole);
  const testRolePresetId = useCommunioStore((s) => s.testRolePresetId);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const { portalUser } = useFirebaseAuth();

  const myProfile = communityProfiles.find((p) => p.id === claimedProfileId) ?? null;
  const activePreset = getTestRolePreset(testRolePresetId);
  const vocation = detectDefaultDialogueVocation(myProfile, activeRole, testRolePresetId);
  const portalHomeRoute = getPortalHomeRoute(activeRole);

  const greetingName = formatCoupleName(
    activePreset?.personaName ||
      myProfile?.displayName?.trim() ||
      portalUser?.displayName?.trim() ||
      ''
  );

  return (
    <div className="flex min-h-svh flex-col overflow-x-clip bg-[#FAFAF8] text-[#53565A]">
      {/* Minimal quiet top bar with direct link to Full Portal */}
      <header className="w-full border-b border-gray-200/70 bg-white/85 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/assets/aistudio/WWME_Primary_Logo_RGB_English_bb8e2d3b.png"
              alt="Worldwide Marriage Encounter"
              width={148}
              height={74}
              className="h-9 w-auto shrink-0 object-contain"
            />
          </div>

          <Link
            href={portalHomeRoute}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-[#CB333B]/30 bg-white px-4 py-2 text-xs font-semibold text-[#CB333B] shadow-2xs transition-colors hover:border-[#CB333B] hover:bg-[#CB333B] hover:text-white"
          >
            <span>Open Full Portal</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      {/* Centered, serene Sacred Space canvas */}
      <main className="flex flex-1 min-w-0 flex-col items-center justify-start sm:justify-center px-3.5 py-4 sm:px-6 sm:py-10">
        <div className="w-full min-w-0 max-w-2xl space-y-3 sm:space-y-6">
          {/* Calm header */}
          <div className="space-y-1 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#CB333B]/80">
              Sacred Space · {vocation === 'religious' ? 'For Priests & Religious' : 'For Couples'}
            </p>
            <h1 className="font-heading text-xl font-medium lowercase tracking-tight text-[#53565A] sm:text-3xl">
              tonight&apos;s 10/10 dialogue
            </h1>
            <p className="hidden sm:block mx-auto max-w-lg text-sm font-montserrat-light leading-relaxed text-[#53565A]/80 break-words">
              {greetingName ? (
                <>
                  Peace be with you, <span className="font-medium text-[#53565A]">{greetingName}</span>.{' '}
                </>
              ) : null}
              {vocation === 'religious'
                ? 'Set aside ten unhurried minutes to write and ten minutes to share in prayerful dialogue.'
                : 'Set aside ten quiet minutes to write from the heart, and ten unhurried minutes to share together.'}
            </p>
          </div>

          {/* Vocation-Aware 10/10 Dialogue Question Generator */}
          <DailyDialogueGeneratorCard myProfile={myProfile} compactOnPhone={false} />

          {/* Calm Sacred Boundary & Portal Navigation Footer */}
          <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-gray-200/80 bg-white/80 px-4 py-3.5 text-center sm:flex-row sm:text-left">
            <p className="flex items-center gap-2 text-xs font-montserrat-light text-[#53565A]/80">
              <Lock className="h-3.5 w-3.5 shrink-0 text-[#CB333B]/75" aria-hidden="true" />
              <span>Nothing you reflect on or write is ever stored by the portal.</span>
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
              <Link
                href="/my-profile#sign-in-experience"
                className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-[#53565A]/80 underline-offset-2 transition-colors hover:text-[#CB333B] hover:underline"
              >
                <SlidersHorizontal className="h-3 w-3" />
                Sign-in preference
              </Link>
              <span aria-hidden="true" className="text-gray-300">
                •
              </span>
              <Link
                href={portalHomeRoute}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#CB333B] underline-offset-2 transition-colors hover:underline"
              >
                Open Full Portal
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
