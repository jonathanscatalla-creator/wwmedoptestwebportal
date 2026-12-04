'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Building2,
  Download,
  FileText,
  Plus,
  ShieldCheck,
  Sparkles,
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
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import type { SatelliteUnitStatus } from '@/types/communio';

const SAT_STATUS_META: Record<
  SatelliteUnitStatus,
  { label: string; badge: 'yellow' | 'teal' | 'emerald' }
> = {
  incubating: { label: 'Incubating', badge: 'yellow' },
  active_satellite: { label: 'Active Satellite', badge: 'teal' },
  chartered_zone: { label: 'Chartered Zone', badge: 'emerald' },
};

export function GovernanceSatellitesAndReportCard({ canManage }: { canManage: boolean }) {
  const ecclesialMandates = useCommunioStore((s) => s.ecclesialMandates);
  const satelliteUnits = useCommunioStore((s) => s.satelliteUnits);
  const addSatelliteUnit = useCommunioStore((s) => s.addSatelliteUnit);
  const updateSatelliteUnitStatus = useCommunioStore((s) => s.updateSatelliteUnitStatus);
  const weekends = useCommunioStore((s) => s.weekends);
  const rookieWeekendRecords = useCommunioStore((s) => s.rookieWeekendRecords);
  const postWeekendBridging = useCommunioStore((s) => s.postWeekendBridging);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const ledgerEntries = useCommunioStore((s) => s.ledgerEntries);
  const safeguardingAudits = useCommunioStore((s) => s.safeguardingAudits);

  const [showAddSat, setShowAddSat] = useState(false);
  const [unitName, setUnitName] = useState('');
  const [coordinatingCoupleName, setCoordinatingCoupleName] = useState('');
  const [coordinatingPriestName, setCoordinatingPriestName] = useState('Fr. Edgar Moron');
  const [notes, setNotes] = useState('');
  const [reportPreview, setReportPreview] = useState<string | null>(null);
  const [nowTs] = useState(() => Date.now());

  // 90-Day Mandate Expiration Watcher (3-year canonical term)
  const expiringMandates = useMemo(() => {
    return ecclesialMandates
      .filter((m) => !m.isInMemoriam && (m.endDate || m.startDate))
      .map((m) => {
        const endTs = m.endDate
          ? new Date(m.endDate).getTime()
          : new Date(m.startDate).getTime() + 3 * 365.25 * 24 * 60 * 60 * 1000;
        const daysLeft = Math.ceil((endTs - nowTs) / (1000 * 60 * 60 * 24));
        return { mandate: m, daysLeft, endTs };
      })
      .filter((item) => !Number.isNaN(item.endTs) && item.daysLeft >= -30 && item.daysLeft <= 90)
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [ecclesialMandates, nowTs]);

  const handleAddSatellite = (e: FormEvent) => {
    e.preventDefault();
    if (!unitName.trim() || !coordinatingCoupleName.trim()) return;
    addSatelliteUnit({
      unitName: unitName.trim(),
      motherZone: 'Diocese of Parañaque',
      coordinatingCoupleName: coordinatingCoupleName.trim(),
      coordinatingPriestName: coordinatingPriestName.trim() || undefined,
      status: 'incubating',
      candidateYieldCount: 0,
      activeTeamsCount: 1,
      notes: notes.trim() || undefined,
    });
    setUnitName('');
    setCoordinatingCoupleName('');
    setNotes('');
    setShowAddSat(false);
  };

  const generateBiannualNationalReport = () => {
    const today = new Date().toISOString().slice(0, 10);
    const completedWeekends = weekends.filter((w) => w.status === 'completed').length;
    const upcomingWeekends = weekends.filter((w) => w.status !== 'completed').length;
    const totalAnonymousOffering = weekends.reduce(
      (sum, w) => sum + (w.anonymousOfferingCollected ?? 0),
      0
    );
    const netBalance = ledgerEntries.reduce(
      (sum, e) => sum + (e.entryType === 'income' ? e.amount : -e.amount),
      0
    );
    const passedAudits = safeguardingAudits.filter((a) => a.isCompliant).length;

    const md = `# WWME PHILIPPINES — BIANNUAL FOUR-PILLARS NATIONAL REPORT (NET)
**Zone:** Diocese of Parañaque (DOP)  
**Generated On:** ${today}

---

## PILLAR 1: THE WEEKEND
- **Completed Weekends on Record:** ${completedWeekends}
- **Upcoming / Scheduled Weekends:** ${upcomingWeekends}
- **Aggregate Anonymous Talk 12 Love Offerings Recorded:** ₱${totalAnonymousOffering.toLocaleString('en-PH', { minimumFractionDigits: 2 })}

## PILLAR 2: WEEKEND PRESENTING TEAMS
- **Rookie Weekend Evaluations Tracked:** ${rookieWeekendRecords.length}
- **Completed & Passed Presentations:** ${rookieWeekendRecords.filter((r) => r.evaluationStatus === 'completed_passed').length}
- **Observing Admin ≠ Workshopper Governance:** Enforced on all evaluations.

## PILLAR 3: COMMUNITY
- **Unified Community Directory Entries (RA 10173 Single-Entry Model):** ${communityProfiles.length}
- **Active Love Circles / Living Cells:** ${loveCircles.length} (Baby DJ Cells: ${loveCircles.filter((lc) => lc.isBabyDialogueJourney).length})
- **Post-Weekend Bridging Funnel Active Couples:** ${postWeekendBridging.length}

## PILLAR 4: STRUCTURE
- **Net Zone Financial Balance:** ₱${netBalance.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
- **Safe Environment Compliance Audits Passed:** ${passedAudits} / ${safeguardingAudits.length}
- **Satellite Units Tracked:** ${satelliteUnits.length} (${satelliteUnits.map((s) => `${s.unitName} [${s.status}]`).join(', ')})
- **Mandates Expiring Within 90 Days:** ${expiringMandates.length}

---
*Prepared via WWME Philippines Web Portal — Diocese of Parañaque for transmission to the National Ecclesial Team (NET).*`;

    setReportPreview(md);
  };

  const handleDownloadReport = () => {
    if (!reportPreview) return;
    const blob = new Blob([reportPreview], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `WWME-DOP-Biannual-Four-Pillars-Report-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* 1. 90-Day Mandate Expiration Watcher & Biannual NET Report Generator */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 fold-hinge-safe">
        <Card accentStrip="red">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-5 w-5 text-[#CB333B]" />
              90-Day Mandate Expiration Watcher (ZET / NET)
            </CardTitle>
            <CardDescription>
              Alerts ZET 90 days before any 3-year canonical term expires to schedule the 7-ballot prayerful discernment and 3-day Leadership Transmission Process.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {expiringMandates.length === 0 ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs text-emerald-900 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
                All active 3-year canonical leadership mandates are comfortably beyond the 90-day transition window.
              </div>
            ) : (
              expiringMandates.map(({ mandate, daysLeft }) => (
                <div
                  key={mandate.id}
                  className="rounded-xl border border-amber-300 bg-amber-50/70 p-3 text-xs space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <EntityTagButton
                      variant="red"
                      showChevron
                      target={{
                        kind: 'dossier',
                        profileId: mandate.profileId,
                        displayName: mandate.leaderDisplayName,
                        mandateId: mandate.id,
                      }}
                    >
                      {mandate.leaderDisplayName} ({mandate.level})
                    </EntityTagButton>
                    <EntityTagButton
                      variant={daysLeft <= 30 ? 'crimson' : 'yellow'}
                      target={{
                        kind: 'info',
                        category: '90-day mandate transition',
                        title: daysLeft <= 0 ? 'Term Elapsed' : `${daysLeft} Days Remaining`,
                        subtitle: `${mandate.leaderDisplayName} • ${mandate.termLabel}`,
                        summary:
                          'Schedule the 7-Ballot Prayerful Discernment and 3-Day Leadership Transmission Process ahead of canonical handover.',
                        facts: [
                          {
                            label: 'Open Leader Dossier',
                            value: mandate.leaderDisplayName,
                            target: {
                              kind: 'dossier',
                              profileId: mandate.profileId,
                              displayName: mandate.leaderDisplayName,
                              mandateId: mandate.id,
                            },
                          },
                          { label: 'Zone', value: mandate.zoneName },
                        ],
                      }}
                    >
                      {daysLeft <= 0 ? 'Term Elapsed' : `${daysLeft}d remaining`}
                    </EntityTagButton>
                  </div>
                  <p className="text-[11px] text-amber-950">
                    7-Ballot Prayerful Discernment &amp; 3-Day Transmission ({mandate.termLabel})
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card accentStrip="yellow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-5 w-5 text-[#F0B323]" />
              Biannual Four-Pillars National Report (NET)
            </CardTitle>
            <CardDescription>
              One-click compilation across Weekend, Teams, Community, and Structure for transmission to the National Ecclesial Team.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="primary" onClick={generateBiannualNationalReport}>
                <Sparkles className="h-4 w-4 text-[#F0B323]" />
                Compile Four-Pillars Report
              </Button>
              {reportPreview && (
                <Button size="sm" variant="teal" onClick={handleDownloadReport}>
                  <Download className="h-4 w-4" />
                  Download Markdown (.md)
                </Button>
              )}
            </div>
            {reportPreview && (
              <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl border border-gray-200 bg-[#FAFAF8] p-3 font-mono text-[11px] text-[#53565A]">
                {reportPreview}
              </pre>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 2. Satellite Unit Incubation Module */}
      <Card accentStrip="teal">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Building2 className="h-5 w-5 text-[#00A3AD]" />
                Satellite Unit Incubation Module
              </CardTitle>
              <CardDescription>
                Oversee developing outreach units under the Diocese of Parañaque mother zone from incubation to chartered status.
              </CardDescription>
            </div>
            {canManage && (
              <Button size="sm" variant="outline" onClick={() => setShowAddSat((v) => !v)}>
                <Plus className="h-4 w-4" />
                Add Satellite Unit
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {showAddSat && canManage && (
            <form
              onSubmit={handleAddSatellite}
              className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 space-y-2.5 text-xs"
            >
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <Input
                  required
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  placeholder="Unit Name (e.g., Sucat Parish Outreach)"
                />
                <Input
                  required
                  value={coordinatingCoupleName}
                  onChange={(e) => setCoordinatingCoupleName(e.target.value)}
                  placeholder="Coordinating Couple *"
                />
                <Input
                  value={coordinatingPriestName}
                  onChange={(e) => setCoordinatingPriestName(e.target.value)}
                  placeholder="Coordinating Priest"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Outreach notes & parish targets..."
                  className="flex-1"
                />
                <Button type="submit" size="sm" variant="teal">
                  Save Unit
                </Button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 fold-hinge-safe">
            {satelliteUnits.map((unit) => {
              const meta = SAT_STATUS_META[unit.status];
              return (
                <div
                  key={unit.id}
                  className="rounded-2xl border border-gray-200/80 bg-[#FAFAF8] p-4 space-y-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-heading text-sm font-semibold text-[#53565A]">
                        {unit.unitName}
                      </p>
                      <p className="text-[11px] text-[#53565A]/75">
                        Mother Zone: {unit.motherZone}
                      </p>
                    </div>
                    <EntityTagButton
                      variant={meta.badge}
                      target={{
                        kind: 'info',
                        category: 'satellite unit incubation',
                        title: `${unit.unitName} — ${meta.label}`,
                        subtitle: `Mother Zone: ${unit.motherZone}`,
                        summary:
                          unit.notes ||
                          `Tracked outreach unit under ${unit.motherZone} (${unit.activeTeamsCount} active teams, ${unit.candidateYieldCount} candidate couples).`,
                        facts: [
                          {
                            label: 'Coordinating Couple',
                            value: unit.coordinatingCoupleName,
                            target: { kind: 'profile', displayName: unit.coordinatingCoupleName },
                          },
                          ...(unit.coordinatingPriestName
                            ? [
                                {
                                  label: 'Coordinating Priest',
                                  value: unit.coordinatingPriestName,
                                  target: {
                                    kind: 'profile' as const,
                                    displayName: unit.coordinatingPriestName,
                                  },
                                },
                              ]
                            : []),
                        ],
                      }}
                    >
                      {meta.label}
                    </EntityTagButton>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <EntityTagButton
                      variant="red"
                      showChevron
                      target={{ kind: 'profile', displayName: unit.coordinatingCoupleName }}
                    >
                      {unit.coordinatingCoupleName}
                    </EntityTagButton>
                    {unit.coordinatingPriestName && (
                      <EntityTagButton
                        variant="teal"
                        showChevron
                        target={{ kind: 'profile', displayName: unit.coordinatingPriestName }}
                      >
                        {unit.coordinatingPriestName}
                      </EntityTagButton>
                    )}
                  </div>
                  {canManage && (
                    <div className="pt-1">
                      <Select
                        value={unit.status}
                        onChange={(e) =>
                          updateSatelliteUnitStatus(unit.id, e.target.value as SatelliteUnitStatus)
                        }
                        className="min-h-[36px] text-xs"
                      >
                        <option value="incubating">Incubating</option>
                        <option value="active_satellite">Active Satellite</option>
                        <option value="chartered_zone">Chartered Zone</option>
                      </Select>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
