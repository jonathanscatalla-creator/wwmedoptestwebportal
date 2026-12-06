'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Flame,
  Heart,
  MapPin,
  Printer,
  Send,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { formatWeekendName } from '@/lib/utils';
import type { CandidateReferral, WeekendBatch } from '@/types/communio';

interface PassOnTheLightModalProps {
  open: boolean;
  weekend: WeekendBatch;
  allWeekends: WeekendBatch[];
  profileId: string;
  displayName: string;
  myReferrals: CandidateReferral[];
  onClose: () => void;
  onSubmitReferral: (entry: {
    prospectType: 'couple' | 'clergy_religious';
    husbandName?: string;
    wifeName?: string;
    clergyName?: string;
    contactNumber?: string;
    email?: string;
    targetWeekendId?: string;
    notes?: string;
  }) => void;
}

export function PassOnTheLightModal({
  open,
  weekend,
  allWeekends,
  profileId,
  displayName,
  myReferrals,
  onClose,
  onSubmitReferral,
}: PassOnTheLightModalProps) {
  const [activeTab, setActiveTab] = useState<'invite' | 'flyer'>('invite');
  const [prospectType, setProspectType] = useState<'couple' | 'clergy_religious'>('couple');
  const [husbandName, setHusbandName] = useState('');
  const [wifeName, setWifeName] = useState('');
  const [clergyName, setClergyName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [email, setEmail] = useState('');
  const [targetWeekendId, setTargetWeekendId] = useState(weekend.id);
  const [notes, setNotes] = useState('');
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<'link' | 'message' | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const upcoming2026Weekends = useMemo(() => {
    const filtered = allWeekends
      .filter((w) => w.startDate.startsWith('2026') || w.status !== 'completed')
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
    return filtered.length > 0 ? filtered : [weekend];
  }, [allWeekends, weekend]);

  if (!open) return null;

  const weekendName = formatWeekendName(weekend.startDate);
  const sharePath = `/apply?referredBy=${encodeURIComponent(displayName)}&refId=${encodeURIComponent(profileId)}`;
  const shareUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${sharePath}` : sharePath;

  const warmInviteText = [
    `Hi! We've always admired the love and joy you share, and we believe you deserve a special Weekend just for the two of you.`,
    `Worldwide Marriage Encounter (Diocese of Parañaque) is hosting our ${weekendName} Weekend (${weekend.startDate} to ${weekend.endDate}) at ${weekend.venueName}.`,
    `It's a quiet, loving space to reconnect—no group sharing, just time for one another. Here's where you can read more or sign up: ${shareUrl}`,
  ].join('\n\n');

  const canSubmit =
    prospectType === 'couple'
      ? Boolean(husbandName.trim() && wifeName.trim())
      : Boolean(clergyName.trim());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSubmitReferral({
      prospectType,
      husbandName: prospectType === 'couple' ? husbandName.trim() : undefined,
      wifeName: prospectType === 'couple' ? wifeName.trim() : undefined,
      clergyName: prospectType === 'clergy_religious' ? clergyName.trim() : undefined,
      contactNumber: contactNumber.trim() || undefined,
      email: email.trim() || undefined,
      targetWeekendId: targetWeekendId || weekend.id,
      notes: notes.trim() || undefined,
    });
    const invitedLabel =
      prospectType === 'couple'
        ? `${husbandName.trim()} & ${wifeName.trim()}`
        : clergyName.trim();
    setSubmittedMessage(
      `Thank you for passing on the light to ${invitedLabel}. Pillar 1 (Weekend) and Pillar 3 (Community) have been gently flagged to help accompany them.`
    );
    setHusbandName('');
    setWifeName('');
    setClergyName('');
    setContactNumber('');
    setEmail('');
    setNotes('');
  };

  const handleCopy = async (kind: 'link' | 'message', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(kind);
      window.setTimeout(() => setCopiedKey(null), 2400);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 sm:p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pass-on-the-light-title"
      onClick={onClose}
    >
      <div
        className="relative flex w-full max-w-3xl max-h-[92vh] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Top-Right Close Button */}
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 bg-white px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#CB333B]">
              {weekendName} Weekend · Batch #{weekend.batchNumber} · {weekend.venueName}
            </p>
            <h2
              id="pass-on-the-light-title"
              className="mt-0.5 flex items-center gap-2 font-heading text-lg font-medium lowercase text-[#53565A] sm:text-xl"
            >
              <span aria-hidden="true">🕯️</span>
              <span>pass on the light — invite a couple, priest, or religious</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-200 text-[#53565A] transition-colors hover:border-[#CB333B]/40 hover:bg-[#FFF5F5] hover:text-[#CB333B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-5">
          {/* Talk 12 Gentle Inviting Reminder */}
          <div className="rounded-xl border border-[#F0B323]/60 bg-[#FFFDF4] p-4">
            <p className="flex items-center gap-2 font-heading text-xs font-semibold uppercase tracking-wide text-[#A6780D]">
              <Flame className="h-4 w-4 text-[#D49A14]" />
              Talk 12 · A Gentle Reminder on Inviting
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#53565A]">
              &ldquo;Affirm that they already have a good marriage and{' '}
              <strong className="font-semibold text-[#53565A]">deserve a Weekend</strong>
              &mdash;don&apos;t say they &lsquo;need&rsquo; one.&rdquo; Share what the Weekend meant
              to your own relationship, and let the invitation be a warm gift rather than a pitch.
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 pb-3">
            <button
              type="button"
              onClick={() => setActiveTab('invite')}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'invite'
                  ? 'bg-[#CB333B] text-white'
                  : 'border border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/40'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Invite a Couple, Priest, or Religious
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('flyer')}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'flyer'
                  ? 'bg-[#CB333B] text-white'
                  : 'border border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/40'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              2026 Weekend Flyer &amp; Shareable Link
            </button>
          </div>

          {activeTab === 'invite' ? (
            <div className="space-y-5">
              {submittedMessage && (
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/75 p-3.5 text-sm text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <p>{submittedMessage}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setProspectType('couple')}
                    className={`cursor-pointer rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      prospectType === 'couple'
                        ? 'border-[#CB333B] bg-[#FFF5F5] text-[#CB333B]'
                        : 'border-gray-200 bg-white text-[#53565A] hover:border-gray-300'
                    }`}
                  >
                    Married Couple
                  </button>
                  <button
                    type="button"
                    onClick={() => setProspectType('clergy_religious')}
                    className={`cursor-pointer rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      prospectType === 'clergy_religious'
                        ? 'border-[#CB333B] bg-[#FFF5F5] text-[#CB333B]'
                        : 'border-gray-200 bg-white text-[#53565A] hover:border-gray-300'
                    }`}
                  >
                    Priest or Religious
                  </button>
                </div>

                {prospectType === 'couple' ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                        Husband&apos;s Name <span className="text-[#CB333B]">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={husbandName}
                        onChange={(e) => setHusbandName(e.target.value)}
                        placeholder="e.g., Marco Santos"
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#53565A] focus:border-[#CB333B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                        Wife&apos;s Name <span className="text-[#CB333B]">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={wifeName}
                        onChange={(e) => setWifeName(e.target.value)}
                        placeholder="e.g., Elena Santos"
                        className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#53565A] focus:border-[#CB333B] focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                      Priest or Religious Name <span className="text-[#CB333B]">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={clergyName}
                      onChange={(e) => setClergyName(e.target.value)}
                      placeholder="e.g., Fr. Paolo Mendoza or Sr. Clara, FMA"
                      className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#53565A] focus:border-[#CB333B] focus:outline-none"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                      Target Weekend
                    </label>
                    <select
                      value={targetWeekendId}
                      onChange={(e) => setTargetWeekendId(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#53565A] focus:border-[#CB333B] focus:outline-none"
                    >
                      {upcoming2026Weekends.map((w) => (
                        <option key={w.id} value={w.id}>
                          Batch #{w.batchNumber} · {formatWeekendName(w.startDate)} ({w.startDate})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                      Email or Mobile (only if they gave permission)
                    </label>
                    <input
                      type="text"
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      placeholder="Optional — Pillar 1 will reach out warmly"
                      className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#53565A] focus:border-[#CB333B] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                    Email Address (optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="couple@example.com"
                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#53565A] focus:border-[#CB333B] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                    Pastoral Note for Pillar 1 &amp; Pillar 3 (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g., Parish friends from San Antonio — excited to learn more after Sunday Mass."
                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-[#53565A] focus:border-[#CB333B] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <p className="text-[11px] text-[#53565A]/75">
                    Flags <strong>Pillar 1 (Weekend)</strong> &amp; <strong>Pillar 3 (Community)</strong>{' '}
                    for warm accompaniment.
                  </p>
                  <Button type="submit" disabled={!canSubmit} className="gap-2">
                    <Send className="h-3.5 w-3.5" />
                    Submit Warm Invitation
                  </Button>
                </div>
              </form>

              {myReferrals.length > 0 && (
                <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-2">
                  <p className="text-xs font-semibold text-[#53565A]">
                    Your Recent Invitations ({myReferrals.length})
                  </p>
                  <ul className="space-y-1.5">
                    {myReferrals.slice(0, 4).map((ref) => {
                      const label =
                        ref.prospectType === 'couple'
                          ? `${ref.husbandName ?? ''} & ${ref.wifeName ?? ''}`
                          : ref.clergyName ?? 'Priest / Religious';
                      return (
                        <li
                          key={ref.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-100 bg-white px-3 py-2 text-xs text-[#53565A]"
                        >
                          <span className="font-medium">{label}</span>
                          <span className="text-[11px] font-medium text-[#007a82]">
                            {ref.status === 'registered'
                              ? 'Registered ✓'
                              : ref.status === 'contacted'
                                ? 'Accompanied by Pillar 1'
                                : 'Flagged to Pillar 1 & 3'}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            /* 2026 Weekend Flyer & Shareable Invite Link */
            <div className="space-y-4">
              <div className="rounded-2xl border-2 border-[#CB333B]/25 bg-gradient-to-br from-[#FFFDF9] via-white to-[#FFF7F7] p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F0B323]/35 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#CB333B]">
                      Worldwide Marriage Encounter Philippines
                    </p>
                    <h3 className="mt-1 font-heading text-xl font-medium lowercase text-[#53565A]">
                      2026 diocese of parañaque weekend schedule
                    </h3>
                    <p className="mt-1 text-xs text-[#53565A]/80">
                      For married couples, priests, and religious seeking deeper love, dialogue, and joy.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#F0B323]/60 bg-[#FFFDF4] px-3 py-1.5 text-xs font-semibold text-[#A6780D]">
                    <Heart className="h-3.5 w-3.5 text-[#CB333B]" />
                    Love One Another
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {upcoming2026Weekends.map((w) => (
                    <div
                      key={w.id}
                      className="rounded-xl border border-gray-200 bg-white p-3.5 space-y-1"
                    >
                      <p className="font-heading text-sm font-semibold text-[#53565A]">
                        {formatWeekendName(w.startDate)} Weekend · Batch #{w.batchNumber}
                      </p>
                      <p className="flex items-center gap-1.5 text-xs text-[#53565A]/85 tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-[#CB333B]" />
                        {w.startDate} to {w.endDate}
                      </p>
                      <p className="flex items-center gap-1.5 text-xs text-[#53565A]/80">
                        <MapPin className="h-3.5 w-3.5 text-[#CB333B]" />
                        {w.venueName}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 text-xs text-[#53565A]/85">
                  <p className="flex items-center gap-1.5 font-semibold text-[#53565A]">
                    <Sparkles className="h-3.5 w-3.5 text-[#D49A14]" />
                    Personal Invite Link (credits your gentle invitation)
                  </p>
                  <p className="mt-1 break-all font-mono text-[11px] text-[#007a82]">{shareUrl}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Button
                    type="button"
                    onClick={() => void handleCopy('link', shareUrl)}
                    className="gap-1.5"
                  >
                    {copiedKey === 'link' ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Invite Link Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Invite Link
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleCopy('message', warmInviteText)}
                    className="gap-1.5"
                  >
                    {copiedKey === 'message' ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Warm Message Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Warm Viber / WhatsApp Invite
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => window.print()}
                    className="gap-1.5"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print / Save Flyer
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
