'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Trash2, X } from 'lucide-react';
import { Button, Input } from '@/components/ui/primitives';
import { RosterNameAutocomplete } from '@/components/weekend/RosterNameAutocomplete';
import type { WeekendTaskItem } from '@/types/communio';

const MILESTONE_PRESETS = [
  { tag: 'T-30 Venue Deposit', days: 30 },
  { tag: 'T-21 Talk Lock Check', days: 21 },
  { tag: 'T-14 Catering & Rooming', days: 14 },
  { tag: 'T-7 Prayer Slips & Vigil Scroll', days: 7 },
  { tag: 'T-3 Palanca & Nametags', days: 3 },
  { tag: 'Day 1 Paraphernalia & Liturgy Kit', days: 0 },
];

interface WeekendTaskModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  weekendId: string;
  weekendStartDate: string;
  task: WeekendTaskItem | null;
  nextSortOrder: number;
  canEdit: boolean;
  onClose: () => void;
  onSave: (task: WeekendTaskItem) => Promise<void> | void;
  onDelete?: (taskId: string) => Promise<void> | void;
}

function buildInitialTask(
  weekendId: string,
  weekendStartDate: string,
  task: WeekendTaskItem | null,
  nextSortOrder: number
): WeekendTaskItem {
  const nowIso = new Date().toISOString();
  if (task) return { ...task };
  return {
    id: `tsk-${Date.now()}`,
    weekendId,
    title: '',
    milestoneTag: 'T-14 Catering & Rooming',
    tMinusDays: 14,
    assignee: '',
    dueDate: weekendStartDate || '',
    completed: false,
    notes: '',
    sortOrder: nextSortOrder,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

function WeekendTaskFormBody({
  mode,
  weekendId,
  weekendStartDate,
  task,
  nextSortOrder,
  canEdit,
  onClose,
  onSave,
  onDelete,
}: Omit<WeekendTaskModalProps, 'open'>) {
  const [draft, setDraft] = useState<WeekendTaskItem>(() =>
    buildInitialTask(weekendId, weekendStartDate, task, nextSortOrder)
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) return;
    if (!draft.title.trim()) {
      setErrorMsg('Please enter a task description.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      await onSave({
        ...draft,
        title: draft.title.trim(),
        milestoneTag: draft.milestoneTag.trim() || `T-${draft.tMinusDays} Prep`,
        assignee: draft.assignee.trim(),
        notes: (draft.notes ?? '').trim(),
        updatedAt: new Date().toISOString(),
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save task.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!canEdit || !onDelete || !task) return;
    setSaving(true);
    try {
      await onDelete(task.id);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete task.');
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {errorMsg && (
          <div className="rounded-xl border border-[#CB333B]/35 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#CB333B]">
            {errorMsg}
          </div>
        )}

        <label className="block space-y-1 text-xs font-semibold text-[#53565A]">
          <span>Task Title *</span>
          <Input
            value={draft.title}
            disabled={!canEdit}
            onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="e.g., Confirm retreat house meal count & ground-floor rooms"
            className="h-9 text-xs"
          />
        </label>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#53565A]">Quick Milestone Presets</p>
          <div className="flex flex-wrap gap-1.5">
            {MILESTONE_PRESETS.map((preset) => (
              <button
                key={preset.tag}
                type="button"
                disabled={!canEdit}
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    milestoneTag: preset.tag,
                    tMinusDays: preset.days,
                  }))
                }
                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  draft.milestoneTag === preset.tag
                    ? 'border-[#CB333B] bg-red-50 text-[#CB333B]'
                    : 'border-slate-200 bg-white text-[#53565A] hover:border-slate-300'
                }`}
              >
                {preset.tag}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-xs font-medium text-[#53565A] sm:col-span-2">
            <span>T-Minus Milestone Tag</span>
            <Input
              value={draft.milestoneTag}
              disabled={!canEdit}
              onChange={(e) => setDraft((prev) => ({ ...prev, milestoneTag: e.target.value }))}
              placeholder="e.g., T-30 Venue Deposit"
              className="h-9 text-xs"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-[#53565A]">
            <span>T-Minus Days</span>
            <Input
              type="number"
              min={-7}
              max={365}
              value={draft.tMinusDays}
              disabled={!canEdit}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, tMinusDays: Number(e.target.value || 0) }))
              }
              className="h-9 text-xs tabular-nums"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1 text-xs font-medium text-[#53565A]">
            <span>Assignee (Couple / Coordinator)</span>
            <RosterNameAutocomplete
              value={draft.assignee}
              onChange={(val) => setDraft((prev) => ({ ...prev, assignee: val }))}
              placeholder="Search couple or coordinator..."
              disabled={!canEdit}
            />
          </div>
          <label className="space-y-1 text-xs font-medium text-[#53565A]">
            <span>Due Date</span>
            <Input
              type="date"
              value={draft.dueDate}
              disabled={!canEdit}
              onChange={(e) => setDraft((prev) => ({ ...prev, dueDate: e.target.value }))}
              className="h-9 text-xs tabular-nums"
            />
          </label>
        </div>

        <label className="block space-y-1 text-xs font-medium text-[#53565A]">
          <span>Checklist Notes</span>
          <textarea
            rows={3}
            value={draft.notes ?? ''}
            disabled={!canEdit}
            onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
            placeholder="Additional details, reminders, or vendor info..."
            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-[#53565A] focus:border-[#CB333B] focus:outline-none"
          />
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#53565A]">
          <input
            type="checkbox"
            checked={draft.completed}
            disabled={!canEdit}
            onChange={(e) => setDraft((prev) => ({ ...prev, completed: e.target.checked }))}
            className="h-4 w-4 accent-emerald-600"
          />
          Mark task as completed
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-[#FAFAF8] px-5 py-3.5">
        <div>
          {canEdit && mode === 'edit' && onDelete && task && (
            <button
              type="button"
              disabled={saving}
              onClick={handleDelete}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#CB333B] hover:bg-red-50 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Task
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          {canEdit && (
            <Button type="submit" variant="primary" size="sm" disabled={saving}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : mode === 'create' ? 'Add Task' : 'Save Task'}
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}

export function WeekendTaskModal(props: WeekendTaskModalProps) {
  const { open, onClose, mode, task } = props;

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'create' ? 'Add Weekend Task' : 'Edit Weekend Task'}
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90svh] w-[calc(100vw-1.5rem)] max-w-lg sm:max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-[#FFFDF7] px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-heading text-base sm:text-lg font-semibold text-[#53565A] flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-[#CB333B] shrink-0" />
              <span>{mode === 'create' ? 'Add Pre-Weekend Task' : 'Edit Pre-Weekend Task'}</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#53565A]/75">
              Milestone checklist task with full Pillar 1 &amp; ZET edit rights.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-[#CB333B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <WeekendTaskFormBody
          key={task ? `${task.id}-${task.updatedAt}` : 'new-task'}
          mode={props.mode}
          weekendId={props.weekendId}
          weekendStartDate={props.weekendStartDate}
          task={props.task}
          nextSortOrder={props.nextSortOrder}
          canEdit={props.canEdit}
          onClose={props.onClose}
          onSave={props.onSave}
          onDelete={props.onDelete}
        />
      </div>
    </div>
  );
}
