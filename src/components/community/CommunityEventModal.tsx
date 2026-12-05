'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CalendarHeart,
  Check,
  ExternalLink,
  MapPin,
  Plus,
  UserCheck,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { Button, Input, Select, Textarea } from '@/components/ui/primitives';
import type {
  CommunityEvent,
  CommunityProfile,
  EventType,
  LibraryDocument,
} from '@/types/communio';

interface CommunityEventModalProps {
  open: boolean;
  event: CommunityEvent | null;
  isCreating?: boolean;
  canManage: boolean; // Pillar 3 or ZET
  myProfileId: string | null;
  communityProfiles: CommunityProfile[];
  libraryDocuments: LibraryDocument[];
  onClose: () => void;
  onSaveEvent: (event: CommunityEvent, isCreating: boolean) => void;
  onToggleMyRsvp?: (eventId: string, profileId: string) => void;
}

const EVENT_TYPE_OPTIONS: Array<{ value: EventType; label: string }> = [
  { value: 'enrichment_session', label: 'Community Enrichment' },
  { value: 'family_day', label: 'Family Day / Camp' },
  { value: 'world_marriage_day', label: 'World Marriage Day (2nd Sun of Feb)' },
  { value: 'world_priest_day', label: 'World Priest Day (3rd Sun of Sep)' },
  { value: 'anniversary', label: 'Chapter Anniversary Celebration' },
];

export function CommunityEventModal({
  open,
  event,
  isCreating = false,
  canManage,
  myProfileId,
  communityProfiles,
  libraryDocuments,
  onClose,
  onSaveEvent,
  onToggleMyRsvp,
}: CommunityEventModalProps) {
  const [title, setTitle] = useState(event?.title ?? '');
  const [eventType, setEventType] = useState<EventType>(
    event?.eventType ?? 'enrichment_session'
  );
  const [eventDate, setEventDate] = useState(
    event?.startDatetime ? event.startDatetime.slice(0, 10) : ''
  );
  const [venueName, setVenueName] = useState(event?.venueName ?? '');
  const [description, setDescription] = useState(event?.description ?? '');
  const [libraryResourceId, setLibraryResourceId] = useState(
    event?.libraryResourceId ?? ''
  );
  const [rsvpProfileIds, setRsvpProfileIds] = useState<string[]>(
    event?.rsvpProfileIds ?? []
  );
  const [rsvpToAddId, setRsvpToAddId] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isMyProfileRsvped = Boolean(
    myProfileId && rsvpProfileIds.includes(myProfileId)
  );
  const linkedDoc = libraryDocuments.find((d) => d.id === libraryResourceId) ?? null;

  const handleToggleSelf = () => {
    if (!myProfileId) return;
    const nextIds = isMyProfileRsvped
      ? rsvpProfileIds.filter((id) => id !== myProfileId)
      : [...rsvpProfileIds, myProfileId];
    setRsvpProfileIds(nextIds);
    if (event && onToggleMyRsvp && !canManage) {
      onToggleMyRsvp(event.id, myProfileId);
    }
  };

  const handleAddRsvpProfile = () => {
    if (!rsvpToAddId || rsvpProfileIds.includes(rsvpToAddId)) return;
    setRsvpProfileIds((prev) => [...prev, rsvpToAddId]);
    setRsvpToAddId('');
  };

  const handleRemoveRsvpProfile = (pid: string) => {
    setRsvpProfileIds((prev) => prev.filter((id) => id !== pid));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canManage || !title.trim()) return;

    const isoDate = eventDate
      ? `${eventDate}T09:00:00`
      : event?.startDatetime || new Date().toISOString();

    const saved: CommunityEvent = {
      id: event?.id || `evt-${Date.now()}`,
      title: title.trim(),
      eventType,
      startDatetime: isoDate,
      endDatetime: event?.endDatetime || isoDate,
      isAllDay: event?.isAllDay ?? false,
      recurrence: event?.recurrence ?? 'none',
      targetAudience: event?.targetAudience ?? 'community_wide',
      venueName: venueName.trim() || 'Diocese of Parañaque',
      description: description.trim(),
      rsvpProfileIds,
      libraryResourceId: libraryResourceId || undefined,
    };

    onSaveEvent(saved, isCreating);
    onClose();
  };

  const rsvpProfiles = rsvpProfileIds
    .map((pid) => communityProfiles.find((p) => p.id === pid))
    .filter((p): p is CommunityProfile => Boolean(p));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="community-event-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header with Standardized Top-Right Close Button */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-gray-100 bg-white px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
              Community Enrichments &amp; Big Gatherings
            </p>
            <h2
              id="community-event-modal-title"
              className="mt-0.5 font-heading text-lg font-medium lowercase text-[#53565A]"
            >
              {isCreating ? 'plan a community gathering' : title || 'gathering details'}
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

        <form onSubmit={handleSubmit} className="space-y-5 p-6 text-xs text-[#53565A]">
          {/* Event Details */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="ce-title" className="block text-[11px] font-semibold text-[#53565A]">
                Gathering Title
              </label>
              <Input
                id="ce-title"
                required
                disabled={!canManage}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., World Marriage Day Diocesan Mass & Renewal of Vows"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="ce-type" className="block text-[11px] font-semibold text-[#53565A]">
                Celebration / Gathering Type
              </label>
              <Select
                id="ce-type"
                disabled={!canManage}
                value={eventType}
                onChange={(e) => setEventType(e.target.value as EventType)}
              >
                {EVENT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <label htmlFor="ce-date" className="block text-[11px] font-semibold text-[#53565A]">
                Date
              </label>
              <Input
                id="ce-date"
                type="date"
                required
                disabled={!canManage}
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="ce-venue" className="block text-[11px] font-semibold text-[#53565A]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#CB333B]" />
                  Parish / Venue
                </span>
              </label>
              <Input
                id="ce-venue"
                required
                disabled={!canManage}
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                placeholder="e.g., St. Andrew Cathedral Parish, Parañaque"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="ce-desc" className="block text-[11px] font-semibold text-[#53565A]">
                Warm Invitation &amp; Program Details
              </label>
              <Textarea
                id="ce-desc"
                rows={3}
                disabled={!canManage}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Share the heart of this gathering, schedule highlights, and what couples or families should bring..."
              />
            </div>
          </div>

          {/* Linked Enrichment Material from /library */}
          <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 font-heading text-xs font-semibold text-[#53565A]">
                <BookOpen className="h-4 w-4 text-[#9A7000]" />
                Linked Enrichment Material (Formation Library)
              </p>
              <Link
                href="/library"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#007a82] hover:underline"
              >
                Open Library
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>

            {canManage ? (
              <Select
                aria-label="Link enrichment material from library"
                value={libraryResourceId}
                onChange={(e) => setLibraryResourceId(e.target.value)}
              >
                <option value="">No enrichment material linked yet (optional)</option>
                {libraryDocuments.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.title} ({doc.category.replace(/_/g, ' ')})
                  </option>
                ))}
              </Select>
            ) : linkedDoc ? (
              <div className="rounded-lg border border-gray-200 bg-white px-3 py-2">
                <p className="font-semibold text-[#53565A]">{linkedDoc.title}</p>
                <p className="text-[11px] text-[#53565A]/75">{linkedDoc.description}</p>
              </div>
            ) : (
              <p className="text-[11px] text-[#53565A]/70">
                Enrichment handout will be shared in the Formation Library.
              </p>
            )}
          </div>

          {/* Community RSVPs */}
          <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 font-heading text-xs font-semibold text-[#53565A]">
                <Users className="h-4 w-4 text-[#00A3AD]" />
                Couples &amp; Priests Joining ({rsvpProfileIds.length})
              </p>
              {myProfileId && (
                <Button
                  type="button"
                  size="sm"
                  variant={isMyProfileRsvped ? 'outline' : 'teal'}
                  onClick={handleToggleSelf}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  {isMyProfileRsvped ? 'Marked as Attending (Undo)' : "Count Us In!"}
                </Button>
              )}
            </div>

            {rsvpProfiles.length === 0 ? (
              <p className="rounded-lg border border-dashed border-gray-200 bg-[#FAFAF8] px-3 py-3 text-center text-[11px] text-[#53565A]/70">
                No RSVPs recorded yet — invite Love Circles and couples to join!
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {rsvpProfiles.map((member) => (
                  <span
                    key={member.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-[#FAFAF8] px-2.5 py-1 text-[11px] font-medium text-[#53565A]"
                  >
                    {member.displayName}
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRsvpProfile(member.id)}
                        aria-label={`Remove ${member.displayName} from RSVPs`}
                        className="cursor-pointer text-[#53565A]/60 hover:text-[#CB333B]"
                      >
                        <UserMinus className="h-3 w-3" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            )}

            {canManage && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Select
                  value={rsvpToAddId}
                  onChange={(e) => setRsvpToAddId(e.target.value)}
                  className="flex-1 min-h-[36px] text-xs"
                >
                  <option value="">Record an RSVP for a couple or priest...</option>
                  {communityProfiles
                    .filter(
                      (p) =>
                        !rsvpProfileIds.includes(p.id) &&
                        p.approvalStatus !== 'rejected'
                    )
                    .slice(0, 80)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.displayName} ({p.homeParish || 'Diocese of Parañaque'})
                      </option>
                    ))}
                </Select>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!rsvpToAddId}
                  onClick={handleAddRsvpProfile}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add RSVP
                </Button>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-4">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-[#53565A]/70">
              <CalendarHeart className="h-3.5 w-3.5 text-[#CB333B]" />
              {canManage
                ? 'Updates reflect across the Community Home & calendar'
                : 'Shared with the Diocese of Parañaque community'}
            </span>
            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="outline" onClick={onClose}>
                Close
              </Button>
              {canManage && (
                <Button type="submit" size="sm" variant="primary">
                  <Check className="h-3.5 w-3.5" />
                  {isCreating ? 'Save Gathering' : 'Save Changes'}
                </Button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
