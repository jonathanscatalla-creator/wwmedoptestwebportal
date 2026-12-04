'use client';

import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Ban,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  Send,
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
  Textarea,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { ParishSelect } from '@/components/ui/ParishSelect';
import { useCommunioStore } from '@/store/useCommunioStore';
import { ROLE_METADATA } from '@/lib/rbac';
import { DOP_PARISHES } from '@/lib/parishes';
import { PILLAR_ACCESS_RIGHTS } from '@/lib/pillar-rights';
import type {
  CanonicalPillar,
  PillarInvitation,
  ProfileEntityType,
} from '@/types/communio';

interface PillarInviteManagerProps {
  inviterLabel: string;
}

interface LastCreatedInviteResult {
  invitation: PillarInvitation;
  emailSent: boolean;
  emailError?: string;
  mailtoHref: string;
  emailBody: string;
}

export function PillarInviteManager({ inviterLabel }: PillarInviteManagerProps) {
  const pillarInvitations = useCommunioStore((s) => s.pillarInvitations);
  const addPillarInvitation = useCommunioStore((s) => s.addPillarInvitation);
  const revokePillarInvitation = useCommunioStore((s) => s.revokePillarInvitation);

  const [entityType, setEntityType] = useState<ProfileEntityType>('couple');
  const [inviteeName, setInviteeName] = useState('');
  const [email, setEmail] = useState('');
  const [secondaryEmail, setSecondaryEmail] = useState('');
  const [homeParish, setHomeParish] = useState<string>(DOP_PARISHES[0]);
  const [assignedRole, setAssignedRole] = useState<CanonicalPillar>('pillar_weekend');
  const [personalNote, setPersonalNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<LastCreatedInviteResult | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedPillarMeta = PILLAR_ACCESS_RIGHTS[assignedRole];

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId((curr) => (curr === key ? null : curr)), 2200);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleSendInvite = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!inviteeName.trim() || !email.trim()) {
      setError('Please enter both the invitee name and primary email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/invites/pillar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityType,
          inviteeName: inviteeName.trim(),
          email: email.trim().toLowerCase(),
          secondaryEmail:
            entityType === 'couple' ? secondaryEmail.trim().toLowerCase() || undefined : undefined,
          homeParish,
          assignedRole,
          personalNote: personalNote.trim() || undefined,
          invitedBy: inviterLabel,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        invitation?: PillarInvitation;
        emailSent?: boolean;
        emailError?: string;
        mailtoHref?: string;
        emailBody?: string;
      };

      if (!res.ok || !data.ok || !data.invitation) {
        setError(data.error ?? 'Could not generate Pillar email invitation.');
        return;
      }

      addPillarInvitation(data.invitation);
      setLastResult({
        invitation: data.invitation,
        emailSent: Boolean(data.emailSent),
        emailError: data.emailError,
        mailtoHref: data.mailtoHref ?? `mailto:${data.invitation.email}`,
        emailBody: data.emailBody ?? data.invitation.inviteUrl,
      });

      setInviteeName('');
      setEmail('');
      setSecondaryEmail('');
      setPersonalNote('');
    } catch {
      setError('Network error while creating Pillar invitation. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Send New Pillar Email Invitation Card */}
      <Card accentStrip="red">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-[#CB333B]" />
            Send Pillar Assignment Email Invitation
          </CardTitle>
          <CardDescription>
            Invite a Married Couple or Priest/Religious via email to serve in one of the Four Canonical Pillars. They can click the link to create a new portal account (or sign in) and accept their assigned Pillar access rights.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#CB333B]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Last Created Invitation Confirmation & Instant Delivery Bar */}
          {lastResult && (
            <div className="rounded-2xl border border-[#00A3AD]/35 bg-[#00A3AD]/8 p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <EntityTagButton
                      variant={lastResult.emailSent ? 'emerald' : 'yellow'}
                      icon={<CheckCircle2 className="h-3 w-3" />}
                      target={{
                        kind: 'info',
                        category: 'pillar invitation delivery',
                        title: lastResult.emailSent
                          ? 'Email Sent Automatically'
                          : 'Invite Link Generated',
                        subtitle: `${lastResult.invitation.inviteeName} (${lastResult.invitation.email})`,
                        summary:
                          lastResult.emailError ||
                          'Share this onboarding link with the invitee so they can accept their Pillar assignment.',
                      }}
                    >
                      {lastResult.emailSent
                        ? 'Email Sent Automatically'
                        : 'Invite Link Generated'}
                    </EntityTagButton>
                    <EntityTagButton
                      variant="red"
                      target={{
                        kind: 'info',
                        category: 'canonical pillar rights',
                        title: ROLE_METADATA[lastResult.invitation.assignedRole].label,
                        summary: PILLAR_ACCESS_RIGHTS[lastResult.invitation.assignedRole].rights.join(' • '),
                      }}
                    >
                      {ROLE_METADATA[lastResult.invitation.assignedRole].label}
                    </EntityTagButton>
                  </div>
                  <p className="text-sm font-semibold text-[#53565A]">
                    Invitation created for {lastResult.invitation.inviteeName} ({lastResult.invitation.email})
                  </p>
                  {lastResult.emailError && (
                    <p className="text-xs text-[#7A5800]">{lastResult.emailError}</p>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-2.5 text-xs font-mono text-[#00777F] break-all">
                {lastResult.invitation.inviteUrl}
              </div>

              <div className="flex flex-wrap gap-2">
                <a
                  href={lastResult.mailtoHref}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#CB333B] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#B02A31]"
                >
                  <Mail className="h-3.5 w-3.5 text-[#F0B323]" />
                  Open in Email App (Pre-Filled)
                </a>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleCopy(lastResult.invitation.inviteUrl, 'last-link')}
                >
                  {copiedId === 'last-link' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedId === 'last-link' ? 'Link Copied!' : 'Copy Onboarding Link'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => handleCopy(lastResult.emailBody, 'last-body')}
                >
                  {copiedId === 'last-body' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedId === 'last-body' ? 'Email Message Copied!' : 'Copy Full Email Text'}
                </Button>
                <a
                  href={lastResult.invitation.inviteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 text-xs font-semibold text-[#53565A] hover:border-[#CB333B]/40 hover:text-[#CB333B]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Preview Invite Page
                </a>
              </div>
            </div>
          )}

          <form onSubmit={handleSendInvite} className="space-y-4">
            {/* Couple vs Priest/Religious Toggle */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#53565A]">Invitee Type</label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setEntityType('couple')}
                  className={`min-h-[40px] cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    entityType === 'couple'
                      ? 'border-[#CB333B] bg-[#CB333B]/10 text-[#CB333B]'
                      : 'border-gray-200 bg-[#FAFAF8] text-[#53565A]'
                  }`}
                >
                  Married Couple (Unified Conjugal Pillar Account)
                </button>
                <button
                  type="button"
                  onClick={() => setEntityType('clergy_religious')}
                  className={`min-h-[40px] cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    entityType === 'clergy_religious'
                      ? 'border-[#F0B323] bg-[#F0B323]/20 text-[#7A5800]'
                      : 'border-gray-200 bg-[#FAFAF8] text-[#53565A]'
                  }`}
                >
                  Priest / Religious (Individual Pillar Account)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#53565A]">
                  {entityType === 'couple' ? 'Couple Name *' : 'Priest / Religious Name *'}
                </label>
                <Input
                  required
                  value={inviteeName}
                  onChange={(e) => setInviteeName(e.target.value)}
                  placeholder={
                    entityType === 'couple'
                      ? 'e.g., Dado & Cory Hipolito'
                      : 'e.g., Fr. Carlo Santos'
                  }
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#53565A]">
                  Assign Canonical Pillar Role *
                </label>
                <Select
                  value={assignedRole}
                  onChange={(e) => setAssignedRole(e.target.value as CanonicalPillar)}
                >
                  <option value="pillar_weekend">Pillar 1: The Weekend</option>
                  <option value="pillar_teams">Pillar 2: Teams (Presenting Teams)</option>
                  <option value="pillar_community">Pillar 3: Community (Sunday Night)</option>
                  <option value="pillar_structure">Pillar 4: Structure (&ldquo;Organize Our Love&rdquo;)</option>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#53565A]">
                  Primary Email Address *
                </label>
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    entityType === 'couple' ? 'husband.or.couple@example.com' : 'priest@parish.org'
                  }
                />
              </div>

              {entityType === 'couple' ? (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#53565A]">
                    Spouse Email (Optional CC)
                  </label>
                  <Input
                    type="email"
                    value={secondaryEmail}
                    onChange={(e) => setSecondaryEmail(e.target.value)}
                    placeholder="spouse@example.com"
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#53565A]">Home Parish</label>
                  <ParishSelect value={homeParish} onChange={setHomeParish} />
                </div>
              )}

              {entityType === 'couple' && (
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-semibold text-[#53565A]">Home Parish</label>
                  <ParishSelect value={homeParish} onChange={setHomeParish} />
                </div>
              )}

              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold text-[#53565A]">
                  Personal Note from ZET (Optional)
                </label>
                <Textarea
                  rows={2}
                  value={personalNote}
                  onChange={(e) => setPersonalNote(e.target.value)}
                  placeholder="e.g., Thank you for saying YES to serve as our Pillar 2: Teams couple for this term!"
                />
              </div>
            </div>

            {/* Live Access Rights Preview */}
            <div className="rounded-xl border border-[#F0B323]/40 bg-[#FAFAF8] p-3.5 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#00A3AD]" />
                <span className="text-xs font-semibold text-[#53565A]">
                  Access Rights Granted Upon Acceptance ({selectedPillarMeta.title}):
                </span>
              </div>
              <ul className="space-y-1 text-xs text-[#53565A]/85">
                {selectedPillarMeta.rights.map((r) => (
                  <li key={r} className="flex items-start gap-1.5">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F0B323]" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex justify-end">
              <Button type="submit" variant="primary" disabled={submitting} className="w-full sm:w-auto">
                <Send className="h-4 w-4 text-[#F0B323]" />
                {submitting ? 'Generating & Sending Invite...' : 'Send Pillar Email Invitation'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Sent Pillar Invitations Log */}
      <Card accentStrip="yellow">
        <CardHeader>
          <CardTitle>Sent Pillar Email Invitations ({pillarInvitations.length})</CardTitle>
          <CardDescription>
            Track pending, accepted, or revoked Pillar invitations. Copy an onboarding link or revoke access before acceptance at any time.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {pillarInvitations.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-xs text-[#53565A]/75">
              No Pillar email invitations have been sent yet. Use the form above to invite a couple or priest/religious to a Pillar role.
            </div>
          ) : (
            pillarInvitations.map((inv) => {
              const pillarLabel = ROLE_METADATA[inv.assignedRole].label;
              const statusVariant =
                inv.status === 'accepted'
                  ? 'emerald'
                  : inv.status === 'revoked'
                    ? 'crimson'
                    : 'yellow';
              const emailSubject = `WWME DOP Invitation: Serve as ${pillarLabel}`;
              const mailto = `mailto:${encodeURIComponent(inv.email)}?subject=${encodeURIComponent(
                emailSubject
              )}&body=${encodeURIComponent(
                `Dearest ${inv.inviteeName},\n\nYou are invited to serve as ${pillarLabel} in the WWME DOP Web Portal.\n\nClick here to create your account and accept your Pillar access rights:\n${inv.inviteUrl}`
              )}`;

              return (
                <div
                  key={inv.id}
                  className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <EntityTagButton
                          variant="default"
                          size="sm"
                          showChevron
                          target={{
                            kind: 'profile',
                            displayName: inv.inviteeName,
                            fallbackParish: inv.homeParish,
                          }}
                        >
                          {inv.inviteeName}
                        </EntityTagButton>
                        <EntityTagButton
                          variant="red"
                          target={{
                            kind: 'info',
                            category: 'pillar assignment rights',
                            title: pillarLabel,
                            subtitle: inv.inviteeName,
                            summary: PILLAR_ACCESS_RIGHTS[inv.assignedRole].rights.join(' • '),
                          }}
                        >
                          {pillarLabel}
                        </EntityTagButton>
                        <EntityTagButton
                          variant={statusVariant}
                          target={{
                            kind: 'info',
                            category: 'invitation status',
                            title: `${inv.inviteeName} — ${inv.status}`,
                            subtitle: `${inv.email} • ${inv.homeParish}`,
                            summary: `Invited by ${inv.invitedBy} on ${new Date(
                              inv.createdAt
                            ).toLocaleDateString()}. Expires ${new Date(
                              inv.expiresAt
                            ).toLocaleDateString()}.`,
                          }}
                        >
                          {inv.status}
                        </EntityTagButton>
                        <EntityTagButton
                          variant="slate"
                          target={{
                            kind: 'info',
                            category: 'delivery channel',
                            title: inv.deliveryMode === 'resend' ? 'Email Sent' : 'Direct Link',
                            subtitle: inv.email,
                            summary:
                              inv.deliveryMode === 'resend'
                                ? 'Dispatched automatically via Resend transactional email.'
                                : 'Direct onboarding link staged for sharing.',
                          }}
                        >
                          {inv.deliveryMode === 'resend' ? 'Email Sent' : 'Direct Link'}
                        </EntityTagButton>
                      </div>
                      <p className="text-xs text-[#53565A]/80 break-all">
                        {inv.email}
                        {inv.secondaryEmail ? ` (CC: ${inv.secondaryEmail})` : ''} • {inv.homeParish}
                      </p>
                      <p className="text-[11px] text-[#53565A]/65">
                        Invited by {inv.invitedBy} on {new Date(inv.createdAt).toLocaleDateString()} •
                        Expires {new Date(inv.expiresAt).toLocaleDateString()}
                        {inv.acceptedAt
                          ? ` • Accepted ${new Date(inv.acceptedAt).toLocaleDateString()}`
                          : ''}
                      </p>
                    </div>

                    {inv.status === 'pending' && (
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <a
                          href={mailto}
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-[#CB333B]/30 bg-white px-3 text-xs font-semibold text-[#CB333B] hover:bg-red-50"
                        >
                          <Mail className="h-3 w-3" />
                          Email
                        </a>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleCopy(inv.inviteUrl, inv.id)}
                          className="h-8 px-3"
                        >
                          {copiedId === inv.id ? (
                            <Check className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          {copiedId === inv.id ? 'Copied' : 'Copy Link'}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => revokePillarInvitation(inv.id)}
                          className="h-8 px-2.5 text-[#CB333B] hover:bg-red-50"
                        >
                          <Ban className="h-3 w-3" />
                          Revoke
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
