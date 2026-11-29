'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Camera,
  CheckCircle2,
  History,
  Plus,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  Badge,
  Button,
  Input,
} from '@/components/ui/primitives';
import { useCommunioStore } from '@/store/useCommunioStore';
import type { TeamRoleType } from '@/types/communio';

interface AddPastWeekendModalProps {
  open: boolean;
  onClose: () => void;
}

export function AddPastWeekendModal({ open, onClose }: AddPastWeekendModalProps) {
  const router = useRouter();
  const addHistoricalCompletedWeekend = useCommunioStore(
    (s) => s.addHistoricalCompletedWeekend
  );
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const [batchNumber, setBatchNumber] = useState('119');
  const [startDate, setStartDate] = useState('2018-09-14');
  const [endDate, setEndDate] = useState('2018-09-16');
  const [venueName, setVenueName] = useState('Villa Silvina Retreat House, Tagaytay');
  const [venueAddress, setVenueAddress] = useState('Aguinaldo Hwy, Maitim 2nd East, Tagaytay City');
  const [theme, setTheme] = useState('Love One Another As I Have Loved You');
  const [classPhotoUrl, setClassPhotoUrl] = useState<string>('');

  // Optional Presenting Team Tribute
  const [set1, setSet1] = useState('');
  const [set2, setSet2] = useState('');
  const [set3, setSet3] = useState('');
  const [priest, setPriest] = useState('');
  const [coordinators, setCoordinators] = useState('');
  const [openAfterSave, setOpenAfterSave] = useState(true);

  if (!open) return null;

  const handlePhotoFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setClassPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!startDate || !venueName.trim()) return;

    const presentingTeam: Partial<Record<TeamRoleType, string>> = {};
    if (set1.trim()) presentingTeam.set_1 = set1.trim();
    if (set2.trim()) presentingTeam.set_2 = set2.trim();
    if (set3.trim()) presentingTeam.set_3_mentor = set3.trim();
    if (priest.trim()) presentingTeam.presenting_priest = priest.trim();
    if (coordinators.trim()) presentingTeam.coordinators = coordinators.trim();

    const newId = addHistoricalCompletedWeekend({
      batchNumber: Number(batchNumber) || 100,
      startDate,
      endDate: endDate || startDate,
      venueName: venueName.trim(),
      venueAddress: venueAddress.trim() || undefined,
      theme: theme.trim() || 'Live Your Best Life in Love',
      classPhotoUrl: classPhotoUrl || undefined,
      presentingTeam,
    });

    onClose();
    if (openAfterSave) {
      router.push(`/weekends/${newId}`);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-past-weekend-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-100 border-t-[4px] border-t-[#00A3AD] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 bg-[#FAFAF8] px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="teal">
                <History className="h-3 w-3" />
                Historical Archive
              </Badge>
              <Badge variant="yellow">Pillar 1: The Weekend</Badge>
            </div>
            <h2
              id="add-past-weekend-title"
              className="mt-1.5 font-heading text-lg font-semibold text-[#53565A]"
            >
              Retroactively Add Completed Weekend
            </h2>
            <p className="text-xs text-[#53565A]/75">
              Archive a past WWME DOP Weekend from previous years—automatically generates its Completed Weekend Memory Page.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white text-[#53565A] hover:text-[#CB333B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto overscroll-contain space-y-5 px-4 py-5 safe-pb sm:px-6"
        >
          {/* Core Weekend Metadata */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#53565A]">Start Date *</label>
              <Input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#53565A]">End Date *</label>
              <Input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#53565A]">Batch Number *</label>
              <Input
                type="number"
                min={1}
                required
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
                placeholder="e.g., 119"
              />
            </div>

            <div className="space-y-1 sm:col-span-3">
              <label className="text-xs font-semibold text-[#53565A]">Weekend Theme *</label>
              <Input
                required
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                placeholder="e.g., Love One Another As I Have Loved You"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold text-[#53565A]">Retreat House / Venue *</label>
              <Input
                required
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                placeholder="e.g., Villa Silvina Retreat House, Tagaytay"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#53565A]">Venue City / Address</label>
              <Input
                value={venueAddress}
                onChange={(e) => setVenueAddress(e.target.value)}
                placeholder="Tagaytay City"
              />
            </div>
          </div>

          {/* Class Photo Upload */}
          <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-[#00A3AD]" />
                <span className="text-xs font-semibold text-[#53565A]">
                  Batch Class Photo (Optional)
                </span>
              </div>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoFile}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => photoInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" />
                {classPhotoUrl ? 'Change Class Photo' : 'Upload Class Photo'}
              </Button>
            </div>
            {classPhotoUrl && (
              <div className="relative h-36 w-full overflow-hidden rounded-xl border border-gray-200">
                <img
                  src={classPhotoUrl}
                  alt="Uploaded class photo preview"
                  className="h-full w-full object-cover"
                />
              </div>
            )}
          </div>

          {/* Optional Presenting Team Tribute */}
          <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#CB333B]" />
              <span className="text-xs font-semibold text-[#53565A]">
                Presenting Team Roster (Optional — shown on the Completed Weekend Page)
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                value={set1}
                onChange={(e) => setSet1(e.target.value)}
                placeholder="1st Set Couple (e.g., Rico❤️Liza Santos)"
              />
              <Input
                value={set2}
                onChange={(e) => setSet2(e.target.value)}
                placeholder="2nd Set Couple (e.g., Manny❤️Tessie Bautista)"
              />
              <Input
                value={set3}
                onChange={(e) => setSet3(e.target.value)}
                placeholder="3rd Set Mentor Couple"
              />
              <Input
                value={priest}
                onChange={(e) => setPriest(e.target.value)}
                placeholder="Presenting Priest (e.g., Msgr. Rolly Agustin)"
              />
              <Input
                value={coordinators}
                onChange={(e) => setCoordinators(e.target.value)}
                placeholder="Coordinating Couple (Optional)"
                className="sm:col-span-2"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-[#53565A] cursor-pointer">
            <input
              type="checkbox"
              checked={openAfterSave}
              onChange={(e) => setOpenAfterSave(e.target.checked)}
              className="h-4 w-4 accent-[#00A3AD]"
            />
            <span>Immediately open the new Completed Weekend Page after saving</span>
          </label>

          {/* Footer Actions */}
          <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={onClose} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button type="submit" variant="primary" className="w-full sm:w-auto">
              <CheckCircle2 className="h-4 w-4 text-[#F0B323]" />
              Save Completed Weekend
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AddPastWeekendTriggerButton({ onClick }: { onClick: () => void }) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={onClick}>
      <Plus className="h-3.5 w-3.5 text-[#00A3AD]" />
      Add Past Weekend
    </Button>
  );
}
