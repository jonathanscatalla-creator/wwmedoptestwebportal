'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Check, HeartHandshake, Sparkles, Trash2, X } from 'lucide-react';
import { Button, Input, Select, Textarea } from '@/components/ui/primitives';
import { formatWeekendName } from '@/lib/utils';
import type {
  CommunityProfile,
  GraduateBridgeStatus,
  LoveCircle,
  WeekendBatch,
  WeekendGraduateRecord,
} from '@/types/communio';

interface GraduateWelcomeModalProps {
  open: boolean;
  graduate: WeekendGraduateRecord | null;
  isCreating?: boolean;
  canEdit: boolean;
  weekends: WeekendBatch[];
  loveCircles: LoveCircle[];
  communityProfiles: CommunityProfile[];
  onClose: () => void;
  onSave: (record: WeekendGraduateRecord) => void;
  onDelete?: (id: string) => void;
}

export function GraduateWelcomeModal({
  open,
  graduate,
  isCreating = false,
  canEdit,
  weekends,
  loveCircles,
  communityProfiles,
  onClose,
  onSave,
  onDelete,
}: GraduateWelcomeModalProps) {
  const [coupleDisplayName, setCoupleDisplayName] = useState(graduate?.coupleDisplayName ?? '');
  const [entityType, setEntityType] = useState<'couple' | 'priest' | 'religious'>(
    graduate?.entityType ?? 'couple'
  );
  const [weekendId, setWeekendId] = useState(graduate?.weekendId ?? weekends[0]?.id ?? '');
  const [homeParish, setHomeParish] = useState(graduate?.homeParish ?? 'Diocese of Parañaque');
  const [bridgeStatus, setBridgeStatus] = useState<GraduateBridgeStatus>(
    graduate?.bridgeStatus ?? 'sunday_graduate'
  );
  const [reunionAttended, setReunionAttended] = useState(graduate?.reunionAttended ?? false);
  const [reunionDate, setReunionDate] = useState(graduate?.reunionDate ?? '');
  const [loveCircleId, setLoveCircleId] = useState(graduate?.loveCircleId ?? '');
  const [prayerCoupleName, setPrayerCoupleName] = useState(graduate?.prayerCoupleName ?? '');
  const [prayerCoupleFollowedUp, setPrayerCoupleFollowedUp] = useState(
    graduate?.prayerCoupleFollowedUp ?? false
  );
  const [welcomeNotes, setWelcomeNotes] = useState(graduate?.welcomeNotes ?? '');
  const [flaggedForTeamDiscernment, setFlaggedForTeamDiscernment] = useState(
    graduate?.flaggedForTeamDiscernment ?? false
  );

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleStatusChange = (next: GraduateBridgeStatus) => {
    setBridgeStatus(next);
    if (next === 'reunion_attended' || next === 'in_love_circle') {
      setReunionAttended(true);
    } else {
      setReunionAttended(false);
    }
  };

  const handleLoveCircleSelect = (nextCircleId: string) => {
    setLoveCircleId(nextCircleId);
    if (nextCircleId) {
      setBridgeStatus('in_love_circle');
      setReunionAttended(true);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit || !coupleDisplayName.trim()) return;
    const wk = weekends.find((w) => w.id === weekendId);
    const nowIso = new Date().toISOString();
    const resolvedStatus: GraduateBridgeStatus = loveCircleId
      ? 'in_love_circle'
      : reunionAttended
        ? 'reunion_attended'
        : bridgeStatus;

    onSave({
      id: graduate?.id || `grad-${Date.now()}`,
      profileId: graduate?.profileId,
      coupleDisplayName: coupleDisplayName.trim(),
      entityType,
      weekendId: wk?.id || weekendId || 'wknd-custom',
      weekendLabel: wk ? formatWeekendName(wk.startDate) : graduate?.weekendLabel || 'WWME Weekend',
      homeParish: homeParish.trim() || 'Diocese of Parañaque',
      bridgeStatus: resolvedStatus,
      reunionAttended: resolvedStatus !== 'sunday_graduate' || reunionAttended,
      reunionDate: reunionDate.trim() || undefined,
      loveCircleId: loveCircleId || undefined,
      prayerCoupleName: prayerCoupleName.trim() || undefined,
      prayerCoupleProfileId: graduate?.prayerCoupleProfileId,
      prayerCoupleFollowedUp,
      welcomeNotes: welcomeNotes.trim(),
      flaggedForTeamDiscernment,
      createdAt: graduate?.createdAt || nowIso,
      updatedAt: nowIso,
    });
    onClose();
  };

  const sortedWeekends = [...weekends].sort((a, b) =>
    (b.startDate || '').localeCompare(a.startDate || '')
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="graduate-welcome-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header with Standardized Top-Right Close Button */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-gray-100 bg-white px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
              First-Year Welcoming Journey
            </p>
            <h2
              id="graduate-welcome-modal-title"
              className="mt-0.5 font-heading text-lg font-medium lowercase text-[#53565A]"
            >
              {isCreating
                ? 'welcome a new weekend graduate'
                : coupleDisplayName || 'graduate accompaniment'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-[#FAFAF8] text-[#53565A] transition-colors hover:border-[#CB333B] hover:text-[#CB333B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6 text-xs text-[#53565A]">
          {/* Step Progress Selector */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-[#53565A]/80">
              Where are they in their welcoming journey?
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(
                [
                  { key: 'sunday_graduate', step: '1', label: 'Sunday Graduate' },
                  { key: 'reunion_attended', step: '2', label: 'Attended Reunion / Bridge' },
                  { key: 'in_love_circle', step: '3', label: 'Joined a Love Circle' },
                ] as const
              ).map((opt) => {
                const active = bridgeStatus === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => handleStatusChange(opt.key)}
                    className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#CB333B] bg-[#CB333B]/5 text-[#CB333B]'
                        : 'border-gray-200 bg-[#FAFAF8] text-[#53565A] hover:border-gray-300'
                    } ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                  >
                    <span className="block text-[10px] font-semibold uppercase tracking-wider opacity-75">
                      Step {opt.step}
                    </span>
                    <span className="mt-0.5 block font-semibold">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Core Graduate Info */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="grad-name" className="block text-[11px] font-semibold text-[#53565A]">
                Couple, Priest, or Religious Name
              </label>
              <Input
                id="grad-name"
                required
                disabled={!canEdit}
                value={coupleDisplayName}
                onChange={(e) => setCoupleDisplayName(e.target.value)}
                placeholder="e.g., Marco❤️Lea Santos or Fr. Paolo Cruz"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="grad-type" className="block text-[11px] font-semibold text-[#53565A]">
                Vocation
              </label>
              <Select
                id="grad-type"
                disabled={!canEdit}
                value={entityType}
                onChange={(e) =>
                  setEntityType(e.target.value as 'couple' | 'priest' | 'religious')
                }
              >
                <option value="couple">Married Couple</option>
                <option value="priest">Priest</option>
                <option value="religious">Religious Sister / Brother</option>
              </Select>
            </div>

            <div className="space-y-1">
              <label htmlFor="grad-weekend" className="block text-[11px] font-semibold text-[#53565A]">
                Original Weekend
              </label>
              <Select
                id="grad-weekend"
                disabled={!canEdit}
                value={weekendId}
                onChange={(e) => setWeekendId(e.target.value)}
              >
                {sortedWeekends.map((w) => (
                  <option key={w.id} value={w.id}>
                    {formatWeekendName(w.startDate)} — {w.venueName}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <label htmlFor="grad-parish" className="block text-[11px] font-semibold text-[#53565A]">
                Home Parish / Neighborhood
              </label>
              <Input
                id="grad-parish"
                disabled={!canEdit}
                value={homeParish}
                onChange={(e) => setHomeParish(e.target.value)}
                placeholder="e.g., Presentation of the Child Jesus, BF Homes"
              />
            </div>
          </div>

          {/* Reunion & Love Circle Placement */}
          <div className="grid grid-cols-1 gap-3.5 rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-[#53565A]">
                <input
                  type="checkbox"
                  disabled={!canEdit}
                  checked={reunionAttended}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setReunionAttended(checked);
                    if (checked && bridgeStatus === 'sunday_graduate') {
                      setBridgeStatus('reunion_attended');
                    }
                  }}
                  className="h-4 w-4 rounded border-gray-300 text-[#CB333B]"
                />
                Attended Weekend Reunion / Bridge
              </label>
              <div className="space-y-1">
                <label htmlFor="grad-reunion-date" className="block text-[11px] text-[#53565A]/75">
                  Reunion Date (optional)
                </label>
                <Input
                  id="grad-reunion-date"
                  type="date"
                  disabled={!canEdit}
                  value={reunionDate}
                  onChange={(e) => setReunionDate(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="grad-circle" className="block text-[11px] font-semibold text-[#53565A]">
                Home Love Circle
              </label>
              <Select
                id="grad-circle"
                disabled={!canEdit}
                value={loveCircleId}
                onChange={(e) => handleLoveCircleSelect(e.target.value)}
              >
                <option value="">Not yet matched to a Love Circle</option>
                {loveCircles.map((lc) => (
                  <option key={lc.id} value={lc.id}>
                    {lc.name} ({lc.parishCluster})
                  </option>
                ))}
              </Select>
              <p className="text-[11px] text-[#53565A]/70">
                Choosing a Love Circle automatically marks them warmly welcomed into community.
              </p>
            </div>
          </div>

          {/* Prayer Couple Follow-Up */}
          <div className="rounded-xl border border-[#F0B323]/40 bg-[#FFFDF7] p-4 space-y-3">
            <div className="flex items-center gap-2 font-heading text-xs font-semibold text-[#7A5800]">
              <HeartHandshake className="h-4 w-4 text-[#CB333B]" />
              Prayer Couple Follow-Up Check
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="grad-prayer" className="block text-[11px] font-semibold text-[#53565A]">
                  Assigned Prayer Couple on the Weekend
                </label>
                <Input
                  id="grad-prayer"
                  list="community-prayer-couples"
                  disabled={!canEdit}
                  value={prayerCoupleName}
                  onChange={(e) => setPrayerCoupleName(e.target.value)}
                  placeholder="Type or select a community couple..."
                />
                <datalist id="community-prayer-couples">
                  {communityProfiles.slice(0, 60).map((p) => (
                    <option key={p.id} value={p.displayName} />
                  ))}
                </datalist>
              </div>
              <div className="flex items-center pt-4">
                <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#53565A]">
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={prayerCoupleFollowedUp}
                    onChange={(e) => setPrayerCoupleFollowedUp(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-emerald-600"
                  />
                  Prayer Couple has called to welcome &amp; invite them
                </label>
              </div>
            </div>
          </div>

          {/* Warm Welcoming Notes & Future Team Discernment */}
          <div className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="grad-notes" className="block text-[11px] font-semibold text-[#53565A]">
                Warm Welcoming Notes
              </label>
              <Textarea
                id="grad-notes"
                rows={3}
                disabled={!canEdit}
                value={welcomeNotes}
                onChange={(e) => setWelcomeNotes(e.target.value)}
                placeholder="Share helpful context about their parish, schedule, or how best to welcome them into a Love Circle (never record private 10/10 dialogue reflections)."
              />
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-gray-200 bg-[#FAFAF8] p-3">
              <input
                type="checkbox"
                disabled={!canEdit}
                checked={flaggedForTeamDiscernment}
                onChange={(e) => setFlaggedForTeamDiscernment(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-[#CB333B]"
              />
              <span className="space-y-0.5">
                <span className="flex items-center gap-1.5 font-semibold text-[#53565A]">
                  <Sparkles className="h-3.5 w-3.5 text-[#F0B323]" />
                  Growing steadily — gently note for future Team discernment
                </span>
                <span className="block text-[11px] text-[#53565A]/75">
                  Helps Pillar 2 &amp; ZET notice couples who love daily dialogue and community life when the time is ripe.
                </span>
              </span>
            </label>
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-4">
            <div>
              {canEdit && !isCreating && graduate && onDelete && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onDelete(graduate.id);
                    onClose();
                  }}
                  className="text-[#CB333B] hover:border-[#CB333B]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="outline" onClick={onClose}>
                Close
              </Button>
              {canEdit && (
                <Button type="submit" size="sm" variant="primary">
                  <Check className="h-3.5 w-3.5 text-[#F0B323]" />
                  {isCreating ? 'Save & Welcome' : 'Save Updates'}
                </Button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
