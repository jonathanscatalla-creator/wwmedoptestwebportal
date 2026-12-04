'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';

export function TeamChangeCoApprovalQueue() {
  const { isZET, role, profile } = usePermissions();
  const canCoApprove = isZET || role === 'pillar_teams';

  const pillarSubmissions = useCommunioStore((s) => s.pillarSubmissions);
  const reviewPillarSubmission = useCommunioStore((s) => s.reviewPillarSubmission);

  const [notesById, setNotesById] = useState<Record<string, string>>({});

  if (!canCoApprove) return null;

  const teamSubmissions = pillarSubmissions.filter((s) => s.module === 'teams');
  const pendingTeamSubs = teamSubmissions.filter((s) => s.status === 'pending');
  const flaggedCount = pendingTeamSubs.filter((s) =>
    s.title.toUpperCase().includes('SET MISMATCH')
  ).length;

  const reviewerLabel = isZET
    ? `${profile.coupleNickname} (ZET Co-Approver)`
    : `${profile.coupleNickname} (Pillar 2: Teams Co-Approver)`;

  return (
    <Card accentStrip={flaggedCount > 0 ? 'red' : 'teal'}>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <ClipboardCheck className="h-5 w-5 text-[#CB333B]" />
              Presenting Team Verifications &amp; Set Mismatch Flags
            </CardTitle>
            <CardDescription>
              <strong>Co-Approvers: ZET &amp; Pillar 2 (Teams).</strong> Review couple/priest Weekend association requests and verify any Set discrepancies against the official archive.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {flaggedCount > 0 && (
              <EntityTagButton
                variant="crimson"
                icon={<AlertTriangle className="h-3.5 w-3.5" />}
                target={{
                  kind: 'info',
                  category: 'set mismatch governance',
                  title: `${flaggedCount} Set Mismatch ${flaggedCount === 1 ? 'Flag' : 'Flags'}`,
                  summary:
                    'Couples or priests submitted a Weekend presentation Set that differs from the current archive and require ZET + Pillar 2 co-approval.',
                }}
              >
                {flaggedCount} Set Mismatch {flaggedCount === 1 ? 'Flag' : 'Flags'}
              </EntityTagButton>
            )}
            <EntityTagButton
              variant={pendingTeamSubs.length > 0 ? 'yellow' : 'emerald'}
              target={{
                kind: 'info',
                category: 'presenting team co-approval queue',
                title: `${pendingTeamSubs.length} Pending Request${pendingTeamSubs.length === 1 ? '' : 's'}`,
                summary:
                  'Both ZET and Pillar 2 (Teams) may verify Presenting Team updates and Weekend associations.',
              }}
            >
              {pendingTeamSubs.length} Pending
            </EntityTagButton>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {pendingTeamSubs.length === 0 ? (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs text-emerald-900">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
            All Presenting Team change requests and Weekend associations are verified!
          </div>
        ) : (
          <div className="space-y-3">
            {pendingTeamSubs.map((sub) => {
              const isMismatch = sub.title.toUpperCase().includes('SET MISMATCH');
              return (
                <div
                  key={sub.id}
                  className={`rounded-2xl border p-4 space-y-2.5 text-xs ${
                    isMismatch
                      ? 'border-red-300 bg-red-50/40'
                      : 'border-gray-200 bg-[#FAFAF8]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isMismatch && (
                          <EntityTagButton
                            variant="crimson"
                            icon={<AlertTriangle className="h-3 w-3" />}
                            target={{
                              kind: 'info',
                              category: 'set mismatch flag',
                              title: sub.title,
                              subtitle: `Submitted by ${sub.submittedByName}`,
                              summary: sub.details,
                            }}
                          >
                            SET MISMATCH
                          </EntityTagButton>
                        )}
                        <p className="font-heading text-sm font-semibold text-[#53565A]">
                          {sub.title}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#53565A]/75">
                        <EntityTagButton
                          variant="slate"
                          showChevron
                          target={{ kind: 'profile', displayName: sub.submittedByName }}
                        >
                          {sub.submittedByName}
                        </EntityTagButton>
                        <span>• {new Date(sub.submittedAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <EntityTagButton
                      variant="yellow"
                      target={{
                        kind: 'info',
                        category: 'co-approval required',
                        title: 'Pending Co-Approval',
                        subtitle: sub.title,
                        summary: sub.details,
                      }}
                    >
                      Pending Co-Approval
                    </EntityTagButton>
                  </div>

                  <p className="rounded-xl border border-gray-200/80 bg-white p-3 text-xs leading-relaxed text-[#53565A]">
                    {sub.details}
                  </p>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                    <Input
                      value={notesById[sub.id] ?? ''}
                      onChange={(e) =>
                        setNotesById((prev) => ({ ...prev, [sub.id]: e.target.value }))
                      }
                      placeholder="Co-approver verification note (optional)..."
                      className="min-h-[38px] flex-1"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="teal"
                        onClick={() =>
                          reviewPillarSubmission(
                            sub.id,
                            'approved',
                            notesById[sub.id] || 'Verified and approved by co-approver.',
                            reviewerLabel
                          )
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          reviewPillarSubmission(
                            sub.id,
                            'rejected',
                            notesById[sub.id] || 'Declined after archive verification.',
                            reviewerLabel
                          )
                        }
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Decline
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
