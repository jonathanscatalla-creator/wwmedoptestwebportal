'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Church,
  Heart,
  KeyRound,
  Plus,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  Button,
  Card,
  Input,
  StatCard,
  WwmeWatermark,
} from '@/components/ui/primitives';
import { ReadOnlyBadge } from '@/components/auth/PermissionGate';
import { CoupleProfileCard } from '@/components/profiles/CoupleProfileCard';
import { ReligiousProfileCard } from '@/components/profiles/ReligiousProfileCard';
import { ClaimInviteModal } from '@/components/profiles/ClaimInviteModal';
import { ProfileFormDrawer } from '@/components/profiles/ProfileFormDrawer';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import type { CommunityProfile, ProfileEntityType } from '@/types/communio';

export default function CommunityProfilesPage() {
  const {
    role,
    canManageProfiles,
    canViewSensitiveHealth,
    canResetClaim,
  } = usePermissions();

  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const addCommunityProfile = useCommunioStore((s) => s.addCommunityProfile);
  const updateCommunityProfile = useCommunioStore((s) => s.updateCommunityProfile);
  const generateProfileClaimToken = useCommunioStore((s) => s.generateProfileClaimToken);
  const unlinkClaimedProfile = useCommunioStore((s) => s.unlinkClaimedProfile);

  const [entityFilter, setEntityFilter] = useState<'all' | ProfileEntityType>('all');
  const [claimFilter, setClaimFilter] = useState<'all' | 'claimed' | 'unclaimed'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<CommunityProfile | null>(null);
  const [inviteProfileId, setInviteProfileId] = useState<string | null>(null);

  const coupleCount = useMemo(
    () => communityProfiles.filter((p) => p.entityType === 'couple').length,
    [communityProfiles]
  );
  const clergyCount = useMemo(
    () => communityProfiles.filter((p) => p.entityType === 'clergy_religious').length,
    [communityProfiles]
  );
  const claimedCount = useMemo(
    () => communityProfiles.filter((p) => p.isClaimed).length,
    [communityProfiles]
  );

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return communityProfiles.filter((p) => {
      if (entityFilter !== 'all' && p.entityType !== entityFilter) return false;
      if (claimFilter === 'claimed' && !p.isClaimed) return false;
      if (claimFilter === 'unclaimed' && p.isClaimed) return false;
      if (!q) return true;
      return (
        p.displayName.toLowerCase().includes(q) ||
        p.homeParish.toLowerCase().includes(q) ||
        (p.vicariate?.toLowerCase().includes(q) ?? false) ||
        (p.husbandFirstName?.toLowerCase().includes(q) ?? false) ||
        (p.wifeFirstName?.toLowerCase().includes(q) ?? false) ||
        (p.clergyFullName?.toLowerCase().includes(q) ?? false) ||
        (p.religiousOrder?.toLowerCase().includes(q) ?? false) ||
        (p.batchNumber ? `batch ${p.batchNumber}`.includes(q) : false)
      );
    });
  }, [communityProfiles, entityFilter, claimFilter, searchQuery]);

  const inviteProfile = inviteProfileId
    ? communityProfiles.find((p) => p.id === inviteProfileId) ?? null
    : null;

  const handleSendClaimInvite = (profile: CommunityProfile) => {
    if (!profile.claimToken) {
      generateProfileClaimToken(profile.id);
    }
    setInviteProfileId(profile.id);
  };

  const handleSaveProfile = (
    payload: Omit<CommunityProfile, 'id' | 'updatedAt'>,
    editingId?: string
  ) => {
    if (!canManageProfiles) return;
    if (editingId) {
      updateCommunityProfile(editingId, payload);
    } else {
      addCommunityProfile(payload);
    }
  };

  return (
    <div className="space-y-6">
      {/* Branded Hero Header */}
      <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-56 w-56" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#CB333B]">
              RA 10173 Privacy-Compliant Community Directory
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <h1 className="font-heading text-2xl font-semibold tracking-tight text-[#53565A] sm:text-3xl">
                Conjugal &amp; Clergy/Religious Profiles
              </h1>
              <ReadOnlyBadge module="profiles" />
            </div>
            <p className="mt-1.5 max-w-2xl text-sm text-[#53565A]/80">
              Each married or candidate couple is stewarded as <strong>1 unified conjugal entry</strong>, and each priest or religious brother/sister as <strong>1 individual entry</strong>. Primary data-entry authority is held by the Weekend Pillar, Continuity Pillar, and ZET.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/claim"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#F0B323] px-4 py-2 text-xs font-semibold text-slate-900 shadow-xs transition-colors hover:bg-[#D89E1A]"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#CB333B]" />
              Claim Your Entry (/claim)
            </Link>
            <Link
              href="/my-profile"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full border-2 border-[#CB333B] bg-white px-4 py-2 text-xs font-semibold text-[#CB333B] transition-colors hover:bg-red-50"
            >
              <UserCheck className="h-3.5 w-3.5" />
              {role === 'zet_priest' ? 'My WWME Profile' : 'Our WWME Profile'}
            </Link>
            {canManageProfiles && (
              <Button
                variant="primary"
                size="md"
                onClick={() => {
                  setEditingProfile(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Add Entry
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Conjugal Couple Entries"
          value={`${coupleCount} Couples`}
          subtext="1 unified record per marriage"
          icon={<Heart className="h-5 w-5" />}
          accent="red"
        />
        <StatCard
          label="Clergy & Religious"
          value={`${clergyCount} Entries`}
          subtext="Priests, Deacons, Brothers & Sisters"
          icon={<Church className="h-5 w-5" />}
          accent="yellow"
        />
        <StatCard
          label="Self-Service Claimed"
          value={`${claimedCount}/${communityProfiles.length}`}
          subtext={`${communityProfiles.length - claimedCount} awaiting couple/clergy claim`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="teal"
        />
        <StatCard
          label="Privacy & Field Masking"
          value={canViewSensitiveHealth ? 'Care Access' : 'Health Masked'}
          subtext={
            canResetClaim
              ? 'ZET Master Credentials Active'
              : canManageProfiles
                ? 'Primary Data-Entry Authority'
                : 'Board View-Only (RA 10173)'
          }
          icon={<ShieldCheck className="h-5 w-5" />}
          accent="orange"
        />
      </div>

      {/* Filter & Search Bar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#53565A]/50" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search couple name, priest/religious, parish, or batch #..."
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `All (${communityProfiles.length})` },
                { id: 'couple', label: `Couples (${coupleCount})` },
                { id: 'clergy_religious', label: `Clergy & Religious (${clergyCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setEntityFilter(tab.id)}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  entityFilter === tab.id
                    ? 'bg-[#CB333B] text-white shadow-xs'
                    : 'border border-gray-200 bg-[#FAFAF8] text-[#53565A] hover:border-[#CB333B]/40'
                }`}
              >
                {tab.label}
              </button>
            ))}

            <span className="hidden sm:inline text-gray-300">|</span>

            {(
              [
                { id: 'all', label: 'Any Claim Status' },
                { id: 'claimed', label: 'Claimed' },
                { id: 'unclaimed', label: 'Unclaimed' },
              ] as const
            ).map((cf) => (
              <button
                key={cf.id}
                type="button"
                onClick={() => setClaimFilter(cf.id)}
                className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  claimFilter === cf.id
                    ? 'bg-[#00A3AD] text-white shadow-xs'
                    : 'border border-gray-200 bg-white text-[#53565A] hover:border-[#00A3AD]/50'
                }`}
              >
                {cf.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Profile Cards Grid */}
      {filteredProfiles.length === 0 ? (
        <Card className="p-10 text-center">
          <Users className="mx-auto h-10 w-10 text-[#53565A]/35" />
          <p className="mt-3 font-heading text-base font-semibold text-[#53565A]">
            No matching community entries
          </p>
          <p className="mt-1 text-xs text-[#53565A]/75">
            Adjust your search or filter chips, or add a new couple or clergy/religious entry.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 fold-hinge-safe">
          {filteredProfiles.map((p) => {
            const lc = loveCircles.find((c) => c.id === p.loveCircleId);
            if (p.entityType === 'clergy_religious') {
              return (
                <ReligiousProfileCard
                  key={p.id}
                  profile={p}
                  canEdit={canManageProfiles}
                  canResetClaim={canResetClaim}
                  onEdit={(prof) => {
                    setEditingProfile(prof);
                    setFormOpen(true);
                  }}
                  onSendClaimInvite={handleSendClaimInvite}
                  onUnlinkClaim={unlinkClaimedProfile}
                />
              );
            }
            return (
              <CoupleProfileCard
                key={p.id}
                profile={p}
                loveCircleName={lc?.name}
                canEdit={canManageProfiles}
                canViewHealth={canViewSensitiveHealth}
                canResetClaim={canResetClaim}
                onEdit={(prof) => {
                  setEditingProfile(prof);
                  setFormOpen(true);
                }}
                onSendClaimInvite={handleSendClaimInvite}
                onUnlinkClaim={unlinkClaimedProfile}
              />
            );
          })}
        </div>
      )}

      {/* Claim Invitation Modal */}
      <ClaimInviteModal
        profile={inviteProfile}
        onClose={() => setInviteProfileId(null)}
      />

      {/* Add / Edit Profile Drawer */}
      <ProfileFormDrawer
        open={formOpen}
        editingProfile={editingProfile}
        loveCircles={loveCircles}
        activeRole={role}
        onClose={() => {
          setFormOpen(false);
          setEditingProfile(null);
        }}
        onSave={handleSaveProfile}
      />
    </div>
  );
}
