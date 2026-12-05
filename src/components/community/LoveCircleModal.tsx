'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRightLeft,
  CalendarDays,
  Check,
  Heart,
  Plus,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { Button, Input, Select } from '@/components/ui/primitives';
import { getCircleMembersNeedingWarmHello } from '@/lib/community-pillar-sync';
import type { CommunityProfile, LoveCircle } from '@/types/communio';

interface LoveCircleModalProps {
  open: boolean;
  circle: LoveCircle | null;
  isCreating?: boolean;
  canManageAll: boolean; // Pillar 3 or ZET
  isHostCouple: boolean; // Scoped Host Couple edit rights
  allCircles: LoveCircle[];
  communityProfiles: CommunityProfile[];
  referenceMs: number;
  onClose: () => void;
  onSaveCircle: (
    updated: LoveCircle,
    options: { isCreating: boolean; isHostOnly: boolean }
  ) => void;
  onUpdateMemberCircle: (profileId: string, nextCircleId: string | undefined) => void;
}

export function LoveCircleModal({
  open,
  circle,
  isCreating = false,
  canManageAll,
  isHostCouple,
  allCircles,
  communityProfiles,
  referenceMs,
  onClose,
  onSaveCircle,
  onUpdateMemberCircle,
}: LoveCircleModalProps) {
  const canEdit = canManageAll || isHostCouple;
  const isHostOnly = !canManageAll && isHostCouple;

  const [name, setName] = useState(circle?.name ?? '');
  const [parishCluster, setParishCluster] = useState(circle?.parishCluster ?? '');
  const [vicariate, setVicariate] = useState(circle?.vicariate ?? 'Diocese of Parañaque');
  const [leaderCouple, setLeaderCouple] = useState(circle?.leaderCouple ?? '');
  const [hostCoupleProfileId, setHostCoupleProfileId] = useState(
    circle?.hostCoupleProfileId ?? ''
  );
  const [meetingCadence, setMeetingCadence] = useState(circle?.meetingCadence ?? '');
  const [nextGatheringDate, setNextGatheringDate] = useState(circle?.nextGatheringDate ?? '');
  const [currentLcdjTopic, setCurrentLcdjTopic] = useState(circle?.currentLcdjTopic ?? '');
  const [lastAttendanceMap, setLastAttendanceMap] = useState<Record<string, string>>(
    circle?.lastAttendanceMap ?? {}
  );
  const [memberToAddId, setMemberToAddId] = useState('');
  const [transferTargetByMember, setTransferTargetByMember] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const circleMembers = useMemo(() => {
    if (!circle) return [];
    const idSet = new Set<string>(circle.memberProfileIds ?? []);
    return communityProfiles.filter(
      (p) => p.loveCircleId === circle.id || idSet.has(p.id)
    );
  }, [circle, communityProfiles]);

  const warmHelloMembers = useMemo(() => {
    if (!circle) return [];
    return getCircleMembersNeedingWarmHello(
      { ...circle, lastAttendanceMap },
      communityProfiles,
      referenceMs
    );
  }, [circle, lastAttendanceMap, communityProfiles, referenceMs]);

  const warmHelloIds = useMemo(
    () => new Set(warmHelloMembers.map((m) => m.profile.id)),
    [warmHelloMembers]
  );

  if (!open) return null;

  const todayIso = new Date(referenceMs).toISOString().slice(0, 10);

  const handleMarkPresentToday = (profileId: string) => {
    if (!canEdit) return;
    setLastAttendanceMap((prev) => ({
      ...prev,
      [profileId]: todayIso,
    }));
  };

  const handleAttendanceDateChange = (profileId: string, dateValue: string) => {
    if (!canEdit) return;
    setLastAttendanceMap((prev) => ({
      ...prev,
      [profileId]: dateValue,
    }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit || !name.trim()) return;

    const currentMemberIds = circleMembers.map((m) => m.id);
    const updatedCircle: LoveCircle = {
      id: circle?.id || `lc-${Date.now()}`,
      name: isHostOnly && circle ? circle.name : name.trim(),
      parishCluster: isHostOnly && circle ? circle.parishCluster : parishCluster.trim(),
      vicariate: isHostOnly && circle ? circle.vicariate : vicariate.trim() || undefined,
      leaderCouple: isHostOnly && circle ? circle.leaderCouple : leaderCouple.trim(),
      hostCoupleProfileId:
        isHostOnly && circle
          ? circle.hostCoupleProfileId
          : hostCoupleProfileId || undefined,
      hostCoupleUid: circle?.hostCoupleUid,
      meetingCadence: meetingCadence.trim(),
      nextGatheringDate: nextGatheringDate.trim() || undefined,
      currentLcdjTopic: currentLcdjTopic.trim(),
      memberCount: Math.max(currentMemberIds.length, circle?.memberCount ?? currentMemberIds.length),
      memberProfileIds: currentMemberIds,
      lastAttendanceMap,
      isBabyDialogueJourney: circle?.isBabyDialogueJourney,
    };

    onSaveCircle(updatedCircle, { isCreating, isHostOnly });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="love-circle-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header with Standardized Top-Right Close Button */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-gray-100 bg-white px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#007a82]">
              {isHostOnly
                ? 'Love Circle Host Stewardship'
                : 'Our Love Circles & LCDJ'}
            </p>
            <h2
              id="love-circle-modal-title"
              className="mt-0.5 font-heading text-lg font-medium lowercase text-[#53565A]"
            >
              {isCreating ? 'start a new love circle' : name || 'love circle details'}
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
          {/* Circle Identity (Pillar 3 / ZET editable; Host Couple sees read-only identity) */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="lc-modal-name" className="block text-[11px] font-semibold text-[#53565A]">
                Love Circle Name
              </label>
              <Input
                id="lc-modal-name"
                required
                disabled={!canManageAll}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., BF Homes Sacred Heart Love Circle"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="lc-modal-parish" className="block text-[11px] font-semibold text-[#53565A]">
                Home Parish / Neighborhood
              </label>
              <Input
                id="lc-modal-parish"
                required
                disabled={!canManageAll}
                value={parishCluster}
                onChange={(e) => setParishCluster(e.target.value)}
                placeholder="e.g., Presentation of the Child Jesus"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="lc-modal-vicariate" className="block text-[11px] font-semibold text-[#53565A]">
                Vicariate / Area
              </label>
              <Input
                id="lc-modal-vicariate"
                disabled={!canManageAll}
                value={vicariate}
                onChange={(e) => setVicariate(e.target.value)}
                placeholder="e.g., Vicariate of San Martin de Porres"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="lc-modal-host" className="block text-[11px] font-semibold text-[#53565A]">
                Host / Leader Couple
              </label>
              <Input
                id="lc-modal-host"
                required
                disabled={!canManageAll}
                value={leaderCouple}
                onChange={(e) => setLeaderCouple(e.target.value)}
                placeholder="e.g., Benjie❤️Chita Datoc"
              />
            </div>

            {canManageAll && (
              <div className="space-y-1 sm:col-span-2">
                <label htmlFor="lc-modal-host-profile" className="block text-[11px] font-semibold text-[#53565A]">
                  Link Host Couple Profile (grants Host Couple editing rights for this circle)
                </label>
                <Select
                  id="lc-modal-host-profile"
                  value={hostCoupleProfileId}
                  onChange={(e) => {
                    const pid = e.target.value;
                    setHostCoupleProfileId(pid);
                    const matched = communityProfiles.find((p) => p.id === pid);
                    if (matched && !leaderCouple.trim()) {
                      setLeaderCouple(matched.displayName);
                    }
                  }}
                >
                  <option value="">Select Host Couple profile (optional)</option>
                  {communityProfiles.slice(0, 80).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.displayName} ({p.homeParish || 'Diocese of Parañaque'})
                    </option>
                  ))}
                </Select>
              </div>
            )}
          </div>

          {/* Gathering Schedule & Active LCDJ Theme (Editable by Pillar 3, ZET & Host Couple) */}
          <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3">
            <div className="flex items-center gap-2 font-heading text-xs font-semibold text-[#53565A]">
              <CalendarDays className="h-4 w-4 text-[#00A3AD]" />
              Monthly Gathering &amp; Active LCDJ Theme
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="lc-modal-cadence" className="block text-[11px] font-semibold text-[#53565A]">
                  Regular Gathering Schedule
                </label>
                <Input
                  id="lc-modal-cadence"
                  required
                  disabled={!canEdit}
                  value={meetingCadence}
                  onChange={(e) => setMeetingCadence(e.target.value)}
                  placeholder="e.g., Every 2nd Saturday, 4:00 PM"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="lc-modal-next-date" className="block text-[11px] font-semibold text-[#53565A]">
                  Next Scheduled Gathering
                </label>
                <Input
                  id="lc-modal-next-date"
                  type="date"
                  disabled={!canEdit}
                  value={nextGatheringDate}
                  onChange={(e) => setNextGatheringDate(e.target.value)}
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label htmlFor="lc-modal-lcdj" className="block text-[11px] font-semibold text-[#53565A]">
                  Active LCDJ (Living Cell / Dialogue Journey) Theme
                </label>
                <Input
                  id="lc-modal-lcdj"
                  disabled={!canEdit}
                  value={currentLcdjTopic}
                  onChange={(e) => setCurrentLcdjTopic(e.target.value)}
                  placeholder="e.g., LCDJ Module 4: Deepening Sacramental Listening"
                />
              </div>
            </div>
          </div>

          {/* Gentle 3+ Months Check-In Notice */}
          {warmHelloMembers.length > 0 && (
            <div className="rounded-xl border border-[#F0B323]/50 bg-[#FFFDF7] p-3.5 space-y-1.5">
              <p className="flex items-center gap-1.5 font-semibold text-[#7A5800]">
                <Heart className="h-3.5 w-3.5 text-[#CB333B]" />
                Send a warm hello ({warmHelloMembers.length}{' '}
                {warmHelloMembers.length === 1 ? 'member' : 'members'} away 3+ months)
              </p>
              <p className="text-[11px] leading-relaxed text-[#53565A]/80">
                {warmHelloMembers
                  .map(
                    (m) =>
                      `${m.profile.displayName} (last joined ${m.lastSeenDate})`
                  )
                  .join(' · ')}{' '}
                — a gentle personal call or message lets them know they are always missed and welcomed.
              </p>
            </div>
          )}

          {/* Member Roster, Attendance Logging & Transfers */}
          {!isCreating && circle && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-1.5 font-heading text-xs font-semibold text-[#53565A]">
                  <Users className="h-4 w-4 text-[#00A3AD]" />
                  Couples &amp; Priests in This Circle ({circleMembers.length})
                </p>
                {canEdit && (
                  <span className="text-[11px] text-[#53565A]/70">
                    Log last gathering attended or welcome / transfer members
                  </span>
                )}
              </div>

              {circleMembers.length === 0 ? (
                <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-4 text-center text-xs text-[#53565A]/75">
                  No profiles linked to this Love Circle yet. Welcome a couple or priest below.
                </p>
              ) : (
                <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                  {circleMembers.map((member) => {
                    const lastAttended = lastAttendanceMap[member.id] ?? '';
                    const needsWarmHello = warmHelloIds.has(member.id);
                    const transferId = transferTargetByMember[member.id] ?? '';
                    return (
                      <div
                        key={member.id}
                        className="flex flex-col gap-2 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#53565A] truncate">
                            {member.displayName}
                          </p>
                          <p className="text-[11px] text-[#53565A]/70">
                            {member.homeParish || 'Diocese of Parañaque'}
                            {lastAttended ? ` · Last joined ${lastAttended}` : ''}
                            {needsWarmHello && (
                              <span className="ml-1.5 font-semibold text-[#9A7000]">
                                · Send a warm hello
                              </span>
                            )}
                          </p>
                        </div>

                        {canEdit && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="date"
                              aria-label={`Last attended date for ${member.displayName}`}
                              value={lastAttended}
                              onChange={(e) =>
                                handleAttendanceDateChange(member.id, e.target.value)
                              }
                              className="h-8 rounded-lg border border-gray-200 bg-[#FAFAF8] px-2 text-[11px] text-[#53565A]"
                            />
                            <button
                              type="button"
                              onClick={() => handleMarkPresentToday(member.id)}
                              className="cursor-pointer rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                            >
                              Joined Today
                            </button>
                            <select
                              aria-label={`Transfer ${member.displayName} to another Love Circle`}
                              value={transferId}
                              onChange={(e) => {
                                const dest = e.target.value;
                                setTransferTargetByMember((prev) => ({
                                  ...prev,
                                  [member.id]: dest,
                                }));
                                if (dest) {
                                  onUpdateMemberCircle(member.id, dest);
                                }
                              }}
                              className="h-8 max-w-[130px] rounded-lg border border-gray-200 bg-white px-2 text-[11px] text-[#53565A]"
                            >
                              <option value="">Transfer...</option>
                              {allCircles
                                .filter((other) => other.id !== circle.id)
                                .map((other) => (
                                  <option key={other.id} value={other.id}>
                                    {other.name}
                                  </option>
                                ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => onUpdateMemberCircle(member.id, undefined)}
                              title={`Remove ${member.displayName} from this circle`}
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-gray-200 text-[#53565A]/70 hover:border-[#CB333B] hover:text-[#CB333B]"
                            >
                              <UserMinus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Welcome a Member into This Love Circle */}
              {canEdit && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Select
                    value={memberToAddId}
                    onChange={(e) => setMemberToAddId(e.target.value)}
                    className="flex-1 min-h-[38px] text-xs"
                  >
                    <option value="">Welcome a couple or priest into this Love Circle...</option>
                    {communityProfiles
                      .filter(
                        (p) =>
                          p.loveCircleId !== circle.id &&
                          p.approvalStatus !== 'rejected'
                      )
                      .slice(0, 80)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.displayName} ({p.homeParish || 'Diocese of Parañaque'})
                        </option>
                      ))}
                  </Select>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!memberToAddId}
                    onClick={() => {
                      if (!memberToAddId) return;
                      onUpdateMemberCircle(memberToAddId, circle.id);
                      setLastAttendanceMap((prev) => ({
                        ...prev,
                        [memberToAddId]: todayIso,
                      }));
                      setMemberToAddId('');
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Welcome Member
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-4">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-[#53565A]/70">
              <ArrowRightLeft className="h-3.5 w-3.5 text-[#00A3AD]" />
              {canManageAll
                ? 'Full Pillar 3 / ZET stewardship'
                : isHostCouple
                  ? 'Host Couple editing enabled for your circle'
                  : 'Community view'}
            </span>
            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="outline" onClick={onClose}>
                Close
              </Button>
              {canEdit && (
                <Button type="submit" size="sm" variant="teal">
                  <Check className="h-3.5 w-3.5" />
                  {isCreating ? 'Create Love Circle' : 'Save Circle Details'}
                </Button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
