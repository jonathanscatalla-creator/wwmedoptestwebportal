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
  Badge,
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
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { ROLE_METADATA, getDefaultRouteForRole } from '@/lib/rbac';
import type { PillarAssignedModule, PillarSubmissionKind } from '@/types/communio';

const MODULE_META: Record<
  PillarAssignedModule,
  { title: string; href: string; description: string }
> = {
  weekend: {
    title: 'Weekend Logistics & Pre-Weekend',
    href: '/weekend',
    description:
      'Manage Candidate Couples, Presenting Team Rosters, Bell Ringer schedules, Rooming lists, and 24-Hour Prayer Vigil.',
  },
  continuity: {
    title: 'Continuity, Love Circles & Community',
    href: '/continuity',
    description:
      'Manage Post-Weekend cohorts, Love Circles/Spirals, LCDJ enrichments, and Presenting Team Discernment.',
  },
  finance: {
    title: 'Finance & Stewardship',
    href: '/finance',
    description:
      'Manage Weekend Stewardship ledgers, Love Offerings, and diocesan financial reports.',
  },
  secretariat: {
    title: 'Secretariat, Calendar & Drive Archive',
    href: '/secretariat',
    description:
      'Manage Board Calendar, Meeting Minutes, Action Items, Attendance, and Google Drive synchronization.',
  },
  safeguarding: {
    title: 'Safeguarding & Safe Environment',
    href: '/safeguarding',
    description:
      'Manage Venue Safe-Environment Checklists and Confidential Safeguarding Care Vault entries.',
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
                <Button variant="primary">Go to My Portal</Button>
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
      <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-52 w-52" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge variant="yellow">
              <ClipboardList className="h-3.5 w-3.5 text-[#CB333B]" />
              {ROLE_METADATA[role].label} • Pillar Admin Desk
            </Badge>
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
      </div>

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
                    <option value="weekend">Weekend Logistics</option>
                    <option value="continuity">Continuity &amp; Love Circles</option>
                    <option value="finance">Finance &amp; Stewardship</option>
                    <option value="secretariat">Secretariat &amp; Scheduler</option>
                    <option value="safeguarding">Safeguarding &amp; Safe Environment</option>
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
                <Badge variant="yellow">{pendingCount} Pending</Badge>
                <Badge variant="emerald">{approvedCount} Approved</Badge>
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
                      <Badge variant="teal">{KIND_LABELS[sub.kind]}</Badge>
                      {sub.targetRecordLabel && (
                        <Badge variant="slate">{sub.targetRecordLabel}</Badge>
                      )}
                    </div>
                    {sub.status === 'pending' && (
                      <Badge variant="yellow">
                        <Clock className="h-3 w-3" /> Pending ZET Approval
                      </Badge>
                    )}
                    {sub.status === 'approved' && (
                      <Badge variant="emerald">
                        <CheckCircle2 className="h-3 w-3" /> Approved by ZET
                      </Badge>
                    )}
                    {sub.status === 'rejected' && (
                      <Badge variant="crimson">
                        <XCircle className="h-3 w-3" /> Needs Revision
                      </Badge>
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
