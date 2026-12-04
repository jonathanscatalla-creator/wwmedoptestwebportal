'use client';

import { Award, CalendarDays, MapPin, Mic } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import type { CommunityProfile } from '@/types/communio';

const PRE_TEAM_STATUS_LABEL: Record<string, string> = {
  discerned: 'Discerned Pre-Team',
  kickoff_1_completed: 'Kick-Off 1 Completed',
  kickoff_2_completed: 'Kick-Off 2 Completed',
  endorsed_to_net: 'Endorsed to NET Deeper',
  deeper_completed: 'Commissioned • Set 1 Ready',
  re_deeper_required: 'Re-Deepering Recommended',
};

export function DeeperFormationMilestoneCard({ profile }: { profile: CommunityProfile }) {
  if (!profile.deeperWeekendDate && !profile.deeperWeekendBatchLabel && !profile.preTeamStatus) {
    return null;
  }

  const deeperTarget = {
    kind: 'deeper' as const,
    batchLabel: profile.deeperWeekendBatchLabel || 'National Deeper Weekend',
    date: profile.deeperWeekendDate,
    venue: profile.deeperVenue,
    presenterName: profile.deeperPresentingCouple,
    participantName: profile.displayName,
  };

  return (
    <Card accentStrip="yellow">
      <CardHeader className="py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <Award className="h-4 w-4 text-[#F0B323]" />
            Deeper Weekend Formation
          </CardTitle>
          {profile.preTeamStatus && (
            <EntityTagButton
              variant={profile.preTeamStatus === 'deeper_completed' ? 'emerald' : 'gold'}
              target={{
                kind: 'info',
                category: 'pre-team commissioning',
                title: PRE_TEAM_STATUS_LABEL[profile.preTeamStatus] ?? profile.preTeamStatus,
                subtitle: profile.displayName,
                facts: [
                  ...(profile.deeperWeekendBatchLabel
                    ? [{ label: 'National Batch', value: profile.deeperWeekendBatchLabel, target: deeperTarget }]
                    : []),
                  ...(profile.deeperWeekendDate
                    ? [{ label: 'Date Completed', value: profile.deeperWeekendDate }]
                    : []),
                  ...(profile.deeperVenue
                    ? [{ label: 'Venue', value: profile.deeperVenue }]
                    : []),
                ],
                tags: [
                  {
                    label: 'Open Deeper Weekend Details',
                    variant: 'gold',
                    target: deeperTarget,
                  },
                ],
              }}
            >
              {PRE_TEAM_STATUS_LABEL[profile.preTeamStatus] ?? profile.preTeamStatus}
            </EntityTagButton>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-3 flex flex-wrap items-center gap-2 text-xs">
        {profile.deeperWeekendBatchLabel && (
          <EntityTagButton variant="gold" showChevron target={deeperTarget}>
            {profile.deeperWeekendBatchLabel}
          </EntityTagButton>
        )}
        {profile.deeperWeekendDate && (
          <EntityTagButton
            variant="red"
            icon={<CalendarDays className="h-3 w-3" />}
            target={deeperTarget}
          >
            {profile.deeperWeekendDate}
          </EntityTagButton>
        )}
        {profile.deeperVenue && (
          <EntityTagButton
            variant="teal"
            icon={<MapPin className="h-3 w-3" />}
            target={deeperTarget}
          >
            {profile.deeperVenue}
          </EntityTagButton>
        )}
        {profile.deeperPresentingCouple && (
          <EntityTagButton
            variant="default"
            icon={<Mic className="h-3 w-3 text-[#CB333B]" />}
            target={{ kind: 'profile', displayName: profile.deeperPresentingCouple }}
          >
            NET: {profile.deeperPresentingCouple}
          </EntityTagButton>
        )}
        {profile.deeperPresentingPriest && (
          <EntityTagButton
            variant="default"
            target={{ kind: 'profile', displayName: profile.deeperPresentingPriest }}
          >
            {profile.deeperPresentingPriest}
          </EntityTagButton>
        )}
      </CardContent>
    </Card>
  );
}
