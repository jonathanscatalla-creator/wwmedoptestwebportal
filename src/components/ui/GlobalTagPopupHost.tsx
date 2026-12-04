'use client';

import { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  CalendarDays,
  Church,
  Heart,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import {
  useTagPopupStore,
  type TagPopupEntry,
} from '@/store/useTagPopupStore';
import { usePermissions } from '@/hooks/usePermissions';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { UniversalCardModal } from '@/components/ui/UniversalCardModal';
import { WeekendDetailModal } from '@/components/weekend/WeekendDetailModal';
import { RosterProfileDetailModal } from '@/components/roster/RosterProfileDetailModal';
import { ProfileDossierModal } from '@/components/leadership/ProfileDossierModal';
import { DocViewerModal } from '@/components/library/DocViewerModal';
import { ProfileFormDrawer } from '@/components/profiles/ProfileFormDrawer';
import {
  ECCLESIAL_POSITION_META,
  isMandateCurrentlyActive,
} from '@/lib/leadership-seed';
import { SEED_WEEKENDS } from '@/lib/seed-data';
import {
  formatProfileDirectoryName,
  formatWeekendName,
  formatWeekendTitleName,
} from '@/lib/utils';
import type {
  CommunityProfile,
  DeeperWeekendRecord,
  EcclesialMandate,
  LoveCircle,
  WeekendBatch,
} from '@/types/communio';

function normalizeKey(str?: string): string {
  return (str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[❤️♥❤†]/g, ' ')
    .replace(/[^a-z0-9\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function matchWeekend(
  allWeekends: WeekendBatch[],
  query: {
    weekendId?: string;
    weekendDate?: string;
    batchNumber?: number;
    label?: string;
  }
): WeekendBatch | undefined {
  if (query.weekendId) {
    const byId = allWeekends.find((w) => w.id === query.weekendId);
    if (byId) return byId;
  }
  if (query.batchNumber !== undefined) {
    const byBatch = allWeekends.find((w) => w.batchNumber === query.batchNumber);
    if (byBatch) return byBatch;
  }
  if (query.weekendDate) {
    const exact = allWeekends.find((w) => w.startDate === query.weekendDate);
    if (exact) return exact;
    const ym = query.weekendDate.slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(ym)) {
      const byMonth = allWeekends.find((w) => w.startDate.startsWith(ym));
      if (byMonth) return byMonth;
    }
    const targetName = formatWeekendName(query.weekendDate).toLowerCase();
    const byFmt = allWeekends.find(
      (w) => formatWeekendName(w.startDate).toLowerCase() === targetName
    );
    if (byFmt) return byFmt;
  }
  if (query.label) {
    const normLabel = formatWeekendName(query.label).toLowerCase();
    const rawNorm = normalizeKey(query.label);
    return allWeekends.find((w) => {
      const f1 = formatWeekendName(w.startDate).toLowerCase();
      const f2 = formatWeekendTitleName(w.startDate).toLowerCase();
      return (
        f1 === normLabel ||
        f2 === query.label!.trim().toLowerCase() ||
        normalizeKey(w.title) === rawNorm ||
        normalizeKey(f1) === rawNorm
      );
    });
  }
  return undefined;
}

function matchProfile(
  profiles: CommunityProfile[],
  query: { profileId?: string; displayName?: string }
): CommunityProfile | undefined {
  if (query.profileId) {
    const byId = profiles.find((p) => p.id === query.profileId);
    if (byId) return byId;
  }
  if (query.displayName) {
    const normTarget = normalizeKey(query.displayName);
    if (!normTarget) return undefined;
    const exact = profiles.find(
      (p) =>
        normalizeKey(p.displayName) === normTarget ||
        normalizeKey(formatProfileDirectoryName(p)) === normTarget
    );
    if (exact) return exact;
    return profiles.find((p) => {
      const pNorm = normalizeKey(p.displayName);
      return (
        (pNorm.length >= 5 && normTarget.includes(pNorm)) ||
        (normTarget.length >= 5 && pNorm.includes(normTarget))
      );
    });
  }
  return undefined;
}

export function GlobalTagPopupHost() {
  const popups = useTagPopupStore((s) => s.popups);
  const openTagPopup = useTagPopupStore((s) => s.openTagPopup);
  const closePopupByKey = useTagPopupStore((s) => s.closePopupByKey);

  const { isZET, role, canEdit } = usePermissions();
  const weekends = useCommunioStore((s) => s.weekends);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const ecclesialMandates = useCommunioStore((s) => s.ecclesialMandates);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const deeperWeekends = useCommunioStore((s) => s.deeperWeekends);
  const deeperWeekendParticipants = useCommunioStore((s) => s.deeperWeekendParticipants);
  const libraryDocuments = useCommunioStore((s) => s.libraryDocuments);
  const communityEvents = useCommunioStore((s) => s.communityEvents);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const updateCommunityProfile = useCommunioStore((s) => s.updateCommunityProfile);
  const deleteCommunityProfile = useCommunioStore((s) => s.deleteCommunityProfile);

  const [editingProfile, setEditingProfile] = useState<CommunityProfile | null>(null);

  const allWeekends = useMemo(() => {
    const map = new Map(weekends.map((w) => [w.id, w]));
    for (const sw of SEED_WEEKENDS) {
      if (!map.has(sw.id)) map.set(sw.id, sw);
    }
    return Array.from(map.values());
  }, [weekends]);

  const canEditWeekends = canEdit('weekends');

  const renderPopup = (entry: TagPopupEntry) => {
    const close = () => closePopupByKey(entry.key);

    if (entry.kind === 'weekend') {
      const matched = matchWeekend(allWeekends, entry);
      if (matched) {
        return (
          <WeekendDetailModal
            key={entry.key}
            weekendId={matched.id}
            canEdit={canEditWeekends}
            onClose={close}
          />
        );
      }

      const displayLabel = entry.label
        ? formatWeekendName(entry.label)
        : entry.weekendDate
          ? formatWeekendName(entry.weekendDate)
          : entry.batchNumber
            ? `WWME DOP Batch #${entry.batchNumber}`
            : 'Historical WWME Weekend';

      const targetDateNorm = formatWeekendName(
        entry.weekendDate || entry.label || ''
      ).toLowerCase();
      const classmates = communityProfiles.filter((p) => {
        if (entry.batchNumber !== undefined && p.batchNumber === entry.batchNumber) {
          return true;
        }
        if (p.weekendDate && targetDateNorm) {
          return formatWeekendName(p.weekendDate).toLowerCase() === targetDateNorm;
        }
        return false;
      });

      return (
        <UniversalCardModal
          key={entry.key}
          open={true}
          onOpenChange={(open) => {
            if (!open) close();
          }}
          entityCategory="wwme dop weekend"
          title={displayLabel}
          subtitle={
            entry.weekendDate
              ? `Encounter Date: ${entry.weekendDate}`
              : 'Historical WWME Diocese of Parañaque Batch'
          }
        >
          <div className="space-y-4 text-xs text-[#53565A]">
            <div className="rounded-xl border border-[#00A3AD]/25 bg-[#00A3AD]/[0.04] p-4 space-y-2">
              <p className="font-semibold text-[#00777F] flex items-center gap-1.5">
                <Calendar className="h-4 w-4 shrink-0" />
                Batch Archive Overview
              </p>
              <p className="text-[#53565A]/85 leading-relaxed">
                This batch record is linked from the WWME DOP Community Roster. Individual
                Weekend run-sheet &amp; full historical team archives can be added anytime by
                Pillar 1 (The Weekend) or ZET via Add Past Weekend.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/70 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-[#CB333B]" />
                Encountered Members from this Weekend ({classmates.length})
              </p>
              {classmates.length === 0 ? (
                <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-[#53565A]/65">
                  No additional classmates linked yet in the verified roster.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {classmates.map((cp) => (
                    <EntityTagButton
                      key={cp.id}
                      variant={cp.entityType === 'clergy_religious' ? 'teal' : 'red'}
                      size="sm"
                      showChevron
                      icon={
                        cp.entityType === 'clergy_religious' ? (
                          <Church className="h-3 w-3" />
                        ) : (
                          <Heart className="h-3 w-3" />
                        )
                      }
                      target={{ kind: 'profile', profileId: cp.id }}
                    >
                      {formatProfileDirectoryName(cp)}
                    </EntityTagButton>
                  ))}
                </div>
              )}
            </div>
          </div>
        </UniversalCardModal>
      );
    }

    if (entry.kind === 'profile') {
      const matched = matchProfile(communityProfiles, entry);
      if (matched) {
        const mandates = ecclesialMandates.filter(
          (m) =>
            m.profileId === matched.id ||
            normalizeKey(m.leaderDisplayName) === normalizeKey(matched.displayName)
        );
        return (
          <RosterProfileDetailModal
            key={entry.key}
            open={true}
            onClose={close}
            profile={matched}
            mandates={mandates}
            onEdit={(prof) => setEditingProfile(prof)}
            onOpenDossier={(prof) => openTagPopup({ kind: 'dossier', profileId: prof.id })}
            onDelete={(prof) => deleteCommunityProfile(prof.id)}
          />
        );
      }

      // Fallback profile modal for candidates / external presenters / classmates
      const name = entry.displayName || 'Community Member';
      const normName = normalizeKey(name);
      const presentedMatches = weekendTeams.filter(
        (wt) => normalizeKey(wt.coupleOrPriestName) === normName
      );

      return (
        <UniversalCardModal
          key={entry.key}
          open={true}
          onOpenChange={(open) => {
            if (!open) close();
          }}
          entityCategory="wwme community member"
          title={name}
          subtitle={entry.fallbackSubtitle || 'WWME Community Witness & Directory Entry'}
        >
          <div className="space-y-4 text-xs text-[#53565A]">
            {entry.fallbackParish && (
              <div className="flex items-center gap-2 rounded-xl border border-gray-100 bg-[#FAFAF8] p-3">
                <MapPin className="h-4 w-4 text-[#CB333B]" />
                <span>{entry.fallbackParish}</span>
              </div>
            )}

            {presentedMatches.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/70">
                  Linked Weekend Service
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {presentedMatches.map((wt) => {
                    const wk = allWeekends.find((w) => w.id === wt.weekendId);
                    const wkLabel = wk ? formatWeekendName(wk.startDate) : wt.weekendId;
                    return (
                      <EntityTagButton
                        key={wt.id}
                        variant="teal"
                        size="sm"
                        showChevron
                        target={{ kind: 'weekend', weekendId: wt.weekendId }}
                      >
                        {wkLabel}
                      </EntityTagButton>
                    );
                  })}
                </div>
              </div>
            )}

            {presentedMatches.length === 0 && (
              <p className="rounded-xl border border-dashed border-gray-200 p-4 text-[#53565A]/75">
                Full contact and sacramental directory details can be added when their profile is
                enrolled in the Community Directory.
              </p>
            )}
          </div>
        </UniversalCardModal>
      );
    }

    if (entry.kind === 'dossier') {
      const matched = matchProfile(communityProfiles, {
        profileId: entry.profileId,
        displayName: entry.displayName,
      });

      if (matched) {
        return (
          <ProfileDossierModal
            key={entry.key}
            open={true}
            onClose={close}
            profile={matched}
          />
        );
      }

      // Historical Pioneer / Mandate Dossier without CommunityProfile row
      const targetMandate: EcclesialMandate | undefined = entry.mandateId
        ? ecclesialMandates.find((m) => m.id === entry.mandateId)
        : undefined;
      const leaderName =
        entry.displayName || targetMandate?.leaderDisplayName || 'Servant Leader';
      const normLeader = normalizeKey(leaderName);
      const leaderMandates = ecclesialMandates
        .filter(
          (m) =>
            (entry.mandateId && m.id === entry.mandateId) ||
            normalizeKey(m.leaderDisplayName) === normLeader
        )
        .sort((a, b) => b.startDate.localeCompare(a.startDate));

      return (
        <UniversalCardModal
          key={entry.key}
          open={true}
          onOpenChange={(open) => {
            if (!open) close();
          }}
          entityCategory="ecclesial servant dossier"
          title={leaderName}
          subtitle="Historical Leadership & Ecclesial Mandate Record"
        >
          <div className="space-y-3 text-xs text-[#53565A]">
            {leaderMandates.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-[#53565A]/70">
                No mandate records found for {leaderName}.
              </p>
            ) : (
              leaderMandates.map((m) => {
                const meta = ECCLESIAL_POSITION_META[m.position];
                const active = isMandateCurrentlyActive(m);
                return (
                  <div
                    key={m.id}
                    className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-heading text-sm font-semibold text-[#CB333B]">
                        {meta.icon} {meta.label}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-gray-100 text-[#53565A]'
                        }`}
                      >
                        {active ? 'Active Mandate' : 'Completed Service'}
                      </span>
                    </div>
                    <p className="font-medium text-[#53565A]">
                      {m.termLabel} • {m.zoneName}
                    </p>
                    <p className="text-[11px] text-[#53565A]/75 flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#00A3AD]" />
                      {m.startDate} to {m.endDate ?? 'Present'}
                    </p>
                    {m.historicalNotes && (
                      <blockquote className="border-l-2 border-[#F0B323] pl-3 text-xs italic text-[#53565A]/85">
                        &ldquo;{m.historicalNotes}&rdquo;
                      </blockquote>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </UniversalCardModal>
      );
    }

    if (entry.kind === 'love_circle') {
      const lc: LoveCircle | undefined = entry.loveCircleId
        ? loveCircles.find((c) => c.id === entry.loveCircleId)
        : entry.name
          ? loveCircles.find((c) => normalizeKey(c.name) === normalizeKey(entry.name))
          : undefined;

      const circleName = lc?.name || entry.name || 'Love Circle';
      const members = lc
        ? communityProfiles.filter((p) => p.loveCircleId === lc.id)
        : [];

      return (
        <UniversalCardModal
          key={entry.key}
          open={true}
          onOpenChange={(open) => {
            if (!open) close();
          }}
          entityCategory={lc?.isBabyDialogueJourney ? 'baby dialogue journey' : 'wwme love circle'}
          title={circleName}
          subtitle={
            lc ? `${lc.parishCluster} • ${lc.meetingCadence}` : 'Small Faith & Dialogue Group'
          }
        >
          <div className="space-y-4 text-xs text-[#53565A]">
            {lc && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3 space-y-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/65">
                    Coordinator Couple
                  </p>
                  <EntityTagButton
                    variant="red"
                    size="sm"
                    showChevron
                    icon={<Heart className="h-3 w-3" />}
                    target={{ kind: 'profile', displayName: lc.leaderCouple }}
                  >
                    {lc.leaderCouple}
                  </EntityTagButton>
                </div>
                <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3 space-y-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/65">
                    Current LCDJ Focus
                  </p>
                  <p className="font-semibold text-[#53565A]">{lc.currentLcdjTopic}</p>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/70 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-[#00A3AD]" />
                Circle Members ({members.length || lc?.memberCount || 0})
              </p>
              {members.length === 0 ? (
                <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-[#53565A]/70">
                  {lc
                    ? `${lc.memberCount} couples/priests actively dialoguing in ${lc.name}.`
                    : 'No members tagged to this Love Circle yet.'}
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {members.map((m) => (
                    <EntityTagButton
                      key={m.id}
                      variant={m.entityType === 'clergy_religious' ? 'teal' : 'default'}
                      size="sm"
                      showChevron
                      target={{ kind: 'profile', profileId: m.id }}
                    >
                      {formatProfileDirectoryName(m)}
                    </EntityTagButton>
                  ))}
                </div>
              )}
            </div>
          </div>
        </UniversalCardModal>
      );
    }

    if (entry.kind === 'deeper') {
      const dw: DeeperWeekendRecord | undefined = entry.deeperId
        ? deeperWeekends.find((d) => d.id === entry.deeperId)
        : entry.batchLabel
          ? deeperWeekends.find(
              (d) => normalizeKey(d.batchLabel) === normalizeKey(entry.batchLabel)
            )
          : undefined;

      const batchLabel =
        dw?.batchLabel || entry.batchLabel || 'National Deeper Weekend';
      const participants = dw
        ? deeperWeekendParticipants.filter((p) => p.deeperWeekendId === dw.id)
        : [];
      const profileAlumni = communityProfiles.filter(
        (p) =>
          p.deeperWeekendBatchLabel &&
          normalizeKey(p.deeperWeekendBatchLabel) === normalizeKey(batchLabel)
      );

      return (
        <UniversalCardModal
          key={entry.key}
          open={true}
          onOpenChange={(open) => {
            if (!open) close();
          }}
          entityCategory="national deeper weekend"
          title={batchLabel}
          subtitle={`${dw?.startDate || entry.date || 'Completed'} • ${dw?.venueName || entry.venue || 'National NET Venue'}`}
        >
          <div className="space-y-4 text-xs text-[#53565A]">
            <div className="rounded-xl border border-[#F0B323]/40 bg-[#FFFDF2] p-3.5 space-y-2">
              <p className="font-semibold text-[#7A5800] flex items-center gap-1.5">
                <Award className="h-4 w-4 text-[#CB333B]" />
                National Ecclesial Team (NET) Formators
              </p>
              <div className="flex flex-wrap gap-2">
                {(dw?.presentingCoupleName || entry.presenterName) && (
                  <EntityTagButton
                    variant="red"
                    size="sm"
                    showChevron
                    target={{
                      kind: 'profile',
                      displayName: dw?.presentingCoupleName || entry.presenterName,
                    }}
                  >
                    {dw?.presentingCoupleName || entry.presenterName}
                  </EntityTagButton>
                )}
                {dw?.presentingPriestName && (
                  <EntityTagButton
                    variant="teal"
                    size="sm"
                    showChevron
                    target={{
                      kind: 'profile',
                      displayName: dw.presentingPriestName,
                    }}
                  >
                    {dw.presentingPriestName}
                  </EntityTagButton>
                )}
              </div>
              {dw?.endorsingNetLabel && (
                <p className="text-[11px] text-[#53565A]/80">
                  Endorsed by: <strong>{dw.endorsingNetLabel}</strong>
                </p>
              )}
            </div>

            {(participants.length > 0 || profileAlumni.length > 0) && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/70">
                  Participants &amp; Alumni ({participants.length + profileAlumni.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {participants.map((pt) => (
                    <EntityTagButton
                      key={pt.id}
                      variant={pt.attendanceStatus === 'attended_commissioned' ? 'emerald' : 'gold'}
                      size="sm"
                      showChevron
                      target={{
                        kind: 'profile',
                        profileId: pt.profileId,
                        displayName: pt.participantName,
                        fallbackParish: pt.sponsoringZone,
                      }}
                    >
                      {pt.participantName}
                    </EntityTagButton>
                  ))}
                  {profileAlumni
                    .filter((pa) => !participants.some((pt) => pt.profileId === pa.id))
                    .map((pa) => (
                      <EntityTagButton
                        key={pa.id}
                        variant="emerald"
                        size="sm"
                        showChevron
                        target={{ kind: 'profile', profileId: pa.id }}
                      >
                        {formatProfileDirectoryName(pa)}
                      </EntityTagButton>
                    ))}
                </div>
              </div>
            )}

            {dw?.notes && (
              <p className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3 text-[#53565A]/85">
                {dw.notes}
              </p>
            )}
          </div>
        </UniversalCardModal>
      );
    }

    if (entry.kind === 'document') {
      const doc =
        entry.document ??
        (entry.docId ? libraryDocuments.find((d) => d.id === entry.docId) : undefined) ??
        null;
      return <DocViewerModal key={entry.key} document={doc} onClose={close} />;
    }

    if (entry.kind === 'event') {
      const ev =
        entry.event ??
        (entry.eventId ? communityEvents.find((e) => e.id === entry.eventId) : undefined);
      if (!ev) return null;
      return (
        <UniversalCardModal
          key={entry.key}
          open={true}
          onOpenChange={(open) => {
            if (!open) close();
          }}
          entityCategory={ev.eventType.replace(/_/g, ' ')}
          title={ev.title}
          subtitle={`${ev.venueName} • ${ev.startDatetime}`}
        >
          <div className="space-y-3 text-xs text-[#53565A]">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/65">
                  Schedule
                </p>
                <p className="mt-0.5 font-semibold flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 text-[#CB333B]" />
                  {ev.startDatetime} — {ev.endDatetime}
                </p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/65">
                  Venue &amp; Audience
                </p>
                <p className="mt-0.5 font-semibold">{ev.venueName}</p>
                <p className="text-[11px] text-[#53565A]/75">{ev.targetAudience}</p>
              </div>
            </div>
            {ev.speakerOrFacilitator && (
              <div className="flex items-center gap-2">
                <span className="font-semibold">Facilitator:</span>
                <EntityTagButton
                  variant="teal"
                  size="sm"
                  showChevron
                  target={{ kind: 'profile', displayName: ev.speakerOrFacilitator }}
                >
                  {ev.speakerOrFacilitator}
                </EntityTagButton>
              </div>
            )}
            {ev.description && (
              <p className="rounded-xl border border-gray-100 bg-white p-3 leading-relaxed">
                {ev.description}
              </p>
            )}
            {ev.linkedWeekendId && (
              <div>
                <EntityTagButton
                  variant="red"
                  size="sm"
                  showChevron
                  target={{ kind: 'weekend', weekendId: ev.linkedWeekendId }}
                >
                  Open Linked Weekend Details
                </EntityTagButton>
              </div>
            )}
          </div>
        </UniversalCardModal>
      );
    }

    // kind === 'info'
    return (
      <UniversalCardModal
        key={entry.key}
        open={true}
        onOpenChange={(open) => {
          if (!open) close();
        }}
        entityCategory={entry.category || 'details'}
        title={entry.title}
        subtitle={entry.subtitle}
      >
        <div className="space-y-4 text-xs text-[#53565A]">
          {entry.summary && (
            <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3.5 leading-relaxed text-[#53565A]">
              {entry.summary}
            </div>
          )}

          {entry.facts && entry.facts.length > 0 && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {entry.facts.map((fact) => (
                <div
                  key={`${fact.label}-${fact.value}`}
                  className="rounded-xl border border-gray-100 bg-white p-3 space-y-1"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/65">
                    {fact.label}
                  </p>
                  {fact.target ? (
                    <EntityTagButton
                      variant="teal"
                      size="sm"
                      showChevron
                      target={fact.target}
                    >
                      {fact.value}
                    </EntityTagButton>
                  ) : (
                    <p className="font-semibold text-[#53565A]">{fact.value}</p>
                  )}
                </div>
              ))}
            </div>
          )}

          {entry.notes && (
            <blockquote className="rounded-xl border border-[#F0B323]/35 bg-[#FFFDF7] p-3.5 text-xs italic text-[#53565A]/90">
              {entry.notes}
            </blockquote>
          )}

          {entry.tags && entry.tags.length > 0 && (
            <div className="space-y-1.5 border-t border-gray-100 pt-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/65 flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-[#F0B323]" />
                Related Records
              </p>
              <div className="flex flex-wrap gap-1.5">
                {entry.tags.map((t) => (
                  <EntityTagButton
                    key={t.label}
                    variant={t.variant || 'default'}
                    size="sm"
                    showChevron
                    target={t.target}
                  >
                    {t.label}
                  </EntityTagButton>
                ))}
              </div>
            </div>
          )}
        </div>
      </UniversalCardModal>
    );
  };

  return (
    <>
      {popups.map((entry) => renderPopup(entry))}

      {editingProfile && (
        <ProfileFormDrawer
          open={Boolean(editingProfile)}
          editingProfile={editingProfile}
          loveCircles={loveCircles}
          activeRole={role}
          onClose={() => setEditingProfile(null)}
          onSave={(payload, editingId) => {
            if (editingId && isZET) {
              updateCommunityProfile(editingId, payload);
            } else if (editingId) {
              updateCommunityProfile(editingId, payload);
            }
            setEditingProfile(null);
          }}
        />
      )}
    </>
  );
}
