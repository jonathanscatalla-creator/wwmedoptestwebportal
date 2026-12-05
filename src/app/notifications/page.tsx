'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  Bell,
  CheckCheck,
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
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import type { BoardNotificationRoleKey } from '@/types/communio';

export default function BoardNotificationsPage() {
  const { isZET, isPillar, role } = usePermissions();
  const portalNotifications = useCommunioStore((s) => s.portalNotifications);
  const markPortalNotificationRead = useCommunioStore((s) => s.markPortalNotificationRead);
  const markAllPortalNotificationsRead = useCommunioStore(
    (s) => s.markAllPortalNotificationsRead
  );
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);

  const activeProfile = claimedProfileId
    ? communityProfiles.find((p) => p.id === claimedProfileId) ?? null
    : null;
  const hasSavedPhone = Boolean(
    activeProfile?.userProvidedPhone === true &&
      (activeProfile.husbandPhone?.trim() ||
        activeProfile.wifePhone?.trim() ||
        activeProfile.clergyPhone?.trim())
  );

  const [memberChannels, setMemberChannels] = useState({
    in_app: true,
    email: true,
    sms: false,
    whatsapp: false,
  });

  const isBoardMember = isZET || isPillar;
  const roleNotifs = portalNotifications.filter((n) =>
    n.recipientRoles.includes(role as BoardNotificationRoleKey)
  );

  const toggleMemberChannel = (key: 'in_app' | 'email' | 'sms' | 'whatsapp') => {
    if ((key === 'sms' || key === 'whatsapp') && !hasSavedPhone) return;
    setMemberChannels((prev) => ({ ...prev, [key]: !prev[key] }));
  };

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
            <h1 className="mt-2 font-heading text-2xl font-semibold text-[#53565A]">
              Notification Channels &amp; Recent Alerts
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

      {/* Tailorable Multi-Channel Preferences Card (Board / ZET) */}
      <BoardNotificationSettingsCard />

      {/* Member Notification Preferences (Non-Board Roles) */}
      {!isBoardMember && (
        <Card accentStrip="teal">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bell className="h-5 w-5 text-[#00A3AD]" />
              My Notification Channels (RA 10173 Data Minimization)
            </CardTitle>
            <CardDescription>
              Your account relies on verified Email and In-App alerts by default. SMS and WhatsApp stay locked unless you voluntarily opt in with a mobile number in{' '}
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
                    hint: 'Portal notification bell',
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
                const enabled = locked ? false : memberChannels[key];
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
      )}

      {/* Recent In-App Alerts */}
      <Card accentStrip="red">
        <CardHeader>
          <CardTitle className="text-base">Recent In-App Alerts</CardTitle>
          <CardDescription>
            Live feed of Weekend registrations and portal updates routed to your Board role.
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
