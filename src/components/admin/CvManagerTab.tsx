import React, { useState } from 'react';
import { ExternalLink, FileText, Trash2, Upload, X } from 'lucide-react';
import { DEFAULT_CV } from '../../data/verifiedCvDefaults';
import {
  deleteCvAdmin,
  saveCvAdmin,
  uploadFileToStorage,
} from '../../services/portfolioService';
import type { CvDocument } from '../../types/portfolio';

interface CvManagerTabProps {
  cv: CvDocument | null;
  onRefresh: () => Promise<void>;
  onNotice: (type: 'success' | 'error', text: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function CvManagerTab({ cv, onRefresh, onNotice }: CvManagerTabProps) {
  const activeCv = cv || DEFAULT_CV;
  const [title, setTitle] = useState(activeCv.title);
  const [allowDownload, setAllowDownload] = useState(activeCv.allowDownload);
  const [selectedPdf, setSelectedPdf] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSelectPdf = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      onNotice('error', 'Please select a valid PDF document.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      onNotice('error', 'PDF file exceeds 10MB limit.');
      return;
    }
    setSelectedPdf(file);
    e.target.value = '';
  };

  const handleUploadSelectedPdf = async () => {
    if (!selectedPdf) return;
    setUploading(true);
    try {
      const uploaded = await uploadFileToStorage(selectedPdf, 'cv-files', selectedPdf.name);
      await saveCvAdmin({
        title: title.trim() || 'Adeniran Samuel Inioluwa — Curriculum Vitae',
        fileName: selectedPdf.name,
        fileUrl: uploaded.url,
        storagePath: uploaded.storagePath,
        fileSizeBytes: uploaded.sizeBytes,
        allowDownload,
      });
      setSelectedPdf(null);
      await onRefresh();
      onNotice('success', 'New CV PDF uploaded and synchronized across the portfolio.');
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'PDF upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveCvAdmin({
        title: title.trim() || activeCv.title,
        fileName: activeCv.fileName,
        fileUrl: activeCv.fileUrl,
        storagePath: activeCv.storagePath,
        fileSizeBytes: activeCv.fileSizeBytes,
        allowDownload,
      });
      await onRefresh();
      onNotice('success', 'CV download visibility and title updated.');
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Could not update CV settings.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#0E2340]">CV / Resume Manager</h2>
        <p className="text-sm text-[#52627A]">
          Manage your downloadable PDF resume across the Hero, About page, and Footer.
        </p>
      </div>

      {/* Active CV Card */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#12233B]/10 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#12233B]/10">
          <div className="flex items-start gap-3">
            <FileText className="w-6 h-6 text-[#C85A17] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <h3 className="font-display text-lg font-bold text-[#0E2340]">{activeCv.title}</h3>
              <p className="text-xs font-mono-tabular text-[#52627A] break-all">
                File: {activeCv.fileName} · Public Download: {allowDownload ? 'Enabled' : 'Disabled'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {activeCv.fileUrl && (
              <a
                href={activeCv.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-[#12233B]/20 text-[#0E2340] rounded-lg hover:bg-[#EDE9DF]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Preview PDF
              </a>
            )}
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Remove Custom CV
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveSettings} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-[#12233B] mb-1">CV Display Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full max-w-lg px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
            />
          </div>

          <label className="inline-flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={allowDownload}
              onChange={(e) => setAllowDownload(e.target.checked)}
              className="w-4 h-4 accent-[#C85A17]"
            />
            <span className="text-sm font-medium text-[#0E2340]">
              Allow visitors and recruiters to download CV publicly
            </span>
          </label>

          <div>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold bg-[#0E2340] text-white rounded-xl hover:bg-[#C85A17] transition-colors"
            >
              Save Settings
            </button>
          </div>
        </form>

        {/* Explicit Select -> Preview -> Upload & Save PDF Section */}
        <div className="pt-4 border-t border-[#12233B]/10 space-y-3">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-[#12233B]">Upload New or Replacement PDF</p>
            <p className="text-xs text-[#52627A]">
              Step 1: Click <strong>Select PDF File</strong>. Step 2: Click <strong>Upload &amp; Save PDF</strong> to publish it live.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <label className="flex-1 flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold border-2 border-dashed border-[#12233B]/20 text-[#0E2340] bg-[#F6F4EF] rounded-xl hover:border-[#C85A17] cursor-pointer">
              <Upload className="w-4 h-4 text-[#C85A17]" />
              <span>{selectedPdf ? 'Change PDF File' : 'Select PDF File'}</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                disabled={uploading}
                onChange={handleSelectPdf}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              disabled={!selectedPdf || uploading}
              onClick={() => void handleUploadSelectedPdf()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold bg-[#0E2340] text-white rounded-xl hover:bg-[#C85A17] disabled:opacity-45 disabled:cursor-not-allowed transition-colors shrink-0"
            >
              <Upload className="w-4 h-4" />
              {uploading ? 'Uploading & Saving...' : 'Upload & Save PDF'}
            </button>
          </div>

          {selectedPdf && (
            <div className="p-3.5 rounded-xl bg-[#F6F4EF] border border-[#12233B]/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="w-5 h-5 text-[#C85A17] shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0E2340] truncate">{selectedPdf.name}</p>
                  <p className="text-xs font-mono-tabular text-[#52627A]">
                    Ready to upload · {formatBytes(selectedPdf.size)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={uploading}
                onClick={() => setSelectedPdf(null)}
                className="p-2 text-[#52627A] hover:text-red-700 rounded-lg shrink-0"
                aria-label="Remove selected PDF"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-[#0E2340]/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-lg font-bold text-[#0E2340]">Remove Custom CV?</h3>
            <p className="text-sm text-[#52627A]">
              Remove the custom stored CV record? Note that the verified bundled CV fallback remains available unless download is disabled.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-4 py-2 text-xs font-semibold border rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await deleteCvAdmin(cv?.storagePath);
                    setConfirmDelete(false);
                    await onRefresh();
                    onNotice('success', 'Custom CV document removed.');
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
