'use client';

import { useEffect, useState } from 'react';
import {
  Calendar,
  Church,
  Crown,
  Edit3,
  Heart,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { ChangeHistoryButton } from '@/components/audit/ChangeHistoryDrawer';
import { ProfilePhotoControl } from '@/components/photos/ProfilePhotoControl';
import { ProfileWeekendsServedEditor } from '@/components/profiles/ProfileWeekendsServedEditor';
import { MASKED_VALUE, useEntityPermissions } from '@/hooks/useEntityPermissions';
import { useCommunioStore } from '@/store/useCommunioStore';
import { useTagPopupStore } from '@/store/useTagPopupStore';
import { usePermissions } from '@/hooks/usePermissions';
import { MEMBER_STATUS_LABELS } from '@/lib/profiles-seed';
import { SEED_WEEKENDS } from '@/lib/seed-data';
import {
  ECCLESIAL_POSITION_META,
  isMandateCurrentlyActive,
} from '@/lib/leadership-seed';
import {
  doesNameMatchProfile,
  formatProfileDirectoryName,
  formatTeamRoleLabel,
  formatWeekendName,
} from '@/lib/utils';
import type { CommunityProfile, EcclesialMandate } from '@/types/communio';

interface RosterProfileDetailModalProps {
  open: boolean;
  onClose: () => void;
  profile: CommunityProfile | null;
  mandates: EcclesialMandate[];
  onEdit: (profile: CommunityProfile) => void;
  onOpenDossier: (profile: CommunityProfile) => void;
  onDelete: (profile: CommunityProfile) => void;
  onGenerateClaimInvite?: (profile: CommunityProfile) => void;
}

export function RosterProfileDetailModal({
  open,
  onClose,
  profile,
  mandates,
  onEdit,
  onOpenDossier,
  onDelete,
  onGenerateClaimInvite,
}: RosterProfileDetailModalProps) {
  const { isZET, role, canViewSensitiveHealth, canIssueClaimInvites } = usePermissions();
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const storeWeekends = useCommunioStore((s) => s.weekends);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const openTagPopup = useTagPopupStore((s) => s.openTagPopup);

  const [revisingWeekends, setRevisingWeekends] = useState(false);

  const liveProfile = profile
    ? communityProfiles.find((p) => p.id === profile.id) ?? profile
    : null;
  const profilePerms = useEntityPermissions(
    'profile',
    liveProfile ? { id: liveProfile.id } : null
  );

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open || !profile || !liveProfile) return null;

  const weekendsMap = new Map(storeWeekends.map((w) => [w.id, w]));
  for (const sw of SEED_WEEKENDS) {
    if (!weekendsMap.has(sw.id)) weekendsMap.set(sw.id, sw);
  }
  const weekends = Array.from(weekendsMap.values());

  const originalWeekendMatch = liveProfile.weekendDate
    ? weekends.find(
        (w) =>
          w.startDate === liveProfile.weekendDate ||
          (liveProfile.weekendDate && w.startDate.slice(0, 7) === liveProfile.weekendDate.slice(0, 7)) ||
          formatWeekendName(w.startDate).toLowerCase() ===
            formatWeekendName(liveProfile.weekendDate!).toLowerCase()
      )
    : undefined;

  // ZET, Continuity Pillar, Structure Secretariat, or the profile owner can edit profile details
  const isOwner = Boolean(claimedProfileId && claimedProfileId === liveProfile.id);
  const canEditRoster = isZET || role === 'pillar_community' || profilePerms.canEdit;
  const canDeleteRoster = isZET || role === 'pillar_community';
  const canReviseWeekendsServed = isZET || role === 'pillar_community' || role === 'pillar_teams';
  const canManageLeadership = isZET || role === 'pillar_structure';
  const isCouple = liveProfile.entityType === 'couple';
  const canonicalName = formatProfileDirectoryName(liveProfile);

  const presentedWeekends = weekendTeams
    .filter((t) => doesNameMatchProfile(t.coupleOrPriestName, liveProfile))
    .sort((a, b) => {
      const wa = weekends.find((w) => w.id === a.weekendId)?.startDate ?? '';
      const wb = weekends.find((w) => w.id === b.weekendId)?.startDate ?? '';
      return wb.localeCompare(wa);
    });

  const loveCircle = liveProfile.loveCircleId
    ? loveCircles.find((lc) => lc.id === liveProfile.loveCircleId)
    : null;

  return (
    <>
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 relative border-b border-slate-200 bg-white/95 backdrop-blur pl-5 pr-16 py-4">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile details"
            className="absolute right-4 top-4 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-[#CB333B] transition-colors focus:outline-none focus:ring-2 focus:ring-[#CB333B]"
          >
            <X className="h-6 w-6" />
          </button>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <EntityTagButton
                variant="emerald"
                target={{
                  kind: 'info',
                  category: 'directory verification',
                  title: 'Verified Community Member',
                  subtitle: canonicalName,
                  summary:
                    'Approved and active in the Diocese of Parañaque WWME Community Roster.',
                }}
              >
                Verified
              </EntityTagButton>
              <EntityTagButton
                variant="slate"
                target={{
                  kind: 'info',
                  category: 'vocation',
                  title: isCouple ? 'Married Couple' : 'Priest / Consecrated Religious',
                  subtitle: canonicalName,
                }}
              >
                {isCouple ? 'Married Couple' : 'Priest / Religious'}
              </EntityTagButton>
              <EntityTagButton
                variant={liveProfile.isClaimed || Boolean(liveProfile.claimedByUid) ? 'emerald' : 'yellow'}
                target={{
                  kind: 'info',
                  category: 'account status',
                  title:
                    liveProfile.isClaimed || Boolean(liveProfile.claimedByUid)
                      ? 'Claimed Account'
                      : 'Unclaimed Placeholder',
                  subtitle: canonicalName,
                  summary:
                    liveProfile.isClaimed || Boolean(liveProfile.claimedByUid)
                      ? 'Claimed and verified via Google Sign-In.'
                      : 'Requires a 7-day single-use invite link issued by ZET or Structure Secretariat.',
                }}
              >
                {liveProfile.isClaimed || Boolean(liveProfile.claimedByUid) ? 'Claimed' : 'Unclaimed'}
              </EntityTagButton>
              {liveProfile.maritalStatus === 'widowed' && (
                <EntityTagButton
                  variant="purple"
                  target={{
                    kind: 'info',
                    category: 'memorial continuity',
                    title: 'Solo Encountered / In Memoriam',
                    subtitle: canonicalName,
                    summary:
                      'Honoring the sacramental bond in loving memory and community fellowship.',
                  }}
                >
                  🕊️ Solo / In Memoriam
                </EntityTagButton>
              )}
            </div>
            <h2 className="font-heading text-lg font-semibold text-[#53565A] sm:text-xl">
              {canonicalName}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#00A3AD] font-medium">
              <span>{MEMBER_STATUS_LABELS[liveProfile.memberStatus]}</span>
              {(liveProfile.weekendDate || originalWeekendMatch) && (
                <>
                  <span>•</span>
                  <EntityTagButton
                    variant="teal"
                    showChevron
                    icon={<Calendar className="h-3 w-3 shrink-0" />}
                    target={{
                      kind: 'weekend',
                      weekendId: originalWeekendMatch?.id,
                      weekendDate: liveProfile.weekendDate ?? originalWeekendMatch?.startDate,
                      batchNumber: liveProfile.batchNumber,
                      label: formatWeekendName(
                        liveProfile.weekendDate ?? originalWeekendMatch?.startDate ?? ''
                      ),
                    }}
                  >
                    {formatWeekendName(
                      liveProfile.weekendDate ?? originalWeekendMatch?.startDate ?? ''
                    )}
                  </EntityTagButton>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-5 p-5 text-xs text-[#53565A]">
          {/* Members-only Profile Photo */}
          <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5">
            <ProfilePhotoControl
              profileId={liveProfile.id}
              displayName={canonicalName}
              photoPath={liveProfile.photoPath}
              canEdit={isZET || claimedProfileId === liveProfile.id}
            />
          </div>
          {/* Bereavement Memorial Ribbon */}
          {liveProfile.maritalStatus === 'widowed' && (
            <div className="rounded-xl border border-[#D8B4FE] bg-[#F3E8FF]/55 px-4 py-3 text-xs text-[#6B21A8]">
              🕊️ Sacramentally united with{' '}
              <strong>
                †
                {liveProfile.deceasedPartner === 'husband'
                  ? `${liveProfile.husbandNickname || liveProfile.husbandFirstName || 'Husband'} ${liveProfile.husbandLastName || ''}`.trim()
                  : `${liveProfile.wifeNickname || liveProfile.wifeFirstName || 'Wife'} ${liveProfile.wifeLastName || ''}`.trim()}
              </strong>
              {liveProfile.dateOfPassing ? ` (Passed to Eternal Life: ${liveProfile.dateOfPassing})` : ''}.
              {liveProfile.memberStatus === 'presenter' ? ' Honored as Presenter Emeritus / In Memoriam.' : ''}
            </div>
          )}

          {/* Personal & Contact Details */}
          {isCouple ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Husband */}
              <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 space-y-2">
                <p className="font-heading text-xs font-semibold text-[#CB333B] flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" />
                  Husband {liveProfile.deceasedPartner === 'husband' ? '(† In Memoriam)' : ''}
                </p>
                <div className="space-y-1.5 text-xs">
                  <p>
                    <span className="text-[#53565A]/65">Nickname:</span>{' '}
                    <strong>{liveProfile.husbandNickname || '—'}</strong>
                  </p>
                  {(liveProfile.husbandFirstName || liveProfile.husbandLastName) && (
                    <p>
                      <span className="text-[#53565A]/65">Full Name:</span>{' '}
                      <strong>
                        {[liveProfile.husbandFirstName, liveProfile.husbandLastName].filter(Boolean).join(' ')}
                      </strong>
                    </p>
                  )}
                  {liveProfile.husbandBirthDate && (
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#00A3AD]" />
                      <span>Birthday: {liveProfile.husbandBirthDate}</span>
                    </p>
                  )}
                  {liveProfile.userProvidedPhone === true && liveProfile.husbandPhone && (
                    <p className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-[#00A3AD]" />
                      <span>{liveProfile.husbandPhone}</span>
                    </p>
                  )}
                  {liveProfile.husbandEmail && (
                    <p className="flex items-center gap-1.5 break-all">
                      <Mail className="h-3.5 w-3.5 text-[#00A3AD] shrink-0" />
                      <span>{liveProfile.husbandEmail}</span>
                    </p>
                  )}
                  {liveProfile.husbandMessengerName && (
                    <p className="flex items-center gap-1.5">
                      <MessageCircle className="h-3.5 w-3.5 text-[#00A3AD]" />
                      <span>Messenger: {liveProfile.husbandMessengerName}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Wife */}
              <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 space-y-2">
                <p className="font-heading text-xs font-semibold text-[#CB333B] flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5" />
                  Wife {liveProfile.deceasedPartner === 'wife' ? '(† In Memoriam)' : ''}
                </p>
                <div className="space-y-1.5 text-xs">
                  <p>
                    <span className="text-[#53565A]/65">Nickname:</span>{' '}
                    <strong>{liveProfile.wifeNickname || '—'}</strong>
                  </p>
                  {(liveProfile.wifeFirstName || liveProfile.wifeLastName) && (
                    <p>
                      <span className="text-[#53565A]/65">Full Name:</span>{' '}
                      <strong>
                        {[liveProfile.wifeFirstName, liveProfile.wifeLastName].filter(Boolean).join(' ')}
                      </strong>
                    </p>
                  )}
                  {liveProfile.wifeBirthDate && (
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#00A3AD]" />
                      <span>Birthday: {liveProfile.wifeBirthDate}</span>
                    </p>
                  )}
                  {liveProfile.userProvidedPhone === true && liveProfile.wifePhone && (
                    <p className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-[#00A3AD]" />
                      <span>{liveProfile.wifePhone}</span>
                    </p>
                  )}
                  {liveProfile.wifeEmail && (
                    <p className="flex items-center gap-1.5 break-all">
                      <Mail className="h-3.5 w-3.5 text-[#00A3AD] shrink-0" />
                      <span>{liveProfile.wifeEmail}</span>
                    </p>
                  )}
                  {liveProfile.wifeMessengerName && (
                    <p className="flex items-center gap-1.5">
                      <MessageCircle className="h-3.5 w-3.5 text-[#00A3AD]" />
                      <span>Messenger: {liveProfile.wifeMessengerName}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-4 space-y-2">
              <p className="font-heading text-xs font-semibold text-[#00A3AD] flex items-center gap-1.5">
                <Church className="h-3.5 w-3.5" />
                Priest / Consecrated Religious Details
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <p>
                  <span className="text-[#53565A]/65">Title &amp; Preferred Name:</span>{' '}
                  <strong>
                    {[liveProfile.religiousTitle, liveProfile.clergyNickname || liveProfile.clergyFirstName]
                      .filter(Boolean)
                      .join(' ') || liveProfile.displayName}
                  </strong>
                </p>
                {(liveProfile.clergyFullName || liveProfile.clergyFirstName || liveProfile.clergyLastName) && (
                  <p>
                    <span className="text-[#53565A]/65">Full Name:</span>{' '}
                    <strong>
                      {liveProfile.clergyFullName ||
                        [liveProfile.clergyFirstName, liveProfile.clergyLastName].filter(Boolean).join(' ')}
                    </strong>
                  </p>
                )}
                {liveProfile.religiousOrder && (
                  <p>
                    <span className="text-[#53565A]/65">Diocese / Congregation:</span>{' '}
                    <strong>{liveProfile.religiousOrder}</strong>
                  </p>
                )}
                {liveProfile.currentAssignment && (
                  <p>
                    <span className="text-[#53565A]/65">Current Assignment:</span>{' '}
                    <strong>{liveProfile.currentAssignment}</strong>
                  </p>
                )}
                {liveProfile.clergyBirthDate && (
                  <p className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#00A3AD]" />
                    <span>Birthday: {liveProfile.clergyBirthDate}</span>
                  </p>
                )}
                {liveProfile.ordinationOrProfessionDate && (
                  <p className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#F0B323]" />
                    <span>Ordination / Profession: {liveProfile.ordinationOrProfessionDate}</span>
                  </p>
                )}
                {liveProfile.userProvidedPhone === true && liveProfile.clergyPhone && (
                  <p className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-[#00A3AD]" />
                    <span>{liveProfile.clergyPhone}</span>
                  </p>
                )}
                {liveProfile.clergyEmail && (
                  <p className="flex items-center gap-1.5 break-all">
                    <Mail className="h-3.5 w-3.5 text-[#00A3AD] shrink-0" />
                    <span>{liveProfile.clergyEmail}</span>
                  </p>
                )}
                {liveProfile.clergyMessengerName && (
                  <p className="flex items-center gap-1.5">
                    <MessageCircle className="h-3.5 w-3.5 text-[#00A3AD]" />
                    <span>Messenger: {liveProfile.clergyMessengerName}</span>
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Parish, Address & Sacramental Milestones */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="flex items-start gap-2">
              <Church className="h-4 w-4 text-[#CB333B] shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] text-[#53565A]/65">Home Parish</p>
                <p className="font-semibold">
                  {liveProfile.homeParish || 'Diocese of Parañaque'}
                  {liveProfile.vicariate ? ` (${liveProfile.vicariate})` : ''}
                </p>
              </div>
            </div>
            {liveProfile.userProvidedAddress === true && liveProfile.homeAddress && (
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-[#00A3AD] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] text-[#53565A]/65">Home Address (Opt-In)</p>
                  <p className="font-medium">{liveProfile.homeAddress}</p>
                </div>
              </div>
            )}
            {isCouple && (liveProfile.churchWeddingDate || liveProfile.civilWeddingDate) && (
              <div className="flex items-start gap-2">
                <Heart className="h-4 w-4 text-[#CB333B] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] text-[#53565A]/65">Wedding Anniversary</p>
                  <p className="font-semibold">
                    {liveProfile.churchWeddingDate || liveProfile.civilWeddingDate}
                  </p>
                </div>
              </div>
            )}
            {loveCircle && (
              <div className="flex items-start gap-2">
                <Sparkles className="h-4 w-4 text-[#F0B323] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] text-[#53565A]/65">Love Circle</p>
                  <EntityTagButton
                    variant="red"
                    showChevron
                    className="mt-0.5"
                    target={{ kind: 'love_circle', loveCircleId: loveCircle.id, name: loveCircle.name }}
                  >
                    {loveCircle.name}
                  </EntityTagButton>
                </div>
              </div>
            )}
          </div>

          {/* Deeper Weekend & Presenting Team History */}
          {(presentedWeekends.length > 0 ||
            liveProfile.deeperWeekendDate ||
            liveProfile.deeperWeekendBatchLabel ||
            canReviseWeekendsServed) && (
            <div className="rounded-xl border border-[#00A3AD]/25 bg-[#00A3AD]/[0.04] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-heading text-xs font-semibold text-[#006b73]">
                  WWME Formation &amp; Presenting Team Journey
                </p>
                {canReviseWeekendsServed && (
                  <button
                    type="button"
                    onClick={() => setRevisingWeekends((v) => !v)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      revisingWeekends
                        ? 'border-[#00A3AD] bg-[#00A3AD] text-white'
                        : 'border-[#00A3AD]/40 bg-white text-[#006b73] hover:border-[#00A3AD] hover:bg-[#00A3AD]/10'
                    }`}
                  >
                    <Edit3 className="h-3 w-3" />
                    {revisingWeekends ? 'Done Revising' : 'Revise Weekends Served'}
                  </button>
                )}
              </div>

              {(liveProfile.deeperWeekendDate || liveProfile.deeperWeekendBatchLabel) && (
                <div className="flex flex-wrap items-center gap-2">
                  <EntityTagButton
                    variant="gold"
                    size="sm"
                    showChevron
                    target={{
                      kind: 'deeper',
                      batchLabel: liveProfile.deeperWeekendBatchLabel || 'National Deeper Weekend',
                      date: liveProfile.deeperWeekendDate,
                      venue: liveProfile.deeperVenue,
                      presenterName: liveProfile.deeperPresentingCouple,
                      participantName: canonicalName,
                    }}
                  >
                    🌟 {liveProfile.deeperWeekendBatchLabel || 'National Deeper Weekend'}
                    {liveProfile.deeperWeekendDate ? ` (${liveProfile.deeperWeekendDate})` : ''}
                  </EntityTagButton>
                </div>
              )}

              {revisingWeekends ? (
                <ProfileWeekendsServedEditor profile={liveProfile} compact />
              ) : presentedWeekends.length > 0 ? (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#53565A]/75">
                    Weekends Served ({presentedWeekends.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {presentedWeekends.map((t) => {
                      const wk = weekends.find((w) => w.id === t.weekendId);
                      const wkLabel = wk ? formatWeekendName(wk.startDate) : t.weekendId;
                      return (
                        <EntityTagButton
                          key={t.id}
                          variant="teal"
                          showChevron
                          icon={<Calendar className="h-3 w-3 shrink-0" />}
                          target={{ kind: 'weekend', weekendId: t.weekendId, label: wkLabel }}
                        >
                          {wkLabel} • {formatTeamRoleLabel(t.roleType)}
                        </EntityTagButton>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-[#53565A]/70">
                  No Weekends served recorded yet. Click <strong>Revise Weekends Served</strong> to add or update assignments.
                </p>
              )}
            </div>
          )}

          {/* AO 2019 Presenting Team Readiness */}
          {(liveProfile.presentingTeamStatus ||
            (liveProfile.qualifiedTalkSets && liveProfile.qualifiedTalkSets.length > 0) ||
            (liveProfile.ao2019UpdatedSets && liveProfile.ao2019UpdatedSets.length > 0)) && (
            <div className="rounded-xl border border-[#F0B323]/45 bg-[#FFFDF7] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-heading text-xs font-semibold text-[#53565A] flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#CB333B]" />
                  AO 2019 Presenting Team Readiness
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {liveProfile.presentingTeamStatus === 'active_dop' && (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                      Active DOP 2026
                    </span>
                  )}
                  {liveProfile.presentingTeamStatus === 'active_bicol' && (
                    <span className="rounded-full bg-[#00A3AD]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#007a82]">
                      Bicol Team
                    </span>
                  )}
                  {liveProfile.presentingTeamStatus === 'pre_team' && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800">
                      Pre-Team in Formation
                    </span>
                  )}
                  {liveProfile.presentingTeamStatus === 'non_active' && (
                    <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
                      Non-Active 2026
                    </span>
                  )}
                  {liveProfile.workshopperStatus && liveProfile.workshopperStatus !== 'none' && (
                    <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-semibold text-sky-800">
                      {liveProfile.workshopperStatus === 'facilitator'
                        ? 'Workshopper Facilitator'
                        : liveProfile.workshopperStatus === 'attended'
                          ? 'Workshopper Certified'
                          : 'Workshopper Invited'}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-[11px]">
                <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2">
                  <p className="text-[10px] text-[#53565A]/60">Qualified Sets</p>
                  <p className="mt-0.5 font-semibold text-[#53565A]">
                    {liveProfile.qualifiedTalkSets?.length
                      ? liveProfile.qualifiedTalkSets
                          .map((s) => s.replace('set_', 'Set '))
                          .join(' · ')
                      : liveProfile.presentingTeamStatus === 'pre_team'
                        ? 'In Formation'
                        : '—'}
                  </p>
                  {liveProfile.writingTalkSet && (
                    <p className="mt-0.5 text-[10px] font-semibold text-[#CB333B]">
                      Writing {liveProfile.writingTalkSet.replace('set_', 'Set ')}
                    </p>
                  )}
                </div>
                <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2">
                  <p className="text-[10px] text-[#53565A]/60">AO 2019 Updated Talks</p>
                  <p className="mt-0.5 font-semibold text-[#53565A]">
                    {liveProfile.ao2019UpdatedSets?.length
                      ? liveProfile.ao2019UpdatedSets
                          .map((s) => s.replace('set_', 'Set '))
                          .join(' · ')
                      : 'Pending update'}
                  </p>
                  {liveProfile.ao2019TeamMeetingUpdated && (
                    <p className="mt-0.5 text-[10px] font-medium text-emerald-700">
                      ✓ Team meeting talk update
                    </p>
                  )}
                </div>
                <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2">
                  <p className="text-[10px] text-[#53565A]/60">Tally &amp; Notes</p>
                  <p className="mt-0.5 font-medium text-[#53565A]">
                    {liveProfile.presentingSetCounts
                      ? `Tally: ${liveProfile.presentingSetCounts}`
                      : liveProfile.presentingRemarks || 'Active AO 2019 roster'}
                  </p>
                  {liveProfile.presentingSetCounts && liveProfile.presentingRemarks && (
                    <p className="mt-0.5 text-[10px] text-[#53565A]/75">
                      {liveProfile.presentingRemarks}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Leadership Mandates */}
          {mandates.length > 0 && (
            <div className="space-y-2">
              <p className="font-heading text-xs font-semibold text-[#53565A]">
                Ecclesial Leadership &amp; Service Mandates
              </p>
              <div className="flex flex-wrap gap-1.5">
                {mandates.map((m) => {
                  const meta = ECCLESIAL_POSITION_META[m.position];
                  const active = isMandateCurrentlyActive(m);
                  const yr = `${m.startDate.slice(0, 4)}–${
                    m.endDate ? m.endDate.slice(0, 4) : 'Now'
                  }`;
                  return (
                    <EntityTagButton
                      key={m.id}
                      variant={active ? 'red' : 'slate'}
                      showChevron
                      onClick={() => openTagPopup({ kind: 'dossier', profileId: profile.id, mandateId: m.id })}
                    >
                      {meta.icon} {active ? 'Active' : 'Past'} {meta.shortLabel} ({yr})
                    </EntityTagButton>
                  );
                })}
                {mandates.some((m) => m.isPioneer) && (
                  <EntityTagButton
                    variant="gold"
                    showChevron
                    target={{ kind: 'dossier', profileId: profile.id }}
                  >
                    🌟 Pioneer
                  </EntityTagButton>
                )}
              </div>
            </div>
          )}

          {/* Sensitive Health / Dietary / Emergency (Authorized Roles & Profile Owner; Masked Otherwise) */}
          {(liveProfile.dietaryRestrictions ||
            liveProfile.medicalMobilityNotes ||
            liveProfile.emergencyContactName) && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-1.5">
              <p className="flex items-center gap-1.5 font-heading text-xs font-semibold text-[#53565A]">
                {canViewSensitiveHealth || profilePerms.canViewSensitive ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-[#00A3AD]" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-[#CB333B]" />
                )}
                Pastoral Care, Dietary &amp; Emergency Info (RA 10173 Protected)
              </p>
              {canViewSensitiveHealth || profilePerms.canViewSensitive ? (
                <>
                  {liveProfile.dietaryRestrictions && (
                    <p>
                      <span className="text-[#53565A]/65">Dietary Notes:</span>{' '}
                      {liveProfile.dietaryRestrictions}
                    </p>
                  )}
                  {liveProfile.medicalMobilityNotes && (
                    <p>
                      <span className="text-[#53565A]/65">Medical / Mobility:</span>{' '}
                      {liveProfile.medicalMobilityNotes}
                    </p>
                  )}
                  {liveProfile.emergencyContactName && (
                    <p>
                      <span className="text-[#53565A]/65">Emergency Contact:</span>{' '}
                      {liveProfile.emergencyContactName}
                      {liveProfile.emergencyContactPhone ? ` (${liveProfile.emergencyContactPhone})` : ''}
                    </p>
                  )}
                </>
              ) : (
                <p className="font-mono text-xs text-slate-500">
                  {MASKED_VALUE} (Visible only to profile owner, Weekend Admin, and ZET)
                </p>
              )}
            </div>
          )}

          {isZET && (
            <div className="rounded-xl border border-[#00A3AD]/25 bg-[#00A3AD]/[0.04] px-3.5 py-2.5 text-[11px] text-[#006b73]">
              <strong>ZET Quick Revision:</strong> Profile updates and Weekends served changes save immediately across the directory and are logged in Change History.
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-[#FAFAF8] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <ChangeHistoryButton entryId={profile.id} entryLabel={canonicalName} />
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDossier(profile);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#CB333B]/30 bg-red-50/60 px-3 py-1.5 text-xs font-semibold text-[#CB333B] hover:bg-[#CB333B] hover:text-white transition-colors"
            >
              <Crown className="h-3.5 w-3.5" />
              {canManageLeadership ? 'Leadership & Mandates' : 'Servant Leadership Profile'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canIssueClaimInvites &&
              !liveProfile.isClaimed &&
              !liveProfile.claimedByUid &&
              onGenerateClaimInvite && (
                <Button
                  size="sm"
                  variant="gold"
                  onClick={() => {
                    onClose();
                    onGenerateClaimInvite(liveProfile);
                  }}
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Generate Claim Link (7-Day)
                </Button>
              )}
            {canEditRoster && (
              <>
                <Button
                  size="sm"
                  variant="teal"
                  onClick={() => {
                    onClose();
                    onEdit(liveProfile);
                  }}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  {isOwner && !isZET ? 'Edit My Profile' : 'Edit Profile'}
                </Button>
                {canDeleteRoster && profile.id !== 'cp-master-zet' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          `Remove ${canonicalName} from the Community Roster? This change saves immediately.`
                        )
                      ) {
                        onDelete(profile);
                        onClose();
                      }
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-red-50/50 px-2.5 py-1.5 text-xs font-semibold text-[#CB333B] hover:bg-[#CB333B] hover:text-white transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                )}
              </>
            )}
            <Button size="sm" variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
