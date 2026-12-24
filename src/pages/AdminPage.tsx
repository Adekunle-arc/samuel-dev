import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { signInWithPopup, signOut } from 'firebase/auth';
import {
  Award,
  BarChart3,
  Camera,
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderKanban,
  Images,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { AnalyticsTab } from '../components/admin/AnalyticsTab';
import { CredentialsTab } from '../components/admin/CredentialsTab';
import { CvManagerTab } from '../components/admin/CvManagerTab';
import { MediaLibraryTab } from '../components/admin/MediaLibraryTab';
import { MessagesTab } from '../components/admin/MessagesTab';
import { OverviewTab } from '../components/admin/OverviewTab';
import { ProfileBioTab } from '../components/admin/ProfileBioTab';
import { ProfilePhotoTab } from '../components/admin/ProfilePhotoTab';
import { ProjectsTab } from '../components/admin/ProjectsTab';
import { usePortfolio } from '../context/PortfolioContext';
import { auth, googleProvider } from '../services/firebase';
import {
  fetchAllProjectsAdmin,
  fetchAnalyticsEventsAdmin,
  fetchContactMessagesAdmin,
  fetchCvAdmin,
  fetchMediaLibraryAdmin,
  fetchProfilePhotosAdmin,
  removeLegacyStarterProjectsAdmin,
  seedVerifiedDefaultsToFirestore,
} from '../services/portfolioService';
import { LEGACY_UNVERIFIED_PROJECT_IDS } from '../data/verifiedCvDefaults';
import type {
  AnalyticsEvent,
  ContactMessage,
  CvDocument,
  MediaAsset,
  PortfolioProject,
  ProfilePhoto,
} from '../types/portfolio';

type AdminTab =
  | 'overview'
  | 'photos'
  | 'profile'
  | 'projects'
  | 'media'
  | 'credentials'
  | 'cv'
  | 'messages'
  | 'analytics';

const ADMIN_TABS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'photos', label: 'Profile Photo', icon: Camera },
  { id: 'profile', label: 'Bio & Details', icon: UserCog },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'media', label: 'Media Library', icon: Images },
  { id: 'credentials', label: 'Skills & History', icon: Award },
  { id: 'cv', label: 'CV Manager', icon: FileText },
  { id: 'messages', label: 'Messages', icon: Mail },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];

export function AdminPage() {
  const {
    profile,
    skills,
    experiences,
    firebaseUser,
    authReady,
    isFirebaseAdmin,
    refreshPublicData,
  } = usePortfolio();

  // Passcode session held strictly in React JS memory (never localStorage/sessionStorage)
  const [passcodeToken, setPasscodeToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<{
    loaded: boolean;
    envConfigured: boolean;
    hasPasscodeConfigured: boolean;
  }>({ loaded: false, envConfigured: false, hasPasscodeConfigured: true });
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [cleaningLegacy, setCleaningLegacy] = useState(false);

  // Admin datasets
  const [adminProjects, setAdminProjects] = useState<PortfolioProject[]>([]);
  const [photos, setPhotos] = useState<ProfilePhoto[]>([]);
  const [mediaLibrary, setMediaLibrary] = useState<MediaAsset[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [adminCv, setAdminCv] = useState<CvDocument | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsEvent[]>([]);

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
  }, []);

  useEffect(() => {
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((data: { envConfigured: boolean; hasPasscodeConfigured: boolean }) => {
        setAuthStatus({
          loaded: true,
          envConfigured: Boolean(data.envConfigured),
          hasPasscodeConfigured: Boolean(data.hasPasscodeConfigured),
        });
      })
      .catch(() => {
        setAuthStatus({ loaded: true, envConfigured: false, hasPasscodeConfigured: true });
      });
  }, []);

  const loadAllAdminData = useCallback(async () => {
    if (!isFirebaseAdmin) return;
    setLoadingAdminData(true);
    try {
      const [projList, photoList, mediaList, msgList, cvDoc, eventsList] = await Promise.all([
        fetchAllProjectsAdmin(),
        fetchProfilePhotosAdmin(),
        fetchMediaLibraryAdmin(),
        fetchContactMessagesAdmin(),
        fetchCvAdmin(),
        fetchAnalyticsEventsAdmin(),
      ]);
      setAdminProjects(projList);
      setPhotos(photoList);
      setMediaLibrary(mediaList);
      setMessages(msgList);
      setAdminCv(cvDoc);
      setAnalytics(eventsList);
      await refreshPublicData();
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to fetch Firestore admin records.',
      );
    } finally {
      setLoadingAdminData(false);
    }
  }, [isFirebaseAdmin, refreshPublicData, showNotice]);

  useEffect(() => {
    if (isFirebaseAdmin) {
      setAuthError(null);
    }
  }, [isFirebaseAdmin]);

  useEffect(() => {
    if (passcodeToken && isFirebaseAdmin) {
      void loadAllAdminData();
    }
  }, [passcodeToken, isFirebaseAdmin, loadAllAdminData]);

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!authStatus.hasPasscodeConfigured) {
      if (passcodeInput.trim().length < 6) {
        setAuthError('Passcode must be at least 6 characters.');
        return;
      }
      if (passcodeInput !== confirmPasscodeInput) {
        setAuthError('Passcodes do not match.');
        return;
      }
      setAuthSubmitting(true);
      try {
        const res = await fetch('/api/auth/setup-passcode', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ passcode: passcodeInput }),
        });
        const data = (await res.json()) as { token?: string; error?: string };
        if (!res.ok || !data.token) {
          throw new Error(data.error || 'Could not configure passcode.');
        }
        setPasscodeToken(data.token);
        setAuthStatus((prev) => ({ ...prev, hasPasscodeConfigured: true }));
        setPasscodeInput('');
        setConfirmPasscodeInput('');
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Setup failed.');
      } finally {
        setAuthSubmitting(false);
      }
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/auth/verify-passcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        throw new Error(data.error || 'Invalid passcode.');
      }
      setPasscodeToken(data.token);
      setPasscodeInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : '';
      if (code === 'auth/cancelled-popup-request' || code === 'auth/popup-closed-by-user') {
        return;
      }
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In could not be completed.');
    }
  };

  const handleLockPortal = async () => {
    setPasscodeToken(null);
    if (firebaseUser) {
      await signOut(auth).catch(() => undefined);
    }
  };

  const handleSeedDefaults = async () => {
    setSeeding(true);
    try {
      await seedVerifiedDefaultsToFirestore();
      await loadAllAdminData();
      showNotice('success', 'Verified CV defaults synced to Firestore successfully.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Database initialization failed.');
    } finally {
      setSeeding(false);
    }
  };

  const legacyProjectIds = adminProjects
    .filter((p) => p.isPlaceholder || LEGACY_UNVERIFIED_PROJECT_IDS.includes(p.id))
    .map((p) => p.id);

  const handleClearLegacyProjects = async () => {
    if (legacyProjectIds.length === 0) return;
    setCleaningLegacy(true);
    try {
      const removed = await removeLegacyStarterProjectsAdmin(legacyProjectIds);
      await loadAllAdminData();
      showNotice('success', `Removed ${removed} unverified starter/placeholder project(s).`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Could not remove legacy projects.');
    } finally {
      setCleaningLegacy(false);
    }
  };

  // Gate View when either Passcode OR Owner Firebase Auth is missing
  if (!passcodeToken || !isFirebaseAdmin) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#12233B]/15 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#0E2340] text-[#C85A17] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#0E2340]">Portfolio Portal</h1>
            <p className="text-xs text-[#52627A]">
              Private workspace for {profile.displayName}
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900">
              {authError}
            </div>
          )}

          {/* Step 1: Passcode Gate */}
          <div className="p-4 rounded-xl bg-[#F6F4EF] border border-[#12233B]/10 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-tabular font-semibold text-[#0E2340]">
                1. Portal Passcode
              </span>
              {passcodeToken && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Unlocked
                </span>
              )}
            </div>

            {!passcodeToken && authStatus.loaded && (
              <form onSubmit={handlePasscodeSubmit} className="space-y-3">
                {!authStatus.hasPasscodeConfigured && (
                  <p className="text-xs text-[#52627A] leading-relaxed">
                    First-run setup: create your portal passcode (minimum 6 characters). For production persistence, set <code className="font-mono-tabular">ADMIN_PASSCODE</code> in environment secrets.
                  </p>
                )}
                <input
                  type="password"
                  required
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder={authStatus.hasPasscodeConfigured ? 'Enter portal passcode' : 'Create portal passcode'}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#12233B]/15 rounded-xl"
                />
                {!authStatus.hasPasscodeConfigured && (
                  <input
                    type="password"
                    required
                    value={confirmPasscodeInput}
                    onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                    placeholder="Confirm portal passcode"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#12233B]/15 rounded-xl"
                  />
                )}
                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-2.5 text-sm font-semibold bg-[#0E2340] text-white rounded-xl hover:bg-[#C85A17] disabled:opacity-60 transition-colors"
                >
                  {authSubmitting
                    ? 'Verifying...'
                    : authStatus.hasPasscodeConfigured
                      ? 'Verify Passcode'
                      : 'Set & Unlock Portal'}
                </button>
              </form>
            )}
          </div>

          {/* Step 2: Owner Google Sign-In for Firestore/Storage Rules */}
          <div className="p-4 rounded-xl bg-[#F6F4EF] border border-[#12233B]/10 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-tabular font-semibold text-[#0E2340]">
                2. Cloud Owner Account
              </span>
              {isFirebaseAdmin && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verified
                </span>
              )}
            </div>

            {!authReady ? (
              <p className="text-xs text-[#52627A]">Checking account session...</p>
            ) : isFirebaseAdmin ? (
              <p className="text-xs text-[#52627A]">
                Signed in as <strong>{firebaseUser?.email}</strong>
              </p>
            ) : (
              <div className="space-y-3">
                {firebaseUser && !isFirebaseAdmin ? (
                  <div className="space-y-2">
                    <p className="text-xs text-red-800">
                      Signed in as <strong>{firebaseUser.email}</strong>, which does not match owner permissions (<code className="font-mono-tabular">samadeniran15@gmail.com</code>).
                    </p>
                    <button
                      type="button"
                      onClick={() => void signOut(auth)}
                      className="w-full py-2 text-xs font-semibold border border-[#12233B]/20 bg-white rounded-xl"
                    >
                      Sign Out & Switch Account
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleGoogleSignIn()}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold border border-[#12233B]/20 bg-white text-[#0E2340] rounded-xl hover:border-[#C85A17] transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#C85A17]" />
                    Sign in with Google
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="text-center">
            <Link to="/" className="text-xs font-semibold text-[#52627A] hover:text-[#0E2340]">
              Return to Public Portfolio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Structured Top Header */}
      <div className="bg-white rounded-2xl border border-[#12233B]/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-mono-tabular uppercase tracking-wider text-[#C85A17]">
            Private Content Management Portal
          </p>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0E2340]">
            {profile.displayName} Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loadingAdminData}
            onClick={() => void loadAllAdminData()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#12233B]/15 rounded-xl hover:bg-[#F6F4EF]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingAdminData ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#12233B]/15 rounded-xl hover:bg-[#F6F4EF]"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            View Public Site
          </Link>
          <button
            type="button"
            onClick={() => void handleLockPortal()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#0E2340] text-white rounded-xl hover:bg-[#C85A17]"
          >
            <LogOut className="w-3.5 h-3.5" />
            Lock Portal
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {notice && (
        <div
          role="status"
          className={`p-4 rounded-xl text-sm flex items-center justify-between gap-4 border ${
            notice.type === 'success'
              ? 'bg-[#0E2340] text-[#F6F4EF] border-[#0E2340]'
              : 'bg-red-50 text-red-900 border-red-200'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs font-semibold underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Structured Two-Column Layout (Zero Horizontal Overflow) */}
      <div className="flex flex-col md:flex-row gap-5 lg:gap-6 items-start">
        {/* Mobile Scrollable Tab Bar */}
        <div className="w-full md:hidden overflow-x-auto pb-1 -mx-1 px-1">
          <div className="flex items-center gap-2 min-w-max">
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              const unreadCount =
                tab.id === 'messages' ? messages.filter((m) => !m.read).length : 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors ${
                    active
                      ? 'bg-[#0E2340] text-white border-[#0E2340]'
                      : 'bg-white text-[#12233B] border-[#12233B]/12'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#C85A17]' : 'text-[#52627A]'}`} />
                  <span>{tab.label}</span>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.5 text-[10px] font-mono-tabular bg-[#C85A17] text-white rounded">
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop Sticky Sidebar Listing */}
        <aside className="hidden md:block w-60 shrink-0 sticky top-6 bg-white rounded-2xl border border-[#12233B]/10 p-3 space-y-1">
          {ADMIN_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            const unreadCount =
              tab.id === 'messages' ? messages.filter((m) => !m.read).length : 0;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#0E2340] text-[#F6F4EF]'
                    : 'text-[#12233B] hover:bg-[#F6F4EF]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#C85A17]' : 'text-[#52627A]'}`} />
                  <span className="truncate">{tab.label}</span>
                </span>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[11px] font-mono-tabular font-semibold bg-[#C85A17] text-white rounded">
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Main Workspace Panel */}
        <div className="flex-1 min-w-0 w-full">
          {activeTab === 'overview' && (
            <OverviewTab
              profile={profile}
              projects={adminProjects}
              messages={messages}
              cv={adminCv}
              seeding={seeding}
              legacyCount={legacyProjectIds.length}
              cleaningLegacy={cleaningLegacy}
              onClearLegacy={handleClearLegacyProjects}
              onSeedDefaults={handleSeedDefaults}
              onNavigateTab={(t) => setActiveTab(t as AdminTab)}
            />
          )}

          {activeTab === 'photos' && (
            <ProfilePhotoTab
              profile={profile}
              photos={photos}
              onRefresh={loadAllAdminData}
              onNotice={showNotice}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileBioTab
              profile={profile}
              onRefresh={loadAllAdminData}
              onNotice={showNotice}
            />
          )}

          {activeTab === 'projects' && (
            <ProjectsTab
              projects={adminProjects}
              mediaLibrary={mediaLibrary}
              legacyCount={legacyProjectIds.length}
              cleaningLegacy={cleaningLegacy}
              onClearLegacy={handleClearLegacyProjects}
              onRefresh={loadAllAdminData}
              onNotice={showNotice}
            />
          )}

          {activeTab === 'media' && (
            <MediaLibraryTab
              mediaLibrary={mediaLibrary}
              profile={profile}
              projects={adminProjects}
              onRefresh={loadAllAdminData}
              onNotice={showNotice}
            />
          )}

          {activeTab === 'credentials' && (
            <CredentialsTab
              skills={skills}
              experiences={experiences}
              onRefresh={loadAllAdminData}
              onNotice={showNotice}
            />
          )}

          {activeTab === 'cv' && (
            <CvManagerTab
              cv={adminCv}
              onRefresh={loadAllAdminData}
              onNotice={showNotice}
            />
          )}

          {activeTab === 'messages' && (
            <MessagesTab
              messages={messages}
              onRefresh={loadAllAdminData}
              onNotice={showNotice}
            />
          )}

          {activeTab === 'analytics' && <AnalyticsTab events={analytics} />}
        </div>
      </div>
    </div>
  );
}
