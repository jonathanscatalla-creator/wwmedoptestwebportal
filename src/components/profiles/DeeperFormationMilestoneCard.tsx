'use client';

import { Award, CalendarDays, MapPin, Mic } from 'lucide-react';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/primitives';
import type { CommunityProfile } from '@/types/communio';

const PRE_TEAM_STATUS_LABEL: Record<string, string> = {
  discerned: 'Discerned Pre-Team',
  kickoff_1_completed: 'Kick-Off 1 Completed',
  kickoff_2_completed: 'Kick-Off 2 Completed',
  endorsed_to_net: 'Endorsed to NET Deeper',
  deeper_completed: 'Commissioned • Set 1 Workshopping Unlocked',
  re_deeper_required: 'Re-Deepering Recommended',
};

export function DeeperFormationMilestoneCard({ profile }: { profile: CommunityProfile }) {
  if (!profile.deeperWeekendDate && !profile.deeperWeekendBatchLabel && !profile.preTeamStatus) {
    return null;
  }

  return (
    <Card accentStrip="yellow">
      <CardHeader className="py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Award className="h-5 w-5 text-[#F0B323]" />
            Deeper Weekend Formation (Team Commissioning)
          </CardTitle>
          {profile.preTeamStatus && (
            <Badge variant={profile.preTeamStatus === 'deeper_completed' ? 'emerald' : 'gold'}>
              {PRE_TEAM_STATUS_LABEL[profile.preTeamStatus] ?? profile.preTeamStatus}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-2.5 text-xs">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {profile.deeperWeekendBatchLabel && (
            <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/65">
                National Batch
              </p>
              <p className="mt-0.5 font-semibold text-[#53565A]">
                {profile.deeperWeekendBatchLabel}
              </p>
            </div>
          )}
          {profile.deeperWeekendDate && (
            <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/65">
                Date Completed
              </p>
              <p className="mt-0.5 font-semibold text-[#53565A] flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5 text-[#CB333B]" />
                {profile.deeperWeekendDate}
              </p>
            </div>
          )}
          {profile.deeperVenue && (
            <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/65">
                Retreat Venue
              </p>
              <p className="mt-0.5 font-semibold text-[#53565A] flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#00A3AD]" />
                {profile.deeperVenue}
              </p>
            </div>
          )}
        </div>

        {(profile.deeperPresentingCouple || profile.deeperPresentingPriest) && (
          <div className="rounded-xl border border-[#F0B323]/45 bg-[#FFFDF2] p-3 space-y-1">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7A5800]">
              <Mic className="h-3.5 w-3.5 text-[#CB333B]" />
              National Formators Honored (NET)
            </p>
            {profile.deeperPresentingCouple && (
              <p className="text-[#53565A]">
                <strong>Presenting Couple:</strong> {profile.deeperPresentingCouple}
              </p>
            )}
            {profile.deeperPresentingPriest && (
              <p className="text-[#53565A]">
                <strong>Presenting Priest:</strong> {profile.deeperPresentingPriest}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
