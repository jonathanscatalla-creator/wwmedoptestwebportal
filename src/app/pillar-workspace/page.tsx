'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  Send,
  ShieldAlert,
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
  Textarea,
  WwmeWatermark,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { ROLE_METADATA, getDefaultRouteForRole } from '@/lib/rbac';
import type { PillarAssignedModule, PillarSubmissionKind } from '@/types/communio';

const MODULE_META: Record<
  PillarAssignedModule,
  { title: string; href: string; description: string }
> = {
  weekend: {
    title: 'Pillar 1: The Weekend',
    href: '/weekend',
    description:
      'Candidate recruitment & inviting, Weekend staging & logistics, rooming, nametags, auxiliary service teams, and Sunday Salubong.',
  },
  teams: {
    title: 'Pillar 2: Weekend Presenting Teams',
    href: '/teams',
    description:
      'Pre-team discernment pipeline, 2-day Deeper Weekend coordination, talk workshopping & mentoring matrix (Sets 1–3), and rookie weekend tracking.',
  },
  community: {
    title: 'Pillar 3: Community (Sunday Night Couples & Priests)',
    href: '/community',
    description:
      'Post-Weekend 4th-Night reunions, Love Circles / Living Cells, 90-day Dialogue Journey, LCDJ enrichments, and major diocesan gatherings.',
  },
  structure: {
    title: 'Pillar 4: Structure ("The Way We Organize Our Love")',
    href: '/structure',
    description:
      'Zone Board governance & potluck table, Financial stewardship & P&L ledgers, Secretariat & Outline Library, and Safe Environment compliance.',
  },
};

const KIND_LABELS: Record<PillarSubmissionKind, string> = {
  new_entry: 'New Entry',
  task: 'New Task',
  revision: 'Revision to Existing Record',
};

export default function PillarWorkspacePage() {
  const { isPillar, isZET, assignedPillarModule, profile, role } = usePermissions();

  const pillarSubmissions = useCommunioStore((s) => s.pillarSubmissions);
  const submitPillarProposal = useCommunioStore((s) => s.submitPillarProposal);

  const effectiveModule: PillarAssignedModule = assignedPillarModule ?? 'weekend';
  const [selectedModule, setSelectedModule] = useState<PillarAssignedModule>(effectiveModule);
  const [kind, setKind] = useState<PillarSubmissionKind>('new_entry');
  const [title, setTitle] = useState('');
  const [targetRecordLabel, setTargetRecordLabel] = useState('');
  const [details, setDetails] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState(false);

  if (!isPillar && !isZET) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <Card accentStrip="red">
          <CardContent className="p-8 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#CB333B]">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h1 className="font-heading text-xl font-semibold text-[#53565A]">
              Pillar Workspace Restricted to Board Pillars
            </h1>
            <p className="text-sm text-[#53565A]/80">
              This workspace is for assigned WWME DOP Pillar Couples and the Zone Ecclesial Team.
            </p>
            <div className="pt-2">
              <Link href={getDefaultRouteForRole(role)}>
                <Button variant="primary">Go to Our Portal</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const activeModuleKey: PillarAssignedModule = isZET ? selectedModule : effectiveModule;
  const moduleInfo = MODULE_META[activeModuleKey];

  const mySubmissions = isZET
    ? pillarSubmissions
    : pillarSubmissions.filter((s) => s.module === effectiveModule || s.pillarRole === role);

  const pendingCount = mySubmissions.filter((s) => s.status === 'pending').length;
  const approvedCount = mySubmissions.filter((s) => s.status === 'approved').length;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !details.trim()) return;
    submitPillarProposal({
      module: activeModuleKey,
      pillarRole: role,
      submittedByName: profile.coupleNickname,
      kind,
      title: title.trim(),
      details: details.trim(),
      targetRecordLabel: targetRecordLabel.trim() || undefined,
    });
    setTitle('');
    setTargetRecordLabel('');
    setDetails('');
    setSubmittedNotice(true);
    setTimeout(() => setSubmittedNotice(false), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-52 w-52" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <EntityTagButton
              variant="yellow"
              icon={<ClipboardList className="h-3.5 w-3.5 text-[#CB333B]" />}
              target={{
                kind: 'info',
                category: 'pillar admin desk',
                title: ROLE_METADATA[role].label,
                subtitle: moduleInfo.title,
                summary: moduleInfo.description,
              }}
            >
              {ROLE_METADATA[role].label} • Pillar Admin Desk
            </EntityTagButton>
            <h1 className="mt-2 font-heading text-2xl font-semibold text-[#53565A] sm:text-3xl">
              {moduleInfo.title}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[#53565A]/80">
              {moduleInfo.description} All new entries, tasks, and revisions submitted by Pillars are routed to the Zone Ecclesial Team (ZET) for approval.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={moduleInfo.href}>
              <Button variant="primary">
                Open Assigned Module <ArrowRight className="h-4 w-4 text-[#F0B323]" />
              </Button>
            </Link>
            {isZET && (
              <Link href="/zet-approvals">
                <Button variant="outline">Review ZET Queue</Button>
              </Link>
            )}
          </div>
        </div>
      </Card>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Left: Submit New Entry / Task / Revision for ZET Approval */}
        <Card accentStrip="red" className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FilePlus2 className="h-4 w-4 text-[#CB333B]" />
              Submit for ZET Approval
            </CardTitle>
            <CardDescription>
              Propose a new entry, task, or revision in your assigned module. ZET will review and approve or request changes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {submittedNotice && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Submitted to ZET! Your proposal is now in the ZET Approval Queue.
                </div>
              )}

              {isZET && (
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#53565A]">Target Pillar Module</label>
                  <Select
                    value={selectedModule}
                    onChange={(e) => setSelectedModule(e.target.value as PillarAssignedModule)}
                  >
                    <option value="weekend">Pillar 1: The Weekend</option>
                    <option value="teams">Pillar 2: Teams</option>
                    <option value="community">Pillar 3: Community</option>
                    <option value="structure">Pillar 4: Structure</option>
                  </Select>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Submission Type</label>
                <Select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as PillarSubmissionKind)}
                >
                  <option value="new_entry">New Entry</option>
                  <option value="task">New Task</option>
                  <option value="revision">Revision to Existing Record</option>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Title / Summary</label>
                <Input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Add Saturday dinner caterer invoice for Feb '27 Weekend"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">
                  Affected Record / Weekend (Optional)
                </label>
                <Input
                  value={targetRecordLabel}
                  onChange={(e) => setTargetRecordLabel(e.target.value)}
                  placeholder="e.g., WWME DOP Feb '27 Weekend"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Full Details &amp; Rationale</label>
                <Textarea
                  required
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Provide all details needed for ZET to review and approve this entry, task, or revision..."
                />
              </div>

              <Button type="submit" variant="primary" className="w-full">
                <Send className="h-4 w-4 text-[#F0B323]" />
                Submit to ZET for Approval
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right: Pillar Submission Tracker */}
        <Card accentStrip="teal" className="lg:col-span-3">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>ZET Approval Tracker</CardTitle>
                <CardDescription>
                  Live status of entries, tasks, and revisions submitted for ZET review.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <EntityTagButton
                  variant="yellow"
                  target={{
                    kind: 'info',
                    category: 'approval queue',
                    title: `${pendingCount} Pending Proposals`,
                    subtitle: moduleInfo.title,
                    summary: 'Awaiting Zone Ecclesial Team (ZET) review and approval.',
                  }}
                >
                  {pendingCount} Pending
                </EntityTagButton>
                <EntityTagButton
                  variant="emerald"
                  target={{
                    kind: 'info',
                    category: 'approval queue',
                    title: `${approvedCount} Approved Proposals`,
                    subtitle: moduleInfo.title,
                    summary: 'Proposals approved by ZET and synced to the portal.',
                  }}
                >
                  {approvedCount} Approved
                </EntityTagButton>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {mySubmissions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 p-8 text-center">
                <Clock className="mx-auto h-8 w-8 text-[#53565A]/40" />
                <p className="mt-2 text-sm font-semibold text-[#53565A]">No submissions yet</p>
                <p className="mt-1 text-xs text-[#53565A]/70">
                  Use the form on the left whenever you propose a new entry, task, or revision in {moduleInfo.title}.
                </p>
              </div>
            ) : (
              mySubmissions.map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <EntityTagButton
                        variant="teal"
                        target={{
                          kind: 'info',
                          category: 'pillar proposal',
                          title: sub.title,
                          subtitle: KIND_LABELS[sub.kind],
                          summary: sub.details,
                          facts: [
                            { label: 'Submitted By', value: sub.submittedByName },
                            { label: 'Module', value: MODULE_META[sub.module].title },
                          ],
                        }}
                      >
                        {KIND_LABELS[sub.kind]}
                      </EntityTagButton>
                      {sub.targetRecordLabel && (
                        <EntityTagButton
                          variant="slate"
                          showChevron
                          target={{ kind: 'weekend', label: sub.targetRecordLabel }}
                        >
                          {sub.targetRecordLabel}
                        </EntityTagButton>
                      )}
                    </div>
                    {sub.status === 'pending' && (
                      <EntityTagButton
                        variant="yellow"
                        icon={<Clock className="h-3 w-3" />}
                        target={{
                          kind: 'info',
                          category: 'proposal status',
                          title: 'Pending ZET Approval',
                          subtitle: sub.title,
                          summary: `Submitted by ${sub.submittedByName}.`,
                        }}
                      >
                        Pending ZET Approval
                      </EntityTagButton>
                    )}
                    {sub.status === 'approved' && (
                      <EntityTagButton
                        variant="emerald"
                        icon={<CheckCircle2 className="h-3 w-3" />}
                        target={{
                          kind: 'info',
                          category: 'proposal status',
                          title: 'Approved by ZET',
                          subtitle: sub.title,
                          summary: sub.reviewedBy
                            ? `Approved by ${sub.reviewedBy}${sub.reviewNotes ? `: ${sub.reviewNotes}` : ''}`
                            : 'Approved for portal publication.',
                        }}
                      >
                        Approved by ZET
                      </EntityTagButton>
                    )}
                    {sub.status === 'rejected' && (
                      <EntityTagButton
                        variant="crimson"
                        icon={<XCircle className="h-3 w-3" />}
                        target={{
                          kind: 'info',
                          category: 'proposal status',
                          title: 'Needs Revision',
                          subtitle: sub.title,
                          summary: sub.reviewNotes || 'ZET requested revisions before approval.',
                        }}
                      >
                        Needs Revision
                      </EntityTagButton>
                    )}
                  </div>
                  <h4 className="font-heading text-sm font-semibold text-[#53565A]">{sub.title}</h4>
                  <p className="text-xs text-[#53565A]/80 whitespace-pre-line">{sub.details}</p>
                  {sub.reviewedBy && (
                    <p className="border-t border-gray-200/70 pt-2 text-[11px] text-[#53565A]/70">
                      ZET Review by <strong>{sub.reviewedBy}</strong>
                      {sub.reviewNotes ? `: "${sub.reviewNotes}"` : ''}
                    </p>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
