'use client';

import { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  Crown,
  Edit3,
  MapPin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import {
  ECCLESIAL_POSITION_META,
  isMandateCurrentlyActive,
} from '@/lib/leadership-seed';
import { EcclesialMandateModal } from '@/components/leadership/EcclesialMandateModal';
import { ReportSpousalPassingModal } from '@/components/profiles/ReportSpousalPassingModal';
import { DeeperFormationMilestoneCard } from '@/components/profiles/DeeperFormationMilestoneCard';
import { formatProfileDirectoryName } from '@/lib/utils';
import type { CommunityProfile, EcclesialMandate } from '@/types/communio';

interface ProfileDossierModalProps {
  open: boolean;
  onClose: () => void;
  profile: CommunityProfile | null;
}

export function ProfileDossierModal({
  open,
  onClose,
  profile,
}: ProfileDossierModalProps) {
  const activeRole = useCommunioStore((s) => s.activeRole);
  const ecclesialMandates = useCommunioStore((s) => s.ecclesialMandates);
  const deleteEcclesialMandate = useCommunioStore((s) => s.deleteEcclesialMandate);

  const [mandateModalOpen, setMandateModalOpen] = useState(false);
  const [editingMandate, setEditingMandate] = useState<EcclesialMandate | null>(null);
  const [bereavementModalOpen, setBereavementModalOpen] = useState(false);

  const canManageMandates =
    activeRole === 'zet_couple' ||
    activeRole === 'zet_priest' ||
    activeRole === 'pillar_structure';

  const canReportBereavement =
    activeRole === 'zet_couple' ||
    activeRole === 'zet_priest' ||
    activeRole === 'pillar_community' ||
    activeRole === 'pillar_structure';

  const profileMandates = useMemo(() => {
    if (!profile) return [];
    return ecclesialMandates
      .filter(
        (m) =>
          m.profileId === profile.id ||
          m.leaderDisplayName.toLowerCase() === profile.displayName.toLowerCase()
      )
      .sort((a, b) => b.startDate.localeCompare(a.startDate));
  }, [ecclesialMandates, profile]);

  if (!open || !profile) return null;

  const isWidowed = profile.maritalStatus === 'widowed';
  const canonicalName = formatProfileDirectoryName(profile);
  const deceasedLabel =
    profile.deceasedPartner === 'husband'
      ? `${profile.husbandNickname || profile.husbandFirstName || 'Husband'} ${profile.husbandLastName || ''}`.trim()
      : `${profile.wifeNickname || profile.wifeFirstName || 'Wife'} ${profile.wifeLastName || ''}`.trim();

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
      >
        <div
          className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-[#CB333B] via-[#b82d34] to-[#982228] px-5 py-4 text-white">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-[#F0B323]">
                  WWME Philippines • Member Leadership Dossier
                </p>
                <h2 className="mt-0.5 font-heading text-lg font-bold sm:text-xl">
                  {canonicalName}
                </h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/85">
                  <MapPin className="h-3.5 w-3.5 text-[#F0B323]" />
                  {profile.homeParish}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
                aria-label="Close dossier"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isWidowed && (
              <div className="mt-3 rounded-xl border border-[#D8B4FE]/60 bg-[#F3E8FF]/95 px-3.5 py-2 text-xs text-[#6B21A8]">
                🕊️ Sacramentally united with <strong>†{deceasedLabel}</strong>
                {profile.churchWeddingDate ? ` on ${profile.churchWeddingDate}` : ''}. Continuing the journey in community love.
              </div>
            )}

            {canReportBereavement && profile.entityType === 'couple' && (
              <div className="mt-2.5">
                <button
                  type="button"
                  onClick={() => setBereavementModalOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[11px] font-semibold text-white hover:bg-white/25 transition-colors"
                >
                  🕊️ Update Marital Status / Report Spousal Passing
                </button>
              </div>
            )}

            {/* Badge Banner directly beneath name */}
            {profileMandates.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {profileMandates.map((m) => {
                  const meta = ECCLESIAL_POSITION_META[m.position];
                  const active = isMandateCurrentlyActive(m);
                  const years = `${m.startDate.slice(0, 4)}–${
                    m.endDate ? m.endDate.slice(0, 4) : 'Present'
                  }`;
                  return (
                    <span
                      key={m.id}
                      className="inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/25 px-2.5 py-0.5 text-[11px] font-semibold text-white"
                    >
                      <span>{meta.icon}</span>
                      <span>
                        {active ? 'Active' : 'Past'} {meta.shortLabel} ({years})
                      </span>
                    </span>
                  );
                })}
                {profileMandates.some((m) => m.isPioneer) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F0B323] px-2.5 py-0.5 text-[11px] font-bold text-slate-950">
                    🌟 Pioneer Leader
                  </span>
                )}
                {profileMandates.some((m) => m.isInMemoriam) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-purple-900/80 border border-purple-300/40 px-2.5 py-0.5 text-[11px] font-semibold text-purple-100">
                    🕊️ In Loving Memory
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Ecclesial Mandate History Section */}
          <div className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-sm font-semibold text-[#53565A] flex items-center gap-1.5">
                  <Crown className="h-4 w-4 text-[#CB333B]" />
                  Ecclesial Mandate History (NET, ZET &amp; Pillars)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Supports multi-term canonical mandates across Zone, Pillar, and National service.
                </p>
              </div>
              {canManageMandates && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingMandate(null);
                    setMandateModalOpen(true);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#CB333B] hover:bg-[#a82830] px-3 py-1.5 text-xs font-semibold text-white shadow-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Leadership Mandate
                </button>
              )}
            </div>

            {profileMandates.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                <Award className="mx-auto h-7 w-7 text-slate-300 mb-2" />
                <p className="text-xs text-slate-600">
                  No NET, ZET, or Pillar Coordinator mandates recorded yet for{' '}
                  <strong>{profile.displayName}</strong>.
                </p>
                {canManageMandates && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMandate(null);
                      setMandateModalOpen(true);
                    }}
                    className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#00A3AD] hover:bg-[#00868f] px-3.5 py-1.5 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tag Leadership Mandate
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                {profileMandates.map((m) => {
                  const meta = ECCLESIAL_POSITION_META[m.position];
                  const active = isMandateCurrentlyActive(m);
                  return (
                    <div
                      key={m.id}
                      className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeBg} ${meta.badgeText}`}
                            >
                              {meta.icon} {meta.label}
                            </span>
                            {active ? (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                                Currently Serving
                              </span>
                            ) : (
                              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                                Completed Mandate
                              </span>
                            )}
                            {m.isPioneer && (
                              <span className="rounded-full border border-[#F0B323] bg-[#F0B323]/20 px-2 py-0.5 text-[10px] font-bold text-amber-950">
                                🌟 Pioneer
                              </span>
                            )}
                            {m.isInMemoriam && (
                              <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-semibold text-purple-900">
                                🕊️ In Loving Memory
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-[#53565A]">
                            {m.termLabel} • {m.zoneName}
                          </p>
                          <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                            <Calendar className="h-3 w-3 text-[#00A3AD]" />
                            {m.startDate} to {m.endDate ?? 'Present'}
                          </p>
                        </div>

                        {canManageMandates && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMandate(m);
                                setMandateModalOpen(true);
                              }}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-[#00A3AD] hover:text-[#007a82]"
                              title="Edit mandate"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteEcclesialMandate(m.id)}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-[#CB333B] hover:text-[#CB333B]"
                              title="Delete mandate"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {m.historicalNotes && (
                        <p className="border-t border-slate-200/70 pt-2 text-xs italic text-slate-600">
                          &ldquo;{m.historicalNotes}&rdquo;
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-4">
              <DeeperFormationMilestoneCard profile={profile} />
            </div>
          </div>
        </div>
      </div>

      <EcclesialMandateModal
        open={mandateModalOpen}
        onClose={() => {
          setMandateModalOpen(false);
          setEditingMandate(null);
        }}
        profile={profile}
        editingMandate={editingMandate}
      />

      <ReportSpousalPassingModal
        open={bereavementModalOpen}
        onClose={() => setBereavementModalOpen(false)}
        profile={profile}
      />
    </>
  );
}
