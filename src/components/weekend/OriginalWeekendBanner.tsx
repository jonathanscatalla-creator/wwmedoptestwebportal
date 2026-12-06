'use client';

import Link from 'next/link';
import { Heart, Pencil } from 'lucide-react';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { formatWeekendTitleName } from '@/lib/utils';
import type { CommunityProfile, WeekendBatch } from '@/types/communio';

interface OriginalWeekendBannerProps {
  originalWeekend: WeekendBatch;
  profile?: CommunityProfile | null;
  onOpenWeekendDetail?: (weekendId: string) => void;
}

export function OriginalWeekendBanner({
  originalWeekend,
  profile,
  onOpenWeekendDetail,
}: OriginalWeekendBannerProps) {
  const isClergy = profile?.entityType === 'clergy_religious';
  const batchLabel = originalWeekend.batchNumber ? `Batch ${originalWeekend.batchNumber}` : '';

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpenWeekendDetail?.(originalWeekend.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenWeekendDetail?.(originalWeekend.id);
        }
      }}
      className="group relative block min-h-[124px] sm:h-32 w-full cursor-pointer text-left overflow-hidden rounded-2xl border border-gray-200/80 bg-slate-900 shadow-sm transition-all hover:border-[#CB333B]/50 hover:shadow-md"
    >
      <img
        src={originalWeekend.classPhotoUrl || '/images/wwme-aug26-class-photo.jpg'}
        alt={`${formatWeekendTitleName(originalWeekend.startDate)} Weekend Class Photo`}
        className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/88 via-slate-900/60 to-slate-950/70" />
      <div className="relative flex min-h-[124px] sm:h-full flex-col items-start justify-end gap-2.5 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-5 text-white">
        <div className="min-w-0 w-full sm:flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <EntityTagButton
              variant="gold"
              icon={<Heart className="h-3 w-3 text-[#CB333B]" />}
              showChevron
              className="bg-[#F0B323] text-slate-900 border-[#F0B323] hover:bg-[#D89E1A] hover:text-slate-950"
              target={{ kind: 'weekend', weekendId: originalWeekend.id }}
            >
              {isClergy ? 'My Original Weekend' : 'Our Original Weekend'}
            </EntityTagButton>
            <span className="text-[11px] font-medium text-white/85 tabular-nums break-words">
              {[batchLabel, originalWeekend.startDate, originalWeekend.venueName]
                .filter(Boolean)
                .join(' • ')}
            </span>
          </div>
          <h1 className="font-heading text-sm min-[380px]:text-base font-medium tracking-tight text-white line-clamp-2 sm:truncate sm:text-xl">
            {formatWeekendTitleName(originalWeekend.startDate)} Weekend — Live Your Best Life in Love
          </h1>
        </div>

        <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
          <Link
            href="/my-profile"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/30 bg-white/95 px-4 text-xs font-semibold text-[#53565A] shadow-xs transition-colors hover:bg-white hover:text-[#CB333B] whitespace-nowrap"
          >
            <Pencil className="h-3.5 w-3.5 text-[#CB333B]" />
            Edit My Profile
          </Link>
        </div>
      </div>
    </div>
  );
}
