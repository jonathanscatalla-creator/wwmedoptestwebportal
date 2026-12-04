'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import {
  Award,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Eye,
  Heart,
  Plus,
  Sparkles,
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
  StatCard,
  Textarea,
  WwmeWatermark,
} from '@/components/ui/primitives';
import { ParishSelect } from '@/components/ui/ParishSelect';
import { RookieWeekendTrackerCard } from '@/components/teams/RookieWeekendTrackerCard';
import { TeamChangeCoApprovalQueue } from '@/components/teams/TeamChangeCoApprovalQueue';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { DOP_PARISHES } from '@/lib/parishes';
import type { PreTeamStatus, TalkSetWriting } from '@/types/communio';

const STATUS_META: Record<
  PreTeamStatus,
  { label: string; badge: 'slate' | 'yellow' | 'teal' | 'orange' | 'emerald' | 'crimson' }
> = {
  discerned: { label: 'Discerned', badge: 'slate' },
  deeper_scheduled: { label: 'Deeper Scheduled', badge: 'yellow' },
  deeper_completed: { label: 'Deeper Completed', badge: 'teal' },
  writing_set_1: { label: 'Writing Set 1', badge: 'orange' },
  writing_set_2: { label: 'Writing Set 2', badge: 'orange' },
  writing_set_3: { label: 'Writing Set 3', badge: 'orange' },
  active_presenter: { label: 'Active Presenter', badge: 'emerald' },
  on_leave: { label: 'On Leave', badge: 'slate' },
  de_teamed: { label: 'De-Teamed', badge: 'crimson' },
};

const PIPELINE_COLUMNS: PreTeamStatus[] = [
  'discerned',
  'deeper_scheduled',
  'deeper_completed',
  'writing_set_1',
  'writing_set_2',
  'writing_set_3',
  'active_presenter',
];

export default function PillarTeamsPage() {
  const { canEditPillar } = usePermissions();
  const canManage = canEditPillar('pillar_teams');

  const presentingTeamsManifest = useCommunioStore((s) => s.presentingTeamsManifest);
  const addPresentingTeamManifest = useCommunioStore((s) => s.addPresentingTeamManifest);
  const updatePresentingTeamStatus = useCommunioStore((s) => s.updatePresentingTeamStatus);
  const teamWorkshoppingLogs = useCommunioStore((s) => s.teamWorkshoppingLogs);
  const addTeamWorkshoppingLog = useCommunioStore((s) => s.addTeamWorkshoppingLog);
  const toggleWorkshoppingApproval = useCommunioStore((s) => s.toggleWorkshoppingApproval);

  const [activeTab, setActiveTab] = useState<'pipeline' | 'deeper' | 'workshopping' | 'rookie'>('pipeline');
  const [showAddTeam, setShowAddTeam] = useState(false);

  // Add Pre-Team / Presenting Team form state
  const [displayName, setDisplayName] = useState('');
  const [entityType, setEntityType] = useState<'couple' | 'priest'>('couple');
  const [homeParish, setHomeParish] = useState<string>(DOP_PARISHES[0]);
  const [status, setStatus] = useState<PreTeamStatus>('discerned');
  const [deeperDate, setDeeperDate] = useState('');
  const [deeperVenue, setDeeperVenue] = useState('');
  const [workshopperCouple, setWorkshopperCouple] = useState('');
  const [currentSetWriting, setCurrentSetWriting] = useState<TalkSetWriting>('set_1');
  const [rookieDate, setRookieDate] = useState('');
  const [evaluatingAdmin, setEvaluatingAdmin] = useState('');
  const [notes, setNotes] = useState('');

  // Add Workshopping Session form state
  const [logTeamId, setLogTeamId] = useState('');
  const [logDate, setLogDate] = useState('');
  const [logTalkNumber, setLogTalkNumber] = useState('1');
  const [logTalkSet, setLogTalkSet] = useState<'set_1' | 'set_2' | 'set_3'>('set_1');
  const [logWorkshopper, setLogWorkshopper] = useState('');
  const [logFeedback, setLogFeedback] = useState('');

  const activePresenters = presentingTeamsManifest.filter((m) => m.status === 'active_presenter');
  const inWorkshopping = presentingTeamsManifest.filter(
    (m) =>
      m.status === 'writing_set_1' ||
      m.status === 'writing_set_2' ||
      m.status === 'writing_set_3'
  );
  const deeperTracked = presentingTeamsManifest.filter(
    (m) => m.status === 'deeper_scheduled' || m.status === 'deeper_completed' || Boolean(m.deeperWeekendDate)
  );
  const rookieTracked = presentingTeamsManifest.filter(
    (m) => Boolean(m.rookieWeekendDate) || Boolean(m.evaluatingAdminCouple)
  );

  const handleAddTeam = (e: FormEvent) => {
    e.preventDefault();
    if (!canManage || !displayName.trim()) return;
    addPresentingTeamManifest({
      displayName: displayName.trim(),
      entityType,
      homeParish,
      status,
      deeperWeekendDate: deeperDate || undefined,
      deeperWeekendVenue: deeperVenue.trim() || undefined,
      assignedWorkshopperCouple: workshopperCouple.trim() || undefined,
      currentSetWriting,
      talksCompletedCount: 0,
      rookieWeekendDate: rookieDate || undefined,
      evaluatingAdminCouple: evaluatingAdmin.trim() || undefined,
      notes: notes.trim() || undefined,
    });
    setDisplayName('');
    setDeeperDate('');
    setDeeperVenue('');
    setWorkshopperCouple('');
    setRookieDate('');
    setEvaluatingAdmin('');
    setNotes('');
    setShowAddTeam(false);
  };

  const handleAddWorkshoppingLog = (e: FormEvent) => {
    e.preventDefault();
    if (!canManage || !logTeamId || !logDate || !logWorkshopper.trim()) return;
    addTeamWorkshoppingLog({
      teamManifestId: logTeamId,
      sessionDate: logDate,
      talkNumber: Number(logTalkNumber) || 1,
      talkSet: logTalkSet,
      workshopperName: logWorkshopper.trim(),
      feedbackNotes: logFeedback.trim(),
      isApproved: false,
    });
    setLogFeedback('');
    setLogDate('');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-52 w-52" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="teal">
                <Users className="h-3.5 w-3.5" />
                Pillar 2: Weekend Presenting Teams
              </Badge>
              {!canManage && (
                <Badge variant="yellow">
                  <Eye className="h-3.5 w-3.5 text-[#CB333B]" />
                  View-Only Mode: Managed by Pillar 2 (Teams)
                </Badge>
              )}
            </div>
            <h1 className="mt-2 font-heading text-2xl font-semibold text-[#53565A] sm:text-3xl">
              Presenting Teams Formation &amp; Workshopping
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[#53565A]/80">
              Discernment, 2-day Deeper Weekend coordination, talk workshopping &amp; mentoring across Sets 1–3 (AO2019 fidelity), and rookie weekend accompaniment.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/library">
              <Button variant="outline" size="sm">
                <BookOpenCheck className="h-4 w-4 text-[#00A3AD]" />
                AO2019 Outlines
              </Button>
            </Link>
            {canManage && (
              <Button variant="primary" size="sm" onClick={() => setShowAddTeam((v) => !v)}>
                <Plus className="h-4 w-4 text-[#F0B323]" />
                Add Pre-Team / Presenting Team
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Teams in Manifest"
          value={String(presentingTeamsManifest.length)}
          subtext="Discerned couples & clergy"
          accent="teal"
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          label="Active Presenters"
          value={String(activePresenters.length)}
          subtext="Ready for Weekend assignment"
          accent="emerald"
          icon={<Heart className="h-5 w-5" />}
        />
        <StatCard
          label="In Talk Workshopping"
          value={String(inWorkshopping.length)}
          subtext={`${teamWorkshoppingLogs.length} workshopping sessions logged`}
          accent="orange"
          icon={<Sparkles className="h-5 w-5" />}
        />
        <StatCard
          label="Deeper & Rookie Tracked"
          value={`${deeperTracked.length} / ${rookieTracked.length}`}
          subtext="Deeper Weekend / Rookie Weekend"
          accent="yellow"
          icon={<Award className="h-5 w-5" />}
        />
      </div>

      {/* Add Pre-Team / Presenting Team Form */}
      {showAddTeam && canManage && (
        <Card accentStrip="teal">
          <CardHeader>
            <CardTitle>Add Couple or Priest to Presenting Teams Manifest</CardTitle>
            <CardDescription>
              Use WWME couple format (e.g., Juan❤️Maria Dela Cruz) or Priest title (e.g., Fr. Marco Reyes).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddTeam} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Couple / Priest Name *</label>
                <Input
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g., Jay❤️Ana"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Vocation Type</label>
                <Select
                  value={entityType}
                  onChange={(e) => setEntityType(e.target.value as 'couple' | 'priest')}
                >
                  <option value="couple">Presenting Couple</option>
                  <option value="priest">Presenting Priest</option>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Home Parish</label>
                <ParishSelect value={homeParish} onChange={setHomeParish} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Formation Stage</label>
                <Select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as PreTeamStatus)}
                >
                  {(Object.keys(STATUS_META) as PreTeamStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {STATUS_META[s].label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Deeper Weekend Date</label>
                <Input
                  type="date"
                  value={deeperDate}
                  onChange={(e) => setDeeperDate(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Deeper Weekend Venue</label>
                <Input
                  value={deeperVenue}
                  onChange={(e) => setDeeperVenue(e.target.value)}
                  placeholder="e.g., Villa Silvina, Tagaytay"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Assigned Workshopper Couple</label>
                <Input
                  value={workshopperCouple}
                  onChange={(e) => setWorkshopperCouple(e.target.value)}
                  placeholder="e.g., Dado❤️Cory Hipolito"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Current Talk Set Writing</label>
                <Select
                  value={currentSetWriting}
                  onChange={(e) => setCurrentSetWriting(e.target.value as TalkSetWriting)}
                >
                  <option value="none">Not Yet Writing</option>
                  <option value="set_1">Set 1</option>
                  <option value="set_2">Set 2</option>
                  <option value="set_3">Set 3</option>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Rookie Weekend Date</label>
                <Input
                  type="date"
                  value={rookieDate}
                  onChange={(e) => setRookieDate(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#53565A]">Evaluating Admin Couple</label>
                <Input
                  value={evaluatingAdmin}
                  onChange={(e) => setEvaluatingAdmin(e.target.value)}
                  placeholder="e.g., Jonathan❤️Eden Catalla"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-[#53565A]">Discernment / Formation Notes</label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Sponsorship notes, spiritual accompaniment, or talk readiness remarks..."
                />
              </div>
              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button type="button" variant="ghost" onClick={() => setShowAddTeam(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Save to Teams Manifest
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Pillar 2 Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
        {[
          { key: 'pipeline', label: 'Pre-Team Pipeline Kanban' },
          { key: 'deeper', label: 'Deeper Weekend Coordination' },
          { key: 'workshopping', label: 'Workshopping & Mentoring Matrix' },
          { key: 'rookie', label: 'Rookie Weekend Tracking' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key as typeof activeTab)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === t.key
                ? 'bg-[#CB333B] text-white'
                : 'border border-gray-200 bg-white text-[#53565A] hover:bg-gray-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: PRE-TEAM DISCERNMENT PIPELINE KANBAN */}
      {activeTab === 'pipeline' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {PIPELINE_COLUMNS.map((colStatus) => {
            const items = presentingTeamsManifest.filter((m) => m.status === colStatus);
            const meta = STATUS_META[colStatus];
            return (
              <Card key={colStatus} className="flex flex-col">
                <CardHeader className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-sm">{meta.label}</CardTitle>
                    <Badge variant={meta.badge}>{items.length}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 p-3.5">
                  {items.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-[11px] text-[#53565A]/60">
                      No teams in this stage yet
                    </p>
                  ) : (
                    items.map((team) => (
                      <div
                        key={team.id}
                        className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-heading text-sm font-semibold text-[#53565A]">
                              {team.displayName}
                            </p>
                            <p className="text-[11px] text-[#53565A]/70">{team.homeParish}</p>
                          </div>
                          <Badge variant={team.entityType === 'priest' ? 'royal' : 'teal'}>
                            {team.entityType === 'priest' ? 'Priest' : 'Couple'}
                          </Badge>
                        </div>
                        {team.assignedWorkshopperCouple && (
                          <p className="text-[11px] text-[#00777F]">
                            Mentor: <strong>{team.assignedWorkshopperCouple}</strong>
                          </p>
                        )}
                        {canManage && (
                          <Select
                            value={team.status}
                            onChange={(e) =>
                              updatePresentingTeamStatus(team.id, e.target.value as PreTeamStatus)
                            }
                            className="min-h-[34px] py-1 text-xs"
                          >
                            {(Object.keys(STATUS_META) as PreTeamStatus[]).map((s) => (
                              <option key={s} value={s}>
                                Stage: {STATUS_META[s].label}
                              </option>
                            ))}
                          </Select>
                        )}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* TAB 2: DEEPER WEEKEND COORDINATION */}
      {activeTab === 'deeper' && (
        <Card accentStrip="yellow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#CB333B]" />
              Mandatory 2-Day Deeper Weekend Tracker
            </CardTitle>
            <CardDescription>
              Track registration, venue logistics, outlines &amp; mentalities, and hosting for pre-team couples and priests.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {deeperTracked.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-200 p-8 text-center text-xs text-[#53565A]/70">
                No couples or priests scheduled for Deeper Weekend yet. Add a pre-team entry with a Deeper Weekend date to track it here.
              </p>
            ) : (
              deeperTracked.map((team) => (
                <div
                  key={team.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 bg-[#FAFAF8] p-4"
                >
                  <div>
                    <h4 className="font-heading text-sm font-semibold text-[#53565A]">
                      {team.displayName}
                    </h4>
                    <p className="text-xs text-[#53565A]/75">
                      {team.deeperWeekendDate || 'Date TBD'} • {team.deeperWeekendVenue || 'Venue TBD'}
                    </p>
                  </div>
                  <Badge variant={STATUS_META[team.status].badge}>
                    {STATUS_META[team.status].label}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 3: WORKSHOPPING & MENTORING MATRIX */}
      {activeTab === 'workshopping' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {canManage && (
            <Card accentStrip="red" className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Log Workshopping Session</CardTitle>
                <CardDescription>
                  Record talk reviews across Sets 1, 2, and 3 in strict fidelity to the approved AO2019 outline.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddWorkshoppingLog} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#53565A]">Rookie / Writing Team *</label>
                    <Select
                      required
                      value={logTeamId}
                      onChange={(e) => setLogTeamId(e.target.value)}
                    >
                      <option value="">Select team from manifest...</option>
                      {presentingTeamsManifest.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.displayName}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#53565A]">Talk Set</label>
                      <Select
                        value={logTalkSet}
                        onChange={(e) => setLogTalkSet(e.target.value as 'set_1' | 'set_2' | 'set_3')}
                      >
                        <option value="set_1">Set 1</option>
                        <option value="set_2">Set 2</option>
                        <option value="set_3">Set 3</option>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#53565A]">Talk #</label>
                      <Input
                        type="number"
                        min={1}
                        max={20}
                        value={logTalkNumber}
                        onChange={(e) => setLogTalkNumber(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#53565A]">Session Date *</label>
                    <Input
                      type="date"
                      required
                      value={logDate}
                      onChange={(e) => setLogDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#53565A]">Workshopper Couple *</label>
                    <Input
                      required
                      value={logWorkshopper}
                      onChange={(e) => setLogWorkshopper(e.target.value)}
                      placeholder="e.g., Eric❤️Judy Saclamitao"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#53565A]">AO2019 Feedback Notes</label>
                    <Textarea
                      value={logFeedback}
                      onChange={(e) => setLogFeedback(e.target.value)}
                      placeholder="Sharing authenticity, outline fidelity, and dialogue question alignment..."
                    />
                  </div>
                  <Button type="submit" variant="primary" className="w-full">
                    Log Workshopping Session
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          <Card accentStrip="teal" className={canManage ? 'lg:col-span-3' : 'lg:col-span-5'}>
            <CardHeader>
              <CardTitle>Workshopping Session Log ({teamWorkshoppingLogs.length})</CardTitle>
              <CardDescription>
                Track approved talks across Sets 1, 2, and 3 for every presenting couple and priest.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {teamWorkshoppingLogs.length === 0 ? (
                <p className="rounded-xl border border-dashed border-gray-200 p-8 text-center text-xs text-[#53565A]/70">
                  No workshopping sessions logged yet.
                </p>
              ) : (
                teamWorkshoppingLogs.map((log) => {
                  const team = presentingTeamsManifest.find((m) => m.id === log.teamManifestId);
                  return (
                    <div
                      key={log.id}
                      className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-heading text-sm font-semibold text-[#53565A]">
                            {team?.displayName ?? 'Presenting Team'}
                          </span>
                          <Badge variant="teal">
                            {log.talkSet.toUpperCase()} • Talk #{log.talkNumber}
                          </Badge>
                        </div>
                        {canManage ? (
                          <Button
                            size="sm"
                            variant={log.isApproved ? 'emerald' : 'outline'}
                            onClick={() => toggleWorkshoppingApproval(log.id)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {log.isApproved ? 'AO2019 Approved' : 'Mark Approved'}
                          </Button>
                        ) : (
                          <Badge variant={log.isApproved ? 'emerald' : 'yellow'}>
                            {log.isApproved ? 'AO2019 Approved' : 'In Review'}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-[#53565A]/75">
                        {log.sessionDate} • Workshopper: <strong>{log.workshopperName}</strong>
                      </p>
                      {log.feedbackNotes && (
                        <p className="text-xs text-[#53565A]">{log.feedbackNotes}</p>
                      )}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 4: ROOKIE WEEKEND TRACKING */}
      {activeTab === 'rookie' && (
        <Card accentStrip="red">
          <CardHeader>
            <CardTitle>Rookie Presentation Weekends &amp; Observing Admin Couples</CardTitle>
            <CardDescription>
              Schedule rookie presentation weekends, assign observing Admin couples, and log pastoral evaluations.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {rookieTracked.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-200 p-8 text-center text-xs text-[#53565A]/70">
                No rookie presentation weekends scheduled yet. Add a team with a Rookie Weekend Date to track evaluations here.
              </p>
            ) : (
              rookieTracked.map((team) => (
                <div
                  key={team.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 bg-[#FAFAF8] p-4"
                >
                  <div>
                    <h4 className="font-heading text-sm font-semibold text-[#53565A]">
                      {team.displayName}
                    </h4>
                    <p className="text-xs text-[#53565A]/75">
                      Rookie Weekend: <strong>{team.rookieWeekendDate || 'TBD'}</strong> • Evaluating Admin:{' '}
                      <strong>{team.evaluatingAdminCouple || 'Unassigned'}</strong>
                    </p>
                    {team.notes && <p className="mt-1 text-xs text-[#53565A]">{team.notes}</p>}
                  </div>
                  <Badge variant={STATUS_META[team.status].badge}>
                    {STATUS_META[team.status].label}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {/* Co-Approver Queue: ZET & Pillar 2 (Teams) Verification & Set Mismatch Flags */}
      <TeamChangeCoApprovalQueue />

      {/* Rookie Weekend Tracking & Affirmation Engine */}
      <RookieWeekendTrackerCard canManage={canManage} />
    </div>
  );
}
