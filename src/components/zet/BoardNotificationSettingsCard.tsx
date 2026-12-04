'use client';

import { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Mail,
  MessageCircle,
  MessageSquare,
  Save,
  Smartphone,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import type {
  BoardNotificationChannel,
  BoardNotificationRoleKey,
} from '@/types/communio';

const ROLE_ORDER: BoardNotificationRoleKey[] = [
  'zet_couple',
  'zet_priest',
  'pillar_weekend',
  'pillar_teams',
  'pillar_community',
  'pillar_structure',
];

const CHANNEL_META: Array<{
  key: BoardNotificationChannel;
  label: string;
  hint: string;
  icon: typeof Bell;
}> = [
  {
    key: 'email',
    label: 'Email',
    hint: 'Branded email alert',
    icon: Mail,
  },
  {
    key: 'in_app',
    label: 'In-App',
    hint: 'Portal notification bell',
    icon: Bell,
  },
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    hint: 'WhatsApp message alert',
    icon: MessageCircle,
  },
  {
    key: 'messenger',
    label: 'Facebook Messenger',
    hint: 'FB Messenger alert',
    icon: MessageSquare,
  },
  {
    key: 'sms',
    label: 'SMS',
    hint: 'Mobile text alert',
    icon: Smartphone,
  },
];

export function BoardNotificationSettingsCard() {
  const { isZET, isPillar, role } = usePermissions();
  const boardNotificationPrefs = useCommunioStore((s) => s.boardNotificationPrefs);
  const updateBoardNotificationPreference = useCommunioStore(
    (s) => s.updateBoardNotificationPreference
  );

  const isBoardMember = isZET || isPillar;
  const defaultRoleKey: BoardNotificationRoleKey = ROLE_ORDER.includes(
    role as BoardNotificationRoleKey
  )
    ? (role as BoardNotificationRoleKey)
    : 'zet_couple';

  const [selectedRoleKey, setSelectedRoleKey] =
    useState<BoardNotificationRoleKey>(defaultRoleKey);
  const [savedNotice, setSavedNotice] = useState(false);

  if (!isBoardMember) return null;

  const activeRoleKey: BoardNotificationRoleKey = isZET
    ? selectedRoleKey
    : defaultRoleKey;
  const pref = boardNotificationPrefs[activeRoleKey];
  if (!pref) return null;

  const toggleChannel = (channel: BoardNotificationChannel) => {
    updateBoardNotificationPreference(activeRoleKey, {
      channels: {
        ...pref.channels,
        [channel]: !pref.channels[channel],
      },
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <Card accentStrip="teal">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bell className="h-5 w-5 text-[#00A3AD]" />
              ZET &amp; Board Notification Channels
            </CardTitle>
            <CardDescription>
              Tailor how you receive Weekend registration alerts and portal notifications — choose any combination of <strong>Email, In-App, WhatsApp, Facebook Messenger, and SMS</strong>.
            </CardDescription>
          </div>
          {savedNotice && (
            <EntityTagButton
              variant="emerald"
              icon={<CheckCircle2 className="h-3.5 w-3.5" />}
              target={{
                kind: 'info',
                category: 'notification settings',
                title: 'Preferences Saved',
                subtitle: pref.roleLabel,
                summary: `Active channels updated for ${pref.roleLabel}.`,
              }}
            >
              Preferences Saved
            </EntityTagButton>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4 text-xs">
        {/* ZET can switch across all Board roles; Pillar Coordinators configure their own portfolio */}
        {isZET && (
          <div className="space-y-1.5">
            <p className="font-semibold text-[#53565A]">
              Select ZET / Board Member Portfolio to Configure:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {ROLE_ORDER.map((rk) => {
                const item = boardNotificationPrefs[rk];
                if (!item) return null;
                const activeCount = Object.values(item.channels).filter(Boolean).length;
                return (
                  <button
                    key={rk}
                    type="button"
                    onClick={() => setSelectedRoleKey(rk)}
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                      activeRoleKey === rk
                        ? 'border-[#CB333B] bg-[#CB333B] text-white shadow-xs'
                        : 'border-slate-200 bg-white text-[#53565A] hover:border-[#00A3AD]'
                    }`}
                  >
                    {item.roleLabel} ({activeCount})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-[#FAFAF8] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-heading text-sm font-semibold text-[#53565A]">
                {pref.roleLabel}
              </p>
              <p className="text-[11px] text-[#53565A]/75">
                {activeRoleKey === 'zet_couple' || activeRoleKey === 'zet_priest'
                  ? 'Default: Email + In-App enabled for new Weekend registrations.'
                  : activeRoleKey === 'pillar_weekend'
                  ? 'Default: In-App enabled for new Weekend registrations.'
                  : 'Tailor channels and event triggers below.'}
              </p>
            </div>
            <EntityTagButton
              variant="teal"
              target={{
                kind: 'info',
                category: 'active channels',
                title: `${pref.roleLabel} — Channel Summary`,
                summary: `Enabled means: ${
                  CHANNEL_META.filter((c) => pref.channels[c.key])
                    .map((c) => c.label)
                    .join(', ') || 'None'
                }.`,
              }}
            >
              {Object.values(pref.channels).filter(Boolean).length} Active Channels
            </EntityTagButton>
          </div>

          {/* 5 Notification Means Toggles */}
          <div className="space-y-2">
            <p className="font-semibold text-[#53565A]">
              Notification Means (Click to Enable / Disable)
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {CHANNEL_META.map(({ key, label, hint, icon: Icon }) => {
                const enabled = pref.channels[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleChannel(key)}
                    className={`cursor-pointer rounded-xl border p-3 text-left transition-all ${
                      enabled
                        ? 'border-[#00A3AD] bg-white ring-1 ring-[#00A3AD]/30 shadow-xs'
                        : 'border-slate-200 bg-white/50 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <Icon
                        className={`h-4 w-4 ${
                          enabled ? 'text-[#00A3AD]' : 'text-slate-400'
                        }`}
                      />
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          enabled
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {enabled ? 'ON' : 'OFF'}
                      </span>
                    </div>
                    <p className="mt-2 font-semibold text-[#53565A]">{label}</p>
                    <p className="text-[10px] text-[#53565A]/70">{hint}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Destination Contact Inputs for Enabled External Channels */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                Email Address {pref.channels.email ? '(Active)' : '(Optional)'}
              </label>
              <Input
                type="email"
                value={pref.emailAddress ?? ''}
                onChange={(e) =>
                  updateBoardNotificationPreference(activeRoleKey, {
                    emailAddress: e.target.value,
                  })
                }
                placeholder="e.g., zet@wwmedop.org"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                WhatsApp Number {pref.channels.whatsapp ? '(Active)' : '(Optional)'}
              </label>
              <Input
                value={pref.whatsappNumber ?? ''}
                onChange={(e) =>
                  updateBoardNotificationPreference(activeRoleKey, {
                    whatsappNumber: e.target.value,
                  })
                }
                placeholder="e.g., +63 917 123 4567"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                Facebook Messenger Name / Handle{' '}
                {pref.channels.messenger ? '(Active)' : '(Optional)'}
              </label>
              <Input
                value={pref.messengerHandle ?? ''}
                onChange={(e) =>
                  updateBoardNotificationPreference(activeRoleKey, {
                    messengerHandle: e.target.value,
                  })
                }
                placeholder="e.g., m.me/couplehandle or Messenger Name"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                SMS Mobile Number {pref.channels.sms ? '(Active)' : '(Optional)'}
              </label>
              <Input
                value={pref.smsNumber ?? ''}
                onChange={(e) =>
                  updateBoardNotificationPreference(activeRoleKey, {
                    smsNumber: e.target.value,
                  })
                }
                placeholder="e.g., +63 917 123 4567"
              />
            </div>
          </div>

          {/* Event Triggers */}
          <div className="space-y-2 border-t border-slate-200 pt-3">
            <p className="font-semibold text-[#53565A]">Notify Me When:</p>
            <div className="flex flex-wrap gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#53565A]">
                <input
                  type="checkbox"
                  checked={pref.notifyOnWeekendRegistration}
                  onChange={(e) =>
                    updateBoardNotificationPreference(activeRoleKey, {
                      notifyOnWeekendRegistration: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded accent-[#CB333B]"
                />
                <span>New Weekend Registration (`/apply`)</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#53565A]">
                <input
                  type="checkbox"
                  checked={pref.notifyOnProfileApprovals}
                  onChange={(e) =>
                    updateBoardNotificationPreference(activeRoleKey, {
                      notifyOnProfileApprovals: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded accent-[#CB333B]"
                />
                <span>Profile &amp; Team Approval Requests</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#53565A]">
                <input
                  type="checkbox"
                  checked={pref.notifyOnBoardEvents}
                  onChange={(e) =>
                    updateBoardNotificationPreference(activeRoleKey, {
                      notifyOnBoardEvents: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded accent-[#CB333B]"
                />
                <span>Zone Board Updates &amp; Invitations</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              size="sm"
              variant="teal"
              onClick={() => {
                setSavedNotice(true);
                setTimeout(() => setSavedNotice(false), 2500);
              }}
            >
              <Save className="h-3.5 w-3.5" />
              Save Notification Preferences
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
