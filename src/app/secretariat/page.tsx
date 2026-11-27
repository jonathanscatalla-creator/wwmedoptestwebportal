'use client';

import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  CloudUpload,
  Download,
  ExternalLink,
  FolderSync,
  Users,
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
} from '@/components/ui/primitives';
import { useCommunioStore } from '@/store/useCommunioStore';
import { DEMO_BOARD_PROFILES, ROLE_METADATA } from '@/lib/rbac';
import { usePermissions } from '@/hooks/usePermissions';
import { ReadOnlyBadge } from '@/components/auth/PermissionGate';
import { cn, downloadCSV, formatWeekendName } from '@/lib/utils';

export default function SecretariatPage() {
  const { canEdit: checkEdit } = usePermissions();
  const canEdit = checkEdit('secretariat');

  const weekends = useCommunioStore((s) => s.weekends);
  const candidates = useCommunioStore((s) => s.candidates);
  const boardMeetings = useCommunioStore((s) => s.boardMeetings);
  const actionItems = useCommunioStore((s) => s.actionItems);
  const toggleActionItem = useCommunioStore((s) => s.toggleActionItem);
  const addActionItem = useCommunioStore((s) => s.addActionItem);
  const provisionDriveFolder = useCommunioStore((s) => s.provisionDriveFolder);

  const [syncingBatchId, setSyncingBatchId] = useState<string | null>(null);
  const [driveFeedback, setDriveFeedback] = useState<string | null>(null);
  const [presentIds, setPresentIds] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(DEMO_BOARD_PROFILES.map((p) => [p.id, true]))
  );

  // Action item form
  const [newActionDesc, setNewActionDesc] = useState('');
  const [newActionOwner, setNewActionOwner] = useState('Secretariat');

  const activeMeeting = boardMeetings[0];
  const meetingActions = actionItems.filter((a) => a.meetingId === activeMeeting?.id);

  async function handleProvisionDrive(weekendId: string, batchNumber: number) {
    setSyncingBatchId(weekendId);
    setDriveFeedback(null);
    try {
      const res = await fetch('/api/drive/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batchNumber, action: 'provision_folder' }),
      });
      const data = await res.json();
      if (data.success) {
        provisionDriveFolder(weekendId, data.folderPath, data.folderId);
        setDriveFeedback(
          `Synced ${data.folderPath} (${data.syncedFiles.length} files queued: Roster, Nametags CSV, AO2019 Run-Sheet).`
        );
      }
    } finally {
      setSyncingBatchId(null);
    }
  }

  function handleExportBatchRoster(weekendId: string, batchNumber: number) {
    const batchCands = candidates.filter((c) => c.weekendId === weekendId);
    downloadCSV(
      `WWME_Batch_${batchNumber}_Master_Roster.csv`,
      ['Room', 'Husband', 'Wife', 'Nicknames', 'Parish', 'Dietary', 'Mobility', 'Fee Status', 'Paid (PHP)'],
      batchCands.map((c) => [
        c.roomNumber,
        c.husbandName,
        c.wifeName,
        `${c.husbandNickname} & ${c.wifeNickname}`,
        c.homeParish,
        c.dietaryRestrictions,
        c.medicalMobilityNotes,
        c.regFeeStatus,
        c.amountPaid,
      ])
    );
  }

  function handleAddAction(e: React.FormEvent) {
    e.preventDefault();
    if (!activeMeeting || !newActionDesc.trim()) return;
    addActionItem({
      meetingId: activeMeeting.id,
      description: newActionDesc.trim(),
      ownerPillar: newActionOwner,
      dueDate: '2026-12-20',
      completed: false,
    });
    setNewActionDesc('');
  }

  const confirmedCount = Object.values(presentIds).filter(Boolean).length;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium tracking-wide text-[#CB333B] lowercase">
          module 4 • secretariat pillar
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="mt-1 font-heading text-2xl font-medium tracking-tight text-[#53565A] lowercase sm:text-3xl">
            secretariat hub & google drive sync
          </h1>
          <ReadOnlyBadge module="secretariat" />
        </div>
        <p className="text-sm font-light text-[#53565A]/85 sm:font-normal">
          Two-way Google Workspace archive provisioning, Board meeting minutes, attendance, and action-item tracking
        </p>
      </div>

      {/* Google Workspace Drive Sync Section */}
      <Card accentStrip="teal">
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FolderSync className="h-5 w-5 text-[#00A3AD]" />
              Google Workspace Archive Sync (Drive v3 / Sheets v4)
            </CardTitle>
            <CardDescription>
              Auto-provision <code>/DOP_WWME_Drive/Weekends/Batch_[ID]/</code> folders for rosters, run-sheets, and nametag CSVs
            </CardDescription>
          </div>
          <Badge variant="teal">Workspace Ready</Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          {driveFeedback && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
              ✓ {driveFeedback}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {weekends.map((w) => (
              <div
                key={w.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-gray-100 bg-[#FAFAF8] p-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <p className="font-heading text-sm font-semibold text-[#53565A]">
                      {formatWeekendName(w.startDate)}
                    </p>
                    <Badge variant={w.driveFolderPath ? 'emerald' : 'orange'}>
                      {w.driveFolderPath ? 'Provisioned' : 'Not Provisioned'}
                    </Badge>
                  </div>
                  <p className="mt-1 font-mono text-xs text-[#53565A]/80">
                    {w.driveFolderPath ?? `/DOP_WWME_Drive/Weekends/Batch_${w.batchNumber}/ (pending)`}
                  </p>
                  {w.driveFolderId && (
                    <p className="mt-0.5 text-[11px] text-[#53565A]/60">Drive ID: {w.driveFolderId}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={!canEdit || syncingBatchId === w.id}
                    onClick={() => handleProvisionDrive(w.id, w.batchNumber)}
                  >
                    <CloudUpload className="h-3.5 w-3.5" />
                    {syncingBatchId === w.id
                      ? 'Syncing Drive...'
                      : w.driveFolderPath
                      ? 'Re-Sync Archive'
                      : 'Provision Drive Folder'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleExportBatchRoster(w.id, w.batchNumber)}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Roster CSV
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 2-Column Grid: Board Meeting Manager & Pillar Attendance */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Board Meeting & Action Items */}
        {activeMeeting && (
          <Card accentStrip="red">
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-[#CB333B]" />
                    {activeMeeting.title}
                  </CardTitle>
                  <CardDescription>
                    {activeMeeting.venue} • {new Date(activeMeeting.meetingDate).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })}
                  </CardDescription>
                </div>
                {activeMeeting.minutesUrl && (
                  <a
                    href={activeMeeting.minutesUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#CB333B] hover:underline"
                  >
                    Minutes <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Meeting Agenda
                </p>
                <pre className="mt-1.5 whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-700">
                  {activeMeeting.agenda}
                </pre>
              </div>

              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Action Items Linked to Minutes
                </p>
                <div className="space-y-2">
                  {meetingActions.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!canEdit}
                      onClick={() => toggleActionItem(item.id)}
                      className="flex w-full cursor-pointer items-start gap-2.5 rounded-lg border border-slate-100 bg-white p-2.5 text-left hover:bg-slate-50"
                    >
                      {item.completed ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className={cn('text-xs font-medium text-slate-800', item.completed && 'line-through text-slate-400')}>
                          {item.description}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {item.ownerPillar} • Due {item.dueDate}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>

                {canEdit && (
                  <form onSubmit={handleAddAction} className="mt-3 flex gap-2">
                    <Input
                      placeholder="Add board action item..."
                      value={newActionDesc}
                      onChange={(e) => setNewActionDesc(e.target.value)}
                    />
                    <Select
                      value={newActionOwner}
                      onChange={(e) => setNewActionOwner(e.target.value)}
                      className="w-36 shrink-0"
                    >
                      <option value="ZET">ZET</option>
                      <option value="Weekend">Weekend</option>
                      <option value="Continuity">Continuity</option>
                      <option value="Finance">Finance</option>
                      <option value="Secretariat">Secretariat</option>
                      <option value="Safeguarding">Safeguarding</option>
                    </Select>
                    <Button type="submit" size="sm">Add</Button>
                  </form>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Board Attendance & Pillar Roster */}
        <Card accentStrip="yellow">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#F0B323]" />
                Board Attendance & Pillar Roster
              </CardTitle>
              <CardDescription>
                Quorum tracker for {activeMeeting?.title}
              </CardDescription>
            </div>
            <Badge variant="emerald">
              {confirmedCount} / {DEMO_BOARD_PROFILES.length} Present
            </Badge>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100">
            {DEMO_BOARD_PROFILES.map((member) => {
              const isPresent = Boolean(presentIds[member.id]);
              return (
                <div key={member.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {member.coupleNickname}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {ROLE_METADATA[member.role].label} • {member.homeParish}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() =>
                      setPresentIds((prev) => ({ ...prev, [member.id]: !prev[member.id] }))
                    }
                    className={cn(
                      'inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors disabled:cursor-not-allowed',
                      isPresent
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
                    )}
                  >
                    {isPresent ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
                    {isPresent ? 'Present' : 'Excused'}
                  </button>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
