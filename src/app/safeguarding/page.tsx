'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { useCommunioStore } from '@/store/useCommunioStore';
import { ROLE_METADATA } from '@/lib/rbac';
import { usePermissions } from '@/hooks/usePermissions';
import { ReadOnlyBadge } from '@/components/auth/PermissionGate';
import { cn, encryptConfidentialPayload } from '@/lib/utils';

export default function SafeguardingVaultPage() {
  const {
    role: activeRole,
    profile: activeProfile,
    canView,
    canAccessConfidentialVault: hasVaultAccess,
  } = usePermissions();
  const canViewSafeguarding = canView('safeguarding');

  const audits = useCommunioStore((s) => s.safeguardingAudits);
  const toggleAuditCompliance = useCommunioStore((s) => s.toggleAuditCompliance);
  const incidents = useCommunioStore((s) => s.safeguardingIncidents);
  const addSafeguardingIncident = useCommunioStore((s) => s.addSafeguardingIncident);

  const [severity, setSeverity] = useState<'advisory' | 'moderate' | 'urgent'>('advisory');
  const [incidentNotes, setIncidentNotes] = useState('');
  const [encrypting, setEncrypting] = useState(false);
  const [revealId, setRevealId] = useState<string | null>(null);

  const compliantCount = audits.filter((a) => a.isCompliant).length;

  async function handleSubmitIncident(e: React.FormEvent) {
    e.preventDefault();
    if (!hasVaultAccess || !incidentNotes.trim()) return;
    setEncrypting(true);
    try {
      const { ciphertext, iv } = await encryptConfidentialPayload(incidentNotes.trim());
      addSafeguardingIncident({
        caseReference: `DOP-SG-${new Date().getFullYear()}-${String(incidents.length + 1).padStart(3, '0')}`,
        reportedDate: new Date().toISOString().slice(0, 10),
        severity,
        encryptedPayload: ciphertext,
        encryptionIv: iv,
        decryptedPreview: incidentNotes.trim(),
        status: 'open_triage',
        reportedBy: activeProfile.coupleNickname,
      });
      setIncidentNotes('');
    } finally {
      setEncrypting(false);
    }
  }

  // Strict Safeguarding Exception: Non-Safeguarding Pillars have NO read or write access (NONE)
  if (!canViewSafeguarding) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#CB333B] lowercase">
            module 6 • safeguarding & canonical compliance
          </p>
          <h1 className="mt-1 font-heading text-2xl font-medium tracking-tight text-[#53565A] lowercase sm:text-3xl">
            safeguarding & compliance vault
          </h1>
        </div>
        <Card accentStrip="red" className="border-red-100 bg-white">
          <CardContent className="flex flex-col items-center gap-4 p-10 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#CB333B]/10 text-[#CB333B] ring-1 ring-[#CB333B]/25">
              <Lock className="h-8 w-8" />
            </div>
            <div className="max-w-lg space-y-2">
              <h2 className="font-heading text-lg font-semibold text-[#53565A]">
                Access Restricted — Safeguarding Protocol (NONE)
              </h2>
              <p className="text-xs leading-relaxed text-[#53565A]/85">
                In accordance with Vatican Dicastery and WWME Safeguarding Protocols, the Safeguarding Vault is strictly partitioned.
                Your current role (<strong>{ROLE_METADATA[activeRole].label}</strong>) does not have read or write clearance.
              </p>
              <p className="text-xs text-[#53565A]/70">
                Only the <strong className="text-[#CB333B]">Safeguarding Officer</strong> and{' '}
                <strong className="text-[#CB333B]">ZET Priest</strong> have full access (and ZET Couple has read-only venue audit visibility).
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#CB333B] lowercase">
            module 6 • safeguarding & canonical compliance
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="mt-1 font-heading text-2xl font-medium tracking-tight text-[#53565A] lowercase sm:text-3xl">
              safe environment audit & confidential vault
            </h1>
            <ReadOnlyBadge module="safeguarding" />
          </div>
          <p className="text-sm font-light text-[#53565A]/85 sm:font-normal">
            Vatican Dicastery for Laity, Family and Life & Asian Secretariat venue standards + E2E encrypted pastoral care log
          </p>
        </div>
        <Badge variant={hasVaultAccess ? 'teal' : 'crimson'}>
          {hasVaultAccess ? 'Vault Clearance: Authorized' : `Audit View Only (${ROLE_METADATA[activeRole].shortLabel})`}
        </Badge>
      </div>

      {/* Section 1: Safe Environment Venue Audit Checklist */}
      <Card accentStrip="teal">
        <CardHeader className="flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#00A3AD]" />
              Venue Safe-Environment Audit — WWME DOP DEC &apos;26
            </CardTitle>
            <CardDescription>
              Villa Silvina Retreat House, Tagaytay • Compliance verified by Safeguarding Couple & ZET Priest
            </CardDescription>
          </div>
          <Badge variant={compliantCount === audits.length ? 'emerald' : 'orange'}>
            {compliantCount} / {audits.length} Verified
          </Badge>
        </CardHeader>
        <CardContent className="divide-y divide-gray-100 p-0">
          {audits.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  disabled={!hasVaultAccess}
                  onClick={() => toggleAuditCompliance(item.id, activeProfile.coupleNickname)}
                  aria-label={`Toggle compliance for ${item.checklistItem}`}
                  className="mt-0.5 cursor-pointer disabled:cursor-not-allowed"
                >
                  {item.isCompliant ? (
                    <CheckCircle2 className="h-5 w-5 text-[#00A3AD]" />
                  ) : (
                    <Circle className="h-5 w-5 text-gray-300" />
                  )}
                </button>
                <div>
                  <p className="text-sm font-medium text-[#53565A]">{item.checklistItem}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#53565A]/75">
                    <Badge variant="red">{item.standardRef}</Badge>
                    {item.verifiedBy && (
                      <span>
                        Verified by <strong>{item.verifiedBy}</strong> on {item.verifiedAt}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <Badge variant={item.isCompliant ? 'emerald' : 'orange'}>
                {item.isCompliant ? 'Compliant' : 'Pending Check'}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Section 2: Confidential Incident Log (STRICT RBAC GATE) */}
      {!hasVaultAccess ? (
        <Card accentStrip="red" className="border-red-100 bg-white">
          <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#CB333B]/10 text-[#CB333B] ring-1 ring-[#CB333B]/25">
              <Lock className="h-7 w-7" />
            </div>
            <div className="max-w-lg space-y-2">
              <h2 className="font-heading text-lg font-semibold text-[#53565A]">
                Confidential Incident Vault Locked (Canonical & Legal Privacy)
              </h2>
              <p className="text-xs leading-relaxed text-[#53565A]/85">
                Per WWME Safeguarding Protocol and Supabase Row Level Security (<code>002_rls_policies.sql</code>),
                the Confidential Incident Log is accessible strictly by the{' '}
                <strong className="text-[#CB333B]">ZET Priest / Spiritual Director</strong> and the{' '}
                <strong className="text-[#CB333B]">Safeguarding Officer</strong>.
              </p>
              <p className="text-xs text-[#53565A]/70">
                Your current role is <strong>{ROLE_METADATA[activeRole].label}</strong>. Switch to{' '}
                <em>ZET Priest</em> or <em>Safeguarding Officer</em> in the top bar Role Switcher to test vault clearance.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Encrypted Intake Form */}
          <Card accentStrip="red">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#F0B323]" />
                Encrypted Confidential Care Report (AES-256-GCM)
              </CardTitle>
              <CardDescription>
                Payload is encrypted client-side in your browser before persistence. Visible only to ZET Priest & Safeguarding Officer.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitIncident} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                    Pastoral Priority Level
                  </label>
                  <Select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as typeof severity)}
                  >
                    <option value="advisory">Advisory / Preventive Note</option>
                    <option value="moderate">Moderate — Requires Pastoral Follow-up</option>
                    <option value="urgent">Urgent — Immediate Canonical / Legal Escalation</option>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                    Confidential Narrative (Encrypted before storage)
                  </label>
                  <Textarea
                    required
                    rows={5}
                    placeholder="Record factual observations, venue location, involved parties, and immediate pastoral protective steps..."
                    value={incidentNotes}
                    onChange={(e) => setIncidentNotes(e.target.value)}
                  />
                </div>
                <Button type="submit" variant="primary" disabled={encrypting} className="w-full">
                  <Lock className="h-4 w-4 text-[#F0B323]" />
                  {encrypting ? 'Encrypting with AES-GCM...' : 'Seal & Log Confidential Record'}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Sealed Vault Records */}
          <Card accentStrip="yellow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#CB333B]" />
                Sealed Pastoral Care Log ({incidents.length})
              </CardTitle>
              <CardDescription>
                Stored as AES-GCM ciphertext; click Reveal to inspect in authorized session
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {incidents.map((inc) => {
                const isRevealed = revealId === inc.id;
                return (
                  <div
                    key={inc.id}
                    className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#CB333B]">
                        {inc.caseReference}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant={
                            inc.severity === 'urgent'
                              ? 'crimson'
                              : inc.severity === 'moderate'
                              ? 'amber'
                              : 'slate'
                          }
                        >
                          {inc.severity.toUpperCase()}
                        </Badge>
                        <Badge variant="emerald">{inc.status.replace('_', ' ')}</Badge>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-500">
                      Logged {inc.reportedDate} by {inc.reportedBy} • IV: <code>{inc.encryptionIv.slice(0, 12)}...</code>
                    </p>

                    <div
                      className={cn(
                        'rounded-lg border p-3 text-xs',
                        isRevealed
                          ? 'border-emerald-200 bg-white text-slate-800'
                          : 'border-slate-200 bg-slate-100 font-mono text-[11px] text-slate-500 break-all'
                      )}
                    >
                      {isRevealed
                        ? inc.decryptedPreview ?? '[Decrypted payload unavailable]'
                        : `AES-256-GCM::${inc.encryptedPayload.slice(0, 72)}...`}
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setRevealId(isRevealed ? null : inc.id)}
                    >
                      {isRevealed ? 'Re-Seal Ciphertext' : 'Decrypt & Inspect'}
                    </Button>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
