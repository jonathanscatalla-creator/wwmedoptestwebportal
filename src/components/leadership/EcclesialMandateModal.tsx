'use client';

import { useState, type FormEvent } from 'react';
import { Award, Crown, Sparkles, X } from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import {
  ECCLESIAL_POSITION_META,
  PHILIPPINE_WWME_ZONES,
} from '@/lib/leadership-seed';
import type {
  CommunityProfile,
  EcclesialLevel,
  EcclesialMandate,
  EcclesialPositionType,
  ProfileEntityType,
} from '@/types/communio';

interface EcclesialMandateModalProps {
  open: boolean;
  onClose: () => void;
  /** Pass when tagging an existing profile from Roster/Dossier */
  profile?: CommunityProfile | null;
  /** Pass when editing an existing mandate */
  editingMandate?: EcclesialMandate | null;
  /** True when creating a brand-new historical/pioneer leader entry */
  historicalMode?: boolean;
}

const POSITIONS_BY_LEVEL: Record<EcclesialLevel, EcclesialPositionType[]> = {
  NET: ['net_couple', 'net_priest'],
  ZET: ['zet_couple', 'zet_priest'],
  PILLAR: ['pillar_weekend', 'pillar_teams', 'pillar_community', 'pillar_structure'],
};

export function EcclesialMandateModal({
  open,
  onClose,
  profile = null,
  editingMandate = null,
  historicalMode = false,
}: EcclesialMandateModalProps) {
  const addEcclesialMandate = useCommunioStore((s) => s.addEcclesialMandate);
  const updateEcclesialMandate = useCommunioStore((s) => s.updateEcclesialMandate);
  const recordHistoricalLeader = useCommunioStore((s) => s.recordHistoricalLeader);

  const [displayName, setDisplayName] = useState('');
  const [entityType, setEntityType] = useState<ProfileEntityType>('couple');
  const [homeParish, setHomeParish] = useState('Diocese of Parañaque');
  const [encounteredYear, setEncounteredYear] = useState('');

  const [level, setLevel] = useState<EcclesialLevel>('ZET');
  const [position, setPosition] = useState<EcclesialPositionType>('zet_couple');
  const [zoneName, setZoneName] = useState('Diocese of Parañaque');
  const [customZone, setCustomZone] = useState('');
  const [termLabel, setTermLabel] = useState('2024–2027 Current Mandate');
  const [startDate, setStartDate] = useState('2024-06-01');
  const [endDate, setEndDate] = useState('2027-05-31');
  const [currentlyServing, setCurrentlyServing] = useState(false);
  const [isPioneer, setIsPioneer] = useState(false);
  const [isInMemoriam, setIsInMemoriam] = useState(false);
  const [historicalNotes, setHistoricalNotes] = useState('');

  const [prevOpen, setPrevOpen] = useState(false);
  const [prevEditingMandate, setPrevEditingMandate] = useState(editingMandate);
  const [prevProfile, setPrevProfile] = useState(profile);
  const [prevHistoricalMode, setPrevHistoricalMode] = useState(historicalMode);
  if (
    open !== prevOpen ||
    editingMandate !== prevEditingMandate ||
    profile !== prevProfile ||
    historicalMode !== prevHistoricalMode
  ) {
    setPrevOpen(open);
    setPrevEditingMandate(editingMandate);
    setPrevProfile(profile);
    setPrevHistoricalMode(historicalMode);
    if (open) {
      if (editingMandate) {
        setDisplayName(editingMandate.leaderDisplayName);
        setEntityType(editingMandate.entityType);
        setLevel(editingMandate.level);
        setPosition(editingMandate.position);
        if (PHILIPPINE_WWME_ZONES.includes(editingMandate.zoneName)) {
          setZoneName(editingMandate.zoneName);
          setCustomZone('');
        } else {
          setZoneName('__custom__');
          setCustomZone(editingMandate.zoneName);
        }
        setTermLabel(editingMandate.termLabel);
        setStartDate(editingMandate.startDate);
        setEndDate(editingMandate.endDate ?? '');
        setCurrentlyServing(!editingMandate.endDate);
        setIsPioneer(editingMandate.isPioneer);
        setIsInMemoriam(editingMandate.isInMemoriam);
        setHistoricalNotes(editingMandate.historicalNotes ?? '');
      } else {
        const defaultEntity: ProfileEntityType = profile?.entityType ?? 'couple';
        setDisplayName(profile?.displayName ?? '');
        setEntityType(defaultEntity);
        setHomeParish(profile?.homeParish ?? 'Diocese of Parañaque');
        setEncounteredYear('');
        setLevel('ZET');
        setPosition(defaultEntity === 'clergy_religious' ? 'zet_priest' : 'zet_couple');
        setZoneName('Diocese of Parañaque');
        setCustomZone('');
        setTermLabel(historicalMode ? '1984–1987 Mandate' : '2024–2027 Current Mandate');
        setStartDate(historicalMode ? '1984-06-01' : '2024-06-01');
        setEndDate(historicalMode ? '1987-05-31' : '2027-05-31');
        setCurrentlyServing(!historicalMode);
        setIsPioneer(historicalMode);
        setIsInMemoriam(false);
        setHistoricalNotes('');
      }
    }
  }

  const handleLevelChange = (nextLevel: EcclesialLevel) => {
    setLevel(nextLevel);
    const allowed = POSITIONS_BY_LEVEL[nextLevel];
    if (nextLevel === 'NET') {
      setPosition(entityType === 'clergy_religious' ? 'net_priest' : 'net_couple');
      setZoneName('National Secretariat (Philippines)');
    } else if (nextLevel === 'ZET') {
      setPosition(entityType === 'clergy_religious' ? 'zet_priest' : 'zet_couple');
      if (zoneName === 'National Secretariat (Philippines)') {
        setZoneName('Diocese of Parañaque');
      }
    } else {
      setPosition(allowed[0]);
      if (zoneName === 'National Secretariat (Philippines)') {
        setZoneName('Diocese of Parañaque');
      }
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const resolvedZone =
      zoneName === '__custom__' ? customZone.trim() || 'Diocese of Parañaque' : zoneName;
    const resolvedEndDate = currentlyServing ? undefined : endDate.trim() || undefined;

    if (editingMandate) {
      updateEcclesialMandate(editingMandate.id, {
        level,
        position,
        zoneName: resolvedZone,
        termLabel: termLabel.trim() || `${startDate.slice(0, 4)} Mandate`,
        startDate,
        endDate: resolvedEndDate,
        isPioneer,
        isInMemoriam,
        historicalNotes: historicalNotes.trim() || undefined,
      });
      onClose();
      return;
    }

    if (historicalMode || !profile) {
      if (!displayName.trim()) return;
      recordHistoricalLeader({
        displayName: displayName.trim(),
        entityType,
        homeParish: homeParish.trim() || resolvedZone,
        encounteredYear: encounteredYear.trim() || undefined,
        level,
        position,
        zoneName: resolvedZone,
        termLabel: termLabel.trim() || `${startDate.slice(0, 4)} Mandate`,
        startDate,
        endDate: resolvedEndDate,
        isPioneer,
        isInMemoriam,
        historicalNotes: historicalNotes.trim() || undefined,
      });
      onClose();
      return;
    }

    addEcclesialMandate({
      profileId: profile.id,
      leaderDisplayName: profile.displayName,
      entityType: profile.entityType,
      level,
      position,
      zoneName: resolvedZone,
      termLabel: termLabel.trim() || `${startDate.slice(0, 4)} Mandate`,
      startDate,
      endDate: resolvedEndDate,
      isPioneer,
      isInMemoriam,
      historicalNotes: historicalNotes.trim() || undefined,
    });
    onClose();
  };

  if (!open) return null;

  const availablePositions = POSITIONS_BY_LEVEL[level];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-[#CB333B]/10 via-white to-[#F0B323]/15 px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#CB333B] text-[#F0B323]">
              <Crown className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-heading text-sm font-semibold text-[#53565A] sm:text-base">
                {editingMandate
                  ? 'Edit Leadership Mandate'
                  : historicalMode || !profile
                  ? 'Record Historical Leader / Pioneer'
                  : `Add Leadership Mandate — ${profile.displayName}`}
              </h3>
              <p className="text-[11px] text-slate-500">
                Tag NET, ZET, or Pillar Coordinator tenures (active, past, pioneer, or in memoriam).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5 text-xs">
          {/* Historical Leader Identity (only when recording a new historical leader) */}
          {(historicalMode || !profile) && !editingMandate && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                Historical / Pioneer Leader Identity (No Email or Mobile Required)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Couple or Priest / Religious Name *
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g., Dado❤️Cory Hipolito or Fr. Ruben Tanseco, SJ"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Entity Type</label>
                  <select
                    value={entityType}
                    onChange={(e) => {
                      const next = e.target.value as ProfileEntityType;
                      setEntityType(next);
                      if (level === 'NET') {
                        setPosition(next === 'clergy_religious' ? 'net_priest' : 'net_couple');
                      } else if (level === 'ZET') {
                        setPosition(next === 'clergy_religious' ? 'zet_priest' : 'zet_couple');
                      }
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="couple">Married Couple</option>
                    <option value="clergy_religious">Priest / Consecrated Religious</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Home Parish / Community
                  </label>
                  <input
                    type="text"
                    value={homeParish}
                    onChange={(e) => setHomeParish(e.target.value)}
                    placeholder="e.g., St. Andrew's Cathedral, Parañaque"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Year Encountered (Optional)
                  </label>
                  <input
                    type="number"
                    min={1970}
                    max={2035}
                    value={encounteredYear}
                    onChange={(e) => setEncounteredYear(e.target.value)}
                    placeholder="e.g., 1979"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Level Radio */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">
              Ecclesial Leadership Level *
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'NET', label: '🇵🇭 National (NET)' },
                  { id: 'ZET', label: '⛪ Zone (ZET)' },
                  { id: 'PILLAR', label: '🏛️ Pillar Coord.' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleLevelChange(opt.id)}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                    level === opt.id
                      ? 'border-[#CB333B] bg-[#CB333B] text-white shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-[#CB333B]/40'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Position & Zone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Position *</label>
              <select
                value={position}
                onChange={(e) => setPosition(e.target.value as EcclesialPositionType)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                {availablePositions.map((pos) => (
                  <option key={pos} value={pos}>
                    {ECCLESIAL_POSITION_META[pos].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Jurisdiction / Zone *
              </label>
              <select
                value={zoneName}
                onChange={(e) => setZoneName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                {PHILIPPINE_WWME_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
                <option value="__custom__">+ Other Zone / Diocese...</option>
              </select>
            </div>
          </div>

          {zoneName === '__custom__' && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Custom Zone / Diocese Name *
              </label>
              <input
                type="text"
                value={customZone}
                onChange={(e) => setCustomZone(e.target.value)}
                placeholder="e.g., Archdiocese of Zamboanga"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                required
              />
            </div>
          )}

          {/* Term Label & Dates */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Mandate Cycle Label *
            </label>
            <input
              type="text"
              value={termLabel}
              onChange={(e) => setTermLabel(e.target.value)}
              placeholder="e.g., 1984–1987 Mandate or 2024–2027 Current Mandate"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Start Date *</label>
              <input
                type="text"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                placeholder="e.g., 1984, Jun 1984, or Jun 15, 1984"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                required
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-700">End Date</label>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#007a82] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={currentlyServing}
                    onChange={(e) => setCurrentlyServing(e.target.checked)}
                    className="rounded border-slate-300 text-[#00A3AD]"
                  />
                  Currently Serving
                </label>
              </div>
              <input
                type="text"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                placeholder="e.g., 1987, Jun 1987, or Jun 15, 1987"
                disabled={currentlyServing}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-100 disabled:text-slate-400"
              />
            </div>
          </div>

          {/* Pioneer & In Memoriam Flags */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex flex-wrap items-center gap-5">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPioneer}
                onChange={(e) => setIsPioneer(e.target.checked)}
                className="rounded border-amber-400 text-amber-600"
              />
              <span className="font-semibold text-amber-900">🌟 Tag as Pioneer Leader</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isInMemoriam}
                onChange={(e) => setIsInMemoriam(e.target.checked)}
                className="rounded border-purple-400 text-purple-700"
              />
              <span className="font-semibold text-slate-700">🕊️ Mark as In Memoriam</span>
            </label>
          </div>

          {/* Historical Narrative */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Historical Milestones &amp; Archive Notes
            </label>
            <textarea
              rows={3}
              value={historicalNotes}
              onChange={(e) => setHistoricalNotes(e.target.value)}
              placeholder="e.g., Spearheaded the 1st Tagaytay Weekend; established the Diocese of Parañaque Zone..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#CB333B] hover:bg-[#a82830] px-4 py-2 text-xs font-semibold text-white shadow-sm"
            >
              <Award className="h-3.5 w-3.5 text-[#F0B323]" />
              {editingMandate ? 'Save Mandate Changes' : 'Save Leadership Mandate'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
