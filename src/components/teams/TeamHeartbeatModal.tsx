'use client';

import { useEffect, useState } from 'react';
import {
  Award,
  CalendarClock,
  CheckCircle2,
  Heart,
  Mail,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { Button, Textarea } from '@/components/ui/primitives';
import type { TeamHeartbeatRow } from '@/lib/teams-pillar-sync';

interface TeamHeartbeatModalProps {
  open: boolean;
  team: TeamHeartbeatRow | null;
  canManage: boolean;
  onClose: () => void;
  onSendWarmCheckIn: (
    team: TeamHeartbeatRow,
    message: string,
    ccZet: boolean
  ) => Promise<void> | void;
}

export function TeamHeartbeatModal(props: TeamHeartbeatModalProps) {
  const { open, onClose } = props;

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open || !props.team) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Presenting Team Heartbeat Profile"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
      >
        <TeamHeartbeatBody key={props.team.id} {...props} team={props.team} />
      </div>
    </div>
  );
}

function TeamHeartbeatBody({
  team,
  canManage,
  onClose,
  onSendWarmCheckIn,
}: Omit<TeamHeartbeatModalProps, 'team'> & { team: TeamHeartbeatRow }) {
  const defaultMsg = team.needsRechargeFlag
    ? `Warmest love and prayers, ${team.displayName}! We miss serving with you and would love to invite you to our upcoming Daylong Team Enrichment & Dialogue Journey refresher so we can recharge together.`
    : team.missedMeetingsFlag
      ? `Warm greetings, ${team.displayName}! Thinking of you and praying for your family — we would love to welcome you at our next Diocesan Team Community Meeting for 10/10 Emmaus sharing.`
      : `Thank you for your joyful witness, ${team.displayName}! Praying for you and checking in to see how we can accompany you this season.`;

  const [showComposer, setShowComposer] = useState(false);
  const [message, setMessage] = useState(defaultMsg);
  const [ccZet, setCcZet] = useState(false);
  const [sending, setSending] = useState(false);
  const [sentNotice, setSentNotice] = useState<string | null>(null);

  const handleSend = async () => {
    if (!canManage || !message.trim()) return;
    setSending(true);
    try {
      await onSendWarmCheckIn(team, message.trim(), ccZet);
      setShowComposer(false);
      setSentNotice(
        ccZet
          ? `Warm check-in dispatched for ${team.displayName} (CC: ZET).`
          : `Warm check-in dispatched for ${team.displayName}.`
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-gray-200 bg-[#FAFAF8] px-5 py-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#53565A]/70">
            Keeping Hearts Burning · {team.entityType === 'priest' ? 'Presenting Priest' : 'Presenting Couple'}
          </p>
          <h2 className="mt-0.5 font-heading text-lg font-medium text-[#53565A] truncate">
            {team.displayName}
          </h2>
          <p className="text-xs text-[#53565A]/70">{team.homeParish}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/40 hover:text-[#CB333B]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {sentNotice && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            {sentNotice}
          </div>
        )}

        {/* Pastoral Summary Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3">
            <p className="text-[11px] text-[#53565A]/70">Sets Written</p>
            <p className="mt-1 text-sm font-semibold text-[#53565A]">
              {team.setsWritten.length > 0
                ? team.setsWritten.map((s) => s.replace('set_', 'Set ')).join(', ')
                : 'Priest Talks'}
            </p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3">
            <p className="text-[11px] text-[#53565A]/70">Last Presented</p>
            <p className="mt-1 text-sm font-semibold text-[#53565A] tabular-nums">
              {team.lastPresentedDate || 'Not logged'}
            </p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3">
            <p className="text-[11px] text-[#53565A]/70">Team Meetings</p>
            <p className="mt-1 text-sm font-semibold text-[#53565A] tabular-nums">
              {team.teamMeetingsAttended} / {team.totalRecentMeetings}
            </p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3">
            <p className="text-[11px] text-[#53565A]/70">Next Scheduled</p>
            <p className="mt-1 text-sm font-semibold text-[#53565A]">
              {team.nextScheduledWeekend || 'Open'}
            </p>
          </div>
        </div>

        {/* Gentle Pastoral Recharge / Connection Note */}
        {(team.needsRechargeFlag || team.missedMeetingsFlag) && (
          <div className="rounded-xl border border-[#F0B323]/60 bg-[#FFFDF6] p-4 space-y-1.5 text-xs text-[#53565A]">
            <p className="font-semibold text-[#53565A] flex items-center gap-1.5">
              <Heart className="h-4 w-4 text-[#CB333B]" />
              Gentle Shepherding Invitation
            </p>
            {team.needsRechargeFlag && (
              <p>
                Time to Recharge: Last presented{' '}
                <strong className="tabular-nums">{team.monthsSinceLastPresented} months ago</strong>.
                Invite them warmly to a <strong>Daylong Team Enrichment</strong> or{' '}
                <strong>Dialogue Journey (LCDJ)</strong> refresher before slotting their next
                original Weekend.
              </p>
            )}
            {team.missedMeetingsFlag && (
              <p>
                Connection Outreach: Attended {team.teamMeetingsAttended} of the last{' '}
                {team.totalRecentMeetings} Team Community Meetings — reach out warmly to keep their
                community bond alive.
              </p>
            )}
          </div>
        )}

        {/* AO 2019 Talk Readiness & Workshopper Status */}
        {(team.ao2019UpdatedSets.length > 0 ||
          team.writingTalkSet ||
          team.workshopperStatus ||
          team.presentingTeamStatus ||
          team.presentingSetCounts ||
          team.presentingRemarks) && (
          <div className="rounded-xl border border-[#F0B323]/45 bg-[#FFFDF7] p-4 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-[#53565A] flex items-center gap-1.5">
                <Award className="h-4 w-4 text-[#CB333B]" />
                AO 2019 Presenting Team Status
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                {team.presentingTeamStatus === 'active_bicol' && (
                  <span className="rounded-full bg-[#00A3AD]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#007a82]">
                    Bicol Team
                  </span>
                )}
                {team.presentingTeamStatus === 'active_dop' && (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                    Active DOP 2026
                  </span>
                )}
                {team.presentingTeamStatus === 'non_active' && (
                  <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                    Non-Active 2026
                  </span>
                )}
                {team.workshopperStatus && team.workshopperStatus !== 'none' && (
                  <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800">
                    {team.workshopperStatus === 'facilitator'
                      ? "Workshopper's Workshop Facilitator"
                      : team.workshopperStatus === 'attended'
                        ? "Workshopper's Workshop Attended"
                        : "Workshopper's Workshop Invited"}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div className="rounded-lg border border-gray-200/80 bg-white px-3 py-2">
                <p className="text-[10px] font-medium uppercase tracking-wide text-[#53565A]/60">
                  AO 2019 Updated Talks
                </p>
                <p className="mt-0.5 font-semibold text-[#53565A]">
                  {team.ao2019UpdatedSets.length > 0
                    ? team.ao2019UpdatedSets.map((s) => s.replace('set_', 'Set ')).join(' · ')
                    : 'Pending update'}
                </p>
                {team.ao2019TeamMeetingUpdated && (
                  <p className="mt-0.5 text-[10px] font-medium text-emerald-700">
                    ✓ Team meeting talk update
                  </p>
                )}
              </div>

              <div className="rounded-lg border border-gray-200/80 bg-white px-3 py-2">
                <p className="text-[10px] font-medium uppercase tracking-wide text-[#53565A]/60">
                  Talk Writing / Ratio
                </p>
                <p className="mt-0.5 font-semibold text-[#53565A]">
                  {team.writingTalkSet
                    ? `Writing ${team.writingTalkSet.replace('set_', 'Set ')}`
                    : team.setsWritten.length === 3
                      ? 'All 3 Sets Qualified'
                      : 'Active Presenter'}
                </p>
                {team.presentingSetCounts && (
                  <p className="mt-0.5 text-[10px] text-[#53565A]/75 tabular-nums">
                    Set tally: {team.presentingSetCounts}
                  </p>
                )}
              </div>

              <div className="rounded-lg border border-gray-200/80 bg-white px-3 py-2">
                <p className="text-[10px] font-medium uppercase tracking-wide text-[#53565A]/60">
                  Roster Notes
                </p>
                <p className="mt-0.5 text-[11px] text-[#53565A]/85">
                  {team.presentingRemarks || 'Active in WWME DOP AO 2019 presenting rotation.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Set Progression & Adminization Context */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-1.5 text-xs">
          <p className="font-semibold text-[#53565A] flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-[#F0B323]" />
            Set Progression &amp; Adminization Readiness
          </p>
          <p className="text-[#53565A]/85">{team.progressionDetail}</p>
        </div>

        {/* Rookie Affirmation Badges */}
        {team.affirmations.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#53565A] flex items-center gap-1.5">
              <Award className="h-4 w-4 text-[#F0B323]" />
              Rookie Affirmation Badges ({team.affirmations.length})
            </p>
            <div className="space-y-2">
              {team.affirmations.map((aff) => (
                <div
                  key={aff.id}
                  className="rounded-xl border border-[#F0B323]/40 bg-[#FFFDF7] p-3 text-xs space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#53565A]">
                      {aff.presentationOrder === 1 ? 'Rookie' : '2nd Presentation'} ·{' '}
                      {aff.talkSet.replace('_', ' ').toUpperCase()} ({aff.weekendLabel})
                    </span>
                    <span className="text-[11px] text-[#53565A]/70 tabular-nums">
                      {aff.presentedAt}
                    </span>
                  </div>
                  {aff.affirmationNotes && (
                    <p className="italic text-[#53565A]/90">&ldquo;{aff.affirmationNotes}&rdquo;</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Presentation History */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#53565A] flex items-center gap-1.5">
            <CalendarClock className="h-4 w-4 text-[#CB333B]" />
            Recorded Weekend Presentation History ({team.presentationHistory.length})
          </p>
          {team.presentationHistory.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]/65">
              No past Weekend presentations recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
              {team.presentationHistory.slice(0, 8).map((h, idx) => (
                <div
                  key={`${h.date}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                >
                  <span className="font-medium text-[#53565A]">{h.weekendLabel}</span>
                  <span className="text-[#53565A]/75 tabular-nums">
                    {h.role} · {h.date}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Warm Check-In Composer */}
        {showComposer && canManage && (
          <div className="rounded-xl border border-[#CB333B]/30 bg-[#FFFDF9] p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#53565A]">
              Send Warm Pastoral Check-In to {team.displayName}
            </p>
            <Textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="bg-white text-xs"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs text-[#53565A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={ccZet}
                  onChange={(e) => setCcZet(e.target.checked)}
                  className="h-4 w-4 accent-[#CB333B]"
                />
                <span>CC ZET for pastoral accompaniment</span>
              </label>
              <div className="flex items-center gap-2">
                <a
                  href={`mailto:?subject=${encodeURIComponent(
                    `Warm Greetings from WWME Parañaque Teams Pillar`
                  )}&body=${encodeURIComponent(message)}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#53565A] underline hover:text-[#CB333B]"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Email Draft
                </a>
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  disabled={sending || !message.trim()}
                  onClick={handleSend}
                >
                  <Send className="h-3.5 w-3.5" />
                  {sending ? 'Sending...' : 'Send Check-In'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 bg-[#FAFAF8] px-5 py-3.5">
        {canManage ? (
          <Button
            type="button"
            variant={showComposer ? 'outline' : 'primary'}
            size="sm"
            onClick={() => setShowComposer((v) => !v)}
          >
            <Mail className="h-3.5 w-3.5" />
            {showComposer ? 'Hide Check-In Composer' : 'Send Warm Check-In'}
          </Button>
        ) : (
          <span />
        )}
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>
    </>
  );
}
