'use client';

import {
  CheckCircle2,
  Church,
  Clock,
  Mail,
  Pencil,
  Phone,
  Send,
  Sparkles,
  Unlink,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { ChangeHistoryButton } from '@/components/audit/ChangeHistoryDrawer';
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
  const years = getYearsOfMinistry(profile.ordinationOrProfessionDate);
  const vocationLabel = profile.religiousVocation
    ? RELIGIOUS_VOCATION_LABELS[profile.religiousVocation]
    : 'Clergy / Religious';

  return (
    <Card accentStrip="yellow" className="flex h-full flex-col justify-between p-4 sm:p-5">
      <div className="space-y-3.5">
        {/* Header: Ecclesiastical Title & Congregation Badge */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#F0B323]/20 text-[#9A7000]">
                <Church className="h-4 w-4" />
              </span>
              <h3 className="font-heading text-lg font-semibold text-[#53565A]">
                {profile.displayName}
              </h3>
            </div>
            <p className="mt-1 text-xs text-[#53565A]/75">
              {vocationLabel}
              {profile.ordinationOrProfessionDate
                ? ` • Ordained / Professed: ${profile.ordinationOrProfessionDate}`
                : ''}
            </p>
          </div>
          <Badge variant="yellow">{profile.religiousOrder || 'Diocesan'}</Badge>
        </div>

        {/* Assignment & Milestone */}
        <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3.5 space-y-2 text-xs text-[#53565A]/85">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/65">
              Current Assignment
            </span>
            <p className="mt-0.5 text-sm font-medium text-[#53565A]">
              {profile.currentAssignment || profile.homeParish}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="teal">{MEMBER_STATUS_LABELS[profile.memberStatus]}</Badge>
            {profile.batchNumber && <Badge variant="slate">Batch {profile.batchNumber}</Badge>}
            {years !== null && years > 0 && (
              <Badge variant="yellow">
                <Sparkles className="h-3 w-3" />
                {years} yrs in ministry
              </Badge>
            )}
          </div>
          <div className="grid grid-cols-1 gap-1 pt-1 sm:grid-cols-2">
            <p className="flex items-center gap-1.5 truncate">
              <Phone className="h-3 w-3 shrink-0 text-[#00A3AD]" />
              <span>{profile.clergyPhone || 'No mobile listed'}</span>
            </p>
            <p className="flex items-center gap-1.5 truncate">
              <Mail className="h-3 w-3 shrink-0 text-[#00A3AD]" />
              <span className="truncate">{profile.clergyEmail || 'No email listed'}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Footer Bar: Claim Status & Actions */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3.5">
        {profile.isClaimed ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Claimed &amp; Verified
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F0B323]/60 bg-[#F0B323]/20 px-3 py-1 text-xs font-semibold text-[#7A5800]">
            <Clock className="h-3.5 w-3.5" />
            Unclaimed Entry
          </span>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {!profile.isClaimed && canEdit && (
            <Button
              size="sm"
              variant="gold"
              onClick={() => onSendClaimInvite(profile)}
            >
              <Send className="h-3.5 w-3.5" />
              Send Claim Invite
            </Button>
          )}
          {profile.isClaimed && canResetClaim && (
            <button
              type="button"
              onClick={() => onUnlinkClaim(profile.id)}
              title="ZET Master Action: De-link claimed account"
              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-gray-200 bg-white px-3 text-xs font-medium text-[#53565A] transition-colors hover:border-[#CB333B] hover:text-[#CB333B]"
            >
              <Unlink className="h-3.5 w-3.5" />
              Unlink
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={() => onEdit(profile)}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 text-xs font-medium text-[#53565A] transition-colors hover:border-[#CB333B]/50 hover:text-[#CB333B]"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
          )}
          <ChangeHistoryButton entryId={profile.id} entryLabel={profile.displayName} />
        </div>
      </div>
    </Card>
  );
}
