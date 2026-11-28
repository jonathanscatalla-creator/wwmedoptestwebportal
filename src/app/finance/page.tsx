'use client';

import { useState } from 'react';
import {
  Coins,
  Download,
  Heart,
  Plus,
  Receipt,
  TrendingUp,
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
  StatCard,
} from '@/components/ui/primitives';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { PermissionGate, ReadOnlyBadge } from '@/components/auth/PermissionGate';
import { cn, downloadCSV, formatPHP, formatWeekendName } from '@/lib/utils';

export default function FinancePage() {
  const { canEdit: checkEdit } = usePermissions();
  const canEdit = checkEdit('finance');

  const activeWeekendId = useCommunioStore((s) => s.activeWeekendId);
  const setActiveWeekendId = useCommunioStore((s) => s.setActiveWeekendId);
  const weekends = useCommunioStore((s) => s.weekends);
  const ledgerEntries = useCommunioStore((s) => s.ledgerEntries);
  const addLedgerEntry = useCommunioStore((s) => s.addLedgerEntry);

  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [showAddLedger, setShowAddLedger] = useState(false);

  const [newLedger, setNewLedger] = useState({
    entryType: 'income' as 'income' | 'expense',
    category: 'love_offering' as 'candidate_fees' | 'love_offering' | 'hotel_venue' | 'supplies' | 'liturgy' | 'misc',
    description: '',
    amount: 0,
  });

  const activeWeekend = weekends.find((w) => w.id === activeWeekendId) ?? weekends[0];
  const activeWeekendName = formatWeekendName(activeWeekend.startDate);
  const batchLedger = ledgerEntries.filter((e) => e.weekendId === activeWeekend.id);
  const filteredLedger = batchLedger.filter((e) => typeFilter === 'all' || e.entryType === typeFilter);

  const totalIncome = batchLedger.filter((e) => e.entryType === 'income').reduce((a, b) => a + b.amount, 0);
  const loveOfferings = batchLedger
    .filter((e) => e.entryType === 'income' && e.category === 'love_offering')
    .reduce((a, b) => a + b.amount, 0);
  const totalExpense = batchLedger.filter((e) => e.entryType === 'expense').reduce((a, b) => a + b.amount, 0);
  const netMargin = totalIncome - totalExpense;

  function handleAddLedger(e: React.FormEvent) {
    e.preventDefault();
    if (!newLedger.description.trim() || newLedger.amount <= 0) return;
    addLedgerEntry({
      weekendId: activeWeekend.id,
      entryType: newLedger.entryType,
      category: newLedger.category,
      description: newLedger.description.trim(),
      amount: Number(newLedger.amount),
      recordedAt: new Date().toISOString().slice(0, 10),
    });
    setShowAddLedger(false);
    setNewLedger({ entryType: 'income', category: 'love_offering', description: '', amount: 0 });
  }

  function handleExportLedgerCSV() {
    downloadCSV(
      `${activeWeekendName.replace(/[^A-Z0-9]+/g, '_')}_Financial_Ledger.csv`,
      ['Date', 'Type', 'Category', 'Description', 'Amount (PHP)'],
      batchLedger.map((e) => [
        e.recordedAt,
        e.entryType.toUpperCase(),
        e.category.replace('_', ' '),
        e.description,
        e.entryType === 'income' ? e.amount : -e.amount,
      ])
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#CB333B] lowercase">
            module 3 • finance pillar
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="mt-1 font-heading text-2xl font-medium tracking-tight text-[#53565A] lowercase sm:text-3xl">
              financial stewardship & love offerings
            </h1>
            <ReadOnlyBadge module="finance" />
          </div>
          <p className="text-sm font-light text-[#53565A]/85 sm:font-normal">
            Weekend receipts & expenses, candidate registration support, community love offerings, and venue stewardship
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Select Weekend"
            value={activeWeekend.id}
            onChange={(e) => setActiveWeekendId(e.target.value)}
            className="w-auto min-w-[210px]"
          >
            {weekends.map((w) => (
              <option key={w.id} value={w.id}>
                {formatWeekendName(w.startDate)} ({w.status.toUpperCase()})
              </option>
            ))}
          </Select>
          <Button variant="outline" onClick={handleExportLedgerCSV}>
            <Download className="h-4 w-4" />
            Export Ledger CSV
          </Button>
        </div>
      </div>

      {/* 4 Financial KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Receipts"
          value={formatPHP(totalIncome)}
          subtext="Candidate fees + love offerings"
          icon={<TrendingUp className="h-5 w-5" />}
          accent="teal"
        />
        <StatCard
          label="Love Offerings"
          value={formatPHP(loveOfferings)}
          subtext="Community & sponsor generosity"
          icon={<Heart className="h-5 w-5" />}
          accent="red"
        />
        <StatCard
          label="Total Expenses"
          value={formatPHP(totalExpense)}
          subtext="Venue, supplies & liturgy"
          icon={<Receipt className="h-5 w-5" />}
          accent="orange"
        />
        <StatCard
          label="Net Weekend Margin"
          value={formatPHP(netMargin)}
          subtext={netMargin >= 0 ? 'Surplus to Mission Fund' : 'Subsidized from Reserve'}
          icon={<Coins className="h-5 w-5" />}
          accent={netMargin >= 0 ? 'yellow' : 'orange'}
        />
      </div>

      {/* Cost Center Ledger */}
      <Card accentStrip="yellow">
        <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>{activeWeekendName} Stewardship Ledger</CardTitle>
            <CardDescription>
              Track all receipts and disbursements for {activeWeekend.venueName}
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1.5">
              {(['all', 'income', 'expense'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={cn(
                    'min-h-[38px] cursor-pointer rounded-full px-3.5 text-xs font-medium capitalize transition-colors',
                    typeFilter === t
                      ? 'bg-[#CB333B] text-white'
                      : 'bg-[#F5F5F3] text-[#53565A] hover:bg-gray-200'
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
            <PermissionGate module="finance">
              <Button onClick={() => setShowAddLedger((s) => !s)}>
                <Plus className="h-4 w-4" />
                Add Entry
              </Button>
            </PermissionGate>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {showAddLedger && canEdit && (
            <form
              onSubmit={handleAddLedger}
              className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-4"
            >
              <Select
                value={newLedger.entryType}
                onChange={(e) => setNewLedger({ ...newLedger, entryType: e.target.value as 'income' | 'expense' })}
              >
                <option value="income">Income / Offering</option>
                <option value="expense">Expense / Billing</option>
              </Select>
              <Select
                value={newLedger.category}
                onChange={(e) =>
                  setNewLedger({ ...newLedger, category: e.target.value as typeof newLedger.category })
                }
              >
                <option value="candidate_fees">Candidate Fees</option>
                <option value="love_offering">Love Offering</option>
                <option value="hotel_venue">Hotel / Venue Billing</option>
                <option value="supplies">Supplies & Kits</option>
                <option value="liturgy">Liturgy & Stipends</option>
                <option value="misc">Miscellaneous</option>
              </Select>
              <Input
                required
                placeholder="Description"
                value={newLedger.description}
                onChange={(e) => setNewLedger({ ...newLedger, description: e.target.value })}
              />
              <Input
                required
                type="number"
                min={1}
                placeholder="Amount (PHP)"
                value={newLedger.amount || ''}
                onChange={(e) => setNewLedger({ ...newLedger, amount: Number(e.target.value) })}
              />
              <div className="flex gap-2 sm:col-span-4">
                <Button type="submit">Post Ledger Entry</Button>
                <Button variant="outline" onClick={() => setShowAddLedger(false)}>Cancel</Button>
              </div>
            </form>
          )}

          {filteredLedger.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              No ledger entries recorded for this batch yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredLedger.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant={entry.entryType === 'income' ? 'emerald' : 'crimson'}>
                        {entry.entryType.toUpperCase()}
                      </Badge>
                      <span className="text-xs font-semibold uppercase text-slate-500">
                        {entry.category.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-slate-900">{entry.description}</p>
                    <p className="text-xs text-slate-400 tabular-nums">{entry.recordedAt}</p>
                  </div>
                  <p
                    className={cn(
                      'font-heading text-base font-bold tabular-nums',
                      entry.entryType === 'income' ? 'text-emerald-700' : 'text-red-600'
                    )}
                  >
                    {entry.entryType === 'income' ? '+' : '-'}
                    {formatPHP(entry.amount)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
