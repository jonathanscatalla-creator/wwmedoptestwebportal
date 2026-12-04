'use client';

import Link from 'next/link';
import { Bell, CheckCheck } from 'lucide-react';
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

  const isBoardMember = isZET || isPillar;
  const roleNotifs = portalNotifications.filter((n) =>
    n.recipientRoles.includes(role as BoardNotificationRoleKey)
  );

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
                title: 'ZET & Board Notification Center',
                subtitle: `${roleNotifs.length} alerts for your role`,
                summary:
                  'Manages Email, In-App, WhatsApp, Messenger, and SMS alerts for Weekend registrations and Board governance updates.',
              }}
            >
              ZET &amp; Board Notification Center
            </EntityTagButton>
            <h1 className="mt-2 font-heading text-2xl font-semibold text-[#53565A]">
              Notification Channels &amp; Recent Alerts
            </h1>
            <p className="mt-1 text-sm text-[#53565A]/80">
              Configure Email, In-App, WhatsApp, Facebook Messenger, and SMS alerts for Weekend registrations and Board activity.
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

      {/* Tailorable Multi-Channel Preferences Card */}
      <BoardNotificationSettingsCard />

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
