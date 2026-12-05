'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Check, Heart, Lock, Trash2, X } from 'lucide-react';
import { Button, Input, Select, Textarea } from '@/components/ui/primitives';
import {
  PASTORAL_CARE_CATEGORY_META,
  formatMemberPastoralName,
} from '@/lib/community-pillar-sync';
import type {
  CommunityProfile,
  PastoralCareCategory,
  PastoralCareNote,
} from '@/types/communio';

interface PastoralCareModalProps {
  open: boolean;
  note: PastoralCareNote | null;
  isCreating?: boolean;
  canManage: boolean; // Strictly Pillar 3 & ZET only
  communityProfiles: CommunityProfile[];
  onClose: () => void;
  onSave: (note: PastoralCareNote) => void;
  onDelete?: (id: string) => void;
}

const CARE_CATEGORIES: PastoralCareCategory[] = [
  'bereavement',
  'illness',
  'jubilee',
  'check_in',
];

export function PastoralCareModal({
  open,
  note,
  isCreating = false,
  canManage,
  communityProfiles,
  onClose,
  onSave,
  onDelete,
}: PastoralCareModalProps) {
  const [profileId, setProfileId] = useState(note?.profileId ?? '');
  const [memberDisplayName, setMemberDisplayName] = useState(
    note?.memberDisplayName ?? ''
  );
  const [homeParish, setHomeParish] = useState(
    note?.homeParish ?? 'Diocese of Parañaque'
  );
  const [category, setCategory] = useState<PastoralCareCategory>(
    note?.category ?? 'bereavement'
  );
  const [caregiverAssigned, setCaregiverAssigned] = useState(
    note?.caregiverAssigned ?? 'Pillar 3 & Love Circle Host'
  );
  const [summary, setSummary] = useState(note?.summary ?? '');
  const [isResolved, setIsResolved] = useState(note?.isResolved ?? false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // Strict privacy guard — only Pillar 3 and ZET may view or edit pastoral care notes
  if (!open || !canManage) return null;

  const handleSelectProfile = (pid: string) => {
    setProfileId(pid);
    const matched = communityProfiles.find((p) => p.id === pid);
    if (matched) {
      setMemberDisplayName(formatMemberPastoralName(matched));
      if (matched.homeParish) setHomeParish(matched.homeParish);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!memberDisplayName.trim() || !summary.trim()) return;
    const nowIso = new Date().toISOString();

    const saved: PastoralCareNote = {
      id: note?.id || `pcn-${Date.now()}`,
      profileId: profileId || note?.profileId || '',
      memberDisplayName: memberDisplayName.trim(),
      homeParish: homeParish.trim() || undefined,
      category,
      summary: summary.trim(),
      caregiverAssigned: caregiverAssigned.trim() || 'Pillar 3 & ZET',
      isResolved,
      createdAt: note?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    onSave(saved);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pastoral-care-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header with Standardized Top-Right Close Button */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-gray-100 bg-white px-6 py-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6B21A8]">
              <Lock className="h-3 w-3" />
              Private Pastoral Care &amp; Bereavement Support
            </p>
            <h2
              id="pastoral-care-modal-title"
              className="mt-0.5 font-heading text-lg font-medium lowercase text-[#53565A]"
            >
              {isCreating
                ? 'add a pastoral care note'
                : memberDisplayName || 'pastoral care accompaniment'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-[#FAFAF8] text-[#53565A] transition-colors hover:border-[#CB333B] hover:text-[#CB333B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6 text-xs text-[#53565A]">
          {/* RA 10173 Privacy Guardrail */}
          <div className="rounded-xl border border-[#D8B4FE]/60 bg-[#FAF5FF] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#581C87]">
            <strong className="font-semibold">Confidentiality Notice:</strong> Visible strictly to
            Pillar 3 Community Coordinators &amp; the Zone Ecclesial Team (ZET). Keep notes
            respectful and pastoral—avoid recording home street addresses or private medical records
            (RA 10173).
          </div>

          {/* Community Member Picker */}
          <div className="space-y-1">
            <label htmlFor="pc-profile" className="block text-[11px] font-semibold text-[#53565A]">
              Link Community Profile (widowed members automatically display as &ldquo;Nena of †Pol&rdquo;)
            </label>
            <Select
              id="pc-profile"
              value={profileId}
              onChange={(e) => handleSelectProfile(e.target.value)}
            >
              <option value="">Select a community member (or type name below)...</option>
              {communityProfiles.slice(0, 100).map((p) => (
                <option key={p.id} value={p.id}>
                  {formatMemberPastoralName(p)}
                  {p.maritalStatus === 'widowed' ? ' · Widowed' : ''} (
                  {p.homeParish || 'Diocese of Parañaque'})
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="pc-name" className="block text-[11px] font-semibold text-[#53565A]">
                Member / Family Name
              </label>
              <Input
                id="pc-name"
                required
                value={memberDisplayName}
                onChange={(e) => setMemberDisplayName(e.target.value)}
                placeholder="e.g., Nena of †Pol Santos"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="pc-parish" className="block text-[11px] font-semibold text-[#53565A]">
                Home Parish / Love Circle
              </label>
              <Input
                id="pc-parish"
                value={homeParish}
                onChange={(e) => setHomeParish(e.target.value)}
                placeholder="e.g., Presentation of the Child Jesus"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="pc-category" className="block text-[11px] font-semibold text-[#53565A]">
                Care Focus
              </label>
              <Select
                id="pc-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as PastoralCareCategory)}
              >
                {CARE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {PASTORAL_CARE_CATEGORY_META[cat].label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <label htmlFor="pc-caregiver" className="block text-[11px] font-semibold text-[#53565A]">
                Accompanying Couple / Priest
              </label>
              <Input
                id="pc-caregiver"
                value={caregiverAssigned}
                onChange={(e) => setCaregiverAssigned(e.target.value)}
                placeholder="e.g., ZET Priest & BF Homes Host Couple"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="pc-summary" className="block text-[11px] font-semibold text-[#53565A]">
              How Our Community Can Love &amp; Accompany Them
            </label>
            <Textarea
              id="pc-summary"
              rows={4}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="e.g., Schedule Novena Mass intentions, coordinate gentle Love Circle visits, and keep them close during the upcoming death anniversary..."
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-gray-200 bg-[#FAFAF8] px-3.5 py-2.5">
            <input
              type="checkbox"
              checked={isResolved}
              onChange={(e) => setIsResolved(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-[#00A3AD] focus:ring-[#00A3AD]"
            />
            <span className="text-xs font-medium text-[#53565A]">
              Pastoral visit / care already arranged (move to gently completed)
            </span>
          </label>

          {/* Footer */}
          <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-4">
            <div>
              {!isCreating && note && onDelete ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    onDelete(note.id);
                    onClose();
                  }}
                  className="text-[#CB333B] hover:bg-red-50 hover:text-[#CB333B]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove Note
                </Button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#53565A]/70">
                  <Heart className="h-3.5 w-3.5 text-[#CB333B]" />
                  Walking tenderly with our family
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" size="sm" variant="primary">
                <Check className="h-3.5 w-3.5" />
                {isCreating ? 'Save Pastoral Note' : 'Update Note'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
