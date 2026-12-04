'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Crown,
  FileCheck2,
  Mail,
  Plus,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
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
  Select,
  StatCard,
  Textarea,
  WwmeWatermark,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { ParishSelect } from '@/components/ui/ParishSelect';
import { PillarInviteManager } from '@/components/zet/PillarInviteManager';
import { TeamChangeCoApprovalQueue } from '@/components/teams/TeamChangeCoApprovalQueue';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { ROLE_METADATA, getDefaultRouteForRole } from '@/lib/rbac';
import { DOP_PARISHES } from '@/lib/parishes';
import { formatWeekendTitleName } from '@/lib/utils';
import type { ClaimableBoardRole, PillarAssignedModule, PillarSubmissionKind } from '@/types/communio';

const MODULE_LABELS: Record<PillarAssignedModule, string> = {
  weekend: 'Pillar 1: The Weekend',
  teams: 'Pillar 2: Teams',
  community: 'Pillar 3: Community',
  structure: 'Pillar 4: Structure',
};

const KIND_LABELS: Record<PillarSubmissionKind, string> = {
  new_entry: 'New Entry',
  task: 'Task',
  revision: 'Revision',
};

export default function ZetApprovalsPage() {
  const { isZET, canCoApproveTeamsChanges, profile, role } = usePermissions();

  const boardAccountClaims = useCommunioStore((s) => s.boardAccountClaims);
  const submitBoardAccountClaim = useCommunioStore((s) => s.submitBoardAccountClaim);
  const reviewBoardAccountClaim = useCommunioStore((s) => s.reviewBoardAccountClaim);

  const pillarSubmissions = useCommunioStore((s) => s.pillarSubmissions);
  const reviewPillarSubmission = useCommunioStore((s) => s.reviewPillarSubmission);
  const pillarInvitations = useCommunioStore((s) => s.pillarInvitations);

  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const weekends = useCommunioStore((s) => s.weekends);
  const assignedWeekendIdForTeam = useCommunioStore((s) => s.assignedWeekendIdForTeam);
  const setAssignedWeekendIdForTeam = useCommunioStore((s) => s.setAssignedWeekendIdForTeam);

  const [activeTab, setActiveTab] = useState<
    'pillar_invites' | 'board_claims' | 'pillar_submissions' | 'team_assignment'
  >('pillar_invites');
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [showAddClaim, setShowAddClaim] = useState(false);

  // Manual Board/Pillar claim intake (for ZET recording offline requests)
  const [applicantName, setApplicantName] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [applicantParish, setApplicantParish] = useState<string>(DOP_PARISHES[0]);
  const [claimedRole, setClaimedRole] = useState<ClaimableBoardRole>('pillar_weekend');
  const [justification, setJustification] = useState('');

  if (!isZET && canCoApproveTeamsChanges) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <EntityTagButton
              variant="teal"
              target={{
                kind: 'info',
                category: 'zet stewardship',
                title: 'Pillar 2: Teams Co-Approver Queue',
                summary:
                  'ZET and Pillar 2 (Teams) co-approve Presenting Team Weekend associations and profile revisions.',
              }}
            >
              Pillar 2: Teams Co-Approver Queue
            </EntityTagButton>
            <h1 className="mt-1 font-heading text-xl font-semibold text-[#53565A]">
              Presenting Team Verifications &amp; Set Mismatch Flags
            </h1>
            <p className="text-xs text-[#53565A]/75">
              ZET and Pillar 2 (Teams) co-approve Presenting Team Weekend associations and profile updates.
            </p>
          </div>
          <Link href="/teams">
            <Button size="sm" variant="outline">Back to Pillar 2: Teams</Button>
          </Link>
        </div>
        <TeamChangeCoApprovalQueue />
      </div>
    );
  }

  if (!isZET) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <Card accentStrip="red">
          <CardContent className="p-8 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#CB333B]">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h1 className="font-heading text-xl font-semibold text-[#53565A]">
              Zone Ecclesial Team (ZET) Access Required
            </h1>
            <p className="text-sm text-[#53565A]/80">
              Board account verification and Pillar approval queues are reserved for the Zone Ecclesial Team (and Pillar 2: Teams for Presenting Team approvals).
            </p>
            <div className="pt-2">
              <Link href={getDefaultRouteForRole(role)}>
                <Button variant="primary">Return to Our Portal</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const pendingBoardClaims = boardAccountClaims.filter((c) => c.status === 'pending');
  const pendingPillarSubs = pillarSubmissions.filter((s) => s.status === 'pending');
  const pendingMemberRegistrations = communityProfiles.filter(
    (p) => p.approvalStatus === 'pending_review'
  );

  const handleCreateClaim = (e: FormEvent) => {
    e.preventDefault();
    if (!applicantName.trim() || !applicantEmail.trim()) return;
    submitBoardAccountClaim({
      applicantName: applicantName.trim(),
      email: applicantEmail.trim().toLowerCase(),
      homeParish: applicantParish,
      claimedRole,
      justification: justification.trim() || 'Requested Board / Pillar portal access.',
    });
    setApplicantName('');
    setApplicantEmail('');
    setJustification('');
    setShowAddClaim(false);
  };

  const reviewerLabel = profile.coupleNickname;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-52 w-52" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
              <Crown className="h-3.5 w-3.5 text-[#F0B323]" />
              ZET Stewardship &amp; Approvals
            </div>
            <h1 className="mt-2 font-heading text-2xl font-semibold text-[#53565A] sm:text-3xl">
              ZET Approvals &amp; Access Control
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[#53565A]/80">
              Approve or reject new accounts claiming Board/Pillar roles, review Pillar entries, tasks, and revisions before publication, and assign active Weekends to Presenting Teams.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" size="sm" onClick={() => setActiveTab('pillar_invites')}>
              <Mail className="h-4 w-4 text-[#F0B323]" />
              Invite Pillar (Email)
            </Button>
            <Link href="/roster?tab=pending">
              <Button variant="outline" size="sm">
                <Users className="h-4 w-4 text-[#00A3AD]" />
                Member Roster Vetting ({pendingMemberRegistrations.length})
              </Button>
            </Link>
            <Button variant="ghost" size="sm" onClick={() => setShowAddClaim((v) => !v)}>
              <Plus className="h-4 w-4 text-[#CB333B]" />
              Log Board Role Claim
            </Button>
          </div>
        </div>
      </Card>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Pending Board / Pillar Claims"
          value={String(pendingBoardClaims.length)}
          subtext={`${boardAccountClaims.length} total claims logged`}
          accent="red"
          icon={<UserCheck className="h-5 w-5" />}
        />
        <StatCard
          label="Pending Pillar Submissions"
          value={String(pendingPillarSubs.length)}
          subtext="Entries, tasks & revisions awaiting ZET"
          accent="yellow"
          icon={<FileCheck2 className="h-5 w-5" />}
        />
        <StatCard
          label="Pending Member Directory"
          value={String(pendingMemberRegistrations.length)}
          subtext="Couples & clergy awaiting vetting"
          accent="teal"
          icon={<ShieldCheck className="h-5 w-5" />}
        />
        <StatCard
          label="Presenting Team Weekend"
          value={
            formatWeekendTitleName(
              (weekends.find((w) => w.id === assignedWeekendIdForTeam) ?? weekends[0])?.startDate ?? ''
            ) || 'Unassigned'
          }
          subtext="Active Weekend assigned to Presenting Teams"
          accent="orange"
          icon={<ClipboardCheck className="h-5 w-5" />}
        />
      </div>

      {/* Optional Manual Board Role Claim Form */}
      {showAddClaim && (
        <Card accentStrip="yellow">
          <CardHeader>
            <CardTitle>Log Board / Pillar Account Role Claim</CardTitle>
            <CardDescription>
              Record a new account claiming to be a Board or Pillar member so ZET can formally approve or reject it.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateClaim} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Couple / Priest Name</label>
                <Input
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="e.g., Dado❤️Cory Hipolito"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Account Email</label>
                <Input
                  type="email"
                  required
                  value={applicantEmail}
                  onChange={(e) => setApplicantEmail(e.target.value)}
                  placeholder="name@email.com"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Claimed Board / Pillar Role</label>
                <Select
                  value={claimedRole}
                  onChange={(e) => setClaimedRole(e.target.value as ClaimableBoardRole)}
                >
                  <option value="pillar_weekend">Pillar 1: The Weekend</option>
                  <option value="pillar_teams">Pillar 2: Weekend Presenting Teams</option>
                  <option value="pillar_community">Pillar 3: Community</option>
                  <option value="pillar_structure">Pillar 4: Structure</option>
                  <option value="zet_priest">ZET Priest / Spiritual Director</option>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Home Parish</label>
                <ParishSelect value={applicantParish} onChange={setApplicantParish} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-[#53565A]">Appointment / Verification Notes</label>
                <Textarea
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  placeholder="Briefly state appointment date, parish endorsement, or Board transition details..."
                />
              </div>
              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button type="button" variant="ghost" onClick={() => setShowAddClaim(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Add to ZET Verification Queue
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('pillar_invites')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'pillar_invites'
              ? 'bg-[#CB333B] text-white'
              : 'bg-white text-[#53565A] border border-gray-200 hover:bg-gray-50'
          }`}
        >
          <Mail className="h-4 w-4" />
          Pillar Email Invites
          {pillarInvitations.filter((i) => i.status === 'pending').length > 0 && (
            <span className="rounded-full bg-[#F0B323] px-1.5 py-0.5 text-[10px] font-bold text-slate-900">
              {pillarInvitations.filter((i) => i.status === 'pending').length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('board_claims')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'board_claims'
              ? 'bg-[#CB333B] text-white'
              : 'bg-white text-[#53565A] border border-gray-200 hover:bg-gray-50'
          }`}
        >
          <UserCheck className="h-4 w-4" />
          Board / Pillar Account Claims
          {pendingBoardClaims.length > 0 && (
            <span className="rounded-full bg-[#F0B323] px-1.5 py-0.5 text-[10px] font-bold text-slate-900">
              {pendingBoardClaims.length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('pillar_submissions')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'pillar_submissions'
              ? 'bg-[#CB333B] text-white'
              : 'bg-white text-[#53565A] border border-gray-200 hover:bg-gray-50'
          }`}
        >
          <FileCheck2 className="h-4 w-4" />
          Pillar Entries, Tasks &amp; Revisions
          {pendingPillarSubs.length > 0 && (
            <span className="rounded-full bg-[#F0B323] px-1.5 py-0.5 text-[10px] font-bold text-slate-900">
              {pendingPillarSubs.length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('team_assignment')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'team_assignment'
              ? 'bg-[#CB333B] text-white'
              : 'bg-white text-[#53565A] border border-gray-200 hover:bg-gray-50'
          }`}
        >
          <ClipboardCheck className="h-4 w-4" />
          Presenting Team Weekend Assignment
        </button>
      </div>

      {/* TAB 0: PILLAR EMAIL INVITATIONS */}
      {activeTab === 'pillar_invites' && (
        <PillarInviteManager inviterLabel={reviewerLabel} />
      )}

      {/* TAB 1: BOARD / PILLAR ACCOUNT CLAIMS */}
      {activeTab === 'board_claims' && (
        <div className="space-y-4">
          {boardAccountClaims.length === 0 ? (
            <Card className="p-8 text-center">
              <UserCheck className="mx-auto h-10 w-10 text-[#00A3AD]" />
              <p className="mt-3 font-heading text-base font-semibold text-[#53565A]">
                No Pending Board or Pillar Role Claims
              </p>
              <p className="mt-1 text-xs text-[#53565A]/75">
                When a new account requests Board or Pillar privileges (from the Member Portal or manual entry), it will appear here for ZET approval or rejection.
              </p>
            </Card>
          ) : (
            boardAccountClaims.map((claim) => (
              <Card
                key={claim.id}
                accentStrip={
                  claim.status === 'pending'
                    ? 'yellow'
                    : claim.status === 'approved'
                    ? 'teal'
                    : 'red'
                }
              >
                <CardContent className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <EntityTagButton
                          variant="default"
                          size="sm"
                          showChevron
                          target={{
                            kind: 'profile',
                            displayName: claim.applicantName,
                            fallbackParish: claim.homeParish,
                          }}
                        >
                          {claim.applicantName}
                        </EntityTagButton>
                        <EntityTagButton
                          variant="royal"
                          target={{
                            kind: 'info',
                            category: 'claimed board role',
                            title: ROLE_METADATA[claim.claimedRole].label,
                            subtitle: claim.applicantName,
                            summary: ROLE_METADATA[claim.claimedRole].description,
                          }}
                        >
                          {ROLE_METADATA[claim.claimedRole].label}
                        </EntityTagButton>
                        <EntityTagButton
                          variant={
                            claim.status === 'pending'
                              ? 'yellow'
                              : claim.status === 'approved'
                              ? 'emerald'
                              : 'crimson'
                          }
                          icon={
                            claim.status === 'pending' ? (
                              <Clock className="h-3 w-3" />
                            ) : claim.status === 'approved' ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <XCircle className="h-3 w-3" />
                            )
                          }
                          target={{
                            kind: 'info',
                            category: 'board account claim',
                            title: `${claim.applicantName} — ${claim.status.toUpperCase()}`,
                            subtitle: `${claim.email} • ${claim.homeParish}`,
                            summary: claim.justification,
                            facts: claim.reviewedBy
                              ? [
                                  {
                                    label: 'Reviewed By',
                                    value: claim.reviewNotes
                                      ? `${claim.reviewedBy}: "${claim.reviewNotes}"`
                                      : claim.reviewedBy,
                                  },
                                ]
                              : undefined,
                          }}
                        >
                          {claim.status === 'pending'
                            ? 'Pending ZET Approval'
                            : claim.status === 'approved'
                            ? 'Approved'
                            : 'Rejected'}
                        </EntityTagButton>
                      </div>
                      <p className="mt-1 text-xs text-[#53565A]/75">
                        {claim.email} • {claim.homeParish}
                      </p>
                      <p className="mt-2 rounded-lg bg-[#FAFAF8] p-2.5 text-xs text-[#53565A]">
                        {claim.justification}
                      </p>
                    </div>
                  </div>

                  {claim.status === 'pending' ? (
                    <div className="flex flex-col gap-2 border-t border-gray-100 pt-3 sm:flex-row sm:items-center">
                      <Input
                        value={notesById[claim.id] ?? ''}
                        onChange={(e) =>
                          setNotesById((prev) => ({ ...prev, [claim.id]: e.target.value }))
                        }
                        placeholder="Optional ZET review note (e.g., confirmed at monthly Board meeting)..."
                        className="flex-1"
                      />
                      <div className="flex shrink-0 gap-2">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() =>
                            reviewBoardAccountClaim(
                              claim.id,
                              'approved',
                              notesById[claim.id] ?? '',
                              reviewerLabel
                            )
                          }
                        >
                          <CheckCircle2 className="h-4 w-4 text-[#F0B323]" />
                          Approve Role
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() =>
                            reviewBoardAccountClaim(
                              claim.id,
                              'rejected',
                              notesById[claim.id] ?? '',
                              reviewerLabel
                            )
                          }
                        >
                          <XCircle className="h-4 w-4" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="border-t border-gray-100 pt-2 text-[11px] text-[#53565A]/70">
                      Reviewed by <strong>{claim.reviewedBy}</strong>
                      {claim.reviewNotes ? ` — "${claim.reviewNotes}"` : ''}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {/* TAB 2: PILLAR ENTRIES, TASKS & REVISIONS */}
      {activeTab === 'pillar_submissions' && (
        <div className="space-y-4">
          {pillarSubmissions.length === 0 ? (
            <Card className="p-8 text-center">
              <FileCheck2 className="mx-auto h-10 w-10 text-[#00A3AD]" />
              <p className="mt-3 font-heading text-base font-semibold text-[#53565A]">
                No Pillar Submissions Waiting for ZET Approval
              </p>
              <p className="mt-1 text-xs text-[#53565A]/75">
                Any new entry, task, or revision shared by a Pillar in their Pillar Ministry Space will appear here for ZET review.
              </p>
            </Card>
          ) : (
            pillarSubmissions.map((sub) => (
              <Card
                key={sub.id}
                accentStrip={
                  sub.status === 'pending'
                    ? 'yellow'
                    : sub.status === 'approved'
                    ? 'teal'
                    : 'red'
                }
              >
                <CardContent className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <EntityTagButton
                      variant="red"
                      target={{
                        kind: 'info',
                        category: 'pillar module',
                        title: MODULE_LABELS[sub.module],
                        subtitle: `${ROLE_METADATA[sub.pillarRole].label}`,
                        summary: `Submission by ${sub.submittedByName}: ${sub.title}`,
                      }}
                    >
                      {MODULE_LABELS[sub.module]}
                    </EntityTagButton>
                    <EntityTagButton
                      variant="teal"
                      target={{
                        kind: 'info',
                        category: 'submission kind',
                        title: KIND_LABELS[sub.kind],
                        subtitle: sub.title,
                        summary: sub.details,
                      }}
                    >
                      {KIND_LABELS[sub.kind]}
                    </EntityTagButton>
                    <EntityTagButton
                      variant={
                        sub.status === 'pending'
                          ? 'yellow'
                          : sub.status === 'approved'
                          ? 'emerald'
                          : 'crimson'
                      }
                      icon={
                        sub.status === 'pending' ? (
                          <Clock className="h-3 w-3" />
                        ) : sub.status === 'approved' ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <XCircle className="h-3 w-3" />
                        )
                      }
                      target={{
                        kind: 'info',
                        category: 'pillar submission status',
                        title: sub.title,
                        subtitle: `${MODULE_LABELS[sub.module]} • ${sub.submittedByName}`,
                        summary: sub.details,
                        facts: sub.reviewedBy
                          ? [
                              {
                                label: 'ZET Review',
                                value: sub.reviewNotes
                                  ? `${sub.reviewedBy}: "${sub.reviewNotes}"`
                                  : sub.reviewedBy,
                              },
                            ]
                          : undefined,
                      }}
                    >
                      {sub.status === 'pending'
                        ? 'Pending ZET Approval'
                        : sub.status === 'approved'
                        ? 'Approved by ZET'
                        : 'Rejected'}
                    </EntityTagButton>
                  </div>
                  <div>
                    <h3 className="font-heading text-base font-semibold text-[#53565A]">
                      {sub.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#53565A]/70">
                      Submitted by <strong>{sub.submittedByName}</strong> ({ROLE_METADATA[sub.pillarRole].label})
                      {sub.targetRecordLabel ? ` • Target: ${sub.targetRecordLabel}` : ''}
                    </p>
                    <p className="mt-2 rounded-lg bg-[#FAFAF8] p-3 text-xs text-[#53565A] whitespace-pre-line">
                      {sub.details}
                    </p>
                  </div>

                  {sub.status === 'pending' ? (
                    <div className="flex flex-col gap-2 border-t border-gray-100 pt-3 sm:flex-row sm:items-center">
                      <Input
                        value={notesById[sub.id] ?? ''}
                        onChange={(e) =>
                          setNotesById((prev) => ({ ...prev, [sub.id]: e.target.value }))
                        }
                        placeholder="Add ZET approval note or requested revision..."
                        className="flex-1"
                      />
                      <div className="flex shrink-0 gap-2">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() =>
                            reviewPillarSubmission(
                              sub.id,
                              'approved',
                              notesById[sub.id] ?? '',
                              reviewerLabel
                            )
                          }
                        >
                          <CheckCircle2 className="h-4 w-4 text-[#F0B323]" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() =>
                            reviewPillarSubmission(
                              sub.id,
                              'rejected',
                              notesById[sub.id] ?? '',
                              reviewerLabel
                            )
                          }
                        >
                          <XCircle className="h-4 w-4" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="border-t border-gray-100 pt-2 text-[11px] text-[#53565A]/70">
                      Reviewed by <strong>{sub.reviewedBy}</strong>
                      {sub.reviewNotes ? ` — "${sub.reviewNotes}"` : ''}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {/* TAB 3: PRESENTING TEAM WEEKEND ASSIGNMENT */}
      {activeTab === 'team_assignment' && (
        <Card accentStrip="teal">
          <CardHeader>
            <CardTitle>Assign Active Weekend to Presenting Teams</CardTitle>
            <CardDescription>
              Select which WWME DOP Weekend Presenting Teams can inspect and make minor updates to (including participating couple details).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="max-w-md space-y-1.5">
              <label className="text-xs font-semibold text-[#53565A]">Assigned Weekend Batch</label>
              <Select
                value={assignedWeekendIdForTeam}
                onChange={(e) => setAssignedWeekendIdForTeam(e.target.value)}
              >
                {[...weekends]
                  .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''))
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {formatWeekendTitleName(w.startDate)} Weekend — {w.venueName} ({w.status})
                    </option>
                  ))}
              </Select>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#00A3AD]">
              <CheckCircle2 className="h-4 w-4" />
              <span>
                Presenting Team members will only be able to check and update details for this assigned Weekend in the{' '}
                <Link href="/team-portal" className="font-semibold underline">
                  Presenting Team Portal
                </Link>
                .
              </span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
