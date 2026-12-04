'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Church, Heart, Plus, X } from 'lucide-react';
import { Button, Input } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { PhoneInputWithCountryCode } from '@/components/ui/PhoneInputWithCountryCode';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import {
  formatCoupleDisplayName,
  formatClergyDisplayName,
  formatWeekendName,
} from '@/lib/utils';
import type {
  CommunityProfile,
  MemberStatus,
  ProfileEntityType,
  TeamRoleType,
} from '@/types/communio';

interface RosterMemberModalProps {
  open: boolean;
  onClose: () => void;
  editingProfile?: CommunityProfile | null;
  onSubmittedForApproval?: (message: string) => void;
}

export function RosterMemberModal({
  open,
  onClose,
  editingProfile,
  onSubmittedForApproval,
}: RosterMemberModalProps) {
  const { isZET, role, profile: currentUserProfile } = usePermissions();
  const addCommunityProfile = useCommunioStore((s) => s.addCommunityProfile);
  const updateCommunityProfile = useCommunioStore((s) => s.updateCommunityProfile);
  const submitPillarProposal = useCommunioStore((s) => s.submitPillarProposal);
  const weekends = useCommunioStore((s) => s.weekends);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const updateTeamAssignment = useCommunioStore((s) => s.updateTeamAssignment);

  const [tagWeekendId, setTagWeekendId] = useState('');
  const [tagRoleType, setTagRoleType] = useState<TeamRoleType>('set_1');

  const [entityType, setEntityType] = useState<ProfileEntityType>('couple');
  const [husbandNickname, setHusbandNickname] = useState('');
  const [husbandFirstName, setHusbandFirstName] = useState('');
  const [husbandLastName, setHusbandLastName] = useState('');
  const [husbandPhone, setHusbandPhone] = useState('');
  const [husbandEmail, setHusbandEmail] = useState('');
  const [husbandMessengerName, setHusbandMessengerName] = useState('');

  const [wifeNickname, setWifeNickname] = useState('');
  const [wifeFirstName, setWifeFirstName] = useState('');
  const [wifeLastName, setWifeLastName] = useState('');
  const [wifePhone, setWifePhone] = useState('');
  const [wifeEmail, setWifeEmail] = useState('');
  const [wifeMessengerName, setWifeMessengerName] = useState('');
  const [churchWeddingDate, setChurchWeddingDate] = useState('');

  const [religiousTitle, setReligiousTitle] = useState('Fr.');
  const [clergyNickname, setClergyNickname] = useState('');
  const [clergyFirstName, setClergyFirstName] = useState('');
  const [clergyLastName, setClergyLastName] = useState('');
  const [religiousOrder, setReligiousOrder] = useState('Diocese of Parañaque');
  const [clergyPhone, setClergyPhone] = useState('');
  const [clergyEmail, setClergyEmail] = useState('');
  const [clergyMessengerName, setClergyMessengerName] = useState('');

  const [homeParish, setHomeParish] = useState('Diocese of Parañaque');
  const [homeAddress, setHomeAddress] = useState('');
  const [weekendDate, setWeekendDate] = useState('');
  const [deeperWeekendDate, setDeeperWeekendDate] = useState('');
  const [deeperWeekendBatchLabel, setDeeperWeekendBatchLabel] = useState('');
  const [deeperVenue, setDeeperVenue] = useState('');
  const [memberStatus, setMemberStatus] = useState<MemberStatus>('encountered');

  useEffect(() => {
    if (!open) return;
    if (editingProfile) {
      setEntityType(editingProfile.entityType);
      setHusbandNickname(editingProfile.husbandNickname ?? '');
      setHusbandFirstName(editingProfile.husbandFirstName ?? '');
      setHusbandLastName(editingProfile.husbandLastName ?? '');
      setHusbandPhone(editingProfile.husbandPhone ?? '');
      setHusbandEmail(editingProfile.husbandEmail ?? '');
      setHusbandMessengerName(editingProfile.husbandMessengerName ?? '');
      setWifeNickname(editingProfile.wifeNickname ?? '');
      setWifeFirstName(editingProfile.wifeFirstName ?? '');
      setWifeLastName(editingProfile.wifeLastName ?? '');
      setWifePhone(editingProfile.wifePhone ?? '');
      setWifeEmail(editingProfile.wifeEmail ?? '');
      setWifeMessengerName(editingProfile.wifeMessengerName ?? '');
      setChurchWeddingDate(editingProfile.churchWeddingDate ?? '');
      setReligiousTitle(editingProfile.religiousTitle ?? 'Fr.');
      setClergyNickname(editingProfile.clergyNickname ?? '');
      setClergyFirstName(editingProfile.clergyFirstName ?? '');
      setClergyLastName(editingProfile.clergyLastName ?? '');
      setReligiousOrder(editingProfile.religiousOrder ?? 'Diocese of Parañaque');
      setClergyPhone(editingProfile.clergyPhone ?? '');
      setClergyEmail(editingProfile.clergyEmail ?? '');
      setClergyMessengerName(editingProfile.clergyMessengerName ?? '');
      setHomeParish(editingProfile.homeParish || 'Diocese of Parañaque');
      setHomeAddress(editingProfile.homeAddress ?? '');
      setWeekendDate(editingProfile.weekendDate ?? '');
      setDeeperWeekendDate(editingProfile.deeperWeekendDate ?? '');
      setDeeperWeekendBatchLabel(editingProfile.deeperWeekendBatchLabel ?? '');
      setDeeperVenue(editingProfile.deeperVenue ?? '');
      setMemberStatus(editingProfile.memberStatus);
    } else {
      setEntityType('couple');
      setHusbandNickname('');
      setHusbandFirstName('');
      setHusbandLastName('');
      setHusbandPhone('');
      setHusbandEmail('');
      setHusbandMessengerName('');
      setWifeNickname('');
      setWifeFirstName('');
      setWifeLastName('');
      setWifePhone('');
      setWifeEmail('');
      setWifeMessengerName('');
      setChurchWeddingDate('');
      setReligiousTitle('Fr.');
      setClergyNickname('');
      setClergyFirstName('');
      setClergyLastName('');
      setReligiousOrder('Diocese of Parañaque');
      setClergyPhone('');
      setClergyEmail('');
      setClergyMessengerName('');
      setHomeParish('Diocese of Parañaque');
      setHomeAddress('');
      setWeekendDate('');
      setDeeperWeekendDate('');
      setDeeperWeekendBatchLabel('');
      setDeeperVenue('');
      setMemberStatus('encountered');
    }
  }, [open, editingProfile]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (entityType === 'couple') {
      if (!husbandNickname.trim() || !wifeNickname.trim()) return;
      const displayName = formatCoupleDisplayName({
        husbandNickname: husbandNickname.trim(),
        wifeNickname: wifeNickname.trim(),
        husbandLastName: husbandLastName.trim() || undefined,
        wifeLastName: wifeLastName.trim() || undefined,
      });
      const payload = {
        entityType: 'couple' as const,
        displayName,
        husbandNickname: husbandNickname.trim(),
        husbandFirstName: husbandFirstName.trim() || undefined,
        husbandLastName: husbandLastName.trim() || undefined,
        husbandPhone: husbandPhone.trim() || undefined,
        husbandEmail: husbandEmail.trim() || undefined,
        husbandMessengerName: husbandMessengerName.trim() || undefined,
        wifeNickname: wifeNickname.trim(),
        wifeFirstName: wifeFirstName.trim() || undefined,
        wifeLastName: wifeLastName.trim() || undefined,
        wifePhone: wifePhone.trim() || undefined,
        wifeEmail: wifeEmail.trim() || undefined,
        wifeMessengerName: wifeMessengerName.trim() || undefined,
        churchWeddingDate: churchWeddingDate.trim() || undefined,
        homeParish: homeParish.trim() || 'Diocese of Parañaque',
        homeAddress: homeAddress.trim() || undefined,
        weekendDate: weekendDate.trim() || undefined,
        deeperWeekendDate: deeperWeekendDate.trim() || undefined,
        deeperWeekendBatchLabel: deeperWeekendBatchLabel.trim() || undefined,
        deeperVenue: deeperVenue.trim() || undefined,
        preTeamStatus: deeperWeekendDate.trim()
          ? editingProfile?.preTeamStatus ?? ('deeper_completed' as const)
          : editingProfile?.preTeamStatus,
        memberStatus,
      };
      if (editingProfile) {
        if (isZET) {
          submitPillarProposal({
            module: 'community',
            pillarRole: role,
            submittedByName: `${currentUserProfile.coupleNickname} (ZET)`,
            kind: 'revision',
            title: `ZET Roster Edit: ${editingProfile.displayName}`,
            targetRecordLabel: editingProfile.displayName,
            targetProfileId: editingProfile.id,
            proposedProfilePatch: payload,
            approverRole: 'pillar_community',
            details: `ZET proposed roster updates for ${displayName} (Parish: ${payload.homeParish}, Status: ${memberStatus}, Deeper Weekend: ${payload.deeperWeekendDate || 'unchanged'}, Mobile: ${payload.husbandPhone || payload.wifePhone || 'unchanged'}). Requires Continuity Pillar (Pillar 3: Community) approval before going live.`,
          });
          onSubmittedForApproval?.(
            `Your ZET edits to ${editingProfile.displayName} have been sent to the Continuity Pillar (Pillar 3: Community) for approval before going live.`
          );
        } else {
          updateCommunityProfile(editingProfile.id, payload);
        }
      } else {
        addCommunityProfile({
          ...payload,
          approvalStatus: 'approved',
          isClaimed: false,
          consentGiven: true,
          directoryOptIn: true,
          mediaOptIn: true,
        });
      }
    } else {
      if (!clergyNickname.trim() && !clergyFirstName.trim()) return;
      const displayName = formatClergyDisplayName({
        religiousTitle: religiousTitle.trim() || 'Fr.',
        clergyFirstName: clergyNickname.trim() || clergyFirstName.trim() || undefined,
        clergyLastName: clergyLastName.trim() || undefined,
        fallback: clergyNickname.trim() || clergyFirstName.trim(),
      });
      const payload = {
        entityType: 'clergy_religious' as const,
        displayName,
        religiousTitle: religiousTitle.trim() || 'Fr.',
        religiousOrder: religiousOrder.trim() || 'Diocese of Parañaque',
        clergyNickname: clergyNickname.trim() || clergyFirstName.trim(),
        clergyFirstName: clergyFirstName.trim() || undefined,
        clergyLastName: clergyLastName.trim() || undefined,
        clergyFullName: [clergyFirstName.trim(), clergyLastName.trim()].filter(Boolean).join(' ') || clergyNickname.trim(),
        clergyPhone: clergyPhone.trim() || undefined,
        clergyEmail: clergyEmail.trim() || undefined,
        clergyMessengerName: clergyMessengerName.trim() || undefined,
        homeParish: homeParish.trim() || 'Diocese of Parañaque',
        currentAssignment: homeParish.trim() || 'Diocese of Parañaque',
        homeAddress: homeAddress.trim() || undefined,
        weekendDate: weekendDate.trim() || undefined,
        deeperWeekendDate: deeperWeekendDate.trim() || undefined,
        deeperWeekendBatchLabel: deeperWeekendBatchLabel.trim() || undefined,
        deeperVenue: deeperVenue.trim() || undefined,
        preTeamStatus: deeperWeekendDate.trim()
          ? editingProfile?.preTeamStatus ?? ('deeper_completed' as const)
          : editingProfile?.preTeamStatus,
        memberStatus,
      };
      if (editingProfile) {
        if (isZET) {
          submitPillarProposal({
            module: 'community',
            pillarRole: role,
            submittedByName: `${currentUserProfile.coupleNickname} (ZET)`,
            kind: 'revision',
            title: `ZET Roster Edit: ${editingProfile.displayName}`,
            targetRecordLabel: editingProfile.displayName,
            targetProfileId: editingProfile.id,
            proposedProfilePatch: payload,
            approverRole: 'pillar_community',
            details: `ZET proposed roster updates for ${displayName} (Parish: ${payload.homeParish}, Status: ${memberStatus}, Deeper Weekend: ${payload.deeperWeekendDate || 'unchanged'}, Mobile: ${payload.clergyPhone || 'unchanged'}). Requires Continuity Pillar (Pillar 3: Community) approval before going live.`,
          });
          onSubmittedForApproval?.(
            `Your ZET edits to ${editingProfile.displayName} have been sent to the Continuity Pillar (Pillar 3: Community) for approval before going live.`
          );
        } else {
          updateCommunityProfile(editingProfile.id, payload);
        }
      } else {
        addCommunityProfile({
          ...payload,
          approvalStatus: 'approved',
          isClaimed: false,
          consentGiven: true,
          directoryOptIn: true,
          mediaOptIn: true,
        });
      }
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-white flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="font-heading text-sm font-semibold text-[#53565A]">
              {editingProfile ? `Edit ${editingProfile.displayName}` : 'Add Member to Community Roster'}
            </h3>
            <p className="text-[11px] text-slate-500">
              {editingProfile && isZET
                ? 'ZET edits are sent to the Continuity Pillar (Pillar 3: Community) for approval before going live.'
                : 'Changes save immediately and sync to the WWME DOP Master Directory.'}
            </p>
          </div>
          <button aria-label="Close"
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5 text-xs">
          {!editingProfile && (
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setEntityType('couple')}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold ${
                  entityType === 'couple' ? 'bg-[#CB333B] text-white' : 'text-[#53565A]'
                }`}
              >
                <Heart className="h-3.5 w-3.5" />
                Married Couple
              </button>
              <button
                type="button"
                onClick={() => setEntityType('clergy_religious')}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold ${
                  entityType === 'clergy_religious' ? 'bg-[#00A3AD] text-white' : 'text-[#53565A]'
                }`}
              >
                <Church className="h-3.5 w-3.5" />
                Priest / Religious
              </button>
            </div>
          )}

          {entityType === 'couple' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2 rounded-xl border border-slate-200 bg-[#FAFAF8] p-3">
                <p className="font-semibold text-[#53565A]">Husband</p>
                <Input
                  required
                  value={husbandNickname}
                  onChange={(e) => setHusbandNickname(e.target.value)}
                  placeholder="Nickname * (e.g., Dado)"
                />
                <Input
                  value={husbandFirstName}
                  onChange={(e) => setHusbandFirstName(e.target.value)}
                  placeholder="Given Name (optional)"
                />
                <Input
                  value={husbandLastName}
                  onChange={(e) => setHusbandLastName(e.target.value)}
                  placeholder="Surname (optional)"
                />
                <PhoneInputWithCountryCode
                  ariaLabel="Husband mobile number"
                  value={husbandPhone}
                  onChange={setHusbandPhone}
                  placeholder="Mobile Number (optional)"
                />
                <Input
                  type="email"
                  value={husbandEmail}
                  onChange={(e) => setHusbandEmail(e.target.value)}
                  placeholder="Email (optional)"
                />
                <Input
                  value={husbandMessengerName}
                  onChange={(e) => setHusbandMessengerName(e.target.value)}
                  placeholder="FB Messenger Name (optional)"
                />
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 bg-[#FAFAF8] p-3">
                <p className="font-semibold text-[#53565A]">Wife</p>
                <Input
                  required
                  value={wifeNickname}
                  onChange={(e) => setWifeNickname(e.target.value)}
                  placeholder="Nickname * (e.g., Cory)"
                />
                <Input
                  value={wifeFirstName}
                  onChange={(e) => setWifeFirstName(e.target.value)}
                  placeholder="Given Name (optional)"
                />
                <Input
                  value={wifeLastName}
                  onChange={(e) => setWifeLastName(e.target.value)}
                  placeholder="Surname (optional)"
                />
                <PhoneInputWithCountryCode
                  ariaLabel="Wife mobile number"
                  value={wifePhone}
                  onChange={setWifePhone}
                  placeholder="Mobile Number (optional)"
                />
                <Input
                  type="email"
                  value={wifeEmail}
                  onChange={(e) => setWifeEmail(e.target.value)}
                  placeholder="Email (optional)"
                />
                <Input
                  value={wifeMessengerName}
                  onChange={(e) => setWifeMessengerName(e.target.value)}
                  placeholder="FB Messenger Name (optional)"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-[#FAFAF8] p-3">
              <Input
                value={religiousTitle}
                onChange={(e) => setReligiousTitle(e.target.value)}
                placeholder="Title (Fr., Msgr., Bishop, Sr., Br.)"
              />
              <Input
                required
                value={clergyNickname}
                onChange={(e) => setClergyNickname(e.target.value)}
                placeholder="Preferred Name / Nickname *"
              />
              <Input
                value={clergyFirstName}
                onChange={(e) => setClergyFirstName(e.target.value)}
                placeholder="Given Name (optional)"
              />
              <Input
                value={clergyLastName}
                onChange={(e) => setClergyLastName(e.target.value)}
                placeholder="Surname (optional)"
              />
              <Input
                value={religiousOrder}
                onChange={(e) => setReligiousOrder(e.target.value)}
                placeholder="Diocese / Congregation"
              />
              <PhoneInputWithCountryCode
                ariaLabel="Clergy mobile number"
                value={clergyPhone}
                onChange={setClergyPhone}
                placeholder="Mobile Number (optional)"
              />
              <Input
                type="email"
                value={clergyEmail}
                onChange={(e) => setClergyEmail(e.target.value)}
                placeholder="Email (optional)"
              />
              <Input
                value={clergyMessengerName}
                onChange={(e) => setClergyMessengerName(e.target.value)}
                placeholder="FB Messenger Name (optional)"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Home Parish / Assignment</label>
              <Input
                value={homeParish}
                onChange={(e) => setHomeParish(e.target.value)}
                placeholder="Diocese of Parañaque"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Original Weekend Date</label>
              <Input
                value={weekendDate}
                onChange={(e) => setWeekendDate(e.target.value)}
                placeholder="e.g., 2026-08-29 or Mar 2019"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Address / City</label>
              <Input
                value={homeAddress}
                onChange={(e) => setHomeAddress(e.target.value)}
                placeholder="City / Address (optional)"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Member Status</label>
              <select
                value={memberStatus}
                onChange={(e) => setMemberStatus(e.target.value as MemberStatus)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="encountered">Encountered</option>
                <option value="active">Active Community</option>
                <option value="presenter">Presenting Team</option>
                <option value="candidate">Candidate</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          {entityType === 'couple' && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Wedding Anniversary (optional)
              </label>
              <Input
                value={churchWeddingDate}
                onChange={(e) => setChurchWeddingDate(e.target.value)}
                placeholder="e.g., 1998-04-28 or April 28"
              />
            </div>
          )}

          {/* National Deeper Weekend Attended */}
          <div className="rounded-xl border border-[#F0B323]/45 bg-[#FFFDF5] p-3.5 space-y-2.5">
            <div>
              <p className="font-semibold text-[#53565A] text-xs">
                National Deeper Weekend Attended (optional)
              </p>
              <p className="text-[11px] text-slate-500">
                Record the date (and optional batch/venue) when this{' '}
                {entityType === 'couple' ? 'couple' : 'priest/religious'} attended the National Deeper Weekend.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Deeper Weekend Date
                </label>
                <Input
                  value={deeperWeekendDate}
                  onChange={(e) => setDeeperWeekendDate(e.target.value)}
                  placeholder="e.g., 2025-11-14 or Nov 2025"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Batch Label (optional)
                </label>
                <Input
                  value={deeperWeekendBatchLabel}
                  onChange={(e) => setDeeperWeekendBatchLabel(e.target.value)}
                  placeholder="e.g., National Deeper Batch 48"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Retreat Venue (optional)
                </label>
                <Input
                  value={deeperVenue}
                  onChange={(e) => setDeeperVenue(e.target.value)}
                  placeholder="e.g., Maryridge, Tagaytay"
                />
              </div>
            </div>
          </div>

          {/* Presenting Team Weekend Tagging (Bidirectionally syncs with Weekend records) */}
          {editingProfile && (
            <div className="rounded-xl border border-[#00A3AD]/30 bg-[#00A3AD]/[0.04] p-3.5 space-y-2.5">
              <div>
                <p className="font-semibold text-[#53565A] text-xs">
                  Weekends Served as Presenting Team (Synced with Weekend Records)
                </p>
                <p className="text-[11px] text-slate-500">
                  Tagging a Weekend here immediately reflects this{' '}
                  {entityType === 'couple' ? 'couple' : 'priest/religious'} on that Weekend&apos;s Presenting Team &amp; Roster.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {weekendTeams
                  .filter(
                    (t) =>
                      t.coupleOrPriestName.toLowerCase() ===
                      editingProfile.displayName.toLowerCase()
                  )
                  .map((t) => {
                    const wk = weekends.find((w) => w.id === t.weekendId);
                    const wkLabel = wk ? formatWeekendName(wk.startDate) : t.weekendId;
                    const roleLabel =
                      t.roleType === 'set_1'
                        ? '1st Set'
                        : t.roleType === 'set_2'
                        ? '2nd Set'
                        : t.roleType === 'set_3_mentor'
                        ? '3rd Set Mentor'
                        : t.roleType === 'presenting_priest'
                        ? 'Presenting Priest'
                        : t.roleType;
                    return (
                      <span
                        key={t.id}
                        className="inline-flex items-center gap-1 rounded-full border border-[#00A3AD]/40 bg-white pr-2 pl-0.5 py-0.5 text-[11px] font-semibold text-[#006b73]"
                      >
                        <EntityTagButton
                          size="xs"
                          variant="teal"
                          target={{ kind: 'weekend', weekendId: t.weekendId }}
                        >
                          {wkLabel} ({roleLabel})
                        </EntityTagButton>
                        <button aria-label="Remove Weekend tag"
                          type="button"
                          onClick={() => updateTeamAssignment(t.weekendId, t.roleType, '', '')}
                          className="ml-0.5 text-slate-400 hover:text-[#CB333B]"
                          title="Remove from this Weekend's Presenting Team"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    );
                  })}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <select
                  value={tagWeekendId}
                  onChange={(e) => setTagWeekendId(e.target.value)}
                  className="sm:col-span-5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="">Select Weekend to tag...</option>
                  {[...weekends]
                    .sort((a, b) => b.startDate.localeCompare(a.startDate))
                    .map((w) => (
                      <option key={w.id} value={w.id}>
                        {formatWeekendName(w.startDate)} — {w.venueName}
                      </option>
                    ))}
                </select>
                <select
                  value={entityType === 'clergy_religious' ? 'presenting_priest' : tagRoleType}
                  onChange={(e) => setTagRoleType(e.target.value as TeamRoleType)}
                  disabled={entityType === 'clergy_religious'}
                  className="sm:col-span-4 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  {entityType === 'clergy_religious' ? (
                    <option value="presenting_priest">Presenting Priest</option>
                  ) : (
                    <>
                      <option value="set_1">1st Set Presenting Couple</option>
                      <option value="set_2">2nd Set Presenting Couple</option>
                      <option value="set_3_mentor">3rd Set Couple (Mentor)</option>
                      <option value="coordinators">Coordinating Couple</option>
                    </>
                  )}
                </select>
                <button
                  type="button"
                  disabled={!tagWeekendId}
                  onClick={() => {
                    if (!tagWeekendId) return;
                    const role: TeamRoleType =
                      entityType === 'clergy_religious' ? 'presenting_priest' : tagRoleType;
                    const phone =
                      entityType === 'clergy_religious'
                        ? clergyPhone
                        : husbandPhone || wifePhone;
                    updateTeamAssignment(tagWeekendId, role, editingProfile.displayName, phone);
                    setMemberStatus('presenter');
                    setTagWeekendId('');
                  }}
                  className="sm:col-span-3 inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#00A3AD] hover:bg-[#00868f] disabled:opacity-45 px-2.5 py-1.5 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tag Weekend
                </button>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {editingProfile ? 'Save Changes' : 'Add to Roster'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
