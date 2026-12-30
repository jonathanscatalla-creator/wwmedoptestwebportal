'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Mail,
  Search,
  Send,
  ShieldCheck,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { Button, Input } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import {
  buildDefaultBoardInvitationMessage,
  evaluateBoardQualifications,
  getZoneBoardPortfolioMeta,
} from '@/lib/zone-board';
import { formatProfileDirectoryName, formatWeekendName, fuzzyMatch } from '@/lib/utils';
import type {
  BoardInvitation,
  BoardInviteDeliveryChannel,
  CommunityProfile,
  ZoneBoardRole,
} from '@/types/communio';

interface AssignBoardModalProps {
  open: boolean;
  onClose: () => void;
  role: ZoneBoardRole | null;
  onInvitationSent?: (invitation: BoardInvitation, note: string) => void;
  onDirectAssigned?: (memberName: string, roleLabel: string) => void;
}

export function AssignBoardModal({
  open,
  onClose,
  role,
  onInvitationSent,
  onDirectAssigned,
}: AssignBoardModalProps) {
  const { profile: zetProfile } = usePermissions();
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const weekends = useCommunioStore((s) => s.weekends);
  const rookieWeekendRecords = useCommunioStore((s) => s.rookieWeekendRecords);
  const sendBoardInvitation = useCommunioStore((s) => s.sendBoardInvitation);
  const assignBoardMemberDirectly = useCommunioStore(
    (s) => s.assignBoardMemberDirectly
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProfile, setSelectedProfile] = useState<CommunityProfile | null>(null);
  const [customMessage, setCustomMessage] = useState('');
  const [deliveryChannel, setDeliveryChannel] =
    useState<BoardInviteDeliveryChannel>('both');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [sending, setSending] = useState(false);

  const [prevOpen, setPrevOpen] = useState(open);
  const [prevRole, setPrevRole] = useState(role);
  if (open !== prevOpen || role !== prevRole) {
    setPrevOpen(open);
    setPrevRole(role);
    if (!open) {
      setSearchQuery('');
      setSelectedProfile(null);
      setCustomMessage('');
      setDeliveryChannel('both');
      setRecipientEmail('');
      setSending(false);
    }
  }

  const portfolioMeta = role ? getZoneBoardPortfolioMeta(role) : null;
  const isPriestRole = portfolioMeta?.targetEntityType === 'clergy_religious';

  const eligibleRoster = useMemo(() => {
    return communityProfiles.filter((p) => {
      if (p.approvalStatus === 'pending_review' || p.approvalStatus === 'rejected') {
        return false;
      }
      if (!portfolioMeta) return true;
      return p.entityType === portfolioMeta.targetEntityType;
    });
  }, [communityProfiles, portfolioMeta]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return eligibleRoster.slice(0, isPriestRole ? 25 : 8);
    return eligibleRoster
      .filter((p) => {
        const haystack = [
          p.displayName,
          formatProfileDirectoryName(p),
          p.husbandNickname,
          p.husbandFirstName,
          p.husbandLastName,
          p.wifeNickname,
          p.wifeFirstName,
          p.wifeLastName,
          p.clergyNickname,
          p.clergyFirstName,
          p.clergyLastName,
          p.clergyFullName,
          p.religiousTitle,
          p.currentAssignment,
          p.homeParish,
          p.batchNumber ? `Batch ${p.batchNumber}` : '',
          p.weekendDate ? formatWeekendName(p.weekendDate) : '',
        ]
          .filter(Boolean)
          .join(' ');
        return fuzzyMatch(haystack, q);
      })
      .slice(0, isPriestRole ? 25 : 12);
  }, [eligibleRoster, searchQuery, isPriestRole]);

  const qualification = useMemo(() => {
    if (!selectedProfile) return null;
    return evaluateBoardQualifications(
      selectedProfile,
      weekendTeams,
      weekends,
      rookieWeekendRecords
    );
  }, [selectedProfile, weekendTeams, weekends, rookieWeekendRecords]);

  if (!open || !role || !portfolioMeta) return null;

  const handleSelectProfile = (p: CommunityProfile) => {
    setSelectedProfile(p);
    setCustomMessage(buildDefaultBoardInvitationMessage(p, role));
    const defaultEmail =
      p.husbandEmail || p.wifeEmail || p.clergyEmail || p.personalCalendarEmail || '';
    setRecipientEmail(defaultEmail);
  };

  const handleDirectAssign = () => {
    if (!selectedProfile) return;
    const memberName = formatProfileDirectoryName(selectedProfile);
    assignBoardMemberDirectly({
      profileId: selectedProfile.id,
      role,
      assignedBy: `${zetProfile.coupleNickname} (ZET)`,
    });
    onDirectAssigned?.(memberName, portfolioMeta.label);
    onClose();
  };

  const handleDispatch = async () => {
    if (!selectedProfile || !qualification) return;
    setSending(true);
    const coupleName = formatProfileDirectoryName(selectedProfile);
    const coupleEmail = recipientEmail.trim() || undefined;
    const token = `zbi-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const invitedBy = `${zetProfile.coupleNickname} (ZET)`;

    let deliveryMode: 'email' | 'in_app_and_link' = 'in_app_and_link';
    let acceptUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/invitations/board/${token}`
        : `/invitations/board/${token}`;
    let deliveryNote =
      deliveryChannel === 'in_app'
        ? `In-app invitation staged for ${coupleName}. It will greet them on their next portal login.`
        : `Invitation staged for ${coupleName}.`;

    if (deliveryChannel === 'email' || deliveryChannel === 'both') {
      try {
        const res = await fetch('/api/invites/board', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            toEmail: coupleEmail,
            coupleName,
            roleLabel: portfolioMeta.label,
            customMessage: customMessage.trim(),
            invitedBy,
            invitationToken: token,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            deliveryMode?: 'email' | 'in_app_and_link';
            acceptUrl?: string;
            note?: string;
          };
          if (data.deliveryMode) deliveryMode = data.deliveryMode;
          if (data.acceptUrl) acceptUrl = data.acceptUrl;
          if (data.note) deliveryNote = data.note;
        }
      } catch {
        // Graceful fallback to local link staging
      }
    }

    const created = sendBoardInvitation({
      profileId: selectedProfile.id,
      coupleDisplayName: coupleName,
      coupleEmail,
      invitedBy,
      role,
      customMessage: customMessage.trim(),
      qualificationSnapshot: qualification,
      deliveryChannel,
      deliveryMode,
      acceptUrl,
      invitationToken: token,
    });

    setSending(false);
    onInvitationSent?.(created, deliveryNote);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-white/95 backdrop-blur px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <EntityTagButton
                variant="gold"
                target={{
                  kind: 'info',
                  category: 'zone board role',
                  title: `${portfolioMeta.icon} ${portfolioMeta.label}`,
                  subtitle: portfolioMeta.pillarGroup,
                  summary: portfolioMeta.description,
                }}
              >
                {portfolioMeta.icon} {portfolioMeta.pillarGroup}
              </EntityTagButton>
            </div>
            <h2 className="mt-1 font-heading text-base font-semibold text-[#53565A] sm:text-lg">
              {isPriestRole
                ? 'Invite or Assign ZET Ecclesial Priest'
                : `Nominate to ${portfolioMeta.label}`}
            </h2>
            <p className="text-xs text-[#53565A]/75">
              {isPriestRole
                ? 'Select any priest from the Diocese of Parañaque directory to invite as ZET Priest — or assign directly.'
                : 'Search the Diocese of Parañaque roster, review canonical advisories, and send a personal discernment invitation or assign directly.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-5 text-xs">
          {/* Step 1: Directory Search */}
          <div className="space-y-2.5">
            <label className="block font-heading text-xs font-semibold text-[#53565A]">
              {isPriestRole
                ? '1. Select Priest from Diocesan Directory (Name, Nickname, or Assignment)'
                : '1. Search Diocesan Roster (Husband/Wife Name, Nickname, Parish, or Batch)'}
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isPriestRole
                    ? 'Search priest name (e.g., Fr. Ricky, Fr. Willie, Fr. Lorenz, Bishop Tony)...'
                    : 'Type couple name, parish, or batch number...'
                }
                className="pl-9"
              />
            </div>

            {!selectedProfile ? (
              <div className="space-y-2">
                <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-[#FAFAF8]">
                  {searchResults.length === 0 ? (
                    <p className="p-4 text-center text-xs text-slate-500">
                      {isPriestRole
                        ? 'No matching priests or religious found in the verified directory.'
                        : 'No matching couples found in the verified roster.'}
                    </p>
                  ) : (
                    searchResults.map((p) => {
                      const display = formatProfileDirectoryName(p);
                      const email = p.husbandEmail || p.wifeEmail || p.clergyEmail;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleSelectProfile(p)}
                          className="flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-white transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-[#53565A] truncate">
                              {display}
                            </p>
                            <p className="text-[11px] text-[#53565A]/70 truncate">
                              {p.currentAssignment || p.homeParish || 'Diocese of Parañaque'}
                              {p.weekendDate ? ` • ${formatWeekendName(p.weekendDate)}` : ''}
                              {email ? ` • ${email}` : ''}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full border border-[#CB333B]/30 bg-red-50/70 px-2.5 py-0.5 text-[11px] font-semibold text-[#CB333B]">
                            Select
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
                {isPriestRole && (
                  <p className="text-[11px] text-[#53565A]/70">
                    Need to add a new priest who is not yet in the directory? Add them first in{' '}
                    <Link
                      href="/roster"
                      onClick={onClose}
                      className="font-semibold text-[#007a82] underline"
                    >
                      Community Roster (/roster)
                    </Link>
                    , then select them here.
                  </p>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#00A3AD]/40 bg-[#00A3AD]/[0.05] px-4 py-3">
                <div>
                  <p className="font-heading text-sm font-semibold text-[#53565A]">
                    {formatProfileDirectoryName(selectedProfile)}
                  </p>
                  <p className="text-[11px] text-[#53565A]/75">
                    {selectedProfile.currentAssignment || selectedProfile.homeParish}
                    {selectedProfile.husbandEmail ||
                    selectedProfile.wifeEmail ||
                    selectedProfile.clergyEmail
                      ? ` • ${
                          selectedProfile.husbandEmail ||
                          selectedProfile.wifeEmail ||
                          selectedProfile.clergyEmail
                        }`
                      : ' • No email on file (will stage in-app & direct link)'}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedProfile(null)}
                >
                  {isPriestRole ? 'Change Priest' : 'Change Couple'}
                </Button>
              </div>
            )}
          </div>

          {/* Step 2: Advisory Qualification Engine ("Advisory, Never Blocking") */}
          {selectedProfile && qualification && (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-[#FAFAF8] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-heading text-xs font-semibold text-[#53565A] flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#00A3AD]" />
                  2. Canonical Qualification Advisory (Philippine Secretariat &amp; Asian Outline)
                </p>
                <EntityTagButton
                  variant={qualification.isFullyQualified ? 'emerald' : 'amber'}
                  target={{
                    kind: 'info',
                    category: 'canonical qualification advisory',
                    title: qualification.isFullyQualified
                      ? '🟢 Fully Qualified'
                      : '🟡 Pastoral Prerogative',
                    subtitle: formatProfileDirectoryName(selectedProfile),
                    summary:
                      qualification.advisoryMessage ||
                      'Meets standard Philippine Secretariat & Asian Outline benchmarks.',
                  }}
                >
                  {qualification.isFullyQualified
                    ? '🟢 Fully Qualified'
                    : '🟡 Pastoral Prerogative'}
                </EntityTagButton>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {qualification.checks.map((chk) => (
                  <div
                    key={chk.key}
                    className={`flex items-start gap-2 rounded-xl border p-2.5 text-xs ${
                      chk.passed
                        ? 'border-emerald-200 bg-emerald-50/60 text-emerald-950'
                        : 'border-amber-200 bg-amber-50/60 text-amber-950'
                    }`}
                  >
                    {chk.passed ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold">{chk.label}</p>
                      <p className="text-[11px] opacity-80">{chk.detail}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Advisory Banner — Never Blocking */}
              {qualification.isFullyQualified ? (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <span>
                    🟢 <strong>Fully Qualified under Standard Guidelines.</strong> This{' '}
                    {isPriestRole ? 'priest' : 'couple'} meets all canonical Board formation &amp; community benchmarks.
                  </span>
                </div>
              ) : (
                <div className="flex items-start gap-2 rounded-xl border border-[#F0B323]/70 bg-[#FFFDF4] px-3.5 py-2.5 text-xs text-[#7A5800]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F68D2E]" />
                  <span>
                    🟡 <strong>{qualification.advisoryMessage}</strong>
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Notification Channel Choice (Email, In-App, or Both) */}
          {selectedProfile && (
            <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-[#FAFAF8] p-4">
              <p className="font-heading text-xs font-semibold text-[#53565A]">
                {isPriestRole
                  ? '3. Choose How to Notify the Priest (if Sending Invitation)'
                  : '3. Choose How to Notify the Candidate Couple (if Sending Invitation)'}
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(
                  [
                    {
                      id: 'both',
                      title: 'In-App & Email',
                      hint: 'Popup on login + email link',
                    },
                    {
                      id: 'in_app',
                      title: 'In-App Only',
                      hint: 'Popup modal on portal login',
                    },
                    {
                      id: 'email',
                      title: 'Email Only',
                      hint: 'Email with direct accept link',
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDeliveryChannel(opt.id)}
                    className={`cursor-pointer rounded-xl border p-2.5 text-left transition-colors ${
                      deliveryChannel === opt.id
                        ? 'border-[#CB333B] bg-white ring-1 ring-[#CB333B]/30 shadow-xs'
                        : 'border-slate-200 bg-white/60 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#53565A]">
                      {opt.id === 'both' ? '🔔✉️ ' : opt.id === 'in_app' ? '🔔 ' : '✉️ '}
                      {opt.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#53565A]/70">{opt.hint}</p>
                  </button>
                ))}
              </div>

              {(deliveryChannel === 'email' || deliveryChannel === 'both') && (
                <div className="pt-1">
                  <label className="mb-1 block text-[11px] font-semibold text-[#53565A]">
                    Recipient Email Address
                  </label>
                  <Input
                    type="email"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    placeholder={
                      isPriestRole
                        ? 'priest@email.com (optional if sharing direct link manually)'
                        : 'couple@email.com (optional if sharing direct link manually)'
                    }
                  />
                </div>
              )}
            </div>
          )}

          {/* Step 4: Invitation Message Composer */}
          {selectedProfile && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="font-heading text-xs font-semibold text-[#53565A]">
                  4. Personal Pastoral Invitation Message (Editable)
                </label>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#007a82]">
                  <Mail className="h-3.5 w-3.5" />
                  {deliveryChannel === 'in_app'
                    ? 'Delivered in-app only'
                    : deliveryChannel === 'email'
                    ? 'Delivered via email link'
                    : 'Delivered in-app & via email link'}
                </span>
              </div>
              <textarea
                rows={7}
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs leading-relaxed text-[#53565A] focus:border-[#CB333B] focus:outline-none focus:ring-2 focus:ring-[#CB333B]/20"
              />
            </div>
          )}
        </div>

        {/* Footer — Both Assign Directly Now & Send Invitation stay enabled (Advisory, Never Blocking) */}
        <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-[#FAFAF8] px-5 py-3.5">
          <Button size="sm" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant="teal"
            disabled={!selectedProfile || sending}
            onClick={handleDirectAssign}
          >
            <UserCheck className="h-3.5 w-3.5" />
            Assign Directly Now
          </Button>
          <Button
            size="sm"
            variant="primary"
            disabled={!selectedProfile || sending}
            onClick={handleDispatch}
            className="bg-[#CB333B] text-white hover:bg-[#B02A31]"
          >
            <Send className="h-3.5 w-3.5 text-[#F0B323]" />
            {sending
              ? 'Dispatching Invitation...'
              : deliveryChannel === 'in_app'
              ? 'Send In-App Invitation'
              : deliveryChannel === 'email'
              ? 'Send Email Invitation'
              : 'Send In-App & Email Invitation'}
          </Button>
        </div>
      </div>
    </div>
  );
}
