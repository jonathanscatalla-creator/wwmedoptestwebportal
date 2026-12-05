'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  CalendarClock,
  CheckCircle2,
  Coins,
  FolderSync,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  StatCard,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import {
  formatPHP,
  formatWeekendName,
  formatWeekendTitleName,
  getDaysUntilWeekend,
  getNextUpcomingWeekend,
  getWeddingMilestone,
} from '@/lib/utils';
import { canAccessConfidentialVault, ROLE_METADATA } from '@/lib/rbac';
import { useState } from 'react';
import { InviteCoupleReligiousButton } from '@/components/weekend/InviteCoupleReligiousButton';
import { WeekendDetailModal } from '@/components/weekend/WeekendDetailModal';
import { WwmeSplashPage } from '@/components/landing/WwmeSplashPage';
import { RoleDashboardHero } from '@/components/RoleDashboardHero';

export default function BoardOverviewPage() {
  const isAuthenticated = useCommunioStore((s) => s.isAuthenticated);
  const activeRole = useCommunioStore((s) => s.activeRole);
  const weekends = useCommunioStore((s) => s.weekends);
  const activeWeekendId = useCommunioStore((s) => s.activeWeekendId);
  const candidates = useCommunioStore((s) => s.candidates);
  const scheduleItems = useCommunioStore((s) => s.scheduleItems);
  const prayerVigilSlots = useCommunioStore((s) => s.prayerVigilSlots);
  const encounteredCouples = useCommunioStore((s) => s.encounteredCouples);
  const ledgerEntries = useCommunioStore((s) => s.ledgerEntries);
  const boardMeetings = useCommunioStore((s) => s.boardMeetings);
  const actionItems = useCommunioStore((s) => s.actionItems);
  const safeguardingAudits = useCommunioStore((s) => s.safeguardingAudits);
  const [detailWeekendId, setDetailWeekendId] = useState<string | null>(null);

  if (!isAuthenticated) {
    return <WwmeSplashPage />;
  }

  const activeWeekend = weekends.find((w) => w.id === activeWeekendId) ?? weekends[0];
  const upcomingWeekend = getNextUpcomingWeekend(weekends);
  const daysUntilUpcoming = upcomingWeekend ? getDaysUntilWeekend(upcomingWeekend.startDate) : null;
  const activeWeekendName = formatWeekendName(activeWeekend.startDate);
  const batchCandidates = candidates.filter((c) => c.weekendId === activeWeekend.id);
  const paidCandidates = batchCandidates.filter((c) => c.regFeeStatus === 'paid').length;
  const batchSchedule = scheduleItems.filter((s) => s.weekendId === activeWeekend.id);
  const completedTalks = batchSchedule.filter((s) => s.status === 'done').length;
  const activeTalk = batchSchedule.find((s) => s.status === 'dialogue_active' || s.status === 'in_progress');
  const openVigilSlots = prayerVigilSlots.filter((p) => p.weekendId === activeWeekend.id && !p.confirmed).length;

  const batchLedger = ledgerEntries.filter((e) => e.weekendId === activeWeekend.id);
  const totalIncome = batchLedger.filter((e) => e.entryType === 'income').reduce((acc, e) => acc + e.amount, 0);
  const totalExpense = batchLedger.filter((e) => e.entryType === 'expense').reduce((acc, e) => acc + e.amount, 0);
  const netMargin = totalIncome - totalExpense;

  const milestoneCouples = encounteredCouples
    .map((c) => ({ ...c, ...getWeddingMilestone(c.weddingDate) }))
    .filter((c) => c.milestone !== null);

  const nextMeeting = boardMeetings[0];
  const pendingActions = actionItems.filter((a) => !a.completed).length;
  const auditCompliant = safeguardingAudits.filter((a) => a.isCompliant).length;
  const roleMeta = ROLE_METADATA[activeRole];

  return (
    <div className="space-y-6">
      {/* Shared RoleDashboardHero: Original Weekend Banner + Ecclesial Board Home Mission + 10/10 DQ Generator */}
      <RoleDashboardHero
        ariaLabel="Ecclesial Board Home Dashboard Hero"
        onOpenWeekendDetail={(id) => setDetailWeekendId(id)}
        leftSlot={
          <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold tracking-wide text-[#CB333B] lowercase">
                live your best life in love • wwme philippines web portal
              </p>
              <h1 className="font-heading text-xl font-medium tracking-tight text-[#53565A] lowercase sm:text-2xl">
                ecclesial board home
              </h1>
              <p className="text-xs leading-relaxed text-[#53565A]/85">
                Co-responsibility uniting the Sacraments of Matrimony and Holy Orders — signed in as{' '}
                <span className="font-semibold text-[#CB333B]">{roleMeta.label}</span>.
              </p>
            </div>

            {upcomingWeekend && daysUntilUpcoming !== null && (
              <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[#F0B323]/40 bg-[#F0B323]/10 p-3">
                <button
                  type="button"
                  onClick={() => setDetailWeekendId(upcomingWeekend.id)}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full bg-[#F0B323] px-4 py-2 text-xs font-semibold text-slate-900 shadow-sm transition-all hover:bg-[#D89E1A]"
                >
                  <CalendarClock className="h-4 w-4 text-[#CB333B]" />
                  <span className="tabular-nums">{daysUntilUpcoming}</span>{' '}
                  {daysUntilUpcoming === 1 ? 'day' : 'days'} to{' '}
                  {formatWeekendTitleName(upcomingWeekend.startDate)} Weekend
                </button>
                <InviteCoupleReligiousButton
                  weekend={upcomingWeekend}
                  variant="outline"
                  className="min-h-[40px] px-3.5 py-2 text-xs"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/weekends/${activeWeekend.id}/pre-weekend`}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#CB333B] px-4 py-2 text-xs font-medium text-white shadow-sm transition-all hover:bg-[#B02A31]"
              >
                <Bell className="h-3.5 w-3.5 text-[#F0B323]" />
                Pre-Weekend Preparation
              </Link>
              <Link
                href="/weekend"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#CB333B] bg-white px-4 py-2 text-xs font-medium text-[#CB333B] transition-colors hover:bg-red-50"
              >
                <CalendarClock className="h-3.5 w-3.5" />
                Weekend Program
              </Link>
              {(activeRole === 'zet_couple' ||
                activeRole === 'zet_priest' ||
                activeRole === 'pillar_weekend') && (
                <Link
                  href="/weekend-scheduler"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#00A3AD] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#00868F]"
                >
                  <CalendarClock className="h-3.5 w-3.5" />
                  Weekend Scheduler
                </Link>
              )}
              {(activeRole === 'zet_couple' || activeRole === 'zet_priest') && (
                <Link
                  href="/weekend-admin-report"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#F0B323] bg-[#F0B323]/25 px-4 py-2 text-xs font-semibold text-amber-950 transition-colors hover:bg-[#F0B323]/40"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-700" />
                  Admin Reports (ZET)
                </Link>
              )}
            </div>
          </div>
        }
      />

      {/* Top KPI Row with Pillar Color Accent Strips — Every Card Pops Up with Live Data */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={`${activeWeekendName} Candidates`}
          value={`${batchCandidates.length} Couples`}
          subtext={`${paidCandidates} Paid • ${batchCandidates.length - paidCandidates} Partial/Pending`}
          icon={<Users className="h-5 w-5" />}
          accent="red"
          popupContent={
            <div className="space-y-3">
              {batchCandidates.length === 0 ? (
                <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]/75">
                  No candidate couples registered for {activeWeekendName} yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {batchCandidates.map((c) => (
                    <div
                      key={c.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#53565A]">
                          {c.husbandName} ❤️ {c.wifeName}
                        </p>
                        <p className="text-[11px] text-slate-500">{c.homeParish}</p>
                      </div>
                      <EntityTagButton
                        variant={c.regFeeStatus === 'paid' ? 'emerald' : 'amber'}
                        showChevron
                        target={{
                          kind: 'info',
                          category: 'candidate fee status',
                          title: `${c.husbandName} ❤️ ${c.wifeName}`,
                          subtitle: c.homeParish,
                          summary: `Registration fee status: ${c.regFeeStatus}. Amount paid: ${formatPHP(c.amountPaid)}.`,
                          facts: [
                            { label: 'Status', value: c.regFeeStatus },
                            { label: 'Home Parish', value: c.homeParish },
                          ],
                          tags: [
                            {
                              label: activeWeekendName,
                              variant: 'red',
                              target: { kind: 'weekend', weekendId: activeWeekend.id },
                            },
                          ],
                        }}
                      >
                        {c.regFeeStatus}
                      </EntityTagButton>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-end">
                <Link
                  href="/weekend"
                  className="inline-flex items-center gap-1 rounded-full bg-[#CB333B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B02A31]"
                >
                  Open Pillar 1: Weekend <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          }
        />
        <StatCard
          label="AO2019 Weekend Program"
          value={`${completedTalks}/${batchSchedule.length}`}
          subtext={activeTalk ? `Now: ${activeTalk.talkCode ?? 'Session'} (${activeTalk.status.replace('_', ' ')})` : 'Ready to start'}
          icon={<CalendarClock className="h-5 w-5" />}
          accent="orange"
          popupContent={
            <div className="space-y-3">
              {batchSchedule.length === 0 ? (
                <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]/75">
                  No AO2019 Weekend Program sessions scheduled for {activeWeekendName} yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {batchSchedule.slice(0, 12).map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#53565A]">{item.activityTitle}</p>
                        <p className="text-[11px] text-slate-500">
                          Day {item.dayNumber} • {item.scheduledTime} • Dialogue {item.dialogueMinutes}m
                        </p>
                      </div>
                      <EntityTagButton
                        variant={item.status === 'done' ? 'emerald' : 'yellow'}
                        showChevron
                        target={{
                          kind: 'info',
                          category: 'ao2019 weekend session',
                          title: item.activityTitle,
                          subtitle: `Day ${item.dayNumber} • ${item.scheduledTime}`,
                          summary: `Session status: ${item.status.replace('_', ' ')}. Dialogue allocation: ${item.dialogueMinutes} minutes.`,
                          tags: [
                            {
                              label: activeWeekendName,
                              variant: 'red',
                              target: { kind: 'weekend', weekendId: activeWeekend.id },
                            },
                          ],
                        }}
                      >
                        {item.status.replace('_', ' ')}
                      </EntityTagButton>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-end">
                <Link
                  href="/weekend"
                  className="inline-flex items-center gap-1 rounded-full bg-[#CB333B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B02A31]"
                >
                  Open Weekend Program <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          }
        />
        <StatCard
          label={`${activeWeekendName} Net Margin`}
          value={formatPHP(netMargin)}
          subtext={`Receipts ${formatPHP(totalIncome)} • Expenses ${formatPHP(totalExpense)}`}
          icon={<Coins className="h-5 w-5" />}
          accent="yellow"
          popupContent={
            <div className="space-y-3">
              {batchLedger.length === 0 ? (
                <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]/75">
                  No financial stewardship entries logged for {activeWeekendName} yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {batchLedger.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#53565A]">{entry.description}</p>
                        <p className="text-[11px] text-slate-500">
                          {entry.recordedAt} • {entry.category.replace('_', ' ')}
                        </p>
                      </div>
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          entry.entryType === 'income' ? 'text-emerald-700' : 'text-[#CB333B]'
                        }`}
                      >
                        {entry.entryType === 'income' ? '+' : '-'}
                        {formatPHP(entry.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-end">
                <Link
                  href="/structure"
                  className="inline-flex items-center gap-1 rounded-full bg-[#CB333B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B02A31]"
                >
                  Open Pillar 4: Finance &amp; Structure <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          }
        />
        <StatCard
          label="Safe Environment Review"
          value={`${auditCompliant}/${safeguardingAudits.length}`}
          subtext={
            canAccessConfidentialVault(activeRole)
              ? 'Confidential Care File: Unlocked'
              : 'Confidential Care File: Priest/SG Only'
          }
          icon={<ShieldCheck className="h-5 w-5" />}
          accent="teal"
          popupContent={
            <div className="space-y-3">
              <div className="space-y-2">
                {safeguardingAudits.map((audit) => (
                  <div
                    key={audit.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#53565A]">
                        {audit.venueName} — {audit.checklistItem}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {audit.standardRef}
                        {audit.verifiedBy ? ` • Verified by ${audit.verifiedBy}` : ''}
                      </p>
                    </div>
                    <EntityTagButton
                      variant={audit.isCompliant ? 'emerald' : 'amber'}
                      showChevron
                      target={{
                        kind: 'info',
                        category: 'safe environment review',
                        title: audit.checklistItem,
                        subtitle: `${audit.venueName} • ${audit.standardRef}`,
                        summary: audit.isCompliant
                          ? `Verified compliant${audit.verifiedBy ? ` by ${audit.verifiedBy}` : ''}.`
                          : 'Pending safeguarding verification.',
                        facts: [
                          { label: 'Venue', value: audit.venueName },
                          { label: 'Standard', value: audit.standardRef },
                        ],
                      }}
                    >
                      {audit.isCompliant ? 'Compliant' : 'Pending'}
                    </EntityTagButton>
                  </div>
                ))}
              </div>
              <div className="flex justify-end">
                <Link
                  href="/audit-log"
                  className="inline-flex items-center gap-1 rounded-full bg-[#CB333B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B02A31]"
                >
                  Open Change History <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          }
        />
      </div>

      {/* Main 2-Column Operational Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: Active Weekend & Financial Stewardship Highlights */}
        <div className="space-y-6 lg:col-span-2">
          {/* Active Weekend Operations Card */}
          <Card
            accentStrip="red"
            role="button"
            tabIndex={0}
            onClick={() => setDetailWeekendId(activeWeekend.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setDetailWeekendId(activeWeekend.id);
              }
            }}
            className="cursor-pointer transition-shadow hover:shadow-md"
          >
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle>{activeWeekendName} — Weekend Journey</CardTitle>
                  <EntityTagButton
                    variant="yellow"
                    showChevron
                    target={{ kind: 'weekend', weekendId: activeWeekend.id }}
                  >
                    AO2019
                  </EntityTagButton>
                </div>
                <CardDescription>
                  {activeWeekend.venueName} • {activeWeekend.startDate} to {activeWeekend.endDate}
                </CardDescription>
              </div>
              <Link
                href="/weekend"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#CB333B] hover:underline"
              >
                Manage Weekend <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardContent className="space-y-4">
              {activeTalk && (
                <div className="flex flex-col gap-3 rounded-2xl border border-[#F0B323]/40 bg-[#F0B323]/10 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-[#F68D2E] animate-pulse" />
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7000]">
                        Current Session • {activeTalk.scheduledTime}
                      </p>
                    </div>
                    <p className="mt-0.5 font-heading text-base font-semibold text-[#53565A]">
                      {activeTalk.activityTitle}
                    </p>
                    <p className="text-xs text-[#53565A]/80">
                      Status: <strong className="text-[#CB333B]">{activeTalk.status === 'dialogue_active' ? 'Dialogue 10/10 Ongoing' : 'In Progress'}</strong> • Dialogue Allocation: {activeTalk.dialogueMinutes} mins
                    </p>
                  </div>
                  <Link
                    href="/weekend"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#F0B323] px-4 py-2 text-xs font-medium text-slate-900 shadow-xs transition-colors hover:bg-[#D89E1A]"
                  >
                    <CalendarClock className="h-3.5 w-3.5" />
                    Open Weekend Program
                  </Link>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3.5">
                  <p className="text-xs text-[#53565A]/75">Palanca Love Letters</p>
                  <p className="mt-1 font-heading text-lg font-semibold text-slate-800 tabular-nums">
                    {batchCandidates.filter((c) => c.palancaReceived).length} / {batchCandidates.length} Couples
                  </p>
                  <p className="text-[11px] text-[#00A3AD]">Letters sorted & verified</p>
                </div>
                <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3.5">
                  <p className="text-xs text-[#53565A]/75">24-Hr Prayer Vigil</p>
                  <p className="mt-1 font-heading text-lg font-semibold text-slate-800 tabular-nums">
                    {openVigilSlots} Open Slots
                  </p>
                  <p className="text-[11px] text-[#F68D2E]">Needs community intercessors</p>
                </div>
                <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3.5">
                  <p className="text-xs text-[#53565A]/75">Google Drive Archive</p>
                  <p className="mt-1 truncate font-heading text-sm font-semibold text-[#00A3AD]">
                    {activeWeekend.driveFolderPath ?? 'Not Set Up'}
                  </p>
                  <p className="text-[11px] text-[#53565A]/70">Roster & Nametag CSV ready</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Financial Stewardship Summary */}
          <Card accentStrip="yellow">
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div>
                <CardTitle>Financial Stewardship — {activeWeekendName} Summary</CardTitle>
                <CardDescription>
                  Candidate fees, community love offerings, venue billing, and supplies
                </CardDescription>
              </div>
              <Link
                href="/structure"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#CB333B] hover:underline"
              >
                Pillar 4: Structure <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 text-xs uppercase text-[#53565A]/70">
                      <th className="pb-2.5 font-medium">Date</th>
                      <th className="pb-2.5 font-medium">Description</th>
                      <th className="pb-2.5 font-medium">Category</th>
                      <th className="pb-2.5 text-right font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {batchLedger.slice(0, 5).map((entry) => (
                      <tr key={entry.id} className="hover:bg-[#FAFAF8]">
                        <td className="py-2.5 text-xs text-[#53565A]/75 tabular-nums">{entry.recordedAt}</td>
                        <td className="py-2.5 font-medium text-[#53565A]">{entry.description}</td>
                        <td className="py-2.5">
                          <EntityTagButton
                            variant={entry.entryType === 'income' ? 'teal' : 'slate'}
                            target={{
                              kind: 'info',
                              category: 'financial ledger',
                              title: entry.description,
                              subtitle: `${entry.recordedAt} • ${activeWeekendName}`,
                              facts: [
                                { label: 'Category', value: entry.category.replace('_', ' ') },
                                {
                                  label: 'Type',
                                  value: entry.entryType === 'income' ? 'Receipt' : 'Expense',
                                },
                                { label: 'Amount', value: formatPHP(entry.amount) },
                              ],
                              tags: [
                                {
                                  label: activeWeekendName,
                                  variant: 'red',
                                  target: { kind: 'weekend', weekendId: activeWeekend.id },
                                },
                              ],
                            }}
                          >
                            {entry.category.replace('_', ' ')}
                          </EntityTagButton>
                        </td>
                        <td
                          className={`py-2.5 text-right font-medium tabular-nums ${
                            entry.entryType === 'income' ? 'text-emerald-700' : 'text-[#CB333B]'
                          }`}
                        >
                          {entry.entryType === 'income' ? '+' : '-'}
                          {formatPHP(entry.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Milestones, Next Board Meeting & Safeguarding */}
        <div className="space-y-6">
          {/* Wedding Anniversary Milestones */}
          <Card accentStrip="teal">
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#F0B323]" />
                  Anniversary Milestones
                </CardTitle>
                <CardDescription>Silver (25th), Ruby (40th), Golden (50th)</CardDescription>
              </div>
              <Link href="/community" className="text-xs font-medium text-[#CB333B] hover:underline">
                Community
              </Link>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {milestoneCouples.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-[#FAFAF8] p-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#53565A] truncate">{c.coupleNickname}</p>
                    <p className="text-xs text-[#53565A]/75 truncate">
                      Batch {c.weekendBatch} • {c.homeParish}
                    </p>
                  </div>
                  <EntityTagButton
                    variant="yellow"
                    showChevron
                    target={{
                      kind: 'profile',
                      displayName: c.coupleNickname,
                      fallbackSubtitle: `${c.milestone} • Batch ${c.weekendBatch}`,
                      fallbackParish: c.homeParish,
                    }}
                  >
                    {c.milestone}
                  </EntityTagButton>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Next Board Meeting */}
          {nextMeeting && (
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <FolderSync className="h-4 w-4 text-[#CB333B]" />
                    Next Board Meeting
                  </CardTitle>
                  <CardDescription>{nextMeeting.venue}</CardDescription>
                </div>
                <Link href="/structure" className="text-xs font-medium text-[#CB333B] hover:underline">
                  Structure
                </Link>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm font-semibold text-[#53565A]">{nextMeeting.title}</p>
                <div className="flex items-center justify-between text-xs text-[#53565A]/80">
                  <span>Open Action Items</span>
                  <EntityTagButton
                    variant={pendingActions > 0 ? 'orange' : 'emerald'}
                    showChevron
                    target={{
                      kind: 'info',
                      category: 'board action items',
                      title: nextMeeting.title,
                      subtitle: nextMeeting.venue,
                      summary: `${pendingActions} pending board action item(s) tracked for Zone Board follow-up.`,
                      facts: actionItems.slice(0, 5).map((item) => ({
                        label: item.completed ? 'Completed' : 'Pending',
                        value: item.description,
                      })),
                    }}
                  >
                    {pendingActions} Pending
                  </EntityTagButton>
                </div>
                <div className="space-y-1.5 pt-1">
                  {actionItems.slice(0, 3).map((item) => (
                    <div key={item.id} className="flex items-start gap-2 text-xs text-[#53565A]">
                      <CheckCircle2
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          item.completed ? 'text-[#00A3AD]' : 'text-gray-300'
                        }`}
                      />
                      <span className={item.completed ? 'line-through text-gray-400' : ''}>
                        {item.description}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Safeguarding Privacy Status */}
          <Card accentStrip="red" className="bg-[#FAFAF8]">
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center gap-2 text-[#CB333B]">
                {canAccessConfidentialVault(activeRole) ? (
                  <ShieldCheck className="h-5 w-5 text-[#00A3AD]" />
                ) : (
                  <ShieldAlert className="h-5 w-5 text-[#CB333B]" />
                )}
                <h3 className="font-heading text-sm font-semibold text-[#53565A]">
                  Safeguarding &amp; Canonical Privacy
                </h3>
              </div>
              <p className="text-xs leading-relaxed text-[#53565A]/85">
                Vatican Dicastery &amp; Asian Secretariat checklists are active for {activeWeekendName}.
                Confidential incident logs are strictly restricted via Supabase RLS to the{' '}
                <strong className="text-[#53565A]">ZET Priest</strong> and{' '}
                <strong className="text-[#53565A]">Safeguarding Officer</strong>.
              </p>
              <Link
                href="/structure"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#CB333B] hover:underline"
              >
                Open Pillar 4: Structure <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
      <WeekendDetailModal
        weekendId={detailWeekendId}
        canEdit={
          activeRole === 'zet_couple' ||
          activeRole === 'zet_priest' ||
          activeRole === 'pillar_weekend'
        }
        onClose={() => setDetailWeekendId(null)}
      />
    </div>
  );
}
