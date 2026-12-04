'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardCheck } from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';

export default function PreTeamFormationGatekeeperPage() {
  const { isZET, role } = usePermissions();
  const canManage = isZET || role === 'pillar_teams';

  const deeperWeekends = useCommunioStore((s) => s.deeperWeekends);
  const deeperWeekendParticipants = useCommunioStore((s) => s.deeperWeekendParticipants);
  const updateDeeperParticipantChecklist = useCommunioStore(
    (s) => s.updateDeeperParticipantChecklist
  );
  const commissionDeeperParticipant = useCommunioStore((s) => s.commissionDeeperParticipant);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link href="/teams">
            <Button size="sm" variant="ghost">
              <ArrowLeft className="h-4 w-4" />
              Pillar 2: Teams
            </Button>
          </Link>
          <div>
            <h1 className="font-heading text-xl font-semibold text-[#53565A]">
              Pre-Team Formation Gatekeeper (Kick-Offs 1 &amp; 2 ➔ NET Endorsement)
            </h1>
            <p className="text-xs text-[#53565A]/75">
              Validate all 4 formation prerequisites before endorsing discerned couples and priests to a National Deeper Weekend.
            </p>
          </div>
        </div>
        <Link href="/teams/deeper">
          <Button size="sm" variant="primary">
            Open National Deeper Hub
            <ArrowRight className="h-4 w-4 text-[#F0B323]" />
          </Button>
        </Link>
      </div>

      <Card accentStrip="teal">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardCheck className="h-5 w-5 text-[#00A3AD]" />
            Active Pre-Team Endorsement Checklist ({deeperWeekendParticipants.length})
          </CardTitle>
          <CardDescription>
            The endorsement &amp; commissioning action activates only when all four prerequisites are checked.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {deeperWeekendParticipants.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-6 text-center text-xs text-[#53565A]/75 space-y-2">
              <p>No candidates are attached to a National Deeper Weekend yet.</p>
              <Link href="/teams/deeper">
                <Button size="sm" variant="teal">
                  Go to National Deeper Hub to Attach Candidates
                </Button>
              </Link>
            </div>
          ) : (
            deeperWeekendParticipants.map((p) => {
              const dw = deeperWeekends.find((w) => w.id === p.deeperWeekendId);
              const allReady =
                p.discernmentVerified &&
                p.kickoff1Attended &&
                p.kickoff2Attended &&
                p.endorsedByZet;
              const done = p.attendanceStatus === 'attended_commissioned';

              return (
                <div
                  key={p.id}
                  className="rounded-2xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <EntityTagButton
                        variant="default"
                        size="sm"
                        showChevron
                        target={{
                          kind: 'profile',
                          profileId: p.profileId,
                          displayName: p.participantName,
                        }}
                      >
                        {p.participantName}
                      </EntityTagButton>
                      <EntityTagButton
                        variant="teal"
                        showChevron
                        target={{
                          kind: 'deeper',
                          deeperId: p.deeperWeekendId,
                          batchLabel: dw?.batchLabel ?? 'National Deeper',
                        }}
                      >
                        {dw?.batchLabel ?? 'National Deeper'}
                      </EntityTagButton>
                    </div>
                    <EntityTagButton
                      variant={done ? 'emerald' : allReady ? 'teal' : 'yellow'}
                      target={{
                        kind: 'info',
                        category: 'pre-team endorsement',
                        title: done
                          ? 'Commissioned • Set 1 Unlocked'
                          : allReady
                          ? 'Ready for NET Deeper'
                          : 'Prerequisites Pending',
                        subtitle: `${p.participantName} • ${dw?.batchLabel ?? 'National Deeper'}`,
                        summary:
                          'Requires ZET discernment interview, Kick-Off 1, Kick-Off 2, and ZET formal endorsement.',
                      }}
                    >
                      {done
                        ? 'Commissioned • Set 1 Unlocked'
                        : allReady
                        ? 'Ready for NET Deeper'
                        : 'Prerequisites Pending'}
                    </EntityTagButton>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-xl border border-gray-200 bg-white p-3">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!canManage || done}
                        checked={p.discernmentVerified}
                        onChange={(e) =>
                          updateDeeperParticipantChecklist(p.id, {
                            discernmentVerified: e.target.checked,
                          })
                        }
                      />
                      Discernment Interview Completed by ZET
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!canManage || done}
                        checked={p.kickoff1Attended}
                        onChange={(e) =>
                          updateDeeperParticipantChecklist(p.id, {
                            kickoff1Attended: e.target.checked,
                          })
                        }
                      />
                      Kick-Off Meeting 1: Introduction to Team Life
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!canManage || done}
                        checked={p.kickoff2Attended}
                        onChange={(e) =>
                          updateDeeperParticipantChecklist(p.id, {
                            kickoff2Attended: e.target.checked,
                          })
                        }
                      />
                      Kick-Off Meeting 2: Lifestyle &amp; Availability Check
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!canManage || done}
                        checked={p.endorsedByZet}
                        onChange={(e) =>
                          updateDeeperParticipantChecklist(p.id, {
                            endorsedByZet: e.target.checked,
                          })
                        }
                      />
                      Zone Ecclesial Team (ZET) Formal Endorsement
                    </label>
                  </div>

                  {canManage && !done && (
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        variant="primary"
                        disabled={!allReady}
                        onClick={() => commissionDeeperParticipant(p.id)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#F0B323]" />
                        Endorse &amp; Mark Deeper Commissioned
                      </Button>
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
