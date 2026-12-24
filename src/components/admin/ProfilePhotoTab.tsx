import React, { useEffect, useState } from 'react';
import { Check, Link2, Trash2, Upload, X } from 'lucide-react';
import { PortraitFrame } from '../PortraitFrame';
import {
  addProfilePhotoAdmin,
  deleteProfilePhotoAdmin,
  isSafeHttpUrl,
  optimizeImageFile,
  saveSiteProfile,
  updateProfilePhotoMetaAdmin,
  uploadFileToStorage,
} from '../../services/portfolioService';
import type { ProfilePhoto, SiteProfile } from '../../types/portfolio';

interface ProfilePhotoTabProps {
  profile: SiteProfile;
  photos: ProfilePhoto[];
  onRefresh: () => Promise<void>;
  onNotice: (type: 'success' | 'error', text: string) => void;
}

interface StagedPhoto {
  id: string;
  file: File;
  previewUrl: string;
}

const FOCAL_PRESETS = [
  { label: 'Upper Center (Portrait Default)', value: '50% 20%' },
  { label: 'Top Center (Tall Framing)', value: '50% 10%' },
  { label: 'Dead Center', value: '50% 50%' },
  { label: 'Left Third', value: '35% 25%' },
  { label: 'Right Third', value: '65% 25%' },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ProfilePhotoTab({ profile, photos, onRefresh, onNotice }: ProfilePhotoTabProps) {
  const [title, setTitle] = useState('');
  const [altText, setAltText] = useState('Adeniran Samuel — Front-End Web Developer portrait');
  const [focalPoint, setFocalPoint] = useState(profile.activePhotoFocus || '50% 20%');
  const [manualUrl, setManualUrl] = useState('');
  const [stagedFiles, setStagedFiles] = useState<StagedPhoto[]>([]);
  const [setNewestActive, setSetNewestActive] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [editingPhoto, setEditingPhoto] = useState<ProfilePhoto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProfilePhoto | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  useEffect(() => {
    return () => {
      stagedFiles.forEach((s) => URL.revokeObjectURL(s.previewUrl));
    };
  }, [stagedFiles]);

  const handleSelectFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const nextStaged: StagedPhoto[] = files.map((file) => ({
      id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setStagedFiles((prev) => [...prev, ...nextStaged]);
    e.target.value = '';
  };

  const removeStagedFile = (id: string) => {
    setStagedFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const clearStagedFiles = () => {
    stagedFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    setStagedFiles([]);
  };

  const handleUploadStaged = async () => {
    if (stagedFiles.length === 0) return;
    setUploading(true);
    let completed = 0;
    setUploadProgress(`Uploading 0 / ${stagedFiles.length}...`);

    try {
      const results = await Promise.all(
        stagedFiles.map(async (item, i) => {
          const optimized = await optimizeImageFile(item.file, 960, 0.78);
          const ext = optimized.mimeType === 'image/jpeg' ? 'jpg' : 'webp';
          const uploaded = await uploadFileToStorage(
            optimized.blob,
            'profile-photos',
            `${item.file.name.replace(/\.[^.]+$/, '')}.${ext}`,
          );

          const baseLabel = title.trim();
          const photoTitle = baseLabel
            ? stagedFiles.length > 1
              ? `${baseLabel} ${i + 1}`
              : baseLabel
            : item.file.name.replace(/\.[^.]+$/, '');

          const finalAlt = altText.trim() || 'Adeniran Samuel portrait';
          const photoId = await addProfilePhotoAdmin({
            title: photoTitle,
            url: uploaded.url,
            storagePath: uploaded.storagePath,
            altText: finalAlt,
            focalPoint,
            mimeType: optimized.mimeType,
            sizeBytes: uploaded.sizeBytes,
            width: optimized.width,
            height: optimized.height,
          });

          completed += 1;
          setUploadProgress(`Uploaded ${completed} / ${stagedFiles.length}...`);
          return {
            id: photoId,
            title: photoTitle,
            url: uploaded.url,
            altText: finalAlt,
            focalPoint,
          };
        }),
      );

      const lastUploaded = results[results.length - 1];
      const mergedCarousel = [...(profile.carouselPhotos || []), ...results].slice(0, 8);
      if (setNewestActive && lastUploaded) {
        await saveSiteProfile({
          ...profile,
          activePhotoId: lastUploaded.id,
          activePhotoUrl: lastUploaded.url,
          activePhotoAlt: lastUploaded.altText,
          activePhotoFocus: focalPoint,
          carouselPhotos: mergedCarousel,
        });
      } else {
        await saveSiteProfile({
          ...profile,
          carouselPhotos: mergedCarousel,
        });
      }

      clearStagedFiles();
      setTitle('');
      await onRefresh();
      onNotice(
        'success',
        `${results.length} photo${results.length === 1 ? '' : 's'} uploaded fast and aligned in your Home carousel.`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Photo upload failed.';
      onNotice('error', `${msg} Make sure you are signed in with your owner Google account.`);
    } finally {
      setUploading(false);
      setUploadProgress('');
    }
  };

  const handleRegisterUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSafeHttpUrl(manualUrl)) {
      onNotice('error', 'Please enter a valid https:// image URL.');
      return;
    }
    setUploading(true);
    try {
      const photoId = await addProfilePhotoAdmin({
        title: title.trim() || 'External Portrait Reference',
        url: manualUrl.trim(),
        altText: altText.trim() || 'Adeniran Samuel portrait',
        focalPoint,
        mimeType: 'image/external',
      });
      await saveSiteProfile({
        ...profile,
        activePhotoId: photoId,
        activePhotoUrl: manualUrl.trim(),
        activePhotoAlt: altText.trim() || 'Adeniran Samuel portrait',
        activePhotoFocus: focalPoint,
      });
      setManualUrl('');
      setTitle('');
      await onRefresh();
      onNotice('success', 'Portrait URL registered and published across the portfolio.');
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Could not save portrait URL.');
    } finally {
      setUploading(false);
    }
  };

  const handleSetActive = async (photo: ProfilePhoto) => {
    try {
      await saveSiteProfile({
        ...profile,
        activePhotoId: photo.id,
        activePhotoUrl: photo.url,
        activePhotoAlt: photo.altText,
        activePhotoFocus: photo.focalPoint,
      });
      setFocalPoint(photo.focalPoint);
      await onRefresh();
      onNotice('success', `"${photo.title}" is now the active portrait across your site.`);
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Could not activate portrait.');
    }
  };

  const handleClearActive = async () => {
    try {
      await saveSiteProfile({
        ...profile,
        activePhotoId: '',
        activePhotoUrl: '',
        activePhotoAlt: 'Adeniran Samuel portrait',
        activePhotoFocus: '50% 20%',
      });
      await onRefresh();
      onNotice('success', 'Active portrait cleared.');
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Failed to clear active portrait.');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPhoto) return;
    try {
      await updateProfilePhotoMetaAdmin(editingPhoto.id, {
        title: editingPhoto.title,
        altText: editingPhoto.altText,
        focalPoint: editingPhoto.focalPoint,
      });
      const updatedCarousel = (profile.carouselPhotos || []).map((c) =>
        c.id === editingPhoto.id || c.url === editingPhoto.url
          ? {
              ...c,
              title: editingPhoto.title,
              altText: editingPhoto.altText,
              focalPoint: editingPhoto.focalPoint,
            }
          : c,
      );
      if (profile.activePhotoId === editingPhoto.id || profile.activePhotoUrl === editingPhoto.url) {
        await saveSiteProfile({
          ...profile,
          activePhotoAlt: editingPhoto.altText,
          activePhotoFocus: editingPhoto.focalPoint,
          carouselPhotos: updatedCarousel,
        });
      } else if ((profile.carouselPhotos || []).some((c) => c.id === editingPhoto.id || c.url === editingPhoto.url)) {
        await saveSiteProfile({
          ...profile,
          carouselPhotos: updatedCarousel,
        });
      }
      setEditingPhoto(null);
      await onRefresh();
      onNotice('success', 'Portrait framing and metadata updated.');
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Could not update portrait metadata.');
    }
  };

  const handleToggleCarousel = async (photo: ProfilePhoto) => {
    const current = profile.carouselPhotos || [];
    const exists = current.some((c) => c.id === photo.id || c.url === photo.url);
    let nextCarousel = current;
    if (exists) {
      nextCarousel = current.filter((c) => c.id !== photo.id && c.url !== photo.url);
    } else {
      if (current.length >= 8) {
        onNotice('error', 'Home carousel supports up to 8 portraits. Remove one first.');
        return;
      }
      nextCarousel = [
        ...current,
        {
          id: photo.id,
          title: photo.title,
          url: photo.url,
          altText: photo.altText,
          focalPoint: photo.focalPoint,
        },
      ];
    }
    try {
      await saveSiteProfile({
        ...profile,
        carouselPhotos: nextCarousel,
      });
      await onRefresh();
      onNotice(
        'success',
        exists
          ? `"${photo.title}" removed from Home carousel.`
          : `"${photo.title}" added to Home carousel.`,
      );
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Could not update Home carousel.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const wasActive =
        profile.activePhotoId === deleteTarget.id || profile.activePhotoUrl === deleteTarget.url;
      const filteredCarousel = (profile.carouselPhotos || []).filter(
        (c) => c.id !== deleteTarget.id && c.url !== deleteTarget.url,
      );
      await deleteProfilePhotoAdmin(deleteTarget);
      await saveSiteProfile({
        ...profile,
        ...(wasActive
          ? {
              activePhotoId: '',
              activePhotoUrl: '',
              activePhotoAlt: 'Adeniran Samuel portrait',
              activePhotoFocus: '50% 20%',
            }
          : {}),
        carouselPhotos: filteredCarousel,
      });
      setDeleteTarget(null);
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
      await onRefresh();
      onNotice('success', 'Portrait deleted cleanly.');
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Could not delete portrait.');
    }
  };

  const toggleSelectPhoto = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleBulkDelete = async () => {
    const targets = photos.filter((p) => selectedIds.includes(p.id));
    if (targets.length === 0) return;
    setBulkDeleting(true);
    try {
      const deletedIdSet = new Set(targets.map((t) => t.id));
      const deletedUrlSet = new Set(targets.map((t) => t.url));
      const wasActiveDeleted =
        deletedIdSet.has(profile.activePhotoId || '') ||
        deletedUrlSet.has(profile.activePhotoUrl || '');

      await Promise.all(targets.map((p) => deleteProfilePhotoAdmin(p)));

      const remainingCarousel = (profile.carouselPhotos || []).filter(
        (c) => !deletedIdSet.has(c.id) && !deletedUrlSet.has(c.url),
      );
      await saveSiteProfile({
        ...profile,
        ...(wasActiveDeleted
          ? {
              activePhotoId: remainingCarousel[0]?.id || '',
              activePhotoUrl: remainingCarousel[0]?.url || '',
              activePhotoAlt: remainingCarousel[0]?.altText || 'Adeniran Samuel portrait',
              activePhotoFocus: remainingCarousel[0]?.focalPoint || '50% 20%',
            }
          : {}),
        carouselPhotos: remainingCarousel,
      });

      setSelectedIds([]);
      setConfirmBulkDelete(false);
      await onRefresh();
      onNotice('success', `Deleted ${targets.length} portrait(s).`);
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Bulk delete failed.');
    } finally {
      setBulkDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#0E2340]">Profile Photo Manager</h2>
          <p className="text-sm text-[#52627A]">
            Select one or multiple photos, review previews, then click <strong>Upload</strong> to save them.
          </p>
        </div>
        {profile.activePhotoUrl && (
          <button
            type="button"
            onClick={() => void handleClearActive()}
            className="px-4 py-2 text-xs font-semibold border border-[#12233B]/20 text-[#0E2340] rounded-lg hover:bg-white transition-colors"
          >
            Clear Active Portrait
          </button>
        )}
      </div>

      {/* Upload Multiple Photos Card */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#12233B]/10 space-y-5">
        <div className="space-y-1">
          <h3 className="font-display text-lg font-bold text-[#0E2340]">
            Upload Portrait Photo(s)
          </h3>
          <p className="text-xs text-[#52627A]">
            Choose one or more JPG, PNG, or WebP images. Selected files appear below before you upload.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="photo-title" className="block text-xs font-semibold text-[#12233B] mb-1">
              Photo Label (optional)
            </label>
            <input
              id="photo-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Headshot 2026"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
            />
          </div>
          <div>
            <label htmlFor="photo-alt" className="block text-xs font-semibold text-[#12233B] mb-1">
              Accessible Alt Text
            </label>
            <input
              id="photo-alt"
              type="text"
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
            />
          </div>
        </div>

        <label className="flex flex-col sm:flex-row items-center justify-center gap-2 w-full px-4 py-5 border-2 border-dashed border-[#12233B]/20 rounded-xl bg-[#F6F4EF] hover:border-[#C85A17] cursor-pointer text-sm font-semibold text-[#0E2340] transition-colors text-center">
          <Upload className="w-4 h-4 text-[#C85A17] shrink-0" />
          <span>Select Photo File(s) — multiple allowed</span>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/jpg,image/png,image/webp"
            disabled={uploading}
            onChange={handleSelectFiles}
            className="sr-only"
          />
        </label>

        {/* Staged Preview Grid + Explicit Upload Button */}
        {stagedFiles.length > 0 && (
          <div className="space-y-4 pt-2 border-t border-[#12233B]/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#0E2340]">
                Selected for upload ({stagedFiles.length})
              </p>
              <button
                type="button"
                disabled={uploading}
                onClick={clearStagedFiles}
                className="text-xs font-semibold text-[#52627A] hover:text-red-700"
              >
                Clear All
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {stagedFiles.map((item) => (
                <div
                  key={item.id}
                  className="relative bg-[#F6F4EF] border border-[#12233B]/10 rounded-xl overflow-hidden"
                >
                  <div className="aspect-[3/4] w-full bg-[#0E2340] overflow-hidden">
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => removeStagedFile(item.id)}
                    aria-label={`Remove ${item.file.name}`}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#0E2340]/85 text-white flex items-center justify-center hover:bg-red-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                  <div className="p-2">
                    <p className="text-[11px] font-medium text-[#0E2340] truncate">{item.file.name}</p>
                    <p className="text-[10px] font-mono-tabular text-[#52627A]">
                      {formatBytes(item.file.size)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2.5 text-xs font-medium text-[#0E2340] cursor-pointer">
                <input
                  type="checkbox"
                  checked={setNewestActive}
                  onChange={(e) => setSetNewestActive(e.target.checked)}
                  className="w-4 h-4 accent-[#C85A17]"
                />
                <span>Set uploaded photo as active profile portrait</span>
              </label>

              <button
                type="button"
                disabled={uploading}
                onClick={() => void handleUploadStaged()}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold bg-[#0E2340] text-white rounded-xl hover:bg-[#C85A17] disabled:opacity-60 transition-colors"
              >
                <Upload className="w-4 h-4" />
                {uploading
                  ? uploadProgress || 'Uploading...'
                  : `Upload ${stagedFiles.length} Photo${stagedFiles.length === 1 ? '' : 's'}`}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Live Preview & Manual URL Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#12233B]/10 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#0E2340]">Active Site Preview</h3>
          <div className="flex items-center gap-4">
            <PortraitFrame
              url={profile.activePhotoUrl}
              alt={profile.activePhotoAlt}
              focalPoint={focalPoint}
              variant="hero"
              className="w-24 aspect-[3/4] rounded-xl shrink-0"
            />
            <div className="space-y-3 min-w-0 flex-1">
              <div className="flex items-center gap-3">
                <PortraitFrame
                  url={profile.activePhotoUrl}
                  alt={profile.activePhotoAlt}
                  focalPoint={focalPoint}
                  variant="avatar"
                  className="w-12 h-12 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0E2340]">Avatar Preview</p>
                  <p className="text-[11px] font-mono-tabular text-[#52627A] truncate">
                    {focalPoint}
                  </p>
                </div>
              </div>
              <div>
                <label htmlFor="focal-select" className="block text-[11px] font-semibold text-[#12233B] mb-1">
                  Crop Framing
                </label>
                <select
                  id="focal-select"
                  value={focalPoint}
                  onChange={(e) => setFocalPoint(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#F6F4EF] border border-[#12233B]/15 rounded-lg"
                >
                  {FOCAL_PRESETS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              {profile.activePhotoUrl && focalPoint !== profile.activePhotoFocus && (
                <button
                  type="button"
                  onClick={async () => {
                    await saveSiteProfile({ ...profile, activePhotoFocus: focalPoint });
                    await onRefresh();
                    onNotice('success', 'Active portrait framing updated.');
                  }}
                  className="px-3.5 py-1.5 text-xs font-semibold bg-[#C85A17] text-white rounded-lg"
                >
                  Apply Framing
                </button>
              )}
            </div>
          </div>
        </div>

        <form onSubmit={handleRegisterUrl} className="bg-white p-5 sm:p-6 rounded-2xl border border-[#12233B]/10 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#0E2340]">Or Add Hosted Image URL</h3>
          <p className="text-xs text-[#52627A] leading-relaxed">
            Paste an HTTPS portrait URL if you host your image externally.
          </p>
          <div>
            <label htmlFor="manual-photo-url" className="block text-xs font-semibold text-[#12233B] mb-1">
              Image URL (HTTPS)
            </label>
            <input
              id="manual-photo-url"
              type="url"
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
            />
          </div>
          <button
            type="submit"
            disabled={uploading || !manualUrl.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#0E2340] text-white rounded-xl hover:bg-[#C85A17] disabled:opacity-60 transition-colors"
          >
            <Link2 className="w-4 h-4" />
            Save & Publish URL
          </button>
        </form>
      </div>

      {/* Private Photo Library List with Dedicated Delete Controls */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#12233B]/10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[#0E2340]">
              Saved Photo Library ({photos.length})
            </h3>
            <p className="text-xs text-[#52627A]">
              All portraits are locked to a uniform 3:4 frame. Select checkboxes to delete multiple photos at once.
            </p>
          </div>
          {photos.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSelectedIds(selectedIds.length === photos.length ? [] : photos.map((p) => p.id))
                }
                className="px-3 py-1.5 text-xs font-semibold border border-[#12233B]/15 rounded-lg text-[#0E2340] hover:bg-[#F6F4EF]"
              >
                {selectedIds.length === photos.length ? 'Clear Selection' : 'Select All'}
              </button>
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmBulkDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-red-700 text-white rounded-lg hover:bg-red-800"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Selected ({selectedIds.length})
                </button>
              )}
            </div>
          )}
        </div>

        {photos.length === 0 ? (
          <p className="text-sm text-[#52627A] py-3">
            No saved portraits yet. Select photos above and click <strong>Upload</strong> to add them.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {photos.map((photo) => {
              const isActive =
                profile.activePhotoId === photo.id || profile.activePhotoUrl === photo.url;
              const inCarousel = (profile.carouselPhotos || []).some(
                (c) => c.id === photo.id || c.url === photo.url,
              );
              const isSelected = selectedIds.includes(photo.id);
              return (
                <div
                  key={photo.id}
                  className={`rounded-2xl border overflow-hidden bg-[#F6F4EF] flex flex-col ${
                    isSelected
                      ? 'border-red-600 ring-1 ring-red-500/40'
                      : isActive
                        ? 'border-[#C85A17] ring-1 ring-[#C85A17]/40'
                        : 'border-[#12233B]/10'
                  }`}
                >
                  <div className="relative aspect-[3/4] w-full bg-[#0E2340] overflow-hidden">
                    <img
                      src={photo.url}
                      alt={photo.altText}
                      referrerPolicy="no-referrer"
                      style={{ objectPosition: photo.focalPoint }}
                      className="w-full h-full object-cover"
                    />
                    <label className="absolute top-2 left-2 flex items-center justify-center w-6 h-6 rounded-md bg-white/90 border border-[#12233B]/20 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectPhoto(photo.id)}
                        aria-label={`Select ${photo.title}`}
                        className="w-3.5 h-3.5 accent-red-700"
                      />
                    </label>
                  </div>
                  <div className="p-3 flex flex-col justify-between gap-2.5 flex-1">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0E2340] truncate">{photo.title}</p>
                      <p className="text-[10px] font-mono-tabular text-[#52627A] truncate">
                        {photo.focalPoint}
                        {photo.width ? ` · ${photo.width}x${photo.height}` : ''}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => void handleToggleCarousel(photo)}
                        className={`w-full px-2 py-1.5 text-[11px] font-semibold rounded-lg border transition-colors ${
                          inCarousel
                            ? 'bg-[#0E2340]/10 border-[#0E2340]/30 text-[#0E2340]'
                            : 'bg-white border-[#12233B]/15 text-[#52627A] hover:border-[#0E2340]'
                        }`}
                      >
                        {inCarousel ? '✓ In Home Carousel' : '+ Add to Carousel'}
                      </button>
                      <div className="grid grid-cols-2 gap-1.5">
                        {isActive ? (
                          <span className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold bg-[#0E2340] text-white rounded-lg">
                            <Check className="w-3 h-3 text-[#C85A17]" />
                            Active
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleSetActive(photo)}
                            className="px-2 py-1.5 text-[11px] font-semibold border border-[#12233B]/20 bg-white text-[#0E2340] rounded-lg hover:border-[#C85A17]"
                          >
                            Use
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingPhoto(photo)}
                          className="px-2 py-1.5 text-[11px] font-semibold border border-[#12233B]/15 bg-white text-[#52627A] rounded-lg hover:text-[#0E2340]"
                        >
                          Edit
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(photo)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] font-semibold text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete Photo
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bulk Delete Confirmation Modal */}
      {confirmBulkDelete && (
        <div className="fixed inset-0 z-50 bg-[#0E2340]/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-lg font-bold text-[#0E2340]">
              Delete {selectedIds.length} Selected Photo(s)?
            </h3>
            <p className="text-sm text-[#52627A]">
              This will permanently remove the selected portraits from your library and Home carousel.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={bulkDeleting}
                onClick={() => setConfirmBulkDelete(false)}
                className="px-4 py-2 text-xs font-semibold border border-[#12233B]/15 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={bulkDeleting}
                onClick={() => void handleBulkDelete()}
                className="px-4 py-2 text-xs font-semibold bg-red-700 text-white rounded-lg disabled:opacity-60"
              >
                {bulkDeleting ? 'Deleting...' : 'Delete All Selected'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Metadata Modal */}
      {editingPhoto && (
        <div className="fixed inset-0 z-50 bg-[#0E2340]/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#0E2340]">Edit Photo Settings</h3>
              <button type="button" onClick={() => setEditingPhoto(null)} aria-label="Close">
                <X className="w-5 h-5 text-[#52627A]" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#12233B] mb-1">Label</label>
              <input
                type="text"
                required
                value={editingPhoto.title}
                onChange={(e) => setEditingPhoto({ ...editingPhoto, title: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#12233B] mb-1">Alt Text</label>
              <input
                type="text"
                required
                value={editingPhoto.altText}
                onChange={(e) => setEditingPhoto({ ...editingPhoto, altText: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#12233B] mb-1">Focal Point</label>
              <select
                value={editingPhoto.focalPoint}
                onChange={(e) => setEditingPhoto({ ...editingPhoto, focalPoint: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
              >
                {FOCAL_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingPhoto(null)}
                className="px-4 py-2 text-xs font-semibold border border-[#12233B]/15 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-[#0E2340] text-white rounded-lg"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-[#0E2340]/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-lg font-bold text-[#0E2340]">Delete Portrait?</h3>
            <p className="text-sm text-[#52627A]">
              Remove <strong>{deleteTarget.title}</strong> permanently?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-semibold border border-[#12233B]/15 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 text-xs font-semibold bg-red-700 text-white rounded-lg"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
