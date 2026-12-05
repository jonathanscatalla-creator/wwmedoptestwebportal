'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  Compass,
  Lock,
  LogOut,
  MessageCircleHeart,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { getPortalHomeRoute, type DefaultEntryMode } from '@/lib/entry-mode';
import { detectDefaultDialogueVocation } from '@/lib/dialogue-questions';

export default function ChooseViewPage() {
  const router = useRouter();
  const activeRole = useCommunioStore((s) => s.activeRole);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const logout = useCommunioStore((s) => s.logout);

  const { portalUser, updateDefaultEntryMode, signOutFirebase } = useFirebaseAuth();

  const [rememberChoice, setRememberChoice] = useState(false);
  const [navigatingTo, setNavigatingTo] = useState<'dialogue' | 'portal' | null>(null);

  const myProfile = communityProfiles.find((p) => p.id === claimedProfileId) ?? null;
  const vocation = detectDefaultDialogueVocation(myProfile, activeRole);

  const greetingName =
    myProfile?.displayName?.trim() ||
    portalUser?.displayName?.trim() ||
    (vocation === 'religious' ? 'Beloved Priest / Religious' : 'Beloved Couple');

  const portalHomeRoute = getPortalHomeRoute(activeRole);

  const handleSelect = async (choice: 'dialogue' | 'portal') => {
    if (navigatingTo) return;
    setNavigatingTo(choice);
    try {
      if (rememberChoice) {
        const nextMode: DefaultEntryMode = choice;
        await updateDefaultEntryMode(nextMode);
      }
      router.push(choice === 'dialogue' ? '/dialogue' : portalHomeRoute);
    } finally {
      setNavigatingTo(null);
    }
  };

  const handleSignOut = async () => {
    await signOutFirebase();
    logout();
    router.replace('/');
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#FAFAF8] text-[#53565A]">
      {/* Minimal quiet top bar */}
      <header className="w-full px-4 pt-5 sm:px-6">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <img
            src="/logos/WWME_Horizontal_Logo_RGB_1.png"
            alt="Worldwide Marriage Encounter"
            width={160}
            height={42}
            className="h-7 w-auto object-contain sm:h-8"
          />
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-[#53565A]/80 transition-colors hover:border-[#CB333B]/35 hover:text-[#CB333B]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </header>

      {/* Main centered choice canvas */}
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 sm:py-14">
        <div className="w-full max-w-3xl space-y-8">
          {/* Warm, unhurried welcome */}
          <div className="space-y-2.5 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#CB333B]/80">
              WWME Philippines · Diocese of Parañaque
            </p>
            <h1 className="font-heading text-2xl font-medium lowercase tracking-tight text-[#53565A] sm:text-3xl">
              welcome back, {greetingName}
            </h1>
            <p className="mx-auto max-w-xl text-sm font-montserrat-light leading-relaxed text-[#53565A]/85 sm:text-[15px]">
              Take a quiet breath before you begin. Would you like to step straight into your daily
              10/10 dialogue, or open the full community portal?
            </p>
          </div>

          {/* Two clear side-by-side choice cards */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* Option 1: Standalone 10/10 Dialogue */}
            <button
              type="button"
              disabled={navigatingTo !== null}
              onClick={() => void handleSelect('dialogue')}
              className="group relative flex h-full cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-gray-200/90 bg-white p-6 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#CB333B]/55 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CB333B]/50 disabled:cursor-wait disabled:opacity-75"
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#CB333B] to-[#F0B323]"
              />

              <div className="space-y-4 pt-1">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#CB333B]/10 text-[#CB333B] transition-colors group-hover:bg-[#CB333B] group-hover:text-white">
                    <MessageCircleHeart className="h-5 w-5" />
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
                    Sacred Space
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h2 className="font-heading text-lg font-medium lowercase text-[#53565A] group-hover:text-[#CB333B] transition-colors">
                    just tonight&apos;s 10/10 dialogue
                  </h2>
                  <p className="text-sm font-montserrat-light leading-relaxed text-[#53565A]/80">
                    A calm, distraction-free space for your daily 10/10 question and WEDS
                    reflection.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-gray-100 pt-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#CB333B]">
                  {navigatingTo === 'dialogue'
                    ? 'Opening Sacred Space...'
                    : 'Open 10/10 Dialogue'}
                </span>
                <ArrowRight className="h-4 w-4 text-[#CB333B] transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>

            {/* Option 2: Full Portal */}
            <button
              type="button"
              disabled={navigatingTo !== null}
              onClick={() => void handleSelect('portal')}
              className="group relative flex h-full cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-gray-200/90 bg-white p-6 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F0B323] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0B323]/60 disabled:cursor-wait disabled:opacity-75"
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1.5 bg-[#F0B323]"
              />

              <div className="space-y-4 pt-1">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0B323]/20 text-[#7A5800] transition-colors group-hover:bg-[#F0B323] group-hover:text-[#3A2900]">
                    <Compass className="h-5 w-5" />
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7A5800]">
                    Community &amp; Ministry
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h2 className="font-heading text-lg font-medium lowercase text-[#53565A] group-hover:text-[#7A5800] transition-colors">
                    enter the full portal
                  </h2>
                  <p className="text-sm font-montserrat-light leading-relaxed text-[#53565A]/80">
                    View your community profile, Weekend updates, Love Circles, and ministry tools.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-gray-100 pt-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#53565A] group-hover:text-[#7A5800]">
                  {navigatingTo === 'portal' ? 'Opening Full Portal...' : 'Enter Full Portal'}
                </span>
                <ArrowRight className="h-4 w-4 text-[#53565A]/70 transition-transform group-hover:translate-x-0.5 group-hover:text-[#7A5800]" />
              </div>
            </button>
          </div>

          {/* Remember my choice toggle */}
          <div className="mx-auto max-w-xl rounded-2xl border border-gray-200/80 bg-white/90 px-5 py-4 text-center shadow-2xs">
            <label className="inline-flex cursor-pointer items-start justify-center gap-3 text-left sm:items-center">
              <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center sm:mt-0">
                <input
                  type="checkbox"
                  checked={rememberChoice}
                  onChange={(e) => setRememberChoice(e.target.checked)}
                  className="peer sr-only"
                />
                <span className="flex h-5 w-5 items-center justify-center rounded-md border border-gray-300 bg-white transition-colors peer-checked:border-[#CB333B] peer-checked:bg-[#CB333B] peer-focus-visible:ring-2 peer-focus-visible:ring-[#CB333B]/40">
                  {rememberChoice && <Check className="h-3.5 w-3.5 text-white stroke-[2.5]" />}
                </span>
              </span>
              <span className="text-sm font-medium text-[#53565A]">
                Remember my choice and take me straight there next time
              </span>
            </label>
            <p className="mt-1.5 text-xs font-montserrat-light text-[#53565A]/75">
              You can always switch views anytime or update this in My Profile.
            </p>
          </div>

          {/* Quiet privacy boundary reassurance */}
          <p className="flex items-center justify-center gap-1.5 text-center text-[11px] font-montserrat-light text-[#53565A]/70">
            <Lock className="h-3 w-3 shrink-0 text-[#53565A]/55" aria-hidden="true" />
            <span>
              Sacred boundary: nothing you reflect on or write in dialogue is ever stored by the
              portal.
            </span>
          </p>
        </div>
      </main>
    </div>
  );
}
