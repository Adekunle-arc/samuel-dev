import React, { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  deleteExperienceAdmin,
  deleteSkillAdmin,
  saveExperienceAdmin,
  saveSkillAdmin,
} from '../../services/portfolioService';
import type { ExperienceEntry, SkillItem } from '../../types/portfolio';

interface CredentialsTabProps {
  skills: SkillItem[];
  experiences: ExperienceEntry[];
  onRefresh: () => Promise<void>;
  onNotice: (type: 'success' | 'error', text: string) => void;
}

export function CredentialsTab({ skills, experiences, onRefresh, onNotice }: CredentialsTabProps) {
  const [skillModal, setSkillModal] = useState<(Omit<SkillItem, 'id' | 'updatedAt'> & { id?: string }) | null>(null);
  const [expModal, setExpModal] = useState<(Omit<ExperienceEntry, 'id' | 'updatedAt'> & { id?: string }) | null>(null);
  const [highlightsText, setHighlightsText] = useState('');

  const handleSaveSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillModal) return;
    try {
      await saveSkillAdmin(skillModal);
      setSkillModal(null);
      await onRefresh();
      onNotice('success', 'Skill saved cleanly.');
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Failed to save skill.');
    }
  };

  const handleSaveExp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expModal) return;
    try {
      const highlights = highlightsText
        .split('\n')
        .map((h) => h.trim())
        .filter(Boolean);
      await saveExperienceAdmin({ ...expModal, highlights });
      setExpModal(null);
      await onRefresh();
      onNotice('success', 'Timeline entry saved cleanly.');
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Failed to save timeline entry.');
    }
  };

  return (
    <div className="space-y-10">
      {/* Skills Manager */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0E2340]">Skills Manager</h2>
            <p className="text-sm text-[#52627A]">
              Manage primary technical skills, complementary graphic design capabilities, and professional strengths.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setSkillModal({
                name: '',
                category: 'Primary Technical',
                description: '',
                displayOrder: skills.length + 1,
              })
            }
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-[#0E2340] text-white rounded-xl hover:bg-[#C85A17]"
          >
            <Plus className="w-4 h-4" />
            Add Skill
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-[#12233B]/10 divide-y divide-[#12233B]/10">
          {skills.map((skill) => (
            <div key={skill.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs font-mono-tabular text-[#C85A17]">{skill.category}</p>
                <p className="font-semibold text-[#0E2340] text-sm">{skill.name}</p>
                <p className="text-xs text-[#52627A]">{skill.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setSkillModal({ ...skill })}
                  className="p-2 border border-[#12233B]/15 rounded-lg text-[#0E2340] hover:border-[#C85A17]"
                  aria-label={`Edit ${skill.name}`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteSkillAdmin(skill.id);
                    await onRefresh();
                    onNotice('success', 'Skill deleted.');
                  }}
                  className="p-2 text-red-700 hover:bg-red-50 rounded-lg"
                  aria-label={`Delete ${skill.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Education & Experience Manager */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0E2340]">Education & Work Timeline</h2>
            <p className="text-sm text-[#52627A]">
              Keep your academic qualifications and work experience accurate and up to date.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setExpModal({
                kind: 'work',
                title: '',
                organization: '',
                period: '',
                highlights: [],
                displayOrder: experiences.length + 1,
              });
              setHighlightsText('');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-[#0E2340] text-white rounded-xl hover:bg-[#C85A17]"
          >
            <Plus className="w-4 h-4" />
            Add Entry
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-[#12233B]/10 divide-y divide-[#12233B]/10">
          {experiences.map((exp) => (
            <div key={exp.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-mono-tabular text-[#C85A17] uppercase">
                  {exp.kind} · {exp.period}
                </p>
                <p className="font-semibold text-[#0E2340] text-sm">{exp.title}</p>
                <p className="text-xs text-[#52627A]">{exp.organization}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setExpModal({ ...exp });
                    setHighlightsText((exp.highlights || []).join('\n'));
                  }}
                  className="p-2 border border-[#12233B]/15 rounded-lg text-[#0E2340] hover:border-[#C85A17]"
                  aria-label={`Edit ${exp.title}`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteExperienceAdmin(exp.id);
                    await onRefresh();
                    onNotice('success', 'Timeline entry removed.');
                  }}
                  className="p-2 text-red-700 hover:bg-red-50 rounded-lg"
                  aria-label={`Delete ${exp.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Skill Modal */}
      {skillModal && (
        <div className="fixed inset-0 z-50 bg-[#0E2340]/60 flex items-center justify-center p-4">
          <form onSubmit={handleSaveSkill} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#0E2340]">Skill Details</h3>
              <button type="button" onClick={() => setSkillModal(null)} aria-label="Close">
                <X className="w-5 h-5 text-[#52627A]" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Skill Name *</label>
              <input
                type="text"
                required
                value={skillModal.name}
                onChange={(e) => setSkillModal({ ...skillModal, name: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Category *</label>
              <select
                value={skillModal.category}
                onChange={(e) =>
                  setSkillModal({
                    ...skillModal,
                    category: e.target.value as SkillItem['category'],
                  })
                }
                className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
              >
                <option value="Primary Technical">Primary Technical</option>
                <option value="Complementary Creative">Complementary Creative</option>
                <option value="Professional">Professional</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Description *</label>
              <textarea
                rows={3}
                required
                value={skillModal.description}
                onChange={(e) => setSkillModal({ ...skillModal, description: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSkillModal(null)} className="px-4 py-2 text-xs border rounded-lg">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-xs font-semibold bg-[#0E2340] text-white rounded-lg">
                Save Skill
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Experience Modal */}
      {expModal && (
        <div className="fixed inset-0 z-50 bg-[#0E2340]/60 flex items-center justify-center p-4">
          <form onSubmit={handleSaveExp} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#0E2340]">Timeline Entry</h3>
              <button type="button" onClick={() => setExpModal(null)} aria-label="Close">
                <X className="w-5 h-5 text-[#52627A]" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Type *</label>
                <select
                  value={expModal.kind}
                  onChange={(e) => setExpModal({ ...expModal, kind: e.target.value as 'work' | 'education' })}
                  className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
                >
                  <option value="work">Work Experience</option>
                  <option value="education">Education</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Period *</label>
                <input
                  type="text"
                  required
                  value={expModal.period}
                  onChange={(e) => setExpModal({ ...expModal, period: e.target.value })}
                  placeholder="e.g., 2023 – 2026"
                  className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Role / Degree Title *</label>
              <input
                type="text"
                required
                value={expModal.title}
                onChange={(e) => setExpModal({ ...expModal, title: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Institution / Organization *</label>
              <input
                type="text"
                required
                value={expModal.organization}
                onChange={(e) => setExpModal({ ...expModal, organization: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Highlights (one bullet per line)</label>
              <textarea
                rows={4}
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setExpModal(null)} className="px-4 py-2 text-xs border rounded-lg">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-xs font-semibold bg-[#0E2340] text-white rounded-lg">
                Save Entry
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
