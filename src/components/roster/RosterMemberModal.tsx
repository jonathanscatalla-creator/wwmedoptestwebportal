'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, Church, Heart, X } from 'lucide-react';
import { Button, Input } from '@/components/ui/primitives';
import { PhoneInputWithCountryCode } from '@/components/ui/PhoneInputWithCountryCode';
import { ProfileWeekendsServedEditor } from '@/components/profiles/ProfileWeekendsServedEditor';
import { useCommunioStore } from '@/store/useCommunioStore';
import {
  formatCoupleDisplayName,
  formatCoupleName,
  formatClergyDisplayName,
} from '@/lib/utils';
import type {
  CommunityProfile,
  MemberStatus,
  ProfileEntityType,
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
  const addCommunityProfile = useCommunioStore((s) => s.addCommunityProfile);
  const updateCommunityProfile = useCommunioStore((s) => s.updateCommunityProfile);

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

  const [prevOpen, setPrevOpen] = useState(false);
  const [prevEditingProfile, setPrevEditingProfile] = useState(editingProfile);
  if (open !== prevOpen || editingProfile !== prevEditingProfile) {
    setPrevOpen(open);
    setPrevEditingProfile(editingProfile);
    if (open) {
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
    }
  }

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nowIso = new Date().toISOString();
    if (entityType === 'couple') {
      if (!husbandNickname.trim() || !wifeNickname.trim()) return;
      const displayName = formatCoupleDisplayName({
        husbandNickname: husbandNickname.trim(),
        wifeNickname: wifeNickname.trim(),
        husbandLastName: husbandLastName.trim() || undefined,
        wifeLastName: wifeLastName.trim() || undefined,
      });
      const hasPhone = Boolean(husbandPhone.trim() || wifePhone.trim());
      const hasAddress = Boolean(homeAddress.trim());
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
        userProvidedPhone: hasPhone,
        userProvidedAddress: hasAddress,
        phoneConsentTimestamp: hasPhone
          ? editingProfile?.phoneConsentTimestamp ?? nowIso
          : undefined,
        addressConsentTimestamp: hasAddress
          ? editingProfile?.addressConsentTimestamp ?? nowIso
          : undefined,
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
        updateCommunityProfile(editingProfile.id, payload);
        onSubmittedForApproval?.(
          `Saved changes to ${displayName} — synced across the Community Roster, linked Weekends, and Change History.`
        );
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
      const hasPhone = Boolean(clergyPhone.trim());
      const hasAddress = Boolean(homeAddress.trim());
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
        userProvidedPhone: hasPhone,
        userProvidedAddress: hasAddress,
        phoneConsentTimestamp: hasPhone
          ? editingProfile?.phoneConsentTimestamp ?? nowIso
          : undefined,
        addressConsentTimestamp: hasAddress
          ? editingProfile?.addressConsentTimestamp ?? nowIso
          : undefined,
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
        updateCommunityProfile(editingProfile.id, payload);
        onSubmittedForApproval?.(
          `Saved changes to ${displayName} — synced across the Community Roster, linked Weekends, and Change History.`
        );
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
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex w-[calc(100vw-1.5rem)] max-w-lg sm:max-w-xl max-h-[90svh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 bg-white flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="min-w-0">
            <h3 className="font-heading text-sm font-medium lowercase text-[#1A1C1E] break-words">
              {editingProfile ? `edit ${formatCoupleName(editingProfile.displayName)}` : 'add member to community roster'}
            </h3>
            <p className="text-[11px] text-[#53565A]">
              Changes save immediately and sync across the WWME DOP Directory, linked Weekends, and Change History.
            </p>
          </div>
          <button
            aria-label="Close"
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-[#CB333B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 min-w-0 overflow-y-auto overflow-x-clip space-y-4 p-4 sm:p-5 text-xs safe-pb">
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
                  placeholder="Mobile (Optional — Opt-In Only)"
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
                  placeholder="Mobile (Optional — Opt-In Only)"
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
                placeholder="Mobile (Optional — Opt-In Only)"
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
              <label className="block font-semibold text-slate-700 mb-1">
                Residential Address / City{' '}
                <span className="font-normal text-[#00A3AD]">(Optional — Opt-In Only)</span>
              </label>
              <Input
                value={homeAddress}
                onChange={(e) => setHomeAddress(e.target.value)}
                placeholder="Leave blank unless member opted in (RA 10173)"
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
            <ProfileWeekendsServedEditor
              profile={editingProfile}
              phoneOverride={
                entityType === 'clergy_religious'
                  ? clergyPhone
                  : husbandPhone || wifePhone
              }
              onChanged={() => setMemberStatus('presenter')}
            />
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
