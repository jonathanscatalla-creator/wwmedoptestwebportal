'use client';

import { Card } from '@/components/ui/primitives';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  ChevronRight,
  Crown,
  Edit3,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { useTagPopupStore } from '@/store/useTagPopupStore';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import {
  ECCLESIAL_POSITION_META,
  isMandateCurrentlyActive,
} from '@/lib/leadership-seed';
import { EcclesialMandateModal } from '@/components/leadership/EcclesialMandateModal';
import { fuzzyMatch } from '@/lib/utils';
import type { EcclesialMandate } from '@/types/communio';

type RegistryTab = 'NET' | 'ZET' | 'PILLAR' | 'PIONEER_MEMORIAM';

export default function HallOfServantsPage() {
  const activeRole = useCommunioStore((s) => s.activeRole);
  const ecclesialMandates = useCommunioStore((s) => s.ecclesialMandates);
  const deleteEcclesialMandate = useCommunioStore((s) => s.deleteEcclesialMandate);
  const openTagPopup = useTagPopupStore((s) => s.openTagPopup);

  const [activeTab, setActiveTab] = useState<RegistryTab>('ZET');
  const [searchQuery, setSearchQuery] = useState('');
  const [zoneFilter, setZoneFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'alumnus'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMandate, setEditingMandate] = useState<EcclesialMandate | null>(null);

  const canManage =
    activeRole === 'zet_couple' ||
    activeRole === 'zet_priest' ||
    activeRole === 'pillar_structure';

  const zoneOptions = useMemo(() => {
    const zones = new Set<string>();
    ecclesialMandates.forEach((m) => {
      if (m.zoneName.trim()) zones.add(m.zoneName.trim());
    });
    return Array.from(zones).sort();
  }, [ecclesialMandates]);

  const tabCounts = useMemo(
    () => ({
      NET: ecclesialMandates.filter((m) => m.level === 'NET').length,
      ZET: ecclesialMandates.filter((m) => m.level === 'ZET').length,
      PILLAR: ecclesialMandates.filter((m) => m.level === 'PILLAR').length,
      PIONEER_MEMORIAM: ecclesialMandates.filter((m) => m.isPioneer || m.isInMemoriam).length,
    }),
    [ecclesialMandates]
  );

  const filteredMandates = useMemo(() => {
    return ecclesialMandates
      .filter((m) => {
        if (activeTab === 'NET' && m.level !== 'NET') return false;
        if (activeTab === 'ZET' && m.level !== 'ZET') return false;
        if (activeTab === 'PILLAR' && m.level !== 'PILLAR') return false;
        if (activeTab === 'PIONEER_MEMORIAM' && !m.isPioneer && !m.isInMemoriam) return false;

        if (zoneFilter !== 'all' && m.zoneName !== zoneFilter) return false;

        const active = isMandateCurrentlyActive(m);
        if (statusFilter === 'active' && !active) return false;
        if (statusFilter === 'alumnus' && active) return false;

        if (searchQuery.trim()) {
          const meta = ECCLESIAL_POSITION_META[m.position];
          const haystack = `${m.leaderDisplayName} ${meta.label} ${m.zoneName} ${m.termLabel} ${m.startDate} ${m.endDate ?? ''} ${m.historicalNotes ?? ''}`;
          if (!fuzzyMatch(haystack, searchQuery)) return false;
        }
        return true;
      })
      .sort((a, b) => b.startDate.localeCompare(a.startDate));
  }, [ecclesialMandates, activeTab, zoneFilter, statusFilter, searchQuery]);

  // Helper to show multi-term journey on cards (e.g., ZET 1995-1998 -> NET 2004-2007)
  const getOtherMandatesForLeader = (mandate: EcclesialMandate) => {
    return ecclesialMandates.filter(
      (other) =>
        other.id !== mandate.id &&
        (other.profileId === mandate.profileId ||
          other.leaderDisplayName.toLowerCase() === mandate.leaderDisplayName.toLowerCase())
    );
  };

  return (
    <div className="space-y-6">
      {/* Commemorative Header */}
      <div className="relative overflow-hidden rounded-2xl border border-[#CB333B]/20 bg-gradient-to-br from-[#CB333B] via-[#b52c34] to-[#8f1f26] p-6 text-white shadow-md sm:p-8">
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/roster"
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white hover:bg-white/25 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Directory
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0B323] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-950">
                <Crown className="h-3.5 w-3.5 text-[#CB333B]" />
                WWME Philippines • Historical Tenure Registry
              </span>
            </div>
            <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
              Hall of Servants — NET, ZET &amp; Pillar Leadership
            </h1>
            <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
              Honoring the married couples and ecclesial priests who answered the call to servant
              leadership across National Ecclesial Teams (NET), Zone Ecclesial Teams (ZET), and
              Diocesan Pillar Ministries — from our 1970s pioneers to today&apos;s active mandate.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canManage && (
              <button
                type="button"
                onClick={() => {
                  setEditingMandate(null);
                  setModalOpen(true);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F0B323] hover:bg-[#dfa419] px-4 py-2.5 text-xs font-bold text-slate-950 shadow-sm transition-colors"
              >
                <Plus className="h-4 w-4 text-[#CB333B]" />
                Record Historical Leader / Pioneer
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Segmented Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'ZET', label: '⛪ Zone Ecclesial Teams (ZET - DOP)', count: tabCounts.ZET },
            { id: 'NET', label: '🇵🇭 National Ecclesial Teams (NET)', count: tabCounts.NET },
            { id: 'PILLAR', label: '🏛️ Pillar Coordinators', count: tabCounts.PILLAR },
            {
              id: 'PIONEER_MEMORIAM',
              label: '🌟 Pioneer Circle & In Memoriam',
              count: tabCounts.PIONEER_MEMORIAM,
            },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all ${
                active
                  ? 'bg-[#CB333B] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-[#53565A] hover:border-[#CB333B]/40 hover:bg-red-50/30'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  active ? 'bg-white/20 text-[#F0B323]' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Bar */}
      <Card className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search servant leaders by couple/priest name, mandate year, zone, or milestone..."
            className="w-full rounded-xl border border-slate-200 bg-[#FAFAF8] pl-10 pr-9 py-2 text-xs focus:border-[#CB333B] focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#CB333B]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={zoneFilter}
            onChange={(e) => setZoneFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#53565A]"
          >
            <option value="all">All Zones / Jurisdictions</option>
            {zoneOptions.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'alumnus')}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#53565A]"
          >
            <option value="all">All Mandates (Active &amp; Past)</option>
            <option value="active">Currently Serving</option>
            <option value="alumnus">Completed / Past Mandates</option>
          </select>
        </div>
      </Card>

      {/* Chronological Commemorative Cards */}
      {filteredMandates.length === 0 ? (
        <Card className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Award className="mx-auto h-10 w-10 text-slate-300 mb-2" />
          <p className="text-sm font-semibold text-[#53565A]">
            No leadership mandates match this filter yet.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try clearing a filter or record a historical leader or pioneer mandate.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredMandates.map((m) => {
            const meta = ECCLESIAL_POSITION_META[m.position];
            const active = isMandateCurrentlyActive(m);
            const otherTerms = getOtherMandatesForLeader(m);

            const openMandatePopup = () =>
              openTagPopup({
                kind: 'info',
                category: 'ecclesial mandate',
                title: `${meta.icon} ${meta.label}`,
                subtitle: `${m.leaderDisplayName} • ${m.termLabel}`,
                summary:
                  m.historicalNotes ||
                  `${m.leaderDisplayName} served in ${m.zoneName} for mandate ${m.termLabel}.`,
                facts: [
                  {
                    label: 'Servant Leader',
                    value: m.leaderDisplayName,
                    target: {
                      kind: 'dossier',
                      profileId: m.profileId,
                      displayName: m.leaderDisplayName,
                      mandateId: m.id,
                    },
                  },
                  { label: 'Jurisdiction', value: m.zoneName },
                  { label: 'Term Dates', value: `${m.startDate} to ${m.endDate ?? 'Present'}` },
                  { label: 'Status', value: active ? 'Currently Serving' : 'Completed Mandate' },
                ],
                tags: otherTerms.map((o) => ({
                  label: `${ECCLESIAL_POSITION_META[o.position].shortLabel} (${o.startDate.slice(
                    0,
                    4
                  )}–${o.endDate ? o.endDate.slice(0, 4) : 'Present'})`,
                  variant: 'teal' as const,
                  target: {
                    kind: 'dossier' as const,
                    profileId: m.profileId,
                    displayName: m.leaderDisplayName,
                    mandateId: o.id,
                  },
                })),
              });

            return (
              <article
                key={m.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
              >
                {/* Passionate Red Top Ribbon with Interactive Term & Status Tags */}
                <div className="flex items-center justify-between gap-2 bg-[#CB333B] px-4 py-2.5">
                  <button
                    type="button"
                    onClick={openMandatePopup}
                    className="cursor-pointer font-heading text-xs font-bold tracking-wide text-[#F0B323] hover:underline text-left truncate"
                  >
                    {m.termLabel}
                  </button>
                  <EntityTagButton
                    variant={active ? 'emerald' : 'default'}
                    className={
                      active
                        ? 'bg-emerald-500/20 border-emerald-300/40 text-emerald-50 hover:bg-emerald-500/35 hover:text-white'
                        : 'bg-white/15 border-white/25 text-white hover:bg-white/25 hover:text-white hover:border-white/40'
                    }
                    onClick={openMandatePopup}
                  >
                    {active ? 'Active' : 'Alumnus'}
                  </EntityTagButton>
                </div>

                {/* Minimalist Card Body */}
                <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                  <div className="space-y-2.5">
                    <div>
                      <button
                        type="button"
                        onClick={() =>
                          openTagPopup({
                            kind: 'dossier',
                            profileId: m.profileId,
                            displayName: m.leaderDisplayName,
                            mandateId: m.id,
                          })
                        }
                        className="group inline-flex cursor-pointer items-center gap-1 text-left font-heading text-base font-bold text-[#53565A] hover:text-[#CB333B] transition-colors"
                      >
                        <span>{m.leaderDisplayName}</span>
                        <ChevronRight className="h-3.5 w-3.5 opacity-40 group-hover:opacity-100 shrink-0" />
                      </button>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600 truncate">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#00A3AD]" />
                        <span className="truncate">{m.zoneName}</span>
                      </p>
                    </div>

                    {/* Interactive Essential Tag Strip */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <EntityTagButton variant="red" onClick={openMandatePopup}>
                        {meta.icon} {meta.shortLabel}
                      </EntityTagButton>
                      {m.isPioneer && (
                        <EntityTagButton
                          variant="gold"
                          target={{
                            kind: 'info',
                            category: 'wwme pioneer legacy',
                            title: '🌟 Pioneer Leader',
                            subtitle: m.leaderDisplayName,
                            summary:
                              m.historicalNotes ||
                              `${m.leaderDisplayName} is honored among WWME DOP Pioneers (${m.termLabel}).`,
                            facts: [
                              {
                                label: 'Full Leadership Profile',
                                value: m.leaderDisplayName,
                                target: {
                                  kind: 'dossier',
                                  profileId: m.profileId,
                                  displayName: m.leaderDisplayName,
                                  mandateId: m.id,
                                },
                              },
                            ],
                          }}
                        >
                          🌟 Pioneer
                        </EntityTagButton>
                      )}
                      {m.isInMemoriam && (
                        <EntityTagButton
                          variant="purple"
                          target={{
                            kind: 'info',
                            category: 'memorial honor',
                            title: '🕊️ In Loving Memory',
                            subtitle: m.leaderDisplayName,
                            summary:
                              'Remembered with gratitude for sacrificial love and faithful servant leadership in WWME.',
                            facts: [
                              {
                                label: 'Open Leadership Profile',
                                value: m.leaderDisplayName,
                                target: {
                                  kind: 'dossier',
                                  profileId: m.profileId,
                                  displayName: m.leaderDisplayName,
                                  mandateId: m.id,
                                },
                              },
                            ],
                          }}
                        >
                          🕊️ In Memoriam
                        </EntityTagButton>
                      )}
                      {otherTerms.length > 0 && (
                        <EntityTagButton
                          variant="teal"
                          icon={<Sparkles className="h-2.5 w-2.5" />}
                          onClick={openMandatePopup}
                        >
                          +{otherTerms.length} Other Term{otherTerms.length > 1 ? 's' : ''}
                        </EntityTagButton>
                      )}
                    </div>
                  </div>

                  {/* Admin Footer */}
                  {canManage && (
                    <div className="flex items-center justify-end gap-1.5 border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMandate(m);
                          setModalOpen(true);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-[#00A3AD] hover:text-[#007a82]"
                      >
                        <Edit3 className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteEcclesialMandate(m.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-500 hover:border-[#CB333B] hover:text-[#CB333B]"
                      >
                        <Trash2 className="h-3 w-3" />
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Footer Cross-Link */}
      <Card className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <Users className="h-4 w-4 text-[#00A3AD]" />
          Need to tag an active couple or priest from the Community Directory?
        </span>
        <Link
          href="/roster"
          className="font-semibold text-[#CB333B] hover:underline"
        >
          Open Member Directory (/roster) →
        </Link>
      </Card>

      {/* Add / Edit Historical Leader Modal */}
      <EcclesialMandateModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingMandate(null);
        }}
        editingMandate={editingMandate}
        historicalMode={!editingMandate}
      />
    </div>
  );
}
