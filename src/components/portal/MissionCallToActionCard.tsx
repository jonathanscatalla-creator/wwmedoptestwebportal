'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  Award,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Hand,
  Heart,
  MapPin,
  Mic,
  QrCode,
  Send,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import { WEEKEND_MODE_META, resolveWeekendMode } from '@/lib/weekend-modes';
import { formatWeekendName } from '@/lib/utils';
import { getDialectCopy } from '@/lib/i18n/dialects';
import type { CommunityProfile, PresenterPreferredRole, WeekendBatch } from '@/types/communio';

interface MissionCallToActionCardProps {
  mode?: 'member' | 'team';
  myProfile: CommunityProfile | null;
  onOpenWeekendDetail: (weekendId: string) => void;
  onOpenCalendar: () => void;
}

export function MissionCallToActionCard({
  mode = 'member',
  myProfile,
  onOpenWeekendDetail,
  onOpenCalendar,
}: MissionCallToActionCardProps) {
  const activeDialect = useCommunioStore((s) => s.activeDialect);
  const copy = getDialectCopy(activeDialect);
  const weekends = useCommunioStore((s) => s.weekends);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const rookieWeekendRecords = useCommunioStore((s) => s.rookieWeekendRecords);
  const presenterAvailabilities = useCommunioStore((s) => s.presenterAvailabilities ?? []);
  const submitPresenterAvailability = useCommunioStore((s) => s.submitPresenterAvailability);
  const candidateReferrals = useCommunioStore((s) => s.candidateReferrals ?? []);
  const submitCandidateReferral = useCommunioStore((s) => s.submitCandidateReferral);

  const isClergy = myProfile?.entityType === 'clergy_religious';
  const myName = myProfile?.displayName || 'Our Family';
  const myProfileId = myProfile?.id || 'guest-member';

  // Determine how many Weekends this couple/priest has presented
  const presentedWeekendsCount = useMemo(() => {
    if (!myProfile) return 0;
    const nameLower = myProfile.displayName.toLowerCase();
    const wkIds = new Set(
      weekendTeams
        .filter(
          (t) =>
            (t.roleType === 'set_1' ||
              t.roleType === 'set_2' ||
              t.roleType === 'set_3_mentor' ||
              t.roleType === 'presenting_priest') &&
            t.coupleOrPriestName.toLowerCase().includes(nameLower.split(' ')[0] || '___')
        )
        .map((t) => t.weekendId)
    );
    return wkIds.size;
  }, [myProfile, weekendTeams]);

  // Community Home (mode='member') is strictly for non-team couples ("Invite a Couple or Priest" only).
  // Presenting Team Portal (mode='team') focuses on "Give a Weekend".
  const missionTab: 'give' | 'invite' = mode === 'team' ? 'give' : 'invite';
  const [showAffirmations, setShowAffirmations] = useState(false);
  const [missionPopupOpen, setMissionPopupOpen] = useState(false);

  // Express Availability Modal state
  const [availModalWeekend, setAvailModalWeekend] = useState<WeekendBatch | null>(null);
  const [availRole, setAvailRole] = useState<PresenterPreferredRole>(
    isClergy ? 'presenting_priest' : 'presenting_couple'
  );
  const [availTalkSet, setAvailTalkSet] = useState<'set_1' | 'set_2' | 'set_3' | 'any'>('any');
  const [availNotes, setAvailNotes] = useState('');
  const [availSaved, setAvailSaved] = useState(false);

  // Refer a Couple / Priest Modal state
  const [referModalOpen, setReferModalOpen] = useState(false);
  const [prospectType, setProspectType] = useState<'couple' | 'clergy_religious'>('couple');
  const [husbandName, setHusbandName] = useState('');
  const [wifeName, setWifeName] = useState('');
  const [clergyName, setClergyName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [email, setEmail] = useState('');
  const [targetWeekendId, setTargetWeekendId] = useState('');
  const [referNotes, setReferNotes] = useState('');
  const [referSaved, setReferSaved] = useState(false);

  // Shareable Invite Link + QR state
  const [copiedLink, setCopiedLink] = useState(false);
  const [showQr, setShowQr] = useState(false);

  const upcomingWeekends = useMemo(() => {
    return weekends
      .filter((w) => w.status !== 'completed')
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .slice(0, 4);
  }, [weekends]);

  const myRookieRecords = useMemo(() => {
    if (!myProfile) return [];
    const nameLower = myProfile.displayName.toLowerCase();
    return rookieWeekendRecords.filter(
      (r) =>
        r.presentingProfileId === myProfile.id ||
        r.presentingCoupleName.toLowerCase() === nameLower
    );
  }, [rookieWeekendRecords, myProfile]);

  const myAvailabilities = useMemo(
    () => presenterAvailabilities.filter((a) => a.profileId === myProfileId),
    [presenterAvailabilities, myProfileId]
  );

  const myReferrals = useMemo(
    () => candidateReferrals.filter((r) => r.referringProfileId === myProfileId),
    [candidateReferrals, myProfileId]
  );

  const referralUrl = useMemo(() => {
    const base =
      typeof window !== 'undefined' ? window.location.origin : 'https://wwme-dop.vercel.app';
    return `${base}/apply?referredBy=${encodeURIComponent(myName)}`;
  }, [myName]);

  const handleCopyReferralLink = async () => {
    try {
      await navigator.clipboard.writeText(referralUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard fallback not available
    }
  };

  const handleSubmitAvailability = (e: FormEvent) => {
    e.preventDefault();
    if (!availModalWeekend) return;
    submitPresenterAvailability({
      weekendId: availModalWeekend.id,
      profileId: myProfileId,
      presenterName: myName,
      rolePreferred: availRole,
      preferredTalkSet: availRole === 'presenting_couple' ? availTalkSet : 'any',
      notes: availNotes.trim() || undefined,
    });
    setAvailNotes('');
    setAvailModalWeekend(null);
    setAvailSaved(true);
    setTimeout(() => setAvailSaved(false), 5000);
  };

  const handleSubmitReferral = (e: FormEvent) => {
    e.preventDefault();
    submitCandidateReferral({
      referringProfileId: myProfileId,
      referringName: myName,
      prospectType,
      husbandName: prospectType === 'couple' ? husbandName.trim() : undefined,
      wifeName: prospectType === 'couple' ? wifeName.trim() : undefined,
      clergyName: prospectType === 'clergy_religious' ? clergyName.trim() : undefined,
      contactNumber: contactNumber.trim() || undefined,
      email: email.trim() || undefined,
      targetWeekendId: targetWeekendId || upcomingWeekends[0]?.id,
      notes: referNotes.trim() || undefined,
    });
    setHusbandName('');
    setWifeName('');
    setClergyName('');
    setContactNumber('');
    setEmail('');
    setReferNotes('');
    setReferModalOpen(false);
    setReferSaved(true);
    setTimeout(() => setReferSaved(false), 5000);
  };

  return (
    <>
      <Card
        accentStrip={missionTab === 'give' ? 'yellow' : 'red'}
        role="button"
        tabIndex={0}
        onClick={() => setMissionPopupOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setMissionPopupOpen(true);
          }
        }}
        className="cursor-pointer overflow-hidden border-2 border-slate-200/80 transition-shadow hover:shadow-md"
      >
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {missionTab === 'give' ? (
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#F0B323]/25 text-amber-900">
                  <Mic className="h-4 w-4 text-[#CB333B]" />
                </span>
              ) : (
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#CB333B]/10 text-[#CB333B]">
                  <Heart className="h-4 w-4" />
                </span>
              )}
              <div>
                <CardTitle className="text-base font-montserrat-medium lowercase">
                  {missionTab === 'give' ? copy.giveWeekendTitle : copy.inviteTitle}
                </CardTitle>
                <p className="text-[11px] font-montserrat-light text-[#53565A]/75">
                  {missionTab === 'give' ? copy.giveWeekendSubtitle : copy.inviteSubtitle}
                </p>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {missionTab === 'give' ? (
            <>
              {/* Presenter Witness & Affirmation Banner */}
              <div className="rounded-xl border border-[#F0B323]/40 bg-gradient-to-r from-[#F0B323]/15 via-[#FAFAF8] to-white p-3.5 text-xs">
                <p className="font-montserrat-medium text-[#53565A] flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#CB333B]" />
                  {copy.giveWeekendBannerLead(myName)}
                </p>
                <p className="mt-1 text-[11px] font-montserrat-light text-[#53565A]/80">
                  {presentedWeekendsCount > 0
                    ? `You have gifted your witness across ${presentedWeekendsCount} ${
                        presentedWeekendsCount === 1 ? 'Weekend' : 'Weekends'
                      } in the Diocese of Parañaque.`
                    : copy.giveWeekendSubtitle}
                </p>

                {myRookieRecords.length > 0 && (
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => setShowAffirmations((v) => !v)}
                      className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#007a82] hover:underline"
                    >
                      <Award className="h-3.5 w-3.5 text-[#F0B323]" />
                      {copy.rookieAffirmationsLabel} ({myRookieRecords.length})
                      {showAffirmations ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                    {showAffirmations && (
                      <div className="mt-2 space-y-1.5">
                        {myRookieRecords.map((rec) => (
                          <div
                            key={rec.id}
                            className="rounded-lg border border-amber-200/80 bg-white px-2.5 py-2 text-[11px]"
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <EntityTagButton
                                variant="yellow"
                                showChevron
                                target={{
                                  kind: 'info',
                                  category: 'rookie weekend affirmation',
                                  title: `${rec.weekendLabel} — ${rec.talkSet.replace('_', ' ').toUpperCase()}`,
                                  subtitle: `Observing Admin: ${rec.observingAdminCouple}`,
                                  summary:
                                    rec.affirmationNotes ||
                                    rec.zetNote ||
                                    'Affirmation recorded for presenting team witness.',
                                }}
                              >
                                🎖️ {rec.weekendLabel} — {rec.talkSet.replace('_', ' ').toUpperCase()}
                              </EntityTagButton>
                              <span className="text-slate-500">
                                Admin: {rec.observingAdminCouple}
                              </span>
                            </div>
                            {(rec.affirmationNotes || rec.zetNote) && (
                              <p className="mt-1 italic text-slate-600">
                                &ldquo;{rec.affirmationNotes || rec.zetNote}&rdquo;
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {availSaved && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    Thank you! Your availability has been sent to Pillar 2 (Teams) and ZET.
                  </span>
                </div>
              )}

              {/* Upcoming Weekends for Presenting */}
              <div className="space-y-2">
                <p className="text-[11px] font-montserrat-medium text-slate-500">
                  {copy.upcomingZoneWeekendsLabel}
                </p>
                {upcomingWeekends.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 bg-[#FAFAF8] p-3 text-center text-xs text-slate-500">
                    No upcoming Weekends scheduled yet.
                  </p>
                ) : (
                  upcomingWeekends.map((w) => {
                    const meta = WEEKEND_MODE_META[resolveWeekendMode(w)];
                    const alreadyVolunteered = myAvailabilities.some((a) => a.weekendId === w.id);
                    const openSlots =
                      4 -
                      weekendTeams.filter(
                        (t) =>
                          t.weekendId === w.id &&
                          (t.roleType === 'set_1' ||
                            t.roleType === 'set_2' ||
                            t.roleType === 'set_3_mentor' ||
                            t.roleType === 'presenting_priest') &&
                          t.coupleOrPriestName.trim().length > 0
                      ).length;

                    return (
                      <div
                        key={w.id}
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenWeekendDetail(w.id);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            e.stopPropagation();
                            onOpenWeekendDetail(w.id);
                          }
                        }}
                        className="group cursor-pointer rounded-xl border border-slate-200 bg-[#FAFAF8] p-3 transition-colors hover:border-[#F0B323]"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 text-left">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-heading text-xs font-semibold text-[#53565A] group-hover:text-[#CB333B]">
                                {formatWeekendName(w.startDate)} Weekend
                              </span>
                              <EntityTagButton
                                variant="teal"
                                target={{ kind: 'weekend', weekendId: w.id }}
                              >
                                {meta.badgeLabel}
                              </EntityTagButton>
                            </div>
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                              <MapPin className="h-3 w-3 text-[#CB333B] shrink-0" />
                              <span className="truncate">
                                {w.venueName} • {w.startDate}
                              </span>
                            </p>
                          </div>

                          {alreadyVolunteered ? (
                            <EntityTagButton
                              variant="emerald"
                              showChevron
                              target={{ kind: 'weekend', weekendId: w.id }}
                            >
                              {copy.availabilitySentBadge}
                            </EntityTagButton>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setAvailRole(isClergy ? 'presenting_priest' : 'presenting_couple');
                                setAvailTalkSet('any');
                                setAvailNotes('');
                                setAvailModalWeekend(w);
                              }}
                              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#CB333B] hover:bg-[#a82830] px-2.5 py-1.5 text-[11px] font-montserrat-medium text-white shadow-2xs"
                            >
                              <Hand className="h-3.5 w-3.5 text-[#F0B323]" />
                              {copy.expressAvailabilityCta}
                            </button>
                          )}
                        </div>
                        {openSlots > 0 && (
                          <p className="mt-1.5 text-[10px] font-medium text-amber-800">
                            {openSlots} open presenting {openSlots === 1 ? 'slot' : 'slots'}
                          </p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <>
              {/* Quick Share Link & Referral CTA */}
              <div className="rounded-xl border border-[#CB333B]/25 bg-gradient-to-r from-[#CB333B]/6 via-[#FAFAF8] to-white p-3.5 space-y-2.5">
                <div
                  className="flex flex-wrap items-center gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setReferModalOpen(true)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#CB333B] hover:bg-[#a82830] px-3 py-2 text-xs font-montserrat-medium text-white shadow-xs"
                  >
                    <UserPlus className="h-3.5 w-3.5 text-[#F0B323]" />
                    {copy.referToPillar1Cta}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyReferralLink}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-montserrat-medium text-[#53565A] hover:border-[#CB333B]/40"
                  >
                    {copiedLink ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-[#00A3AD]" />
                    )}
                    {copiedLink ? copy.inviteLinkCopiedCta : copy.copyInviteLinkCta}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQr((v) => !v)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-montserrat-medium text-[#53565A] hover:border-[#00A3AD]"
                  >
                    <QrCode className="h-3.5 w-3.5 text-[#53565A]" />
                    QR
                  </button>
                </div>

                {showQr && (
                  <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-2.5">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${encodeURIComponent(
                        referralUrl
                      )}`}
                      alt="WWME Weekend Invitation QR Code"
                      className="h-24 w-24 rounded-md border border-slate-100"
                    />
                    <div className="min-w-0 text-[11px] text-slate-600 space-y-1">
                      <p className="font-semibold text-[#53565A]">Scan to Apply for a Weekend</p>
                      <p className="break-all text-[10px] text-slate-400">{referralUrl}</p>
                    </div>
                  </div>
                )}
              </div>

              {referSaved && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    Referral sent! Pillar 1 (The Weekend) and ZET have been notified to follow up.
                  </span>
                </div>
              )}

              {/* Upcoming Weekend Dates to Share */}
              <div className="space-y-2">
                <p className="text-[11px] font-montserrat-medium text-slate-500">
                  {copy.upcomingInviteWeekendsLabel}
                </p>
                <div className="space-y-2">
                  {upcomingWeekends.map((w) => {
                    const meta = WEEKEND_MODE_META[resolveWeekendMode(w)];
                    return (
                      <div
                        key={w.id}
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenWeekendDetail(w.id);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            e.stopPropagation();
                            onOpenWeekendDetail(w.id);
                          }
                        }}
                        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF8] px-3 py-2.5 text-left transition-colors hover:border-[#CB333B]/40 hover:bg-white"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-heading text-xs font-semibold text-[#53565A]">
                              {formatWeekendName(w.startDate)} Weekend
                            </span>
                            <EntityTagButton
                              variant="teal"
                              target={{ kind: 'weekend', weekendId: w.id }}
                            >
                              {meta.badgeLabel}
                            </EntityTagButton>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                            {w.venueName} • {w.startDate}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Track My Invited Candidates */}
              {myReferrals.length > 0 && (
                <div className="space-y-1.5 border-t border-slate-100 pt-3">
                  <p className="text-[11px] font-montserrat-medium text-slate-500">
                    {copy.myInvitedCandidatesLabel} ({myReferrals.length})
                  </p>
                  <div className="space-y-1.5">
                    {myReferrals.slice(0, 4).map((ref) => {
                      const label =
                        ref.prospectType === 'clergy_religious'
                          ? ref.clergyName || 'Priest / Religious'
                          : [ref.husbandName, ref.wifeName].filter(Boolean).join(' ❤️ ');
                      return (
                        <div
                          key={ref.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <span className="font-semibold text-[#53565A] truncate">{label}</span>
                          <EntityTagButton
                            variant="teal"
                            showChevron
                            target={{
                              kind: 'info',
                              category: 'referral status',
                              title: label,
                              subtitle:
                                ref.status === 'registered'
                                  ? 'Registered'
                                  : ref.status === 'contacted'
                                  ? 'Contacted'
                                  : 'Sent to Pillar 1',
                              summary: `Referred by ${ref.referringName}.`,
                              tags: ref.targetWeekendId
                                ? [
                                    {
                                      label: 'Open Target Weekend',
                                      variant: 'red',
                                      target: { kind: 'weekend', weekendId: ref.targetWeekendId },
                                    },
                                  ]
                                : undefined,
                            }}
                          >
                            {ref.status === 'registered'
                              ? 'Registered'
                              : ref.status === 'contacted'
                              ? 'Contacted'
                              : 'Sent to Pillar 1'}
                          </EntityTagButton>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Calendar Modal Shortcut */}
          <div
            className="border-t border-slate-100 pt-2.5 flex justify-end"
            onClick={(e) => e.stopPropagation()}
          >
            <Button type="button" variant="outline" size="sm" onClick={onOpenCalendar}>
              <CalendarDays className="h-3.5 w-3.5 text-[#00A3AD]" />
              {copy.openCommunityCalendarCta}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Full-Screen Mission Pop-Up Modal ("Share the Gift of Love" / "Share Your Love on a Weekend") */}
      {missionPopupOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label={missionTab === 'give' ? copy.giveWeekendTitle : copy.inviteTitle}
          onClick={() => setMissionPopupOpen(false)}
        >
          <div
            className="relative w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-[#FFFDF7] to-white px-5 py-4">
              <div className="flex items-center gap-2.5 min-w-0">
                {missionTab === 'give' ? (
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0B323]/25 text-amber-900">
                    <Mic className="h-5 w-5 text-[#CB333B]" />
                  </span>
                ) : (
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#CB333B]/10 text-[#CB333B]">
                    <Heart className="h-5 w-5" />
                  </span>
                )}
                <div className="min-w-0">
                  <h2 className="font-heading text-lg sm:text-xl font-montserrat-medium lowercase text-[#53565A]">
                    {missionTab === 'give' ? copy.giveWeekendTitle : copy.inviteTitle}
                  </h2>
                  <p className="text-xs sm:text-sm font-montserrat-light text-[#53565A]/80">
                    {missionTab === 'give' ? copy.giveWeekendSubtitle : copy.inviteSubtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMissionPopupOpen(false)}
                aria-label="Close"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-[#CB333B]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-5">
              {missionTab === 'give' ? (
                <>
                  <div className="rounded-2xl border border-[#F0B323]/45 bg-gradient-to-r from-[#F0B323]/15 via-[#FFFDF7] to-white p-4 space-y-1.5">
                    <p className="text-sm font-montserrat-medium text-[#53565A] flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-[#CB333B] shrink-0" />
                      {copy.giveWeekendBannerLead(myName)}
                    </p>
                    <p className="text-xs text-[#53565A]/80">
                      {presentedWeekendsCount > 0
                        ? `You have shared your joyful witness across ${presentedWeekendsCount} ${
                            presentedWeekendsCount === 1 ? 'Weekend' : 'Weekends'
                          } in the Diocese of Parañaque.`
                        : copy.giveWeekendSubtitle}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {copy.upcomingZoneWeekendsLabel}
                    </p>
                    {upcomingWeekends.map((w) => {
                      const meta = WEEKEND_MODE_META[resolveWeekendMode(w)];
                      const alreadyVolunteered = myAvailabilities.some((a) => a.weekendId === w.id);
                      return (
                        <div
                          key={w.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => onOpenWeekendDetail(w.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onOpenWeekendDetail(w.id);
                            }
                          }}
                          className="cursor-pointer rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 transition-colors hover:border-[#F0B323] hover:bg-white"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-heading text-sm font-semibold text-[#53565A]">
                                  {formatWeekendName(w.startDate)} Weekend
                                </span>
                                <EntityTagButton
                                  variant="teal"
                                  target={{ kind: 'weekend', weekendId: w.id }}
                                >
                                  {meta.badgeLabel}
                                </EntityTagButton>
                              </div>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {w.venueName} • {w.startDate}
                              </p>
                            </div>
                            {alreadyVolunteered ? (
                              <EntityTagButton
                                variant="emerald"
                                showChevron
                                target={{ kind: 'weekend', weekendId: w.id }}
                              >
                                {copy.availabilitySentBadge}
                              </EntityTagButton>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setAvailRole(isClergy ? 'presenting_priest' : 'presenting_couple');
                                  setAvailTalkSet('any');
                                  setAvailNotes('');
                                  setAvailModalWeekend(w);
                                }}
                                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#CB333B] hover:bg-[#a82830] px-3.5 py-2 text-xs font-montserrat-medium text-white shadow-xs"
                              >
                                <Hand className="h-4 w-4 text-[#F0B323]" />
                                {copy.expressAvailabilityCta}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-2xl border border-[#CB333B]/25 bg-gradient-to-br from-[#FFFDF7] to-red-50/40 p-4 space-y-3">
                    <p className="text-sm font-montserrat-medium text-[#53565A]">
                      {copy.inviteSubtitle}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMissionPopupOpen(false);
                          setReferModalOpen(true);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#CB333B] hover:bg-[#a82830] px-4 py-2.5 text-xs font-montserrat-medium text-white shadow-xs"
                      >
                        <UserPlus className="h-4 w-4 text-[#F0B323]" />
                        {copy.referToPillar1Cta}
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyReferralLink}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-montserrat-medium text-[#53565A] hover:border-[#00A3AD]"
                      >
                        {copiedLink ? (
                          <Check className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <Copy className="h-4 w-4 text-[#00A3AD]" />
                        )}
                        {copiedLink ? copy.inviteLinkCopiedCta : copy.copyInviteLinkCta}
                      </button>
                    </div>
                    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(
                          referralUrl
                        )}`}
                        alt="WWME Weekend Invitation QR Code"
                        className="h-24 w-24 shrink-0 rounded-lg border border-slate-100"
                      />
                      <div className="min-w-0 space-y-1 text-xs text-slate-600">
                        <p className="font-semibold text-[#53565A]">
                          Share this QR code with a couple or priest you love
                        </p>
                        <p className="break-all text-[11px] text-slate-400">{referralUrl}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {copy.upcomingInviteWeekendsLabel}
                    </p>
                    {upcomingWeekends.map((w) => {
                      const meta = WEEKEND_MODE_META[resolveWeekendMode(w)];
                      return (
                        <div
                          key={w.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => onOpenWeekendDetail(w.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onOpenWeekendDetail(w.id);
                            }
                          }}
                          className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF8] px-3.5 py-3 text-left transition-colors hover:border-[#CB333B]/45 hover:bg-white"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-heading text-sm font-semibold text-[#53565A]">
                                {formatWeekendName(w.startDate)} Weekend
                              </span>
                              <EntityTagButton
                                variant="teal"
                                target={{ kind: 'weekend', weekendId: w.id }}
                              >
                                {meta.badgeLabel}
                              </EntityTagButton>
                            </div>
                            <p className="mt-0.5 text-xs text-slate-500 truncate">
                              {w.venueName} • {w.startDate}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {myReferrals.length > 0 && (
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {copy.myInvitedCandidatesLabel} ({myReferrals.length})
                      </p>
                      <div className="space-y-1.5">
                        {myReferrals.map((ref) => {
                          const label =
                            ref.prospectType === 'clergy_religious'
                              ? ref.clergyName || 'Priest / Religious'
                              : [ref.husbandName, ref.wifeName].filter(Boolean).join(' ❤️ ');
                          return (
                            <div
                              key={ref.id}
                              className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF8] px-3.5 py-2.5 text-xs"
                            >
                              <span className="font-semibold text-[#53565A] truncate">{label}</span>
                              <EntityTagButton
                                variant="teal"
                                showChevron
                                target={{
                                  kind: 'info',
                                  category: 'referral status',
                                  title: label,
                                  subtitle:
                                    ref.status === 'registered'
                                      ? 'Registered'
                                      : ref.status === 'contacted'
                                      ? 'Contacted'
                                      : 'Sent to Pillar 1',
                                  summary: `Referred by ${ref.referringName}.`,
                                  tags: ref.targetWeekendId
                                    ? [
                                        {
                                          label: 'Open Target Weekend',
                                          variant: 'red',
                                          target: {
                                            kind: 'weekend',
                                            weekendId: ref.targetWeekendId,
                                          },
                                        },
                                      ]
                                    : undefined,
                                }}
                              >
                                {ref.status === 'registered'
                                  ? 'Registered'
                                  : ref.status === 'contacted'
                                  ? 'Contacted'
                                  : 'Sent to Pillar 1'}
                              </EntityTagButton>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Express Availability Modal */}
      {availModalWeekend && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
          onClick={() => setAvailModalWeekend(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="font-heading text-sm font-semibold text-[#53565A]">
                  Express Availability to Present
                </h3>
                <p className="text-[11px] text-slate-500">
                  {formatWeekendName(availModalWeekend.startDate)} Weekend •{' '}
                  {availModalWeekend.venueName}
                </p>
              </div>
              <button aria-label="Close"
                type="button"
                onClick={() => setAvailModalWeekend(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitAvailability} className="space-y-3.5 p-5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Preferred Service Role</label>
                <select
                  value={availRole}
                  onChange={(e) => setAvailRole(e.target.value as PresenterPreferredRole)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  {isClergy ? (
                    <option value="presenting_priest">Presenting Team Priest</option>
                  ) : (
                    <>
                      <option value="presenting_couple">Presenting Couple</option>
                      <option value="admin_couple">Observing / Admin Couple</option>
                    </>
                  )}
                </select>
              </div>

              {availRole === 'presenting_couple' && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Preferred Talk Set
                  </label>
                  <select
                    value={availTalkSet}
                    onChange={(e) =>
                      setAvailTalkSet(e.target.value as 'set_1' | 'set_2' | 'set_3' | 'any')
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="any">Any Talk Set (Wherever Needed)</option>
                    <option value="set_1">1st Set</option>
                    <option value="set_2">2nd Set</option>
                    <option value="set_3">3rd Set (Mentor)</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Notes for Pillar 2 (Teams) &amp; ZET (Optional)
                </label>
                <textarea
                  rows={2}
                  value={availNotes}
                  onChange={(e) => setAvailNotes(e.target.value)}
                  placeholder="e.g., Ready for workshopping starting next month..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAvailModalWeekend(null)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#CB333B] hover:bg-[#a82830] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send Availability
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Refer a Couple or Priest Modal */}
      {referModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
          onClick={() => setReferModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="font-heading text-sm font-semibold text-[#53565A]">
                  Refer a Couple or Priest to Pillar 1
                </h3>
                <p className="text-[11px] text-slate-500">
                  Pillar 1 (The Weekend) will send them a warm pastoral invitation.
                </p>
              </div>
              <button aria-label="Close"
                type="button"
                onClick={() => setReferModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitReferral} className="space-y-3 p-5 text-xs">
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setProspectType('couple')}
                  className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold ${
                    prospectType === 'couple' ? 'bg-white text-[#CB333B] shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  Married Couple
                </button>
                <button
                  type="button"
                  onClick={() => setProspectType('clergy_religious')}
                  className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold ${
                    prospectType === 'clergy_religious'
                      ? 'bg-white text-[#007a82] shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  Priest / Religious
                </button>
              </div>

              {prospectType === 'couple' ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Husband Name *</label>
                    <input
                      type="text"
                      value={husbandName}
                      onChange={(e) => setHusbandName(e.target.value)}
                      required
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Wife Name *</label>
                    <input
                      type="text"
                      value={wifeName}
                      onChange={(e) => setWifeName(e.target.value)}
                      required
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Priest / Religious Name *
                  </label>
                  <input
                    type="text"
                    value={clergyName}
                    onChange={(e) => setClergyName(e.target.value)}
                    placeholder="e.g., Fr. Juan Dela Cruz"
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="0917-xxx-xxxx"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="optional@email.com"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Weekend</label>
                <select
                  value={targetWeekendId}
                  onChange={(e) => setTargetWeekendId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="">Next Available Weekend</option>
                  {upcomingWeekends.map((w) => (
                    <option key={w.id} value={w.id}>
                      {formatWeekendName(w.startDate)} — {w.venueName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Pastoral Note (Optional)
                </label>
                <textarea
                  rows={2}
                  value={referNotes}
                  onChange={(e) => setReferNotes(e.target.value)}
                  placeholder="How you know them, parish, best time to reach out..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setReferModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#CB333B] hover:bg-[#a82830] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Send className="h-3.5 w-3.5" />
                  Submit to Pillar 1
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
