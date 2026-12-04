'use client';

import React, { useMemo } from 'react';
import { Crown, HeartHandshake, MessageCircle, Phone, Users, X } from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { formatWeekendName } from '@/lib/utils';
import type { WeekendBatch } from '@/types/communio';

interface TeamContactDirectoryModalProps {
  open: boolean;
  onClose: () => void;
  weekend: WeekendBatch;
}

interface ContactEntry {
  id: string;
  group: 'Presenting Team & Admin' | 'Pillar 1 & Zone Ecclesial Team';
  roleLabel: string;
  name: string;
  phone: string;
}

function normalizePhoneForWa(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0') && digits.length === 11) {
    return `63${digits.slice(1)}`;
  }
  return digits;
}

export function TeamContactDirectoryModal({
  open,
  onClose,
  weekend,
}: TeamContactDirectoryModalProps) {
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);

  const contacts = useMemo<ContactEntry[]>(() => {
    const wTeams = weekendTeams.filter((t) => t.weekendId === weekend.id);

    const resolvePhoneFromProfiles = (name: string, fallback: string): string => {
      if (fallback.trim()) return fallback.trim();
      const norm = name.replace(/[❤️♥❤&+]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
      if (!norm) return '';
      const matched = communityProfiles.find((p) => {
        const pNorm = p.displayName
          .replace(/[❤️♥❤&+]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .toLowerCase();
        return pNorm.includes(norm) || norm.includes(pNorm);
      });
      if (!matched) return '';
      return matched.entityType === 'clergy_religious'
        ? matched.clergyPhone || ''
        : matched.husbandPhone || matched.wifePhone || '';
    };

    const roleOrder: Array<{
      roleType: string;
      label: string;
    }> = [
      { roleType: 'presenting_priest', label: 'Presenting Team Priest' },
      { roleType: 'set_1', label: '1st Setter Presenting Couple' },
      { roleType: 'set_2', label: '2nd Setter Presenting Couple' },
      { roleType: 'set_3_mentor', label: '3rd Setter Couple (Mentor / Admin)' },
      { roleType: 'coordinators', label: 'Coordinating / Admin Couple' },
      { roleType: 'sacristan', label: 'Supplies & Liturgy Couple' },
      { roleType: 'registration_team', label: 'Registration Steward' },
    ];

    const list: ContactEntry[] = [];
    for (const slot of roleOrder) {
      const assigned = wTeams.find((t) => t.roleType === slot.roleType);
      if (!assigned && !['presenting_priest', 'set_1', 'set_2', 'set_3_mentor'].includes(slot.roleType)) {
        continue;
      }
      const name = assigned?.coupleOrPriestName || 'To Be Assigned';
      list.push({
        id: `team-${slot.roleType}`,
        group: 'Presenting Team & Admin',
        roleLabel: slot.label,
        name,
        phone: resolvePhoneFromProfiles(name, assigned?.contactPhone ?? ''),
      });
    }

    // Add Pillar 1 Coordinator & ZET from communityProfiles
    const leadershipProfiles = communityProfiles
      .map((p) => {
        const role =
          p.id === 'cp-master-zet'
            ? 'zet_couple'
            : p.activeBoardRole === 'zet_priest'
            ? 'zet_priest'
            : p.activeBoardRole === 'pillar_weekend'
            ? 'pillar_weekend'
            : null;
        return { profile: p, role };
      })
      .filter(
        (x): x is { profile: (typeof communityProfiles)[number]; role: 'zet_couple' | 'zet_priest' | 'pillar_weekend' } =>
          x.role !== null
      );

    const addedIds = new Set<string>();
    for (const { profile: lp, role } of leadershipProfiles) {
      if (addedIds.has(lp.id)) continue;
      addedIds.add(lp.id);
      const roleLabel =
        role === 'zet_couple'
          ? 'Zone Ecclesial Team Couple (ZET)'
          : role === 'zet_priest'
          ? 'Zone Ecclesial Team Priest (ZET)'
          : 'Pillar 1 Coordinator (The Weekend)';
      const phone =
        lp.entityType === 'clergy_religious'
          ? lp.clergyPhone || ''
          : lp.husbandPhone || lp.wifePhone || '';
      list.push({
        id: `lead-${lp.id}`,
        group: 'Pillar 1 & Zone Ecclesial Team',
        roleLabel,
        name: lp.displayName,
        phone,
      });
    }

    if (!leadershipProfiles.some((x) => x.role === 'zet_couple')) {
      list.push({
        id: 'lead-zet-fallback',
        group: 'Pillar 1 & Zone Ecclesial Team',
        roleLabel: 'Zone Ecclesial Team Couple (ZET)',
        name: 'Jonathan❤️Eden Catalla',
        phone: '+63 917 812 4401',
      });
    }
    if (!leadershipProfiles.some((x) => x.role === 'pillar_weekend')) {
      list.push({
        id: 'lead-p1-fallback',
        group: 'Pillar 1 & Zone Ecclesial Team',
        roleLabel: 'Pillar 1 Coordinator (The Weekend)',
        name: 'Jay❤️Ana Mangussad',
        phone: '+63 917 845 3190',
      });
    }

    return list;
  }, [weekend.id, weekendTeams, communityProfiles]);

  if (!open) return null;

  const presentingContacts = contacts.filter((c) => c.group === 'Presenting Team & Admin');
  const leadershipContacts = contacts.filter(
    (c) => c.group === 'Pillar 1 & Zone Ecclesial Team'
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with upper-right pinned Close button */}
        <div className="relative bg-gradient-to-r from-[#CB333B] to-[#53565A] pl-5 pr-16 py-4 text-white shrink-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#F0B323] flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" />
            Weekend Serving Team Directory
          </p>
          <h2 className="mt-0.5 text-lg font-extrabold">
            Contact Weekend Team — {formatWeekendName(weekend.startDate)}
          </h2>
          <p className="text-xs text-white/80">
            Batch #{weekend.batchNumber} · {weekend.venueName}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Contact Weekend Team directory"
            className="absolute right-3.5 top-3.5 z-10 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Group 1: Presenting Team & Admin */}
          <section className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#CB333B] flex items-center gap-1.5">
              <HeartHandshake className="h-3.5 w-3.5" />
              Presenting Team (7 Members) &amp; Weekend Admin
            </h3>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
              {presentingContacts.map((c) => {
                const waDigits = normalizePhoneForWa(c.phone);
                return (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-extrabold text-slate-900">{c.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {c.roleLabel} {c.phone ? `· ${c.phone}` : '· Phone not listed'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {c.phone ? (
                        <>
                          <a
                            href={`tel:${c.phone.replace(/\s+/g, '')}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 transition"
                          >
                            <Phone className="h-3.5 w-3.5 text-[#00A3AD]" />
                            Call
                          </a>
                          {waDigits && (
                            <a
                              href={`https://wa.me/${waDigits}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 transition"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              WhatsApp
                            </a>
                          )}
                        </>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">No phone yet</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Group 2: Pillar 1 & ZET */}
          <section className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#53565A] flex items-center gap-1.5">
              <Crown className="h-3.5 w-3.5 text-[#F0B323]" />
              Pillar 1 Coordinator &amp; Zone Ecclesial Team (ZET)
            </h3>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
              {leadershipContacts.map((c) => {
                const waDigits = normalizePhoneForWa(c.phone);
                return (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-extrabold text-slate-900">{c.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {c.roleLabel} {c.phone ? `· ${c.phone}` : '· Phone not listed'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {c.phone ? (
                        <>
                          <a
                            href={`tel:${c.phone.replace(/\s+/g, '')}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 transition"
                          >
                            <Phone className="h-3.5 w-3.5 text-[#00A3AD]" />
                            Call
                          </a>
                          {waDigits && (
                            <a
                              href={`https://wa.me/${waDigits}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 transition"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              WhatsApp
                            </a>
                          )}
                        </>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">No phone yet</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#53565A] px-4 py-2 text-xs font-bold text-white hover:bg-slate-700 transition"
          >
            Close Directory
          </button>
        </div>
      </div>
    </div>
  );
}
