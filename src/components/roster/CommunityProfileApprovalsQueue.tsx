'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Mail,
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

export function CommunityProfileApprovalsQueue() {
  const { isZET, role, profile } = usePermissions();
  const isContinuityPillar = role === 'pillar_community';
  const canViewQueue = isZET || isContinuityPillar;

  const pillarSubmissions = useCommunioStore((s) => s.pillarSubmissions);
  const reviewPillarSubmission = useCommunioStore((s) => s.reviewPillarSubmission);

  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (!canViewQueue) return null;

  const pendingProfileSubs = pillarSubmissions.filter(
    (s) => s.module === 'community' && s.status === 'pending'
  );

  if (pendingProfileSubs.length === 0 && !statusMessage) {
    return null;
  }

  const reviewerLabel = isContinuityPillar
    ? `${profile.coupleNickname} (Continuity Pillar — Pillar 3: Community)`
    : `${profile.coupleNickname} (ZET Approver)`;

  return (
    <Card accentStrip="teal">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <ClipboardCheck className="h-5 w-5 text-[#00A3AD]" />
              Profile Change Approvals (Continuity Pillar &amp; ZET)
            </CardTitle>
            <CardDescription>
              ZET roster edits require <strong>Continuity Pillar (Pillar 3: Community)</strong> approval. Non-Board couple &amp; priest profile updates are reviewed and applied live here.
            </CardDescription>
          </div>
          <EntityTagButton
            variant={pendingProfileSubs.length > 0 ? 'yellow' : 'emerald'}
            target={{
              kind: 'info',
              category: 'community stewardship',
              title: `${pendingProfileSubs.length} Pending Profile Requests`,
              summary:
                'Profile change requests are reviewed by Pillar 3 (Continuity) or ZET before applying live to the Master Directory.',
            }}
          >
            {pendingProfileSubs.length} Pending
          </EntityTagButton>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {statusMessage && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>{statusMessage}</span>
          </div>
        )}

        {pendingProfileSubs.length === 0 ? (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs text-emerald-900">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
            All profile change requests have been reviewed!
          </div>
        ) : (
          <div className="space-y-3">
            {pendingProfileSubs.map((sub) => {
              const requiresContinuityOnly = sub.approverRole === 'pillar_community';
              const canCurrentUserApprove = requiresContinuityOnly
                ? isContinuityPillar
                : isContinuityPillar || isZET;

              return (
                <div
                  key={sub.id}
                  className="rounded-2xl border border-slate-200 bg-[#FAFAF8] p-4 space-y-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <EntityTagButton
                          variant={requiresContinuityOnly ? 'teal' : 'yellow'}
                          target={{
                            kind: 'profile',
                            profileId: sub.targetProfileId,
                            displayName: sub.targetRecordLabel || sub.submittedByName,
                          }}
                        >
                          {requiresContinuityOnly
                            ? 'ZET Edit → Continuity Pillar Approver'
                            : 'Member Profile Update'}
                        </EntityTagButton>
                        <p className="font-heading text-sm font-semibold text-[#53565A]">
                          {sub.title}
                        </p>
                      </div>
                      <p className="text-[11px] text-[#53565A]/75">
                        Submitted by <strong>{sub.submittedByName}</strong> •{' '}
                        {new Date(sub.submittedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <EntityTagButton
                      variant="yellow"
                      icon={<Clock className="h-3 w-3" />}
                      target={{
                        kind: 'info',
                        category: 'pending approval',
                        title: sub.title,
                        subtitle: `Submitted by ${sub.submittedByName}`,
                        summary: sub.details,
                        tags: sub.targetProfileId
                          ? [
                              {
                                label: 'Open Member Profile',
                                variant: 'teal',
                                target: { kind: 'profile', profileId: sub.targetProfileId },
                              },
                            ]
                          : [],
                      }}
                    >
                      Pending Approval
                    </EntityTagButton>
                  </div>

                  <p className="rounded-xl border border-gray-200/80 bg-white p-3 text-xs leading-relaxed text-[#53565A]">
                    {sub.details}
                  </p>

                  {sub.requesterEmail && (
                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#007a82]">
                      <Mail className="h-3.5 w-3.5" />
                      Email notification target once approved &amp; live:{' '}
                      <strong>{sub.requesterEmail}</strong>
                    </p>
                  )}

                  {canCurrentUserApprove ? (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                      <Input
                        value={notesById[sub.id] ?? ''}
                        onChange={(e) =>
                          setNotesById((prev) => ({ ...prev, [sub.id]: e.target.value }))
                        }
                        placeholder="Approval / verification note (optional)..."
                        className="min-h-[38px] flex-1"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant="teal"
                          onClick={() => {
                            reviewPillarSubmission(
                              sub.id,
                              'approved',
                              notesById[sub.id] ||
                                'Approved and applied live to the WWME DOP Community Roster.',
                              reviewerLabel
                            );
                            setStatusMessage(
                              sub.requesterEmail
                                ? `Approved & applied live! Email confirmation queued for ${sub.requesterEmail}.`
                                : `Approved & applied live for ${sub.targetRecordLabel || sub.submittedByName}.`
                            );
                            setTimeout(() => setStatusMessage(null), 6000);
                          }}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve &amp; Apply Live
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            reviewPillarSubmission(
                              sub.id,
                              'rejected',
                              notesById[sub.id] || 'Declined after roster verification.',
                              reviewerLabel
                            );
                          }}
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Decline
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] font-medium text-amber-950">
                      ⏳ Awaiting <strong>Continuity Pillar (Pillar 3: Community)</strong> approval. ZET edits cannot be self-approved.
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
