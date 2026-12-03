'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, Settings } from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import type { BoardNotificationRoleKey } from '@/types/communio';

interface BoardNotificationsBellProps {
  urgentTasksCount: number;
}

export function BoardNotificationsBell({ urgentTasksCount }: BoardNotificationsBellProps) {
  const activeRole = useCommunioStore((s) => s.activeRole);
  const portalNotifications = useCommunioStore((s) => s.portalNotifications);
  const markPortalNotificationRead = useCommunioStore((s) => s.markPortalNotificationRead);
  const markAllPortalNotificationsRead = useCommunioStore(
    (s) => s.markAllPortalNotificationsRead
  );

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const roleNotifications = portalNotifications.filter((n) =>
    n.recipientRoles.includes(activeRole as BoardNotificationRoleKey)
  );
  const unreadNotifs = roleNotifications.filter(
    (n) => !n.readByRoles.includes(activeRole)
  );
  const totalBadge = unreadNotifs.length + urgentTasksCount;

  const formatChannelPill = (ch: string) => {
    switch (ch) {
      case 'email':
        return '✉️ Email';
      case 'in_app':
        return '🔔 In-App';
      case 'whatsapp':
        return '💬 WhatsApp';
      case 'messenger':
        return '⚡ Messenger';
      case 'sms':
        return '📱 SMS';
      default:
        return ch;
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/40 hover:text-[#CB333B]"
        title="Notifications & Channel Settings"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {totalBadge > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[#CB333B] px-1 text-[10px] font-bold text-white">
            {totalBadge}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white shadow-2xl z-50 overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-[#FAFAF8] px-4 py-3">
            <div>
              <p className="font-heading text-xs font-semibold text-[#53565A]">
                Board Notifications
              </p>
              <p className="text-[10px] text-[#53565A]/70">
                {unreadNotifs.length} unread • {urgentTasksCount} urgent tasks
              </p>
            </div>
            <div className="flex items-center gap-2">
              {unreadNotifs.length > 0 && (
                <button
                  type="button"
                  onClick={() => markAllPortalNotificationsRead(activeRole)}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#007a82] hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark read
                </button>
              )}
              <Link
                href="/notifications"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#53565A] hover:border-[#00A3AD]"
              >
                <Settings className="h-3 w-3 text-[#00A3AD]" />
                Tailor
              </Link>
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {roleNotifications.length === 0 ? (
              <div className="p-5 text-center text-xs text-[#53565A]/70 space-y-1">
                <p className="font-medium">No new portal alerts yet.</p>
                <p className="text-[11px]">
                  New Weekend registrations and Board alerts will appear here immediately.
                </p>
              </div>
            ) : (
              roleNotifications.slice(0, 10).map((n) => {
                const isUnread = !n.readByRoles.includes(activeRole);
                return (
                  <Link
                    key={n.id}
                    href={n.href || '/weekend'}
                    onClick={() => {
                      markPortalNotificationRead(n.id, activeRole);
                      setOpen(false);
                    }}
                    className={`block px-4 py-3 text-xs transition-colors hover:bg-slate-50 ${
                      isUnread ? 'bg-[#FFFDF4]' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-[#53565A]">{n.title}</p>
                      {isUnread && (
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#CB333B]" />
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#53565A]/80 leading-snug">
                      {n.message}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1">
                      {n.channelsDispatched.map((ch) => (
                        <span
                          key={ch}
                          className="rounded-full border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[9px] font-semibold text-[#53565A]"
                        >
                          {formatChannelPill(ch)}
                        </span>
                      ))}
                      <span className="ml-auto text-[10px] text-[#53565A]/60">
                        {new Date(n.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </Link>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 bg-[#FAFAF8] px-4 py-2.5 text-[11px]">
            <Link
              href="/weekend"
              onClick={() => setOpen(false)}
              className="font-semibold text-[#CB333B] hover:underline"
            >
              Open Pillar 1 Weekend →
            </Link>
            <Link
              href="/notifications"
              onClick={() => setOpen(false)}
              className="font-semibold text-[#007a82] hover:underline"
            >
              All Alerts &amp; Settings
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
