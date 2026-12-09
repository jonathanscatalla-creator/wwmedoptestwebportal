'use client';

import { Card } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  HeartHandshake,
  MapPin,
  Megaphone,
  PartyPopper,
  Plus,
  Sparkles,
  Sun,
  Trash2,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { AddToCalendarButton } from '@/components/calendar/AddToCalendarButton';
import { formatWeekendName } from '@/lib/utils';
import { WEEKEND_MODE_META, resolveWeekendMode } from '@/lib/weekend-modes';
import type { WeekendBatch, WeekendSundayProgram } from '@/types/communio';

interface SundayProgramCardProps {
  weekend: WeekendBatch;
  compact?: boolean;
}

function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr ?? '0');
  if (Number.isNaN(h)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

function formatSundayLongDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00+08:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-PH', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function SundayProgramCard({ weekend, compact = false }: SundayProgramCardProps) {
  const activeRole = useCommunioStore((s) => s.activeRole);
  const sundayPrograms = useCommunioStore((s) => s.sundayPrograms);
  const sundayCommunityRsvps = useCommunioStore((s) => s.sundayCommunityRsvps);
  const candidates = useCommunioStore((s) => s.candidates);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const ensureSundayTwinEventsForWeekend = useCommunioStore(
    (s) => s.ensureSundayTwinEventsForWeekend
  );
  const upsertSundayProgram = useCommunioStore((s) => s.upsertSundayProgram);
  const addSundayCommunityRsvp = useCommunioStore((s) => s.addSundayCommunityRsvp);
  const deleteSundayCommunityRsvp = useCommunioStore((s) => s.deleteSundayCommunityRsvp);

  // Ensure twin events & default Sunday program exist for this weekend
  useEffect(() => {
    ensureSundayTwinEventsForWeekend(weekend.id);
  }, [weekend.id, ensureSundayTwinEventsForWeekend]);

  const presentingPriest = useMemo(() => {
    return (
      weekendTeams.find(
        (t) => t.weekendId === weekend.id && t.roleType === 'presenting_priest'
      )?.coupleOrPriestName || 'Team Priest TBA'
    );
  }, [weekendTeams, weekend.id]);

  const program: WeekendSundayProgram = useMemo(() => {
    const found = sundayPrograms.find((p) => p.weekendId === weekend.id);
    if (found) return found;
    return {
      id: `sun-prog-${weekend.id}`,
      weekendId: weekend.id,
      sundayDate: weekend.endDate,
      enrichmentStartTime: '13:30',
      enrichmentEndTime: '15:15',
      enrichmentTopic: 'Living the Sacramental Life',
      enrichmentSpeakerCouple: 'Pillar 3 Enrichment Team',
      enrichmentSpeakerPriest: presentingPriest,
      enrichmentVenueHall: 'Auxiliary Conference Hall',
      salubongStartTime: '15:30',
      salubongEndTime: '17:30',
      salubongVenueHall: 'Main Conference Hall / Chapel',
      salubongLeadCouple: 'Pillar 1 Salubong Team',
      meriendaPlan: 'Community potluck merienda',
      massCelebrant: presentingPriest,
      updatedAt: new Date().toISOString(),
    };
  }, [sundayPrograms, weekend.id, weekend.endDate, presentingPriest]);

  const rsvps = useMemo(
    () => sundayCommunityRsvps.filter((r) => r.weekendId === weekend.id),
    [sundayCommunityRsvps, weekend.id]
  );

  const weekendCandidates = useMemo(
    () => candidates.filter((c) => c.weekendId === weekend.id),
    [candidates, weekend.id]
  );

  // Permissions: ZET (Couple/Priest) can edit both; Pillar 3 edits Enrichment; Pillar 1 edits Salubong
  const isZet = activeRole === 'zet_couple' || activeRole === 'zet_priest';
  const canEditEnrichment = isZet || activeRole === 'pillar_community';
  const canEditSalubong = isZet || activeRole === 'pillar_weekend';
  const canManageRsvps =
    isZet || activeRole === 'pillar_weekend' || activeRole === 'pillar_community';

  // Logistics tallies
  const stats = useMemo(() => {
    const enrichmentHeadcount = rsvps
      .filter((r) => r.attendingEnrichment)
      .reduce((acc, r) => acc + r.headcount, 0);
    const salubongHeadcount = rsvps
      .filter((r) => r.attendingSalubong)
      .reduce((acc, r) => acc + r.headcount, 0);
    const prayerCouplesConfirmed = rsvps.filter((r) => r.isPrayerCouple).length;
    const sponsorsConfirmed = rsvps.filter((r) => r.isSponsorCouple).length;
    const visitingCars = rsvps.filter((r) => Boolean(r.carPlateNumber?.trim())).length;
    const totalVisitors = rsvps.reduce((acc, r) => acc + r.headcount, 0);
    return {
      enrichmentHeadcount,
      salubongHeadcount,
      prayerCouplesConfirmed,
      sponsorsConfirmed,
      visitingCars,
      totalVisitors,
    };
  }, [rsvps]);

  // Modals & Drawers
  const [editMode, setEditMode] = useState<'enrichment' | 'salubong' | null>(null);
  const [showRsvpModal, setShowRsvpModal] = useState(false);
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [showTimeline, setShowTimeline] = useState(!compact);
  const [copiedBroadcast, setCopiedBroadcast] = useState(false);

  // Edit Form State
  const [editDraft, setEditDraft] = useState({
    sundayDate: program.sundayDate,
    enrichmentStartTime: program.enrichmentStartTime,
    enrichmentEndTime: program.enrichmentEndTime,
    enrichmentTopic: program.enrichmentTopic,
    enrichmentSpeakerCouple: program.enrichmentSpeakerCouple ?? '',
    enrichmentSpeakerPriest: program.enrichmentSpeakerPriest ?? '',
    enrichmentVenueHall: program.enrichmentVenueHall,
    enrichmentHandoutUrl: program.enrichmentHandoutUrl ?? '',
    salubongStartTime: program.salubongStartTime,
    salubongEndTime: program.salubongEndTime,
    salubongVenueHall: program.salubongVenueHall,
    salubongLeadCouple: program.salubongLeadCouple ?? '',
    meriendaPlan: program.meriendaPlan ?? '',
    massCelebrant: program.massCelebrant ?? '',
  });

  const openEditor = (section: 'enrichment' | 'salubong') => {
    setEditDraft({
      sundayDate: program.sundayDate,
      enrichmentStartTime: program.enrichmentStartTime,
      enrichmentEndTime: program.enrichmentEndTime,
      enrichmentTopic: program.enrichmentTopic,
      enrichmentSpeakerCouple: program.enrichmentSpeakerCouple ?? '',
      enrichmentSpeakerPriest: program.enrichmentSpeakerPriest ?? '',
      enrichmentVenueHall: program.enrichmentVenueHall,
      enrichmentHandoutUrl: program.enrichmentHandoutUrl ?? '',
      salubongStartTime: program.salubongStartTime,
      salubongEndTime: program.salubongEndTime,
      salubongVenueHall: program.salubongVenueHall,
      salubongLeadCouple: program.salubongLeadCouple ?? '',
      meriendaPlan: program.meriendaPlan ?? '',
      massCelebrant: program.massCelebrant ?? '',
    });
    setEditMode(section);
  };

  const handleSaveProgram = (e: React.FormEvent) => {
    e.preventDefault();
    upsertSundayProgram({
      weekendId: weekend.id,
      sundayDate: editDraft.sundayDate || weekend.endDate,
      enrichmentStartTime: editDraft.enrichmentStartTime || '13:30',
      enrichmentEndTime: editDraft.enrichmentEndTime || '15:15',
      enrichmentTopic: editDraft.enrichmentTopic.trim() || 'Living the Sacramental Life',
      enrichmentSpeakerCouple: editDraft.enrichmentSpeakerCouple.trim() || undefined,
      enrichmentSpeakerPriest: editDraft.enrichmentSpeakerPriest.trim() || undefined,
      enrichmentVenueHall: editDraft.enrichmentVenueHall.trim() || 'Auxiliary Conference Hall',
      enrichmentHandoutUrl: editDraft.enrichmentHandoutUrl.trim() || undefined,
      salubongStartTime: editDraft.salubongStartTime || '15:30',
      salubongEndTime: editDraft.salubongEndTime || '17:30',
      salubongVenueHall: editDraft.salubongVenueHall.trim() || 'Main Conference Hall / Chapel',
      salubongLeadCouple: editDraft.salubongLeadCouple.trim() || undefined,
      meriendaPlan: editDraft.meriendaPlan.trim() || undefined,
      massCelebrant: editDraft.massCelebrant.trim() || undefined,
    });
    setEditMode(null);
  };

  // RSVP Form State
  const [rsvpForm, setRsvpForm] = useState({
    coupleOrMemberName: '',
    contactPhone: '',
    loveCircleName: '',
    isPrayerCouple: false,
    isSponsorCouple: false,
    assignedCandidateId: '',
    assignedCandidateLabel: '',
    attendingEnrichment: true,
    attendingSalubong: true,
    headcount: 2,
    carPlateNumber: '',
  });

  const handleSubmitRsvp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpForm.coupleOrMemberName.trim()) return;
    const matchedCandidate = weekendCandidates.find(
      (c) => c.id === rsvpForm.assignedCandidateId
    );
    const candidateLabel = matchedCandidate
      ? `${matchedCandidate.husbandNickname}❤️${matchedCandidate.wifeNickname} ${matchedCandidate.husbandName.split(' ').slice(-1)[0]}`
      : rsvpForm.assignedCandidateLabel.trim() || undefined;

    addSundayCommunityRsvp({
      weekendId: weekend.id,
      coupleOrMemberName: rsvpForm.coupleOrMemberName.trim(),
      contactPhone: rsvpForm.contactPhone.trim() || undefined,
      loveCircleName: rsvpForm.loveCircleName.trim() || undefined,
      isPrayerCouple: rsvpForm.isPrayerCouple,
      isSponsorCouple: rsvpForm.isSponsorCouple,
      assignedCandidateId: rsvpForm.assignedCandidateId || undefined,
      assignedCandidateLabel: candidateLabel,
      attendingEnrichment: rsvpForm.attendingEnrichment,
      attendingSalubong: rsvpForm.attendingSalubong,
      headcount: Math.max(1, Number(rsvpForm.headcount) || 1),
      carPlateNumber: rsvpForm.carPlateNumber.trim().toUpperCase() || undefined,
    });

    setRsvpForm({
      coupleOrMemberName: '',
      contactPhone: '',
      loveCircleName: '',
      isPrayerCouple: false,
      isSponsorCouple: false,
      assignedCandidateId: '',
      assignedCandidateLabel: '',
      attendingEnrichment: true,
      attendingSalubong: true,
      headcount: 2,
      carPlateNumber: '',
    });
    setShowRsvpModal(false);
  };

  const weekendCode = formatWeekendName(weekend.startDate);
  const weekendMode = resolveWeekendMode(weekend);
  const modeMeta = WEEKEND_MODE_META[weekendMode];
  const isVirtual = modeMeta.isVirtual;
  const isWeekday = weekendMode === 'live_in_weekday';
  const is3RE = weekendMode === 'format_3re';

  const closingDayLabel = isWeekday
    ? 'Concluding Weekday'
    : is3RE
      ? 'Session 6 (Week 2 Sunday)'
      : 'Sunday';

  // Messenger / Viber Broadcast Copy
  const broadcastCopy = useMemo(() => {
    const mapsLink = `https://maps.google.com/?q=${encodeURIComponent(
      weekend.venueAddress || weekend.venueName
    )}`;
    const rsvpLink =
      typeof window !== 'undefined'
        ? `${window.location.origin}/weekends/${weekend.id}`
        : `https://portal.wwme.ph/weekends/${weekend.id}`;

    if (isVirtual) {
      return `💻 INVITATION: ${weekendCode} VIRTUAL ENRICHMENT & VIRTUAL SALUBONG! 🎉

Dearest WWME Community, Priests, Religious & Love Circles,

Join us online as we welcome our new lovers into the community during our Virtual Closing Ceremony!

📅 Date: ${closingDayLabel}, ${formatSundayLongDate(program.sundayDate)}
🎥 Video Conference Link: ${weekend.virtualMeetingUrl || 'Link TBA'}
🔑 Meeting ID: ${weekend.virtualMeetingId || 'TBA'} | Passcode: ${weekend.virtualPasscode || 'TBA'}

✨ VIRTUAL PROGRAM SCHEDULE:
• ${formatTime12h(program.enrichmentStartTime)} - Digital Community Enrichment: "${program.enrichmentTopic}"
• ${formatTime12h(program.salubongStartTime)} - Virtual Grand Salubong, Blessing & Digital Palanca Reveal!

💌 Special callout to all SPONSORS and PRAYER COUPLES: Please submit your Digital Palanca love letters and join us on-screen!

Confirm your virtual attendance here: ${rsvpLink}`;
    }

    const sessionNote = is3RE
      ? ' (Session 6 — Week 2 Sunday Closing of our 3RE Series)'
      : '';

    return `🎉 INVITATION: ${weekendCode} ENRICHMENT & SALUBONG! 🎉

Dearest WWME Community, Priests, Religious & Love Circles,

Join us as we welcome our new lovers into the community on ${closingDayLabel}${sessionNote} at ${weekend.venueName}!

📅 Date: ${closingDayLabel}, ${formatSundayLongDate(program.sundayDate)}
📍 Venue: ${weekend.venueName} (${mapsLink})

✨ PROGRAM SCHEDULE:
• 1:00 PM - Community Arrival & Fellowship (${program.enrichmentVenueHall})
• ${formatTime12h(program.enrichmentStartTime)} - Community Enrichment Session: "${program.enrichmentTopic}"
• ${formatTime12h(program.salubongStartTime)} - Grand Salubong, Closing Mass & Graduation (${program.salubongVenueHall})!

💌 Special callout to all SPONSORS and PRAYER COUPLES: Your presence is a visible sign of God's love to our candidates!

Please confirm your attendance here: ${rsvpLink}`;
  }, [weekend, program, weekendCode, isVirtual, is3RE, closingDayLabel]);

  const handleCopyBroadcast = async () => {
    try {
      await navigator.clipboard.writeText(broadcastCopy);
      setCopiedBroadcast(true);
      setTimeout(() => setCopiedBroadcast(false), 2400);
    } catch {
      // Fallback ignored
    }
  };

  const sundayCalendarEvent = useMemo(
    () => ({
      id: `sunday-twin-${weekend.id}`,
      title: isVirtual
        ? `${weekendCode}: Digital Enrichment & Virtual Salubong`
        : is3RE
          ? `${weekendCode}: 3RE Session 6 Enrichment & Salubong`
          : `${weekendCode}: Pre-Salubong Enrichment & Grand Salubong`,
      startDatetime: `${program.sundayDate}T${program.enrichmentStartTime}:00+08:00`,
      endDatetime: `${program.sundayDate}T${program.salubongEndTime}:00+08:00`,
      isAllDay: false,
      venueName: isVirtual ? 'Virtual Video Conference Room' : weekend.venueName,
      venueAddress: isVirtual ? weekend.virtualMeetingUrl || 'Online' : weekend.venueAddress,
      description: `${formatTime12h(program.enrichmentStartTime)} Enrichment: "${program.enrichmentTopic}" followed by ${formatTime12h(program.salubongStartTime)} ${isVirtual ? 'Virtual Salubong & Digital Palanca Reveal' : 'Grand Salubong & Closing Mass'}.`,
    }),
    [weekend, program, weekendCode, isVirtual, is3RE]
  );

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#00A3AD]/10 via-white to-[#CB333B]/10 border-b border-slate-200 px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <EntityTagButton
              variant="yellow"
              size="sm"
              icon={<Sun className="w-3.5 h-3.5 text-amber-600" />}
              target={{
                kind: 'weekend',
                weekendId: weekend.id,
                weekendDate: weekend.startDate,
                batchNumber: weekend.batchNumber,
              }}
            >
              {isVirtual
                ? 'Virtual Closing Program'
                : is3RE
                  ? '3RE Session 6 Closing Program'
                  : isWeekday
                    ? 'Concluding Weekday Program'
                    : 'Sunday Enrichment & Salubong'}
            </EntityTagButton>
            <EntityTagButton
              variant="teal"
              target={{
                kind: 'info',
                title: 'Pillar 3 ➔ Pillar 1 Sunday Bridge',
                category: 'Four Pillars Continuity',
                accentStrip: 'teal',
                summary:
                  'Pillar 3 (Community) hosts the 1:30 PM Enrichment session while candidate couples wrap up Talk 12, before both groups unite for the 3:30 PM Grand Salubong & Closing Mass led by Pillar 1.',
              }}
            >
              Pillar 3 ➔ Pillar 1
            </EntityTagButton>
          </div>
          <h2 className="mt-1.5 text-base sm:text-lg font-semibold text-[#53565A] flex items-center gap-2">
            <span>{modeMeta.icon} {modeMeta.closingHeading}</span>
          </h2>
          <p className="text-xs text-slate-600 mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-medium text-slate-700">
              {closingDayLabel}, {formatSundayLongDate(program.sundayDate)}
            </span>
            {isVirtual ? (
              weekend.virtualMeetingUrl ? (
                <a
                  href={weekend.virtualMeetingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                >
                  <Video className="w-3.5 h-3.5" />
                  Join Virtual Room
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <span className="inline-flex items-center gap-1 text-blue-700">
                  <Video className="w-3.5 h-3.5" />
                  Online Video Conference • Digital Palanca
                </span>
              )
            ) : (
              <span className="inline-flex items-center gap-1 text-slate-500">
                <MapPin className="w-3.5 h-3.5 text-[#CB333B]" />
                {weekend.venueName}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <AddToCalendarButton event={sundayCalendarEvent} variant="compact" />
          <button
            type="button"
            onClick={() => setShowBroadcastModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F0B323]/20 hover:bg-[#F0B323]/30 text-amber-950 border border-[#F0B323]/50 transition-colors"
          >
            <Megaphone className="w-3.5 h-3.5 text-amber-700" />
            {isVirtual ? 'Draft Virtual Broadcast' : 'Draft Closing Broadcast'}
          </button>
          <button
            type="button"
            onClick={() => setShowRsvpModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#CB333B] hover:bg-[#a82830] text-white shadow-sm transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Community RSVP
          </button>
        </div>
      </div>

      {/* Two Side-by-Side Sub-Panels */}
      <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Panel 1: 1:30 PM Community Enrichment (Teal — Pillar 3) */}
        <div className="rounded-xl border border-[#00A3AD]/30 bg-gradient-to-br from-[#00A3AD]/[0.06] to-white p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <EntityTagButton
                  variant="teal"
                  target={{
                    kind: 'info',
                    title: 'Pillar 3 • Community Enrichment',
                    category: 'Sunday Afternoon Program',
                    accentStrip: 'teal',
                    summary: `Topic: "${program.enrichmentTopic}" at ${program.enrichmentVenueHall} (${formatTime12h(program.enrichmentStartTime)} – ${formatTime12h(program.enrichmentEndTime)}).`,
                  }}
                >
                  Pillar 3 • Community Enrichment
                </EntityTagButton>
                <h3 className="mt-1.5 text-sm sm:text-base font-semibold text-slate-900 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#00A3AD] shrink-0" />
                  <span>
                    {formatTime12h(program.enrichmentStartTime)} Community Enrichment
                  </span>
                </h3>
              </div>
              {canEditEnrichment && (
                <button
                  type="button"
                  onClick={() => openEditor('enrichment')}
                  className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-lg border border-[#00A3AD]/30 bg-white hover:bg-[#00A3AD]/10 text-[#007a82] transition-colors shrink-0"
                >
                  <Edit3 className="w-3 h-3" />
                  Edit
                </button>
              )}
            </div>

            <div className="mt-3 space-y-2 text-xs text-slate-700">
              <div className="bg-white/90 rounded-lg border border-[#00A3AD]/20 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-[#007a82]">
                  Enrichment Topic / Session
                </p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">
                  {program.enrichmentTopic}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="bg-white/80 rounded-lg border border-slate-200/80 px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 font-medium">
                    Schedule &amp; Hall
                  </p>
                  <p className="font-semibold text-slate-800 mt-0.5">
                    {formatTime12h(program.enrichmentStartTime)} –{' '}
                    {formatTime12h(program.enrichmentEndTime)}
                  </p>
                  <p className="text-[11px] text-slate-600">{program.enrichmentVenueHall}</p>
                </div>
                <div className="bg-white/80 rounded-lg border border-slate-200/80 px-3 py-2 space-y-1.5">
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 font-medium">
                    Speaker Couple &amp; Priest
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <EntityTagButton
                      variant="default"
                      showChevron
                      target={{
                        kind: 'profile',
                        displayName: program.enrichmentSpeakerCouple || 'Pillar 3 Enrichment Team',
                        fallbackSubtitle: `Community Enrichment Speaker • ${weekendCode}`,
                      }}
                    >
                      {program.enrichmentSpeakerCouple || 'TBA (Pillar 3)'}
                    </EntityTagButton>
                    {program.enrichmentSpeakerPriest && (
                      <EntityTagButton
                        variant="teal"
                        showChevron
                        target={{
                          kind: 'profile',
                          displayName: program.enrichmentSpeakerPriest,
                          fallbackSubtitle: `Enrichment Priest • ${weekendCode}`,
                        }}
                      >
                        {program.enrichmentSpeakerPriest}
                      </EntityTagButton>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-[#00A3AD]/15 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#007a82]">
              <Users className="w-3.5 h-3.5" />
              {stats.enrichmentHeadcount} confirmed for 1:30 PM Enrichment
            </span>
            {program.enrichmentHandoutUrl ? (
              <a
                href={program.enrichmentHandoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#007a82] hover:underline"
              >
                Materials / Handout
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <span className="text-[11px] text-slate-400">No handout attached yet</span>
            )}
          </div>
        </div>

        {/* Panel 2: 3:30 PM Grand Salubong & Mass (Red/Gold — Pillar 1) */}
        <div className="rounded-xl border border-[#CB333B]/30 bg-gradient-to-br from-[#CB333B]/[0.05] via-white to-[#F0B323]/[0.08] p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <EntityTagButton
                  variant="red"
                  target={{
                    kind: 'info',
                    title: 'Pillar 1 • The Weekend Grand Salubong',
                    category: 'Sunday Afternoon Program',
                    accentStrip: 'red',
                    summary: `Grand Salubong & Closing Mass at ${program.salubongVenueHall} (${formatTime12h(program.salubongStartTime)} – ${formatTime12h(program.salubongEndTime)}).`,
                  }}
                >
                  Pillar 1 • The Weekend
                </EntityTagButton>
                <h3 className="mt-1.5 text-sm sm:text-base font-semibold text-slate-900 flex items-center gap-2">
                  <PartyPopper className="w-4 h-4 text-[#CB333B] shrink-0" />
                  <span>
                    {formatTime12h(program.salubongStartTime)} Grand Salubong &amp; Mass
                  </span>
                </h3>
              </div>
              {canEditSalubong && (
                <button
                  type="button"
                  onClick={() => openEditor('salubong')}
                  className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-lg border border-[#CB333B]/30 bg-white hover:bg-[#CB333B]/10 text-[#a82830] transition-colors shrink-0"
                >
                  <Edit3 className="w-3 h-3" />
                  Edit
                </button>
              )}
            </div>

            <div className="mt-3 space-y-2 text-xs text-slate-700">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="bg-white/90 rounded-lg border border-[#CB333B]/20 px-3 py-2 space-y-1">
                  <p className="text-[10px] uppercase tracking-wider text-[#a82830] font-semibold">
                    Closing Mass Celebrant
                  </p>
                  <EntityTagButton
                    variant="teal"
                    showChevron
                    target={{
                      kind: 'profile',
                      displayName: program.massCelebrant || presentingPriest,
                      fallbackSubtitle: `Closing Mass Celebrant • ${weekendCode}`,
                    }}
                  >
                    {program.massCelebrant || presentingPriest}
                  </EntityTagButton>
                  <p className="text-[11px] text-slate-600">{program.salubongVenueHall}</p>
                </div>
                <div className="bg-white/90 rounded-lg border border-amber-200 px-3 py-2 space-y-1">
                  <p className="text-[10px] uppercase tracking-wider text-amber-800 font-semibold">
                    Salubong Reception Lead
                  </p>
                  <EntityTagButton
                    variant="default"
                    showChevron
                    target={{
                      kind: 'profile',
                      displayName: program.salubongLeadCouple || 'Pillar 1 Coordinators',
                      fallbackSubtitle: `Salubong Lead • ${weekendCode}`,
                    }}
                  >
                    {program.salubongLeadCouple || 'Pillar 1 Coordinators'}
                  </EntityTagButton>
                  <p className="text-[11px] text-slate-600">
                    {formatTime12h(program.salubongStartTime)} –{' '}
                    {formatTime12h(program.salubongEndTime)}
                  </p>
                </div>
              </div>

              <div className="bg-white/85 rounded-lg border border-slate-200/80 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-slate-500 font-medium">
                  Sunday Merienda &amp; Reception Plan
                </p>
                <p className="text-xs text-slate-700 mt-0.5">
                  {program.meriendaPlan || 'Community merienda plan TBA'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-[#CB333B]/15 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#a82830]">
              <HeartHandshake className="w-3.5 h-3.5" />
              {stats.prayerCouplesConfirmed}
              {weekendCandidates.length > 0 ? `/${weekendCandidates.length}` : ''} Prayer
              Couples Confirmed
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600">
              <Car className="w-3.5 h-3.5 text-slate-500" />
              {stats.visitingCars} visiting car{stats.visitingCars === 1 ? '' : 's'} •{' '}
              {stats.salubongHeadcount} headcount
            </span>
          </div>
        </div>
      </div>

      {/* Parallel Dual-Track Sunday Afternoon Timeline */}
      <div className="px-5 pb-4">
        <button
          type="button"
          onClick={() => setShowTimeline((v) => !v)}
          className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-[#53565A] transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-[#00A3AD]" />
            Sunday Afternoon Program (Retreatant Couples &amp; Visiting Community)
          </span>
          <span className="text-[11px] text-slate-500">
            {showTimeline ? 'Hide Timeline' : 'Show Timeline'}
          </span>
        </button>

        {showTimeline && (
          <div className="mt-3 grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Internal Retreatant Track */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B] mb-2">
                Internal Retreatant Track (Pillar 1 • Main Hall)
              </p>
              <ol className="space-y-2 text-xs text-slate-700">
                <li className="flex gap-2.5">
                  <span className="font-semibold text-slate-900 w-20 shrink-0">1:00 PM</span>
                  <span>
                    <strong>Talk 11:</strong> Keeping Our Relationship a Priority + 10/10 Dialogue
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <span className="font-semibold text-slate-900 w-20 shrink-0">2:15 PM</span>
                  <span>
                    <strong>Talk 12:</strong> Sharing the Vision{' '}
                    <span className="text-slate-500">(co-presented by Set 2 &amp; Set 3)</span>
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <span className="font-semibold text-slate-900 w-20 shrink-0">3:00 PM</span>
                  <span>Open Sharing, Love Letter Wrapping &amp; Preparation for Closing Mass</span>
                </li>
                <li className="flex gap-2.5">
                  <span className="font-semibold text-[#CB333B] w-20 shrink-0">3:30 PM</span>
                  <span className="font-semibold text-slate-900">
                    Doors Open — Grand Salubong, Closing Mass, Graduation &amp; Prayer Couple Reveal
                  </span>
                </li>
              </ol>
            </div>

            {/* External Community Track */}
            <div className="rounded-xl border border-[#00A3AD]/25 bg-[#00A3AD]/[0.04] p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#007a82] mb-2">
                External Community Track (Pillar 3 ➔ Pillar 1)
              </p>
              <ol className="space-y-2 text-xs text-slate-700">
                <li className="flex gap-2.5">
                  <span className="font-semibold text-slate-900 w-20 shrink-0">1:00 PM</span>
                  <span>
                    Community Arrival, Gate Car Check-In &amp; Registration at{' '}
                    <strong>{program.enrichmentVenueHall}</strong>
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <span className="font-semibold text-[#007a82] w-20 shrink-0">
                    {formatTime12h(program.enrichmentStartTime)}
                  </span>
                  <span>
                    <strong>Community Enrichment Session:</strong> &ldquo;{program.enrichmentTopic}
                    &rdquo; (Presentation, 10/10 dialogue &amp; open forum)
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <span className="font-semibold text-slate-900 w-20 shrink-0">
                    {formatTime12h(program.enrichmentEndTime)}
                  </span>
                  <span>
                    Health break, transition to <strong>{program.salubongVenueHall}</strong>, banner
                    line-up &amp; Salubong orientation
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <span className="font-semibold text-[#CB333B] w-20 shrink-0">
                    {formatTime12h(program.salubongStartTime)}
                  </span>
                  <span className="font-semibold text-slate-900">
                    The Grand Salubong — Singing, warm embrace, Closing Mass, Prayer Couple
                    introductions &amp; Merienda Fellowship
                  </span>
                </li>
              </ol>
            </div>
          </div>
        )}
      </div>

      {/* Consolidated Community RSVP & Logistics Tracker */}
      <div className="border-t border-slate-200 px-5 py-4 bg-slate-50/50">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-semibold text-[#53565A] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#F0B323]" />
              Community RSVP &amp; Hospitality List
            </h3>
            <p className="text-[11px] text-slate-500">
              Live Salubong arriving car count, merienda headcount, and Prayer Couple coverage for{' '}
              {weekendCode}.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <EntityTagButton
              variant="teal"
              target={{
                kind: 'info',
                title: `Enrichment Headcount: ${stats.enrichmentHeadcount}`,
                category: `${weekendCode} Sunday RSVP`,
                accentStrip: 'teal',
                summary: `${stats.enrichmentHeadcount} community members confirmed for the 1:30 PM Enrichment session (${program.enrichmentVenueHall}).`,
              }}
            >
              Enrichment: {stats.enrichmentHeadcount}
            </EntityTagButton>
            <EntityTagButton
              variant="red"
              target={{
                kind: 'info',
                title: `Salubong Headcount: ${stats.salubongHeadcount}`,
                category: `${weekendCode} Sunday RSVP`,
                accentStrip: 'red',
                summary: `${stats.salubongHeadcount} total headcount confirmed for the 3:30 PM Grand Salubong & Mass.`,
              }}
            >
              Salubong: {stats.salubongHeadcount}
            </EntityTagButton>
            <EntityTagButton
              variant="amber"
              target={{
                kind: 'info',
                title: `Prayer Couples Confirmed: ${stats.prayerCouplesConfirmed}`,
                category: `${weekendCode} Sunday RSVP`,
                accentStrip: 'yellow',
                summary: `${stats.prayerCouplesConfirmed} Prayer Couples have RSVP'd to welcome their candidate couples at the Salubong.`,
              }}
            >
              Prayer Couples: {stats.prayerCouplesConfirmed}
            </EntityTagButton>
            <EntityTagButton
              variant="slate"
              target={{
                kind: 'info',
                title: `Salubong Arriving Cars: ${stats.visitingCars}`,
                category: `${weekendCode} Arrival & Hospitality`,
                accentStrip: 'orange',
                summary: `${stats.visitingCars} visiting vehicle plate numbers registered for gate entry.`,
              }}
            >
              Cars: {stats.visitingCars}
            </EntityTagButton>
          </div>
        </div>

        {rsvps.length === 0 ? (
          <Card className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center">
            <p className="text-xs text-slate-600">
              No community RSVPs logged yet for {weekendCode}&apos;s Sunday afternoon program.
            </p>
            <button
              type="button"
              onClick={() => setShowRsvpModal(true)}
              className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#00A3AD] hover:bg-[#00868f] text-white transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Be the First to RSVP
            </button>
          </Card>
        ) : (
          <Card className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <th className="py-2 px-3">Couple / Priest / Religious</th>
                  <th className="py-2 px-3">Love Circle &amp; Role</th>
                  <th className="py-2 px-3 text-center">1:30 PM Enrichment</th>
                  <th className="py-2 px-3 text-center">3:30 PM Salubong</th>
                  <th className="py-2 px-3 text-center">Pax / Car</th>
                  {canManageRsvps && <th className="py-2 px-3 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rsvps.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80">
                    <td className="py-2.5 px-3">
                      <EntityTagButton
                        variant="default"
                        showChevron
                        target={{
                          kind: 'profile',
                          displayName: r.coupleOrMemberName,
                          fallbackSubtitle: r.loveCircleName
                            ? `RSVP • ${r.loveCircleName}`
                            : `Sunday RSVP • ${weekendCode}`,
                        }}
                      >
                        {r.coupleOrMemberName}
                      </EntityTagButton>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {r.loveCircleName && (
                          <EntityTagButton
                            variant="teal"
                            target={{ kind: 'love_circle', name: r.loveCircleName }}
                          >
                            {r.loveCircleName}
                          </EntityTagButton>
                        )}
                        {r.isPrayerCouple && (
                          <EntityTagButton
                            variant="amber"
                            target={{
                              kind: 'info',
                              title: `Prayer Couple — ${r.coupleOrMemberName}`,
                              category: `${weekendCode} Sunday Welcome`,
                              accentStrip: 'yellow',
                              summary: r.assignedCandidateLabel
                                ? `${r.coupleOrMemberName} is serving as Prayer Couple welcoming ${r.assignedCandidateLabel}.`
                                : `${r.coupleOrMemberName} is serving as an assigned Prayer Couple.`,
                            }}
                          >
                            Prayer Couple
                          </EntityTagButton>
                        )}
                        {r.isSponsorCouple && (
                          <EntityTagButton
                            variant="red"
                            target={{
                              kind: 'info',
                              title: `Sponsoring Couple — ${r.coupleOrMemberName}`,
                              category: `${weekendCode} Sunday Welcome`,
                              accentStrip: 'red',
                              summary: r.assignedCandidateLabel
                                ? `${r.coupleOrMemberName} sponsored ${r.assignedCandidateLabel}.`
                                : `${r.coupleOrMemberName} is attending as a Sponsoring Couple.`,
                            }}
                          >
                            Sponsor
                          </EntityTagButton>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {r.attendingEnrichment ? (
                        <EntityTagButton
                          variant="teal"
                          icon={<CheckCircle2 className="w-3 h-3" />}
                          target={{
                            kind: 'info',
                            title: `${r.coupleOrMemberName} • Attending Enrichment`,
                            category: '1:30 PM Enrichment RSVP',
                            accentStrip: 'teal',
                            summary: `Confirmed ${r.headcount} pax for "${program.enrichmentTopic}" at ${program.enrichmentVenueHall}.`,
                          }}
                        >
                          Yes
                        </EntityTagButton>
                      ) : (
                        <span className="text-slate-400 text-[11px]">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {r.attendingSalubong ? (
                        <EntityTagButton
                          variant="red"
                          icon={<CheckCircle2 className="w-3 h-3" />}
                          target={{
                            kind: 'info',
                            title: `${r.coupleOrMemberName} • Attending Salubong`,
                            category: '3:30 PM Grand Salubong RSVP',
                            accentStrip: 'red',
                            summary: `Confirmed ${r.headcount} pax for Grand Salubong & Closing Mass at ${program.salubongVenueHall}.`,
                          }}
                        >
                          Yes
                        </EntityTagButton>
                      ) : (
                        <span className="text-slate-400 text-[11px]">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="font-semibold text-slate-800">{r.headcount} pax</span>
                      {r.carPlateNumber && (
                        <p className="text-[10px] font-mono text-slate-500">{r.carPlateNumber}</p>
                      )}
                    </td>
                    {canManageRsvps && (
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => deleteSundayCommunityRsvp(r.id)}
                          className="p-1 rounded-md text-slate-400 hover:text-[#CB333B] hover:bg-red-50 transition-colors"
                          title="Remove RSVP"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </div>

      {/* Quick Edit Modal (Enrichment or Salubong) */}
      {editMode && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 z-10 bg-white px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {editMode === 'enrichment'
                    ? 'Edit 1:30 PM Pre-Salubong Enrichment (Pillar 3)'
                    : 'Edit 3:30 PM Grand Salubong & Mass (Pillar 1)'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Changes automatically sync to the Master Scheduler (`/scheduler`).
                </p>
              </div>
              <button aria-label="Close"
                type="button"
                onClick={() => setEditMode(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProgram} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Sunday Date</label>
                <input
                  type="date"
                  value={editDraft.sundayDate}
                  onChange={(e) => setEditDraft({ ...editDraft, sundayDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#00A3AD]"
                  required
                />
              </div>

              {editMode === 'enrichment' ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Start Time</label>
                      <input
                        type="time"
                        value={editDraft.enrichmentStartTime}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, enrichmentStartTime: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">End Time</label>
                      <input
                        type="time"
                        value={editDraft.enrichmentEndTime}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, enrichmentEndTime: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Enrichment Topic / LCDJ Module
                    </label>
                    <input
                      type="text"
                      value={editDraft.enrichmentTopic}
                      onChange={(e) =>
                        setEditDraft({ ...editDraft, enrichmentTopic: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Speaker Couple
                      </label>
                      <input
                        type="text"
                        value={editDraft.enrichmentSpeakerCouple}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, enrichmentSpeakerCouple: e.target.value })
                        }
                        placeholder="e.g., Jay❤️Ana"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Speaker Priest / Religious
                      </label>
                      <input
                        type="text"
                        value={editDraft.enrichmentSpeakerPriest}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, enrichmentSpeakerPriest: e.target.value })
                        }
                        placeholder="e.g., Fr. Ricky Bermas"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Venue Hall (Retreat House)
                    </label>
                    <input
                      type="text"
                      value={editDraft.enrichmentVenueHall}
                      onChange={(e) =>
                        setEditDraft({ ...editDraft, enrichmentVenueHall: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Handout / Discussion Guide URL (Optional)
                    </label>
                    <input
                      type="url"
                      value={editDraft.enrichmentHandoutUrl}
                      onChange={(e) =>
                        setEditDraft({ ...editDraft, enrichmentHandoutUrl: e.target.value })
                      }
                      placeholder="https://drive.google.com/..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Start Time</label>
                      <input
                        type="time"
                        value={editDraft.salubongStartTime}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, salubongStartTime: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">End Time</label>
                      <input
                        type="time"
                        value={editDraft.salubongEndTime}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, salubongEndTime: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Salubong &amp; Mass Venue Hall
                    </label>
                    <input
                      type="text"
                      value={editDraft.salubongVenueHall}
                      onChange={(e) =>
                        setEditDraft({ ...editDraft, salubongVenueHall: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Salubong Lead Couple
                      </label>
                      <input
                        type="text"
                        value={editDraft.salubongLeadCouple}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, salubongLeadCouple: e.target.value })
                        }
                        placeholder="e.g., Dado❤️Cory Hipolito"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Closing Mass Celebrant
                      </label>
                      <input
                        type="text"
                        value={editDraft.massCelebrant}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, massCelebrant: e.target.value })
                        }
                        placeholder="e.g., Fr. Edgar Moron"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Merienda / Fellowship Plan
                    </label>
                    <textarea
                      rows={3}
                      value={editDraft.meriendaPlan}
                      onChange={(e) =>
                        setEditDraft({ ...editDraft, meriendaPlan: e.target.value })
                      }
                      placeholder="e.g., Puto, pancit bilao, Tagaytay coffee hosted by Love Circles..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                </>
              )}

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditMode(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#CB333B] hover:bg-[#a82830] text-white font-semibold shadow-sm"
                >
                  Save &amp; Sync Scheduler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Community RSVP Modal */}
      {showRsvpModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 z-10 bg-white px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Sunday Afternoon Community RSVP — {weekendCode}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Confirm attendance for encountered couples, priests, religious, sponsors &amp;
                  prayer couples.
                </p>
              </div>
              <button aria-label="Close"
                type="button"
                onClick={() => setShowRsvpModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitRsvp} className="p-5 space-y-3.5 text-xs">
              {/* Dual Checkbox RSVP */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  Select Sessions Attending
                </p>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rsvpForm.attendingEnrichment}
                    onChange={(e) =>
                      setRsvpForm({ ...rsvpForm, attendingEnrichment: e.target.checked })
                    }
                    className="rounded border-slate-300 text-[#00A3AD] focus:ring-[#00A3AD]"
                  />
                  <span className="font-medium text-slate-800">
                    Attending {formatTime12h(program.enrichmentStartTime)} Community Enrichment
                    Session
                  </span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rsvpForm.attendingSalubong}
                    onChange={(e) =>
                      setRsvpForm({ ...rsvpForm, attendingSalubong: e.target.checked })
                    }
                    className="rounded border-slate-300 text-[#CB333B] focus:ring-[#CB333B]"
                  />
                  <span className="font-medium text-slate-800">
                    Attending {formatTime12h(program.salubongStartTime)} Grand Salubong &amp;
                    Closing Mass
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Couple, Priest, or Religious Name *
                  </label>
                  <input
                    type="text"
                    value={rsvpForm.coupleOrMemberName}
                    onChange={(e) =>
                      setRsvpForm({ ...rsvpForm, coupleOrMemberName: e.target.value })
                    }
                    placeholder="e.g., Eric❤️Judy Saclamitao"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Mobile / Contact Number
                  </label>
                  <input
                    type="text"
                    value={rsvpForm.contactPhone}
                    onChange={(e) => setRsvpForm({ ...rsvpForm, contactPhone: e.target.value })}
                    placeholder="+63 917 ..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block font-semibold text-slate-700 mb-1">Love Circle</label>
                  <input
                    type="text"
                    value={rsvpForm.loveCircleName}
                    onChange={(e) => setRsvpForm({ ...rsvpForm, loveCircleName: e.target.value })}
                    placeholder="e.g., BF Homes LC"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Headcount</label>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    value={rsvpForm.headcount}
                    onChange={(e) =>
                      setRsvpForm({ ...rsvpForm, headcount: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Car Plate (Gate Pass)
                  </label>
                  <input
                    type="text"
                    value={rsvpForm.carPlateNumber}
                    onChange={(e) =>
                      setRsvpForm({ ...rsvpForm, carPlateNumber: e.target.value })
                    }
                    placeholder="ABC 1234"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs uppercase"
                  />
                </div>
              </div>

              {/* Prayer Couple & Sponsor Tagging */}
              <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-900">
                  Special Welcoming Role (Zero Candidates Left Behind)
                </p>
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rsvpForm.isPrayerCouple}
                      onChange={(e) =>
                        setRsvpForm({ ...rsvpForm, isPrayerCouple: e.target.checked })
                      }
                      className="rounded border-amber-400 text-amber-600"
                    />
                    <span className="font-medium text-slate-800">Assigned Prayer Couple</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rsvpForm.isSponsorCouple}
                      onChange={(e) =>
                        setRsvpForm({ ...rsvpForm, isSponsorCouple: e.target.checked })
                      }
                      className="rounded border-amber-400 text-[#CB333B]"
                    />
                    <span className="font-medium text-slate-800">Sponsoring Couple</span>
                  </label>
                </div>

                {(rsvpForm.isPrayerCouple || rsvpForm.isSponsorCouple) && (
                  <div className="pt-1">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Welcoming Candidate Couple
                    </label>
                    {weekendCandidates.length > 0 ? (
                      <select
                        value={rsvpForm.assignedCandidateId}
                        onChange={(e) =>
                          setRsvpForm({ ...rsvpForm, assignedCandidateId: e.target.value })
                        }
                        className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs"
                      >
                        <option value="">Select candidate couple...</option>
                        {weekendCandidates.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.wifeName.trim()
                              ? `${c.husbandNickname}❤️${c.wifeNickname} (${c.husbandName} & ${c.wifeName})`
                              : c.husbandName}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={rsvpForm.assignedCandidateLabel}
                        onChange={(e) =>
                          setRsvpForm({ ...rsvpForm, assignedCandidateLabel: e.target.value })
                        }
                        placeholder="Enter candidate couple name..."
                        className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs"
                      />
                    )}
                  </div>
                )}
              </div>

              <div className="pt-1 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRsvpModal(false)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#CB333B] hover:bg-[#a82830] text-white font-semibold shadow-sm"
                >
                  Confirm Sunday RSVP
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Messenger / Viber Broadcast Generator Modal */}
      {showBroadcastModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <Card className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 z-10 bg-white px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-[#CB333B]" />
                  Sunday Salubong &amp; Enrichment Broadcast
                </h3>
                <p className="text-[11px] text-slate-500">
                  Ready-to-paste announcement for WWME Messenger, Viber, and Love Circle group
                  chats.
                </p>
              </div>
              <button aria-label="Close"
                type="button"
                onClick={() => setShowBroadcastModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-800 bg-slate-50 border border-slate-200 rounded-xl p-4">
                {broadcastCopy}
              </pre>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBroadcastModal(false)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleCopyBroadcast}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#00A3AD] hover:bg-[#00868f] text-white text-xs font-semibold shadow-sm transition-colors"
                >
                  {copiedBroadcast ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Copied to Clipboard!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy for Messenger / Viber
                    </>
                  )}
                </button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </section>
  );
}
