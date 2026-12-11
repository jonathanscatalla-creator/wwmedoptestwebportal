'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Crown,
  Edit3,
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Upload,
  UserCheck,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import {
  Button,
  Card,
  WwmeWatermark,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { AdaptiveWidgetCard } from '@/components/AdaptiveWidgetCard';
import {
  CLICKABLE_CARD_CLASS,
  CardViewDetailsCue,
  useUrlModalState,
} from '@/components/ui/UniversalCardModal';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { syncProfileToFirestore } from '@/lib/firebase-sync';
import { MEMBER_STATUS_LABELS } from '@/lib/profiles-seed';
import {
  ECCLESIAL_POSITION_META,
  isMandateCurrentlyActive,
} from '@/lib/leadership-seed';
import { ProfileDossierModal } from '@/components/leadership/ProfileDossierModal';
import { EcclesialMandateModal } from '@/components/leadership/EcclesialMandateModal';
import { RosterMemberModal } from '@/components/roster/RosterMemberModal';
import { RosterProfileDetailModal } from '@/components/roster/RosterProfileDetailModal';
import { ClaimInviteModal } from '@/components/profiles/ClaimInviteModal';
import { ProfileAvatar } from '@/components/photos/ProfilePhotoControl';
import { CommunityProfileApprovalsQueue } from '@/components/roster/CommunityProfileApprovalsQueue';
import { ViewModeToggle, useViewModePreference } from '@/components/ui/ViewModeToggle';
import {
  ConnectGoogleSheetsButton,
  GoogleSheetsWriteConfirmModal,
} from '@/components/sheets/GoogleSheetsConnectControls';
import { formatProfileDirectoryName, formatWeekendName, fuzzyMatch } from '@/lib/utils';
import type { CommunityProfile, EcclesialMandate } from '@/types/communio';

type LeadershipFilter = 'all' | 'NET' | 'ZET' | 'PILLAR' | 'PIONEER_MEMORIAM';
type EntityFilter = 'all' | 'couple' | 'clergy_religious';

function MemberRosterVerificationContent() {
  const searchParams = useSearchParams();
  const urlTab: 'approved' | 'pending' =
    searchParams.get('tab') === 'pending' ? 'pending' : 'approved';
  const [tabOverride, setTabOverride] = useState<'approved' | 'pending' | null>(null);
  const tab = tabOverride ?? urlTab;
  const setTab = (next: 'approved' | 'pending') => setTabOverride(next);
  const [entityFilter, setEntityFilter] = useState<EntityFilter>('all');
  const [leadershipFilter, setLeadershipFilter] = useState<LeadershipFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useViewModePreference('wwme_roster_view_mode', 'grid');

  const [selectedProfileId, setSelectedProfileId] = useUrlModalState('profile');
  const [dossierProfile, setDossierProfile] = useState<CommunityProfile | null>(null);
  const [historicalModalOpen, setHistoricalModalOpen] = useState(false);
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<CommunityProfile | null>(null);
  const [claimInviteProfile, setClaimInviteProfile] = useState<CommunityProfile | null>(null);
  const [approvalBanner, setApprovalBanner] = useState<string | null>(null);
  const [syncingFromSheet, setSyncingFromSheet] = useState(false);
  const [connectingSheets, setConnectingSheets] = useState(false);
  const [pushingToSheet, setPushingToSheet] = useState(false);
  const [pushConfirmOpen, setPushConfirmOpen] = useState(false);

  const {
    firebaseUser,
    googleAccessToken,
    hasGoogleSheetsAccess,
    connectGoogleSheets,
    clearGoogleAccessToken,
  } = useFirebaseAuth();
  const { isZET, canManageProfiles, canIssueClaimInvites, role } = usePermissions();
  const activeRole = useCommunioStore((s) => s.activeRole);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const selectedProfile = useMemo(
    () => communityProfiles.find((p) => p.id === selectedProfileId) ?? null,
    [communityProfiles, selectedProfileId]
  );
  const ecclesialMandates = useCommunioStore((s) => s.ecclesialMandates);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const weekends = useCommunioStore((s) => s.weekends);
  const resolveProfileWeekendLabel = (p: CommunityProfile): string | null => {
    if (p.weekendDate) return formatWeekendName(p.weekendDate);
    if (p.batchNumber) {
      const matched = weekends.find((w) => w.batchNumber === p.batchNumber);
      if (matched) return formatWeekendName(matched.startDate);
    }
    return null;
  };
  const approvePendingProfile = useCommunioStore((s) => s.approvePendingProfile);
  const rejectPendingProfile = useCommunioStore((s) => s.rejectPendingProfile);
  const deleteCommunityProfile = useCommunioStore((s) => s.deleteCommunityProfile);
  const mergeSheetCommunityProfiles = useCommunioStore((s) => s.mergeSheetCommunityProfiles);

  // ZET, Pillar 3 (Community), and Pillar 4 (Secretariat) can steward roster profiles; owners can edit their own
  const canEditRoster =
    isZET ||
    activeRole === 'pillar_community' ||
    activeRole === 'pillar_structure_secretariat' ||
    activeRole === 'pillar_structure';

  const ensureGoogleSheetsAuth = async (): Promise<{
    token: string | null;
    idToken: string | null;
  }> => {
    let token = googleAccessToken;
    if (!token) {
      setConnectingSheets(true);
      const connected = await connectGoogleSheets();
      setConnectingSheets(false);
      if (!connected.ok || !connected.accessToken) {
        setApprovalBanner(connected.error || 'Please connect Google Sheets first.');
        return { token: null, idToken: null };
      }
      token = connected.accessToken;
    }
    const idToken = firebaseUser ? await firebaseUser.getIdToken().catch(() => null) : null;
    return { token, idToken };
  };

  const handleConnectSheetsClick = async () => {
    if (connectingSheets) return;
    setConnectingSheets(true);
    const res = await connectGoogleSheets();
    setConnectingSheets(false);
    if (res.ok) {
      setApprovalBanner('Google Sheets connected for this session.');
    } else if (res.error) {
      setApprovalBanner(res.error);
    }
  };

  const handleSyncFromGoogleSheet = async () => {
    if (syncingFromSheet) return;
    setSyncingFromSheet(true);
    try {
      const { token, idToken } = await ensureGoogleSheetsAuth();
      if (!token) return;

      const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
      };
      if (idToken) headers['x-firebase-id-token'] = idToken;

      const res = await fetch('/api/sheets/roster?source=sheet', {
        method: 'GET',
        credentials: 'same-origin',
        headers,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        configured?: boolean;
        needsReconnect?: boolean;
        error?: string;
        profiles?: Array<
          Partial<CommunityProfile> & {
            id: string;
            entityType: 'couple' | 'clergy_religious';
            displayName: string;
          }
        >;
      };
      if (!res.ok || !data.ok) {
        if (data.needsReconnect) clearGoogleAccessToken();
        setApprovalBanner(data.error || 'Could not pull from Google Sheet. Please check your session.');
        return;
      }
      if (!data.configured) {
        setApprovalBanner(
          'Please click "Connect Google Sheets" to authorize Google Sheets access.'
        );
        return;
      }
      const pulled = data.profiles ?? [];
      const { addedCount, updatedCount, touchedProfiles } = mergeSheetCommunityProfiles(pulled);

      if (firebaseUser?.emailVerified && touchedProfiles.length > 0) {
        await Promise.allSettled(
          touchedProfiles.map((prof) =>
            syncProfileToFirestore(prof, firebaseUser.uid, {
              isZetOrContinuity: true,
              isZet: isZET,
            })
          )
        );
      }

      if (addedCount === 0 && updatedCount === 0) {
        setApprovalBanner(
          `Google Sheet is already up to date (${pulled.length} rows checked).`
        );
      } else {
        setApprovalBanner(
          `Synced from Google Sheet: ${addedCount} new ${addedCount === 1 ? 'member' : 'members'}, ${updatedCount} updated.`
        );
      }
    } catch {
      setApprovalBanner('Could not reach Google Sheets sync right now. Please try again.');
    } finally {
      setSyncingFromSheet(false);
    }
  };

  const exportableProfiles = useMemo(
    () => communityProfiles.filter((p) => p.approvalStatus !== 'rejected'),
    [communityProfiles]
  );

  const handleRequestPushRosterToSheet = async () => {
    if (exportableProfiles.length === 0) {
      setApprovalBanner('There are no community profiles to push right now.');
      return;
    }
    if (!googleAccessToken) {
      const connected = await ensureGoogleSheetsAuth();
      if (!connected.token) return;
    }
    setPushConfirmOpen(true);
  };

  const handleConfirmPushRosterToSheet = async () => {
    if (pushingToSheet) return;
    setPushingToSheet(true);
    try {
      const { token, idToken } = await ensureGoogleSheetsAuth();
      if (!token) return;

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      };
      if (idToken) headers['x-firebase-id-token'] = idToken;

      const res = await fetch('/api/sheets/roster', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({
          action: 'BATCH_UPSERT',
          profiles: exportableProfiles,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        synced?: boolean;
        syncedCount?: number;
        needsReconnect?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        if (data.needsReconnect) clearGoogleAccessToken();
        setApprovalBanner(data.error || 'Could not write roster to Google Sheet.');
        return;
      }

      setPushConfirmOpen(false);
      setApprovalBanner(
        `Synced ${data.syncedCount ?? exportableProfiles.length} community roster profiles to the WWME DOP Master Directory Google Sheet.`
      );
    } catch {
      setApprovalBanner('Could not reach Google Sheets right now. Please try again.');
    } finally {
      setPushingToSheet(false);
    }
  };

  const canManageLeadership =
    activeRole === 'zet_couple' ||
    activeRole === 'zet_priest' ||
    activeRole === 'pillar_structure_secretariat' ||
    activeRole === 'pillar_structure_governance' ||
    activeRole === 'pillar_structure';

  const getMandatesForProfile = (p: CommunityProfile): EcclesialMandate[] =>
    ecclesialMandates
      .filter(
        (m) =>
          m.profileId === p.id ||
          m.leaderDisplayName.toLowerCase() === p.displayName.toLowerCase()
      )
      .sort((a, b) => b.startDate.localeCompare(a.startDate));

  const pendingProfiles = useMemo(
    () => communityProfiles.filter((p) => p.approvalStatus === 'pending_review'),
    [communityProfiles]
  );

  const totalApprovedCount = useMemo(
    () =>
      communityProfiles.filter(
        (p) => p.approvalStatus !== 'pending_review' && p.approvalStatus !== 'rejected'
      ).length,
    [communityProfiles]
  );

  const totalCouplesCount = useMemo(
    () =>
      communityProfiles.filter(
        (p) =>
          p.entityType === 'couple' &&
          p.approvalStatus !== 'pending_review' &&
          p.approvalStatus !== 'rejected'
      ).length,
    [communityProfiles]
  );

  const totalClergyCount = useMemo(
    () =>
      communityProfiles.filter(
        (p) =>
          p.entityType === 'clergy_religious' &&
          p.approvalStatus !== 'pending_review' &&
          p.approvalStatus !== 'rejected'
      ).length,
    [communityProfiles]
  );

  const approvedProfiles = useMemo(() => {
    return communityProfiles.filter((p) => {
      if (p.approvalStatus === 'pending_review' || p.approvalStatus === 'rejected') {
        return false;
      }

      if (entityFilter !== 'all' && p.entityType !== entityFilter) return false;

      const mandates = ecclesialMandates.filter(
        (m) =>
          m.profileId === p.id ||
          m.leaderDisplayName.toLowerCase() === p.displayName.toLowerCase()
      );

      if (leadershipFilter === 'NET' && !mandates.some((m) => m.level === 'NET')) return false;
      if (leadershipFilter === 'ZET' && !mandates.some((m) => m.level === 'ZET')) return false;
      if (leadershipFilter === 'PILLAR' && !mandates.some((m) => m.level === 'PILLAR')) return false;
      if (
        leadershipFilter === 'PIONEER_MEMORIAM' &&
        !mandates.some((m) => m.isPioneer || m.isInMemoriam)
      ) {
        return false;
      }

      if (searchQuery.trim()) {
        const mandateText = mandates
          .map(
            (m) =>
              `${ECCLESIAL_POSITION_META[m.position].label} ${m.zoneName} ${m.termLabel}`
          )
          .join(' ');
        const hasConsentedPhone = p.userProvidedPhone === true;
        const haystack = [
          p.displayName,
          p.husbandFirstName,
          p.husbandLastName,
          p.husbandNickname,
          hasConsentedPhone ? p.husbandPhone : '',
          p.husbandEmail,
          p.wifeFirstName,
          p.wifeLastName,
          p.wifeNickname,
          hasConsentedPhone ? p.wifePhone : '',
          p.wifeEmail,
          p.clergyFullName,
          p.clergyNickname,
          hasConsentedPhone ? p.clergyPhone : '',
          p.clergyEmail,
          p.currentAssignment,
          p.homeParish,
          p.vicariate,
          p.weekendDate ? formatWeekendName(p.weekendDate) : '',
          p.weekendDate,
          mandateText,
        ]
          .filter(Boolean)
          .join(' ');
        if (!fuzzyMatch(haystack, searchQuery)) return false;
      }

      return true;
    });
  }, [communityProfiles, ecclesialMandates, entityFilter, leadershipFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <Card className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-52 w-52" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#CB333B]">
              Diocese of Parañaque Member Roster, Vetting &amp; Leadership
            </p>
            <h1 className="mt-1 font-heading text-2xl font-semibold text-[#53565A] sm:text-3xl">
              Community Roster &amp; Leadership Directory
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[#53565A]/80">
              Review incoming registrations and manage NET, ZET, Pillar Coordinator, and Pioneer leadership mandates for couples, priests, and religious.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canManageProfiles && (
              <button
                type="button"
                onClick={() => {
                  setEditingProfile(null);
                  setMemberModalOpen(true);
                }}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full bg-[#CB333B] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#B02A31] transition-colors"
              >
                <Plus className="h-3.5 w-3.5 text-[#F0B323]" />
                Add Member
              </button>
            )}
            {canEditRoster && (
              <>
                <ConnectGoogleSheetsButton
                  connected={hasGoogleSheetsAccess}
                  busy={connectingSheets}
                  onClick={() => void handleConnectSheetsClick()}
                />
                <button
                  type="button"
                  disabled={syncingFromSheet || connectingSheets}
                  onClick={() => void handleSyncFromGoogleSheet()}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#00A3AD]/45 bg-[#F0FAFB] px-4 py-2 text-xs font-semibold text-[#007a82] hover:border-[#00A3AD] hover:bg-[#E1F6F8] disabled:cursor-wait disabled:opacity-65 transition-colors"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncingFromSheet ? 'animate-spin' : ''}`} />
                  {syncingFromSheet ? 'Syncing Sheet...' : 'Sync from Google Sheet'}
                </button>
                <button
                  type="button"
                  disabled={pushingToSheet || connectingSheets}
                  onClick={() => void handleRequestPushRosterToSheet()}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:cursor-wait disabled:opacity-65 transition-colors"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Push to Google Sheet
                </button>
              </>
            )}
            <Link
              href="/leadership/hall-of-servants"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#F0B323] bg-[#F0B323]/20 px-4 py-2 text-xs font-bold text-amber-950 hover:bg-[#F0B323]/30 transition-colors"
            >
              <Crown className="h-3.5 w-3.5 text-[#CB333B]" />
              Hall of Servants
            </Link>
            {canManageLeadership && (
              <button
                type="button"
                onClick={() => setHistoricalModalOpen(true)}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full bg-[#00A3AD] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#00868f] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                Record Historical Leader / Pioneer
              </button>
            )}
            <Link
              href="/register"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#53565A] hover:border-[#CB333B]/40"
            >
              <UserPlus className="h-3.5 w-3.5 text-[#CB333B]" />
              Public /register
            </Link>
          </div>
        </div>
      </Card>

      {/* ZET Edit Approval Confirmation Banner */}
      {approvalBanner && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-[#F0B323]/60 bg-[#FFFDF7] px-4 py-3 text-xs font-semibold text-[#7A5800] shadow-xs">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#00A3AD]" />
            <span>{approvalBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setApprovalBanner(null)}
            className="text-slate-400 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Continuity Pillar & ZET Profile Change Approval Queue */}
      <CommunityProfileApprovalsQueue />

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('approved')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              tab === 'approved'
                ? 'bg-[#00A3AD] text-white shadow-xs'
                : 'border border-gray-200 bg-white text-[#53565A]'
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" />
            Verified Community Roster ({approvedProfiles.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('pending')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              tab === 'pending'
                ? 'bg-[#CB333B] text-white shadow-xs'
                : 'border border-gray-200 bg-white text-[#53565A]'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            Pending Verification ({pendingProfiles.length})
          </button>
        </div>

        {/* Leadership Quick Filters on Verified Tab */}
        {tab === 'approved' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Members' },
                { id: 'ZET', label: '⛪ ZET' },
                { id: 'NET', label: '🇵🇭 NET' },
                { id: 'PILLAR', label: '🏛️ Pillars' },
                { id: 'PIONEER_MEMORIAM', label: '🌟 Pioneers' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setLeadershipFilter(f.id)}
                className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                  leadershipFilter === f.id
                    ? 'bg-[#CB333B] text-white'
                    : 'border border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/40'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Entity Type Quick Filters & Fuzzy Search Bar (Verified Tab) */}
      {tab === 'approved' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All Directory (${totalApprovedCount})` },
                  { id: 'couple', label: `💑 Couples (${totalCouplesCount})` },
                  {
                    id: 'clergy_religious',
                    label: `✝️ Priests & Religious (${totalClergyCount})`,
                  },
                ] as const
              ).map((ef) => (
                <button
                  key={ef.id}
                  type="button"
                  onClick={() => setEntityFilter(ef.id)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    entityFilter === ef.id
                      ? 'bg-[#00A3AD] text-white'
                      : 'border border-gray-200 bg-white text-[#53565A] hover:border-[#00A3AD]/50'
                  }`}
                >
                  {ef.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <span className="text-[11px] text-[#53565A]/75 tabular-nums">
                Showing <strong>{approvedProfiles.length}</strong> of {totalApprovedCount} directory entries
              </span>
              <ViewModeToggle
                value={viewMode}
                onChange={setViewMode}
                ariaLabel="Switch Member Roster view between Grid and List"
              />
            </div>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search roster by couple or priest name, email, parish, leadership role, or Weekend..."
              className="w-full rounded-xl border border-gray-200 bg-white pl-10 pr-9 py-2.5 text-xs shadow-2xs focus:border-[#00A3AD] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#CB333B]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      <AdaptiveWidgetCard
        title="Community Member Directory"
        category="Pillar 3 · Roster & Profiles"
        subtitle="Browse couples, priests, religious, leadership mandates, and claim status"
        icon={<UserCheck className="h-5 w-5" />}
        iconContainerClass="bg-[#00A3AD]/12 text-[#007a82]"
        accent="gold"
        metrics={[
          { value: approvedProfiles.length, label: 'Members', tone: 'teal' },
          ...(pendingProfiles.length > 0
            ? [{ value: pendingProfiles.length, label: 'Pending', tone: 'gold' as const }]
            : []),
        ]}
        modalMaxWidthClass="sm:max-w-3xl"
        inlineClassName="border-0 bg-transparent shadow-none"
      >
        <div className="p-3 sm:p-4 lg:p-0 space-y-4">
      {tab === 'pending' ? (
        pendingProfiles.length === 0 ? (
          <Card className="p-10 text-center space-y-2">
            <ShieldCheck className="mx-auto h-10 w-10 text-[#00A3AD]/60" />
            <p className="font-heading text-base font-semibold text-[#53565A]">
              No pending registrations awaiting review
            </p>
            <p className="text-xs text-[#53565A]/75">
              When new couples, priests, or religious register at <code>/register</code>, they appear here for Weekend Pillar, Community Pillar, or ZET approval.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {pendingProfiles.map((p) => {
              const reviewerPillar =
                p.memberStatus === 'candidate' ? 'Weekend Pillar' : 'Community Pillar';
              return (
                <Card key={p.id} accentStrip="orange" className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-heading text-lg font-semibold text-[#53565A]">
                        {p.displayName}
                      </h3>
                      <p className="text-xs text-[#53565A]/75">
                        {p.entityType === 'couple' ? 'Conjugal Entry' : 'Clergy / Religious'} • {p.homeParish}
                      </p>
                    </div>
                    <EntityTagButton
                      variant="orange"
                      target={{
                        kind: 'info',
                        category: 'pending vetting',
                        title: `Review: ${reviewerPillar}`,
                        subtitle: p.displayName,
                        summary: `This registration is queued for verification by ${reviewerPillar}.`,
                      }}
                    >
                      Review: {reviewerPillar}
                    </EntityTagButton>
                  </div>

                  <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3 text-xs space-y-1.5 text-[#53565A]/85">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <strong>{MEMBER_STATUS_LABELS[p.memberStatus]}</strong>
                      {p.weekendDate && (
                        <EntityTagButton
                          variant="teal"
                          target={{
                            kind: 'weekend',
                            weekendDate: p.weekendDate,
                            batchNumber: p.batchNumber,
                            label: formatWeekendName(p.weekendDate),
                          }}
                        >
                          {formatWeekendName(p.weekendDate)}
                        </EntityTagButton>
                      )}
                    </div>
                    <p>
                      <strong>Contact:</strong>{' '}
                      {p.userProvidedPhone === true
                        ? p.entityType === 'couple'
                          ? `${p.husbandPhone || p.husbandEmail || '—'} / ${p.wifePhone || p.wifeEmail || '—'}`
                          : p.clergyPhone || p.clergyEmail || '—'
                        : p.entityType === 'couple'
                        ? `${p.husbandEmail || 'Email not provided'} / ${p.wifeEmail || '—'}`
                        : p.clergyEmail || 'Email-first (RA 10173 minimized)'}
                    </p>
                    {p.sponsoringCouple && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <strong>Sponsor:</strong>
                        <EntityTagButton
                          variant="default"
                          target={{ kind: 'profile', displayName: p.sponsoringCouple }}
                        >
                          {p.sponsoringCouple}
                        </EntityTagButton>
                      </div>
                    )}
                    <p className="text-[#00A3AD]">✓ RA 10173 Privacy Consent recorded</p>
                  </div>

                  {canManageProfiles ? (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button
                        size="sm"
                        variant="teal"
                        onClick={() => approvePendingProfile(p.id)}
                        className="flex-1"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve &amp; Welcome
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => rejectPendingProfile(p.id)}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Decline
                      </Button>
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#53565A]/65">
                      Signed in as <strong>{role}</strong> — approval is restricted to Weekend Pillar, Community Pillar, or ZET.
                    </p>
                  )}
                </Card>
              );
            })}
          </div>
        )
      ) : approvedProfiles.length === 0 ? (
        <Card className="p-10 text-center space-y-2">
          <Award className="mx-auto h-10 w-10 text-slate-300" />
          <p className="font-heading text-sm font-semibold text-[#53565A]">
            No verified members match this leadership filter or search.
          </p>
        </Card>
      ) : viewMode === 'list' ? (
        <div className="min-w-0">
          {/* Desktop Responsive List Table */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-gray-200/90 bg-white">
            <table className="w-full min-w-[740px] text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 bg-[#FAF9F6] text-[11px] font-semibold text-[#53565A]/75">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-3 py-3">Vocation</th>
                  <th className="px-3 py-3">Original Weekend</th>
                  <th className="px-3 py-3">Parish / Love Circle</th>
                  <th className="px-3 py-3">Claim Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {approvedProfiles.map((p) => {
                  const mandates = getMandatesForProfile(p);
                  const canonicalName = formatProfileDirectoryName(p);
                  const primaryMandate =
                    mandates.find((m) => isMandateCurrentlyActive(m)) ?? mandates[0] ?? null;
                  const loveCircle = p.loveCircleId
                    ? loveCircles.find((lc) => lc.id === p.loveCircleId)
                    : undefined;
                  const isClaimed = Boolean(p.isClaimed || p.claimedByUid);
                  const weekendLabel = resolveProfileWeekendLabel(p) ?? '—';

                  return (
                    <tr
                      key={p.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedProfileId(p.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedProfileId(p.id);
                        }
                      }}
                      className="group cursor-pointer transition-colors hover:bg-[#FAF9F6]/90 focus:bg-[#FFF7F7] focus:outline-none"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ProfileAvatar
                            displayName={canonicalName}
                            photoPath={p.photoPath}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="font-heading text-sm font-semibold text-[#53565A] group-hover:text-[#CB333B] transition-colors truncate">
                              {canonicalName}
                            </p>
                            {primaryMandate && (
                              <p className="text-[11px] text-[#53565A]/70 truncate">
                                {ECCLESIAL_POSITION_META[primaryMandate.position].shortLabel}
                                {p.maritalStatus === 'widowed' ? ' · Solo' : ''}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-[#53565A]/85 whitespace-nowrap">
                        {p.entityType === 'clergy_religious' ? 'Priest / Religious' : 'Married Couple'}
                      </td>
                      <td className="px-3 py-3 font-medium text-[#007a82] tabular-nums whitespace-nowrap">
                        {weekendLabel}
                      </td>
                      <td className="px-3 py-3">
                        <p className="text-[#53565A] truncate max-w-[220px]">
                          {p.homeParish || 'Diocese of Parañaque'}
                        </p>
                        {loveCircle && (
                          <p className="text-[11px] font-medium text-[#CB333B]/85 truncate max-w-[220px]">
                            {loveCircle.name}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            isClaimed ? 'text-emerald-700' : 'text-[#A6780D]'
                          }`}
                        >
                          {isClaimed ? 'Claimed' : 'Unclaimed'}
                        </span>
                      </td>
                      <td
                        className="px-4 py-3 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {canIssueClaimInvites && !isClaimed && (
                            <button
                              type="button"
                              onClick={() => setClaimInviteProfile(p)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#F0B323] bg-[#F0B323]/15 px-2.5 py-1 text-[11px] font-semibold text-[#7A5800] hover:bg-[#F0B323]/30 transition-colors"
                            >
                              <KeyRound className="h-3 w-3" />
                              Claim Link
                            </button>
                          )}
                          {(canEditRoster || claimedProfileId === p.id) && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProfile(p);
                                setMemberModalOpen(true);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#53565A] hover:border-[#00A3AD] hover:text-[#007a82] transition-colors"
                            >
                              <Edit3 className="h-3 w-3" />
                              Edit
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Scannable List Rows */}
          <div className="md:hidden divide-y divide-gray-100 rounded-2xl border border-gray-200/90 bg-white overflow-hidden">
            {approvedProfiles.map((p) => {
              const canonicalName = formatProfileDirectoryName(p);
              const loveCircle = p.loveCircleId
                ? loveCircles.find((lc) => lc.id === p.loveCircleId)
                : undefined;
              const isClaimed = Boolean(p.isClaimed || p.claimedByUid);
              const weekendLabel = resolveProfileWeekendLabel(p);

              return (
                <div
                  key={p.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedProfileId(p.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedProfileId(p.id);
                    }
                  }}
                  className="flex flex-col gap-2 p-4 cursor-pointer transition-colors hover:bg-[#FAF9F6]"
                >
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <ProfileAvatar
                        displayName={canonicalName}
                        photoPath={p.photoPath}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-heading text-sm font-semibold text-[#53565A] truncate">
                          {canonicalName}
                        </p>
                        <p className="text-[11px] text-[#53565A]/75 truncate">
                          {p.entityType === 'clergy_religious' ? 'Priest / Religious' : 'Married Couple'}
                          {weekendLabel ? ` · ${weekendLabel}` : ''}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-[11px] font-semibold ${
                        isClaimed ? 'text-emerald-700' : 'text-[#A6780D]'
                      }`}
                    >
                      {isClaimed ? 'Claimed' : 'Unclaimed'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pl-10 text-[11px] text-[#53565A]/80">
                    <span className="min-w-0 truncate">
                      {p.homeParish || 'Diocese of Parañaque'}
                      {loveCircle ? ` · ${loveCircle.name}` : ''}
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      {canIssueClaimInvites && !isClaimed && (
                        <button
                          type="button"
                          onClick={() => setClaimInviteProfile(p)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#F0B323] bg-[#F0B323]/15 px-2 py-1 text-[11px] font-semibold text-[#7A5800]"
                        >
                          <KeyRound className="h-3 w-3" />
                          Claim Link
                        </button>
                      )}
                      {(canEditRoster || claimedProfileId === p.id) && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProfile(p);
                            setMemberModalOpen(true);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-[#53565A]"
                        >
                          <Edit3 className="h-3 w-3" />
                          Edit
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {approvedProfiles.map((p) => {
            const mandates = getMandatesForProfile(p);
            const canonicalName = formatProfileDirectoryName(p);
            const primaryMandate =
              mandates.find((m) => isMandateCurrentlyActive(m)) ?? mandates[0] ?? null;
            const loveCircle = p.loveCircleId
              ? loveCircles.find((lc) => lc.id === p.loveCircleId)
              : undefined;
            const hasPioneer = mandates.some((m) => m.isPioneer);
            const weekendLabel = resolveProfileWeekendLabel(p);

            return (
              <Card
                key={p.id}
                accentStrip="teal"
                role="button"
                tabIndex={0}
                onClick={() => setSelectedProfileId(p.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedProfileId(p.id);
                  }
                }}
                className={`group p-4 flex flex-col justify-between gap-3 hover:border-[#00A3AD]/60 ${CLICKABLE_CARD_CLASS}`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ProfileAvatar
                        displayName={canonicalName}
                        photoPath={p.photoPath}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <h3 className="font-heading text-sm font-semibold text-[#53565A] group-hover:text-[#007a82] transition-colors leading-snug truncate">
                          {canonicalName}
                        </h3>
                        <p className="text-[11px] text-[#53565A]/75 truncate">
                          {p.homeParish || 'Diocese of Parañaque'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                      {p.maritalStatus === 'widowed' && (
                        <EntityTagButton
                          variant="purple"
                          target={{
                            kind: 'info',
                            category: 'memorial continuity',
                            title: 'Solo Encountered / In Memoriam',
                            subtitle: canonicalName,
                            tags: [
                              {
                                label: 'Open Profile',
                                variant: 'teal',
                                target: { kind: 'profile', profileId: p.id },
                              },
                            ],
                          }}
                        >
                          🕊️ Solo
                        </EntityTagButton>
                      )}
                      <EntityTagButton
                        variant={p.isClaimed || Boolean(p.claimedByUid) ? 'emerald' : 'yellow'}
                        target={{
                          kind: 'profile',
                          profileId: p.id,
                          displayName: canonicalName,
                        }}
                      >
                        {p.isClaimed || Boolean(p.claimedByUid) ? 'Claimed' : 'Unclaimed'}
                      </EntityTagButton>
                    </div>
                  </div>

                  {/* Minimalist Clickable Tags Row */}
                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {weekendLabel && (
                      <EntityTagButton
                        variant="teal"
                        target={{
                          kind: 'weekend',
                          weekendDate: p.weekendDate,
                          batchNumber: p.batchNumber,
                          label: weekendLabel,
                        }}
                      >
                        {weekendLabel}
                      </EntityTagButton>
                    )}

                    {loveCircle && (
                      <EntityTagButton
                        variant="red"
                        target={{
                          kind: 'love_circle',
                          loveCircleId: loveCircle.id,
                          name: loveCircle.name,
                        }}
                      >
                        {loveCircle.name}
                      </EntityTagButton>
                    )}

                    {primaryMandate && (() => {
                      const meta = ECCLESIAL_POSITION_META[primaryMandate.position];
                      const active = isMandateCurrentlyActive(primaryMandate);
                      return (
                        <EntityTagButton
                          variant={active ? 'red' : 'slate'}
                          target={{
                            kind: 'dossier',
                            profileId: p.id,
                            mandateId: primaryMandate.id,
                          }}
                        >
                          {meta.icon} {active ? 'Active' : 'Past'} {meta.shortLabel}
                        </EntityTagButton>
                      );
                    })()}

                    {hasPioneer && (
                      <EntityTagButton
                        variant="gold"
                        target={{ kind: 'dossier', profileId: p.id }}
                      >
                        🌟 Pioneer
                      </EntityTagButton>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2">
                  <CardViewDetailsCue label="View profile" />
                  <div className="flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    {canIssueClaimInvites && !p.isClaimed && !p.claimedByUid && (
                      <button
                        type="button"
                        onClick={() => setClaimInviteProfile(p)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#F0B323] bg-[#F0B323]/15 px-2.5 py-1 text-[11px] font-semibold text-[#7A5800] hover:bg-[#F0B323]/30 transition-colors"
                      >
                        <KeyRound className="h-3 w-3" />
                        Generate Claim Link
                      </button>
                    )}
                    {(canEditRoster || claimedProfileId === p.id) && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProfile(p);
                          setMemberModalOpen(true);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#53565A] hover:border-[#00A3AD] hover:text-[#007a82] transition-colors"
                      >
                        <Edit3 className="h-3 w-3" />
                        Edit
                      </button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
        </div>
      </AdaptiveWidgetCard>

      {/* Full Profile Details Modal (Opened by clicking any couple or priest card) */}
      <RosterProfileDetailModal
        open={Boolean(selectedProfile)}
        onClose={() => setSelectedProfileId(null)}
        profile={selectedProfile}
        mandates={selectedProfile ? getMandatesForProfile(selectedProfile) : []}
        onEdit={(p) => {
          setEditingProfile(p);
          setMemberModalOpen(true);
        }}
        onOpenDossier={(p) => setDossierProfile(p)}
        onDelete={(p) => deleteCommunityProfile(p.id)}
        onGenerateClaimInvite={(p) => setClaimInviteProfile(p)}
      />

      {/* 1-to-1 Leadership-Issued 7-Day Claim Invite Modal */}
      <ClaimInviteModal
        profile={claimInviteProfile}
        onClose={() => setClaimInviteProfile(null)}
      />

      {/* Add / Edit Roster Member Modal */}
      <RosterMemberModal
        open={memberModalOpen}
        onClose={() => {
          setMemberModalOpen(false);
          setEditingProfile(null);
        }}
        editingProfile={editingProfile}
        onSubmittedForApproval={(msg) => {
          setApprovalBanner(msg);
          setTimeout(() => setApprovalBanner(null), 8000);
        }}
      />

      {/* Member Leadership Dossier Modal */}
      <ProfileDossierModal
        open={Boolean(dossierProfile)}
        onClose={() => setDossierProfile(null)}
        profile={dossierProfile}
      />

      {/* Record Historical Leader / Pioneer Modal */}
      <EcclesialMandateModal
        open={historicalModalOpen}
        onClose={() => setHistoricalModalOpen(false)}
        historicalMode
      />

      {/* Mandatory Confirmation Modal before writing Roster to Google Sheets */}
      <GoogleSheetsWriteConfirmModal
        open={pushConfirmOpen}
        title="Push Community Roster to Google Sheet?"
        spreadsheetLabel="WWME DOP Master Directory Google Sheet"
        tabsLabel="Couples Directory & Priests & Religious (+ Audit_Logs)"
        summaryLines={[
          `Upserts ${exportableProfiles.length} active & pending community profiles from the portal.`,
          'Phone numbers and home addresses are excluded by default under RA 10173 Data Minimization.',
          'Matching Profile IDs are updated in place without creating duplicates.',
        ]}
        previewItems={exportableProfiles.map((p) => p.displayName)}
        busy={pushingToSheet}
        onConfirm={() => void handleConfirmPushRosterToSheet()}
        onCancel={() => setPushConfirmOpen(false)}
      />
    </div>
  );
}

export default function MemberRosterVerificationPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl py-12 text-center text-xs text-[#53565A]/70">
          Loading community roster...
        </div>
      }
    >
      <MemberRosterVerificationContent />
    </Suspense>
  );
}
