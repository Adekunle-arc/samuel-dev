import React from 'react';
import {
  Camera,
  Database,
  FileText,
  FolderKanban,
  Mail,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { ContactMessage, CvDocument, PortfolioProject, SiteProfile } from '../../types/portfolio';

interface OverviewTabProps {
  profile: SiteProfile;
  projects: PortfolioProject[];
  messages: ContactMessage[];
  cv: CvDocument | null;
  seeding: boolean;
  legacyCount: number;
  cleaningLegacy: boolean;
  onClearLegacy: () => Promise<void>;
  onSeedDefaults: () => Promise<void>;
  onNavigateTab: (tab: string) => void;
}

export function OverviewTab({
  profile,
  projects,
  messages,
  cv,
  seeding,
  legacyCount,
  cleaningLegacy,
  onClearLegacy,
  onSeedDefaults,
  onNavigateTab,
}: OverviewTabProps) {
  const publishedCount = projects.filter((p) => p.status === 'published' && !p.isPlaceholder).length;
  const draftCount = projects.filter((p) => p.status === 'draft').length;
  const unreadMessages = messages.filter((m) => !m.read).length;

  const cards = [
    {
      label: 'Published Works',
      value: `${publishedCount}`,
      sub: `${draftCount} saved as draft`,
      icon: FolderKanban,
      tab: 'projects',
    },
    {
      label: 'Inbox Inquiries',
      value: `${messages.length}`,
      sub: `${unreadMessages} unread`,
      icon: Mail,
      tab: 'messages',
    },
    {
      label: 'Active Portrait',
      value: profile.activePhotoUrl ? 'Active' : 'None',
      sub: profile.activePhotoUrl ? 'Live across site' : 'Tap to upload photo',
      icon: Camera,
      tab: 'photos',
    },
    {
      label: 'CV Status',
      value: cv ? (cv.allowDownload ? 'Live' : 'Hidden') : 'Not Set',
      sub: cv ? cv.fileName : 'Tap to upload PDF',
      icon: FileText,
      tab: 'cv',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="font-display text-2xl font-bold text-[#0E2340]">Portfolio Overview</h2>
        <p className="text-sm text-[#52627A]">
          Tap any summary card below to manage that section for {profile.fullName}.
        </p>
      </div>

      {/* Compact Responsive KPI Grid (2-col phone, 4-col desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigateTab(card.tab)}
              className="text-left bg-white p-4 sm:p-5 rounded-2xl border border-[#12233B]/10 hover:border-[#C85A17]/60 transition-colors space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 text-[#52627A]">
                <span className="text-[11px] font-mono-tabular uppercase tracking-wide truncate">
                  {card.label}
                </span>
                <Icon className="w-4 h-4 text-[#C85A17] shrink-0" />
              </div>
              <p className="font-display text-2xl font-bold text-[#0E2340]">{card.value}</p>
              <p className="text-xs text-[#52627A] truncate">{card.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Legacy Unverified Starter Project Cleanup */}
      {legacyCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-mono-tabular uppercase tracking-wider text-amber-800">
              Unverified Content Detected
            </p>
            <h3 className="font-display text-base font-bold text-[#0E2340]">
              {legacyCount} older starter/placeholder project(s) remain in your database
            </h3>
            <p className="text-xs text-[#52627A]">
              Remove them in one click so only your real, verified works appear in the dashboard.
            </p>
          </div>
          <button
            type="button"
            disabled={cleaningLegacy}
            onClick={() => void onClearLegacy()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-amber-700 text-white rounded-xl hover:bg-amber-800 disabled:opacity-60 shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {cleaningLegacy ? 'Removing...' : 'Remove Unverified Projects'}
          </button>
        </div>
      )}

      {/* Verified Defaults Initializer */}
      <div className="bg-[#EDE9DF] border border-[#12233B]/10 rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-wider text-[#C85A17]">
            <Database className="w-4 h-4" />
            Database Sync
          </div>
          <h3 className="font-display text-lg font-bold text-[#0E2340]">
            Sync Verified CV Defaults to Firestore
          </h3>
          <p className="text-sm text-[#52627A] leading-relaxed">
            Writes your verified profile details, ESTAM University degree, work history, CV skills, and resume link into Firestore without creating fake or placeholder projects.
          </p>
        </div>
        <button
          type="button"
          disabled={seeding}
          onClick={() => void onSeedDefaults()}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-[#0E2340] text-white rounded-xl hover:bg-[#C85A17] disabled:opacity-60 transition-colors shrink-0"
        >
          <Sparkles className="w-4 h-4" />
          {seeding ? 'Syncing...' : 'Sync CV Defaults'}
        </button>
      </div>
    </div>
  );
}
