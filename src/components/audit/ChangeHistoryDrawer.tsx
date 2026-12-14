'use client';

import { useState } from 'react';
import {
  ArrowRight,
  Clock,
  Hash,
  History,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import {
  computeFieldDiffs,
  formatAuditValue,
  type AuditAction,
} from '@/lib/audit-chain';

interface ChangeHistoryButtonProps {
  entryId: string;
  entryLabel: string;
  className?: string;
}

const ACTION_BADGE: Record<AuditAction, 'emerald' | 'yellow' | 'crimson'> = {
  CREATE: 'emerald',
  UPDATE: 'yellow',
  DELETE: 'crimson',
};

export function ChangeHistoryButton({
  entryId,
  entryLabel,
  className,
}: ChangeHistoryButtonProps) {
  const [open, setOpen] = useState(false);
  const auditLogs = useCommunioStore((s) => s.auditLogs);

  const entryLogs = auditLogs
    .filter((l) => l.entry_id === entryId || l.parent_record_id === entryId)
    .sort((a, b) => b.sequence_num - a.sequence_num);

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        title={`View cryptographic change history for ${entryLabel}`}
        className={className}
      >
        <History className="h-3.5 w-3.5 text-[#00A3AD]" />
        <span>Change History{entryLogs.length > 0 ? ` (${entryLogs.length})` : ''}</span>
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-[60] flex justify-end bg-slate-900/50 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            className="flex h-svh max-h-svh w-full flex-col overflow-x-clip bg-white shadow-2xl sm:max-w-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="sticky top-0 z-10 flex shrink-0 items-start justify-between gap-3 border-b border-gray-100 bg-[#FAFAF8] px-4 py-4 sm:px-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <EntityTagButton
                    variant="teal"
                    icon={<ShieldCheck className="h-3 w-3" />}
                    target={{
                      kind: 'info',
                      category: 'cryptographic change history',
                      title: entryLabel,
                      subtitle: `record_id: ${entryId}`,
                      summary:
                        'All mutations on this entry are chained with SHA-256 hashes and stored chronologically.',
                    }}
                  >
                    SHA-256 Hash-Chained History
                  </EntityTagButton>
                  <EntityTagButton
                    variant="slate"
                    target={{
                      kind: 'info',
                      category: 'change summary',
                      title: `${entryLogs.length} recorded changes`,
                      subtitle: entryLabel,
                      summary: `Showing full change history for ${entryId}.`,
                    }}
                  >
                    {entryLogs.length} changes
                  </EntityTagButton>
                </div>
                <h2 className="mt-1.5 break-words font-heading text-base font-semibold text-[#53565A] sm:text-lg">
                  Change History — {entryLabel}
                </h2>
                <p className="break-all font-mono text-xs text-[#53565A]/70">
                  record_id: {entryId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Change History"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white text-[#53565A] hover:text-[#CB333B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Chronological Diff Timeline */}
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 safe-pb sm:p-5">
              {entryLogs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-200 p-6 text-center sm:p-8">
                  <History className="mx-auto h-8 w-8 text-[#53565A]/35" />
                  <p className="mt-2 text-sm font-semibold text-[#53565A]">
                    No recorded mutations yet
                  </p>
                  <p className="mt-1 break-words text-xs text-[#53565A]/70">
                    Every create, update, or delete on this entry (including roster additions and removals) will be recorded here with a before-and-after diff and SHA-256 hash link.
                  </p>
                </div>
              ) : (
                entryLogs.map((log) => {
                  const diffs = computeFieldDiffs(log.old_data, log.new_data);
                  const tabLabel = log.tab_name ?? log.entity_type;
                  return (
                    <div
                      key={log.id}
                      className="space-y-3 rounded-xl border border-gray-100 bg-[#FAFAF8] p-3 sm:p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <EntityTagButton
                            variant={ACTION_BADGE[log.action]}
                            target={{
                              kind: 'info',
                              category: 'audit mutation',
                              title: `${log.action} • ${tabLabel}`,
                              subtitle: `Sequence #${log.sequence_num}`,
                              summary: `Performed by ${log.changed_by} at ${new Date(log.changed_at).toUTCString()}.`,
                              facts: [{ label: 'record_hash', value: log.record_hash }],
                            }}
                          >
                            {log.action}
                          </EntityTagButton>
                          <EntityTagButton
                            variant="slate"
                            target={{
                              kind: 'info',
                              category: 'audited section',
                              title: tabLabel,
                              subtitle: entryLabel,
                              summary: `${diffs.length} changed field(s) recorded.`,
                            }}
                          >
                            {tabLabel}
                          </EntityTagButton>
                          {log.parent_record_id === entryId && (
                            <EntityTagButton
                              variant="teal"
                              target={{
                                kind: 'info',
                                category: 'roster link',
                                title: 'Roster Change',
                                subtitle: `Linked to ${entryLabel}`,
                                summary: `Entry ${log.entry_id} belongs to parent record ${entryId}.`,
                              }}
                            >
                              Roster Change
                            </EntityTagButton>
                          )}
                          <EntityTagButton
                            variant="slate"
                            target={{
                              kind: 'info',
                              category: 'hash sequence',
                              title: `Sequence #${log.sequence_num}`,
                              subtitle: log.entry_id,
                              facts: [
                                { label: 'prev_hash', value: log.prev_hash },
                                { label: 'record_hash', value: log.record_hash },
                              ],
                            }}
                          >
                            Seq #{log.sequence_num}
                          </EntityTagButton>
                        </div>
                        <span className="inline-flex min-w-0 items-center gap-1 break-words text-[11px] text-[#53565A]/75">
                          <Clock className="h-3 w-3 shrink-0" />
                          {new Date(log.changed_at).toUTCString()}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#53565A]/80">
                        <span className="inline-flex min-w-0 items-center gap-1.5 break-all font-medium">
                          <User className="h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                          {log.changed_by}
                        </span>
                        <span
                          title={log.record_hash}
                          className="inline-flex shrink-0 items-center gap-1 break-all rounded-md border border-gray-200 bg-white px-2 py-0.5 font-mono text-[10px] text-[#00777F]"
                        >
                          <Hash className="h-2.5 w-2.5 shrink-0" />
                          {log.record_hash.slice(0, 14)}…
                        </span>
                      </div>

                      {/* Before & After Field Diff Table */}
                      {diffs.length > 0 && (
                        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
                          <div className="hidden grid-cols-3 gap-2 border-b border-gray-100 bg-gray-50 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/70 sm:grid">
                            <span>Field</span>
                            <span>Before</span>
                            <span>After</span>
                          </div>
                          <div className="divide-y divide-gray-100">
                            {diffs.map((d) => (
                              <div
                                key={d.field}
                                className="grid grid-cols-1 items-start gap-1 px-3 py-2 text-xs sm:grid-cols-3 sm:gap-2"
                              >
                                <span className="min-w-0 break-all font-mono text-[11px] font-semibold text-[#53565A]">
                                  {d.field}
                                </span>
                                <span className="min-w-0 break-words text-[#CB333B]/80 line-through [overflow-wrap:anywhere]">
                                  <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/60 no-underline sm:hidden">
                                    Before
                                  </span>
                                  {formatAuditValue(d.oldValue)}
                                </span>
                                <span className="inline-flex min-w-0 items-start gap-1 break-words font-medium text-emerald-700 [overflow-wrap:anywhere]">
                                  <ArrowRight className="mt-0.5 h-3 w-3 shrink-0 text-[#53565A]/40" />
                                  <span className="min-w-0">{formatAuditValue(d.newValue)}</span>
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
