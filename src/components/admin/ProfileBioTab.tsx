import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { saveSiteProfile } from '../../services/portfolioService';
import type { AvailabilityStatus, SiteProfile } from '../../types/portfolio';

interface ProfileBioTabProps {
  profile: SiteProfile;
  onRefresh: () => Promise<void>;
  onNotice: (type: 'success' | 'error', text: string) => void;
}

const AVAILABILITY_OPTIONS: AvailabilityStatus[] = [
  'Available for opportunities',
  'Open to internships',
  'Open to collaboration',
  'Available for freelance projects',
  'Currently unavailable',
];

export function ProfileBioTab({ profile, onRefresh, onNotice }: ProfileBioTabProps) {
  const [form, setForm] = useState<SiteProfile>(profile);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSiteProfile(form);
      await onRefresh();
      onNotice('success', 'Changes saved and updated live on your portfolio.');
    } catch (err) {
      onNotice('error', err instanceof Error ? err.message : 'Failed to save profile settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#0E2340]">Bio & Details</h2>
          <p className="text-sm text-[#52627A]">
            Edit your headline, biography, availability, and public contact links. Click <strong>Save Changes</strong> when done.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#0E2340] text-white rounded-xl hover:bg-[#C85A17] disabled:opacity-60 transition-colors shrink-0"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {/* Identity & Headlines */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#12233B]/10 space-y-5">
        <h3 className="font-display text-lg font-bold text-[#0E2340] pb-2 border-b border-[#12233B]/10">
          Identity & Positioning
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#12233B] mb-1">Display Name *</label>
            <input
              type="text"
              required
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#12233B] mb-1">Full Formal Name *</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#12233B] mb-1">Primary Headline *</label>
          <input
            type="text"
            required
            value={form.headline}
            onChange={(e) => setForm({ ...form, headline: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#12233B] mb-1">Complementary Subheadline *</label>
          <input
            type="text"
            required
            value={form.subheadline}
            onChange={(e) => setForm({ ...form, subheadline: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#12233B] mb-1">Hero Introduction *</label>
          <textarea
            rows={3}
            required
            value={form.introduction}
            onChange={(e) => setForm({ ...form, introduction: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#12233B] mb-1">About Page Biography *</label>
          <textarea
            rows={5}
            required
            value={form.biography}
            onChange={(e) => setForm({ ...form, biography: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#12233B] mb-1">
            Optional Note (leave blank to hide)
          </label>
          <input
            type="text"
            value={form.sammieStudioNote || ''}
            onChange={(e) => setForm({ ...form, sammieStudioNote: e.target.value })}
            placeholder="Optional short note"
            className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
          />
        </div>
      </div>

      {/* Availability & Public Contact */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#12233B]/10 space-y-5">
        <h3 className="font-display text-lg font-bold text-[#0E2340] pb-2 border-b border-[#12233B]/10">
          Availability & Public Contact Links
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-[#12233B] mb-1">Availability Status</label>
            <select
              value={form.availabilityStatus}
              onChange={(e) =>
                setForm({ ...form, availabilityStatus: e.target.value as AvailabilityStatus })
              }
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
            >
              {AVAILABILITY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-3 p-3 bg-[#F6F4EF] rounded-xl border border-[#12233B]/10 cursor-pointer">
            <input
              type="checkbox"
              checked={form.showAvailability}
              onChange={(e) => setForm({ ...form, showAvailability: e.target.checked })}
              className="w-4 h-4 accent-[#C85A17]"
            />
            <span className="text-sm font-medium text-[#0E2340]">Show availability status publicly</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#12233B] mb-1">Email *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#12233B] mb-1">Phone *</label>
            <input
              type="text"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#12233B] mb-1">WhatsApp</label>
            <input
              type="text"
              value={form.whatsapp || ''}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#12233B] mb-1">General Location *</label>
            <input
              type="text"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#12233B] mb-1">GitHub URL</label>
            <input
              type="url"
              value={form.githubUrl || ''}
              onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
              placeholder="https://github.com/..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#12233B] mb-1">LinkedIn URL</label>
            <input
              type="url"
              value={form.linkedinUrl || ''}
              onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
              placeholder="https://linkedin.com/in/..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#12233B] mb-1">
              Design Studio Website URL (Sammie Digital Studio)
            </label>
            <input
              type="url"
              value={form.studioUrl || ''}
              onChange={(e) => setForm({ ...form, studioUrl: e.target.value })}
              placeholder="https://sammiedigitalstudio.vercel.app"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F4EF] border border-[#12233B]/15 rounded-xl"
            />
            <p className="text-[11px] text-[#52627A] mt-1">
              Shown on your Works page so graphic design visitors can jump straight to your studio. Leave blank to hide.
            </p>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Save Bar */}
      <div className="sticky bottom-3 z-20 bg-white/95 backdrop-blur-sm border border-[#12233B]/15 shadow-lg rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-[#52627A]">
          Remember to save your updates so changes go live immediately.
        </p>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold bg-[#0E2340] text-white rounded-xl hover:bg-[#C85A17] disabled:opacity-60 transition-colors"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving Changes...' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
}
