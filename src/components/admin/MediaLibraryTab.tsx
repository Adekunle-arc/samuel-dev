import React, { useEffect, useState } from 'react';
import { Trash2, Upload, X } from 'lucide-react';
import {
  addMediaAssetAdmin,
  deleteMediaAssetAdmin,
  isSafeHttpUrl,
  optimizeImageFile,
  uploadFileToStorage,
} from '../../services/portfolioService';
import type { MediaAsset, PortfolioProject, SiteProfile } from '../../types/portfolio';

interface MediaLibraryTabProps {
  mediaLibrary: MediaAsset[];
  profile: SiteProfile;
  projects: PortfolioProject[];
  onRefresh: () => Promise<void>;
  onNotice: (type: 'success' | 'error', text: string) => void;
}

interface StagedAsset {
  id: string;
  file: File;
  previewUrl: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function MediaLibraryTab({
  mediaLibrary,
  profile,
  projects,
  onRefresh,
  onNotice,
}: MediaLibraryTabProps) {
  const [filter, setFilter] = useState<'All' | 'Profile' | 'Projects' | 'General'>('All');
  const [category, setCategory] = useState<'Profile' | 'Projects' | 'General'>('Projects');
  const [title, setTitle] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [stagedAssets, setStagedAssets] = useState<StagedAsset[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<MediaAsset | null>(null);

  useEffect(() => {
    return () => {
      stagedAssets.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, [stagedAssets]);

  const filteredAssets =
    filter === 'All' ? mediaLibrary : mediaLibrary.filter((m) => m.category === filter);

  const isAssetInUse = (url: string): string | null => {
    if (profile.activePhotoUrl === url) return 'Active Profile Portrait';
    const proj = projects.find(
      (p) => p.coverImageUrl === url || (p.screenshots || []).includes(url),
    );
    if (proj) return `Project: ${proj.title}`;
    return null;
  };

  const handleSelectFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const next: StagedAsset[] = files.map((file) => ({
      id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setStagedAssets((prev) => [...prev, ...next]);
    e.target.value = '';
  };

  const removeStaged = (id: string) => {
    setStagedAssets((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const clearStaged = () => {
    stagedAssets.forEach((i) => URL.revokeObjectURL(i.previewUrl));
    setStagedAssets([]);
  };

  const handleUploadStaged = async () => {
    if (stagedAssets.length === 0) return;
    setUploading(true);
    let completed = 0;
    setUploadProgress(`Uploading 0 / ${stagedAssets.length}...`);

    try {
      await Promise.all(
        stagedAssets.map(async (item, i) => {
          const opt = await optimizeImageFile(item.file, 960, 0.78);
          const ext = opt.mimeType === 'image/jpeg' ? 'jpg' : 'webp';
          const uploaded = await uploadFileToStorage(
            opt.blob,
            category === 'Profile' ? 'profile-photos' : 'project-media',
            `${item.file.name.replace(/\.[^.]+$/, '')}.${ext}`,
          );

          const baseTitle = title.trim();
          const assetTitle = baseTitle
            ? stagedAssets.length > 1
              ? `${baseTitle} ${i + 1}`
              : baseTitle
            : item.file.name.replace(/\.[^.]+$/, '');

          await addMediaAssetAdmin({
            title: assetTitle,
            category,
            url: uploaded.url,
            storagePath: uploaded.storagePath,
            altText: assetTitle,
            mimeType: opt.mimeType,
            sizeBytes: uploaded.sizeBytes,
          });
          completed += 1;
          setUploadProgress(`Uploaded ${completed} / ${stagedAssets.length}...`);
        }),
      );

      clearStaged();
      setTitle('');
      await onRefresh();
      onNotice(
        'success',
        `${stagedAssets.length} image${stagedAssets.length === 1 ? '' : 's'} uploaded fast to Media Library.`,
      );
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Media upload failed.');
    } finally {
      setUploading(false);
      setUploadProgress('');
    }
  };

  const handleRegisterUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSafeHttpUrl(manualUrl)) {
      onNotice('error', 'Enter a valid https:// image URL.');
      return;
    }
    try {
      await addMediaAssetAdmin({
        title: title.trim() || 'Linked Asset',
        category,
        url: manualUrl.trim(),
        altText: title.trim() || 'Linked asset',
        mimeType: 'image/external',
      });
      setManualUrl('');
      setTitle('');
      await onRefresh();
      onNotice('success', 'External asset registered in Media Library.');
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Failed to register asset.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#0E2340]">Media Library</h2>
        <p className="text-sm text-[#52627A]">
          Select one or multiple images, preview them, then click <strong>Upload</strong> to add them to your library.
        </p>
      </div>

      {/* Upload / Register Box */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#12233B]/10 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#12233B] mb-1">
              Asset Title (optional)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Project Screenshot"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#12233B] mb-1">Folder Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as 'Profile' | 'Projects' | 'General')}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
            >
              <option value="Projects">Projects</option>
              <option value="Profile">Profile</option>
              <option value="General">General</option>
            </select>
          </div>
          <div className="flex items-end">
            <label className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold border-2 border-dashed border-[#12233B]/20 bg-[#F6F4EF] text-[#0E2340] rounded-xl hover:border-[#C85A17] cursor-pointer transition-colors">
              <Upload className="w-4 h-4 text-[#C85A17]" />
              <span>Select Image(s)</span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/jpg,image/png,image/webp"
                disabled={uploading}
                onChange={handleSelectFiles}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        {/* Staged Preview Grid */}
        {stagedAssets.length > 0 && (
          <div className="space-y-4 pt-3 border-t border-[#12233B]/10">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#0E2340]">
                Selected for upload ({stagedAssets.length})
              </p>
              <button
                type="button"
                disabled={uploading}
                onClick={clearStaged}
                className="text-xs font-semibold text-[#52627A] hover:text-red-700"
              >
                Clear All
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {stagedAssets.map((item) => (
                <div
                  key={item.id}
                  className="relative bg-[#F6F4EF] border border-[#12233B]/10 rounded-xl overflow-hidden"
                >
                  <div className="aspect-[4/3] w-full bg-[#0E2340] overflow-hidden">
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => removeStaged(item.id)}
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
            <div className="flex justify-end">
              <button
                type="button"
                disabled={uploading}
                onClick={() => void handleUploadStaged()}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold bg-[#0E2340] text-white rounded-xl hover:bg-[#C85A17] disabled:opacity-60 transition-colors"
              >
                <Upload className="w-4 h-4" />
                {uploading
                  ? uploadProgress || 'Uploading...'
                  : `Upload ${stagedAssets.length} Asset${stagedAssets.length === 1 ? '' : 's'}`}
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleRegisterUrl} className="flex flex-col sm:flex-row gap-3 pt-3 border-t border-[#12233B]/10">
          <input
            type="url"
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            placeholder="Or paste hosted HTTPS image URL..."
            className="flex-1 px-3.5 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
          />
          <button
            type="submit"
            disabled={!manualUrl.trim()}
            className="px-4 py-2 text-xs font-semibold border border-[#12233B]/20 text-[#0E2340] rounded-xl hover:bg-[#EDE9DF] disabled:opacity-50"
          >
            Register URL
          </button>
        </form>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {(['All', 'Projects', 'Profile', 'General'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg ${
              filter === cat
                ? 'bg-[#0E2340] text-white'
                : 'bg-white border border-[#12233B]/15 text-[#12233B]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Asset Grid (Fixed Uniform 4:3 Frames) */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#12233B]/10">
        {filteredAssets.length === 0 ? (
          <p className="p-6 text-sm text-[#52627A] text-center">No media assets found in this folder.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredAssets.map((asset) => {
              const usedBy = isAssetInUse(asset.url);
              return (
                <div
                  key={asset.id}
                  className="rounded-xl border border-[#12233B]/10 overflow-hidden bg-[#F6F4EF] flex flex-col"
                >
                  <div className="aspect-[4/3] w-full bg-[#0E2340] overflow-hidden">
                    <img
                      src={asset.url}
                      alt={asset.altText || asset.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0E2340] truncate">{asset.title}</p>
                      <p className="text-[10px] font-mono-tabular text-[#52627A] truncate">
                        {asset.category}
                        {usedBy ? ' · In use' : ' · Unused'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (usedBy) {
                          onNotice('error', `Cannot delete "${asset.title}" because it is used by ${usedBy}.`);
                          return;
                        }
                        setDeleteTarget(asset);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-[#0E2340]/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-lg font-bold text-[#0E2340]">Delete Asset?</h3>
            <p className="text-sm text-[#52627A]">
              Permanently remove <strong>{deleteTarget.title}</strong> from Media Library?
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
                onClick={async () => {
                  try {
                    await deleteMediaAssetAdmin(deleteTarget);
                    setDeleteTarget(null);
                    await onRefresh();
                    onNotice('success', 'Media asset deleted.');
                  } catch (err) {
                    onNotice('error', err instanceof Error ? err.message : 'Delete failed.');
                  }
                }}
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
