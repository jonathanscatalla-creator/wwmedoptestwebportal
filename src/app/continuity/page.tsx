'use client';

import { useState } from 'react';
import {
  Award,
  BookOpenCheck,
  CheckCircle2,
  Circle,
  HeartHandshake,
  Plus,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '@/components/ui/primitives';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { PermissionGate, ReadOnlyBadge } from '@/components/auth/PermissionGate';
import { cn, getWeddingMilestone } from '@/lib/utils';
import type { FormationStage } from '@/types/communio';

const STAGE_META: Record<FormationStage, { label: string; step: number }> = {
  deeper_weekend_attended: { label: '1. Deeper Weekend Attended', step: 1 },
  talk_writing_workshopping: { label: '2. Talk Writing / Workshopping', step: 2 },
  rookie_1st_setting: { label: '3. Rookie 1st Setting', step: 3 },
  experienced_presenter: { label: '4. Experienced Presenter', step: 4 },
};

export default function ContinuityPage() {
  const { canEdit: checkEdit } = usePermissions();
  const canEdit = checkEdit('continuity');

  const encounteredCouples = useCommunioStore((s) => s.encounteredCouples);
  const addEncounteredCouple = useCommunioStore((s) => s.addEncounteredCouple);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const formationPipeline = useCommunioStore((s) => s.formationPipeline);
  const updateFormationStage = useCommunioStore((s) => s.updateFormationStage);
  const toggleFormationChecklist = useCommunioStore((s) => s.toggleFormationChecklist);

  const [tab, setTab] = useState<'directory' | 'circles' | 'formation'>('directory');
  const [search, setSearch] = useState('');
  const [parishFilter, setParishFilter] = useState('all');
  const [circleFilter, setCircleFilter] = useState('all');
  const [showAddCouple, setShowAddCouple] = useState(false);

  const [newCouple, setNewCouple] = useState({
    husbandName: '',
    wifeName: '',
    coupleNickname: '',
    weekendBatch: 148,
    weekendYear: 2026,
    homeParish: "St. Andrew's Cathedral, Parañaque",
    loveCircleId: 'lc-1',
    weddingDate: '2012-06-16',
    contactPhone: '+63 917 ',
    email: '',
  });

  const parishes = Array.from(new Set(encounteredCouples.map((c) => c.homeParish)));

  const filteredCouples = encounteredCouples.filter((c) => {
    const matchesParish = parishFilter === 'all' || c.homeParish === parishFilter;
    const matchesCircle = circleFilter === 'all' || c.loveCircleId === circleFilter;
    const q = search.toLowerCase().trim();
    const matchesSearch =
      !q ||
      `${c.coupleNickname} ${c.husbandName} ${c.wifeName} batch ${c.weekendBatch} ${c.weekendYear} ${c.homeParish}`
        .toLowerCase()
        .includes(q);
    return matchesParish && matchesCircle && matchesSearch;
  });

  const milestoneAlerts = encounteredCouples
    .map((c) => ({ ...c, ...getWeddingMilestone(c.weddingDate) }))
    .filter((c) => c.milestone !== null);

  function handleAddCouple(e: React.FormEvent) {
    e.preventDefault();
    if (!newCouple.coupleNickname.trim()) return;
    addEncounteredCouple({
      ...newCouple,
      isActive: true,
    });
    setShowAddCouple(false);
    setNewCouple({
      husbandName: '',
      wifeName: '',
      coupleNickname: '',
      weekendBatch: 148,
      weekendYear: 2026,
      homeParish: "St. Andrew's Cathedral, Parañaque",
      loveCircleId: 'lc-1',
      weddingDate: '2012-06-16',
      contactPhone: '+63 917 ',
      email: '',
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#00A3AD] lowercase">
            module 2 • post-weekend / continuity pillar
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="mt-1 font-heading text-2xl font-medium tracking-tight text-[#53565A] lowercase sm:text-3xl">
              community directory, love circles & formation
            </h1>
            <ReadOnlyBadge module="continuity" />
          </div>
          <p className="text-sm font-light text-[#53565A]/85 sm:font-normal">
            Encountered couples across parishes, LCDJ groups, and AO2019 presenter discernment
          </p>
        </div>
      </div>

      {/* Automated Wedding Anniversary Milestones Strip */}
      {milestoneAlerts.length > 0 && (
        <Card accentStrip="yellow" className="bg-[#F0B323]/8">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F0B323]/25 text-[#9A7000]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="font-heading text-sm font-semibold text-[#53565A]">
                  Automated Anniversary Milestone Alerts ({milestoneAlerts.length} Couples)
                </p>
                <p className="text-xs text-[#53565A]/80">
                  Prepare Board recognition & Mass blessings for upcoming Silver (25th), Ruby (40th), and Golden (50th) jubilarians.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {milestoneAlerts.map((m) => (
                <Badge key={m.id} variant="yellow">
                  <Award className="h-3.5 w-3.5" />
                  {m.coupleNickname} — {m.milestone}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sub-Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { id: 'directory', label: `Couples Directory (${encounteredCouples.length})`, icon: Users },
          { id: 'circles', label: `Love Circles & LCDJ (${loveCircles.length})`, icon: HeartHandshake },
          { id: 'formation', label: 'Presenting Team Discernment', icon: BookOpenCheck },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={cn(
                'inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition-colors',
                active
                  ? 'bg-[#CB333B] text-white shadow-sm'
                  : 'border border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/40 hover:bg-[#FAFAF8]'
              )}
            >
              <Icon className={cn('h-4 w-4', active ? 'text-[#F0B323]' : 'text-[#53565A]/60')} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ENCOUNTERED COUPLES DIRECTORY */}
      {tab === 'directory' && (
        <Card accentStrip="teal">
          <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Encountered Couples Directory</CardTitle>
              <CardDescription>Filter by Weekend Batch #, year, home parish, or Love Circle</CardDescription>
            </div>
            <PermissionGate module="continuity">
              <Button onClick={() => setShowAddCouple((s) => !s)}>
                <Plus className="h-4 w-4" />
                Add Couple
              </Button>
            </PermissionGate>
          </CardHeader>
          <CardContent className="space-y-4">
            {showAddCouple && canEdit && (
              <form
                onSubmit={handleAddCouple}
                className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3"
              >
                <Input
                  required
                  placeholder="Couple Nickname (e.g. Carlo & Bea)"
                  value={newCouple.coupleNickname}
                  onChange={(e) => setNewCouple({ ...newCouple, coupleNickname: e.target.value })}
                />
                <Input
                  required
                  placeholder="Husband Full Name"
                  value={newCouple.husbandName}
                  onChange={(e) => setNewCouple({ ...newCouple, husbandName: e.target.value })}
                />
                <Input
                  required
                  placeholder="Wife Full Name"
                  value={newCouple.wifeName}
                  onChange={(e) => setNewCouple({ ...newCouple, wifeName: e.target.value })}
                />
                <Input
                  type="number"
                  placeholder="Batch #"
                  value={newCouple.weekendBatch}
                  onChange={(e) => setNewCouple({ ...newCouple, weekendBatch: Number(e.target.value) })}
                />
                <Input
                  placeholder="Home Parish"
                  value={newCouple.homeParish}
                  onChange={(e) => setNewCouple({ ...newCouple, homeParish: e.target.value })}
                />
                <Input
                  type="date"
                  value={newCouple.weddingDate}
                  onChange={(e) => setNewCouple({ ...newCouple, weddingDate: e.target.value })}
                />
                <div className="flex gap-2 sm:col-span-3">
                  <Button type="submit">Save to Directory</Button>
                  <Button variant="outline" onClick={() => setShowAddCouple(false)}>Cancel</Button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search name, batch #, or year..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={parishFilter} onChange={(e) => setParishFilter(e.target.value)}>
                <option value="all">All DOP Parishes</option>
                {parishes.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </Select>
              <Select value={circleFilter} onChange={(e) => setCircleFilter(e.target.value)}>
                <option value="all">All Love Circles</option>
                {loveCircles.map((lc) => (
                  <option key={lc.id} value={lc.id}>{lc.name}</option>
                ))}
              </Select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="pb-2.5 font-semibold">Couple</th>
                    <th className="pb-2.5 font-semibold">Batch / Year</th>
                    <th className="pb-2.5 font-semibold">Home Parish</th>
                    <th className="pb-2.5 font-semibold">Love Circle</th>
                    <th className="pb-2.5 font-semibold">Wedding Date</th>
                    <th className="pb-2.5 text-right font-semibold">Milestone</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCouples.map((c) => {
                    const circle = loveCircles.find((lc) => lc.id === c.loveCircleId);
                    const { years, milestone } = getWeddingMilestone(c.weddingDate);
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/80">
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-slate-900">{c.coupleNickname}</p>
                          <p className="text-xs text-slate-500">
                            {c.husbandName} & {c.wifeName}
                          </p>
                        </td>
                        <td className="py-3 pr-3 font-mono text-xs font-semibold text-[#CB333B]">
                          Batch {c.weekendBatch} ({c.weekendYear})
                        </td>
                        <td className="py-3 pr-3 text-xs text-slate-700">{c.homeParish}</td>
                        <td className="py-3 pr-3 text-xs font-medium text-slate-700">
                          {circle?.name ?? 'Unassigned'}
                        </td>
                        <td className="py-3 pr-3 text-xs text-slate-600 tabular-nums">
                          {c.weddingDate} ({years} yrs)
                        </td>
                        <td className="py-3 text-right">
                          {milestone ? (
                            <Badge variant="gold">{milestone}</Badge>
                          ) : (
                            <Badge variant="slate">Active</Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 2: LOVE CIRCLES & LCDJ TRACKER */}
      {tab === 'circles' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {loveCircles.map((circle) => (
            <Card key={circle.id}>
              <CardHeader className="flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle>{circle.name}</CardTitle>
                  <CardDescription>{circle.parishCluster}</CardDescription>
                </div>
                <Badge variant="royal">{circle.memberCount} Couples</Badge>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500">Circle Leader Couple</span>
                  <span className="font-semibold text-slate-900">{circle.leaderCouple}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500">Meeting Cadence</span>
                  <span className="font-medium text-slate-800">{circle.meetingCadence}</span>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#00A3AD]">
                    Active LCDJ Topic
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-800">{circle.currentLcdjTopic}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* TAB 3: PRESENTING TEAM DISCERNMENT PIPELINE */}
      {tab === 'formation' && (
        <div className="space-y-4">
          {formationPipeline.map((item) => (
            <Card key={item.id}>
              <CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading text-base font-bold text-[#CB333B]">{item.coupleName}</h3>
                    <Badge variant="gold">Target: Batch {item.targetBatch}</Badge>
                  </div>
                  <p className="text-xs text-slate-600">
                    Mentor Team: <strong>{item.mentorCouple}</strong> • {item.notes}
                  </p>

                  {/* AO2019 Manuscript Approval Checklist */}
                  <div className="flex flex-wrap gap-2 pt-2">
                    {[
                      { key: 'talkOutlineVerified' as const, label: 'AO2019 Outline Verified' },
                      { key: 'ao2019ManuscriptApproved' as const, label: 'Manuscript Approved' },
                      { key: 'priestTheologyReview' as const, label: 'Priest Theology Review' },
                    ].map((chk) => {
                      const checked = item[chk.key];
                      return (
                        <button
                          key={chk.key}
                          type="button"
                          disabled={!canEdit}
                          onClick={() => toggleFormationChecklist(item.id, chk.key)}
                          className={cn(
                            'inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors',
                            checked
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          )}
                        >
                          {checked ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Circle className="h-3.5 w-3.5 text-slate-300" />
                          )}
                          {chk.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="w-full shrink-0 lg:w-64">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Formation Stage
                  </label>
                  <Select
                    disabled={!canEdit}
                    value={item.stage}
                    onChange={(e) => updateFormationStage(item.id, e.target.value as FormationStage)}
                  >
                    {(Object.keys(STAGE_META) as FormationStage[]).map((stageKey) => (
                      <option key={stageKey} value={stageKey}>
                        {STAGE_META[stageKey].label}
                      </option>
                    ))}
                  </Select>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
