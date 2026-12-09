'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, Printer, Search } from 'lucide-react';
import { Button, Card, CardContent, Input } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import { formatNametagLines, formatWeekendName, formatWeekendTitleName, fuzzyMatch } from '@/lib/utils';

export default function WeekendNametagsPage() {
  const params = useParams();
  const weekendId = typeof params?.id === 'string' ? params.id : '';
  const weekends = useCommunioStore((s) => s.weekends);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const weekendRosters = useCommunioStore((s) => s.weekendRosters);

  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'weekend' | 'widowed'>('all');

  const weekend = weekends.find((w) => w.id === weekendId);
  const rosterParticipantIds = new Set(
    weekendRosters.filter((r) => r.weekendId === weekendId).map((r) => r.participantId)
  );

  const profiles = communityProfiles.filter((p) => {
    if (p.approvalStatus === 'rejected') return false;
    if (filterMode === 'weekend' && rosterParticipantIds.size > 0 && !rosterParticipantIds.has(p.id)) {
      return false;
    }
    if (filterMode === 'widowed' && p.maritalStatus !== 'widowed') return false;
    if (query.trim().length >= 2) {
      return fuzzyMatch(`${p.displayName} ${p.homeParish} Batch ${p.batchNumber ?? ''}`, query);
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2">
          <Link href="/weekend">
            <Button size="sm" variant="ghost">
              <ArrowLeft className="h-4 w-4" />
              Back to Weekend
            </Button>
          </Link>
          <div>
            <h1 className="font-heading text-lg font-semibold text-[#53565A]">
              Large-Print Community Nametag Generator
            </h1>
            <p className="text-xs text-[#53565A]/75">
              {weekend ? `${formatWeekendTitleName(weekend.startDate)} • ` : ''}
              Honors widowed community members with canonical &ldquo;NENA / of †Pol&rdquo; formatting.
            </p>
          </div>
        </div>
        <Button size="sm" variant="primary" onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          Print Nametags
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by name, parish, or batch..."
            className="pl-9"
          />
        </div>
        <div className="inline-flex rounded-full border border-gray-200 bg-white p-1 text-xs">
          {(['all', 'weekend', 'widowed'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setFilterMode(m)}
              className={`cursor-pointer rounded-full px-3 py-1 font-semibold transition-colors ${
                filterMode === m
                  ? 'bg-[#CB333B] text-white'
                  : 'text-[#53565A] hover:text-[#CB333B]'
              }`}
            >
              {m === 'all' ? 'All Community' : m === 'weekend' ? 'This Weekend' : '🕊️ Widowed / In Memoriam'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2">
        {profiles.slice(0, 48).map((p) => {
          const lines = formatNametagLines(p);
          const isWidowed = p.maritalStatus === 'widowed';
          return (
            <Card
              key={p.id}
              accentStrip={isWidowed ? 'yellow' : 'red'}
              className="break-inside-avoid border-2 border-gray-200"
            >
              <CardContent className="p-5 text-center space-y-2">
                <div className="flex items-center justify-between text-[10px] text-[#53565A]/70">
                  <span className="font-bold uppercase tracking-wider text-[#CB333B]">
                    WWME DOP
                  </span>
                  {isWidowed && (
                    <EntityTagButton
                      size="xs"
                      variant="purple"
                      target={{ kind: 'profile', profileId: p.id }}
                    >
                      🕊️ In Memoriam
                    </EntityTagButton>
                  )}
                </div>
                <p className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#53565A] pt-1">
                  {lines.primary}
                </p>
                {lines.secondary && (
                  <p className="font-heading text-base font-semibold text-[#6B21A8]">
                    {lines.secondary}
                  </p>
                )}
                <div className="pt-2 border-t border-gray-100 flex flex-wrap items-center justify-center gap-1.5 text-[11px] text-[#53565A]/80">
                  {p.weekendDate && (
                    <EntityTagButton
                      size="xs"
                      variant="slate"
                      target={{ kind: 'profile', profileId: p.id }}
                    >
                      {formatWeekendName(p.weekendDate)}
                    </EntityTagButton>
                  )}
                  <span className="truncate max-w-[200px]">{p.homeParish}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
