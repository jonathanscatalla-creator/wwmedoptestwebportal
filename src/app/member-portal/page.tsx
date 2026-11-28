'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Crown,
  Heart,
  MapPin,
  UserCog,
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
import { DOP_PARISHES } from '@/lib/parishes';
import {
  formatWeekendTitleName,
  getDaysUntilWeekend,
  getNextUpcomingWeekend,
} from '@/lib/utils';
import type { ClaimableBoardRole } from '@/types/communio';

export default function EncounteredMemberPortalPage() {
  const weekends = useCommunioStore((s) => s.weekends);
  const scheduleItems = useCommunioStore((s) => s.scheduleItems);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const authEmail = useCommunioStore((s) => s.authEmail);
  const submitBoardAccountClaim = useCommunioStore((s) => s.submitBoardAccountClaim);

  const [selectedWeekendId, setSelectedWeekendId] = useState<string>(
    getNextUpcomingWeekend(weekends)?.id ?? weekends[0]?.id ?? ''
  );
  const [showBoardClaimForm, setShowBoardClaimForm] = useState(false);
  const [claimName, setClaimName] = useState('');
  const [claimEmail, setClaimEmail] = useState(authEmail || '');
  const [claimParish, setClaimParish] = useState<string>(DOP_PARISHES[0]);
  const [claimRole, setClaimRole] = useState<ClaimableBoardRole>('pillar_weekend');
  const [claimReason, setClaimReason] = useState('');
  const [claimSent, setClaimSent] = useState(false);

  const myProfile =
    communityProfiles.find((p) => p.id === claimedProfileId) ?? communityProfiles[0];
  const nextUpcoming = getNextUpcomingWeekend(weekends);
  const daysToNext = nextUpcoming ? getDaysUntilWeekend(nextUpcoming.startDate) : null;
  const selectedWeekend = weekends.find((w) => w.id === selectedWeekendId) ?? weekends[0];
  const selectedSchedule = scheduleItems.filter((s) => s.weekendId === selectedWeekend?.id);

  const handleSubmitBoardClaim = (e: FormEvent) => {
    e.preventDefault();
    if (!claimName.trim() || !claimEmail.trim()) return;
    submitBoardAccountClaim({
      applicantName: claimName.trim(),
      email: claimEmail.trim().toLowerCase(),
      homeParish: claimParish,
      claimedRole: claimRole,
      justification: claimReason.trim() || 'Requesting Board / Pillar access for ZET approval.',
    });
    setClaimSent(true);
    setShowBoardClaimForm(false);
    setClaimName('');
    setClaimReason('');
  };

  return (
    <div className="space-y-6">
      {/* Warm Member Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-52 w-52" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge variant="yellow">
              <Heart className="h-3.5 w-3.5 text-[#CB333B]" />
              WWME DOP Encountered Community Portal
            </Badge>
            <h1 className="mt-2 font-heading text-2xl font-semibold text-[#53565A] sm:text-3xl">
              Weekend Schedules &amp; My Profile
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[#53565A]/80">
              Stay updated with upcoming Diocese of Parañaque Marriage Encounter Weekend schedules and keep your own couple or personal profile up to date.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/my-profile">
              <Button variant="primary">
                <UserCog className="h-4 w-4 text-[#F0B323]" />
                Edit My Own Profile
              </Button>
            </Link>
            <Button variant="outline" onClick={() => setShowBoardClaimForm((v) => !v)}>
              <Crown className="h-4 w-4 text-[#CB333B]" />
              Request Board / Pillar Role
            </Button>
          </div>
        </div>
      </div>

      {claimSent && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Your Board / Pillar role request has been sent to the Zone Ecclesial Team (ZET) for approval.
        </div>
      )}

      {/* Optional Board / Pillar Access Request Form (routed to ZET Approvals) */}
      {showBoardClaimForm && (
        <Card accentStrip="yellow">
          <CardHeader>
            <CardTitle>Request Board / Pillar Account Verification</CardTitle>
            <CardDescription>
              If you have been appointed to a WWME DOP Board Pillar, submit your claim below for ZET review and approval.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmitBoardClaim} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                required
                value={claimName}
                onChange={(e) => setClaimName(e.target.value)}
                placeholder="Couple or Priest Name (e.g., Juan❤️Maria)"
              />
              <Input
                type="email"
                required
                value={claimEmail}
                onChange={(e) => setClaimEmail(e.target.value)}
                placeholder="Account Email"
              />
              <Select
                value={claimRole}
                onChange={(e) => setClaimRole(e.target.value as ClaimableBoardRole)}
              >
                <option value="pillar_weekend">Pre-Weekend / Weekend Pillar</option>
                <option value="pillar_continuity">Post-Weekend / Continuity Pillar</option>
                <option value="pillar_finance">Finance Pillar</option>
                <option value="pillar_secretariat">Secretariat Pillar</option>
                <option value="safeguarding">Safeguarding Officer</option>
                <option value="zet_priest">ZET Priest / Spiritual Director</option>
              </Select>
              <Select
                value={claimParish}
                onChange={(e) => setClaimParish(e.target.value)}
              >
                {DOP_PARISHES.map((parish) => (
                  <option key={parish} value={parish}>
                    {parish}
                  </option>
                ))}
              </Select>
              <Textarea
                value={claimReason}
                onChange={(e) => setClaimReason(e.target.value)}
                placeholder="Notes for ZET (e.g., appointed Pillar Couple for 2026–2028 term)..."
                className="sm:col-span-2"
              />
              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button type="button" variant="ghost" onClick={() => setShowBoardClaimForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Submit to ZET for Approval
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Main Content: Weekend Schedules + Own Profile Card */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 cols: WWME DOP Weekend Schedules */}
        <div className="space-y-4 lg:col-span-2">
          <Card accentStrip="red">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-[#CB333B]" />
                    WWME DOP Weekend Schedules
                  </CardTitle>
                  <CardDescription>
                    Upcoming and past Diocese of Parañaque Marriage Encounter Weekends.
                  </CardDescription>
                </div>
                {nextUpcoming && daysToNext !== null && (
                  <Badge variant="yellow">
                    <CalendarClock className="h-3.5 w-3.5 text-[#CB333B]" />
                    {daysToNext} days to {formatWeekendTitleName(nextUpcoming.startDate)}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {weekends.map((w) => {
                const isSelected = w.id === selectedWeekend?.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setSelectedWeekendId(w.id)}
                    className={`w-full rounded-xl border p-4 text-left transition-colors ${
                      isSelected
                        ? 'border-[#CB333B] bg-red-50/40'
                        : 'border-gray-100 bg-[#FAFAF8] hover:border-gray-300'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-heading text-base font-semibold text-[#53565A]">
                        {formatWeekendTitleName(w.startDate)} Weekend
                      </h3>
                      <Badge variant={w.status === 'completed' ? 'emerald' : 'yellow'}>
                        {w.status === 'completed' ? 'Completed' : 'Upcoming'}
                      </Badge>
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#53565A]/80">
                      <MapPin className="h-3.5 w-3.5 text-[#CB333B]" />
                      {w.venueName} • {w.startDate} to {w.endDate}
                    </p>
                    <p className="mt-1 text-xs text-[#53565A]/70">{w.theme}</p>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          {selectedWeekend && (
            <Card accentStrip="teal">
              <CardHeader>
                <CardTitle>
                  Schedule Overview — {formatWeekendTitleName(selectedWeekend.startDate)} Weekend
                </CardTitle>
                <CardDescription>
                  Read-only AO2019 Weekend schedule highlights for praying along with the Weekend.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {selectedSchedule.length === 0 ? (
                  <p className="text-xs text-[#53565A]/70">
                    Detailed talk schedule for this Weekend will be posted closer to the Weekend dates.
                  </p>
                ) : (
                  selectedSchedule.slice(0, 12).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 bg-[#FAFAF8] px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Badge variant="neutral">Day {item.dayNumber}</Badge>
                        <span className="font-semibold text-[#CB333B] shrink-0">
                          {item.scheduledTime}
                        </span>
                        <span className="truncate font-medium text-[#53565A]">
                          {item.activityTitle}
                        </span>
                      </div>
                      {item.dialogueMinutes > 0 && (
                        <span className="shrink-0 text-[11px] text-[#00A3AD]">
                          {item.dialogueMinutes}m dialogue
                        </span>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right col: My Own Profile Summary */}
        <Card accentStrip="yellow" className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCog className="h-4 w-4 text-[#CB333B]" />
              My Own Profile
            </CardTitle>
            <CardDescription>
              Update your contact numbers, home parish, wedding anniversary, and privacy preferences anytime.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {myProfile ? (
              <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-4 space-y-1.5 text-xs text-[#53565A]">
                <p className="font-heading text-base font-semibold text-[#53565A]">
                  {myProfile.displayName}
                </p>
                <p>{myProfile.homeParish}</p>
                {myProfile.vicariate && <p className="text-[#53565A]/70">{myProfile.vicariate}</p>}
                {myProfile.husbandEmail && (
                  <p className="text-[#00A3AD] font-medium">{myProfile.husbandEmail}</p>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#53565A]/75">
                Signed in as <strong>{authEmail || 'Encountered Member'}</strong>.
              </p>
            )}
            <Link href="/my-profile" className="block">
              <Button variant="primary" className="w-full">
                Update My Profile <ArrowRight className="h-4 w-4 text-[#F0B323]" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
