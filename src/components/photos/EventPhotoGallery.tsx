'use client';

import { useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Camera,
  Calendar,
  Edit3,
  Image as ImageIcon,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { deletePortalPhoto, uploadPortalPhoto } from '@/lib/photo-client';
import { canUploadEventPhotos, isZetRole, photoViewUrl } from '@/lib/profile-privacy';
import { flushPortalState } from '@/lib/cloud-sync-bridge';
import { formatWeekendName } from '@/lib/utils';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import type { EventPhoto, EventPhotoCategory } from '@/types/communio';

const CATEGORY_LABELS: Record<EventPhotoCategory, string> = {
  weekend: 'Weekend',
  deeper_weekend: 'Deeper Weekend',
  enrichment: 'Enrichment',
  community: 'Community Event',
  other: 'Other',
};

interface EventPhotoGalleryProps {
  /** Optional: lock the gallery & upload form to a specific Weekend */
  weekendId?: string;
  weekendLabel?: string;
  compact?: boolean;
}

export function EventPhotoGallery({
  weekendId,
  weekendLabel,
  compact = false,
}: EventPhotoGalleryProps) {
  const eventPhotos = useCommunioStore((s) => s.eventPhotos ?? []);
  const addEventPhoto = useCommunioStore((s) => s.addEventPhoto);
  const updateEventPhoto = useCommunioStore((s) => s.updateEventPhoto);
  const deleteEventPhoto = useCommunioStore((s) => s.deleteEventPhoto);
  const weekends = useCommunioStore((s) => s.weekends);
  const activeRole = useCommunioStore((s) => s.activeRole);
  const authEmail = useCommunioStore((s) => s.authEmail);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);

  const canUpload = canUploadEventPhotos(activeRole);
  const isZet = isZetRole(activeRole);
  const myProfile = useMemo(
    () => communityProfiles.find((p) => p.id === claimedProfileId) ?? null,
    [communityProfiles, claimedProfileId]
  );

  const [categoryFilter, setCategoryFilter] = useState<EventPhotoCategory | 'all'>('all');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<EventPhoto | null>(null);
  const [isEditingPhoto, setIsEditingPhoto] = useState(false);
  const [editLabel, setEditLabel] = useState('');
  const [editCategory, setEditCategory] = useState<EventPhotoCategory>('weekend');
  const [editDate, setEditDate] = useState('');
  const [editCaption, setEditCaption] = useState('');

  // Upload form state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState<EventPhotoCategory>(weekendId ? 'weekend' : 'weekend');
  const [linkedWeekendId, setLinkedWeekendId] = useState<string>(weekendId ?? '');
  const [eventLabel, setEventLabel] = useState<string>(weekendLabel ?? '');
  const [eventDate, setEventDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [caption, setCaption] = useState<string>('');
  const [privacyConfirmed, setPrivacyConfirmed] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const visiblePhotos = useMemo(() => {
    return eventPhotos.filter((p) => {
      if (weekendId && p.weekendId !== weekendId) return false;
      if (!weekendId && categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      return true;
    });
  }, [eventPhotos, weekendId, categoryFilter]);

  const canDeleteItem = (photo: EventPhoto) =>
    isZet ||
    (canUpload &&
      Boolean(authEmail) &&
      photo.uploadedByEmail.toLowerCase() === authEmail.toLowerCase());

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) {
      setUploadError('Please choose a photo to upload.');
      return;
    }
    if (!privacyConfirmed) {
      setUploadError('Please confirm that participants consented to sharing this community photo.');
      return;
    }

    const chosenWeekend = weekends.find((w) => w.id === (weekendId || linkedWeekendId));
    const resolvedLabel =
      eventLabel.trim() ||
      (chosenWeekend ? formatWeekendName(chosenWeekend.startDate) : CATEGORY_LABELS[category]);

    setUploading(true);
    setUploadError(null);
    try {
      const path = await uploadPortalPhoto(file, 'event');
      addEventPhoto({
        path,
        category: weekendId ? 'weekend' : category,
        weekendId: weekendId || linkedWeekendId || undefined,
        eventLabel: resolvedLabel,
        eventDate: eventDate || undefined,
        caption: caption.trim() || undefined,
        uploadedByEmail: authEmail || 'member@wwmedop.org',
        uploadedByName: myProfile?.displayName || authEmail || 'WWME DOP Team',
        uploadedByRole: activeRole,
      });
      await flushPortalState();
      setFile(null);
      setCaption('');
      if (!weekendId) {
        setEventLabel('');
        setLinkedWeekendId('');
      }
      setPrivacyConfirmed(false);
      setUploadOpen(false);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (photo: EventPhoto) => {
    if (!window.confirm('Delete this photo from the private gallery?')) return;
    deleteEventPhoto(photo.id);
    setSelectedPhoto(null);
    await flushPortalState();
    void deletePortalPhoto(photo.path).catch(() => {});
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-200 bg-gradient-to-r from-[#53565A]/5 via-white to-[#00A3AD]/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <EntityTagButton
              variant="emerald"
              icon={<Lock className="h-3 w-3" />}
              target={{
                kind: 'info',
                category: 'ra 10173 member privacy',
                title: 'Members-Only Photo Album',
                subtitle: 'WWME Diocese of Parañaque Gallery',
                summary:
                  'Uploaded photos are automatically compressed and stripped of EXIF/GPS metadata. Accessible only to signed-in community members.',
              }}
            >
              Members-Only Photo Album
            </EntityTagButton>
            <EntityTagButton
              variant="slate"
              target={{
                kind: 'info',
                category: 'gallery summary',
                title: `${visiblePhotos.length} ${visiblePhotos.length === 1 ? 'Photo' : 'Photos'}`,
                subtitle: weekendLabel ? `${weekendLabel} Album` : 'All Filtered Categories',
                summary: 'Tap any photo to open the full lightbox viewer.',
              }}
            >
              {visiblePhotos.length} {visiblePhotos.length === 1 ? 'photo' : 'photos'}
            </EntityTagButton>
          </div>
          <h2 className="mt-1.5 font-heading text-base font-semibold text-[#53565A] flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-[#CB333B]" />
            {weekendLabel ? `${weekendLabel} — Photo Gallery` : 'Community & Event Photo Gallery'}
          </h2>
          <p className="text-xs text-slate-500">
            {canUpload
              ? 'Weekends, Deeper Weekends, Enrichments & community memories. Photos are compressed and stripped of GPS data automatically.'
              : 'Private gallery for signed-in WWME DOP members. Only ZET, Zone Board, and Event Teams can upload photos.'}
          </p>
        </div>

        {canUpload && (
          <button
            type="button"
            onClick={() => {
              setUploadError(null);
              setUploadOpen(true);
            }}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#CB333B] hover:bg-[#a82830] px-3.5 py-2 text-xs font-semibold text-white shadow-xs"
          >
            <Plus className="h-3.5 w-3.5 text-[#F0B323]" />
            Upload Event Photo
          </button>
        )}
      </div>

      {/* Category filter tabs (only on full gallery) */}
      {!weekendId && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-[#FAFAF8] px-5 py-2.5">
          {(['all', 'weekend', 'deeper_weekend', 'enrichment', 'community', 'other'] as const).map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  categoryFilter === cat
                    ? 'bg-[#53565A] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-[#CB333B]/40'
                }`}
              >
                {cat === 'all' ? 'All Photos' : CATEGORY_LABELS[cat]}
              </button>
            )
          )}
        </div>
      )}

      {/* Grid */}
      <div className={compact ? 'p-4' : 'p-5'}>
        {visiblePhotos.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
            <Camera className="mx-auto h-7 w-7 text-slate-400" />
            <p className="mt-2 text-xs font-semibold text-slate-700">No photos uploaded yet</p>
            <p className="mt-1 text-[11px] text-slate-500">
              {canUpload
                ? 'Click "Upload Event Photo" above to share photos from Weekends, Enrichments, or community gatherings.'
                : 'Event photos uploaded by ZET, Zone Board, or Event Teams will appear here.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {visiblePhotos.map((photo) => {
              const src = photoViewUrl(photo.path);
              return (
                <div
                  key={photo.id}
                  onClick={() => setSelectedPhoto(photo)}
                  className="group cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white transition-all hover:border-[#CB333B]/40 hover:shadow-md"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    {src && (
                      <img
                        src={src}
                        alt={photo.caption || photo.eventLabel}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                    <div className="absolute left-2.5 top-2.5">
                      <EntityTagButton
                        variant="slate"
                        className="bg-slate-900/80 text-white border-white/20 hover:bg-slate-900 hover:text-white"
                        target={
                          photo.weekendId
                            ? { kind: 'weekend', weekendId: photo.weekendId }
                            : {
                                kind: 'info',
                                category: 'event photo',
                                title: photo.eventLabel,
                                subtitle: `${CATEGORY_LABELS[photo.category]} • ${photo.eventDate || photo.uploadedAt.slice(0, 10)}`,
                                summary: photo.caption || `Uploaded by ${photo.uploadedByName}.`,
                              }
                        }
                      >
                        {CATEGORY_LABELS[photo.category]}
                      </EntityTagButton>
                    </div>
                  </div>
                  <div className="p-3 space-y-1">
                    <p className="text-xs font-semibold text-[#53565A] truncate">
                      {photo.eventLabel}
                    </p>
                    {photo.caption && (
                      <p className="text-[11px] text-slate-600 line-clamp-2">{photo.caption}</p>
                    )}
                    <div className="flex items-center justify-between pt-1 text-[10px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {photo.eventDate || photo.uploadedAt.slice(0, 10)}
                      </span>
                      <span className="truncate max-w-[140px]">By {photo.uploadedByName}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Upload Modal */}
      {uploadOpen && canUpload && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
          onClick={() => !uploading && setUploadOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <h3 className="font-heading text-sm font-semibold text-[#53565A]">
                Upload Event Photo (Members-Only)
              </h3>
              <button aria-label="Close"
                type="button"
                disabled={uploading}
                onClick={() => setUploadOpen(false)}
                className="shrink-0 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#CB333B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleUploadSubmit} className="space-y-3.5 p-5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Choose Photo *</label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  required
                />
                <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Automatically compressed and stripped of GPS location &amp; camera info.
                </p>
              </div>

              {!weekendId && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Event Type *</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as EventPhotoCategory)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    >
                      {(Object.keys(CATEGORY_LABELS) as EventPhotoCategory[]).map((k) => (
                        <option key={k} value={k}>
                          {CATEGORY_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Link to Weekend (Optional)
                    </label>
                    <select
                      value={linkedWeekendId}
                      onChange={(e) => {
                        const id = e.target.value;
                        setLinkedWeekendId(id);
                        const w = weekends.find((wk) => wk.id === id);
                        if (w && !eventLabel) setEventLabel(formatWeekendName(w.startDate));
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    >
                      <option value="">None / General Event</option>
                      {[...weekends]
                        .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''))
                        .map((w) => (
                          <option key={w.id} value={w.id}>
                            {formatWeekendName(w.startDate)} — {w.venueName}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Event Title *</label>
                  <input
                    type="text"
                    value={eventLabel}
                    onChange={(e) => setEventLabel(e.target.value)}
                    placeholder="e.g., FEB '27 Weekend or March Enrichment"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Event Date</label>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Caption (Optional)</label>
                <textarea
                  rows={2}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Add a short memory or description..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <label className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-[11px] text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={privacyConfirmed}
                  onChange={(e) => setPrivacyConfirmed(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300"
                />
                <span>
                  I confirm this photo is appropriate for the private WWME Diocese of Parañaque
                  members-only portal and respects participants&apos; privacy (RA 10173).
                </span>
              </label>

              {uploadError && (
                <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-[#CB333B]">
                  {uploadError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => setUploadOpen(false)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading || !file}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#CB333B] hover:bg-[#a82830] disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white"
                >
                  {uploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Camera className="h-3.5 w-3.5" />
                  )}
                  {uploading ? 'Uploading...' : 'Upload Photo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox Viewer */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4"
          onClick={() => {
            setSelectedPhoto(null);
            setIsEditingPhoto(false);
          }}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pl-5 pr-16 py-3.5">
              <button
                aria-label="Close"
                type="button"
                onClick={() => {
                  setSelectedPhoto(null);
                  setIsEditingPhoto(false);
                }}
                className="absolute right-3 top-3 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-[#CB333B]"
              >
                <X className="h-5 w-5" />
              </button>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#53565A] truncate">
                  {selectedPhoto.eventLabel}
                </p>
                <p className="text-[11px] text-slate-500">
                  {CATEGORY_LABELS[selectedPhoto.category]} •{' '}
                  {selectedPhoto.eventDate || selectedPhoto.uploadedAt.slice(0, 10)} • Uploaded by{' '}
                  {selectedPhoto.uploadedByName}
                </p>
              </div>
              {canDeleteItem(selectedPhoto) && !isEditingPhoto && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditLabel(selectedPhoto.eventLabel);
                      setEditCategory(selectedPhoto.category);
                      setEditDate(selectedPhoto.eventDate ?? '');
                      setEditCaption(selectedPhoto.caption ?? '');
                      setIsEditingPhoto(true);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#53565A] hover:border-[#CB333B]/40"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-[#CB333B]" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(selectedPhoto)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-[#CB333B] hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              )}
            </div>
            <div className="bg-slate-900 flex items-center justify-center max-h-[60vh]">
              {photoViewUrl(selectedPhoto.path) && (
                <img
                  src={photoViewUrl(selectedPhoto.path)!}
                  alt={selectedPhoto.caption || selectedPhoto.eventLabel}
                  className="max-h-[60vh] w-auto object-contain"
                />
              )}
            </div>
            {isEditingPhoto ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const patch = {
                    eventLabel: editLabel.trim() || selectedPhoto.eventLabel,
                    category: editCategory,
                    eventDate: editDate || undefined,
                    caption: editCaption.trim() || undefined,
                  };
                  updateEventPhoto(selectedPhoto.id, patch);
                  setSelectedPhoto({ ...selectedPhoto, ...patch });
                  setIsEditingPhoto(false);
                  await flushPortalState();
                }}
                className="space-y-3 bg-[#FAFAF8] p-4 text-xs border-t border-slate-200"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Event Title</label>
                    <input
                      type="text"
                      value={editLabel}
                      onChange={(e) => setEditLabel(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Category</label>
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value as EventPhotoCategory)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    >
                      {(Object.keys(CATEGORY_LABELS) as EventPhotoCategory[]).map((k) => (
                        <option key={k} value={k}>
                          {CATEGORY_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Event Date</label>
                    <input
                      type="date"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Caption</label>
                  <input
                    type="text"
                    value={editCaption}
                    onChange={(e) => setEditCaption(e.target.value)}
                    placeholder="Add a short memory or description..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingPhoto(false)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-lg bg-[#CB333B] hover:bg-[#a82830] px-3.5 py-1.5 text-xs font-semibold text-white"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            ) : (
              selectedPhoto.caption && (
                <div className="px-5 py-3 text-xs text-slate-700 bg-[#FAFAF8]">
                  {selectedPhoto.caption}
                </div>
              )
            )}
          </div>
        </div>
      )}
    </section>
  );
}
