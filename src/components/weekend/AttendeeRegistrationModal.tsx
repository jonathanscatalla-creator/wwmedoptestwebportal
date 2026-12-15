'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  HeartHandshake,
  Hotel,
  MessageSquare,
  Phone,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { Button, Input, Select } from '@/components/ui/primitives';
import { RosterNameAutocomplete } from '@/components/weekend/RosterNameAutocomplete';
import { isLiveInFormatMode } from '@/lib/weekend-pillar-sync';
import type {
  RegistrationApplicantType,
  RegistrationFeeStatus,
  RegistrationPipelineStatus,
  WeekendFormatMode,
  WeekendRegistration,
} from '@/types/communio';

interface AttendeeRegistrationModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  weekendId: string;
  formatMode: WeekendFormatMode;
  registration: WeekendRegistration | null;
  canEdit: boolean;
  onClose: () => void;
  onSave: (registration: WeekendRegistration) => Promise<void> | void;
  onDelete?: (regId: string) => Promise<void> | void;
}

function buildInitialDraft(
  weekendId: string,
  registration: WeekendRegistration | null
): WeekendRegistration {
  const nowIso = new Date().toISOString();
  if (registration) {
    return { ...registration };
  }
  return {
    id: `reg-${Date.now()}`,
    weekendId,
    registeredBy: 'Self-registered',
    applicantType: 'couple',
    husbandName: '',
    husbandNickname: '',
    wifeName: '',
    wifeNickname: '',
    anniversaryDate: '',
    homeParish: '',
    cellphoneNumber: '',
    hasWhatsApp: true,
    hasViber: false,
    messengerName: '',
    retainPhonePostWeekend: false,
    registrationFeeStatus: 'unpaid',
    amountPaid: 0,
    paymentReference: '',
    prayerCoupleName: '',
    prayerCoupleProfileId: '',
    palancaReady: false,
    vigilCandleReady: false,
    dietaryRestrictions: '',
    medicalMobilityNotes: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    roomAssignment: '',
    status: 'inquiry',
    remarks: '',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function AttendeeRegistrationFormBody({
  mode,
  weekendId,
  formatMode,
  registration,
  canEdit,
  onClose,
  onSave,
  onDelete,
}: Omit<AttendeeRegistrationModalProps, 'open'>) {
  const [draft, setDraft] = useState<WeekendRegistration>(() =>
    buildInitialDraft(weekendId, registration)
  );
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const showRooming = isLiveInFormatMode(formatMode);
  const isClergy = draft.applicantType === 'priest' || draft.applicantType === 'religious';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) return;
    if (!draft.husbandName.trim()) {
      setErrorMsg(
        isClergy
          ? 'Please enter the Priest or Religious name & title.'
          : "Please enter the Husband's full name."
      );
      return;
    }
    if (draft.applicantType === 'couple' && !draft.wifeName.trim()) {
      setErrorMsg("Please enter the Wife's full name.");
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      const cleaned: WeekendRegistration = {
        ...draft,
        registeredBy: draft.registeredBy.trim() || 'Self-registered',
        husbandName: draft.husbandName.trim(),
        husbandNickname: (draft.husbandNickname ?? '').trim(),
        wifeName: draft.applicantType === 'priest' ? '' : draft.wifeName.trim(),
        wifeNickname: draft.applicantType === 'priest' ? '' : (draft.wifeNickname ?? '').trim(),
        cellphoneNumber: draft.cellphoneNumber.trim(),
        messengerName: draft.messengerName.trim(),
        amountPaid: Math.max(0, Number(draft.amountPaid || 0)),
        needsFinancialAssistance: Boolean(draft.needsFinancialAssistance),
        paymentReference: (draft.paymentReference ?? '').trim(),
        prayerCoupleName: draft.prayerCoupleName.trim(),
        roomAssignment: showRooming ? (draft.roomAssignment ?? '').trim() : '',
        remarks: draft.remarks.trim(),
        updatedAt: new Date().toISOString(),
      };
      await onSave(cleaned);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save registration.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!canEdit || !onDelete || !registration) return;
    setSaving(true);
    try {
      await onDelete(registration.id);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to remove attendee.');
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {errorMsg && (
          <div className="rounded-xl border border-[#CB333B]/35 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#CB333B]">
            {errorMsg}
          </div>
        )}

        {/* Section A: Registration Type, Pipeline Status & Source */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-xs font-semibold text-[#53565A]">
            <span>Applicant Type</span>
            <Select
              value={draft.applicantType}
              disabled={!canEdit}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  applicantType: e.target.value as RegistrationApplicantType,
                }))
              }
              className="h-9 text-xs"
            >
              <option value="couple">Married Couple</option>
              <option value="priest">Catholic Priest</option>
              <option value="religious">Religious Brother / Sister</option>
            </Select>
          </label>

          <label className="space-y-1 text-xs font-semibold text-[#53565A]">
            <span>Sign-Up Status</span>
            <Select
              value={
                draft.status === 'inquiry'
                  ? 'pending_reservation'
                  : draft.status === 'waitlisted'
                    ? 'rescheduled'
                    : draft.status
              }
              disabled={!canEdit}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  status: e.target.value as RegistrationPipelineStatus,
                }))
              }
              className="text-xs"
            >
              <option value="confirmed">Confirmed</option>
              <option value="pending_reservation">Pending Reservation</option>
              <option value="rescheduled">Rescheduled</option>
              <option value="unresponsive">Unresponsive</option>
              <option value="cancelled">Cancelled Slot</option>
            </Select>
          </label>

          <div className="space-y-1 text-xs font-semibold text-[#53565A]">
            <span>Who Registered / Inviting Couple</span>
            <RosterNameAutocomplete
              value={draft.registeredBy}
              onChange={(val) => setDraft((prev) => ({ ...prev, registeredBy: val }))}
              placeholder="Self-registered or inviting couple"
              disabled={!canEdit}
            />
          </div>
        </div>

        {/* Section B: Attendee Identity & Anniversary */}
        <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#53565A]/75">
            {isClergy ? 'Clergy / Religious Details' : 'Couple Details & Anniversary'}
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>{isClergy ? 'Priest / Religious Name & Title *' : "Husband's Full Name *"}</span>
              <Input
                value={draft.husbandName}
                disabled={!canEdit}
                onChange={(e) => setDraft((prev) => ({ ...prev, husbandName: e.target.value }))}
                placeholder={isClergy ? 'e.g., Fr. Marco Villanueva' : 'e.g., Jay Layug'}
                className="h-9 text-xs bg-white"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>{isClergy ? 'Preferred Name / Nickname' : "Husband's Nickname"}</span>
              <Input
                value={draft.husbandNickname ?? ''}
                disabled={!canEdit}
                onChange={(e) => setDraft((prev) => ({ ...prev, husbandNickname: e.target.value }))}
                placeholder={isClergy ? 'e.g., Fr. Marco' : 'e.g., Jay'}
                className="h-9 text-xs bg-white"
              />
            </label>

            {draft.applicantType !== 'priest' && (
              <>
                <label className="space-y-1 text-xs font-medium text-[#53565A]">
                  <span>
                    {draft.applicantType === 'religious'
                      ? 'Religious Companion (Optional)'
                      : "Wife's Full Name *"}
                  </span>
                  <Input
                    value={draft.wifeName}
                    disabled={!canEdit}
                    onChange={(e) => setDraft((prev) => ({ ...prev, wifeName: e.target.value }))}
                    placeholder={
                      draft.applicantType === 'religious' ? 'Optional companion' : 'e.g., Goyi Layug'
                    }
                    className="h-9 text-xs bg-white"
                  />
                </label>
                <label className="space-y-1 text-xs font-medium text-[#53565A]">
                  <span>
                    {draft.applicantType === 'religious'
                      ? 'Companion Nickname'
                      : "Wife's Nickname"}
                  </span>
                  <Input
                    value={draft.wifeNickname ?? ''}
                    disabled={!canEdit}
                    onChange={(e) => setDraft((prev) => ({ ...prev, wifeNickname: e.target.value }))}
                    placeholder="e.g., Goyi"
                    className="h-9 text-xs bg-white"
                  />
                </label>
              </>
            )}

            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>{isClergy ? 'Ordination / Profession Date' : 'Wedding Anniversary'}</span>
              <Input
                type="text"
                value={draft.anniversaryDate ?? ''}
                disabled={!canEdit}
                onChange={(e) => setDraft((prev) => ({ ...prev, anniversaryDate: e.target.value }))}
                placeholder="e.g., 2012, June 2012, or June 14, 2012"
                className="h-9 text-xs bg-white tabular-nums"
              />
            </label>

            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>Home Parish</span>
              <Input
                value={draft.homeParish ?? ''}
                disabled={!canEdit}
                onChange={(e) => setDraft((prev) => ({ ...prev, homeParish: e.target.value }))}
                placeholder="e.g., St. Andrew's Cathedral, Parañaque"
                className="h-9 text-xs bg-white"
              />
            </label>
          </div>
        </div>

        {/* Section C: Contact Channels & RA 10173 Privacy */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#53565A]/75">
              <Phone className="h-3.5 w-3.5 text-[#00A3AD]" />
              Contact Channels &amp; RA 10173 Privacy
            </p>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#007a82]">
              <ShieldCheck className="h-3.5 w-3.5" />
              No residential street address collected
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>Cellphone Number</span>
              <Input
                value={draft.cellphoneNumber}
                disabled={!canEdit}
                onChange={(e) => setDraft((prev) => ({ ...prev, cellphoneNumber: e.target.value }))}
                placeholder="+63 917 000 0000"
                className="h-9 text-xs tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>Facebook Messenger Name</span>
              <Input
                value={draft.messengerName}
                disabled={!canEdit}
                onChange={(e) => setDraft((prev) => ({ ...prev, messengerName: e.target.value }))}
                placeholder="e.g., Jay Layug"
                className="h-9 text-xs"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-1.5 text-xs font-semibold text-emerald-800">
              <input
                type="checkbox"
                checked={draft.hasWhatsApp}
                disabled={!canEdit}
                onChange={(e) => setDraft((prev) => ({ ...prev, hasWhatsApp: e.target.checked }))}
                className="h-3.5 w-3.5 accent-emerald-600"
              />
              WhatsApp Available
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-purple-200 bg-purple-50/60 px-3 py-1.5 text-xs font-semibold text-purple-800">
              <input
                type="checkbox"
                checked={draft.hasViber}
                disabled={!canEdit}
                onChange={(e) => setDraft((prev) => ({ ...prev, hasViber: e.target.checked }))}
                className="h-3.5 w-3.5 accent-purple-600"
              />
              Viber Available
            </label>
          </div>

          {/* RA 10173 Retention Indicator */}
          <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-[#FAFAF8] p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-[#53565A]">
                RA 10173 Post-Weekend Mobile Retention
              </p>
              <p className="text-[11px] text-[#53565A]/75">
                {draft.retainPhonePostWeekend
                  ? 'Keep for Love Circle — Member consented to retain phone for post-Weekend community care.'
                  : 'Auto-Purge After Weekend — Ephemeral coordination number only; purged upon batch completion.'}
              </p>
            </div>
            <button
              type="button"
              disabled={!canEdit}
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  retainPhonePostWeekend: !prev.retainPhonePostWeekend,
                }))
              }
              className={`shrink-0 cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                draft.retainPhonePostWeekend
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
              }`}
            >
              {draft.retainPhonePostWeekend ? 'Keep for Love Circle' : 'Auto-Purge After Weekend'}
            </button>
          </div>
        </div>

        {/* Section D: Registration Fee & Prayer Couple Assignment */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#53565A]/75">
              Registration Fee &amp; Sponsorship Handoff
            </p>
            {canEdit && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      registrationFeeStatus: 'paid',
                      amountPaid: 2000,
                    }))
                  }
                  className="min-h-[44px] flex-1 cursor-pointer rounded-xl border border-emerald-200 bg-emerald-50/75 px-3 py-1.5 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100/80 transition-colors tabular-nums"
                >
                  Mark Couple Paid (₱2,000)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      registrationFeeStatus: 'paid',
                      amountPaid: 1000,
                    }))
                  }
                  className="min-h-[44px] flex-1 cursor-pointer rounded-xl border border-[#00A3AD]/30 bg-[#F0FAFB] px-3 py-1.5 text-[11px] font-semibold text-[#005f66] hover:bg-[#00A3AD]/15 transition-colors tabular-nums"
                >
                  Priest / Religious Paid (₱1,000)
                </button>
              </div>
            )}
            <label className="block space-y-1 text-xs font-medium text-[#53565A]">
              <span>Fee Status</span>
              <Select
                value={draft.registrationFeeStatus}
                disabled={!canEdit}
                onChange={(e) => {
                  const nextStatus = e.target.value as RegistrationFeeStatus;
                  const standardFee = isClergy ? 1000 : 2000;
                  setDraft((prev) => ({
                    ...prev,
                    registrationFeeStatus: nextStatus,
                    amountPaid:
                      nextStatus === 'paid' && Number(prev.amountPaid || 0) === 0
                        ? standardFee
                        : prev.amountPaid,
                    needsFinancialAssistance:
                      nextStatus === 'waived_sponsored' ? true : prev.needsFinancialAssistance,
                  }));
                }}
                className="min-h-[44px] text-xs"
              >
                <option value="unpaid">Unpaid</option>
                <option value="partial">Partial</option>
                <option value="paid">Paid</option>
                <option value="waived_sponsored">Waived / Sponsored</option>
              </Select>
            </label>
            <label className="block space-y-1 text-xs font-medium text-[#53565A]">
              <span>Amount Paid (PHP)</span>
              <Input
                type="number"
                min={0}
                step={100}
                value={draft.amountPaid}
                disabled={!canEdit}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    amountPaid: Math.max(0, Number(e.target.value || 0)),
                  }))
                }
                className="min-h-[44px] text-xs tabular-nums"
              />
            </label>
            <label className="block space-y-1 text-xs font-medium text-[#53565A]">
              <span>Payment Reference</span>
              <Input
                value={draft.paymentReference ?? ''}
                disabled={!canEdit}
                onChange={(e) => setDraft((prev) => ({ ...prev, paymentReference: e.target.value }))}
                placeholder="e.g., GCASH-99210 or BPI Ref #"
                className="min-h-[44px] text-xs"
              />
            </label>

            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 space-y-1.5">
              <label className="flex min-h-[38px] cursor-pointer items-start gap-2.5 text-xs font-semibold text-amber-950">
                <input
                  type="checkbox"
                  checked={Boolean(draft.needsFinancialAssistance)}
                  disabled={!canEdit}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      needsFinancialAssistance: e.target.checked,
                    }))
                  }
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#CB333B]"
                />
                <span>Needs Financial Assistance / Sponsorship</span>
              </label>
              <p className="text-[11px] leading-snug text-amber-900/85">
                Quietly increments Finance&apos;s Upcoming Weekend sponsored-slots counter (no
                candidate names or Finance totals cross between pillars).
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#53565A]/75">
              <HeartHandshake className="h-3.5 w-3.5 text-[#CB333B]" />
              Prayer Couple &amp; Hospitality
            </p>
            <div className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>Prayer Couple Assigned (Community Roster)</span>
              <RosterNameAutocomplete
                value={draft.prayerCoupleName}
                onChange={(val) => setDraft((prev) => ({ ...prev, prayerCoupleName: val }))}
                placeholder="Search community roster..."
                disabled={!canEdit}
              />
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#53565A]">
                <input
                  type="checkbox"
                  checked={Boolean(draft.palancaReady)}
                  disabled={!canEdit}
                  onChange={(e) => setDraft((prev) => ({ ...prev, palancaReady: e.target.checked }))}
                  className="h-3.5 w-3.5 accent-[#CB333B]"
                />
                Palanca Bundle Ready
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#53565A]">
                <input
                  type="checkbox"
                  checked={Boolean(draft.vigilCandleReady)}
                  disabled={!canEdit}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, vigilCandleReady: e.target.checked }))
                  }
                  className="h-3.5 w-3.5 accent-[#F0B323]"
                />
                Vigil Candle Ready
              </label>
            </div>

            {/* Dynamic Rooming Guardrail */}
            {showRooming ? (
              <label className="block space-y-1 text-xs font-medium text-[#53565A]">
                <span className="flex items-center gap-1">
                  <Hotel className="h-3.5 w-3.5 text-[#00A3AD]" />
                  Room Assignment ({formatMode})
                </span>
                <Input
                  value={draft.roomAssignment ?? ''}
                  disabled={!canEdit}
                  onChange={(e) => setDraft((prev) => ({ ...prev, roomAssignment: e.target.value }))}
                  placeholder="e.g., Room 102 (Ground Floor)"
                  className="h-9 text-xs"
                />
              </label>
            ) : (
              <div className="rounded-lg border border-dashed border-slate-200 bg-[#FAFAF8] px-3 py-2 text-[11px] text-[#53565A]/75">
                Room assignment is hidden automatically for <strong>{formatMode}</strong> Weekends.
              </div>
            )}
          </div>
        </div>

        {/* Section E: Dietary, Medical/Mobility, Emergency Contact & Remarks */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#53565A]/75">
            <MessageSquare className="h-3.5 w-3.5 text-[#CB333B]" />
            Dietary, Medical &amp; Follow-Up Notes
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>Dietary Restrictions / Allergies</span>
              <Input
                value={draft.dietaryRestrictions ?? ''}
                disabled={!canEdit}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, dietaryRestrictions: e.target.value }))
                }
                placeholder="e.g., No pork, shellfish allergy"
                className="h-9 text-xs"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>Medical / Mobility Needs</span>
              <Input
                value={draft.medicalMobilityNotes ?? ''}
                disabled={!canEdit}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, medicalMobilityNotes: e.target.value }))
                }
                placeholder="e.g., Ground-floor room, CPAP outlet"
                className="h-9 text-xs"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>Emergency Contact Name</span>
              <Input
                value={draft.emergencyContactName ?? ''}
                disabled={!canEdit}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, emergencyContactName: e.target.value }))
                }
                placeholder="e.g., Maria Santos (Sister)"
                className="h-9 text-xs"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>Emergency Contact Phone</span>
              <Input
                value={draft.emergencyContactPhone ?? ''}
                disabled={!canEdit}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, emergencyContactPhone: e.target.value }))
                }
                placeholder="+63 917 000 0000"
                className="h-9 text-xs tabular-nums"
              />
            </label>
          </div>
          <label className="block space-y-1 text-xs font-medium text-[#53565A]">
            <span>Remarks &amp; Follow-Up Notes</span>
            <textarea
              rows={3}
              value={draft.remarks}
              disabled={!canEdit}
              onChange={(e) => setDraft((prev) => ({ ...prev, remarks: e.target.value }))}
              placeholder="Follow-up notes, payment schedule, sponsor reminders..."
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-[#53565A] focus:border-[#CB333B] focus:outline-none"
            />
          </label>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-[#FAFAF8] px-5 py-3.5">
        <div>
          {canEdit && mode === 'edit' && onDelete && registration && (
            confirmDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#CB333B]">Remove this attendee?</span>
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  disabled={saving}
                  onClick={handleDelete}
                >
                  Confirm Remove
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setConfirmDelete(false)}
                >
                  Keep
                </Button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#CB333B] hover:bg-red-50 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove Attendee
              </button>
            )
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          {canEdit && (
            <Button type="submit" variant="primary" size="sm" disabled={saving}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : mode === 'create' ? 'Add Attendee' : 'Save Changes'}
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}

export function AttendeeRegistrationModal(props: AttendeeRegistrationModalProps) {
  const { open, onClose, mode, registration } = props;

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const title =
    mode === 'create'
      ? 'Add Prospective Attendee'
      : registration?.applicantType === 'priest'
        ? registration.husbandName
        : registration?.wifeName
          ? `${registration.husbandName} & ${registration.wifeName}`
          : registration?.husbandName || 'Attendee Registration';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90svh] w-[calc(100vw-1.5rem)] max-w-lg sm:max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-[#FFFDF7] px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-heading text-base sm:text-lg font-semibold text-[#53565A] flex items-center gap-2 truncate">
              <UserPlus className="h-5 w-5 text-[#CB333B] shrink-0" />
              <span className="truncate">{title}</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#53565A]/75">
              {mode === 'create'
                ? 'Encode a walk-in or referred couple, priest, or religious for this Weekend batch.'
                : 'Editable prospective attendee registration dossier • Pillar 1 & ZET'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-[#CB333B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <AttendeeRegistrationFormBody
          key={registration ? `${registration.id}-${registration.updatedAt}` : 'new-attendee'}
          mode={props.mode}
          weekendId={props.weekendId}
          formatMode={props.formatMode}
          registration={props.registration}
          canEdit={props.canEdit}
          onClose={props.onClose}
          onSave={props.onSave}
          onDelete={props.onDelete}
        />
      </div>
    </div>
  );
}
