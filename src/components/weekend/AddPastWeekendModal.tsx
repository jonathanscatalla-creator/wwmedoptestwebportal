'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Camera,
  CheckCircle2,
  Church,
  Heart,
  History,
  ListPlus,
  Plus,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  Button,
  Input,
  Textarea,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { ParishSelect } from '@/components/ui/ParishSelect';
import { RosterNameAutocomplete } from '@/components/weekend/RosterNameAutocomplete';
import { VenueSelect } from '@/components/weekend/VenueSelect';
import { useCommunioStore } from '@/store/useCommunioStore';
import { DOP_PARISHES } from '@/lib/parishes';
import {
  DEFAULT_WEEKEND_VENUE_ADDRESS,
  DEFAULT_WEEKEND_VENUE_NAME,
} from '@/lib/venues';
import type { ProfileEntityType, TeamRoleType } from '@/types/communio';

interface ParticipantDraft {
  id: string;
  entityType: ProfileEntityType;
  displayName: string;
  homeParish: string;
}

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
  const [venueName, setVenueName] = useState(DEFAULT_WEEKEND_VENUE_NAME);
  const [venueAddress, setVenueAddress] = useState(DEFAULT_WEEKEND_VENUE_ADDRESS);
  const [classPhotoUrl, setClassPhotoUrl] = useState<string>('');

  // Participating Couples & Priests/Religious
  const [participants, setParticipants] = useState<ParticipantDraft[]>([]);
  const [draftEntityType, setDraftEntityType] = useState<ProfileEntityType>('couple');
  const [draftName, setDraftName] = useState('');
  const [draftParish, setDraftParish] = useState<string>(DOP_PARISHES[0]);
  const [showBulkPaste, setShowBulkPaste] = useState(false);
  const [bulkText, setBulkText] = useState('');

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

  const handleAddParticipant = () => {
    if (!draftName.trim()) return;
    setParticipants((prev) => [
      ...prev,
      {
        id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        entityType: draftEntityType,
        displayName: draftName.trim(),
        homeParish: draftParish,
      },
    ]);
    setDraftName('');
  };

  const handleBulkAdd = () => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const added: ParticipantDraft[] = lines.map((line, idx) => {
      const lower = line.toLowerCase();
      const isReligious =
        lower.startsWith('fr.') ||
        lower.startsWith('rev.') ||
        lower.startsWith('msgr.') ||
        lower.startsWith('sr.') ||
        lower.startsWith('br.') ||
        lower.startsWith('deacon ');
      return {
        id: `pb-${Date.now()}-${idx}`,
        entityType: isReligious ? 'clergy_religious' : 'couple',
        displayName: line,
        homeParish: draftParish,
      };
    });
    setParticipants((prev) => [...prev, ...added]);
    setBulkText('');
    setShowBulkPaste(false);
  };

  const handleRemoveParticipant = (id: string) => {
    setParticipants((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!startDate || !venueName.trim()) return;

    // Include any unsaved name sitting in the input box
    const finalParticipants = draftName.trim()
      ? [
          ...participants,
          {
            id: `p-last-${Date.now()}`,
            entityType: draftEntityType,
            displayName: draftName.trim(),
            homeParish: draftParish,
          },
        ]
      : participants;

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
      classPhotoUrl: classPhotoUrl || undefined,
      presentingTeam,
      participants: finalParticipants.map(({ entityType, displayName, homeParish }) => ({
        entityType,
        displayName,
        homeParish,
      })),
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
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/55 p-3 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90svh] w-[calc(100vw-1.5rem)] max-w-lg sm:max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-100 border-t-[4px] border-t-[#00A3AD] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 bg-[#FAFAF8] px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <EntityTagButton
                variant="teal"
                icon={<History className="h-3 w-3" />}
                target={{
                  kind: 'info',
                  title: 'Historical Weekend Archive',
                  category: 'Diocese of Parañaque History',
                  accentStrip: 'teal',
                  summary:
                    'Past WWME DOP Weekends archived here automatically generate a Completed Weekend Page with batchmates and Presenting Team tributes.',
                }}
              >
                Historical Archive
              </EntityTagButton>
              <EntityTagButton
                variant="yellow"
                target={{
                  kind: 'info',
                  title: 'Pillar 1: The Weekend',
                  category: 'WWME Four Pillars',
                  accentStrip: 'yellow',
                  summary:
                    'Pillar 1 stewards the original Marriage Encounter Weekend experience and preserves historical batch records.',
                }}
              >
                Pillar 1: The Weekend
              </EntityTagButton>
            </div>
            <h2
              id="add-past-weekend-title"
              className="mt-1.5 font-heading text-lg font-semibold text-[#53565A]"
            >
              Retroactively Add Completed Weekend
            </h2>
            <p className="text-xs text-[#53565A]/75">
              Archive a past WWME DOP Weekend from previous years—automatically generates its Completed Weekend Page with classmates &amp; team.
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
                type="text"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                placeholder="e.g., 2019, Aug 2019, or Aug 16, 2019"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#53565A]">End Date *</label>
              <Input
                type="text"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                placeholder="e.g., 2019, Aug 2019, or Aug 18, 2019"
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
              <label className="text-xs font-semibold text-[#53565A]">
                WWME DOP Retreat House Preset
              </label>
              <VenueSelect
                value={venueName}
                includeHistorical
                onSelectVenue={(venue) => {
                  if (!venue) return;
                  setVenueName(venue.name);
                  setVenueAddress(venue.address);
                }}
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold text-[#53565A]">Retreat House / Venue *</label>
              <Input
                required
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                placeholder={`e.g., ${DEFAULT_WEEKEND_VENUE_NAME}`}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#53565A]">Venue City / Address</label>
              <Input
                value={venueAddress}
                onChange={(e) => setVenueAddress(e.target.value)}
                placeholder="Mag-Asawang Ilat, Tagaytay City, Cavite"
              />
            </div>
          </div>

          {/* Participating Couples & Priests/Religious */}
          <div className="rounded-xl border border-[#CB333B]/25 bg-[#FAFAF8] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Heart className="h-4 w-4 text-[#CB333B]" />
                <span className="text-xs font-semibold text-[#53565A]">
                  Participating Couples &amp; Priests/Religious ({participants.length})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkPaste((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#00777F] hover:underline"
              >
                <ListPlus className="h-3.5 w-3.5" />
                {showBulkPaste ? 'Hide Quick Paste' : 'Quick Paste List'}
              </button>
            </div>

            {showBulkPaste ? (
              <div className="space-y-2 rounded-xl border border-gray-200 bg-white p-3">
                <p className="text-[11px] text-[#53565A]/80">
                  Paste one couple or priest/religious per line (e.g., <em>Juan❤️Maria Cruz</em> or <em>Fr. Marco Santos</em>):
                </p>
                <Textarea
                  rows={4}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={'Juan & Maria Cruz\nPedro & Ana Reyes\nFr. Marco Santos'}
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowBulkPaste(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="button" size="sm" variant="teal" onClick={handleBulkAdd}>
                    Add All Lines
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <div className="sm:col-span-3 flex rounded-xl border border-gray-200 bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => setDraftEntityType('couple')}
                      className={`flex-1 cursor-pointer rounded-lg py-1.5 text-[11px] font-semibold transition-colors ${
                        draftEntityType === 'couple'
                          ? 'bg-[#CB333B] text-white'
                          : 'text-[#53565A]'
                      }`}
                    >
                      Couple
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftEntityType('clergy_religious')}
                      className={`flex-1 cursor-pointer rounded-lg py-1.5 text-[11px] font-semibold transition-colors ${
                        draftEntityType === 'clergy_religious'
                          ? 'bg-[#00A3AD] text-white'
                          : 'text-[#53565A]'
                      }`}
                    >
                      Clergy
                    </button>
                  </div>
                  <div className="sm:col-span-5">
                    <Input
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddParticipant();
                        }
                      }}
                      placeholder={
                        draftEntityType === 'couple'
                          ? 'e.g., Carlo❤️Mina Delgado'
                          : 'e.g., Fr. Marco Santos'
                      }
                    />
                  </div>
                  <div className="sm:col-span-4 flex gap-1.5">
                    <div className="min-w-0 flex-1">
                      <ParishSelect value={draftParish} onChange={setDraftParish} />
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={handleAddParticipant}
                      className="h-[42px] shrink-0 px-3"
                      title="Add participant to batch"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {participants.length > 0 && (
              <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                {participants.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-gray-200/80 bg-white px-3 py-1.5 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {p.entityType === 'clergy_religious' ? (
                        <Church className="h-3.5 w-3.5 shrink-0 text-[#00A3AD]" />
                      ) : (
                        <Heart className="h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                      )}
                      <span className="font-semibold text-[#53565A] truncate">{p.displayName}</span>
                      <span className="hidden sm:inline text-[11px] text-[#53565A]/65 truncate">
                        • {p.homeParish}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveParticipant(p.id)}
                      aria-label={`Remove ${p.displayName}`}
                      className="cursor-pointer rounded-full p-1 text-[#53565A]/60 hover:bg-red-50 hover:text-[#CB333B]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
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
              <RosterNameAutocomplete
                label="1st Set Presenting Couple"
                entityFilter="couple"
                value={set1}
                onChange={(name) => setSet1(name)}
                placeholder="Type couple name (e.g., Dado, Jonathan)..."
              />
              <RosterNameAutocomplete
                label="2nd Set Presenting Couple"
                entityFilter="couple"
                value={set2}
                onChange={(name) => setSet2(name)}
                placeholder="Type couple name..."
              />
              <RosterNameAutocomplete
                label="3rd Set Presenting Couple (Mentor)"
                entityFilter="couple"
                value={set3}
                onChange={(name) => setSet3(name)}
                placeholder="Type mentor couple name..."
              />
              <RosterNameAutocomplete
                label="Presenting Priest"
                entityFilter="clergy_religious"
                value={priest}
                onChange={(name) => setPriest(name)}
                placeholder="Type priest name (e.g., Fr. Edgar, Fr. Ricky)..."
              />
              <RosterNameAutocomplete
                label="Coordinating Couple (Optional)"
                entityFilter="couple"
                value={coordinators}
                onChange={(name) => setCoordinators(name)}
                placeholder="Type coordinating couple name..."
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
