'use client';

import {
  Calendar,
  CheckCircle2,
  Church,
  Clock,
  Pencil,
  Send,
  Sparkles,
  Unlink,
} from 'lucide-react';
import { Button, Card } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { ChangeHistoryButton } from '@/components/audit/ChangeHistoryDrawer';
import { useTagPopupStore } from '@/store/useTagPopupStore';
import { formatWeekendName } from '@/lib/utils';
import {
  MEMBER_STATUS_LABELS,
  RELIGIOUS_VOCATION_LABELS,
} from '@/lib/profiles-seed';
import type { CommunityProfile } from '@/types/communio';

interface ReligiousProfileCardProps {
  profile: CommunityProfile;
  canEdit: boolean;
  canResetClaim: boolean;
  onEdit: (profile: CommunityProfile) => void;
  onSendClaimInvite: (profile: CommunityProfile) => void;
  onUnlinkClaim: (id: string) => void;
}

function getYearsOfMinistry(dateStr?: string): number | null {
  if (!dateStr) return null;
  const year = Number(dateStr.split('-')[0]);
  if (!year) return null;
  return Math.max(0, 2026 - year);
}

export function ReligiousProfileCard({
  profile,
  canEdit,
  canResetClaim,
  onEdit,
  onSendClaimInvite,
  onUnlinkClaim,
}: ReligiousProfileCardProps) {
  const openTagPopup = useTagPopupStore((s) => s.openTagPopup);
  const years = getYearsOfMinistry(profile.ordinationOrProfessionDate);
  const vocationLabel = profile.religiousVocation
    ? RELIGIOUS_VOCATION_LABELS[profile.religiousVocation]
    : 'Clergy / Religious';

  const openProfilePopup = () => {
    openTagPopup({
      kind: 'profile',
      profileId: profile.id,
      displayName: profile.displayName,
    });
  };

  return (
    <Card
      accentStrip="yellow"
      onClick={openProfilePopup}
      className="flex h-full cursor-pointer flex-col justify-between p-4 sm:p-5 transition-all hover:border-[#F0B323]/60 hover:shadow-md"
    >
      <div className="space-y-3">
        {/* Minimalist Clergy Identity Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F0B323]/20 text-[#9A7000]">
              <Church className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h3 className="font-heading text-base font-semibold text-[#53565A] truncate sm:text-lg">
                {profile.displayName}
              </h3>
              <p className="mt-0.5 text-xs text-[#53565A]/75 truncate">
                {vocationLabel} • {profile.currentAssignment || profile.homeParish}
              </p>
            </div>
          </div>

          <EntityTagButton
            variant="yellow"
            target={{
              kind: 'info',
              category: 'clergy & consecrated life',
              title: profile.displayName,
              subtitle: `${vocationLabel} • ${profile.religiousOrder || 'Diocesan'}`,
              facts: [
                {
                  label: 'Assignment',
                  value: profile.currentAssignment || profile.homeParish,
                },
                ...(profile.ordinationOrProfessionDate
                  ? [
                      {
                        label: 'Ordination / Vows',
                        value: profile.ordinationOrProfessionDate,
                      },
                    ]
                  : []),
              ],
              tags: [
                {
                  label: 'Open Full Profile',
                  variant: 'teal',
                  target: { kind: 'profile', profileId: profile.id },
                },
              ],
            }}
          >
            {profile.religiousOrder || 'Diocesan'}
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
                  : `Batch ${profile.batchNumber}`,
              }}
            >
              {profile.weekendDate
                ? formatWeekendName(profile.weekendDate)
                : `Batch ${profile.batchNumber}`}
            </EntityTagButton>
          )}

          <EntityTagButton
            variant="default"
            target={{
              kind: 'info',
              category: 'member status',
              title: profile.displayName,
              subtitle: MEMBER_STATUS_LABELS[profile.memberStatus],
              tags: [
                {
                  label: 'Open Full Profile',
                  variant: 'teal',
                  target: { kind: 'profile', profileId: profile.id },
                },
              ],
            }}
          >
            {MEMBER_STATUS_LABELS[profile.memberStatus]}
          </EntityTagButton>

          {years !== null && years > 0 && (
            <EntityTagButton
              variant="gold"
              icon={<Sparkles className="h-3 w-3" />}
              target={{
                kind: 'info',
                category: 'ministry milestone',
                title: `${years} Years in Ministry`,
                subtitle: profile.displayName,
                facts: [
                  {
                    label: 'Ordination / Profession',
                    value: profile.ordinationOrProfessionDate || 'Recorded',
                  },
                  {
                    label: 'Congregation / Diocese',
                    value: profile.religiousOrder || 'Diocesan',
                  },
                ],
                tags: [
                  {
                    label: 'Open Full Profile',
                    variant: 'teal',
                    target: { kind: 'profile', profileId: profile.id },
                  },
                ],
              }}
            >
              {years} yrs ministry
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
            title: profile.isClaimed ? 'Claimed & Verified' : 'Unclaimed Entry',
            subtitle: profile.displayName,
            tags: [
              {
                label: 'Open Full Profile',
                variant: 'teal',
                target: { kind: 'profile', profileId: profile.id },
              },
            ],
          }}
        >
          {profile.isClaimed ? 'Verified' : 'Unclaimed'}
        </EntityTagButton>

        <div className="flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <ChangeHistoryButton entryId={profile.id} entryLabel={profile.displayName} />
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
