'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Hash,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
  StatCard,
  WwmeWatermark,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { getDefaultRouteForRole } from '@/lib/rbac';
import {
  computeFieldDiffs,
  formatAuditValue,
  type AuditAction,
  type AuditVerificationResult,
} from '@/lib/audit-chain';

const ACTION_BADGE: Record<AuditAction, 'emerald' | 'yellow' | 'crimson'> = {
  CREATE: 'emerald',
  UPDATE: 'yellow',
  DELETE: 'crimson',
};

export default function AdminAuditLogPage() {
  const { isZET, role } = usePermissions();
  const canViewAudit =
    isZET ||
    role === 'pillar_structure' ||
    role === 'pillar_structure_secretariat' ||
    role === 'pillar_structure_finance' ||
    role === 'pillar_structure_governance';

  const auditLogs = useCommunioStore((s) => s.auditLogs);

  const [actionFilter, setActionFilter] = useState<'ALL' | AuditAction>('ALL');
  const [entityFilter, setEntityFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [verifying, setVerifying] = useState(false);
  const [verification, setVerification] = useState<AuditVerificationResult | null>(null);

  const entityTypes = useMemo(
    () => Array.from(new Set(auditLogs.map((l) => l.entity_type))).sort(),
    [auditLogs]
  );

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...auditLogs]
      .sort((a, b) => b.sequence_num - a.sequence_num)
      .filter((l) => {
        if (actionFilter !== 'ALL' && l.action !== actionFilter) return false;
        if (entityFilter !== 'ALL' && l.entity_type !== entityFilter) return false;
        if (!q) return true;
        return (
          l.entry_id.toLowerCase().includes(q) ||
          l.changed_by.toLowerCase().includes(q) ||
          l.entity_type.toLowerCase().includes(q) ||
          l.record_hash.toLowerCase().includes(q) ||
          String(l.sequence_num).includes(q)
        );
      });
  }, [auditLogs, actionFilter, entityFilter, searchQuery]);

  if (!canViewAudit) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <Card accentStrip="red">
          <CardContent className="p-8 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#CB333B]">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h1 className="font-heading text-xl font-semibold text-[#53565A]">
              Change History Restricted to ZET &amp; Pillar 4 (Structure)
            </h1>
            <p className="text-sm text-[#53565A]/80">
              The verified change history is restricted to the Zone Ecclesial Team and Pillar 4: Structure.
            </p>
            <div className="pt-2">
              <Link href={getDefaultRouteForRole(role)}>
                <Button variant="primary">Return to Our Portal</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleVerifyIntegrity = async () => {
    setVerifying(true);
    try {
      const res = await fetch('/api/audit/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logs: auditLogs, preferSupabase: auditLogs.length === 0 }),
      });
      const data = (await res.json()) as AuditVerificationResult;
      setVerification(data);
    } catch {
      setVerification({
        isIntact: false,
        totalRecords: auditLogs.length,
        brokenSequenceNum: null,
        reason: 'Unable to reach /api/audit/verify server endpoint.',
        verifiedAt: new Date().toISOString(),
      });
    } finally {
      setVerifying(false);
    }
  };

  const createsCount = auditLogs.filter((l) => l.action === 'CREATE').length;
  const updatesCount = auditLogs.filter((l) => l.action === 'UPDATE').length;
  const deletesCount = auditLogs.filter((l) => l.action === 'DELETE').length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-52 w-52" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <EntityTagButton
                variant="red"
                icon={<Lock className="h-3.5 w-3.5" />}
                target={{
                  kind: 'info',
                  category: 'verified change history',
                  title: 'Append-Only SHA-256 Hash Chain',
                  subtitle: `${auditLogs.length} chained entries`,
                  summary:
                    'Every CREATE, UPDATE, and DELETE is cryptographically linked to the previous record hash from GENESIS onward.',
                }}
              >
                Append-Only Cryptographic Ledger (SHA-256)
              </EntityTagButton>
              {verification &&
                (verification.isIntact ? (
                  <EntityTagButton
                    variant="emerald"
                    icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                    target={{
                      kind: 'info',
                      category: 'integrity verification',
                      title: 'Verified Intact',
                      subtitle: `${verification.totalRecords} records checked`,
                      summary: verification.reason,
                    }}
                  >
                    Verified Intact
                  </EntityTagButton>
                ) : (
                  <EntityTagButton
                    variant="crimson"
                    icon={<AlertTriangle className="h-3.5 w-3.5" />}
                    target={{
                      kind: 'info',
                      category: 'integrity alert',
                      title: 'Tampering Flagged',
                      subtitle:
                        verification.brokenSequenceNum !== null
                          ? `Sequence #${verification.brokenSequenceNum}`
                          : 'Chain mismatch',
                      summary: verification.reason,
                    }}
                  >
                    Tampering Flagged
                    {verification.brokenSequenceNum !== null
                      ? ` at Seq #${verification.brokenSequenceNum}`
                      : ''}
                  </EntityTagButton>
                ))}
            </div>
            <h1 className="mt-2 font-heading text-2xl font-semibold text-[#53565A] sm:text-3xl">
              Portal Change History &amp; Integrity Check
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[#53565A]/80">
              Every CREATE, UPDATE, and DELETE across portal entries is chained with SHA-256 hashes from GENESIS onward. UPDATE and DELETE on history records are blocked by PostgreSQL RLS and database triggers.
            </p>
          </div>
          <Button
            variant="primary"
            onClick={handleVerifyIntegrity}
            disabled={verifying}
            className="shrink-0"
          >
            <ShieldCheck className="h-4 w-4 text-[#F0B323]" />
            {verifying ? 'Recalculating SHA-256 Chain...' : 'Verify History Integrity'}
          </Button>
        </div>
      </Card>

      {/* Integrity Verification Result Banner */}
      {verification && (
        <Card accentStrip={verification.isIntact ? 'teal' : 'red'}>
          <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              {verification.isIntact ? (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-[#CB333B]">
                  <AlertTriangle className="h-5 w-5" />
                </div>
              )}
              <div>
                <p className="font-heading text-sm font-semibold text-[#53565A]">
                  {verification.isIntact
                    ? 'Verified Intact — Cryptographic Hash Chain Unbroken'
                    : `Integrity Violation Detected${
                        verification.brokenSequenceNum !== null
                          ? ` at Sequence #${verification.brokenSequenceNum}`
                          : ''
                      }`}
                </p>
                <p className="mt-0.5 text-xs text-[#53565A]/80">{verification.reason}</p>
                <p className="mt-1 text-[11px] text-[#53565A]/60">
                  Server-verified via Node.js SHA-256 at {new Date(verification.verifiedAt).toUTCString()}
                </p>
              </div>
            </div>
            <EntityTagButton
              variant={verification.isIntact ? 'emerald' : 'crimson'}
              target={{
                kind: 'info',
                category: 'verification status',
                title: verification.isIntact ? 'Verified Intact' : 'Tampered',
                subtitle: new Date(verification.verifiedAt).toUTCString(),
                summary: verification.reason,
              }}
            >
              {verification.isIntact ? 'Verified Intact' : 'Tampered'}
            </EntityTagButton>
          </CardContent>
        </Card>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Chained Records"
          value={String(auditLogs.length)}
          subtext="Strict chronological sequence_num"
          accent="teal"
          icon={<Hash className="h-5 w-5" />}
        />
        <StatCard
          label="CREATE Events"
          value={String(createsCount)}
          subtext="New portal records added"
          accent="emerald"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <StatCard
          label="UPDATE Events"
          value={String(updatesCount)}
          subtext="Before & after snapshots stored"
          accent="yellow"
          icon={<ShieldCheck className="h-5 w-5" />}
        />
        <StatCard
          label="DELETE Events"
          value={String(deletesCount)}
          subtext="Full pre-delete snapshot preserved"
          accent="red"
          icon={<AlertTriangle className="h-5 w-5" />}
        />
      </div>

      {/* Filters & Log Table */}
      <Card accentStrip="yellow">
        <CardHeader>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>Verified Change History ({filteredLogs.length})</CardTitle>
              <CardDescription>
                Click any row to inspect the full before-and-after field diff and SHA-256 prev_hash → record_hash chain.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#53565A]/50" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search user, entry ID, hash..."
                  className="pl-9"
                />
              </div>
              <Select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value as 'ALL' | AuditAction)}
                className="w-auto"
              >
                <option value="ALL">All Actions</option>
                <option value="CREATE">CREATE</option>
                <option value="UPDATE">UPDATE</option>
                <option value="DELETE">DELETE</option>
              </Select>
              <Select
                value={entityFilter}
                onChange={(e) => setEntityFilter(e.target.value)}
                className="w-auto"
              >
                <option value="ALL">All Entry Types</option>
                {entityTypes.map((et) => (
                  <option key={et} value={et}>
                    {et}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {filteredLogs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 p-10 text-center">
              <ShieldCheck className="mx-auto h-10 w-10 text-[#00A3AD]" />
              <p className="mt-3 font-heading text-base font-semibold text-[#53565A]">
                No Changes Recorded Yet
              </p>
              <p className="mt-1 text-xs text-[#53565A]/75">
                Create, edit, or delete any profile, candidate, Weekend, team, or library document and it will automatically appear here in strict SHA-256 hash-chained order.
              </p>
            </div>
          ) : (
            filteredLogs.map((log) => {
              const isExpanded = expandedId === log.id;
              const isTamperedRow =
                verification &&
                !verification.isIntact &&
                verification.brokenSequenceNum === log.sequence_num;
              const diffs = computeFieldDiffs(log.old_data, log.new_data);

              return (
                <div
                  key={log.id}
                  className={`rounded-xl border transition-colors ${
                    isTamperedRow
                      ? 'border-[#CB333B] bg-red-50/60 ring-2 ring-[#CB333B]/30'
                      : 'border-gray-100 bg-[#FAFAF8]'
                  }`}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setExpandedId(isExpanded ? null : log.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setExpandedId(isExpanded ? null : log.id);
                      }
                    }}
                    className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 p-4 text-left"
                  >
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <EntityTagButton
                        variant="slate"
                        target={{
                          kind: 'info',
                          category: 'change record',
                          title: `Sequence #${log.sequence_num} • ${log.action}`,
                          subtitle: `${log.entity_type} (${log.entry_id})`,
                          summary: `Changed by ${log.changed_by} at ${new Date(log.changed_at).toUTCString()}`,
                          facts: [
                            { label: 'prev_hash', value: log.prev_hash },
                            { label: 'record_hash', value: log.record_hash },
                          ],
                        }}
                      >
                        #{log.sequence_num}
                      </EntityTagButton>
                      <EntityTagButton
                        variant={ACTION_BADGE[log.action]}
                        target={{
                          kind: 'info',
                          category: 'recorded action',
                          title: `${log.action} • ${log.entity_type}`,
                          subtitle: `Entry ${log.entry_id}`,
                          summary: `${diffs.length} changed field(s) logged by ${log.changed_by}.`,
                        }}
                      >
                        {log.action}
                      </EntityTagButton>
                      <EntityTagButton
                        variant="teal"
                        target={{
                          kind: 'info',
                          category: 'record type',
                          title: log.entity_type,
                          subtitle: `Record ${log.entry_id}`,
                          summary: `Actor: ${log.changed_by}`,
                        }}
                      >
                        {log.entity_type}
                      </EntityTagButton>
                      <span className="font-mono text-xs font-semibold text-[#53565A]">
                        {log.entry_id}
                      </span>
                      {isTamperedRow && (
                        <EntityTagButton
                          variant="crimson"
                          target={{
                            kind: 'info',
                            category: 'tamper detection',
                            title: `Integrity Mismatch at Seq #${log.sequence_num}`,
                            summary:
                              verification?.reason ||
                              'Hash chain verification flagged this sequence record.',
                          }}
                        >
                          TAMPERED ROW
                        </EntityTagButton>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#53565A]/75">
                      <span className="font-medium text-[#53565A]">{log.changed_by}</span>
                      <span>{new Date(log.changed_at).toISOString().replace('T', ' ').slice(0, 19)} UTC</span>
                      <span className="hidden md:inline font-mono text-[11px] text-[#00777F]">
                        {log.record_hash.slice(0, 12)}…
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-[#53565A]" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-[#53565A]" />
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-gray-200/70 bg-white p-4 space-y-4 rounded-b-xl">
                      {/* Hash Chain Proof */}
                      <div className="grid grid-cols-1 gap-2 rounded-lg bg-[#FAFAF8] p-3 font-mono text-[11px] text-[#53565A] md:grid-cols-2">
                        <div className="break-all">
                          <span className="font-sans text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/65 block">
                            prev_hash
                          </span>
                          {log.prev_hash}
                        </div>
                        <div className="break-all">
                          <span className="font-sans text-[10px] font-semibold uppercase tracking-wider text-[#00777F] block">
                            record_hash (SHA-256)
                          </span>
                          {log.record_hash}
                        </div>
                      </div>

                      {/* Field-Level Before & After Diff */}
                      {diffs.length > 0 && (
                        <div className="overflow-hidden rounded-lg border border-gray-200">
                          <div className="hidden grid-cols-3 gap-2 border-b border-gray-100 bg-gray-50 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/70 sm:grid">
                            <span>Changed Field</span>
                            <span>Old Value</span>
                            <span>New Value</span>
                          </div>
                          <div className="divide-y divide-gray-100">
                            {diffs.map((d) => (
                              <div
                                key={d.field}
                                className="grid grid-cols-1 items-start gap-1 px-3 py-2 text-xs sm:grid-cols-3 sm:gap-2"
                              >
                                <span className="min-w-0 font-mono text-[11px] font-semibold text-[#53565A] break-all">
                                  {d.field}
                                </span>
                                <span className="min-w-0 text-[#CB333B]/80 line-through break-words">
                                  <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/60 no-underline sm:hidden">
                                    Old:
                                  </span>
                                  {formatAuditValue(d.oldValue)}
                                </span>
                                <span className="inline-flex min-w-0 items-start gap-1 font-medium text-emerald-700 break-words">
                                  <ArrowRight className="mt-0.5 h-3 w-3 shrink-0 text-[#53565A]/40" />
                                  <span className="min-w-0">{formatAuditValue(d.newValue)}</span>
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
