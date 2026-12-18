'use client';

import { Card } from '@/components/ui/primitives';
import Link from 'next/link';
import { useMemo, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, ExternalLink, FileSpreadsheet, MapPin, ShieldCheck, Upload, Video } from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { auth } from '@/lib/firebase';
import { submitPublicWeekendApplicationToFirestore } from '@/lib/weekend-pillar-sync';
import {
  ConnectGoogleSheetsButton,
  GoogleSheetsWriteConfirmModal,
} from '@/components/sheets/GoogleSheetsConnectControls';
import { PhoneInputWithCountryCode } from '@/components/ui/PhoneInputWithCountryCode';
import { usePrivacyModal } from '@/hooks/usePrivacyModal';
import { WEEKEND_MODE_META, resolveWeekendMode } from '@/lib/weekend-modes';
import { formatCoupleName } from '@/lib/formatters';
import { describeFuzzyDate, formatWeekendName, formatWeekendTitleName } from '@/lib/utils';
import type { WeekendMode } from '@/types/communio';

const FORMS_RESPONSES_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1tC1xQafdNBzkeD7PRVjUK5OjXYob3QVsbBBuv4rfCM8/edit?gid=1035849993';

interface PreparedSheetPushPayload {
  applicantType: 'couple' | 'clergy_religious';
  registrationId: string;
  weekendId: string;
  weekendCode: string;
  changedBy: string;
  rowValues: string[];
  husbandName: string;
  wifeName: string;
  scheduleYearMonth: string;
  formsRowValues: string[];
  applicantLabel: string;
  recordSummary: Record<string, unknown>;
}

function formatGoogleFormsTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

function formatReadableWeekendDates(startDate: string, endDate: string): string {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
    const startMonth = start.toLocaleDateString('en-US', { month: 'long' });
    const endMonth = end.toLocaleDateString('en-US', { month: 'long' });
    const startDay = String(start.getDate()).padStart(2, '0');
    const endDay = String(end.getDate()).padStart(2, '0');
    const year = end.getFullYear();
    return startMonth === endMonth
      ? `${startMonth} ${startDay} to ${endDay}, ${year}`
      : `${startMonth} ${startDay} to ${endMonth} ${endDay}, ${year}`;
  }
  return `${startDate} to ${endDate}`;
}

function formatGoogleFormsScheduleLabel(startDate: string, endDate: string, venueName: string): string {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
    return `${formatReadableWeekendDates(startDate, endDate)} at ${venueName}`;
  }
  return `${formatWeekendName(startDate)} (${startDate} to ${endDate}) at ${venueName}`;
}

function toCanonicalFormsApplicantType(isCouple: boolean, relationshipStatus: string): string {
  if (!isCouple) {
    if (/priest/i.test(relationshipStatus)) return 'Priest';
    return 'Religious (Brothers or Nuns)';
  }
  if (/civil/i.test(relationshipStatus)) return 'Couple (Civil-Wed)';
  if (/living/i.test(relationshipStatus)) return 'Couple (Live-In/Common Law)';
  return 'Couple (Church-Wed)';
}

const RELIGION_OPTIONS = ['Roman Catholic', 'Others, please specify'] as const;

const DISCOVERY_OPTIONS = [
  'WWME website',
  'Facebook',
  'Non-WWME website',
  'Printed article',
  'We were invited',
] as const;

const ORGANIZATION_OPTIONS = [
  'Legion of Mary',
  'BLD',
  'CFM',
  'Knights of Columbus',
  'CFC',
  'BCBP',
  'Mason',
  'Lions Club',
  'Rotary Club',
  'Others, please specify',
] as const;

const MODE_GUEST_EXPLANATIONS: Record<WeekendMode, string> = {
  live_in_3day:
    'A standard 3-day live-in residential retreat from Friday evening to Sunday afternoon with private rooms so you can step away from daily distractions and focus completely on each other.',
  live_in_2day:
    'A compressed 2-day live-in residential experience from early Saturday morning to Sunday afternoon, with Saturday overnight private lodging.',
  live_in_weekday:
    'A live-in residential experience held across consecutive weekdays (typically Tuesday evening to Thursday afternoon) with private rooms.',
  live_out:
    'A non-residential day-retreat hosted at a parish hall or conference venue. You attend the day sessions and return home to sleep each evening.',
  format_3re:
    'The 3RE (REnew, REkindle, REstore) live-out format spreads the Weekend across 6 sessions over 2 consecutive weekends (approx. 3 hours per session). You go home every day.',
  virtual_online:
    'An online experience conducted via video conference from home, with private off-camera time for dialogue and reflection.',
};

const COUPLE_STATUS_OPTIONS = [
  'Church Married',
  'Civilly Married',
  'Living-In (No Prior Legal Marriage)',
];

const CLERGY_STATUS_OPTIONS = [
  'Diocesan Priest',
  'Religious Priest',
  'Deacon',
  'Religious Brother',
  'Religious Sister',
];

export default function BookWeekendPublicPage() {
  const openPrivacyModal = usePrivacyModal((s) => s.openPrivacyModal);
  const {
    firebaseUser,
    googleAccessToken,
    hasGoogleSheetsAccess,
    connectGoogleSheets,
    clearGoogleAccessToken,
  } = useFirebaseAuth();
  const weekends = useCommunioStore((s) => s.weekends);
  const addCandidate = useCommunioStore((s) => s.addCandidate);
  const boardNotificationPrefs = useCommunioStore((s) => s.boardNotificationPrefs);
  const addPortalNotification = useCommunioStore((s) => s.addPortalNotification);

  const availableWeekends = useMemo(() => {
    const open = weekends
      .filter((w) => w.status !== 'completed')
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
    return open.length > 0 ? open : weekends.slice(0, 3);
  }, [weekends]);

  // 1. Consent & Discovery
  const [consentChecked, setConsentChecked] = useState(false);
  const [consentFillerName, setConsentFillerName] = useState('');
  const [discoveredHow, setDiscoveredHow] = useState('');
  const [discoveredInvitedBy, setDiscoveredInvitedBy] = useState('');

  // 2. Schedule, Applicant Type & General Info
  const [selectedWeekendId, setSelectedWeekendId] = useState<string>(
    availableWeekends[0]?.id ?? ''
  );
  const [applicantType, setApplicantType] = useState<'couple' | 'clergy_religious'>('couple');
  const [relationshipStatus, setRelationshipStatus] = useState(COUPLE_STATUS_OPTIONS[0]);
  const [anniversaryYear, setAnniversaryYear] = useState('');
  const [gcashScreenshotName, setGcashScreenshotName] = useState('');

  // 3. Husband / Priest / Deacon / Brother / Sister Details
  const [person1FullName, setPerson1FullName] = useState('');
  const [person1Nickname, setPerson1Nickname] = useState('');
  const [person1Religion, setPerson1Religion] = useState('Roman Catholic');
  const [person1ReligionOther, setPerson1ReligionOther] = useState('');
  const [person1Birthyear, setPerson1Birthyear] = useState('');
  const [person1Org, setPerson1Org] = useState('');
  const [person1OrgOther, setPerson1OrgOther] = useState('');
  const [person1Email, setPerson1Email] = useState('');
  const [person1Mobile, setPerson1Mobile] = useState('');
  const [person1WhatsApp, setPerson1WhatsApp] = useState(false);
  const [person1Viber, setPerson1Viber] = useState(false);
  const [person1Messenger, setPerson1Messenger] = useState('');

  // 4. Wife Details (Couples only)
  const [wifeFullName, setWifeFullName] = useState('');
  const [wifeNickname, setWifeNickname] = useState('');
  const [wifeReligion, setWifeReligion] = useState('Roman Catholic');
  const [wifeReligionOther, setWifeReligionOther] = useState('');
  const [wifeBirthyear, setWifeBirthyear] = useState('');
  const [wifeOrg, setWifeOrg] = useState('');
  const [wifeOrgOther, setWifeOrgOther] = useState('');
  const [wifeEmail, setWifeEmail] = useState('');
  const [wifeMobile, setWifeMobile] = useState('');
  const [wifeWhatsApp, setWifeWhatsApp] = useState(false);
  const [wifeViber, setWifeViber] = useState(false);
  const [wifeMessenger, setWifeMessenger] = useState('');

  // 5. Reservation Fee Reference (Optional)
  const [gcashRefNote, setGcashRefNote] = useState('');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [preparedSheetPayload, setPreparedSheetPayload] =
    useState<PreparedSheetPushPayload | null>(null);
  const [connectingSheets, setConnectingSheets] = useState(false);
  const [pushConfirmOpen, setPushConfirmOpen] = useState(false);
  const [pushingToSheet, setPushingToSheet] = useState(false);
  const [sheetSyncStatus, setSheetSyncStatus] = useState<{
    tone: 'success' | 'info' | 'error';
    message: string;
    showSheetLink?: boolean;
  } | null>(null);

  const isCouple = applicantType === 'couple';
  const selectedWeekend =
    availableWeekends.find((w) => w.id === selectedWeekendId) ?? availableWeekends[0];
  const selectedMode = resolveWeekendMode(selectedWeekend);
  const selectedModeMeta = WEEKEND_MODE_META[selectedMode];

  const handleApplicantTypeChange = (next: 'couple' | 'clergy_religious') => {
    setApplicantType(next);
    setRelationshipStatus(
      next === 'couple' ? COUPLE_STATUS_OPTIONS[0] : CLERGY_STATUS_OPTIONS[0]
    );
    setErrorMsg(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    if (!consentChecked) {
      setErrorMsg('Please confirm your Data Privacy Policy consent to proceed with registration.');
      return;
    }
    if (!consentFillerName.trim()) {
      setErrorMsg('Please enter the name of the person giving consent and filling up this form.');
      return;
    }
    if (!selectedWeekend) return;
    if (!anniversaryYear.trim()) {
      setErrorMsg(
        isCouple
          ? 'Please enter your Wedding Anniversary Date.'
          : 'Please enter your Ordination / Vows Anniversary Date.'
      );
      return;
    }
    if (!person1FullName.trim()) {
      setErrorMsg(
        isCouple
          ? "Please enter the Husband's full name."
          : 'Please enter the full name (with title) of the Priest / Deacon / Brother / Sister.'
      );
      return;
    }
    if (!person1Nickname.trim()) {
      setErrorMsg(
        isCouple ? "Please enter the Husband's Nickname." : 'Please enter your Nickname.'
      );
      return;
    }
    if (!person1Religion.trim()) {
      setErrorMsg(
        isCouple ? "Please select the Husband's Religion." : 'Please select your Religion.'
      );
      return;
    }
    if (person1Religion === 'Others, please specify' && !person1ReligionOther.trim()) {
      setErrorMsg(
        isCouple ? "Please specify the Husband's Religion." : 'Please specify your Religion.'
      );
      return;
    }
    if (!person1Birthyear.trim()) {
      setErrorMsg(
        isCouple ? "Please enter the Husband's Birth Date." : 'Please enter your Birth Date.'
      );
      return;
    }
    if (isCouple && !wifeFullName.trim()) {
      setErrorMsg("Please enter the Wife's full name.");
      return;
    }
    if (isCouple && !wifeNickname.trim()) {
      setErrorMsg("Please enter the Wife's Nickname.");
      return;
    }
    if (isCouple && !wifeReligion.trim()) {
      setErrorMsg("Please select the Wife's Religion.");
      return;
    }
    if (isCouple && wifeReligion === 'Others, please specify' && !wifeReligionOther.trim()) {
      setErrorMsg("Please specify the Wife's Religion.");
      return;
    }
    if (isCouple && !wifeBirthyear.trim()) {
      setErrorMsg("Please enter the Wife's Birth Date.");
      return;
    }

    // Require Email Address and Mobile Number (for at least one spouse if couple, or for clergy/religious)
    const p1HasEmail = Boolean(person1Email.trim());
    const wifeHasEmail = Boolean(wifeEmail.trim());
    const p1HasMobile = Boolean(person1Mobile.trim());
    const wifeHasMobile = Boolean(wifeMobile.trim());

    if (isCouple && !p1HasEmail && !wifeHasEmail) {
      setErrorMsg('Please provide an Email Address for at least one spouse.');
      return;
    }
    if (!isCouple && !p1HasEmail) {
      setErrorMsg('Please provide your Email Address so our team can coordinate with you.');
      return;
    }
    if (isCouple && !p1HasMobile && !wifeHasMobile) {
      setErrorMsg('Please provide a Mobile Number for at least one spouse.');
      return;
    }
    if (!isCouple && !p1HasMobile) {
      setErrorMsg('Please provide your Mobile Number so our team can coordinate with you.');
      return;
    }

    const formatContactBlock = (
      label: string,
      email: string,
      mobile: string,
      wa: boolean,
      viber: boolean,
      messenger: string
    ) => {
      if (!email.trim() && !mobile.trim() && !messenger.trim()) return null;
      const apps = [wa ? 'WhatsApp' : null, viber ? 'Viber' : null].filter(Boolean).join('/');
      return `${label}: ${mobile.trim() || '—'}${apps ? ` (${apps})` : ''} | Email: ${email.trim() || '—'} | Messenger: ${messenger.trim() || '—'}`;
    };

    const contactSummary = [
      formatContactBlock(
        isCouple ? 'Husband' : 'Clergy/Religious',
        person1Email,
        person1Mobile,
        person1WhatsApp,
        person1Viber,
        person1Messenger
      ),
      isCouple
        ? formatContactBlock(
            'Wife',
            wifeEmail,
            wifeMobile,
            wifeWhatsApp,
            wifeViber,
            wifeMessenger
          )
        : null,
    ]
      .filter(Boolean)
      .join(' • ');

    const effectiveDiscovery =
      discoveredHow === 'We were invited'
        ? discoveredInvitedBy.trim()
          ? `We were invited: ${discoveredInvitedBy.trim()}`
          : 'We were invited'
        : discoveredHow.trim() || 'Public Website Registration';
    const effectiveAnniv = anniversaryYear.trim();
    const effectivePerson1Religion =
      person1Religion === 'Others, please specify'
        ? person1ReligionOther.trim()
        : person1Religion.trim();
    const effectiveWifeReligion =
      wifeReligion === 'Others, please specify'
        ? wifeReligionOther.trim()
        : wifeReligion.trim();
    const effectiveP1Org =
      person1Org === 'Others, please specify'
        ? person1OrgOther.trim() || 'Others'
        : person1Org.trim() || 'None';
    const effectiveWifeOrg =
      wifeOrg === 'Others, please specify'
        ? wifeOrgOther.trim() || 'Others'
        : wifeOrg.trim() || 'None';

    const metaNotes = [
      `Status: ${relationshipStatus}`,
      `Consent by: ${consentFillerName.trim()}`,
      `H/Clergy Religion: ${effectivePerson1Religion || '—'}`,
      `H/Clergy Birth: ${person1Birthyear.trim() || '—'}`,
      `H/Clergy Org: ${effectiveP1Org}`,
      ...(isCouple
        ? [
            `Wife Religion: ${effectiveWifeReligion || '—'}`,
            `Wife Birth: ${wifeBirthyear.trim() || '—'}`,
            `Wife Org: ${effectiveWifeOrg}`,
          ]
        : []),
      ...(gcashRefNote.trim() ? [`Reservation Fee Note: ${gcashRefNote.trim()}`] : []),
      ...(gcashScreenshotName.trim() ? [`Transfer Screenshot: ${gcashScreenshotName.trim()}`] : []),
    ].join(' | ');

    const providedAnyPhone = Boolean(person1Mobile.trim() || wifeMobile.trim());

    const registrationId = `apply-${Date.now()}`;
    const submittedAt = new Date().toISOString();
    const weekendCode = formatWeekendName(selectedWeekend.startDate);
    const primaryEmail = person1Email.trim() || wifeEmail.trim();
    const primaryPhone = person1Mobile.trim() || wifeMobile.trim();
    const resolvedApplicantType: 'couple' | 'priest' | 'religious' = isCouple
      ? 'couple'
      : /priest/i.test(relationshipStatus)
        ? 'priest'
        : 'religious';

    setSubmitting(true);
    try {
      // Persist directly to Cloud Firestore (/publicWeekendApplications) so Pillar 1 & ZET
      // immediately see this registration in real time across all devices (works for guests & signed-in users).
      await submitPublicWeekendApplicationToFirestore({
        id: registrationId,
        weekendId: selectedWeekend.id,
        weekendTitle:
          formatWeekendTitleName(selectedWeekend.startDate) ||
          selectedWeekend.title ||
          'WWME Marriage Encounter Weekend',
        applicantType: resolvedApplicantType,
        husbandName: person1FullName.trim(),
        husbandNickname:
          person1Nickname.trim() || person1FullName.trim().split(/\s+/)[0] || undefined,
        wifeName: isCouple ? wifeFullName.trim() : '',
        wifeNickname: isCouple
          ? wifeNickname.trim() || wifeFullName.trim().split(/\s+/)[0] || undefined
          : undefined,
        anniversaryDate: effectiveAnniv || undefined,
        homeParish: '',
        cellphoneNumber: primaryPhone,
        email: primaryEmail,
        hasWhatsApp: person1WhatsApp || wifeWhatsApp,
        hasViber: person1Viber || wifeViber,
        messengerName: person1Messenger.trim() || wifeMessenger.trim(),
        retainPhonePostWeekend: false,
        remarks: `${effectiveDiscovery} · ${metaNotes}`,
        registeredBy: consentFillerName.trim() || person1FullName.trim(),
        submittedByUid: firebaseUser?.uid || undefined,
      });
    } catch (err) {
      console.error('Failed to save Weekend registration to Firestore:', err);
      setSubmitting(false);
      setErrorMsg(
        'We could not save your registration to the WWME DOP Portal right now. Please check your internet connection and try submitting again.'
      );
      return;
    }

    // Non-blocking registration confirmation email via Google Apps Script webhook
    // (R.A. 10173 Privacy Guard: sends only email, formatted couple/priest name, Weekend dates, and venue)
    if (typeof window !== 'undefined' && primaryEmail) {
      const confirmationCoupleName = isCouple
        ? formatCoupleName(
            person1Nickname.trim() || person1FullName.trim(),
            wifeNickname.trim() || wifeFullName.trim()
          )
        : person1FullName.trim();
      const confirmationWeekendDates = formatReadableWeekendDates(
        selectedWeekend.startDate,
        selectedWeekend.endDate
      );
      const confirmationWeekendVenue = selectedModeMeta.isVirtual
        ? 'Online Video Conference'
        : selectedWeekend.venueName;

      void fetch('/api/send-registration-email', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: primaryEmail,
          coupleName: confirmationCoupleName,
          weekendDates: confirmationWeekendDates,
          weekendVenue: confirmationWeekendVenue,
        }),
      }).catch(() => {
        // Graceful fallback: registration is already safely saved in Firestore
      });
    }

    addCandidate({
      weekendId: selectedWeekend.id,
      husbandName: person1FullName.trim(),
      husbandNickname:
        person1Nickname.trim() || person1FullName.trim().split(/\s+/)[0] || 'Participant',
      wifeName: isCouple ? wifeFullName.trim() : relationshipStatus,
      wifeNickname: isCouple
        ? wifeNickname.trim() || wifeFullName.trim().split(/\s+/)[0] || 'Wife'
        : 'Priest / Religious',
      contactNumber: contactSummary,
      homeParish: '',
      weddingAnniversary: effectiveAnniv,
      dietaryRestrictions: 'None',
      medicalMobilityNotes: metaNotes,
      roomNumber: selectedModeMeta.requiresLodging ? 'TBD' : 'N/A',
      regFeeStatus: gcashRefNote.trim() || gcashScreenshotName.trim() ? 'partial' : 'pending',
      amountPaid: 0,
      palancaReceived: false,
      pipelineStage: 'inquired',
      sponsorCouple: effectiveDiscovery,
      loveLetterCount: 0,
      checkedIn: false,
      nametagIssued: false,
      roomKeyIssued: false,
      userProvidedPhone: providedAnyPhone,
      userProvidedAddress: false,
      retainPhonePostWeekend: false,
    });

    const rowValues: string[] = isCouple
      ? [
          registrationId,
          submittedAt,
          'YES (RA 10173)',
          consentFillerName.trim(),
          effectiveDiscovery,
          selectedWeekend.id,
          weekendCode,
          selectedModeMeta.label,
          relationshipStatus,
          effectiveAnniv,
          '',
          person1FullName.trim(),
          person1Nickname.trim(),
          effectivePerson1Religion,
          person1Birthyear.trim(),
          effectiveP1Org,
          person1Email.trim(),
          person1Mobile.trim(),
          person1WhatsApp ? 'Yes' : 'No',
          person1Viber ? 'Yes' : 'No',
          person1Messenger.trim(),
          wifeFullName.trim(),
          wifeNickname.trim(),
          effectiveWifeReligion,
          wifeBirthyear.trim(),
          effectiveWifeOrg,
          wifeEmail.trim(),
          wifeMobile.trim(),
          wifeWhatsApp ? 'Yes' : 'No',
          wifeViber ? 'Yes' : 'No',
          wifeMessenger.trim(),
          gcashRefNote.trim(),
        ]
      : [
          registrationId,
          submittedAt,
          'YES (RA 10173)',
          consentFillerName.trim(),
          effectiveDiscovery,
          selectedWeekend.id,
          weekendCode,
          selectedModeMeta.label,
          relationshipStatus,
          effectiveAnniv,
          '',
          person1FullName.trim(),
          person1Nickname.trim(),
          effectivePerson1Religion,
          person1Birthyear.trim(),
          effectiveP1Org,
          person1Email.trim(),
          person1Mobile.trim(),
          person1WhatsApp ? 'Yes' : 'No',
          person1Viber ? 'Yes' : 'No',
          person1Messenger.trim(),
          gcashRefNote.trim(),
        ];

    const scheduleLabel = formatGoogleFormsScheduleLabel(
      selectedWeekend.startDate,
      selectedWeekend.endDate,
      selectedWeekend.venueName
    );
    const formsRowValues: string[] = [
      formatGoogleFormsTimestamp(submittedAt),
      'I/We give my/our consent',
      consentFillerName.trim() || person1FullName.trim(),
      effectiveDiscovery || 'WWME DOP Web Portal (/apply)',
      scheduleLabel,
      toCanonicalFormsApplicantType(isCouple, relationshipStatus),
      effectiveAnniv,
      person1FullName.trim(),
      person1Nickname.trim(),
      effectivePerson1Religion,
      person1Birthyear.trim(),
      person1Mobile.trim(),
      person1Messenger.trim(),
      '',
      effectiveP1Org,
      isCouple ? wifeFullName.trim() : '',
      isCouple ? wifeNickname.trim() : '',
      isCouple ? effectiveWifeReligion : '',
      isCouple ? wifeBirthyear.trim() : '',
      isCouple ? wifeMobile.trim() : '',
      isCouple ? wifeMessenger.trim() : '',
      isCouple ? effectiveWifeOrg : '',
    ];

    setPreparedSheetPayload({
      applicantType,
      registrationId,
      weekendId: selectedWeekend.id,
      weekendCode,
      changedBy: consentFillerName.trim() || 'public_applicant',
      rowValues,
      husbandName: person1FullName.trim(),
      wifeName: isCouple ? wifeFullName.trim() : '',
      scheduleYearMonth: selectedWeekend.startDate.slice(0, 7),
      formsRowValues,
      applicantLabel: isCouple
        ? `${person1FullName.trim()} & ${wifeFullName.trim()}`
        : person1FullName.trim(),
      recordSummary: {
        registration_id: registrationId,
        weekend_code: weekendCode,
        conducted_mode: selectedModeMeta.label,
        applicant: isCouple
          ? `${person1FullName.trim()} & ${wifeFullName.trim()}`
          : person1FullName.trim(),
      },
    });
    setSheetSyncStatus({
      tone: 'info',
      message: 'Syncing your registration to WWME DOP Master Directory (Form responses 1)…',
    });

    // Auto-push every submission to the Master Directory ("Form responses 1") sheet.
    // Uses the applicant's Google token if connected; otherwise (or if expired) the
    // server falls back to the service account (GOOGLE_SERVICE_ACCOUNT_* env vars).
    if (typeof window !== 'undefined') {
      const autoHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
      if (googleAccessToken) autoHeaders.Authorization = `Bearer ${googleAccessToken}`;
      fetch('/api/sheets/registrations', {
        method: 'POST',
        credentials: 'same-origin',
        headers: autoHeaders,
        body: JSON.stringify({
          applicantType,
          registrationId,
          weekendId: selectedWeekend.id,
          changedBy: consentFillerName.trim() || 'public_applicant',
          rowValues,
          husbandName: person1FullName.trim(),
          wifeName: isCouple ? wifeFullName.trim() : '',
          scheduleYearMonth: selectedWeekend.startDate.slice(0, 7),
          formsRowValues,
          recordSummary: { registration_id: registrationId, weekend_code: weekendCode },
        }),
      })
        .then(async (res) => {
          const data = (await res.json().catch(() => ({}))) as {
            ok?: boolean;
            formsSyncedCount?: number;
            formsSkippedCount?: number;
            formsUpdatedRange?: string;
            formsErrorDetail?: string;
            error?: string;
          };
          if (res.ok && data.ok && (data.formsSyncedCount ?? 0) > 0) {
            const rangeNote = data.formsUpdatedRange ? ` (${data.formsUpdatedRange})` : '';
            setSheetSyncStatus({
              tone: 'success',
              message: `Recorded in WWME DOP Master Directory → Form responses 1${rangeNote}.`,
              showSheetLink: true,
            });
          } else if (res.ok && data.ok && (data.formsSkippedCount ?? 0) > 0) {
            setSheetSyncStatus({
              tone: 'info',
              message:
                'A registration with this name for this Weekend is already in Form responses 1 (duplicate skipped).',
              showSheetLink: true,
            });
          } else {
            const detail =
              data.formsErrorDetail ||
              data.error ||
              `Auto-sync returned HTTP ${res.status}.`;
            console.warn('[apply] auto sheet push did not complete:', res.status, detail);
            setSheetSyncStatus({
              tone: 'error',
              message: `Auto-sync to Google Sheet did not complete: ${detail}`,
            });
          }
        })
        .catch((err) => {
          console.warn('[apply] auto sheet push failed:', err);
          setSheetSyncStatus({
            tone: 'error',
            message: `Auto-sync request failed: ${err instanceof Error ? err.message : 'network error'}`,
          });
        });
    }

    if (typeof window !== 'undefined') {

      // Dispatch configured ZET & Board notifications (Default: Email to ZET, In-App to Pillar 1, plus any WhatsApp/Messenger/SMS enabled)
      const applicantDisplay = isCouple
        ? `${person1Nickname.trim() || person1FullName.trim()} ❤️ ${wifeNickname.trim() || wifeFullName.trim()}`
        : person1FullName.trim();
      const subscribedPrefs = Object.values(boardNotificationPrefs).filter(
        (pref) => pref.notifyOnWeekendRegistration
      );
      const inAppRoles = subscribedPrefs
        .filter((pref) => pref.channels.in_app)
        .map((pref) => pref.roleKey);
      const activeChannelsSet = new Set<
        'email' | 'in_app' | 'whatsapp' | 'messenger' | 'sms'
      >();
      for (const pref of subscribedPrefs) {
        (
          ['email', 'in_app', 'whatsapp', 'messenger', 'sms'] as const
        ).forEach((ch) => {
          if (pref.channels[ch]) activeChannelsSet.add(ch);
        });
      }

      if (inAppRoles.length > 0) {
        addPortalNotification({
          recipientRoles: inAppRoles,
          eventType: 'weekend_registration',
          title: `New Weekend Registration — ${weekendCode}`,
          message: `${applicantDisplay} registered for ${weekendCode} (${selectedModeMeta.label}).`,
          applicantName: applicantDisplay,
          weekendCode,
          href: `/weekends/${selectedWeekend.id}/pre-weekend`,
          channelsDispatched: Array.from(activeChannelsSet),
        });
      }

      fetch('/api/notifications/weekend-registration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicantType,
          applicantName: applicantDisplay,
          weekendCode,
          weekendVenue: selectedWeekend.venueName,
          conductedMode: selectedModeMeta.label,
          homeParishOrCity: '',
          contactSummary,
          registrationId,
          recipients: subscribedPrefs,
        }),
      }).catch(() => {});
    }

    setSubmitting(false);
    setSubmitted(true);
  };

  const handleRequestPushToGoogleSheet = async () => {
    if (!preparedSheetPayload) return;
    setSheetSyncStatus(null);
    if (!googleAccessToken) {
      setConnectingSheets(true);
      const connected = await connectGoogleSheets();
      setConnectingSheets(false);
      if (!connected.ok || !connected.accessToken) {
        setSheetSyncStatus({
          tone: 'error',
          message:
            connected.error ||
            'Please connect a Google account with Editor access to push this registration to Google Sheets.',
        });
        return;
      }
    }
    setPushConfirmOpen(true);
  };

  const handleConfirmPushToGoogleSheet = async () => {
    if (!preparedSheetPayload || pushingToSheet) return;
    setPushingToSheet(true);
    try {
      let token = googleAccessToken;
      if (!token) {
        setConnectingSheets(true);
        const connected = await connectGoogleSheets();
        setConnectingSheets(false);
        if (!connected.ok || !connected.accessToken) {
          setPushConfirmOpen(false);
          setSheetSyncStatus({
            tone: 'error',
            message: connected.error || 'Please connect Google Sheets first.',
          });
          return;
        }
        token = connected.accessToken;
      }

      const activeUser = auth.currentUser ?? firebaseUser;
      const idToken = activeUser ? await activeUser.getIdToken().catch(() => null) : null;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      };
      if (idToken) headers['x-firebase-id-token'] = idToken;

      const res = await fetch('/api/sheets/registrations', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({
          applicantType: preparedSheetPayload.applicantType,
          registrationId: preparedSheetPayload.registrationId,
          weekendId: preparedSheetPayload.weekendId,
          changedBy: preparedSheetPayload.changedBy,
          rowValues: preparedSheetPayload.rowValues,
          husbandName: preparedSheetPayload.husbandName,
          wifeName: preparedSheetPayload.wifeName,
          scheduleYearMonth: preparedSheetPayload.scheduleYearMonth,
          formsRowValues: preparedSheetPayload.formsRowValues,
          recordSummary: preparedSheetPayload.recordSummary,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        synced?: boolean;
        needsReconnect?: boolean;
        masterAccessDenied?: boolean;
        formsSyncedCount?: number;
        formsSkippedCount?: number;
        formsAccessDenied?: boolean;
        formsErrorDetail?: string;
        formsUpdatedRange?: string;
        error?: string;
      };

      setPushConfirmOpen(false);

      if (!res.ok || !data.ok) {
        if (data.needsReconnect) clearGoogleAccessToken();
        setSheetSyncStatus({
          tone: 'error',
          message:
            data.error ||
            data.formsErrorDetail ||
            'Could not write to Google Sheets. Please reconnect with a Google account that has Editor access.',
        });
        return;
      }

      if (data.formsAccessDenied) {
        if (data.needsReconnect) clearGoogleAccessToken();
        setSheetSyncStatus({
          tone: 'error',
          message: `Registration Form Responses Sheet rejected the write (${data.formsErrorDetail || 'Editor permission required'}). Please make sure your connected Google account has Editor access to that Sheet.`,
          showSheetLink: true,
        });
        return;
      }

      if (data.formsSyncedCount && data.formsSyncedCount > 0) {
        const rangeSuffix = data.formsUpdatedRange ? ` (${data.formsUpdatedRange})` : '';
        setSheetSyncStatus({
          tone: 'success',
          message: `Pushed to WWME DOP Master Directory → Form responses 1${rangeSuffix}!`,
          showSheetLink: true,
        });
      } else if (data.formsSkippedCount && data.formsSkippedCount > 0) {
        setSheetSyncStatus({
          tone: 'info',
          message:
            'A matching registration for this couple/priest on this Weekend schedule is already present in the Registration Form Responses Sheet (duplicate skipped).',
          showSheetLink: true,
        });
      } else {
        setSheetSyncStatus({
          tone: 'success',
          message: 'Registration synced to Google Sheets.',
          showSheetLink: true,
        });
      }
    } catch {
      setPushConfirmOpen(false);
      setSheetSyncStatus({
        tone: 'error',
        message: 'Could not reach Google Sheets right now. Please check your connection and try again.',
      });
    } finally {
      setPushingToSheet(false);
    }
  };

  if (submitted && selectedWeekend) {
    const thankYouName = isCouple
      ? formatCoupleName(
          person1Nickname.trim() || person1FullName.trim().split(/\s+/)[0],
          wifeNickname.trim() || wifeFullName.trim().split(/\s+/)[0]
        )
      : person1FullName.trim();
    const confirmationRecipientEmail = person1Email.trim() || wifeEmail.trim();

    return (
      <div className="mx-auto max-w-lg px-4 py-12 sm:py-16">
        <Card className="rounded-2xl border border-gray-200 bg-white p-8 text-center space-y-5">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[#00A3AD]" />
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#CB333B]">
              WWME Philippines • Diocese of Parañaque
            </p>
            <h1 className="font-heading text-2xl font-medium text-[#53565A]">
              Thank you, {thankYouName}
            </h1>
            <p className="text-sm text-[#53565A]/80 leading-relaxed">
              Your Weekend registration for{' '}
              <strong className="text-[#53565A]">
                {formatWeekendTitleName(selectedWeekend.startDate)} Weekend
              </strong>{' '}
              ({selectedWeekend.startDate} to {selectedWeekend.endDate}) has been saved to the WWME
              DOP Portal. A confirmation email is on its way to{' '}
              <strong className="text-[#53565A] break-all">{confirmationRecipientEmail}</strong>, and
              our team will reach out shortly with next steps.
            </p>
          </div>

          {selectedMode !== 'live_in_2day' && (
            <div className="rounded-xl bg-[#FAFAF8] border border-gray-100 p-4 text-left text-xs text-[#53565A]/85 space-y-1">
              <p className="font-semibold text-[#53565A]">{selectedModeMeta.label}</p>
              <p>{MODE_GUEST_EXPLANATIONS[selectedMode]}</p>
            </div>
          )}

          {/* Explicit Google Sheets Sync Control (requires user Google OAuth + confirmation) */}
          {preparedSheetPayload && (
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 text-left space-y-3">
              <div className="flex items-start gap-2.5">
                <FileSpreadsheet className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                <div className="space-y-0.5 text-xs">
                  <p className="font-semibold text-[#53565A]">
                    Push to Google Sheet (Coordinators / Testing)
                  </p>
                  <p className="text-[11px] text-[#53565A]/75 leading-relaxed">
                    Your sign-up is already live in the Portal for Pillar 1 &amp; ZET. To also
                    append it immediately to{' '}
                    <strong>WWME DOP Master Directory (Form responses 1)</strong>,
                    connect a Google account with Editor access below (or push all sign-ups together
                    from the Weekend Workspace).
                  </p>
                </div>
              </div>

              {sheetSyncStatus && (
                <div
                  className={`rounded-lg border px-3 py-2 text-[11px] leading-relaxed space-y-1.5 ${
                    sheetSyncStatus.tone === 'success'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                      : sheetSyncStatus.tone === 'info'
                        ? 'border-amber-300 bg-amber-50 text-amber-900'
                        : 'border-red-200 bg-red-50 text-[#CB333B]'
                  }`}
                >
                  <p className="font-medium">{sheetSyncStatus.message}</p>
                  {sheetSyncStatus.showSheetLink && (
                    <a
                      href={FORMS_RESPONSES_SHEET_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"
                    >
                      Open Registration Form Responses Sheet
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {!hasGoogleSheetsAccess ? (
                  <ConnectGoogleSheetsButton
                    compact
                    connected={false}
                    busy={connectingSheets}
                    onClick={() => void handleRequestPushToGoogleSheet()}
                  />
                ) : (
                  <button
                    type="button"
                    disabled={pushingToSheet || connectingSheets}
                    onClick={() => void handleRequestPushToGoogleSheet()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 transition-colors"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {pushingToSheet ? 'Pushing to Sheet…' : 'Push This Sign-Up to Google Sheet'}
                  </button>
                )}
                <a
                  href={FORMS_RESPONSES_SHEET_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-[11px] font-medium text-[#53565A] hover:bg-gray-50 transition-colors"
                >
                  View Sheet
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setSheetSyncStatus(null);
              }}
              className="cursor-pointer rounded-full border border-gray-200 px-5 py-2.5 text-xs font-medium text-[#53565A] hover:bg-gray-50 transition-colors"
            >
              Submit Another Registration
            </button>
            <Link
              href="/"
              className="rounded-full bg-[#CB333B] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#B02A31] transition-colors"
            >
              Return Home
            </Link>
          </div>
        </Card>

        <GoogleSheetsWriteConfirmModal
          open={pushConfirmOpen}
          title="Push This Registration to Google Sheet?"
          spreadsheetLabel="WWME DOP Master Directory"
          tabsLabel="Form responses 1 (A:V)"
          summaryLines={[
            `Appends 1 new registration row for ${preparedSheetPayload?.applicantLabel ?? thankYouName} (${preparedSheetPayload?.weekendCode ?? ''}).`,
            'Writes in exact 22-column Google Forms layout (A:V) to the Registration Form Responses Sheet.',
            'Duplicate entries for the same Weekend schedule are skipped automatically.',
          ]}
          previewItems={preparedSheetPayload ? [preparedSheetPayload.applicantLabel] : []}
          busy={pushingToSheet}
          onConfirm={() => void handleConfirmPushToGoogleSheet()}
          onCancel={() => setPushConfirmOpen(false)}
        />
      </div>
    );
  }

  const inputClass =
    'w-full min-w-0 min-h-[44px] rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#53565A] placeholder:text-gray-400 focus:border-[#CB333B] focus:outline-none disabled:bg-gray-50 disabled:text-gray-400';

  return (
    <div className="mx-auto max-w-2xl px-2.5 sm:px-4 py-6 sm:py-12 space-y-6 sm:space-y-8">
      {/* Minimalist www.wwme.ph Inspired Header */}
      <header className="text-center space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#CB333B]">
          wwme philippines • diocese of parañaque
        </p>
        <h1 className="font-heading text-3xl sm:text-4xl font-light tracking-tight text-[#53565A]">
          Weekend Registration Form
        </h1>
        <p className="text-sm text-[#53565A]/75 max-w-lg mx-auto leading-relaxed">
          Live your best life in love. Open to married couples, priests, deacons, brothers, and
          sisters — no login required.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-8 shadow-2xs space-y-6 sm:space-y-7"
      >
        {errorMsg && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-[#CB333B]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 1. Participant's Consent */}
        <section className="space-y-3.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#53565A]">
            1. Participant&apos;s Consent *
          </p>
          <div className="rounded-xl bg-[#FAFAF8] px-3.5 py-3 sm:p-4 text-xs text-[#53565A]/90 leading-relaxed space-y-2">
            <p className="font-semibold uppercase tracking-wide text-[#53565A]">
              DATA PRIVACY POLICY:
            </p>
            <p>
              WWME Philippines recognizes its responsibilities under the R.A. No. 10173 (Data
              Privacy Act of 2012) and its Implementing Rules &amp; Regulations (IRR), with
              respect to the data it collects, records, organizes, updates, uses, consolidates or
              destroys. Furthermore, the information collected and stored shall only be used for
              reference information of participants in the WWME Philippines weekends. WWME
              Philippines shall not disclose any personal information without their consent.
            </p>
            <p>
              For inquiries regarding privacy policy, please email{' '}
              <a
                href="mailto:wwmedop.snc@gmail.com"
                className="font-semibold text-[#007a82] underline underline-offset-2 break-all"
              >
                wwmedop.snc@gmail.com
              </a>
              .
            </p>
            <p className="font-medium text-[#53565A]">
              Note: As this form requests you to input sensitive private information as per R.A.
              No. 10173 (Data Privacy Act), giving one&apos;s consent is necessary to proceed
              using this form.
            </p>
          </div>
          <label className="flex items-start gap-3 cursor-pointer text-xs text-[#53565A]/90 leading-relaxed">
            <input
              type="checkbox"
              required
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-[#CB333B] shrink-0"
            />
            <span>
              I/We have read WWME Philippines&apos;{' '}
              <button
                type="button"
                onClick={openPrivacyModal}
                className="cursor-pointer font-semibold text-[#CB333B] underline underline-offset-2"
              >
                Data Privacy Policy
              </button>{' '}
              (in accordance with{' '}
              <a
                href="https://privacy.gov.ph/data-privacy-act/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#007a82] underline underline-offset-2"
              >
                RA 10173 ↗
              </a>
              ) and give my/our consent to process my/our personal data for registration to the
              WWME Philippines Weekend.
            </span>
          </label>
          <div>
            <label className="mb-1 block text-xs text-[#53565A]/80">
              Name of Person Giving Consent &amp; Filling Up This Form (First Name, MI, Last Name) *
            </label>
            <input
              type="text"
              required
              value={consentFillerName}
              onChange={(e) => setConsentFillerName(e.target.value)}
              placeholder="First Name, Middle Initial, Last Name"
              className={inputClass}
            />
          </div>
        </section>

        {/* 2. Preferred Schedule, Mode Explanation & General Info */}
        <section className="space-y-4 border-t border-gray-100 pt-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#53565A]">
            2. Preferred Weekend Schedule &amp; Applicant Info
          </p>

          {/* Applicant Type Toggle */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 rounded-xl bg-[#FAFAF8] p-1 border border-gray-200/70">
            <button
              type="button"
              onClick={() => handleApplicantTypeChange('couple')}
              className={`min-h-[44px] cursor-pointer rounded-lg py-2.5 px-3 text-xs font-semibold transition-all ${
                isCouple
                  ? 'bg-white text-[#CB333B] shadow-2xs border border-gray-200/80'
                  : 'text-[#53565A]/70 hover:text-[#53565A]'
              }`}
            >
              Married Couple
            </button>
            <button
              type="button"
              onClick={() => handleApplicantTypeChange('clergy_religious')}
              className={`min-h-[44px] cursor-pointer rounded-lg py-2.5 px-3 text-xs font-semibold transition-all ${
                !isCouple
                  ? 'bg-white text-[#CB333B] shadow-2xs border border-gray-200/80'
                  : 'text-[#53565A]/70 hover:text-[#53565A]'
              }`}
            >
              Priest / Deacon / Brother / Sister
            </button>
          </div>

          {/* Schedule Dropdown */}
          <div className="space-y-1.5">
            <label htmlFor="preferred-weekend-schedule" className="block text-xs text-[#53565A]/80">
              Kindly choose your preferred schedule *
            </label>
            <select
              id="preferred-weekend-schedule"
              required
              value={selectedWeekend?.id ?? ''}
              onChange={(e) => setSelectedWeekendId(e.target.value)}
              className={inputClass}
            >
              {availableWeekends.map((w) => {
                const mode = resolveWeekendMode(w);
                const meta = WEEKEND_MODE_META[mode];
                const venueLabel = meta.isVirtual ? 'Online Video Conference' : w.venueName;
                const modeSuffix = mode !== 'live_in_2day' ? ` · ${meta.label}` : '';
                return (
                  <option key={w.id} value={w.id}>
                    {formatWeekendName(w.startDate)} ({w.startDate} to {w.endDate}) — {venueLabel}
                    {modeSuffix}
                  </option>
                );
              })}
            </select>
            {selectedWeekend && (
              <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#53565A]/75">
                <span>
                  {selectedWeekend.startDate} to {selectedWeekend.endDate}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  {selectedModeMeta.isVirtual ? (
                    <Video className="h-3 w-3 shrink-0 text-[#00A3AD]" />
                  ) : (
                    <MapPin className="h-3 w-3 shrink-0 text-[#CB333B]" />
                  )}
                  <span>
                    {selectedModeMeta.isVirtual
                      ? 'Online Video Conference'
                      : selectedWeekend.venueName}
                  </span>
                </span>
              </p>
            )}
            {selectedWeekend && selectedMode !== 'live_in_2day' && (
              <div className="rounded-xl bg-[#FAFAF8] border border-gray-200/70 px-3.5 py-2.5 text-xs text-[#53565A]/85 leading-relaxed">
                <p className="font-semibold text-[#53565A]">
                  About this format — {selectedModeMeta.label}
                </p>
                <p className="mt-0.5">{MODE_GUEST_EXPLANATIONS[selectedMode]}</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Status */}
            <div className="space-y-1">
              <label className="block text-xs text-[#53565A]/80">Status</label>
              <select
                value={relationshipStatus}
                onChange={(e) => setRelationshipStatus(e.target.value)}
                className={inputClass}
              >
                {(isCouple ? COUPLE_STATUS_OPTIONS : CLERGY_STATUS_OPTIONS).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {/* Wedding / Ordination / Vows Anniversary Date (Mandatory) */}
            <div className="space-y-1">
              <label className="block text-xs text-[#53565A]/80">
                {isCouple
                  ? 'Wedding Anniversary Date *'
                  : 'Ordination / Vows Anniversary Date *'}
              </label>
              <input
                type="text"
                required
                value={anniversaryYear}
                onChange={(e) => setAnniversaryYear(e.target.value)}
                placeholder="e.g., 2012, June 2012, or June 14, 2012"
                className={inputClass}
              />
              {describeFuzzyDate(anniversaryYear).recognized && (
                <p className="text-[11px] font-medium text-[#007a82]">
                  ✓ {describeFuzzyDate(anniversaryYear).label}
                </p>
              )}
            </div>

            {/* Discovery / Invited By */}
            <div className="md:col-span-2 space-y-2">
              <label className="block text-xs text-[#53565A]/80">
                How did you discover WWME / Who invited you?
              </label>
              <select
                value={discoveredHow}
                onChange={(e) => {
                  setDiscoveredHow(e.target.value);
                  if (e.target.value !== 'We were invited') setDiscoveredInvitedBy('');
                }}
                className={inputClass}
              >
                <option value="">Select how you discovered WWME…</option>
                {DISCOVERY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {discoveredHow === 'We were invited' && (
                <input
                  type="text"
                  value={discoveredInvitedBy}
                  onChange={(e) => setDiscoveredInvitedBy(e.target.value)}
                  placeholder="Please specify who invited you (couple, priest, or parish)"
                  className={inputClass}
                />
              )}
            </div>
          </div>
        </section>

        {/* 3. Husband / Priest / Deacon / Brother / Sister Details */}
        <section className="space-y-4 border-t border-gray-100 pt-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#CB333B]">
              {isCouple
                ? '3. Husband Details'
                : '3. Priest / Deacon / Brother / Sister Details'}
            </p>
            <p className="mt-1 text-xs text-[#53565A]/70">
              {isCouple
                ? 'Email Address and Mobile Number are required for at least one spouse so our team can coordinate Weekend details with you.'
                : 'Your Email Address and Mobile Number are required so we can send retreat details and coordinate with you.'}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2 space-y-1">
              <label className="block text-xs text-[#53565A]/80">
                {isCouple
                  ? 'Full Name of Husband (Title, First Name, MI, Last Name) *'
                  : 'Full Name (Title, First Name, MI, Last Name) *'}
              </label>
              <input
                type="text"
                required
                value={person1FullName}
                onChange={(e) => setPerson1FullName(e.target.value)}
                placeholder={isCouple ? 'e.g., Juan M. Dela Cruz' : 'e.g., Rev. Fr. Paolo R. Reyes'}
                className={inputClass}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs text-[#53565A]/80">Nickname *</label>
              <input
                type="text"
                required
                value={person1Nickname}
                onChange={(e) => setPerson1Nickname(e.target.value)}
                placeholder="Preferred nickname"
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-[#53565A]/80">Religion *</label>
              <select
                required
                value={person1Religion}
                onChange={(e) => {
                  setPerson1Religion(e.target.value);
                  if (e.target.value !== 'Others, please specify') setPerson1ReligionOther('');
                }}
                className={inputClass}
              >
                {RELIGION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {person1Religion === 'Others, please specify' && (
                <input
                  type="text"
                  required
                  value={person1ReligionOther}
                  onChange={(e) => setPerson1ReligionOther(e.target.value)}
                  placeholder="Please specify your religion *"
                  className={inputClass}
                />
              )}
            </div>

            <div className="space-y-1">
              <label className="block text-xs text-[#53565A]/80">Birth Date *</label>
              <input
                type="text"
                required
                value={person1Birthyear}
                onChange={(e) => setPerson1Birthyear(e.target.value)}
                placeholder="e.g., 1982, March 1982, or March 15, 1982"
                className={inputClass}
              />
              {describeFuzzyDate(person1Birthyear).recognized && (
                <p className="text-[11px] font-medium text-[#007a82]">
                  ✓ {describeFuzzyDate(person1Birthyear).label}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-[#53565A]/80">
                Organization / Movement Affiliation
              </label>
              <select
                value={person1Org}
                onChange={(e) => {
                  setPerson1Org(e.target.value);
                  if (e.target.value !== 'Others, please specify') setPerson1OrgOther('');
                }}
                className={inputClass}
              >
                <option value="">None / Not Applicable</option>
                {ORGANIZATION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {person1Org === 'Others, please specify' && (
                <input
                  type="text"
                  value={person1OrgOther}
                  onChange={(e) => setPerson1OrgOther(e.target.value)}
                  placeholder="Please specify your organization / movement"
                  className={inputClass}
                />
              )}
            </div>

            <div className="space-y-1">
              <label className="block text-xs text-[#53565A]/80">
                Email Address *
              </label>
              <input
                type="email"
                value={person1Email}
                onChange={(e) => setPerson1Email(e.target.value)}
                placeholder="email@example.com"
                className={inputClass}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs text-[#53565A]/80">
                Facebook Messenger ID / Name
              </label>
              <input
                type="text"
                value={person1Messenger}
                onChange={(e) => setPerson1Messenger(e.target.value)}
                placeholder="for sending event details and responding to questions you might have"
                className={inputClass}
              />
            </div>

            <div className="md:col-span-2 space-y-2">
              <label className="block text-xs text-[#53565A]/80">
                Mobile Number *
              </label>
              <PhoneInputWithCountryCode
                ariaLabel={isCouple ? 'Husband mobile number' : 'Mobile number'}
                required={isCouple ? !wifeMobile.trim() : true}
                value={person1Mobile}
                onChange={setPerson1Mobile}
                placeholder="Mobile number for Weekend coordination"
              />
              <div className="flex flex-wrap items-center gap-5 text-xs text-[#53565A]/80">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={person1WhatsApp}
                    onChange={(e) => setPerson1WhatsApp(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 accent-[#00A3AD]"
                  />
                  <span>Also on WhatsApp</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={person1Viber}
                    onChange={(e) => setPerson1Viber(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 accent-[#00A3AD]"
                  />
                  <span>Also on Viber</span>
                </label>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Wife Details (Couples only) */}
        {isCouple && (
          <section className="space-y-4 border-t border-gray-100 pt-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7000]">
                4. Wife Details
              </p>
              <p className="mt-1 text-xs text-[#53565A]/70">
                Wife&apos;s contact fields are optional if Husband&apos;s Email, Mobile &amp;
                Messenger are provided above (and vice versa).
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="md:col-span-2 space-y-1">
                <label className="block text-xs text-[#53565A]/80">
                  Full Name of Wife (Title, First Name, MI, Last Name) *
                </label>
                <input
                  type="text"
                  required
                  value={wifeFullName}
                  onChange={(e) => setWifeFullName(e.target.value)}
                  placeholder="e.g., Maria S. Santos (own or married surname)"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs text-[#53565A]/80">Nickname *</label>
                <input
                  type="text"
                  required={isCouple}
                  value={wifeNickname}
                  onChange={(e) => setWifeNickname(e.target.value)}
                  placeholder="Preferred nickname"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs text-[#53565A]/80">Religion *</label>
                <select
                  required={isCouple}
                  value={wifeReligion}
                  onChange={(e) => {
                    setWifeReligion(e.target.value);
                    if (e.target.value !== 'Others, please specify') setWifeReligionOther('');
                  }}
                  className={inputClass}
                >
                  {RELIGION_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                {wifeReligion === 'Others, please specify' && (
                  <input
                    type="text"
                    required={isCouple}
                    value={wifeReligionOther}
                    onChange={(e) => setWifeReligionOther(e.target.value)}
                    placeholder="Please specify wife's religion *"
                    className={inputClass}
                  />
                )}
              </div>

              <div className="space-y-1">
                <label className="block text-xs text-[#53565A]/80">Birth Date *</label>
                <input
                  type="text"
                  required={isCouple}
                  value={wifeBirthyear}
                  onChange={(e) => setWifeBirthyear(e.target.value)}
                  placeholder="e.g., 1984, Oct 1984, or Oct 8, 1984"
                  className={inputClass}
                />
                {describeFuzzyDate(wifeBirthyear).recognized && (
                  <p className="text-[11px] font-medium text-[#007a82]">
                    ✓ {describeFuzzyDate(wifeBirthyear).label}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs text-[#53565A]/80">
                  Organization / Movement Affiliation
                </label>
                <select
                  value={wifeOrg}
                  onChange={(e) => {
                    setWifeOrg(e.target.value);
                    if (e.target.value !== 'Others, please specify') setWifeOrgOther('');
                  }}
                  className={inputClass}
                >
                  <option value="">None / Not Applicable</option>
                  {ORGANIZATION_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                {wifeOrg === 'Others, please specify' && (
                  <input
                    type="text"
                    value={wifeOrgOther}
                    onChange={(e) => setWifeOrgOther(e.target.value)}
                    placeholder="Please specify wife's organization / movement"
                    className={inputClass}
                  />
                )}
              </div>

              <div className="space-y-1">
                <label className="block text-xs text-[#53565A]/80">Email Address</label>
                <input
                  type="email"
                  value={wifeEmail}
                  onChange={(e) => setWifeEmail(e.target.value)}
                  placeholder="email@example.com (optional if husband's provided)"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs text-[#53565A]/80">
                  Facebook Messenger ID / Name
                </label>
                <input
                  type="text"
                  value={wifeMessenger}
                  onChange={(e) => setWifeMessenger(e.target.value)}
                  placeholder="for sending event details and responding to questions you might have"
                  className={inputClass}
                />
              </div>

              <div className="md:col-span-2 space-y-2">
                <label className="block text-xs text-[#53565A]/80">
                  Mobile Number
                </label>
                <PhoneInputWithCountryCode
                  ariaLabel="Wife mobile number"
                  value={wifeMobile}
                  onChange={setWifeMobile}
                  placeholder="Mobile number (optional if husband's provided)"
                />
                <div className="flex flex-wrap items-center gap-5 text-xs text-[#53565A]/80">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={wifeWhatsApp}
                      onChange={(e) => setWifeWhatsApp(e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300 accent-[#00A3AD]"
                    />
                    <span>Also on WhatsApp</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={wifeViber}
                      onChange={(e) => setWifeViber(e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300 accent-[#00A3AD]"
                    />
                    <span>Also on Viber</span>
                  </label>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 5. Reservation Fee Instructions (Official WWME DOP Form) */}
        <section className="space-y-3 border-t border-gray-100 pt-6">
          <div className="rounded-xl border border-[#F0B323]/45 bg-[#F0B323]/[0.08] p-4 sm:p-5 text-xs text-amber-950 space-y-3 leading-relaxed">
            <p className="font-semibold flex items-center gap-1.5 text-sm">
              <ShieldCheck className="h-4 w-4 text-amber-700 shrink-0" />
              Reservation Fee (₱1,000.00 per person)
            </p>
            <div className="space-y-2 text-xs text-amber-950/90">
              <p>
                WWME weekends are open to couples, priests and religious. Retreat fee usually costs
                6,000 to 8,000 per couple for the accommodations, meals and snacks, as well as the
                retreat materials.
              </p>
              <p>
                No one is denied to experience the weekend. If you are anxious about finances, send
                us a message so we can assist you on the steps to be able to attend the retreat.
              </p>
            </div>
            <div className="space-y-2 border-t border-amber-900/15 pt-3 text-xs text-amber-950/90">
              <p>
                We are asking for a reservation fee of{' '}
                <strong>one thousand pesos (P1000.00) per person</strong> to book your slot for the
                weekend venue. We accept payment made to{' '}
                <strong>GCASH 09690361341 (Clarissa A)</strong>. You can also scan the QR code for
                faster transaction. Please upload screenshot of transfer here or send to{' '}
                <a
                  href="mailto:wwmedop.snc@gmail.com"
                  className="font-semibold underline underline-offset-2"
                >
                  wwmedop.snc@gmail.com
                </a>
                .
              </p>
              <p className="font-semibold">Thank you so much!</p>
            </div>
            <div className="flex flex-col items-center justify-center rounded-xl border border-amber-200/80 bg-white p-3">
              <img
                src="/images/gcash-qr-andrade.jpg"
                alt="WWME DOP GCash QR Code — Clarissa A. (09690361341)"
                className="w-full max-w-[260px] h-auto rounded-lg object-contain"
              />
            </div>
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-amber-400 bg-white/80 px-3.5 py-2.5 text-xs font-medium text-amber-950 hover:bg-white transition-colors">
                <Upload className="h-4 w-4 text-amber-700 shrink-0" />
                <span>
                  {gcashScreenshotName
                    ? `Selected screenshot: ${gcashScreenshotName}`
                    : 'Upload screenshot of GCash transfer (Optional)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    setGcashScreenshotName(file ? file.name : '');
                  }}
                />
              </label>
              <input
                type="text"
                value={gcashRefNote}
                onChange={(e) => setGcashRefNote(e.target.value)}
                placeholder="Optional: GCash reference # or note (e.g., 'Will send upon confirmation')"
                className={inputClass}
              />
            </div>
          </div>
        </section>

        {(() => {
          const hasRequiredEmail = isCouple
            ? Boolean(person1Email.trim() || wifeEmail.trim())
            : Boolean(person1Email.trim());
          const hasRequiredMobile = isCouple
            ? Boolean(person1Mobile.trim() || wifeMobile.trim())
            : Boolean(person1Mobile.trim());
          const hasRequiredContact = hasRequiredEmail && hasRequiredMobile;
          const hasRequiredNames = isCouple
            ? Boolean(
                person1FullName.trim() &&
                  person1Nickname.trim() &&
                  wifeFullName.trim() &&
                  wifeNickname.trim()
              )
            : Boolean(person1FullName.trim() && person1Nickname.trim());
          const hasP1Religion = Boolean(
            person1Religion.trim() &&
              (person1Religion !== 'Others, please specify' || person1ReligionOther.trim())
          );
          const hasWifeReligion = Boolean(
            wifeReligion.trim() &&
              (wifeReligion !== 'Others, please specify' || wifeReligionOther.trim())
          );
          const hasRequiredDatesAndReligion = isCouple
            ? Boolean(
                anniversaryYear.trim() &&
                  hasP1Religion &&
                  person1Birthyear.trim() &&
                  hasWifeReligion &&
                  wifeBirthyear.trim()
              )
            : Boolean(anniversaryYear.trim() && hasP1Religion && person1Birthyear.trim());
          const canSubmit = Boolean(
            consentChecked &&
              consentFillerName.trim() &&
              selectedWeekend &&
              hasRequiredNames &&
              hasRequiredDatesAndReligion &&
              hasRequiredContact
          );

          return (
            <div className="space-y-2">
              <button
                type="submit"
                disabled={submitting}
                className={
                  canSubmit && !submitting
                    ? 'w-full cursor-pointer rounded-full bg-[#CB333B] py-3 text-sm font-medium text-white shadow-xs hover:bg-[#B02A31] transition-colors'
                    : 'w-full cursor-pointer rounded-full bg-[#CB333B]/75 py-3 text-sm font-medium text-white shadow-xs hover:bg-[#CB333B] transition-colors disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500'
                }
              >
                {submitting ? 'Saving Your Registration…' : 'Submit Weekend Registration'}
              </button>
              {!canSubmit && (
                <p className="text-center text-[11px] text-[#53565A]/65">
                  {isCouple
                    ? 'Please complete consent, Wedding Anniversary Date, full names, nicknames, Religion, Birth Dates for both spouses, and an Email Address and Mobile Number for at least one spouse.'
                    : 'Please complete consent, Anniversary Date, your full name with title, nickname, Religion, Birth Date, Email Address, and Mobile Number.'}
                </p>
              )}
            </div>
          );
        })()}

        {/* Minimalist Footer */}
        <div className="border-t border-gray-100 pt-4 text-center text-[11px] text-[#53565A]/70 space-y-1.5">
          <p>
            <button
              type="button"
              onClick={openPrivacyModal}
              className="cursor-pointer font-medium text-[#CB333B] underline underline-offset-2"
            >
              Data Privacy Notice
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
            <Link
              href="/login"
              className="font-medium text-[#53565A] underline underline-offset-2 hover:text-[#CB333B]"
            >
              Sign in to WWME Web Portal
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
}
