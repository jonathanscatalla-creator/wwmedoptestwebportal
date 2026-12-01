'use client';

import Link from 'next/link';
import { useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, MapPin, Video } from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePrivacyModal } from '@/hooks/usePrivacyModal';
import { WEEKEND_MODE_META, resolveWeekendMode } from '@/lib/weekend-modes';
import { formatWeekendName, formatWeekendTitleName } from '@/lib/utils';
import type { WeekendMode } from '@/types/communio';

const MODE_GUEST_EXPLANATIONS: Record<WeekendMode, string> = {
  live_in_3day:
    'A standard 3-day live-in residential retreat from Friday evening to Sunday afternoon. Couples stay in individual private rooms so you can step away from daily distractions and focus completely on each other.',
  live_in_2day:
    'A compressed 2-day live-in residential experience from early Saturday morning to Sunday afternoon, with Saturday overnight private lodging for each couple.',
  live_in_weekday:
    'A live-in residential experience held across consecutive weekdays (typically Tuesday evening to Thursday afternoon) with private rooms — ideal for couples with weekend work schedules.',
  live_out:
    'A non-residential day-retreat hosted at a parish hall or conference venue. You attend the day sessions together and return home to sleep each evening.',
  format_3re:
    'The 3RE (REnew, REkindle, REstore) live-out format spreads the Weekend across 6 sessions over 2 consecutive weekends (approx. 3 hours per session). You go home every day.',
  virtual_online:
    'An online experience conducted via video conference from the comfort of home, with private off-camera time for you and your spouse to talk and connect.',
};

export default function BookWeekendPublicPage() {
  const openPrivacyModal = usePrivacyModal((s) => s.openPrivacyModal);
  const weekends = useCommunioStore((s) => s.weekends);
  const addCandidate = useCommunioStore((s) => s.addCandidate);

  const availableWeekends = useMemo(() => {
    const open = weekends
      .filter((w) => w.status !== 'completed')
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
    return open.length > 0 ? open : weekends.slice(0, 3);
  }, [weekends]);

  const [applicantType, setApplicantType] = useState<'couple' | 'clergy_religious'>('couple');
  const [selectedWeekendId, setSelectedWeekendId] = useState<string>(
    availableWeekends[0]?.id ?? ''
  );

  // Required Full Names (Couple)
  const [husbandFullName, setHusbandFullName] = useState('');
  const [wifeFullName, setWifeFullName] = useState('');

  // Required Full Name & Title (Priest / Religious)
  const [clergyTitle, setClergyTitle] = useState('Rev. Fr.');
  const [clergyFullName, setClergyFullName] = useState('');
  const [clergyCongregation, setClergyCongregation] = useState('');

  // Required Primary Contact (only one spouse required for couples; individual for clergy/religious)
  const [primaryEmail, setPrimaryEmail] = useState('');
  const [primaryPhone, setPrimaryPhone] = useState('');
  const [primaryWhatsApp, setPrimaryWhatsApp] = useState(false);
  const [primaryViber, setPrimaryViber] = useState(false);
  const [primaryMessenger, setPrimaryMessenger] = useState('');

  // Optional Second Spouse Contact (Couples only)
  const [showSecondContact, setShowSecondContact] = useState(false);
  const [secondaryEmail, setSecondaryEmail] = useState('');
  const [secondaryPhone, setSecondaryPhone] = useState('');
  const [secondaryWhatsApp, setSecondaryWhatsApp] = useState(false);
  const [secondaryViber, setSecondaryViber] = useState(false);
  const [secondaryMessenger, setSecondaryMessenger] = useState('');

  const [submitted, setSubmitted] = useState(false);

  const isCouple = applicantType === 'couple';
  const selectedWeekend =
    availableWeekends.find((w) => w.id === selectedWeekendId) ?? availableWeekends[0];
  const selectedMode = resolveWeekendMode(selectedWeekend);
  const selectedModeMeta = WEEKEND_MODE_META[selectedMode];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (
      !selectedWeekend ||
      !primaryEmail.trim() ||
      !primaryPhone.trim() ||
      !primaryMessenger.trim()
    ) {
      return;
    }

    if (isCouple && (!husbandFullName.trim() || !wifeFullName.trim())) {
      return;
    }
    if (!isCouple && (!clergyTitle.trim() || !clergyFullName.trim())) {
      return;
    }

    const apps = [
      primaryWhatsApp ? 'WhatsApp' : null,
      primaryViber ? 'Viber' : null,
    ]
      .filter(Boolean)
      .join('/');
    const primarySummary = `${primaryPhone.trim()}${apps ? ` (${apps})` : ''} | Email: ${primaryEmail.trim()} | FB Messenger: ${primaryMessenger.trim()}`;

    if (isCouple) {
      const secondaryParts: string[] = [];
      if (secondaryPhone.trim()) {
        const secApps = [
          secondaryWhatsApp ? 'WhatsApp' : null,
          secondaryViber ? 'Viber' : null,
        ]
          .filter(Boolean)
          .join('/');
        secondaryParts.push(`2nd Phone: ${secondaryPhone.trim()}${secApps ? ` (${secApps})` : ''}`);
      }
      if (secondaryEmail.trim()) secondaryParts.push(`2nd Email: ${secondaryEmail.trim()}`);
      if (secondaryMessenger.trim()) secondaryParts.push(`2nd FB Messenger: ${secondaryMessenger.trim()}`);

      addCandidate({
        weekendId: selectedWeekend.id,
        husbandName: husbandFullName.trim(),
        husbandNickname: husbandFullName.trim().split(/\s+/)[0] || 'Husband',
        wifeName: wifeFullName.trim(),
        wifeNickname: wifeFullName.trim().split(/\s+/)[0] || 'Wife',
        contactNumber: primarySummary,
        homeParish: 'Diocese of Parañaque (Online Inquiry)',
        weddingAnniversary: '',
        dietaryRestrictions: 'None',
        medicalMobilityNotes:
          secondaryParts.length > 0 ? secondaryParts.join(' • ') : 'None',
        roomNumber: selectedModeMeta.requiresLodging ? 'TBD' : 'N/A',
        regFeeStatus: 'pending',
        amountPaid: 0,
        palancaReceived: false,
        pipelineStage: 'inquired',
        sponsorCouple: 'Public Website Inquiry',
        loveLetterCount: 0,
        checkedIn: false,
        nametagIssued: false,
        roomKeyIssued: false,
      });
    } else {
      const clergyLabel = `${clergyTitle.trim()} ${clergyFullName.trim()}`.trim();
      addCandidate({
        weekendId: selectedWeekend.id,
        husbandName: clergyLabel,
        husbandNickname: clergyLabel,
        wifeName: clergyCongregation.trim() || 'Priest / Religious',
        wifeNickname: clergyCongregation.trim() || 'Clergy / Religious',
        contactNumber: primarySummary,
        homeParish: clergyCongregation.trim() || 'Diocese of Parañaque (Priest / Religious)',
        weddingAnniversary: '',
        dietaryRestrictions: 'None',
        medicalMobilityNotes: 'Priest / Religious Applicant',
        roomNumber: selectedModeMeta.requiresLodging ? 'TBD' : 'N/A',
        regFeeStatus: 'pending',
        amountPaid: 0,
        palancaReceived: false,
        pipelineStage: 'inquired',
        sponsorCouple: 'Public Website Inquiry (Clergy / Religious)',
        loveLetterCount: 0,
        checkedIn: false,
        nametagIssued: false,
        roomKeyIssued: false,
      });
    }

    setSubmitted(true);
  };

  const resetForm = () => {
    setSubmitted(false);
    setHusbandFullName('');
    setWifeFullName('');
    setClergyFullName('');
    setClergyCongregation('');
    setPrimaryEmail('');
    setPrimaryPhone('');
    setPrimaryWhatsApp(false);
    setPrimaryViber(false);
    setPrimaryMessenger('');
    setSecondaryEmail('');
    setSecondaryPhone('');
    setSecondaryWhatsApp(false);
    setSecondaryViber(false);
    setSecondaryMessenger('');
    setShowSecondContact(false);
  };

  if (submitted && selectedWeekend) {
    const thankYouName = isCouple
      ? `${husbandFullName.trim().split(/\s+/)[0]} & ${wifeFullName.trim().split(/\s+/)[0]}`
      : `${clergyTitle.trim()} ${clergyFullName.trim()}`;

    return (
      <div className="mx-auto max-w-lg px-4 py-12 sm:py-16">
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center space-y-5">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[#00A3AD]" />
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#CB333B]">
              WWME Philippines • Diocese of Parañaque
            </p>
            <h1 className="font-heading text-2xl font-medium text-[#53565A]">
              Thank you, {thankYouName}
            </h1>
            <p className="text-sm text-[#53565A]/80 leading-relaxed">
              We&apos;ve received your Weekend inquiry for{' '}
              <strong className="text-[#53565A]">
                {formatWeekendTitleName(selectedWeekend.startDate)} Weekend
              </strong>{' '}
              ({selectedWeekend.startDate} to {selectedWeekend.endDate}). Our team will reach out
              soon via your provided contact details.
            </p>
          </div>

          <div className="rounded-xl bg-[#FAFAF8] border border-gray-100 p-4 text-left text-xs text-[#53565A]/85 space-y-1">
            <p className="font-semibold text-[#53565A]">{selectedModeMeta.label}</p>
            <p>{MODE_GUEST_EXPLANATIONS[selectedMode]}</p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={resetForm}
              className="cursor-pointer rounded-full border border-gray-200 px-5 py-2.5 text-xs font-medium text-[#53565A] hover:bg-gray-50 transition-colors"
            >
              Submit Another Inquiry
            </button>
            <Link
              href="/"
              className="rounded-full bg-[#CB333B] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#B02A31] transition-colors"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-8 sm:py-12 space-y-8">
      {/* Minimalist www.wwme.ph Inspired Header */}
      <header className="text-center space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#CB333B]">
          wwme philippines • diocese of parañaque
        </p>
        <h1 className="font-heading text-3xl sm:text-4xl font-light tracking-tight text-[#53565A]">
          Book Your Weekend
        </h1>
        <p className="text-sm text-[#53565A]/75 max-w-md mx-auto leading-relaxed">
          Live your best life in love. Open to married couples, priests, and religious — no login
          required.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-gray-200/80 bg-white p-6 sm:p-8 shadow-2xs space-y-7"
      >
        {/* Minimalist Applicant Type Toggle */}
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#FAFAF8] p-1 border border-gray-200/70">
          <button
            type="button"
            onClick={() => setApplicantType('couple')}
            className={`cursor-pointer rounded-lg py-2.5 text-xs font-semibold transition-all ${
              isCouple
                ? 'bg-white text-[#CB333B] shadow-2xs border border-gray-200/80'
                : 'text-[#53565A]/70 hover:text-[#53565A]'
            }`}
          >
            Married Couple
          </button>
          <button
            type="button"
            onClick={() => setApplicantType('clergy_religious')}
            className={`cursor-pointer rounded-lg py-2.5 text-xs font-semibold transition-all ${
              !isCouple
                ? 'bg-white text-[#CB333B] shadow-2xs border border-gray-200/80'
                : 'text-[#53565A]/70 hover:text-[#53565A]'
            }`}
          >
            Priest / Religious
          </button>
        </div>

        {/* 1. Choose Weekend Dates & Mode Info */}
        <section className="space-y-3">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#53565A]">
            1. Choose Your Weekend Dates *
          </label>
          <div className="space-y-2">
            {availableWeekends.map((w) => {
              const mode = resolveWeekendMode(w);
              const meta = WEEKEND_MODE_META[mode];
              const active = selectedWeekend?.id === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setSelectedWeekendId(w.id)}
                  className={`w-full cursor-pointer rounded-xl border px-4 py-3.5 text-left transition-all ${
                    active
                      ? 'border-[#CB333B] bg-[#CB333B]/[0.03] ring-1 ring-[#CB333B]/30'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-heading text-sm font-semibold text-[#53565A]">
                      {formatWeekendName(w.startDate)}
                    </span>
                    <span className="text-[11px] font-medium text-[#53565A]/75">
                      {meta.label}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#53565A]/70">
                    <span>
                      {w.startDate} to {w.endDate}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      {meta.isVirtual ? (
                        <Video className="h-3 w-3 text-[#00A3AD]" />
                      ) : (
                        <MapPin className="h-3 w-3 text-[#CB333B]" />
                      )}
                      {meta.isVirtual ? 'Online Video Conference' : w.venueName}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {selectedWeekend && (
            <div className="rounded-xl bg-[#FAFAF8] border border-gray-200/70 px-4 py-3 text-xs text-[#53565A]/85 leading-relaxed">
              <p className="font-semibold text-[#53565A]">
                About this format — {selectedModeMeta.label}
              </p>
              <p className="mt-1">{MODE_GUEST_EXPLANATIONS[selectedMode]}</p>
            </div>
          )}
        </section>

        {/* 2. Full Name(s) */}
        <section className="space-y-3 border-t border-gray-100 pt-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#53565A]">
            {isCouple ? "2. Couple's Full Names *" : '2. Priest / Religious Details *'}
          </p>
          {isCouple ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#53565A]/80">Husband&apos;s Full Name *</label>
                <input
                  type="text"
                  required
                  value={husbandFullName}
                  onChange={(e) => setHusbandFullName(e.target.value)}
                  placeholder="Full name"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#53565A] placeholder:text-gray-400 focus:border-[#CB333B] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#53565A]/80">Wife&apos;s Full Name *</label>
                <input
                  type="text"
                  required
                  value={wifeFullName}
                  onChange={(e) => setWifeFullName(e.target.value)}
                  placeholder="Full name"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#53565A] placeholder:text-gray-400 focus:border-[#CB333B] focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-[#53565A]/80">Title *</label>
                <input
                  type="text"
                  required
                  value={clergyTitle}
                  onChange={(e) => setClergyTitle(e.target.value)}
                  placeholder="Rev. Fr., Sr., Bro."
                  className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#53565A] placeholder:text-gray-400 focus:border-[#CB333B] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-[#53565A]/80">Full Name *</label>
                <input
                  type="text"
                  required
                  value={clergyFullName}
                  onChange={(e) => setClergyFullName(e.target.value)}
                  placeholder="Full name"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#53565A] placeholder:text-gray-400 focus:border-[#CB333B] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs text-[#53565A]/80">
                  Diocese / Congregation / Order{' '}
                  <span className="text-[#53565A]/50">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={clergyCongregation}
                  onChange={(e) => setClergyCongregation(e.target.value)}
                  placeholder="e.g., Diocese of Parañaque, SDB, OSB, FMA"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#53565A] placeholder:text-gray-400 focus:border-[#CB333B] focus:outline-none"
                />
              </div>
            </div>
          )}
        </section>

        {/* 3. Contact Details */}
        <section className="space-y-4 border-t border-gray-100 pt-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#53565A]">
              3. Contact Details *
            </p>
            <p className="mt-1 text-xs text-[#53565A]/70 leading-relaxed">
              {isCouple
                ? "Used to contact you with your Weekend details and confirmation. Only one spouse's contact information is required."
                : 'Used to contact you with your Weekend details and confirmation.'}
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs text-[#53565A]/80">Email Address *</label>
              <input
                type="email"
                required
                value={primaryEmail}
                onChange={(e) => setPrimaryEmail(e.target.value)}
                placeholder={isCouple ? 'couple@email.com' : 'name@email.com'}
                className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#53565A] placeholder:text-gray-400 focus:border-[#CB333B] focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs text-[#53565A]/80">Phone / Mobile Number *</label>
              <input
                type="tel"
                required
                value={primaryPhone}
                onChange={(e) => setPrimaryPhone(e.target.value)}
                placeholder="+63 917 000 0000"
                className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#53565A] placeholder:text-gray-400 focus:border-[#CB333B] focus:outline-none"
              />
              <div className="flex flex-wrap items-center gap-5 pt-0.5 text-xs text-[#53565A]/85">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={primaryWhatsApp}
                    onChange={(e) => setPrimaryWhatsApp(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 accent-[#00A3AD]"
                  />
                  <span>Also on WhatsApp</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={primaryViber}
                    onChange={(e) => setPrimaryViber(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 accent-[#00A3AD]"
                  />
                  <span>Also on Viber</span>
                </label>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#53565A]/80">
                Facebook Messenger Name *
              </label>
              <input
                type="text"
                required
                value={primaryMessenger}
                onChange={(e) => setPrimaryMessenger(e.target.value)}
                placeholder="Your name on Facebook Messenger"
                className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#53565A] placeholder:text-gray-400 focus:border-[#CB333B] focus:outline-none"
              />
            </div>
          </div>

          {/* Optional Second Spouse Contact (Couples Only) */}
          {isCouple && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowSecondContact((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#007a82] hover:underline"
              >
                {showSecondContact ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
                {showSecondContact
                  ? "Hide second spouse's contact details"
                  : "Add second spouse's contact details (optional)"}
              </button>

              {showSecondContact && (
                <div className="mt-3 space-y-3 rounded-xl border border-gray-100 bg-[#FAFAF8] p-4">
                  <input
                    type="email"
                    value={secondaryEmail}
                    onChange={(e) => setSecondaryEmail(e.target.value)}
                    placeholder="Second spouse email (optional)"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm text-[#53565A] placeholder:text-gray-400 focus:border-[#CB333B] focus:outline-none"
                  />
                  <div className="space-y-2">
                    <input
                      type="tel"
                      value={secondaryPhone}
                      onChange={(e) => setSecondaryPhone(e.target.value)}
                      placeholder="Second spouse phone / mobile (optional)"
                      className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm text-[#53565A] placeholder:text-gray-400 focus:border-[#CB333B] focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center gap-5 text-xs text-[#53565A]/80">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={secondaryWhatsApp}
                          onChange={(e) => setSecondaryWhatsApp(e.target.checked)}
                          className="h-4 w-4 rounded border-gray-300 accent-[#00A3AD]"
                        />
                        <span>Also on WhatsApp</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={secondaryViber}
                          onChange={(e) => setSecondaryViber(e.target.checked)}
                          className="h-4 w-4 rounded border-gray-300 accent-[#00A3AD]"
                        />
                        <span>Also on Viber</span>
                      </label>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={secondaryMessenger}
                    onChange={(e) => setSecondaryMessenger(e.target.value)}
                    placeholder="Second spouse Facebook Messenger name (optional)"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm text-[#53565A] placeholder:text-gray-400 focus:border-[#CB333B] focus:outline-none"
                  />
                </div>
              )}
            </div>
          )}
        </section>

        <button
          type="submit"
          className="w-full cursor-pointer rounded-full bg-[#CB333B] py-3 text-sm font-medium text-white shadow-xs hover:bg-[#B02A31] transition-colors"
        >
          Book Your Weekend
        </button>

        {/* Minimalist Footer with Privacy Notice & RA 10173 */}
        <div className="border-t border-gray-100 pt-4 text-center text-[11px] text-[#53565A]/70 space-y-2">
          <p>
            Your information is protected under our{' '}
            <button
              type="button"
              onClick={openPrivacyModal}
              className="cursor-pointer font-medium text-[#CB333B] underline underline-offset-2"
            >
              Privacy Notice
            </button>{' '}
            •{' '}
            <a
              href="https://privacy.gov.ph/data-privacy-act/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#007a82] underline underline-offset-2"
            >
              RA 10173 (Data Privacy Act) ↗
            </a>
          </p>
          <p>
            Already part of the WWME DOP community?{' '}
            <Link href="/login" className="font-medium text-[#53565A] underline underline-offset-2 hover:text-[#CB333B]">
              Sign in to WWME Web Portal
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
}
