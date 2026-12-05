'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Compass,
  HelpCircle,
  MessageCircleHeart,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/primitives';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import type { DefaultEntryMode, DqMode } from '@/lib/entry-mode';

const ENTRY_MODE_OPTIONS: {
  id: DefaultEntryMode;
  label: string;
  hint: string;
  icon: typeof HelpCircle;
}[] = [
  {
    id: 'ask',
    label: 'Ask me each time (Dialogue vs. Full Portal)',
    hint: 'Shows the calm post-login choice screen every time you sign in.',
    icon: HelpCircle,
  },
  {
    id: 'dialogue',
    label: 'Take me straight to 10/10 Dialogue (/dialogue)',
    hint: 'Opens directly into the distraction-free Sacred Space.',
    icon: MessageCircleHeart,
  },
  {
    id: 'portal',
    label: 'Take me straight to the Full Portal',
    hint: 'Opens directly into your community or ministry dashboard.',
    icon: Compass,
  },
];

const DQ_MODE_OPTIONS: {
  id: DqMode;
  label: string;
  hint: string;
  icon: typeof CalendarDays;
}[] = [
  {
    id: 'feast_365',
    label: '365-Day Feast Companion',
    hint: 'Anchors each day to the Philippine Catholic Liturgical Calendar & WWME feasts.',
    icon: CalendarDays,
  },
  {
    id: 'journey_90',
    label: '90-Day Journey',
    hint: 'Walks day-by-day through the structured 90-day / 6-meeting Dialogue progression.',
    icon: Sparkles,
  },
  {
    id: 'random',
    label: 'Random Prompt',
    hint: 'Draws from topic- and vocation-filtered questions whenever you need fresh inspiration.',
    icon: Shuffle,
  },
];

export function SignInExperienceCard() {
  const { defaultEntryMode, updateDefaultEntryMode, dqMode, dqJourneyDay, updateDqPreferences } =
    useFirebaseAuth();
  const [savingMode, setSavingMode] = useState<DefaultEntryMode | null>(null);
  const [savingDqMode, setSavingDqMode] = useState<DqMode | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSelectMode = async (mode: DefaultEntryMode) => {
    if (savingMode) return;
    setSavingMode(mode);
    setSavedNotice(false);
    try {
      await updateDefaultEntryMode(mode);
      setSavedNotice(true);
    } finally {
      setSavingMode(null);
    }
  };

  const handleSelectDqMode = async (mode: DqMode) => {
    if (savingDqMode) return;
    setSavingDqMode(mode);
    setSavedNotice(false);
    try {
      await updateDqPreferences({ dqMode: mode });
      setSavedNotice(true);
    } finally {
      setSavingDqMode(null);
    }
  };

  return (
    <Card id="sign-in-experience" accentStrip="red">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base font-montserrat-medium">
            <MessageCircleHeart className="h-4 w-4 text-[#CB333B]" />
            Sign-In &amp; 10/10 Dialogue Preferences
          </CardTitle>
          {savedNotice && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
              <CheckCircle2 className="h-3 w-3" />
              Preference saved
            </span>
          )}
        </div>
        <CardDescription className="font-montserrat-light">
          Choose where you would like to begin after signing in and which 10/10 Dialogue companion
          mode opens first. Your preferences sync across your devices and can be changed anytime.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#53565A]">Post-Login Entry View</p>
          <div
            role="radiogroup"
            aria-label="Sign-In Experience preference"
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
          >
            {ENTRY_MODE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isSelected = defaultEntryMode === opt.id;
              const isBusy = savingMode === opt.id;

              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={savingMode !== null}
                  onClick={() => void handleSelectMode(opt.id)}
                  className={`flex cursor-pointer flex-col justify-between rounded-xl border p-3.5 text-left transition-colors disabled:cursor-wait ${
                    isSelected
                      ? 'border-[#CB333B] bg-[#CB333B]/6 ring-1 ring-[#CB333B]/25'
                      : 'border-gray-200 bg-[#FAFAF8] hover:border-gray-300'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isSelected ? 'text-[#CB333B]' : 'text-[#53565A]/70'
                        }`}
                      />
                      <span
                        aria-hidden="true"
                        className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                          isSelected
                            ? 'border-[#CB333B] bg-[#CB333B]'
                            : 'border-gray-300 bg-white'
                        }`}
                      >
                        {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="text-xs font-semibold leading-snug text-[#53565A]">{opt.label}</p>
                    <p className="text-[11px] font-montserrat-light leading-relaxed text-[#53565A]/75">
                      {isBusy ? 'Saving...' : opt.hint}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 border-t border-gray-100 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#53565A]">
              Default 10/10 Dialogue Question Mode
            </p>
            <span className="text-[11px] font-montserrat-light text-[#53565A]/75 tabular-nums">
              90-Day Journey Progress: Day {dqJourneyDay} of 90
            </span>
          </div>
          <div
            role="radiogroup"
            aria-label="Default 10/10 Dialogue Question Mode"
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
          >
            {DQ_MODE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isSelected = dqMode === opt.id;
              const isBusy = savingDqMode === opt.id;

              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={savingDqMode !== null}
                  onClick={() => void handleSelectDqMode(opt.id)}
                  className={`flex cursor-pointer flex-col justify-between rounded-xl border p-3.5 text-left transition-colors disabled:cursor-wait ${
                    isSelected
                      ? 'border-[#CB333B] bg-[#CB333B]/6 ring-1 ring-[#CB333B]/25'
                      : 'border-gray-200 bg-[#FAFAF8] hover:border-gray-300'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isSelected ? 'text-[#CB333B]' : 'text-[#53565A]/70'
                        }`}
                      />
                      <span
                        aria-hidden="true"
                        className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                          isSelected
                            ? 'border-[#CB333B] bg-[#CB333B]'
                            : 'border-gray-300 bg-white'
                        }`}
                      >
                        {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="text-xs font-semibold leading-snug text-[#53565A]">{opt.label}</p>
                    <p className="text-[11px] font-montserrat-light leading-relaxed text-[#53565A]/75">
                      {isBusy ? 'Saving...' : opt.hint}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 text-xs">
          <span className="font-montserrat-light text-[#53565A]/75">
            Want to step right into tonight&apos;s reflection now?
          </span>
          <Link
            href="/dialogue"
            className="inline-flex items-center gap-1 font-semibold text-[#CB333B] hover:underline underline-offset-2"
          >
            Open 10/10 Sacred Space (/dialogue)
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
