'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { Camera, Loader2, ShieldCheck, Trash2 } from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { deletePortalPhoto, uploadPortalPhoto } from '@/lib/photo-client';
import { photoViewUrl } from '@/lib/profile-privacy';
import { flushPortalState } from '@/lib/cloud-sync-bridge';

interface ProfileAvatarProps {
  displayName: string;
  photoPath?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

function initialsFromName(name: string): string {
  const cleaned = name.replace(/[❤️♥❤&+]/g, ' ').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ME';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfileAvatar({
  displayName,
  photoPath,
  size = 'md',
  className = '',
}: ProfileAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const url = photoViewUrl(photoPath);
  const sizeClass =
    size === 'sm'
      ? 'h-9 w-9 text-xs'
      : size === 'lg'
      ? 'h-20 w-20 text-lg'
      : 'h-12 w-12 text-sm';

  if (url && !imgError) {
    return (
      <img
        src={url}
        alt={displayName}
        onError={() => setImgError(true)}
        className={`${sizeClass} shrink-0 rounded-full object-cover border border-slate-200 bg-slate-100 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} shrink-0 rounded-full bg-gradient-to-br from-[#CB333B]/15 via-[#F0B323]/20 to-[#00A3AD]/15 border border-slate-200 flex items-center justify-center font-heading font-semibold text-[#53565A] ${className}`}
      aria-label={displayName}
    >
      {initialsFromName(displayName)}
    </div>
  );
}

interface ProfilePhotoControlProps {
  profileId: string;
  displayName: string;
  photoPath?: string;
  canEdit: boolean;
}

export function ProfilePhotoControl({
  profileId,
  displayName,
  photoPath,
  canEdit,
}: ProfilePhotoControlProps) {
  const setProfilePhotoPath = useCommunioStore((s) => s.setProfilePhotoPath);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setBusy(true);
    setError(null);
    const previousPath = photoPath;
    try {
      const nextPath = await uploadPortalPhoto(file, 'profile', profileId);
      setProfilePhotoPath(profileId, nextPath);
      await flushPortalState();
      if (previousPath && previousPath !== nextPath) {
        void deletePortalPhoto(previousPath).catch(() => {});
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    if (!photoPath) return;
    setBusy(true);
    setError(null);
    const previousPath = photoPath;
    try {
      setProfilePhotoPath(profileId, undefined);
      await flushPortalState();
      await deletePortalPhoto(previousPath).catch(() => {});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove photo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      <ProfileAvatar displayName={displayName} photoPath={photoPath} size="lg" />
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          {canEdit && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#00A3AD] hover:bg-[#00868f] disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white"
              >
                {busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Camera className="h-3.5 w-3.5" />
                )}
                {photoPath ? 'Change Profile Photo' : 'Upload Profile Photo'}
              </button>
              {photoPath && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRemove}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1.5 text-xs font-semibold text-[#CB333B] hover:bg-red-100 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              )}
            </>
          )}
        </div>
        <p className="flex items-center gap-1 text-[11px] text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          Members-only private storage • GPS &amp; camera info automatically stripped before upload.
        </p>
        {error && <p className="text-xs font-medium text-[#CB333B]">{error}</p>}
      </div>
    </div>
  );
}
