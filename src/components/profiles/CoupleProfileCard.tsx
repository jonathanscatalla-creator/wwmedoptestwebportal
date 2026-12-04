'use client';

import {
  CheckCircle2,
  Clock,
  Heart,
  Home,
  Lock,
  Mail,
  Pencil,
  Phone,
  Send,
  Sparkles,
  Unlink,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { ChangeHistoryButton } from '@/components/audit/ChangeHistoryDrawer';
import { formatProfileDirectoryName, getWeddingMilestone } from '@/lib/utils';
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
  const weddingDate = profile.churchWeddingDate ?? profile.civilWeddingDate;
  const isWidowed = profile.maritalStatus === 'widowed';
  const milestoneInfo = weddingDate && !isWidowed ? getWeddingMilestone(weddingDate) : null;
  const canonicalName = formatProfileDirectoryName(profile);

  return (
    <Card accentStrip={isWidowed ? 'yellow' : 'red'} className="flex h-full flex-col justify-between p-4 sm:p-5">
      <div className="space-y-4">
        {/* Header: Conjugal Display Name + Milestone & Status */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-heading text-lg font-semibold text-[#53565A]">
                {canonicalName}
              </h3>
              {isWidowed && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#D8B4FE] bg-[#F3E8FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#6B21A8]">
                  🕊️ Solo Encountered / In Memoriam
                </span>
              )}
              {milestoneInfo?.milestone && (
                <Badge variant="yellow">
                  <Sparkles className="h-3 w-3" />
                  {milestoneInfo.milestone}
                </Badge>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[#53565A]/75">
              1 Unified Conjugal Entry
              {weddingDate
                ? isWidowed
                  ? ` • Sacramentally United: ${weddingDate}`
                  : ` • Wedding: ${weddingDate}`
                : ''}
              {profile.sponsoringCouple ? ` • Sponsor: ${profile.sponsoringCouple}` : ''}
            </p>
          </div>
          <Badge variant={profile.memberStatus === 'candidate' ? 'orange' : 'teal'}>
            {MEMBER_STATUS_LABELS[profile.memberStatus]}
          </Badge>
        </div>

        {/* Dual Column Grid: Husband & Wife */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Husband Column */}
          <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/70">
                Husband
              </span>
              {profile.husbandNickname && (
                <Badge variant="red" className="text-[11px]">
                  {profile.husbandNickname}
                </Badge>
              )}
            </div>
            <p className="text-sm font-semibold text-[#53565A]">
              {[profile.husbandFirstName, profile.husbandLastName].filter(Boolean).join(' ') || '—'}
            </p>
            <div className="space-y-1 text-xs text-[#53565A]/80">
              <p className="flex items-center gap-1.5 truncate">
                <Phone className="h-3 w-3 shrink-0 text-[#00A3AD]" />
                <span>{profile.husbandPhone || 'No mobile listed'}</span>
              </p>
              <p className="flex items-center gap-1.5 truncate">
                <Mail className="h-3 w-3 shrink-0 text-[#00A3AD]" />
                <span className="truncate">{profile.husbandEmail || 'No email listed'}</span>
              </p>
            </div>
          </div>

          {/* Wife Column */}
          <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/70">
                Wife
              </span>
              {profile.wifeNickname && (
                <Badge variant="yellow" className="text-[11px]">
                  {profile.wifeNickname}
                </Badge>
              )}
            </div>
            <p className="text-sm font-semibold text-[#53565A]">
              {[profile.wifeFirstName, profile.wifeLastName].filter(Boolean).join(' ') || '—'}
            </p>
            <div className="space-y-1 text-xs text-[#53565A]/80">
              <p className="flex items-center gap-1.5 truncate">
                <Phone className="h-3 w-3 shrink-0 text-[#CB333B]" />
                <span>{profile.wifePhone || 'No mobile listed'}</span>
              </p>
              <p className="flex items-center gap-1.5 truncate">
                <Mail className="h-3 w-3 shrink-0 text-[#CB333B]" />
                <span className="truncate">{profile.wifeEmail || 'No email listed'}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Shared Parish, Vicariate, Batch, Love Circle & Privacy-Masked Health */}
        <Card className="space-y-1.5 rounded-xl border border-gray-100 bg-white px-3.5 py-2.5 text-xs text-[#53565A]/85">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1 font-medium text-[#53565A]">
              <Home className="h-3.5 w-3.5 text-[#CB333B]" />
              {profile.homeParish}
            </span>
            {profile.vicariate && (
              <span className="text-[#53565A]/70">• {profile.vicariate}</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {profile.batchNumber && (
              <Badge variant="slate">Batch {profile.batchNumber}</Badge>
            )}
            {loveCircleName && (
              <Badge variant="teal">
                <Heart className="h-3 w-3" />
                {loveCircleName}
              </Badge>
            )}
            {!profile.directoryOptIn && (
              <Badge variant="crimson">Private (Directory Opt-Out)</Badge>
            )}
          </div>
          {(profile.dietaryRestrictions && profile.dietaryRestrictions !== 'None') ||
          (profile.medicalMobilityNotes && profile.medicalMobilityNotes !== 'None') ? (
            <div className="pt-1 text-[11px]">
              {canViewHealth ? (
                <p className="text-[#CB333B]">
                  Care notes:{' '}
                  {[
                    profile.dietaryRestrictions !== 'None' ? profile.dietaryRestrictions : '',
                    profile.medicalMobilityNotes !== 'None' ? profile.medicalMobilityNotes : '',
                  ]
                    .filter(Boolean)
                    .join(' • ')}
                </p>
              ) : (
                <p className="inline-flex items-center gap-1 text-[#53565A]/60">
                  <Lock className="h-3 w-3" />
                  Health &amp; dietary notes masked for your pillar (RA 10173)
                </p>
              )}
            </div>
          ) : null}
        </Card>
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
          <ChangeHistoryButton entryId={profile.id} entryLabel={profile.displayName} />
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
        </div>
      </div>
    </Card>
  );
}
