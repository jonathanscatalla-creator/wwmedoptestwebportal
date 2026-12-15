'use client';

import Link from 'next/link';
import { ArrowRight, Lock } from 'lucide-react';

export function WwmeSplashPage() {
  return (
    <div id="top" className="min-h-svh overflow-x-clip bg-white text-[#53565A]">
      {/* Authentic www.wwme.ph Clean White Header */}
      <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 sm:h-20 max-w-7xl items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 lg:px-8">
          {/* Official WWME Logo */}
          <Link href="/" className="flex min-w-0 items-center gap-2 shrink">
            <img
              src="/logos/WWME_Horizontal_Logo_RGB_1.png"
              alt="Worldwide Marriage Encounter Philippines"
              className="h-8 min-[380px]:h-10 w-auto max-w-[155px] min-[380px]:max-w-none object-contain sm:h-14"
            />
          </Link>

          {/* Clean Uppercase www.wwme.ph Navigation */}
          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-7 text-[12px] font-semibold tracking-[0.12em] text-[#53565A]"
          >
            <a href="#top" className="hover:text-[#CB333B] transition-colors">
              HOME
            </a>
            <a href="#about" className="hover:text-[#CB333B] transition-colors">
              WHAT THEY SAY
            </a>
            <Link href="/apply" className="hover:text-[#CB333B] transition-colors">
              BOOK YOUR WEEKEND
            </Link>
            <a href="#formats" className="hover:text-[#CB333B] transition-colors">
              FORMATS
            </a>
            <a href="#faq" className="hover:text-[#CB333B] transition-colors">
              FAQ
            </a>
          </nav>

          {/* Prominent WWME Web Portal Button → /login */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/apply"
              className="hidden sm:inline-flex lg:hidden items-center px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider bg-[#F0B323] text-slate-900 hover:bg-[#dfa419] transition-colors"
            >
              Book a Weekend
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#CB333B] bg-white px-3 py-1.5 sm:px-4 sm:py-2 text-[11px] sm:text-xs font-semibold tracking-wide text-[#CB333B] hover:bg-[#CB333B] hover:text-white transition-colors whitespace-nowrap"
            >
              <Lock className="h-3.5 w-3.5 shrink-0" />
              <span>
                <span className="hidden min-[340px]:inline">WWME </span>Web Portal
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Full-Bleed www.wwme.ph Hero Banner */}
      <section className="relative w-full overflow-hidden min-h-[430px] sm:min-h-[540px] lg:min-h-[620px] flex items-center">
        <img
          src="/images/wwme-splash-hero.jpg"
          alt="Joyful middle-aged Filipino couple walking hand in hand in a sunlit Philippine retreat garden"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        {/* Subtle scrim on the right half so white headline stays ultra-legible */}
        <div
          className="absolute inset-0 bg-gradient-to-r from-black/25 via-black/35 to-black/60 sm:from-black/10 sm:via-black/25 sm:to-black/55"
          aria-hidden="true"
        />

        <div className="relative mx-auto w-full max-w-7xl px-4 py-12 sm:px-10 sm:py-16 lg:px-12">
          <div className="ml-auto max-w-xl text-left sm:text-right space-y-5 sm:space-y-6">
            <h1 className="font-heading text-3xl min-[380px]:text-4xl sm:text-5xl lg:text-[56px] font-bold leading-[1.08] tracking-tight text-white drop-shadow-sm">
              Live your best life in love
            </h1>
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center sm:justify-end gap-2.5 sm:gap-3 pt-1">
              <Link
                href="/apply"
                className="inline-flex items-center justify-center bg-[#F0B323] hover:bg-[#dfa419] px-6 sm:px-8 py-3.5 sm:py-4 text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-slate-900 shadow-md transition-colors"
              >
                BOOK A WEEKEND
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 border border-white/85 bg-black/25 backdrop-blur-xs hover:bg-white hover:text-[#53565A] px-5 sm:px-6 py-3.5 sm:py-4 text-xs sm:text-sm font-semibold uppercase tracking-[0.12em] text-white transition-colors"
              >
                WWME Web Portal
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Minimalist Editorial Overview (www.wwme.ph Style) */}
      <section id="about" className="mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-20 text-center space-y-4 sm:space-y-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#CB333B]">
          Worldwide Marriage Encounter • Diocese of Parañaque
        </p>
        <h2 className="font-heading text-2xl sm:text-3xl font-light text-[#53565A]">
          What is the Marriage Encounter?
        </h2>
        <p className="text-sm sm:text-base text-[#53565A]/80 leading-relaxed max-w-2xl mx-auto">
          The Marriage Encounter Weekend is designed to give married couples a quiet, private chance
          to bond and focus completely on each other. There are no sharing groups and no need to
          talk to strangers — the Weekend is simply about you and your spouse. We also welcome
          priests and religious who seek a deeper encounter with their vocation.
        </p>
      </section>

      {/* Clean 3-Format Summary */}
      <section id="formats" className="border-t border-gray-100 bg-[#FAFAF8] py-16">
        <div className="mx-auto max-w-5xl px-6 space-y-10">
          <div className="text-center space-y-2">
            <h2 className="font-heading text-2xl font-light text-[#53565A]">
              Choose a Weekend Format That Fits Your Life
            </h2>
            <p className="text-xs sm:text-sm text-[#53565A]/75">
              Live-in residential retreats, live-out / 3RE multi-session experiences, or online from home.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-gray-200/80 bg-white p-6 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#CB333B]">
                Live-In Weekends
              </p>
              <p className="text-xs sm:text-sm text-[#53565A]/80 leading-relaxed">
                Standard 3-day (Fri PM – Sun PM), compressed 2-day (Sat AM – Sun PM), or weekday
                retreats with individual private rooms away from daily distractions.
              </p>
            </div>
            <div className="rounded-xl border border-gray-200/80 bg-white p-6 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#007a82]">
                Live-Out &amp; 3RE Format
              </p>
              <p className="text-xs sm:text-sm text-[#53565A]/80 leading-relaxed">
                Non-residential parish hall day retreats or the 3RE 6-session series across 2
                consecutive weekends — you go home every day.
              </p>
            </div>
            <div className="rounded-xl border border-gray-200/80 bg-white p-6 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#9A7000]">
                Online Experience
              </p>
              <p className="text-xs sm:text-sm text-[#53565A]/80 leading-relaxed">
                Conducted via video conference with private off-camera spousal dialogue time for
                maximum flexibility with your schedule and location.
              </p>
            </div>
          </div>

          <div className="text-center pt-2">
            <Link
              href="/apply"
              className="inline-flex items-center gap-2 bg-[#F0B323] hover:bg-[#dfa419] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-slate-900 transition-colors"
            >
              Book a Weekend
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Brief Minimalist FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-6 py-16 space-y-6">
        <h2 className="font-heading text-2xl font-light text-center text-[#53565A]">
          Frequently Asked Questions
        </h2>
        <div className="divide-y divide-gray-100 border-y border-gray-100">
          <div className="py-4 space-y-1">
            <p className="text-sm font-semibold text-[#53565A]">
              Do we have to share personal stories with other couples?
            </p>
            <p className="text-xs sm:text-sm text-[#53565A]/80 leading-relaxed">
              Never. The Weekend is strictly oriented for individual couples. All reflections and
              spousal dialogue remain completely private between you and your spouse.
            </p>
          </div>
          <div className="py-4 space-y-1">
            <p className="text-sm font-semibold text-[#53565A]">
              Do we have to be Catholic to attend?
            </p>
            <p className="text-xs sm:text-sm text-[#53565A]/80 leading-relaxed">
              While WWME is rooted in Catholic values and traditions, we warmly welcome couples of
              all faith expressions. The communication tools and principles are universal.
            </p>
          </div>
          <div className="py-4 space-y-1">
            <p className="text-sm font-semibold text-[#53565A]">
              How much does a Weekend cost?
            </p>
            <p className="text-xs sm:text-sm text-[#53565A]/80 leading-relaxed">
              WWME is committed never to deny any couple the opportunity to attend regardless of
              financial circumstance. Transparent costs are shared, and couples are invited to
              donate anonymously from the heart at the end of the Weekend.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
