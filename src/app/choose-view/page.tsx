'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  Flame,
  LayoutGrid,
  Lock,
  LogOut,
  MessageCircleHeart,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { SustainWeekendCard } from '@/components/SustainWeekendCard';
import { getPortalHomeRoute, type DefaultEntryMode } from '@/lib/entry-mode';
import { detectDefaultDialogueVocation } from '@/lib/dialogue-questions';
import { buildHydratedVigilGrid } from '@/lib/sustain-weekend-sync';
import { formatWeekendDateRange, getNextUpcomingWeekend } from '@/lib/utils';

export default function ChooseViewPage() {
  const router = useRouter();
  const activeRole = useCommunioStore((s) => s.activeRole);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const weekends = useCommunioStore((s) => s.weekends);
  const testRolePresetId = useCommunioStore((s) => s.testRolePresetId);
  const prayerVigilSlots = useCommunioStore((s) => s.prayerVigilSlots);
  const logout = useCommunioStore((s) => s.logout);

  const { firebaseUser, portalUser, updateDefaultEntryMode, signOutFirebase } = useFirebaseAuth();

  const [rememberChoice, setRememberChoice] = useState(false);
  const [navigatingTo, setNavigatingTo] = useState<'dialogue' | 'portal' | null>(null);
  const [sustainModalOpen, setSustainModalOpen] = useState(false);

  const myProfile = useMemo(
    () => communityProfiles.find((p) => p.id === claimedProfileId) ?? null,
    [communityProfiles, claimedProfileId]
  );

  const vocation = detectDefaultDialogueVocation(myProfile, activeRole, testRolePresetId);

  const greetingName =
    myProfile?.displayName?.trim() ||
    portalUser?.displayName?.trim() ||
    (vocation === 'religious' ? 'Beloved Priest / Religious' : 'Beloved Couple');

  const portalHomeRoute = getPortalHomeRoute(activeRole);

  const nextWeekend = useMemo(
    () => getNextUpcomingWeekend(weekends) ?? weekends[0] ?? null,
    [weekends]
  );

  const openVigilHoursCount = useMemo(() => {
    if (!nextWeekend) return 0;
    const profileId = myProfile?.id ?? firebaseUser?.uid ?? 'member-local';
    const vigilHours = buildHydratedVigilGrid(
      nextWeekend.id,
      prayerVigilSlots,
      profileId,
      greetingName
    );
    return vigilHours.filter((h) => !h.isCovered).length;
  }, [nextWeekend, prayerVigilSlots, myProfile?.id, firebaseUser?.uid, greetingName]);

  const sustainLiveContextLine = useMemo(() => {
    if (!nextWeekend) {
      return 'Paying forward the gift of the Weekend · Six ways to accompany';
    }
    const dateRange = formatWeekendDateRange(nextWeekend.startDate, nextWeekend.endDate);
    const vigilText =
      openVigilHoursCount > 0
        ? `${openVigilHoursCount} open vigil ${openVigilHoursCount === 1 ? 'hour' : 'hours'}`
        : 'All 24 vigil hours covered';
    return `Next Weekend: ${dateRange} · ${vigilText}`;
  }, [nextWeekend, openVigilHoursCount]);

  const handleSelectDailyEntry = async (choice: 'dialogue' | 'portal') => {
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

  const handleOpenSustainModal = () => {
    if (navigatingTo) return;
    // Intentionally does NOT save defaultEntryMode so Sustain never locks out daily entry habits.
    setSustainModalOpen(true);
  };

  const handleBridgeToFullPortal = () => {
    if (navigatingTo) return;
    setNavigatingTo('portal');
    setSustainModalOpen(false);
    router.push(portalHomeRoute);
  };

  const handleSignOut = async () => {
    setSustainModalOpen(false);
    await signOutFirebase();
    logout();
    router.replace('/');
  };

  return (
    <div className="flex min-h-svh flex-col overflow-x-clip bg-[#FAFAF8] text-[#53565A]">
      {/* Minimal quiet top bar */}
      <header className="w-full px-4 pt-5 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <img
            src="/assets/aistudio/WWME_Primary_Logo_RGB_English_bb8e2d3b.png"
            alt="Worldwide Marriage Encounter"
            width={160}
            height={80}
            className="h-9 w-auto object-contain sm:h-10"
          />
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-[#53565A]/85 transition-colors hover:border-[#CB333B]/35 hover:text-[#CB333B] whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            Sign Out
          </button>
        </div>
      </header>

      {/* Main centered 3-way choice canvas */}
      <main className="flex flex-1 min-w-0 items-center justify-center px-4 py-8 sm:px-6 sm:py-10">
        <div className="w-full max-w-2xl min-w-0 space-y-6 sm:space-y-7">
          {/* Warm, unhurried welcome */}
          <div className="space-y-2.5 text-center">
            <p className="text-xs font-medium text-[#CB333B]/85">
              WWME Philippines · Diocese of Parañaque
            </p>
            <h1 className="mx-auto max-w-2xl font-heading text-2xl font-medium lowercase tracking-tight text-[#53565A] [text-wrap:balance] sm:text-3xl">
              welcome back, {greetingName}
            </h1>
            <p className="mx-auto max-w-2xl text-sm font-montserrat-light leading-relaxed text-[#53565A]/85 sm:text-[15px]">
              Take a quiet breath before you begin. Where would your heart like to start today?
            </p>
          </div>

          {/* Three stacked choice cards across all screen sizes */}
          <div className="grid grid-cols-1 gap-3.5 sm:gap-4">
            {/* Option 1: Standalone 10/10 Dialogue */}
            <button
              type="button"
              disabled={navigatingTo !== null}
              onClick={() => void handleSelectDailyEntry('dialogue')}
              className="group relative flex w-full min-w-0 cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-gray-200/90 bg-white p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#CB333B]/55 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CB333B]/50 disabled:cursor-wait disabled:opacity-75 sm:p-6"
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1.5 bg-[#CB333B]"
              />

              <div className="space-y-3.5 pt-1 min-w-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#CB333B]/10 text-[#CB333B] transition-colors group-hover:bg-[#CB333B] group-hover:text-white">
                    <MessageCircleHeart className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-medium text-[#CB333B] whitespace-nowrap">
                    Sacred Space
                  </span>
                </div>

                <div className="space-y-1.5 min-w-0">
                  <h2 className="font-heading text-lg font-medium lowercase text-[#53565A] transition-colors group-hover:text-[#CB333B]">
                    just tonight&apos;s 10/10 dialogue
                  </h2>
                  <p className="text-sm font-montserrat-light leading-relaxed text-[#53565A]/80">
                    A calm, distraction-free space for your daily 10/10 question and WEDS
                    reflection.
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-3.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#CB333B] whitespace-nowrap">
                  {navigatingTo === 'dialogue'
                    ? 'Opening Sacred Space...'
                    : 'Open 10/10 Dialogue'}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#CB333B] transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>

            {/* Option 2: Sustain the Next Weekend (Direct 6-Effort Modal) */}
            <button
              type="button"
              disabled={navigatingTo !== null || !nextWeekend}
              onClick={handleOpenSustainModal}
              className="group relative flex h-full min-w-0 cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-gray-200/90 bg-white p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F0B323] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0B323]/60 disabled:cursor-not-allowed disabled:opacity-70 sm:p-6"
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#CB333B] to-[#F0B323]"
              />

              <div className="space-y-3.5 pt-1 min-w-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F0B323]/20 text-[#9A6E00] transition-colors group-hover:bg-[#F0B323] group-hover:text-[#3A2900]">
                    <Flame className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-medium text-[#8C6400] whitespace-nowrap">
                    Pay It Forward
                  </span>
                </div>

                <div className="space-y-1.5 min-w-0">
                  <h2 className="font-heading text-lg font-medium lowercase text-[#53565A] transition-colors group-hover:text-[#CB333B]">
                    sustain the next weekend
                  </h2>
                  <p className="text-sm font-montserrat-light leading-relaxed text-[#53565A]/80">
                    Pass on the light, pray for a couple or the Weekend, offer a ride, keep the
                    dream alive, or join the Salubong.
                  </p>
                </div>

                {/* Quiet Live Context line */}
                <p className="pt-0.5 text-xs font-medium text-[#53565A]/75 tabular-nums break-words">
                  {sustainLiveContextLine}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-3.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C6400] group-hover:text-[#CB333B] whitespace-nowrap">
                  Choose How to Accompany
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#8C6400] transition-transform group-hover:translate-x-0.5 group-hover:text-[#CB333B]" />
              </div>
            </button>

            {/* Option 3: Enter the Full Portal */}
            <button
              type="button"
              disabled={navigatingTo !== null}
              onClick={() => void handleSelectDailyEntry('portal')}
              className="group relative flex h-full min-w-0 cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-gray-200/90 bg-white p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#53565A]/45 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53565A]/40 disabled:cursor-wait disabled:opacity-75 sm:p-6"
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1.5 bg-[#53565A]"
              />

              <div className="space-y-3.5 pt-1 min-w-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#53565A]/10 text-[#53565A] transition-colors group-hover:bg-[#53565A] group-hover:text-white">
                    <LayoutGrid className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-medium text-[#53565A]/80 whitespace-nowrap">
                    Community Hub
                  </span>
                </div>

                <div className="space-y-1.5 min-w-0">
                  <h2 className="font-heading text-lg font-medium lowercase text-[#53565A] transition-colors group-hover:text-[#CB333B]">
                    enter the full portal
                  </h2>
                  <p className="text-sm font-montserrat-light leading-relaxed text-[#53565A]/80">
                    Community roster, Love Circles, schedules, and ministry stewardship.
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-3.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#53565A] group-hover:text-[#CB333B] whitespace-nowrap">
                  {navigatingTo === 'portal' ? 'Opening Full Portal...' : 'Enter Full Portal'}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#53565A]/75 transition-transform group-hover:translate-x-0.5 group-hover:text-[#CB333B]" />
              </div>
            </button>
          </div>

          {/* Remember my choice toggle — focused strictly on daily entry habits */}
          <div className="mx-auto max-w-2xl rounded-2xl border border-gray-200/80 bg-white/90 px-4 py-4 text-center shadow-2xs sm:px-5">
            <label className="inline-flex min-h-[44px] cursor-pointer items-start justify-center gap-3 text-left sm:items-center">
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
                Remember my choice and take me straight there next time (10/10 Dialogue or Full
                Portal)
              </span>
            </label>
            <p className="mt-1 text-xs font-montserrat-light text-[#53565A]/75">
              Opening Sustain the Next Weekend never locks your default view, and you can update
              this anytime in My Profile.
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

      {/* Direct 6-Effort "Sustain the Next Weekend" Modal & Portal Bridge */}
      <SustainWeekendCard
        modalOnly
        modalOpen={sustainModalOpen}
        onCloseModal={() => setSustainModalOpen(false)}
        onOpenFullPortal={handleBridgeToFullPortal}
        openingPortal={navigatingTo === 'portal'}
        profile={myProfile}
        weekendOverride={nextWeekend}
      />
    </div>
  );
}
