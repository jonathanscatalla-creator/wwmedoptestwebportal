'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Crown, ShieldCheck, X } from 'lucide-react';
import { Button, Input, Select } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import { formatCoupleName } from '@/lib/utils';
import { ParishSelect } from '@/components/ui/ParishSelect';
import { DOP_PARISHES, DOP_VICARIATES, isValidPhilippineMobile } from '@/lib/parishes';

interface FirstTimeZETSetupModalProps {
  asPage?: boolean;
}

export function FirstTimeZETSetupModal({ asPage = false }: FirstTimeZETSetupModalProps) {
  const router = useRouter();
  const [dismissed, setDismissed] = useState(false);
  const completeFirstTimeZetSetup = useCommunioStore((s) => s.completeFirstTimeZetSetup);
  const authEmail = useCommunioStore((s) => s.authEmail);
  const existingZet = useCommunioStore((s) =>
    s.communityProfiles.find((p) => p.id === 'cp-master-zet')
  );

  // Husband details
  const [husbandFirst, setHusbandFirst] = useState(existingZet?.husbandFirstName ?? 'Jonathan');
  const [husbandMiddle, setHusbandMiddle] = useState(existingZet?.husbandMiddleName ?? '');
  const [husbandLast, setHusbandLast] = useState(existingZet?.husbandLastName ?? '');
  const [husbandNick, setHusbandNick] = useState(existingZet?.husbandNickname ?? 'Jonathan');
  const [husbandPhone, setHusbandPhone] = useState(
    existingZet?.userProvidedPhone ? existingZet.husbandPhone ?? '' : ''
  );

  // Wife details
  const [wifeFirst, setWifeFirst] = useState(existingZet?.wifeFirstName ?? 'Eden');
  const [wifeMiddle, setWifeMiddle] = useState(existingZet?.wifeMiddleName ?? '');
  const [wifeLast, setWifeLast] = useState(existingZet?.wifeLastName ?? '');
  const [wifeNick, setWifeNick] = useState(existingZet?.wifeNickname ?? 'Eden');
  const [wifePhone, setWifePhone] = useState(
    existingZet?.userProvidedPhone ? existingZet.wifePhone ?? '' : ''
  );

  // Conjugal & Sacramental data
  const [churchWeddingDate, setChurchWeddingDate] = useState(existingZet?.churchWeddingDate ?? '');
  const [civilWeddingDate, setCivilWeddingDate] = useState(existingZet?.civilWeddingDate ?? '');
  const [batchNumber, setBatchNumber] = useState(
    existingZet?.batchNumber ? String(existingZet.batchNumber) : ''
  );
  const [weekendDate, setWeekendDate] = useState(existingZet?.weekendDate ?? '');

  // Community data
  const [homeParish, setHomeParish] = useState(
    existingZet?.homeParish && DOP_PARISHES.includes(existingZet.homeParish)
      ? existingZet.homeParish
      : DOP_PARISHES[0]
  );
  const [vicariate, setVicariate] = useState(existingZet?.vicariate ?? DOP_VICARIATES[0]);
  const [homeAddress, setHomeAddress] = useState(
    existingZet?.userProvidedAddress ? existingZet.homeAddress ?? '' : ''
  );
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!husbandFirst.trim() || !husbandLast.trim() || !wifeFirst.trim() || !wifeLast.trim()) {
      setError('Please enter both husband and wife first and last legal names.');
      return;
    }
    if (husbandPhone.trim() && !isValidPhilippineMobile(husbandPhone)) {
      setError("Please enter a valid Philippine mobile number for Husband (e.g., +63 917 123 4567 or 09171234567).");
      return;
    }
    if (wifePhone.trim() && !isValidPhilippineMobile(wifePhone)) {
      setError("Please enter a valid Philippine mobile number for Wife (e.g., +63 917 123 4567 or 09171234567).");
      return;
    }

    const hNick = husbandNick.trim() || husbandFirst.trim();
    const wNick = wifeNick.trim() || wifeFirst.trim();
    const displayName = `${formatCoupleName(hNick, wNick)} ${husbandLast.trim()}`;
    const nowIso = new Date().toISOString();
    const hasPhone = Boolean(husbandPhone.trim() || wifePhone.trim());
    const hasAddress = Boolean(homeAddress.trim());

    completeFirstTimeZetSetup({
      displayName,
      husbandFirstName: husbandFirst.trim(),
      husbandMiddleName: husbandMiddle.trim() || undefined,
      husbandLastName: husbandLast.trim(),
      husbandNickname: hNick,
      husbandPhone: husbandPhone.trim() || undefined,
      wifeFirstName: wifeFirst.trim(),
      wifeMiddleName: wifeMiddle.trim() || undefined,
      wifeLastName: wifeLast.trim(),
      wifeNickname: wNick,
      wifePhone: wifePhone.trim() || undefined,
      churchWeddingDate: churchWeddingDate || undefined,
      civilWeddingDate: civilWeddingDate || undefined,
      batchNumber: batchNumber ? Number(batchNumber) : undefined,
      weekendDate: weekendDate || undefined,
      homeParish,
      vicariate,
      homeAddress: homeAddress.trim() || undefined,
      userProvidedPhone: hasPhone,
      userProvidedAddress: hasAddress,
      phoneConsentTimestamp: hasPhone ? existingZet?.phoneConsentTimestamp || nowIso : undefined,
      addressConsentTimestamp: hasAddress
        ? existingZet?.addressConsentTimestamp || nowIso
        : undefined,
    });

    if (asPage) {
      router.push('/');
    }
  };

  if (!asPage && dismissed) return null;

  const formCard = (
    <div className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl border-t-[4px] border-t-[#F0B323]">
      {!asPage && (
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/70 hover:text-[#CB333B]"
        >
          <X className="h-5 w-5" />
        </button>
      )}
      {/* Branded Header */}
      <div className="border-b border-gray-100 bg-[#FAFAF8] px-6 py-5 pr-12">
        <div className="flex flex-wrap items-center gap-2">
          <EntityTagButton
            size="sm"
            variant="gold"
            icon={<Crown className="h-3.5 w-3.5 text-[#CB333B]" />}
            target={{
              kind: 'info',
              category: 'zet welcome setup',
              title: 'Master ZET First-Time Setup',
              subtitle: authEmail || 'Zone Ecclesial Team',
              summary: 'Completing this profile activates full Zone Ecclesial Team stewardship and directory verification credentials.',
            }}
          >
            Master ZET First-Time Setup
          </EntityTagButton>
          <span className="inline-flex items-center gap-1 text-xs text-[#00A3AD] font-medium">
            <ShieldCheck className="h-3.5 w-3.5" />
            {authEmail || 'Master ZET Account'}
          </span>
        </div>
        <h1 className="mt-2 font-heading text-xl font-semibold text-[#1A1C1E] sm:text-2xl">
          Welcome to the WWME Philippines Web Portal, Jonathan ❤️ Eden!
        </h1>
        <p className="mt-1 text-sm text-[#53565A]">
          Please complete your official Zone Ecclesial Team (ZET) profile to finalize setup and unlock full portal stewardship.
        </p>
      </div>

      {/* Form Body */}
      <form
        onSubmit={handleSubmit}
        className="max-h-[75svh] overflow-y-auto overflow-x-clip space-y-5 px-5 sm:px-6 py-5 safe-pb"
      >
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#CB333B]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="rounded-xl border border-[#00A3AD]/30 bg-[#00A3AD]/[0.05] px-4 py-3 text-[11px] text-[#005f66] leading-relaxed">
          <p>
            <strong>RA 10173 Privacy Policy:</strong> We do not store your home address or mobile
            number unless you choose to provide them. You can remove them anytime.
          </p>
          <p className="mt-1 text-[#005f66]/85">
            For Presenting Teams, Admin Couples, and ZET/NET nominees, sharing a mobile number
            remains completely optional, though providing one helps Retreat Houses and Weekend
            teams coordinate logistics.
          </p>
        </div>

        {/* Dual Column: Husband & Wife */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2.5 rounded-xl border border-gray-100 bg-[#FAFAF8] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#CB333B]">
              Husband&apos;s Details
            </p>
            <Input
              required
              placeholder="First Name *"
              value={husbandFirst}
              onChange={(e) => setHusbandFirst(e.target.value)}
            />
            <Input
              placeholder="Middle Name"
              value={husbandMiddle}
              onChange={(e) => setHusbandMiddle(e.target.value)}
            />
            <Input
              required
              placeholder="Last Name *"
              value={husbandLast}
              onChange={(e) => setHusbandLast(e.target.value)}
            />
            <Input
              required
              placeholder="Preferred Nickname *"
              value={husbandNick}
              onChange={(e) => setHusbandNick(e.target.value)}
            />
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[#53565A]/80">
                Cellphone Number (Optional — Opt-In Only)
              </label>
              <Input
                placeholder="Optional — Opt-In Only (+63 917 ...)"
                value={husbandPhone}
                onChange={(e) => setHusbandPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2.5 rounded-xl border border-gray-100 bg-[#FAFAF8] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7000]">
              Wife&apos;s Details
            </p>
            <Input
              required
              placeholder="First Name *"
              value={wifeFirst}
              onChange={(e) => setWifeFirst(e.target.value)}
            />
            <Input
              placeholder="Middle Name"
              value={wifeMiddle}
              onChange={(e) => setWifeMiddle(e.target.value)}
            />
            <Input
              required
              placeholder="Last Name *"
              value={wifeLast}
              onChange={(e) => setWifeLast(e.target.value)}
            />
            <Input
              required
              placeholder="Preferred Nickname *"
              value={wifeNick}
              onChange={(e) => setWifeNick(e.target.value)}
            />
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-[#53565A]/80">
                Cellphone Number (Optional — Opt-In Only)
              </label>
              <Input
                placeholder="Optional — Opt-In Only (+63 917 ...)"
                value={wifePhone}
                onChange={(e) => setWifePhone(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Conjugal & Sacramental Data */}
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#53565A]">
            Conjugal &amp; Sacramental Data
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#53565A]">Church / Catholic Wedding Date *</label>
              <Input
                required
                type="text"
                placeholder="e.g., 2012, June 2012, or June 14, 2012"
                value={churchWeddingDate}
                onChange={(e) => setChurchWeddingDate(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#53565A]">Civil Wedding Date (optional)</label>
              <Input
                type="text"
                placeholder="e.g., 2011, May 2011, or May 5, 2011"
                value={civilWeddingDate}
                onChange={(e) => setCivilWeddingDate(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#53565A]">Original Weekend Batch #</label>
              <Input
                type="number"
                placeholder="e.g., 92"
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#53565A]">Original Weekend Date</label>
              <Input
                type="text"
                placeholder="e.g., 2018, Oct 2018, or Oct 12, 2018"
                value={weekendDate}
                onChange={(e) => setWeekendDate(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Community Data */}
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#53565A]">
            Diocese of Parañaque Community Data
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#53565A]">Home Parish *</label>
              <ParishSelect value={homeParish} onChange={setHomeParish} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#53565A]">Vicariate *</label>
              <Select value={vicariate} onChange={(e) => setVicariate(e.target.value)}>
                {DOP_VICARIATES.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs font-medium text-[#53565A]">
                Residential Address{' '}
                <span className="font-normal text-[#53565A]/65">(Optional — Opt-In Only)</span>
              </label>
              <Input
                placeholder="Optional — Opt-In Only (House/Unit, Street, Village/Subdivision, City)"
                value={homeAddress}
                onChange={(e) => setHomeAddress(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-gray-100 pt-4">
          <Button type="submit" variant="primary" size="lg" className="w-full sm:w-auto">
            <CheckCircle2 className="h-4 w-4 text-[#F0B323]" />
            Complete Official ZET Profile &amp; Enter Portal
          </Button>
        </div>
      </form>
    </div>
  );

  if (asPage) {
    return <div className="mx-auto flex justify-center py-4">{formCard}</div>;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="First-Time ZET Profile Setup"
    >
      {formCard}
    </div>
  );
}
