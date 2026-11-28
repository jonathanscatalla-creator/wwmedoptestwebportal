'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  WwmeWatermark,
} from '@/components/ui/primitives';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { MEMBER_STATUS_LABELS } from '@/lib/profiles-seed';

function MemberRosterVerificationContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'pending' ? 'pending' : 'approved';
  const [tab, setTab] = useState<'approved' | 'pending'>(initialTab);

  useEffect(() => {
    if (searchParams.get('tab') === 'pending') setTab('pending');
  }, [searchParams]);

  const { canManageProfiles, role } = usePermissions();
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const approvePendingProfile = useCommunioStore((s) => s.approvePendingProfile);
  const rejectPendingProfile = useCommunioStore((s) => s.rejectPendingProfile);

  const pendingProfiles = useMemo(
    () => communityProfiles.filter((p) => p.approvalStatus === 'pending_review'),
    [communityProfiles]
  );
  const approvedProfiles = useMemo(
    () => communityProfiles.filter((p) => p.approvalStatus !== 'pending_review' && p.approvalStatus !== 'rejected'),
    [communityProfiles]
  );

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-52 w-52" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#CB333B]">
              Diocese of Parañaque Member Roster &amp; Vetting
            </p>
            <h1 className="mt-1 font-heading text-2xl font-semibold text-[#53565A] sm:text-3xl">
              Community Roster &amp; Registration Review
            </h1>
            <p className="mt-1 text-sm text-[#53565A]/80">
              Weekend Pillar reviews incoming Candidates; Continuity Pillar reviews Encountered Couples &amp; Clergy; ZET holds master approval authority.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/register"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#CB333B] px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#B02A31]"
            >
              <UserPlus className="h-3.5 w-3.5 text-[#F0B323]" />
              Open Public /register
            </Link>
            <Link
              href="/profiles"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-[#53565A] hover:border-[#CB333B]/40 hover:text-[#CB333B]"
            >
              <Users className="h-3.5 w-3.5" />
              Full Profile Cards
            </Link>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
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
      </div>

      {tab === 'pending' ? (
        pendingProfiles.length === 0 ? (
          <Card className="p-10 text-center space-y-2">
            <ShieldCheck className="mx-auto h-10 w-10 text-[#00A3AD]/60" />
            <p className="font-heading text-base font-semibold text-[#53565A]">
              No pending registrations awaiting review
            </p>
            <p className="text-xs text-[#53565A]/75">
              When new couples, priests, or religious register at <code>/register</code>, they appear here for Weekend Pillar, Continuity Pillar, or ZET approval.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {pendingProfiles.map((p) => {
              const reviewerPillar =
                p.memberStatus === 'candidate' ? 'Weekend Pillar' : 'Continuity Pillar';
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
                    <Badge variant="orange">Review: {reviewerPillar}</Badge>
                  </div>

                  <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3 text-xs space-y-1 text-[#53565A]/85">
                    <p>
                      <strong>Status:</strong> {MEMBER_STATUS_LABELS[p.memberStatus]}
                      {p.batchNumber ? ` • Batch ${p.batchNumber}` : ''}
                    </p>
                    <p>
                      <strong>Contact:</strong>{' '}
                      {p.entityType === 'couple'
                        ? `${p.husbandPhone || '—'} / ${p.wifePhone || '—'}`
                        : p.clergyPhone || '—'}
                    </p>
                    {p.sponsoringCouple && (
                      <p>
                        <strong>Sponsor:</strong> {p.sponsoringCouple}
                      </p>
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
                      Signed in as <strong>{role}</strong> — approval is restricted to Weekend Pillar, Continuity Pillar, or ZET.
                    </p>
                  )}
                </Card>
              );
            })}
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {approvedProfiles.map((p) => (
            <Card key={p.id} accentStrip="teal" className="p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-heading text-base font-semibold text-[#53565A]">
                  {p.displayName}
                </h3>
                <Badge variant="emerald">Verified</Badge>
              </div>
              <p className="text-xs text-[#53565A]/75">
                {p.homeParish} {p.vicariate ? `• ${p.vicariate}` : ''}
              </p>
              <p className="text-xs text-[#00A3AD] font-medium">
                {MEMBER_STATUS_LABELS[p.memberStatus]}
                {p.batchNumber ? ` • Batch ${p.batchNumber}` : ''}
              </p>
            </Card>
          ))}
        </div>
      )}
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

