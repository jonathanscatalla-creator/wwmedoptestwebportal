'use client';

import { useState } from 'react';
import {
  Calendar,
  Church,
  Crown,
  Edit3,
  Heart,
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
import { useCommunioStore } from '@/store/useCommunioStore';
import { useTagPopupStore } from '@/store/useTagPopupStore';
import { usePermissions } from '@/hooks/usePermissions';
import { MEMBER_STATUS_LABELS } from '@/lib/profiles-seed';
import {
  ECCLESIAL_POSITION_META,
  isMandateCurrentlyActive,
} from '@/lib/leadership-seed';
import {
  formatProfileDirectoryName,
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
}

export function RosterProfileDetailModal({
  open,
  onClose,
  profile,
  mandates,
  onEdit,
  onOpenDossier,
  onDelete,
}: RosterProfileDetailModalProps) {
  const { isZET, role, canViewSensitiveHealth } = usePermissions();
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const weekends = useCommunioStore((s) => s.weekends);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const openTagPopup = useTagPopupStore((s) => s.openTagPopup);

  if (!open || !profile) return null;

  const originalWeekendMatch = profile.weekendDate
    ? weekends.find(
        (w) =>
          w.startDate === profile.weekendDate ||
          (profile.weekendDate && w.startDate.slice(0, 7) === profile.weekendDate.slice(0, 7)) ||
          formatWeekendName(w.startDate).toLowerCase() ===
            formatWeekendName(profile.weekendDate!).toLowerCase()
      )
    : undefined;

  // Strictly ONLY ZET and Continuity Pillar (Pillar 3: Community) can see the Edit button
  const canEditRoster = isZET || role === 'pillar_community';
  const canManageLeadership = isZET || role === 'pillar_structure';
  const isCouple = profile.entityType === 'couple';
  const canonicalName = formatProfileDirectoryName(profile);

  const presentedWeekends = weekendTeams.filter(
    (t) =>
      t.coupleOrPriestName.toLowerCase() === profile.displayName.toLowerCase() ||
      t.coupleOrPriestName.toLowerCase() === canonicalName.toLowerCase()
  );

  const loveCircle = profile.loveCircleId
    ? loveCircles.find((lc) => lc.id === profile.loveCircleId)
    : null;

  const formatTeamRole = (roleType: string) => {
    switch (roleType) {
      case 'set_1':
        return '1st Set Presenting Couple';
      case 'set_2':
        return '2nd Set Presenting Couple';
      case 'set_3_mentor':
        return '3rd Set Presenting Couple';
      case 'presenting_priest':
        return 'Presenting Priest';
      case 'auxiliary_couple':
        return 'Auxiliary Couple';
      default:
        return roleType;
    }
  };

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
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-white/95 backdrop-blur px-5 py-4">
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
              {profile.maritalStatus === 'widowed' && (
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
              <span>{MEMBER_STATUS_LABELS[profile.memberStatus]}</span>
              {(profile.weekendDate || profile.batchNumber) && (
                <>
                  <span>•</span>
                  <EntityTagButton
                    variant="teal"
                    showChevron
                    icon={<Calendar className="h-3 w-3 shrink-0" />}
                    target={{
                      kind: 'weekend',
                      weekendId: originalWeekendMatch?.id,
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
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile details"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-5 text-xs text-[#53565A]">
          {/* Members-only Profile Photo */}
          <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5">
            <ProfilePhotoControl
              profileId={profile.id}
              displayName={canonicalName}
              photoPath={profile.photoPath}
              canEdit={isZET || claimedProfileId === profile.id}
            />
          </div>
          {/* Bereavement Memorial Ribbon */}
          {profile.maritalStatus === 'widowed' && (
            <div className="rounded-xl border border-[#D8B4FE] bg-[#F3E8FF]/55 px-4 py-3 text-xs text-[#6B21A8]">
              🕊️ Sacramentally united with{' '}
              <strong>
                †
                {profile.deceasedPartner === 'husband'
                  ? `${profile.husbandNickname || profile.husbandFirstName || 'Husband'} ${profile.husbandLastName || ''}`.trim()
                  : `${profile.wifeNickname || profile.wifeFirstName || 'Wife'} ${profile.wifeLastName || ''}`.trim()}
              </strong>
              {profile.dateOfPassing ? ` (Passed to Eternal Life: ${profile.dateOfPassing})` : ''}.
              {profile.memberStatus === 'presenter' ? ' Honored as Presenter Emeritus / In Memoriam.' : ''}
            </div>
          )}

          {/* Personal & Contact Details */}
          {isCouple ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Husband */}
              <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 space-y-2">
                <p className="font-heading text-xs font-semibold text-[#CB333B] flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" />
                  Husband {profile.deceasedPartner === 'husband' ? '(† In Memoriam)' : ''}
                </p>
                <div className="space-y-1.5 text-xs">
                  <p>
                    <span className="text-[#53565A]/65">Nickname:</span>{' '}
                    <strong>{profile.husbandNickname || '—'}</strong>
                  </p>
                  {(profile.husbandFirstName || profile.husbandLastName) && (
                    <p>
                      <span className="text-[#53565A]/65">Full Name:</span>{' '}
                      <strong>
                        {[profile.husbandFirstName, profile.husbandLastName].filter(Boolean).join(' ')}
                      </strong>
                    </p>
                  )}
                  {profile.husbandBirthDate && (
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#00A3AD]" />
                      <span>Birthday: {profile.husbandBirthDate}</span>
                    </p>
                  )}
                  {profile.husbandPhone && (
                    <p className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-[#00A3AD]" />
                      <span>{profile.husbandPhone}</span>
                    </p>
                  )}
                  {profile.husbandEmail && (
                    <p className="flex items-center gap-1.5 break-all">
                      <Mail className="h-3.5 w-3.5 text-[#00A3AD] shrink-0" />
                      <span>{profile.husbandEmail}</span>
                    </p>
                  )}
                  {profile.husbandMessengerName && (
                    <p className="flex items-center gap-1.5">
                      <MessageCircle className="h-3.5 w-3.5 text-[#00A3AD]" />
                      <span>Messenger: {profile.husbandMessengerName}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Wife */}
              <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 space-y-2">
                <p className="font-heading text-xs font-semibold text-[#CB333B] flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5" />
                  Wife {profile.deceasedPartner === 'wife' ? '(† In Memoriam)' : ''}
                </p>
                <div className="space-y-1.5 text-xs">
                  <p>
                    <span className="text-[#53565A]/65">Nickname:</span>{' '}
                    <strong>{profile.wifeNickname || '—'}</strong>
                  </p>
                  {(profile.wifeFirstName || profile.wifeLastName) && (
                    <p>
                      <span className="text-[#53565A]/65">Full Name:</span>{' '}
                      <strong>
                        {[profile.wifeFirstName, profile.wifeLastName].filter(Boolean).join(' ')}
                      </strong>
                    </p>
                  )}
                  {profile.wifeBirthDate && (
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#00A3AD]" />
                      <span>Birthday: {profile.wifeBirthDate}</span>
                    </p>
                  )}
                  {profile.wifePhone && (
                    <p className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-[#00A3AD]" />
                      <span>{profile.wifePhone}</span>
                    </p>
                  )}
                  {profile.wifeEmail && (
                    <p className="flex items-center gap-1.5 break-all">
                      <Mail className="h-3.5 w-3.5 text-[#00A3AD] shrink-0" />
                      <span>{profile.wifeEmail}</span>
                    </p>
                  )}
                  {profile.wifeMessengerName && (
                    <p className="flex items-center gap-1.5">
                      <MessageCircle className="h-3.5 w-3.5 text-[#00A3AD]" />
                      <span>Messenger: {profile.wifeMessengerName}</span>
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
                    {[profile.religiousTitle, profile.clergyNickname || profile.clergyFirstName]
                      .filter(Boolean)
                      .join(' ') || profile.displayName}
                  </strong>
                </p>
                {(profile.clergyFullName || profile.clergyFirstName || profile.clergyLastName) && (
                  <p>
                    <span className="text-[#53565A]/65">Full Name:</span>{' '}
                    <strong>
                      {profile.clergyFullName ||
                        [profile.clergyFirstName, profile.clergyLastName].filter(Boolean).join(' ')}
                    </strong>
                  </p>
                )}
                {profile.religiousOrder && (
                  <p>
                    <span className="text-[#53565A]/65">Diocese / Congregation:</span>{' '}
                    <strong>{profile.religiousOrder}</strong>
                  </p>
                )}
                {profile.currentAssignment && (
                  <p>
                    <span className="text-[#53565A]/65">Current Assignment:</span>{' '}
                    <strong>{profile.currentAssignment}</strong>
                  </p>
                )}
                {profile.clergyBirthDate && (
                  <p className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#00A3AD]" />
                    <span>Birthday: {profile.clergyBirthDate}</span>
                  </p>
                )}
                {profile.ordinationOrProfessionDate && (
                  <p className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#F0B323]" />
                    <span>Ordination / Profession: {profile.ordinationOrProfessionDate}</span>
                  </p>
                )}
                {profile.clergyPhone && (
                  <p className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-[#00A3AD]" />
                    <span>{profile.clergyPhone}</span>
                  </p>
                )}
                {profile.clergyEmail && (
                  <p className="flex items-center gap-1.5 break-all">
                    <Mail className="h-3.5 w-3.5 text-[#00A3AD] shrink-0" />
                    <span>{profile.clergyEmail}</span>
                  </p>
                )}
                {profile.clergyMessengerName && (
                  <p className="flex items-center gap-1.5">
                    <MessageCircle className="h-3.5 w-3.5 text-[#00A3AD]" />
                    <span>Messenger: {profile.clergyMessengerName}</span>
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
                  {profile.homeParish || 'Diocese of Parañaque'}
                  {profile.vicariate ? ` (${profile.vicariate})` : ''}
                </p>
              </div>
            </div>
            {profile.homeAddress && (
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-[#00A3AD] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] text-[#53565A]/65">Home Address</p>
                  <p className="font-medium">{profile.homeAddress}</p>
                </div>
              </div>
            )}
            {isCouple && (profile.churchWeddingDate || profile.civilWeddingDate) && (
              <div className="flex items-start gap-2">
                <Heart className="h-4 w-4 text-[#CB333B] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] text-[#53565A]/65">Wedding Anniversary</p>
                  <p className="font-semibold">
                    {profile.churchWeddingDate || profile.civilWeddingDate}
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
          {(presentedWeekends.length > 0 || profile.deeperWeekendDate || profile.deeperWeekendBatchLabel) && (
            <div className="rounded-xl border border-[#00A3AD]/25 bg-[#00A3AD]/[0.04] p-3.5 space-y-2.5">
              <p className="font-heading text-xs font-semibold text-[#006b73]">
                WWME Formation &amp; Presenting Team Journey
              </p>
              {(profile.deeperWeekendDate || profile.deeperWeekendBatchLabel) && (
                <div className="flex flex-wrap items-center gap-2">
                  <EntityTagButton
                    variant="gold"
                    size="sm"
                    showChevron
                    target={{
                      kind: 'deeper',
                      batchLabel: profile.deeperWeekendBatchLabel || 'National Deeper Weekend',
                      date: profile.deeperWeekendDate,
                      venue: profile.deeperVenue,
                      presenterName: profile.deeperPresentingCouple,
                      participantName: canonicalName,
                    }}
                  >
                    🌟 {profile.deeperWeekendBatchLabel || 'National Deeper Weekend'}
                    {profile.deeperWeekendDate ? ` (${profile.deeperWeekendDate})` : ''}
                  </EntityTagButton>
                </div>
              )}
              {presentedWeekends.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#53565A]/75">
                    Weekends Served as Presenting Team ({presentedWeekends.length})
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
                          {wkLabel} • {formatTeamRole(t.roleType)}
                        </EntityTagButton>
                      );
                    })}
                  </div>
                </div>
              )}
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

          {/* Sensitive Health / Dietary / Emergency (Authorized Roles Only) */}
          {(canViewSensitiveHealth || canEditRoster) &&
            (profile.dietaryRestrictions ||
              profile.medicalMobilityNotes ||
              profile.emergencyContactName) && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-1.5">
                <p className="flex items-center gap-1.5 font-heading text-xs font-semibold text-[#53565A]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#00A3AD]" />
                  Pastoral Care, Dietary &amp; Emergency Info (RA 10173 Restricted)
                </p>
                {profile.dietaryRestrictions && (
                  <p>
                    <span className="text-[#53565A]/65">Dietary Notes:</span>{' '}
                    {profile.dietaryRestrictions}
                  </p>
                )}
                {profile.medicalMobilityNotes && (
                  <p>
                    <span className="text-[#53565A]/65">Medical / Mobility:</span>{' '}
                    {profile.medicalMobilityNotes}
                  </p>
                )}
                {profile.emergencyContactName && (
                  <p>
                    <span className="text-[#53565A]/65">Emergency Contact:</span>{' '}
                    {profile.emergencyContactName}
                    {profile.emergencyContactPhone ? ` (${profile.emergencyContactPhone})` : ''}
                  </p>
                )}
              </div>
            )}

          {isZET && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-[11px] text-amber-950">
              <strong>Stewardship Note:</strong> As ZET, any edits you submit to this profile will be routed to the{' '}
              <strong>Continuity Pillar (Pillar 3: Community)</strong> for approval before going live.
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
            {canEditRoster && (
              <>
                <Button
                  size="sm"
                  variant="teal"
                  onClick={() => {
                    onClose();
                    onEdit(profile);
                  }}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </Button>
                {profile.id !== 'cp-master-zet' && (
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
