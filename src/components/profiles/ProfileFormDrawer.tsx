'use client';

import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { Button, Input, Select } from '@/components/ui/primitives';
import { PhoneInputWithCountryCode } from '@/components/ui/PhoneInputWithCountryCode';
import { formatCoupleName } from '@/lib/utils';
import {
  MEMBER_STATUS_LABELS,
  RELIGIOUS_VOCATION_LABELS,
} from '@/lib/profiles-seed';
import type {
  CommunityProfile,
  LoveCircle,
  MemberStatus,
  ProfileEntityType,
  ReligiousVocation,
  UserRole,
} from '@/types/communio';

interface ProfileFormDrawerProps {
  open: boolean;
  editingProfile: CommunityProfile | null;
  loveCircles: LoveCircle[];
  activeRole: UserRole;
  onClose: () => void;
  onSave: (
    payload: Omit<CommunityProfile, 'id' | 'updatedAt'>,
    editingId?: string
  ) => void;
}

export function ProfileFormDrawer({
  open,
  editingProfile,
  loveCircles,
  activeRole,
  onClose,
  onSave,
}: ProfileFormDrawerProps) {
  const [entityType, setEntityType] = useState<ProfileEntityType>('couple');
  // Couple fields
  const [husbandFirstName, setHusbandFirstName] = useState('');
  const [husbandLastName, setHusbandLastName] = useState('');
  const [husbandNickname, setHusbandNickname] = useState('');
  const [husbandPhone, setHusbandPhone] = useState('');
  const [husbandEmail, setHusbandEmail] = useState('');
  const [wifeFirstName, setWifeFirstName] = useState('');
  const [wifeLastName, setWifeLastName] = useState('');
  const [wifeNickname, setWifeNickname] = useState('');
  const [wifePhone, setWifePhone] = useState('');
  const [wifeEmail, setWifeEmail] = useState('');
  const [churchWeddingDate, setChurchWeddingDate] = useState('');
  // Clergy fields
  const [religiousTitle, setReligiousTitle] = useState('Rev. Fr.');
  const [religiousVocation, setReligiousVocation] = useState<ReligiousVocation>('diocesan_priest');
  const [religiousOrder, setReligiousOrder] = useState('Diocesan (DOP)');
  const [clergyFullName, setClergyFullName] = useState('');
  const [clergyPhone, setClergyPhone] = useState('');
  const [clergyEmail, setClergyEmail] = useState('');
  const [ordinationDate, setOrdinationDate] = useState('');
  const [currentAssignment, setCurrentAssignment] = useState('');
  // Shared fields
  const [homeParish, setHomeParish] = useState('');
  const [vicariate, setVicariate] = useState('');
  const [homeAddress, setHomeAddress] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [loveCircleId, setLoveCircleId] = useState('');
  const [sponsoringCouple, setSponsoringCouple] = useState('');
  const [memberStatus, setMemberStatus] = useState<MemberStatus>('encountered');
  const [dietaryRestrictions, setDietaryRestrictions] = useState('');
  const [medicalMobilityNotes, setMedicalMobilityNotes] = useState('');

  const [prevOpen, setPrevOpen] = useState(false);
  const [prevEditingProfile, setPrevEditingProfile] = useState(editingProfile);
  const [prevActiveRole, setPrevActiveRole] = useState(activeRole);
  if (
    open !== prevOpen ||
    editingProfile !== prevEditingProfile ||
    activeRole !== prevActiveRole
  ) {
    setPrevOpen(open);
    setPrevEditingProfile(editingProfile);
    setPrevActiveRole(activeRole);
    if (open) {
      if (editingProfile) {
        setEntityType(editingProfile.entityType);
        setHusbandFirstName(editingProfile.husbandFirstName ?? '');
        setHusbandLastName(editingProfile.husbandLastName ?? '');
        setHusbandNickname(editingProfile.husbandNickname ?? '');
        setHusbandPhone(editingProfile.husbandPhone ?? '');
        setHusbandEmail(editingProfile.husbandEmail ?? '');
        setWifeFirstName(editingProfile.wifeFirstName ?? '');
        setWifeLastName(editingProfile.wifeLastName ?? '');
        setWifeNickname(editingProfile.wifeNickname ?? '');
        setWifePhone(editingProfile.wifePhone ?? '');
        setWifeEmail(editingProfile.wifeEmail ?? '');
        setChurchWeddingDate(editingProfile.churchWeddingDate ?? '');
        setReligiousTitle(editingProfile.religiousTitle ?? 'Rev. Fr.');
        setReligiousVocation(editingProfile.religiousVocation ?? 'diocesan_priest');
        setReligiousOrder(editingProfile.religiousOrder ?? 'Diocesan (DOP)');
        setClergyFullName(editingProfile.clergyFullName ?? '');
        setClergyPhone(editingProfile.clergyPhone ?? '');
        setClergyEmail(editingProfile.clergyEmail ?? '');
        setOrdinationDate(editingProfile.ordinationOrProfessionDate ?? '');
        setCurrentAssignment(editingProfile.currentAssignment ?? '');
        setHomeParish(editingProfile.homeParish);
        setVicariate(editingProfile.vicariate ?? '');
        setHomeAddress(editingProfile.homeAddress ?? '');
        setBatchNumber(editingProfile.batchNumber ? String(editingProfile.batchNumber) : '');
        setLoveCircleId(editingProfile.loveCircleId ?? '');
        setSponsoringCouple(editingProfile.sponsoringCouple ?? '');
        setMemberStatus(editingProfile.memberStatus);
        setDietaryRestrictions(editingProfile.dietaryRestrictions ?? '');
        setMedicalMobilityNotes(editingProfile.medicalMobilityNotes ?? '');
      } else {
        setEntityType('couple');
        setHusbandFirstName('');
        setHusbandLastName('');
        setHusbandNickname('');
        setHusbandPhone('');
        setHusbandEmail('');
        setWifeFirstName('');
        setWifeLastName('');
        setWifeNickname('');
        setWifePhone('');
        setWifeEmail('');
        setChurchWeddingDate('');
        setReligiousTitle('Rev. Fr.');
        setReligiousVocation('diocesan_priest');
        setReligiousOrder('Diocesan (DOP)');
        setClergyFullName('');
        setClergyPhone('');
        setClergyEmail('');
        setOrdinationDate('');
        setCurrentAssignment('');
        setHomeParish('');
        setVicariate('');
        setHomeAddress('');
        setBatchNumber('149');
        setLoveCircleId('');
        setSponsoringCouple('');
        setMemberStatus(activeRole === 'pillar_weekend' ? 'candidate' : 'encountered');
        setDietaryRestrictions('None');
        setMedicalMobilityNotes('None');
      }
    }
  }

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const isCouple = entityType === 'couple';
    const displayName = isCouple
      ? `${formatCoupleName(
          husbandNickname || husbandFirstName || 'Husband',
          wifeNickname || wifeFirstName || 'Wife'
        )}${husbandLastName.trim() ? ` ${husbandLastName.trim()}` : ''}`
      : `${religiousTitle.trim()} ${clergyFullName.trim()}${
          religiousOrder && !religiousOrder.toLowerCase().includes('diocesan')
            ? `, ${religiousOrder.split(' ')[0]}`
            : ''
        }`.trim();

    onSave(
      {
        entityType,
        displayName,
        husbandFirstName: isCouple ? husbandFirstName.trim() : undefined,
        husbandLastName: isCouple ? husbandLastName.trim() : undefined,
        husbandNickname: isCouple ? (husbandNickname.trim() || husbandFirstName.trim()) : undefined,
        husbandPhone: isCouple ? husbandPhone.trim() : undefined,
        husbandEmail: isCouple ? husbandEmail.trim() : undefined,
        wifeFirstName: isCouple ? wifeFirstName.trim() : undefined,
        wifeLastName: isCouple ? (wifeLastName.trim() || husbandLastName.trim()) : undefined,
        wifeNickname: isCouple ? (wifeNickname.trim() || wifeFirstName.trim()) : undefined,
        wifePhone: isCouple ? wifePhone.trim() : undefined,
        wifeEmail: isCouple ? wifeEmail.trim() : undefined,
        churchWeddingDate: isCouple ? churchWeddingDate || undefined : undefined,
        religiousTitle: !isCouple ? religiousTitle.trim() : undefined,
        religiousVocation: !isCouple ? religiousVocation : undefined,
        religiousOrder: !isCouple ? religiousOrder.trim() : undefined,
        clergyFullName: !isCouple ? clergyFullName.trim() : undefined,
        clergyPhone: !isCouple ? clergyPhone.trim() : undefined,
        clergyEmail: !isCouple ? clergyEmail.trim() : undefined,
        ordinationOrProfessionDate: !isCouple ? ordinationDate || undefined : undefined,
        currentAssignment: !isCouple ? currentAssignment.trim() : undefined,
        homeParish: homeParish.trim() || 'Diocese of Parañaque',
        vicariate: vicariate.trim() || undefined,
        homeAddress: homeAddress.trim() || undefined,
        batchNumber: batchNumber ? Number(batchNumber) : undefined,
        loveCircleId: loveCircleId || undefined,
        sponsoringCouple: sponsoringCouple.trim() || undefined,
        memberStatus,
        dietaryRestrictions: dietaryRestrictions.trim() || 'None',
        medicalMobilityNotes: medicalMobilityNotes.trim() || 'None',
        isClaimed: editingProfile?.isClaimed ?? false,
        claimedByUserId: editingProfile?.claimedByUserId,
        claimedAt: editingProfile?.claimedAt,
        claimToken: editingProfile?.claimToken,
        claimTokenExpiresAt: editingProfile?.claimTokenExpiresAt,
        consentGiven: editingProfile?.consentGiven ?? true,
        directoryOptIn: editingProfile?.directoryOptIn ?? true,
        mediaOptIn: editingProfile?.mediaOptIn ?? true,
        createdByRole: editingProfile?.createdByRole ?? activeRole,
      },
      editingProfile?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-end bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="flex h-svh w-full max-w-2xl flex-col overflow-x-clip bg-white shadow-2xl safe-pb"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`flex items-start justify-between gap-3 border-b border-gray-100 px-6 py-4 ${
            entityType === 'couple'
              ? 'border-t-[4px] border-t-[#CB333B]'
              : 'border-t-[4px] border-t-[#F0B323]'
          }`}
        >
          <div className="min-w-0">
            <h2 className="font-heading text-lg font-semibold text-[#53565A]">
              {editingProfile ? 'Edit Community Entry' : 'Register New Community Entry'}
            </h2>
            <p className="text-xs text-[#53565A]/75">
              Each married couple is stored as 1 unified conjugal entry; each priest or religious as 1 individual entry.
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close" className="h-9 w-9 shrink-0 p-0">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto space-y-5 px-6 py-5">
          {/* Entity Type Selector */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setEntityType('couple')}
              className={`cursor-pointer rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors ${
                entityType === 'couple'
                  ? 'border-[#CB333B] bg-[#CB333B]/10 text-[#CB333B]'
                  : 'border-gray-200 bg-[#FAFAF8] text-[#53565A]'
              }`}
            >
              Conjugal Entry (1 Couple)
            </button>
            <button
              type="button"
              onClick={() => setEntityType('clergy_religious')}
              className={`cursor-pointer rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors ${
                entityType === 'clergy_religious'
                  ? 'border-[#F0B323] bg-[#F0B323]/20 text-[#7A5800]'
                  : 'border-gray-200 bg-[#FAFAF8] text-[#53565A]'
              }`}
            >
              Clergy / Religious (1 Individual)
            </button>
          </div>

          {entityType === 'couple' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Husband */}
                <div className="space-y-2.5 rounded-xl border border-gray-100 bg-[#FAFAF8] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#CB333B]">
                    Husband Details
                  </p>
                  <Input
                    required
                    placeholder="First Name *"
                    value={husbandFirstName}
                    onChange={(e) => setHusbandFirstName(e.target.value)}
                  />
                  <Input
                    required
                    placeholder="Last Name *"
                    value={husbandLastName}
                    onChange={(e) => setHusbandLastName(e.target.value)}
                  />
                  <Input
                    placeholder="Nickname (e.g., Jonathan)"
                    value={husbandNickname}
                    onChange={(e) => setHusbandNickname(e.target.value)}
                  />
                  <PhoneInputWithCountryCode
                    ariaLabel="Husband mobile number"
                    placeholder="Mobile number"
                    value={husbandPhone}
                    onChange={setHusbandPhone}
                  />
                  <Input
                    type="email"
                    placeholder="Email"
                    value={husbandEmail}
                    onChange={(e) => setHusbandEmail(e.target.value)}
                  />
                </div>

                {/* Wife */}
                <div className="space-y-2.5 rounded-xl border border-gray-100 bg-[#FAFAF8] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7000]">
                    Wife Details
                  </p>
                  <Input
                    required
                    placeholder="First Name *"
                    value={wifeFirstName}
                    onChange={(e) => setWifeFirstName(e.target.value)}
                  />
                  <Input
                    placeholder="Last Name"
                    value={wifeLastName}
                    onChange={(e) => setWifeLastName(e.target.value)}
                  />
                  <Input
                    placeholder="Nickname (e.g., Eden)"
                    value={wifeNickname}
                    onChange={(e) => setWifeNickname(e.target.value)}
                  />
                  <PhoneInputWithCountryCode
                    ariaLabel="Wife mobile number"
                    placeholder="Mobile number"
                    value={wifePhone}
                    onChange={setWifePhone}
                  />
                  <Input
                    type="email"
                    placeholder="Email"
                    value={wifeEmail}
                    onChange={(e) => setWifeEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#53565A]">Wedding Anniversary</label>
                  <Input
                    type="text"
                    placeholder="e.g., 2012, June 2012, or June 14, 2012"
                    value={churchWeddingDate}
                    onChange={(e) => setChurchWeddingDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#53565A]">Sponsoring Couple</label>
                  <Input
                    placeholder="e.g., Noy❤️Rona Tobias"
                    value={sponsoringCouple}
                    onChange={(e) => setSponsoringCouple(e.target.value)}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border border-gray-100 bg-[#FAFAF8] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7000]">
                Clergy / Religious Details
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Input
                  required
                  placeholder="Title (Rev. Fr., Msgr., Sr.)"
                  value={religiousTitle}
                  onChange={(e) => setReligiousTitle(e.target.value)}
                />
                <div className="sm:col-span-2">
                  <Input
                    required
                    placeholder="Full Name *"
                    value={clergyFullName}
                    onChange={(e) => setClergyFullName(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Select
                  value={religiousVocation}
                  onChange={(e) => setReligiousVocation(e.target.value as ReligiousVocation)}
                >
                  {(Object.keys(RELIGIOUS_VOCATION_LABELS) as ReligiousVocation[]).map((v) => (
                    <option key={v} value={v}>
                      {RELIGIOUS_VOCATION_LABELS[v]}
                    </option>
                  ))}
                </Select>
                <Input
                  placeholder="Order / Congregation (e.g., OSB, SDB, Diocesan)"
                  value={religiousOrder}
                  onChange={(e) => setReligiousOrder(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <PhoneInputWithCountryCode
                  ariaLabel="Clergy mobile number"
                  placeholder="Mobile number"
                  value={clergyPhone}
                  onChange={setClergyPhone}
                />
                <Input
                  type="email"
                  placeholder="Email"
                  value={clergyEmail}
                  onChange={(e) => setClergyEmail(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#53565A]">Ordination / Profession Date</label>
                  <Input
                    type="text"
                    placeholder="e.g., 2008, May 2008, or May 10, 2008"
                    value={ordinationDate}
                    onChange={(e) => setOrdinationDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#53565A]">Current Assignment</label>
                  <Input
                    placeholder="Parish, Convent, or Seminary"
                    value={currentAssignment}
                    onChange={(e) => setCurrentAssignment(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Shared Parish, Batch & Care Details */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#53565A]">Home Parish *</label>
              <Input
                required
                placeholder="e.g., St. Andrew's Cathedral, Parañaque"
                value={homeParish}
                onChange={(e) => setHomeParish(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#53565A]">Vicariate</label>
              <Input
                placeholder="e.g., Vicariate of Sta. Rita de Cascia"
                value={vicariate}
                onChange={(e) => setVicariate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#53565A]">Batch #</label>
              <Input
                type="number"
                placeholder="149"
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#53565A]">Member Status</label>
              <Select
                value={memberStatus}
                onChange={(e) => setMemberStatus(e.target.value as MemberStatus)}
              >
                {(Object.keys(MEMBER_STATUS_LABELS) as MemberStatus[]).map((ms) => (
                  <option key={ms} value={ms}>
                    {MEMBER_STATUS_LABELS[ms]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#53565A]">Love Circle</label>
              <Select
                value={loveCircleId}
                onChange={(e) => setLoveCircleId(e.target.value)}
              >
                <option value="">Unassigned</option>
                {loveCircles.map((lc) => (
                  <option key={lc.id} value={lc.id}>
                    {lc.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              placeholder="Dietary Restrictions"
              value={dietaryRestrictions}
              onChange={(e) => setDietaryRestrictions(e.target.value)}
            />
            <Input
              placeholder="Medical / Mobility Notes"
              value={medicalMobilityNotes}
              onChange={(e) => setMedicalMobilityNotes(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-gray-100 pt-4">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingProfile ? 'Save Profile Changes' : 'Save Entry'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
