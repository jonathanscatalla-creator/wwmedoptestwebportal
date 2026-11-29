'use client';

import { useState } from 'react';
import { CalendarPlus, Check } from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import {
  syncEventToPreferredCalendar,
  type CalendarEventInput,
} from '@/lib/scheduler';
import type { PersonalCalendarProvider } from '@/types/communio';

const PROVIDER_SHORT_LABELS: Record<PersonalCalendarProvider, string> = {
  google: 'Google Calendar',
  outlook: 'Outlook Calendar',
  apple_ics: 'Apple / .ICS',
};

interface AddToCalendarButtonProps {
  event: CalendarEventInput;
  variant?: 'compact' | 'default';
  className?: string;
}

export function AddToCalendarButton({
  event,
  variant = 'compact',
  className = '',
}: AddToCalendarButtonProps) {
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const authEmail = useCommunioStore((s) => s.authEmail);
  const [justAdded, setJustAdded] = useState(false);

  const activeProfile =
    communityProfiles.find((p) => p.id === claimedProfileId) ?? communityProfiles[0];
  const provider: PersonalCalendarProvider =
    activeProfile?.preferredCalendarProvider ?? 'google';
  const calendarEmail =
    activeProfile?.personalCalendarEmail ||
    activeProfile?.husbandEmail ||
    activeProfile?.clergyEmail ||
    authEmail ||
    undefined;

  const providerName = PROVIDER_SHORT_LABELS[provider];
  const tooltip = calendarEmail
    ? `Quick add to ${providerName} (${calendarEmail})`
    : `Quick add to ${providerName}`;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    syncEventToPreferredCalendar(event, provider, calendarEmail);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2200);
  };

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={handleQuickAdd}
        title={tooltip}
        className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#F0B323]/60 bg-[#F0B323]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#7A5800] transition-colors hover:bg-[#F0B323] hover:text-slate-900 whitespace-nowrap ${className}`}
      >
        {justAdded ? (
          <>
            <Check className="h-3 w-3 text-emerald-700" />
            Added
          </>
        ) : (
          <>
            <CalendarPlus className="h-3 w-3 text-[#CB333B]" />
            Add to Calendar
          </>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleQuickAdd}
      title={tooltip}
      className={`inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#F0B323]/70 bg-[#F0B323]/20 px-3.5 text-xs font-semibold text-[#7A5800] transition-colors hover:bg-[#F0B323] hover:text-slate-900 whitespace-nowrap ${className}`}
    >
      {justAdded ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-700" />
          Synced to {providerName}
        </>
      ) : (
        <>
          <CalendarPlus className="h-3.5 w-3.5 text-[#CB333B]" />
          Add to {providerName}
        </>
      )}
    </button>
  );
}
