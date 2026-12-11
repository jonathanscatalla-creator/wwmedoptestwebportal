'use client';

import {
  Calendar,
  CheckCircle2,
  Clock,
  Heart,
  Lock,
  Pencil,
  Send,
  Sparkles,
  Unlink,
} from 'lucide-react';
import { Button, Card } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { ChangeHistoryButton } from '@/components/audit/ChangeHistoryDrawer';
import { useTagPopupStore } from '@/store/useTagPopupStore';
import {
  formatProfileDirectoryName,
  formatWeekendName,
  getWeddingMilestone,
} from '@/lib/utils';
import { MEMBER_STATUS_LABELS } from '@/lib/profiles-seed';
import type { CommunityProfile } from '@/types/communio';

interface CoupleProfileCardProps {
  profile: CommunityProfile;
  loveCircleName?: string;
  canEdit: boolean;
  canViewHealth: boolean;
  canResetClaim: boolean;
  onEdit: (profile: CommunityProfile) => void;
  onSendClaimInvite: (profile: CommunityProfile) => void;
  onUnlinkClaim: (id: string) => void;
}

export function CoupleProfileCard({
  profile,
  loveCircleName,
  canEdit,
  canViewHealth,
  canResetClaim,
  onEdit,
  onSendClaimInvite,
  onUnlinkClaim,
}: CoupleProfileCardProps) {
  const openTagPopup = useTagPopupStore((s) => s.openTagPopup);
  const weddingDate = profile.churchWeddingDate ?? profile.civilWeddingDate;
  const isWidowed = profile.maritalStatus === 'widowed';
  const milestoneInfo = weddingDate && !isWidowed ? getWeddingMilestone(weddingDate) : null;
  const canonicalName = formatProfileDirectoryName(profile);

  const careNotesText = [
    profile.dietaryRestrictions && profile.dietaryRestrictions !== 'None'
      ? profile.dietaryRestrictions
      : '',
    profile.medicalMobilityNotes && profile.medicalMobilityNotes !== 'None'
      ? profile.medicalMobilityNotes
      : '',
  ]
    .filter(Boolean)
    .join(' • ');

  const openProfilePopup = () => {
    openTagPopup({ kind: 'profile', profileId: profile.id, displayName: canonicalName });
  };

  return (
    <Card
      accentStrip={isWidowed ? 'yellow' : 'red'}
      onClick={openProfilePopup}
      className="flex h-full cursor-pointer flex-col justify-between p-4 sm:p-5 transition-all hover:border-[#CB333B]/35 hover:shadow-md"
    >
      <div className="space-y-3">
        {/* Minimalist Identity Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-heading text-base font-semibold text-[#53565A] truncate sm:text-lg">
              {canonicalName}
            </h3>
            <p className="mt-0.5 text-xs text-[#53565A]/75 truncate">
              {profile.homeParish || 'Diocese of Parañaque'}
              {profile.vicariate ? ` • ${profile.vicariate}` : ''}
            </p>
          </div>

          <EntityTagButton
            variant={profile.memberStatus === 'candidate' ? 'orange' : 'teal'}
            target={{
              kind: 'info',
              category: 'member status',
              title: canonicalName,
              subtitle: MEMBER_STATUS_LABELS[profile.memberStatus],
              facts: [
                { label: 'Status', value: MEMBER_STATUS_LABELS[profile.memberStatus] },
                { label: 'Home Parish', value: profile.homeParish || 'Diocese of Parañaque' },
                ...(weddingDate
                  ? [{ label: isWidowed ? 'Sacramental Union' : 'Wedding Date', value: weddingDate }]
                  : []),
                ...(profile.sponsoringCouple
                  ? [{ label: 'Sponsoring Couple', value: profile.sponsoringCouple }]
                  : []),
                ...(careNotesText
                  ? [
                      {
                        label: 'Pastoral Care (RA 10173)',
                        value: canViewHealth
                          ? careNotesText
                          : 'Restricted to Continuity / Weekend / ZET',
                      },
                    ]
                  : []),
              ],
              tags: [
                {
                  label: 'Open Full Couple Profile',
                  variant: 'red',
                  target: { kind: 'profile', profileId: profile.id },
                },
                ...(profile.weekendDate
                  ? [
                      {
                        label: formatWeekendName(profile.weekendDate),
                        variant: 'teal' as const,
                        target: {
                          kind: 'weekend' as const,
                          weekendDate: profile.weekendDate,
                          batchNumber: profile.batchNumber,
                        },
                      },
                    ]
                  : []),
              ],
            }}
          >
            {MEMBER_STATUS_LABELS[profile.memberStatus]}
          </EntityTagButton>
        </div>

        {/* Focused Interactive Tag Row */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(profile.weekendDate || profile.batchNumber) && (
            <EntityTagButton
              variant="teal"
              icon={<Calendar className="h-3 w-3" />}
              target={{
                kind: 'weekend',
                weekendDate: profile.weekendDate,
                batchNumber: profile.batchNumber,
                label: profile.weekendDate
                  ? formatWeekendName(profile.weekendDate)
                  : 'WWME DOP Weekend',
              }}
            >
              {profile.weekendDate
                ? formatWeekendName(profile.weekendDate)
                : 'WWME DOP Weekend'}
            </EntityTagButton>
          )}

          {(loveCircleName || profile.loveCircleId) && (
            <EntityTagButton
              variant="red"
              icon={<Heart className="h-3 w-3" />}
              target={{
                kind: 'love_circle',
                loveCircleId: profile.loveCircleId,
                name: loveCircleName,
              }}
            >
              {loveCircleName || 'Love Circle'}
            </EntityTagButton>
          )}

          {(profile.presentingTeamStatus ||
            (profile.ao2019UpdatedSets && profile.ao2019UpdatedSets.length > 0)) && (
            <EntityTagButton
              variant={
                profile.presentingTeamStatus === 'non_active'
                  ? 'slate'
                  : profile.presentingTeamStatus === 'pre_team'
                    ? 'orange'
                    : 'yellow'
              }
              icon={<Sparkles className="h-3 w-3" />}
              target={{
                kind: 'info',
                category: 'ao 2019 presenting team',
                title: canonicalName,
                subtitle:
                  profile.presentingTeamStatus === 'active_bicol'
                    ? 'Active Bicol Presenting Team'
                    : profile.presentingTeamStatus === 'active_dop'
                      ? 'Active DOP 2026 Presenting Team'
                      : profile.presentingTeamStatus === 'pre_team'
                        ? 'Pre-Team in Formation'
                        : 'Non-Active Team (2026)',
                facts: [
                  ...(profile.qualifiedTalkSets?.length
                    ? [
                        {
                          label: 'Qualified Sets',
                          value: profile.qualifiedTalkSets
                            .map((s) => s.replace('set_', 'Set '))
                            .join(', '),
                        },
                      ]
                    : []),
                  ...(profile.writingTalkSet
                    ? [
                        {
                          label: 'Currently Writing',
                          value: profile.writingTalkSet.replace('set_', 'Set '),
                        },
                      ]
                    : []),
                  ...(profile.ao2019UpdatedSets?.length
                    ? [
                        {
                          label: 'AO 2019 Updated Talks',
                          value: profile.ao2019UpdatedSets
                            .map((s) => s.replace('set_', 'Set '))
                            .join(', '),
                        },
                      ]
                    : []),
                  ...(profile.ao2019TeamMeetingUpdated
                    ? [{ label: 'Team Meeting Talk Update', value: 'Completed ✓' }]
                    : []),
                  ...(profile.workshopperStatus && profile.workshopperStatus !== 'none'
                    ? [
                        {
                          label: "Workshopper's Workshop",
                          value:
                            profile.workshopperStatus === 'facilitator'
                              ? 'Facilitator'
                              : profile.workshopperStatus === 'attended'
                                ? 'Attended'
                                : 'Invited',
                        },
                      ]
                    : []),
                  ...(profile.presentingSetCounts
                    ? [{ label: 'Presentation Tally', value: profile.presentingSetCounts }]
                    : []),
                  ...(profile.presentingRemarks
                    ? [{ label: 'Notes', value: profile.presentingRemarks }]
                    : []),
                ],
                tags: [
                  {
                    label: 'Open Full Couple Profile',
                    variant: 'red',
                    target: { kind: 'profile', profileId: profile.id },
                  },
                ],
              }}
            >
              {profile.presentingTeamStatus === 'pre_team'
                ? 'Pre-Team'
                : profile.presentingTeamStatus === 'non_active'
                  ? 'Non-Active Team'
                  : profile.ao2019UpdatedSets && profile.ao2019UpdatedSets.length > 0
                    ? `AO2019: ${profile.ao2019UpdatedSets.map((s) => s.replace('set_', 'S')).join('·')}`
                    : 'Presenting Team'}
            </EntityTagButton>
          )}

          {isWidowed && (
            <EntityTagButton
              variant="purple"
              target={{
                kind: 'info',
                category: 'memorial continuity',
                title: canonicalName,
                subtitle: 'Solo Encountered / In Memoriam',
                summary:
                  'Sacramentally united in loving memory. Surviving spouse continues in community dialogue and Love Circle fellowship.',
                facts: weddingDate ? [{ label: 'Sacramental Union', value: weddingDate }] : [],
                tags: [
                  {
                    label: 'Open Full Profile',
                    variant: 'red',
                    target: { kind: 'profile', profileId: profile.id },
                  },
                ],
              }}
            >
              🕊️ Solo / In Memoriam
            </EntityTagButton>
          )}

          {milestoneInfo?.milestone && (
            <EntityTagButton
              variant="yellow"
              icon={<Sparkles className="h-3 w-3" />}
              target={{
                kind: 'info',
                category: 'wedding jubilee',
                title: `${milestoneInfo.milestone} Anniversary`,
                subtitle: canonicalName,
                facts: [
                  { label: 'Wedding Date', value: weddingDate || 'On file' },
                  { label: 'Milestone', value: `${milestoneInfo.years} Years of Marriage` },
                ],
                tags: [
                  {
                    label: 'Open Couple Profile',
                    variant: 'red',
                    target: { kind: 'profile', profileId: profile.id },
                  },
                ],
              }}
            >
              {milestoneInfo.milestone}
            </EntityTagButton>
          )}

          {!profile.directoryOptIn && (
            <EntityTagButton
              variant="crimson"
              icon={<Lock className="h-3 w-3" />}
              target={{
                kind: 'info',
                category: 'ra 10173 privacy',
                title: 'Directory Privacy Opt-Out',
                subtitle: canonicalName,
                summary:
                  'This couple opted out of public directory contact display under Data Privacy Act (RA 10173).',
              }}
            >
              Private
            </EntityTagButton>
          )}
        </div>
      </div>

      {/* Minimalist Footer Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
        <EntityTagButton
          variant={profile.isClaimed ? 'emerald' : 'yellow'}
          icon={
            profile.isClaimed ? (
              <CheckCircle2 className="h-3 w-3" />
            ) : (
              <Clock className="h-3 w-3" />
            )
          }
          target={{
            kind: 'info',
            category: 'account verification',
            title: profile.isClaimed ? 'Claimed & Verified' : 'Unclaimed Directory Entry',
            subtitle: canonicalName,
            summary: profile.isClaimed
              ? 'This couple has claimed their WWME DOP account and manages their own self-service profile.'
              : 'Waiting for the couple to claim this pre-registered profile via /claim.',
            tags: [
              {
                label: 'Open Full Couple Profile',
                variant: 'teal',
                target: { kind: 'profile', profileId: profile.id },
              },
            ],
          }}
        >
          {profile.isClaimed ? 'Verified' : 'Unclaimed'}
        </EntityTagButton>

        <div className="flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <ChangeHistoryButton entryId={profile.id} entryLabel={canonicalName} />
          {!profile.isClaimed && canEdit && (
            <Button
              size="sm"
              variant="gold"
              onClick={() => onSendClaimInvite(profile)}
            >
              <Send className="h-3.5 w-3.5" />
              Invite
            </Button>
          )}
          {profile.isClaimed && canResetClaim && (
            <button
              type="button"
              onClick={() => onUnlinkClaim(profile.id)}
              title="ZET Master Action: De-link claimed account"
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-gray-200 bg-white px-2.5 text-xs font-medium text-[#53565A] transition-colors hover:border-[#CB333B] hover:text-[#CB333B]"
            >
              <Unlink className="h-3 w-3" />
              Unlink
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={() => onEdit(profile)}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-gray-200 bg-white px-3 text-xs font-medium text-[#53565A] transition-colors hover:border-[#CB333B]/50 hover:text-[#CB333B]"
            >
              <Pencil className="h-3 w-3" />
              Edit
            </button>
          )}
        </div>
      </div>
    </Card>
  );
}
