'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import {
  Bell,
  Calendar,
  CheckCheck,
  Flame,
  Heart,
  Lock,
  Mail,
  MessageCircle,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  WwmeWatermark,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { BoardNotificationSettingsCard } from '@/components/zet/BoardNotificationSettingsCard';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import {
  buildHydratedVigilGrid,
  buildSustainReminderAlerts,
} from '@/lib/sustain-weekend-sync';
import {
  formatWeekendName,
  getDaysUntilWeekend,
  getNextUpcomingWeekend,
} from '@/lib/utils';
import type { BoardNotificationRoleKey } from '@/types/communio';

export default function BoardNotificationsPage() {
  const { isZET, isPillar, role } = usePermissions();
  const { firebaseUser } = useFirebaseAuth();

  const portalNotifications = useCommunioStore((s) => s.portalNotifications);
  const markPortalNotificationRead = useCommunioStore((s) => s.markPortalNotificationRead);
  const markAllPortalNotificationsRead = useCommunioStore(
    (s) => s.markAllPortalNotificationsRead
  );
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const memberNotificationChannels = useCommunioStore((s) => s.memberNotificationChannels);
  const setMemberNotificationChannel = useCommunioStore((s) => s.setMemberNotificationChannel);

  const weekends = useCommunioStore((s) => s.weekends);
  const prayerVigilSlots = useCommunioStore((s) => s.prayerVigilSlots);
  const prayerCoupleOffers = useCommunioStore((s) => s.prayerCoupleOffers);
  const salubongRsvps = useCommunioStore((s) => s.salubongRsvps);
  const weekendRideNeeds = useCommunioStore((s) => s.weekendRideNeeds);
  const weekendLogisticsOffers = useCommunioStore((s) => s.weekendLogisticsOffers);
  const candidates = useCommunioStore((s) => s.candidates);
  const candidatePrayerMatches = useCommunioStore((s) => s.candidatePrayerMatches);

  const activeProfile = useMemo(() => {
    if (claimedProfileId) {
      const found = communityProfiles.find((p) => p.id === claimedProfileId);
      if (found) return found;
    }
    if (firebaseUser?.email) {
      const lower = firebaseUser.email.toLowerCase();
      const byEmail = communityProfiles.find(
        (p) =>
          p.husbandEmail?.toLowerCase() === lower ||
          p.wifeEmail?.toLowerCase() === lower ||
          p.clergyEmail?.toLowerCase() === lower ||
          p.survivingSpouseEmail?.toLowerCase() === lower
      );
      if (byEmail) return byEmail;
    }
    return communityProfiles[0] ?? null;
  }, [claimedProfileId, communityProfiles, firebaseUser]);

  const hasSavedPhone = Boolean(
    activeProfile?.userProvidedPhone === true &&
      (activeProfile.husbandPhone?.trim() ||
        activeProfile.wifePhone?.trim() ||
        activeProfile.clergyPhone?.trim())
  );

  const isBoardMember = isZET || isPillar;
  const roleNotifs = portalNotifications.filter((n) =>
    n.recipientRoles.includes(role as BoardNotificationRoleKey)
  );

  const toggleMemberChannel = (key: 'in_app' | 'email' | 'sms' | 'whatsapp') => {
    if ((key === 'sms' || key === 'whatsapp') && !hasSavedPhone) return;
    setMemberNotificationChannel(key, !memberNotificationChannels[key]);
  };

  // Next Upcoming Diocesan Weekend & Gentle T-7 / T-48 Sustaining Reminders
  const nextWeekend = useMemo(() => getNextUpcomingWeekend(weekends), [weekends]);
  const daysUntil = nextWeekend ? getDaysUntilWeekend(nextWeekend.startDate) : null;

  const sustainReminderData = useMemo(() => {
    if (!nextWeekend) return null;
    const vigilHours = buildHydratedVigilGrid(nextWeekend.id, prayerVigilSlots);
    const openVigilHoursCount = vigilHours.filter((h) => !h.isCovered).length;

    const weekendCandidates = candidates.filter((c) => c.weekendId === nextWeekend.id);
    const weekendOffers = prayerCoupleOffers.filter((o) => o.weekendId === nextWeekend.id);
    const matchedIds = new Set([
      ...candidatePrayerMatches
        .filter((m) => m.weekendId === nextWeekend.id && Boolean(m.prayerCoupleDisplayName))
        .map((m) => m.candidateId),
      ...weekendOffers
        .filter((o) => Boolean(o.matchedCandidateId))
        .map((o) => o.matchedCandidateId as string),
    ]);
    const openPrayerCouplesNeeded = Math.max(
      0,
      weekendCandidates.length - matchedIds.size
    );

    const profileId = activeProfile?.id ?? '';
    const uid = firebaseUser?.uid ?? '';
    const myOffer =
      weekendOffers.find(
        (o) => (uid && o.userUid === uid) || (profileId && o.prayerProfileId === profileId)
      ) ?? null;
    const mySalubongRsvp =
      salubongRsvps.find(
        (r) =>
          r.weekendId === nextWeekend.id &&
          ((uid && r.userUid === uid) || (profileId && r.profileId === profileId))
      ) ?? null;

    const openRideNeedsCount = (weekendRideNeeds ?? []).filter(
      (n) => n.weekendId === nextWeekend.id && !n.fulfilledByOfferId
    ).length;
    const myLogisticsOffers = (weekendLogisticsOffers ?? []).filter(
      (o) =>
        o.weekendId === nextWeekend.id &&
        ((uid && o.userUid === uid) || (profileId && o.profileId === profileId))
    );

    const alerts = buildSustainReminderAlerts({
      weekend: nextWeekend,
      daysUntil: daysUntil ?? 0,
      openVigilHours: openVigilHoursCount,
      unmatchedCandidatesCount: openPrayerCouplesNeeded,
      openRideNeedsCount,
      myOffer,
      myLogisticsOffers,
      mySalubongAttending: Boolean(mySalubongRsvp?.attending),
      memberChannels: memberNotificationChannels,
      hasSavedPhone,
    });

    const activeChannels: string[] = [];
    if (memberNotificationChannels.in_app) activeChannels.push('In-App');
    if (memberNotificationChannels.email) activeChannels.push('Email');
    if (hasSavedPhone && memberNotificationChannels.sms) activeChannels.push('SMS');
    if (hasSavedPhone && memberNotificationChannels.whatsapp) activeChannels.push('WhatsApp');

    return {
      openVigilHoursCount,
      openPrayerCouplesNeeded,
      openRideNeedsCount,
      myOffer,
      mySalubongRsvp,
      alerts,
      activeChannels: activeChannels.length > 0 ? activeChannels : ['In-App'],
    };
  }, [
    nextWeekend,
    daysUntil,
    prayerVigilSlots,
    candidates,
    prayerCoupleOffers,
    candidatePrayerMatches,
    salubongRsvps,
    weekendRideNeeds,
    weekendLogisticsOffers,
    activeProfile,
    firebaseUser,
    memberNotificationChannels,
    hasSavedPhone,
  ]);

  return (
    <div className="space-y-6">
      <Card className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <WwmeWatermark className="absolute -right-6 -top-8 h-48 w-48" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <EntityTagButton
              variant="teal"
              icon={<Bell className="h-3.5 w-3.5" />}
              target={{
                kind: 'info',
                category: 'notification center',
                title: isBoardMember
                  ? 'ZET & Board Notification Center'
                  : 'Member Notification Center',
                subtitle: `${roleNotifs.length} alerts for your role`,
                summary:
                  'Defaults to In-App and Email notifications under our RA 10173 Data Minimization Policy. SMS and WhatsApp stay locked unless you save a voluntary mobile number.',
              }}
            >
              {isBoardMember
                ? 'ZET & Board Notification Center'
                : 'Member Notification Center'}
            </EntityTagButton>
            <h1 className="mt-2 font-heading text-2xl font-medium lowercase text-[#53565A]">
              notification channels &amp; gentle reminders
            </h1>
            <p className="mt-1 text-sm text-[#53565A]/80">
              All members default to <strong>In-App</strong> and <strong>Email</strong> alerts without needing a cellphone number. SMS and WhatsApp remain opt-in only.
            </p>
          </div>
          {isBoardMember && roleNotifs.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => markAllPortalNotificationsRead(role)}
            >
              <CheckCheck className="h-4 w-4 text-[#00A3AD]" />
              Mark All Read
            </Button>
          )}
        </div>
      </Card>

      {/* Gentle Weekend Sustaining Reminders (T-7 Days & T-48 Hours) */}
      {nextWeekend && sustainReminderData && (
        <Card accentStrip="yellow">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 font-heading text-base font-medium lowercase text-[#53565A]">
                  <Flame className="h-5 w-5 text-[#F0B323]" />
                  gentle weekend sustaining reminders
                </CardTitle>
                <CardDescription>
                  Warm T-7 Days and T-48 Hours companioning reminders for{' '}
                  <strong>{formatWeekendName(nextWeekend.startDate)}</strong>
                  {nextWeekend.batchNumber ? ` (Batch #${nextWeekend.batchNumber})` : ''} ·{' '}
                  {nextWeekend.venueName}.
                </CardDescription>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#00A3AD]/30 bg-[#00A3AD]/10 px-3 py-1 text-[11px] font-semibold text-[#007a82]">
                <Calendar className="h-3.5 w-3.5" />
                {daysUntil !== null && daysUntil >= 0
                  ? `${daysUntil} day${daysUntil === 1 ? '' : 's'} away`
                  : 'Upcoming'}
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF8] px-3.5 py-2.5 text-[11px] text-[#53565A]">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#00A3AD]" />
                <span>
                  Active reminder channels:{' '}
                  <strong>{sustainReminderData.activeChannels.join(', ')}</strong>
                  {!hasSavedPhone && ' (SMS & WhatsApp remain locked until opted in)'}
                </span>
              </span>
              <span className="text-[#53565A]/75">
                24-Hour Vigil: <strong>{24 - sustainReminderData.openVigilHoursCount}/24</strong> covered
              </span>
            </div>

            {sustainReminderData.alerts.length > 0 ? (
              <div className="space-y-2.5">
                {sustainReminderData.alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`rounded-xl border p-3.5 ${
                      alert.windowLabel === 'T-48 Hours'
                        ? 'border-[#CB333B]/35 bg-[#FFF8F6]'
                        : 'border-[#F0B323]/60 bg-[#FFFDF4]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-[#53565A] flex items-center gap-1.5">
                        <Heart className="h-3.5 w-3.5 text-[#CB333B]" />
                        {alert.title}
                      </p>
                      <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#53565A]">
                        {alert.windowLabel} Reminder ·{' '}
                        {alert.channels.map((ch) => ch.replace('_', '-')).join(', ')}
                      </span>
                    </div>
                    <p className="mt-1.5 leading-relaxed text-[#53565A]/85">{alert.message}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5">
                  <p className="font-semibold text-[#53565A]">T-7 Days (1 Week Before)</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#53565A]/80">
                    Sends a warm invitation to the community if any 24-Hour Prayer Vigil slots (
                    <strong>{sustainReminderData.openVigilHoursCount} open</strong>), 1:1 Prayer
                    Couples, or Clear the Way rides (
                    <strong>{sustainReminderData.openRideNeedsCount} open</strong>) are still needed.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5">
                  <p className="font-semibold text-[#53565A]">T-48 Hours (Wed / Thu Before)</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#53565A]/80">
                    Gently reminds matched 1:1 Prayer Couples to submit their Sunday Love Letter
                    before Friday night, checks in with committed ride drivers, and shares Sunday
                    Salubong venue &amp; time details with confirmed attendees.
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Tailorable Multi-Channel Preferences Card (Board / ZET) */}
      <BoardNotificationSettingsCard />

      {/* Personal Sustaining & Member Notification Preferences */}
      <Card accentStrip="teal">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="h-5 w-5 text-[#00A3AD]" />
            My Personal Notification Channels (RA 10173 Data Minimization)
          </CardTitle>
          <CardDescription>
            Your account relies on verified Email and In-App alerts by default for Prayer Vigil, 1:1 Prayer Couple, and Salubong reminders. SMS and WhatsApp stay locked unless you voluntarily opt in with a mobile number in{' '}
            <Link href="/my-profile" className="font-semibold text-[#CB333B] underline">
              My Profile
            </Link>
            .
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          {!hasSavedPhone && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/75 px-3.5 py-2.5 text-[11px] text-amber-950">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00A3AD]" />
              <span>
                <strong>No mobile number stored:</strong> SMS and WhatsApp toggles are disabled until you voluntarily save a mobile number in{' '}
                <Link href="/my-profile" className="font-semibold text-[#CB333B] underline">
                  My Profile
                </Link>
                .
              </span>
            </div>
          )}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                {
                  key: 'in_app',
                  label: 'In-App',
                  hint: 'Portal notification bell & cards',
                  icon: Bell,
                  locked: false,
                },
                {
                  key: 'email',
                  label: 'Email',
                  hint: 'Verified Google / portal email',
                  icon: Mail,
                  locked: false,
                },
                {
                  key: 'sms',
                  label: 'SMS',
                  hint: hasSavedPhone ? 'Voluntary opt-in active' : 'Save mobile in My Profile',
                  icon: Smartphone,
                  locked: !hasSavedPhone,
                },
                {
                  key: 'whatsapp',
                  label: 'WhatsApp',
                  hint: hasSavedPhone ? 'Voluntary opt-in active' : 'Save mobile in My Profile',
                  icon: MessageCircle,
                  locked: !hasSavedPhone,
                },
              ] as const
            ).map(({ key, label, hint, icon: Icon, locked }) => {
              const enabled = locked ? false : memberNotificationChannels[key];
              return (
                <button
                  key={key}
                  type="button"
                  disabled={locked}
                  onClick={() => toggleMemberChannel(key)}
                  className={`rounded-xl border p-3 text-left transition-all ${
                    locked
                      ? 'cursor-not-allowed border-slate-200 bg-slate-100/80 opacity-65'
                      : enabled
                      ? 'cursor-pointer border-[#00A3AD] bg-white ring-1 ring-[#00A3AD]/30 shadow-xs'
                      : 'cursor-pointer border-slate-200 bg-white/60 opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    {locked ? (
                      <Lock className="h-4 w-4 text-slate-400" />
                    ) : (
                      <Icon
                        className={`h-4 w-4 ${enabled ? 'text-[#00A3AD]' : 'text-slate-400'}`}
                      />
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        locked
                          ? 'bg-slate-200 text-slate-600'
                          : enabled
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {locked ? 'LOCKED' : enabled ? 'ON' : 'OFF'}
                    </span>
                  </div>
                  <p className="mt-2 font-semibold text-[#53565A]">{label}</p>
                  <p className="text-[10px] text-[#53565A]/70">{hint}</p>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Recent In-App Alerts */}
      <Card accentStrip="red">
        <CardHeader>
          <CardTitle className="text-base">Recent In-App Alerts</CardTitle>
          <CardDescription>
            Live feed of Weekend registrations and portal updates routed to your role.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5 text-xs">
          {roleNotifs.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-4 text-center text-[#53565A]/70">
              No notifications recorded yet. When a couple or priest registers via <code>/apply</code>, alerts will appear here immediately.
            </p>
          ) : (
            roleNotifs.map((n) => {
              const unread = !n.readByRoles.includes(role);
              return (
                <div
                  key={n.id}
                  className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border p-3.5 ${
                    unread
                      ? 'border-[#F0B323]/60 bg-[#FFFDF4]'
                      : 'border-slate-200 bg-[#FAFAF8]'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-[#53565A]">{n.title}</p>
                      {unread && (
                        <EntityTagButton
                          variant="amber"
                          target={{
                            kind: 'info',
                            category: 'unread alert',
                            title: n.title,
                            subtitle: new Date(n.createdAt).toLocaleString(),
                            summary: n.message,
                            facts: [
                              {
                                label: 'Channels',
                                value: n.channelsDispatched.join(', '),
                              },
                            ],
                          }}
                        >
                          New
                        </EntityTagButton>
                      )}
                    </div>
                    <p className="text-[#53565A]/80">{n.message}</p>
                    <p className="text-[11px] text-[#53565A]/60">
                      {new Date(n.createdAt).toLocaleString()} • Channels:{' '}
                      {n.channelsDispatched.join(', ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {n.href && (
                      <Link
                        href={n.href}
                        onClick={() => markPortalNotificationRead(n.id, role)}
                        className="rounded-lg border border-[#CB333B]/30 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#CB333B] hover:bg-red-50"
                      >
                        View
                      </Link>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
