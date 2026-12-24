import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  addMediaAssetAdmin,
  deleteProjectAdmin,
  optimizeImageFile,
  sanitizeSlug,
  saveProjectAdmin,
  uploadFileToStorage,
} from '../../services/portfolioService';
import type { MediaAsset, PortfolioProject } from '../../types/portfolio';

interface ProjectsTabProps {
  projects: PortfolioProject[];
  mediaLibrary: MediaAsset[];
  legacyCount: number;
  cleaningLegacy: boolean;
  onClearLegacy: () => Promise<void>;
  onRefresh: () => Promise<void>;
  onNotice: (type: 'success' | 'error', text: string) => void;
}

const EMPTY_PROJECT: Omit<PortfolioProject, 'id' | 'createdAt' | 'updatedAt'> = {
  slug: '',
  title: '',
  category: 'Web Development',
  shortDescription: '',
  overview: '',
  problemSolved: '',
  objectives: '',
  roleAndContribution: '',
  implementationDetails: '',
  challengesAndSolutions: '',
  technologies: [],
  coverImageUrl: '',
  screenshots: [],
  liveUrl: '',
  githubUrl: '',
  completionDate: '',
  status: 'draft',
  displayOrder: 1,
  featured: false,
  isPlaceholder: false,
};

export function ProjectsTab({
  projects,
  mediaLibrary,
  legacyCount,
  cleaningLegacy,
  onClearLegacy,
  onRefresh,
  onNotice,
}: ProjectsTabProps) {
  const [editing, setEditing] = useState<(typeof EMPTY_PROJECT & { id?: string }) | null>(null);
  const [techText, setTechText] = useState('');
  const [screenshotsText, setScreenshotsText] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [previewProject, setPreviewProject] = useState<PortfolioProject | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PortfolioProject | null>(null);

  const sortedProjects = [...projects].sort((a, b) => a.displayOrder - b.displayOrder);

  const openEditor = (proj?: PortfolioProject) => {
    if (proj) {
      setEditing({ ...proj });
      setTechText((proj.technologies || []).join(', '));
      setScreenshotsText((proj.screenshots || []).join('\n'));
    } else {
      setEditing({
        ...EMPTY_PROJECT,
        displayOrder: sortedProjects.length + 1,
      });
      setTechText('HTML5, CSS3, JavaScript');
      setScreenshotsText('');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const technologies = techText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const screenshots = screenshotsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      await saveProjectAdmin({
        ...editing,
        slug: sanitizeSlug(editing.slug || editing.title),
        technologies,
        screenshots,
      });
      setEditing(null);
      await onRefresh();
      onNotice('success', 'Project case study saved and published state updated.');
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Could not save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    const swapIdx = index + delta;
    if (swapIdx < 0 || swapIdx >= sortedProjects.length) return;
    const current = sortedProjects[index];
    const target = sortedProjects[swapIdx];
    try {
      await saveProjectAdmin({ ...current, displayOrder: target.displayOrder });
      await saveProjectAdmin({ ...target, displayOrder: current.displayOrder });
      await onRefresh();
      onNotice('success', 'Display order updated.');
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Reorder failed.');
    }
  };

  const handleToggleStatus = async (proj: PortfolioProject) => {
    const nextStatus = proj.status === 'published' ? 'draft' : 'published';
    try {
      await saveProjectAdmin({ ...proj, status: nextStatus });
      await onRefresh();
      onNotice('success', `"${proj.title}" is now ${nextStatus}.`);
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const handleUploadProjectImage = async (e: React.ChangeEvent<HTMLInputElement>, target: 'cover' | 'gallery') => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploadingCover(true);
    try {
      const opt = await optimizeImageFile(file, 1600, 0.85);
      const uploaded = await uploadFileToStorage(
        opt.blob,
        'project-media',
        `${file.name.replace(/\.[^.]+$/, '')}.${opt.mimeType === 'image/png' ? 'png' : 'webp'}`,
      );
      await addMediaAssetAdmin({
        title: `${editing.title || 'Project'} (${target})`,
        category: 'Projects',
        url: uploaded.url,
        storagePath: uploaded.storagePath,
        altText: editing.title || 'Project preview',
        mimeType: opt.mimeType,
        sizeBytes: uploaded.sizeBytes,
      });

      if (target === 'cover') {
        setEditing({ ...editing, coverImageUrl: uploaded.url });
      } else {
        setScreenshotsText((prev) => (prev ? `${prev}\n${uploaded.url}` : uploaded.url));
      }
      await onRefresh();
      onNotice('success', 'Image optimized, stored in Media Library, and attached to project.');
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Project image upload failed.');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const projectMedia = mediaLibrary.filter((m) => m.category === 'Projects' || m.category === 'General');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#0E2340]">Project & Case Study Manager</h2>
          <p className="text-sm text-[#52627A]">
            Add, edit, reorder, publish/draft, preview, or delete portfolio projects cleanly in structured rows.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openEditor()}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[#0E2340] text-white rounded-xl hover:bg-[#C85A17] transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add New Project
        </button>
      </div>

      {legacyCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#0E2340]">
            <strong>{legacyCount}</strong> unverified starter/placeholder project(s) detected. Remove them so only your real works remain.
          </p>
          <button
            type="button"
            disabled={cleaningLegacy}
            onClick={() => void onClearLegacy()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold bg-amber-700 text-white rounded-xl hover:bg-amber-800 disabled:opacity-60 shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {cleaningLegacy ? 'Removing...' : 'Remove Unverified Projects'}
          </button>
        </div>
      )}

      {/* Structured Ordered Listing */}
      <div className="bg-white rounded-2xl border border-[#12233B]/10 divide-y divide-[#12233B]/10">
        {sortedProjects.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="font-semibold text-[#0E2340]">No projects added yet</p>
            <p className="text-sm text-[#52627A]">
              Only real, completed front-end web builds or graphic design works belong here. Click <strong>Add New Project</strong> above when ready.
            </p>
          </div>
        ) : (
          sortedProjects.map((proj, idx) => (
            <div
              key={proj.id}
              className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4 min-w-0">
                <div className="flex flex-col gap-1 shrink-0 pt-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void handleMove(idx, -1)}
                    className="p-1 rounded border border-[#12233B]/15 text-[#52627A] hover:text-[#0E2340] disabled:opacity-30"
                    aria-label="Move project up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sortedProjects.length - 1}
                    onClick={() => void handleMove(idx, 1)}
                    className="p-1 rounded border border-[#12233B]/15 text-[#52627A] hover:text-[#0E2340] disabled:opacity-30"
                    aria-label="Move project down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
                    <span className="text-[#C85A17] font-semibold">{proj.category}</span>
                    <span>·</span>
                    <span className={proj.status === 'published' ? 'text-emerald-700 font-semibold' : 'text-[#52627A]'}>
                      {proj.status === 'published' ? 'Published' : 'Draft'}
                    </span>
                    {proj.isPlaceholder && (
                      <>
                        <span>·</span>
                        <span className="text-[#52627A]">Placeholder Slot</span>
                      </>
                    )}
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0E2340] break-words">
                    {proj.title}
                  </h3>
                  <p className="text-sm text-[#52627A] line-clamp-2">{proj.shortDescription}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleToggleStatus(proj)}
                  className="px-3 py-1.5 text-xs font-semibold border border-[#12233B]/15 rounded-lg hover:border-[#0E2340]"
                >
                  {proj.status === 'published' ? 'Set Draft' : 'Publish'}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewProject(proj)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-[#12233B]/15 rounded-lg hover:border-[#0E2340]"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => openEditor(proj)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#0E2340] text-white rounded-lg hover:bg-[#C85A17]"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(proj)}
                  className="p-2 text-red-700 hover:bg-red-50 rounded-lg"
                  aria-label={`Delete ${proj.title}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Case Study Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-[#0E2340]/70 overflow-y-auto p-4 sm:p-6">
          <div className="bg-white rounded-2xl max-w-3xl mx-auto p-6 sm:p-8 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#12233B]/10">
              <h3 className="font-display text-xl font-bold text-[#0E2340]">
                {editing.id ? 'Edit Project Case Study' : 'Create New Project'}
              </h3>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close editor">
                <X className="w-5 h-5 text-[#52627A]" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#12233B] mb-1">Title *</label>
                  <input
                    type="text"
                    required
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#12233B] mb-1">URL Slug</label>
                  <input
                    type="text"
                    value={editing.slug}
                    onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                    placeholder="auto-generated-from-title"
                    className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#12233B] mb-1">Category *</label>
                  <select
                    value={editing.category}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        category: e.target.value as 'Web Development' | 'Graphic Design',
                      })
                    }
                    className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
                  >
                    <option value="Web Development">Web Development</option>
                    <option value="Graphic Design">Graphic Design</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#12233B] mb-1">Status *</label>
                  <select
                    value={editing.status}
                    onChange={(e) =>
                      setEditing({ ...editing, status: e.target.value as 'published' | 'draft' })
                    }
                    className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#12233B] mb-1">Date / Year</label>
                  <input
                    type="text"
                    value={editing.completionDate || ''}
                    onChange={(e) => setEditing({ ...editing, completionDate: e.target.value })}
                    placeholder="e.g., 2026"
                    className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 text-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.featured)}
                    onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                    className="w-4 h-4 accent-[#C85A17]"
                  />
                  <span>Featured on Homepage</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.isPlaceholder)}
                    onChange={(e) => setEditing({ ...editing, isPlaceholder: e.target.checked })}
                    className="w-4 h-4 accent-[#C85A17]"
                  />
                  <span>Mark as Placeholder Slot</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#12233B] mb-1">Short Summary *</label>
                <textarea
                  rows={2}
                  required
                  value={editing.shortDescription}
                  onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#12233B] mb-1">Full Overview *</label>
                <textarea
                  rows={3}
                  required
                  value={editing.overview}
                  onChange={(e) => setEditing({ ...editing, overview: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#12233B] mb-1">Problem Solved</label>
                  <textarea
                    rows={2}
                    value={editing.problemSolved || ''}
                    onChange={(e) => setEditing({ ...editing, problemSolved: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#12233B] mb-1">Objectives</label>
                  <textarea
                    rows={2}
                    value={editing.objectives || ''}
                    onChange={(e) => setEditing({ ...editing, objectives: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#12233B] mb-1">Role & Contribution</label>
                  <textarea
                    rows={2}
                    value={editing.roleAndContribution || ''}
                    onChange={(e) => setEditing({ ...editing, roleAndContribution: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#12233B] mb-1">Challenges & Solutions</label>
                  <textarea
                    rows={2}
                    value={editing.challengesAndSolutions || ''}
                    onChange={(e) => setEditing({ ...editing, challengesAndSolutions: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#12233B] mb-1">Implementation Details</label>
                <textarea
                  rows={2}
                  value={editing.implementationDetails || ''}
                  onChange={(e) => setEditing({ ...editing, implementationDetails: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#12233B] mb-1">
                    Technologies (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={techText}
                    onChange={(e) => setTechText(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#12233B] mb-1">Live URL</label>
                  <input
                    type="text"
                    value={editing.liveUrl || ''}
                    onChange={(e) => setEditing({ ...editing, liveUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#12233B] mb-1">GitHub URL</label>
                  <input
                    type="text"
                    value={editing.githubUrl || ''}
                    onChange={(e) => setEditing({ ...editing, githubUrl: e.target.value })}
                    placeholder="https://github.com/..."
                    className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
                  />
                </div>
              </div>

              {/* Cover & Gallery Uploads */}
              <div className="p-4 bg-[#F6F4EF] rounded-xl border border-[#12233B]/10 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#12233B]">Cover Image URL</label>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C85A17] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingCover ? 'Uploading...' : 'Upload Cover Image'}
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      disabled={uploadingCover}
                      onChange={(e) => void handleUploadProjectImage(e, 'cover')}
                      className="sr-only"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={editing.coverImageUrl || ''}
                  onChange={(e) => setEditing({ ...editing, coverImageUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm bg-white border border-[#12233B]/15 rounded-xl"
                />
                {projectMedia.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs text-[#52627A]">Or pick cover from Media Library:</p>
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) setEditing({ ...editing, coverImageUrl: e.target.value });
                      }}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#12233B]/15 rounded-lg"
                    >
                      <option value="">-- Select asset from Media Library --</option>
                      {projectMedia.map((m) => (
                        <option key={m.id} value={m.url}>
                          {m.title} ({m.category})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="pt-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-[#12233B]">
                      Additional Gallery Screenshots (one URL per line)
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C85A17] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      Add Screenshot
                      <input
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp"
                        disabled={uploadingCover}
                        onChange={(e) => void handleUploadProjectImage(e, 'gallery')}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <textarea
                    rows={2}
                    value={screenshotsText}
                    onChange={(e) => setScreenshotsText(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 text-xs bg-white border border-[#12233B]/15 rounded-xl font-mono-tabular"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-sm font-semibold border border-[#12233B]/15 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold bg-[#0E2340] text-white rounded-xl hover:bg-[#C85A17] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Preview Modal */}
      {previewProject && (
        <div className="fixed inset-0 z-50 bg-[#0E2340]/70 overflow-y-auto p-4 sm:p-6 flex items-center justify-center">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-tabular text-[#C85A17]">{previewProject.category}</span>
              <button type="button" onClick={() => setPreviewProject(null)} aria-label="Close preview">
                <X className="w-5 h-5 text-[#52627A]" />
              </button>
            </div>
            <h3 className="font-display text-2xl font-bold text-[#0E2340]">{previewProject.title}</h3>
            <p className="text-sm text-[#52627A] leading-relaxed">{previewProject.overview}</p>
            <p className="text-xs font-mono-tabular text-[#12233B]">
              Stack: {previewProject.technologies.join(' · ')}
            </p>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-[#0E2340]/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-lg font-bold text-[#0E2340]">Delete Project?</h3>
            <p className="text-sm text-[#52627A]">
              Permanently delete <strong>{deleteTarget.title}</strong>? This action cannot be undone.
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
                    await deleteProjectAdmin(deleteTarget.id);
                    setDeleteTarget(null);
                    await onRefresh();
                    onNotice('success', 'Project removed.');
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
