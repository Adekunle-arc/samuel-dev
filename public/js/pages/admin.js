// Complete Private Admin Portal in Pure JavaScript (zero React / zero Vite)
import {
  AVAILABILITY_OPTIONS,
  DEFAULT_CV,
  DEFAULT_PROFILE,
  LEGACY_UNVERIFIED_PROJECT_IDS,
  OWNER_EMAIL,
} from '../config.js';
import {
  auth,
  googleProvider,
  isOwnerUser,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from '../firebase.js';
import {
  createMediaAssetDoc,
  createProfilePhotoDoc,
  deleteExperienceAdmin,
  deleteMediaAssetDoc,
  deleteMessageAdmin,
  deleteProfilePhotoDoc,
  deleteProjectAdmin,
  deleteSkillAdmin,
  fetchAllProjectsAdmin,
  fetchAnalyticsAdmin,
  fetchCvAdmin,
  fetchExperiences,
  fetchMediaLibraryAdmin,
  fetchMessagesAdmin,
  fetchProfilePhotosAdmin,
  fetchSiteProfile,
  fetchSkills,
  optimizeImageFile,
  removeLegacyProjectsAdmin,
  saveCvAdmin,
  saveExperienceAdmin,
  saveProjectAdmin,
  saveSiteProfile,
  saveSkillAdmin,
  seedVerifiedDefaults,
  toggleMessageReadAdmin,
  updateProfilePhotoDoc,
  uploadBlobToFirestore,
} from '../store.js';
import { esc, formatBytes, formatDate, icon, isAutoFilename, isSafeHttpUrl } from '../utils.js';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'photos', label: 'Profile Photo' },
  { id: 'profile', label: 'Bio & Details' },
  { id: 'projects', label: 'Projects' },
  { id: 'media', label: 'Media Library' },
  { id: 'credentials', label: 'Skills & History' },
  { id: 'cv', label: 'CV Manager' },
  { id: 'messages', label: 'Messages' },
  { id: 'analytics', label: 'Analytics' },
];

const state = {
  passcodeToken: null, // Strictly in-memory only
  authStatus: { loaded: false, envConfigured: false, hasPasscodeConfigured: true },
  firebaseUser: null,
  authReady: false,
  authError: '',
  activeTab: 'overview',
  notice: null,
  loading: false,
  profile: { ...DEFAULT_PROFILE },
  projects: [],
  photos: [],
  media: [],
  skills: [],
  experiences: [],
  cv: { ...DEFAULT_CV },
  messages: [],
  analytics: [],
  stagedPhotos: [],
  selectedPhotoIds: new Set(),
  stagedMedia: [],
  mediaCategory: 'Projects',
  stagedCvFile: null,
};

const root = document.getElementById('admin-root');
const modalRoot = document.getElementById('modal-root');

function setNotice(type, text) {
  state.notice = { type, text };
  render();
}

function closeModal() {
  modalRoot.innerHTML = '';
}

function openConfirmModal(title, body, confirmLabel, onConfirm) {
  modalRoot.innerHTML = `
    <div class="modal-backdrop" id="m-back">
      <div class="modal-box stack-md" role="dialog" aria-modal="true">
        <h3 style="font-size:20px;font-weight:700;color:var(--admin-navy);">${esc(title)}</h3>
        <p style="font-size:14px;color:var(--admin-muted);line-height:1.6;">${esc(body)}</p>
        <div class="flex-row" style="justify-content:flex-end;">
          <button type="button" class="admin-btn" id="m-cancel">Cancel</button>
          <button type="button" class="admin-btn admin-btn-danger" id="m-ok">${esc(confirmLabel)}</button>
        </div>
      </div>
    </div>`;
  document.getElementById('m-cancel').onclick = closeModal;
  document.getElementById('m-back').onclick = (e) => { if (e.target.id === 'm-back') closeModal(); };
  document.getElementById('m-ok').onclick = async () => {
    const btn = document.getElementById('m-ok');
    btn.disabled = true;
    btn.textContent = 'Working...';
    try {
      await onConfirm();
      closeModal();
    } catch (err) {
      closeModal();
      setNotice('error', err.message || 'Operation failed.');
    }
  };
}

async function loadAllData() {
  if (!isOwnerUser(state.firebaseUser)) return;
  state.loading = true;
  render();
  try {
    const [profile, projects, photos, media, skills, experiences, cv, messages, analytics] = await Promise.all([
      fetchSiteProfile(),
      fetchAllProjectsAdmin(),
      fetchProfilePhotosAdmin(),
      fetchMediaLibraryAdmin(),
      fetchSkills(),
      fetchExperiences(),
      fetchCvAdmin(),
      fetchMessagesAdmin(),
      fetchAnalyticsAdmin(),
    ]);
    Object.assign(state, { profile, projects, photos, media, skills, experiences, cv, messages, analytics });
  } catch (err) {
    setNotice('error', err.message || 'Could not load admin records from Firestore.');
  } finally {
    state.loading = false;
    render();
  }
}

// ---------------------------------------------------------------------------
// Gate View (Passcode + Google Owner Account)
// ---------------------------------------------------------------------------
function formatGoogleAuthError(err) {
  const code = String(err?.code || '');
  const host = window.location.hostname || 'this domain';
  if (code === 'auth/cancelled-popup-request' || code === 'auth/popup-closed-by-user') return '';
  if (code === 'auth/unauthorized-domain') {
    return `Google Sign-In is blocked for "${host}". Open Firebase Console → Authentication → Settings → Authorized domains (project digital-wharf-4c9s2), add "${host}", then try again.`;
  }
  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the Google Sign-In popup. Allow popups for this site and click Sign in with Google again.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Google Sign-In is not enabled in Firebase Console → Authentication → Sign-in method.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error during Google Sign-In. Check your internet connection and try again.';
  }
  return err?.message || 'Google Sign-In failed.';
}

function renderGate() {
  const isOwner = isOwnerUser(state.firebaseUser);
  const configured = state.authStatus.hasPasscodeConfigured;
  root.innerHTML = `
    <div class="admin-gate">
      <div class="admin-card stack-lg" style="width:100%;max-width:440px;">
        <div style="text-align:center;" class="stack-sm">
          <div style="width:48px;height:48px;border-radius:12px;background:var(--admin-navy);color:var(--admin-accent);display:flex;align-items:center;justify-content:center;margin:0 auto;">
            ${icon('lock', 24)}
          </div>
          <h1 style="font-size:24px;font-weight:700;color:var(--admin-navy);">Portfolio Portal</h1>
          <p style="font-size:12px;color:var(--admin-muted);">Private workspace for ${esc(state.profile.displayName)}</p>
        </div>

        ${state.authError ? `<div class="admin-notice error wrap-anywhere" style="font-size:12px;line-height:1.55;">${esc(state.authError)}</div>` : ''}

        <div style="padding:16px;border-radius:12px;background:var(--paper);border:1px solid var(--admin-line);" class="stack-sm">
          <div class="flex-between">
            <span class="font-mono" style="font-size:12px;font-weight:700;color:var(--admin-navy);">1. Portal Passcode</span>
            ${state.passcodeToken ? `<span style="font-size:12px;font-weight:700;color:var(--ok);">✓ Signed in</span>` : ''}
          </div>
          ${
            !state.passcodeToken && state.authStatus.loaded
              ? `<form id="gate-pass-form" class="stack-sm" autocomplete="${configured ? 'on' : 'off'}">
                   ${
                     !configured
                       ? `<p style="font-size:12px;color:var(--admin-muted);line-height:1.5;">First-run setup: create a portal passcode (at least 6 characters).</p>`
                       : ''
                   }
                   <div class="pass-field">
                     <input
                       type="password"
                       id="gate-pass"
                       required
                       minlength="${configured ? '1' : '6'}"
                       autocomplete="${configured ? 'current-password' : 'new-password'}"
                       placeholder="${configured ? 'Enter portal passcode' : 'Create portal passcode'}"
                       class="admin-input bg-white"
                     />
                     <button type="button" class="pass-toggle" data-toggle-pass="gate-pass" aria-label="Show passcode" title="Show passcode">
                       ${icon('eye', 16)}
                     </button>
                   </div>
                   ${
                     !configured
                       ? `<div class="pass-field">
                            <input
                              type="password"
                              id="gate-pass-confirm"
                              required
                              minlength="6"
                              autocomplete="new-password"
                              placeholder="Confirm portal passcode"
                              class="admin-input bg-white"
                            />
                            <button type="button" class="pass-toggle" data-toggle-pass="gate-pass-confirm" aria-label="Show passcode" title="Show passcode">
                              ${icon('eye', 16)}
                            </button>
                          </div>`
                       : ''
                   }
                   <button type="submit" id="gate-pass-btn" class="admin-btn admin-btn-primary w-full">
                     ${configured ? 'Sign In' : 'Set Passcode & Sign In'}
                   </button>
                   ${
                     !configured
                       ? `<p class="gate-hint">Tip: set <code>ADMIN_PASSCODE</code> in Vercel Environment Variables so you only sign in with it and never see first-run setup after redeploys.</p>`
                       : ''
                   }
                 </form>`
              : !state.authStatus.loaded
                ? `<p style="font-size:12px;color:var(--admin-muted);">Checking portal status...</p>`
                : `<p style="font-size:12px;color:var(--admin-muted);">Passcode verified for this session.</p>`
          }
        </div>

        <div style="padding:16px;border-radius:12px;background:var(--paper);border:1px solid var(--admin-line);" class="stack-sm">
          <div class="flex-between">
            <span class="font-mono" style="font-size:12px;font-weight:700;color:var(--admin-navy);">2. Cloud Owner Account</span>
            ${isOwner ? `<span style="font-size:12px;font-weight:700;color:var(--ok);">✓ Verified</span>` : ''}
          </div>
          ${
            !state.authReady
              ? `<p style="font-size:12px;color:var(--admin-muted);">Checking account session...</p>`
              : isOwner
                ? `<p style="font-size:12px;color:var(--admin-muted);">Signed in as <strong>${esc(state.firebaseUser.email)}</strong></p>`
                : state.firebaseUser
                  ? `<div class="stack-sm">
                       <p style="font-size:12px;color:#991B1B;">Signed in as <strong>${esc(state.firebaseUser.email)}</strong>, which does not match owner permissions (<code>${OWNER_EMAIL}</code>).</p>
                       <button type="button" id="gate-signout" class="admin-btn w-full">Sign Out & Switch Account</button>
                     </div>`
                  : `<button type="button" id="gate-google" class="admin-btn w-full">${icon('shield', 16)} Sign in with Google</button>
                     <p class="gate-hint">Required to save edits to your live database as <code>${esc(OWNER_EMAIL)}</code>.</p>`
          }
        </div>

        <div style="text-align:center;">
          <a href="/" style="font-size:12px;font-weight:600;color:var(--admin-muted);">Return to Public Portfolio</a>
        </div>
      </div>
    </div>`;

  root.querySelectorAll('[data-toggle-pass]').forEach((toggle) => {
    toggle.addEventListener('click', () => {
      const targetId = toggle.getAttribute('data-toggle-pass');
      const input = document.getElementById(targetId);
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      toggle.innerHTML = icon(show ? 'eyeOff' : 'eye', 16);
      toggle.setAttribute('aria-label', show ? 'Hide passcode' : 'Show passcode');
      toggle.setAttribute('title', show ? 'Hide passcode' : 'Show passcode');
    });
  });

  document.getElementById('gate-pass-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    state.authError = '';
    const pass = document.getElementById('gate-pass').value;
    const btn = document.getElementById('gate-pass-btn');
    if (!state.authStatus.hasPasscodeConfigured) {
      const conf = document.getElementById('gate-pass-confirm').value;
      if (pass.trim().length < 6) { state.authError = 'Passcode must be at least 6 characters.'; return render(); }
      if (pass !== conf) { state.authError = 'Passcodes do not match. Please enter the same passcode in both fields.'; return render(); }
    }
    btn.disabled = true;
    btn.textContent = 'Signing in...';
    try {
      const endpoint = state.authStatus.hasPasscodeConfigured ? '/api/auth/verify-passcode' : '/api/auth/setup-passcode';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: pass }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) throw new Error(data.error || 'Incorrect passcode.');
      state.passcodeToken = data.token;
      state.authStatus.hasPasscodeConfigured = true;
      if (isOwnerUser(state.firebaseUser)) await loadAllData();
      else render();
    } catch (err) {
      state.authError = err.message || 'Sign in failed.';
      render();
    }
  });

  document.getElementById('gate-google')?.addEventListener('click', async () => {
    const gBtn = document.getElementById('gate-google');
    state.authError = '';
    if (gBtn) {
      gBtn.disabled = true;
      gBtn.innerHTML = `${icon('shield', 16)} Opening Google Sign-In...`;
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = formatGoogleAuthError(err);
      if (msg) state.authError = msg;
      render();
    }
  });
  document.getElementById('gate-signout')?.addEventListener('click', () => signOut(auth));
}

// ---------------------------------------------------------------------------
// Tab Renderers
// ---------------------------------------------------------------------------
function getLegacyIds() {
  return state.projects.filter((p) => p.isPlaceholder || LEGACY_UNVERIFIED_PROJECT_IDS.includes(p.id)).map((p) => p.id);
}

function renderOverviewTab() {
  const unread = state.messages.filter((m) => !m.read).length;
  const legacyIds = getLegacyIds();
  return `
    <div class="stack-md">
      <div class="grid-4">
        <div class="admin-card stack-sm"><span style="font-size:12px;color:var(--admin-muted);">Projects</span><strong style="font-size:28px;color:var(--admin-navy);">${state.projects.length}</strong></div>
        <div class="admin-card stack-sm"><span style="font-size:12px;color:var(--admin-muted);">Portraits</span><strong style="font-size:28px;color:var(--admin-navy);">${state.photos.length}</strong></div>
        <div class="admin-card stack-sm"><span style="font-size:12px;color:var(--admin-muted);">Unread Messages</span><strong style="font-size:28px;color:var(--admin-accent);">${unread}</strong></div>
        <div class="admin-card stack-sm"><span style="font-size:12px;color:var(--admin-muted);">Tracked Events</span><strong style="font-size:28px;color:var(--admin-navy);">${state.analytics.length}</strong></div>
      </div>

      ${
        legacyIds.length > 0
          ? `<div class="admin-card flex-between" style="border-color:var(--danger-line);background:var(--danger-bg);">
               <div>
                 <strong style="font-size:14px;color:#991B1B;">${legacyIds.length} unverified starter project(s) detected</strong>
                 <p style="font-size:12px;color:#7F1D1D;">Remove placeholder/unverified entries from your database with one click.</p>
               </div>
               <button type="button" id="btn-clear-legacy" class="admin-btn admin-btn-danger admin-btn-xs">${icon('trash', 14)} Clear Unverified</button>
             </div>`
          : ''
      }

      <div class="admin-card stack-md">
        <h2 style="font-size:18px;font-weight:700;color:var(--admin-navy);">Quick Actions</h2>
        <div class="flex-row admin-quick-actions">
          <button type="button" class="admin-btn admin-btn-primary" data-goto="photos">${icon('camera', 15)} Manage Photos</button>
          <button type="button" class="admin-btn" data-goto="profile">${icon('edit', 15)} Edit Bio & Studio Link</button>
          <button type="button" class="admin-btn" data-goto="projects">${icon('plus', 15)} Add Project</button>
          <button type="button" class="admin-btn" data-goto="cv">${icon('file', 15)} Update CV PDF</button>
          <button type="button" class="admin-btn" id="btn-seed">${icon('refresh', 15)} Sync Verified CV Defaults</button>
        </div>
      </div>
    </div>`;
}

function renderPhotosTab() {
  const carouselIds = new Set((state.profile.carouselPhotos || []).map((c) => c.id));
  const selCount = state.selectedPhotoIds.size;
  const allSelected = state.photos.length > 0 && selCount === state.photos.length;

  return `
    <div class="stack-md">
      <div class="admin-card stack-md">
        <div class="flex-between">
          <div>
            <h2 style="font-size:20px;font-weight:700;color:var(--admin-navy);">Upload Portrait Photos</h2>
            <p style="font-size:13px;color:var(--admin-muted);">Select one or multiple photos, preview them in fixed 3:4 frames, then click <strong>Upload Photos</strong>.</p>
          </div>
          <div class="flex-row admin-upload-actions">
            <label class="admin-btn" style="cursor:pointer;">
              ${icon('camera', 15)} Select Pictures
              <input type="file" id="photo-file-input" accept="image/jpeg,image/png,image/webp" multiple class="hidden" />
            </label>
            <button type="button" id="photo-upload-btn" class="admin-btn admin-btn-accent" ${state.stagedPhotos.length === 0 ? 'disabled' : ''}>
              ${icon('upload', 15)} Upload ${state.stagedPhotos.length > 0 ? `(${state.stagedPhotos.length})` : 'Photos'}
            </button>
          </div>
        </div>
        <div id="photo-upload-progress" style="font-size:12px;color:var(--admin-accent);font-weight:600;" class="hidden"></div>

        ${
          state.stagedPhotos.length > 0
            ? `<div class="photo-grid">
                 ${state.stagedPhotos
                   .map(
                     (item, i) => `
                     <div class="photo-card">
                       <div class="photo-card-frame"><img src="${item.preview}" alt="Preview" /></div>
                       <div class="photo-card-body">
                         <input type="text" class="admin-input bg-white" data-stage-title="${i}" value="${esc(item.title)}" placeholder="Photo title" style="padding:6px 8px;font-size:12px;" />
                         <button type="button" class="admin-btn admin-btn-danger admin-btn-xs w-full" data-stage-remove="${i}">Remove</button>
                       </div>
                     </div>`,
                   )
                   .join('')}
               </div>`
            : ''
        }
      </div>

      <div class="admin-card stack-md">
        <div class="flex-between">
          <div>
            <h2 style="font-size:18px;font-weight:700;color:var(--admin-navy);">Saved Portraits (${state.photos.length})</h2>
            <p style="font-size:12px;color:var(--admin-muted);">In Home Carousel: <strong>${carouselIds.size} / 8</strong> · Uniform 3:4 frames. Select checkboxes to remove extras in bulk.</p>
          </div>
          ${
            state.photos.length > 0
              ? `<div class="flex-row">
                   <button type="button" class="admin-btn admin-btn-xs" id="photo-select-all">${allSelected ? 'Clear Selection' : 'Select All'}</button>
                   ${selCount > 0 ? `<button type="button" class="admin-btn admin-btn-danger admin-btn-xs" id="photo-bulk-delete">${icon('trash', 14)} Delete Selected (${selCount})</button>` : ''}
                 </div>`
              : ''
          }
        </div>

        ${
          state.photos.length === 0
            ? `<p style="font-size:13px;color:var(--admin-muted);padding:20px 0;">No portrait photos uploaded yet.</p>`
            : `<div class="photo-grid">
                 ${state.photos
                   .map((p) => {
                     const isActive = state.profile.activePhotoId === p.id;
                     const inCar = carouselIds.has(p.id);
                     const checked = state.selectedPhotoIds.has(p.id);
                     return `
                       <div class="photo-card ${checked ? 'selected' : ''}">
                         <div class="photo-card-frame">
                           <img src="${esc(p.url)}" alt="${esc(p.altText)}" style="object-position:${esc(p.focalPoint || '50% 20%')};" />
                           <input type="checkbox" class="photo-check" data-photo-check="${esc(p.id)}" ${checked ? 'checked' : ''} aria-label="Select ${esc(p.title)}" />
                           ${isActive ? `<span class="photo-pill">Active</span>` : ''}
                         </div>
                         <div class="photo-card-body">
                           <p class="truncate" style="font-size:13px;font-weight:700;color:var(--admin-navy);">${esc(isAutoFilename(p.title) ? 'Portrait' : p.title)}</p>
                           <p class="font-mono" style="font-size:10px;color:var(--admin-muted);">${formatBytes(p.sizeBytes)}</p>
                           <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                             <button type="button" class="admin-btn admin-btn-xs" data-photo-use="${esc(p.id)}" ${isActive ? 'disabled' : ''}>${isActive ? 'In Use' : 'Use'}</button>
                             <button type="button" class="admin-btn admin-btn-xs" data-photo-edit="${esc(p.id)}">Edit</button>
                           </div>
                           <button type="button" class="admin-btn admin-btn-xs w-full" data-photo-car="${esc(p.id)}">${inCar ? '✓ In Home Carousel' : '+ Add to Carousel'}</button>
                           <button type="button" class="admin-btn admin-btn-danger admin-btn-xs w-full" data-photo-del="${esc(p.id)}">${icon('trash', 13)} Delete Photo</button>
                         </div>
                       </div>`;
                   })
                   .join('')}
               </div>`
        }
      </div>
    </div>`;
}

function renderProfileTab() {
  const f = state.profile;
  return `
    <form id="profile-form" class="stack-md" style="padding-bottom:84px;">
      <div class="flex-between">
        <div>
          <h2 style="font-size:22px;font-weight:700;color:var(--admin-navy);">Bio & Details</h2>
          <p style="font-size:13px;color:var(--admin-muted);">Edit your headline, biography, studio website URL, and public contact links.</p>
        </div>
        <button type="submit" class="admin-btn admin-btn-primary">${icon('save', 15)} Save Changes</button>
      </div>

      <div class="admin-card stack-md">
        <h3 style="font-size:16px;font-weight:700;color:var(--admin-navy);padding-bottom:8px;border-bottom:1px solid var(--admin-line);">Identity & Positioning</h3>
        <div class="grid-2">
          <div><label class="admin-label">Display Name *</label><input name="displayName" required class="admin-input" value="${esc(f.displayName)}" /></div>
          <div><label class="admin-label">Full Formal Name *</label><input name="fullName" required class="admin-input" value="${esc(f.fullName)}" /></div>
        </div>
        <div><label class="admin-label">Primary Headline *</label><input name="headline" required class="admin-input" value="${esc(f.headline)}" /></div>
        <div><label class="admin-label">Complementary Subheadline *</label><input name="subheadline" required class="admin-input" value="${esc(f.subheadline)}" /></div>
        <div><label class="admin-label">Hero Introduction *</label><textarea name="introduction" rows="3" required class="admin-textarea">${esc(f.introduction)}</textarea></div>
        <div><label class="admin-label">About Page Biography *</label><textarea name="biography" rows="5" required class="admin-textarea">${esc(f.biography)}</textarea></div>
        <div><label class="admin-label">Optional Note (leave blank to hide)</label><input name="sammieStudioNote" class="admin-input" value="${esc(f.sammieStudioNote || '')}" /></div>
      </div>

      <div class="admin-card stack-md">
        <h3 style="font-size:16px;font-weight:700;color:var(--admin-navy);padding-bottom:8px;border-bottom:1px solid var(--admin-line);">Availability & Public Contact Links</h3>
        <div class="grid-2" style="align-items:end;">
          <div>
            <label class="admin-label">Availability Status</label>
            <select name="availabilityStatus" class="admin-select">
              ${AVAILABILITY_OPTIONS.map((o) => `<option value="${esc(o)}" ${f.availabilityStatus === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}
            </select>
          </div>
          <label class="flex-row" style="padding:10px 12px;background:var(--paper);border-radius:11px;border:1px solid var(--admin-line);cursor:pointer;font-size:13px;">
            <input type="checkbox" name="showAvailability" ${f.showAvailability ? 'checked' : ''} style="accent-color:var(--admin-accent);" />
            Show availability publicly
          </label>
        </div>
        <div class="grid-2">
          <div><label class="admin-label">Email *</label><input type="email" name="email" required class="admin-input" value="${esc(f.email)}" /></div>
          <div><label class="admin-label">Phone *</label><input name="phone" required class="admin-input" value="${esc(f.phone)}" /></div>
          <div><label class="admin-label">WhatsApp</label><input name="whatsapp" class="admin-input" value="${esc(f.whatsapp || '')}" /></div>
          <div><label class="admin-label">General Location *</label><input name="location" required class="admin-input" value="${esc(f.location)}" /></div>
          <div><label class="admin-label">GitHub URL</label><input type="url" name="githubUrl" placeholder="https://github.com/..." class="admin-input" value="${esc(f.githubUrl || '')}" /></div>
          <div><label class="admin-label">LinkedIn URL</label><input type="url" name="linkedinUrl" placeholder="https://linkedin.com/in/..." class="admin-input" value="${esc(f.linkedinUrl || '')}" /></div>
        </div>
        <div>
          <label class="admin-label">Design Studio Website URL (Sammie Digital Studio)</label>
          <input type="url" name="studioUrl" placeholder="https://sammiedigitalstudio.vercel.app" class="admin-input" value="${esc(f.studioUrl || '')}" />
          <p style="font-size:11px;color:var(--admin-muted);margin-top:4px;">Shown on your Works page and footer so graphic design visitors jump straight to your studio. Leave blank to hide.</p>
        </div>
      </div>

      <div class="sticky-save-bar">
        <span style="font-size:12px;color:var(--admin-muted);">Remember to save your updates so changes go live immediately.</span>
        <button type="submit" class="admin-btn admin-btn-primary">${icon('save', 15)} Save Changes</button>
      </div>
    </form>`;
}

function renderProjectsTab() {
  const legacyIds = getLegacyIds();
  return `
    <div class="stack-md">
      <div class="flex-between">
        <div>
          <h2 style="font-size:22px;font-weight:700;color:var(--admin-navy);">Projects (${state.projects.length})</h2>
          <p style="font-size:13px;color:var(--admin-muted);">Publish only real, completed web development builds (graphic design links directly to your studio).</p>
        </div>
        <div class="flex-row">
          ${legacyIds.length > 0 ? `<button type="button" class="admin-btn admin-btn-danger admin-btn-xs" id="btn-clear-legacy-proj">Remove Unverified (${legacyIds.length})</button>` : ''}
          <button type="button" class="admin-btn admin-btn-primary" id="btn-add-proj">${icon('plus', 15)} Add New Project</button>
        </div>
      </div>

      <div class="stack-sm">
        ${
          state.projects.length === 0
            ? `<div class="admin-card" style="text-align:center;padding:36px;">
                 <p style="font-size:14px;color:var(--admin-muted);">No projects added yet. Click <strong>Add New Project</strong> when ready.</p>
               </div>`
            : state.projects
                .map(
                  (p) => `
                  <div class="admin-card flex-between admin-list-row">
                    <div class="flex-row min-w-0" style="gap:14px;">
                      ${p.coverImageUrl && isSafeHttpUrl(p.coverImageUrl) ? `<img src="${esc(p.coverImageUrl)}" alt="" style="width:76px;height:52px;object-fit:cover;border-radius:8px;border:1px solid var(--admin-line);flex-shrink:0;" />` : ''}
                      <div class="min-w-0">
                        <p class="wrap-anywhere" style="font-weight:700;color:var(--admin-navy);">${esc(p.title)}</p>
                        <p class="font-mono" style="font-size:11px;color:var(--admin-muted);">${esc(p.category)} · ${esc(p.status)} · Order ${p.displayOrder ?? 0}${(p.screenshots || []).length ? ` · ${p.screenshots.length} screenshot${p.screenshots.length === 1 ? '' : 's'}` : ''}</p>
                      </div>
                    </div>
                    <div class="flex-row">
                      <button type="button" class="admin-btn admin-btn-xs" data-proj-edit="${esc(p.id)}">${icon('edit', 13)} Edit</button>
                      <button type="button" class="admin-btn admin-btn-danger admin-btn-xs" data-proj-del="${esc(p.id)}">${icon('trash', 13)} Delete</button>
                    </div>
                  </div>`,
                )
                .join('')
        }
      </div>
    </div>`;
}

function renderMediaTab() {
  return `
    <div class="stack-md">
      <div class="admin-card stack-md">
        <div class="flex-between">
          <div>
            <h2 style="font-size:20px;font-weight:700;color:var(--admin-navy);">Media Library</h2>
            <p style="font-size:13px;color:var(--admin-muted);">Upload screenshots or supporting graphics. All assets align neatly in 4:3 cards.</p>
          </div>
          <div class="flex-row admin-upload-actions">
            <select id="media-cat" class="admin-select" style="width:auto;padding:8px 10px;font-size:12px;">
              ${['Projects', 'General', 'Profile'].map((c) => `<option value="${c}" ${state.mediaCategory === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
            <label class="admin-btn" style="cursor:pointer;">
              ${icon('image', 15)} Select Images
              <input type="file" id="media-file-input" accept="image/jpeg,image/png,image/webp" multiple class="hidden" />
            </label>
            <button type="button" id="media-upload-btn" class="admin-btn admin-btn-accent" ${state.stagedMedia.length === 0 ? 'disabled' : ''}>
              ${icon('upload', 15)} Upload ${state.stagedMedia.length > 0 ? `(${state.stagedMedia.length})` : 'Images'}
            </button>
          </div>
        </div>
        ${
          state.stagedMedia.length > 0
            ? `<div class="photo-grid">${state.stagedMedia
                .map(
                  (it, i) => `
                  <div class="photo-card">
                    <div class="media-card-frame"><img src="${it.preview}" alt="Preview" /></div>
                    <div class="photo-card-body">
                      <p class="truncate" style="font-size:12px;font-weight:600;">${esc(it.title)}</p>
                      <button type="button" class="admin-btn admin-btn-danger admin-btn-xs w-full" data-mstage-rm="${i}">Remove</button>
                    </div>
                  </div>`,
                )
                .join('')}</div>`
            : ''
        }
      </div>

      <div class="admin-card stack-md">
        <h3 style="font-size:17px;font-weight:700;color:var(--admin-navy);">Saved Media (${state.media.length})</h3>
        ${
          state.media.length === 0
            ? `<p style="font-size:13px;color:var(--admin-muted);">No media assets uploaded yet.</p>`
            : `<div class="photo-grid">${state.media
                .map(
                  (m) => `
                  <div class="photo-card">
                    <div class="media-card-frame"><img src="${esc(m.url)}" alt="${esc(m.altText || m.title)}" /></div>
                    <div class="photo-card-body">
                      <p class="truncate" style="font-size:12px;font-weight:700;color:var(--admin-navy);">${esc(m.title)}</p>
                      <p class="font-mono" style="font-size:10px;color:var(--admin-muted);">${esc(m.category)} · ${formatBytes(m.sizeBytes)}</p>
                      <button type="button" class="admin-btn admin-btn-xs w-full" data-media-copy="${esc(m.url)}">${icon('copy', 12)} Copy URL</button>
                      <button type="button" class="admin-btn admin-btn-danger admin-btn-xs w-full" data-media-del="${esc(m.id)}">${icon('trash', 12)} Delete</button>
                    </div>
                  </div>`,
                )
                .join('')}</div>`
        }
      </div>
    </div>`;
}

function renderCredentialsTab() {
  return `
    <div class="stack-lg">
      <div class="admin-card stack-md">
        <div class="flex-between">
          <h2 style="font-size:20px;font-weight:700;color:var(--admin-navy);">Skills (${state.skills.length})</h2>
          <button type="button" class="admin-btn admin-btn-primary admin-btn-xs" id="btn-add-skill">${icon('plus', 14)} Add Skill</button>
        </div>
        <div class="stack-sm">
          ${state.skills
            .map(
              (s) => `
              <div class="flex-between admin-list-row" style="padding:10px 12px;background:var(--paper);border-radius:10px;border:1px solid var(--admin-line);">
                <div class="min-w-0">
                  <strong style="font-size:14px;color:var(--admin-navy);">${esc(s.name)}</strong>
                  <span class="font-mono" style="font-size:11px;color:var(--admin-accent);margin-left:8px;">${esc(s.category)}</span>
                  <p style="font-size:12px;color:var(--admin-muted);">${esc(s.description)}</p>
                </div>
                <div class="flex-row">
                  <button type="button" class="admin-btn admin-btn-xs" data-skill-edit="${esc(s.id)}">Edit</button>
                  <button type="button" class="admin-btn admin-btn-danger admin-btn-xs" data-skill-del="${esc(s.id)}">Delete</button>
                </div>
              </div>`,
            )
            .join('')}
        </div>
      </div>

      <div class="admin-card stack-md">
        <div class="flex-between">
          <h2 style="font-size:20px;font-weight:700;color:var(--admin-navy);">Work Experience & Education (${state.experiences.length})</h2>
          <button type="button" class="admin-btn admin-btn-primary admin-btn-xs" id="btn-add-exp">${icon('plus', 14)} Add Entry</button>
        </div>
        <div class="stack-sm">
          ${state.experiences
            .map(
              (e) => `
              <div class="flex-between admin-list-row" style="padding:12px;background:var(--paper);border-radius:10px;border:1px solid var(--admin-line);">
                <div class="min-w-0">
                  <p class="font-mono" style="font-size:10px;color:var(--admin-accent);text-transform:uppercase;">${esc(e.kind)} · ${esc(e.period)}</p>
                  <strong style="font-size:14px;color:var(--admin-navy);">${esc(e.title)}</strong>
                  <p style="font-size:12px;color:var(--admin-muted);">${esc(e.organization)}</p>
                </div>
                <div class="flex-row">
                  <button type="button" class="admin-btn admin-btn-xs" data-exp-edit="${esc(e.id)}">Edit</button>
                  <button type="button" class="admin-btn admin-btn-danger admin-btn-xs" data-exp-del="${esc(e.id)}">Delete</button>
                </div>
              </div>`,
            )
            .join('')}
        </div>
      </div>
    </div>`;
}

function renderCvTab() {
  const c = state.cv || DEFAULT_CV;
  return `
    <div class="stack-md">
      <div class="admin-card stack-md">
        <h2 style="font-size:22px;font-weight:700;color:var(--admin-navy);">CV / Resume Manager</h2>
        <div style="padding:14px;background:var(--paper);border-radius:12px;border:1px solid var(--admin-line);" class="flex-between admin-list-row">
          <div class="min-w-0">
            <p class="wrap-anywhere" style="font-size:13px;font-weight:700;color:var(--admin-navy);">${esc(c.fileName)}</p>
            <p style="font-size:11px;color:var(--admin-muted);">${c.allowDownload ? 'Public download enabled' : 'Public download disabled'} ${c.fileSizeBytes ? `· ${formatBytes(c.fileSizeBytes)}` : ''}</p>
          </div>
          <a href="${esc(c.fileUrl)}" target="_blank" rel="noopener noreferrer" class="admin-btn admin-btn-xs">${icon('external', 13)} Open PDF</a>
        </div>

        <form id="cv-settings-form" class="stack-sm">
          <div>
            <label class="admin-label">CV Display Title</label>
            <input name="title" class="admin-input" value="${esc(c.title)}" required />
          </div>
          <label class="flex-row" style="font-size:13px;cursor:pointer;">
            <input type="checkbox" name="allowDownload" ${c.allowDownload ? 'checked' : ''} style="accent-color:var(--admin-accent);" />
            Allow visitors and recruiters to download CV publicly
          </label>
          <div><button type="submit" class="admin-btn admin-btn-primary">${icon('save', 14)} Save Settings</button></div>
        </form>

        <hr style="border:0;border-top:1px solid var(--admin-line);" />

        <div class="stack-sm">
          <label class="admin-label">Upload Replacement PDF (Step 1: Select → Step 2: Upload & Save)</label>
          <div class="flex-row admin-upload-actions">
            <label class="admin-btn" style="cursor:pointer;">
              ${icon('file', 15)} Select PDF File
              <input type="file" id="cv-file-input" accept="application/pdf" class="hidden" />
            </label>
            <button type="button" id="cv-upload-btn" class="admin-btn admin-btn-accent" ${!state.stagedCvFile ? 'disabled' : ''}>
              ${icon('upload', 15)} Upload & Save PDF
            </button>
          </div>
          ${state.stagedCvFile ? `<p style="font-size:12px;color:var(--admin-navy);">Selected: <strong>${esc(state.stagedCvFile.name)}</strong> (${formatBytes(state.stagedCvFile.size)})</p>` : ''}
        </div>
      </div>
    </div>`;
}

function renderMessagesTab() {
  return `
    <div class="admin-card stack-md">
      <h2 style="font-size:20px;font-weight:700;color:var(--admin-navy);">Inbox Messages (${state.messages.length})</h2>
      ${
        state.messages.length === 0
          ? `<p style="font-size:13px;color:var(--admin-muted);">No inquiries received yet.</p>`
          : `<div class="stack-sm">${state.messages
              .map(
                (m) => `
                <div style="padding:14px;border-radius:12px;border:1px solid ${m.read ? 'var(--admin-line)' : 'var(--admin-accent)'};background:${m.read ? 'var(--paper)' : '#FFF7ED'};" class="stack-sm">
                  <div class="flex-between admin-list-row">
                    <div>
                      <strong style="font-size:14px;color:var(--admin-navy);">${esc(m.subject)}</strong>
                      <p style="font-size:12px;color:var(--admin-muted);">${esc(m.name)} · <a href="mailto:${esc(m.email)}" style="color:var(--admin-accent);">${esc(m.email)}</a> · ${formatDate(m.createdAt)}</p>
                    </div>
                    <div class="flex-row">
                      <button type="button" class="admin-btn admin-btn-xs" data-msg-read="${esc(m.id)}">${m.read ? 'Mark Unread' : 'Mark Read'}</button>
                      <button type="button" class="admin-btn admin-btn-danger admin-btn-xs" data-msg-del="${esc(m.id)}">Delete</button>
                    </div>
                  </div>
                  <p style="font-size:13px;color:var(--admin-ink);white-space:pre-line;line-height:1.55;">${esc(m.message)}</p>
                </div>`,
              )
              .join('')}</div>`
      }
    </div>`;
}

function renderAnalyticsTab() {
  const byType = (t) => state.analytics.filter((e) => e.eventType === t).length;
  const devices = { mobile: 0, tablet: 0, desktop: 0 };
  const pages = {};
  state.analytics.forEach((e) => {
    if (devices[e.deviceCategory] !== undefined) devices[e.deviceCategory] += 1;
    if (e.eventType === 'page_view') pages[e.path] = (pages[e.path] || 0) + 1;
  });
  const topPages = Object.entries(pages).sort((a, b) => b[1] - a[1]).slice(0, 8);

  return `
    <div class="stack-md">
      <div class="grid-4">
        <div class="admin-card"><p style="font-size:12px;color:var(--admin-muted);">Page Views</p><strong style="font-size:26px;color:var(--admin-navy);">${byType('page_view')}</strong></div>
        <div class="admin-card"><p style="font-size:12px;color:var(--admin-muted);">CV Downloads</p><strong style="font-size:26px;color:var(--admin-navy);">${byType('cv_download')}</strong></div>
        <div class="admin-card"><p style="font-size:12px;color:var(--admin-muted);">Contact Clicks</p><strong style="font-size:26px;color:var(--admin-navy);">${byType('contact_click')}</strong></div>
        <div class="admin-card"><p style="font-size:12px;color:var(--admin-muted);">Form Submits</p><strong style="font-size:26px;color:var(--admin-accent);">${byType('contact_submit')}</strong></div>
      </div>

      <div class="grid-2">
        <div class="admin-card stack-sm">
          <h3 style="font-size:16px;font-weight:700;color:var(--admin-navy);">Top Pages</h3>
          ${topPages.length === 0 ? `<p style="font-size:12px;color:var(--admin-muted);">No page views yet.</p>` : topPages.map(([p, c]) => `<div class="flex-between" style="font-size:13px;padding:6px 0;border-bottom:1px solid var(--admin-line);"><span class="font-mono">${esc(p)}</span><strong>${c}</strong></div>`).join('')}
        </div>
        <div class="admin-card stack-sm">
          <h3 style="font-size:16px;font-weight:700;color:var(--admin-navy);">Devices</h3>
          <div class="flex-between" style="font-size:13px;padding:6px 0;border-bottom:1px solid var(--admin-line);"><span>Mobile</span><strong>${devices.mobile}</strong></div>
          <div class="flex-between" style="font-size:13px;padding:6px 0;border-bottom:1px solid var(--admin-line);"><span>Desktop</span><strong>${devices.desktop}</strong></div>
          <div class="flex-between" style="font-size:13px;padding:6px 0;"><span>Tablet</span><strong>${devices.tablet}</strong></div>
        </div>
      </div>
    </div>`;
}

// ---------------------------------------------------------------------------
// Main Render & Event Wiring
// ---------------------------------------------------------------------------
function render() {
  if (!state.passcodeToken || !isOwnerUser(state.firebaseUser)) {
    renderGate();
    return;
  }

  const unread = state.messages.filter((m) => !m.read).length;
  let bodyHtml = '';
  if (state.activeTab === 'overview') bodyHtml = renderOverviewTab();
  else if (state.activeTab === 'photos') bodyHtml = renderPhotosTab();
  else if (state.activeTab === 'profile') bodyHtml = renderProfileTab();
  else if (state.activeTab === 'projects') bodyHtml = renderProjectsTab();
  else if (state.activeTab === 'media') bodyHtml = renderMediaTab();
  else if (state.activeTab === 'credentials') bodyHtml = renderCredentialsTab();
  else if (state.activeTab === 'cv') bodyHtml = renderCvTab();
  else if (state.activeTab === 'messages') bodyHtml = renderMessagesTab();
  else bodyHtml = renderAnalyticsTab();

  root.innerHTML = `
    <div class="container stack-md" style="padding-top:24px;padding-bottom:48px;">
      <div class="admin-card flex-between">
        <div>
          <p class="font-mono" style="font-size:11px;text-transform:uppercase;color:var(--admin-accent);">Private Content Management Portal</p>
          <h1 style="font-size:22px;font-weight:700;color:var(--admin-navy);">${esc(state.profile.displayName)} Dashboard</h1>
        </div>
        <div class="flex-row admin-header-actions">
          <button type="button" class="admin-btn admin-btn-xs" id="btn-refresh" ${state.loading ? 'disabled' : ''}>${icon('refresh', 14)} Refresh</button>
          <a href="/" class="admin-btn admin-btn-xs">${icon('external', 14)} View Site</a>
          <button type="button" class="admin-btn admin-btn-primary admin-btn-xs" id="btn-lock">${icon('logout', 14)} Lock</button>
        </div>
      </div>

      ${
        state.notice
          ? `<div class="admin-notice ${state.notice.type === 'error' ? 'error' : ''}">
               <span>${esc(state.notice.text)}</span>
               <button type="button" id="notice-close" style="background:none;border:0;color:inherit;font-weight:700;cursor:pointer;text-decoration:underline;">Dismiss</button>
             </div>`
          : ''
      }

      <div class="admin-shell">
        <div class="admin-tabs-mobile">
          <div class="admin-tabs-mobile-row">
            ${TABS.map(
              (t) => `<button type="button" class="admin-btn admin-btn-xs ${state.activeTab === t.id ? 'admin-btn-primary' : ''}" data-tab="${t.id}">
                ${esc(t.label)} ${t.id === 'messages' && unread > 0 ? `<span class="admin-badge">${unread}</span>` : ''}
              </button>`,
            ).join('')}
          </div>
        </div>

        <aside class="admin-sidebar">
          ${TABS.map(
            (t) => `<button type="button" class="admin-tab-btn ${state.activeTab === t.id ? 'active' : ''}" data-tab="${t.id}">
              <span>${esc(t.label)}</span>
              ${t.id === 'messages' && unread > 0 ? `<span class="admin-badge">${unread}</span>` : ''}
            </button>`,
          ).join('')}
        </aside>

        <div style="flex:1;min-width:0;width:100%;">${bodyHtml}</div>
      </div>
    </div>`;

  bindEvents();
}

function bindEvents() {
  document.getElementById('btn-refresh')?.addEventListener('click', loadAllData);
  document.getElementById('btn-lock')?.addEventListener('click', async () => {
    state.passcodeToken = null;
    await signOut(auth).catch(() => {});
    render();
  });
  document.getElementById('notice-close')?.addEventListener('click', () => { state.notice = null; render(); });

  root.querySelectorAll('[data-tab]').forEach((b) =>
    b.addEventListener('click', () => { state.activeTab = b.getAttribute('data-tab'); render(); }),
  );
  root.querySelectorAll('[data-goto]').forEach((b) =>
    b.addEventListener('click', () => { state.activeTab = b.getAttribute('data-goto'); render(); }),
  );

  // Overview
  document.getElementById('btn-seed')?.addEventListener('click', async () => {
    try {
      await seedVerifiedDefaults();
      await loadAllData();
      setNotice('success', 'Verified CV defaults synced to Firestore.');
    } catch (err) { setNotice('error', err.message); }
  });

  const handleLegacy = async () => {
    const ids = getLegacyIds();
    if (!ids.length) return;
    const removed = await removeLegacyProjectsAdmin(ids);
    await loadAllData();
    setNotice('success', `Removed ${removed} unverified starter project(s).`);
  };
  document.getElementById('btn-clear-legacy')?.addEventListener('click', () =>
    openConfirmModal('Clear Unverified Projects', 'Remove old placeholder/starter projects from Firestore?', 'Remove All', handleLegacy),
  );
  document.getElementById('btn-clear-legacy-proj')?.addEventListener('click', () =>
    openConfirmModal('Clear Unverified Projects', 'Remove old placeholder/starter projects from Firestore?', 'Remove All', handleLegacy),
  );

  // Photos tab
  document.getElementById('photo-file-input')?.addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const dup = state.stagedPhotos.some(
        (s) => s.file.name === file.name && s.file.size === file.size && s.file.lastModified === file.lastModified,
      );
      if (dup) return;
      const nextNum = state.photos.length + state.stagedPhotos.length + 1;
      state.stagedPhotos.push({
        file,
        preview: URL.createObjectURL(file),
        title: `Portrait ${String(nextNum).padStart(2, '0')}`,
      });
    });
    e.target.value = '';
    render();
  });
  root.querySelectorAll('[data-stage-title]').forEach((inp) =>
    inp.addEventListener('input', () => {
      const i = Number(inp.getAttribute('data-stage-title'));
      if (state.stagedPhotos[i]) state.stagedPhotos[i].title = inp.value;
    }),
  );
  root.querySelectorAll('[data-stage-remove]').forEach((b) =>
    b.addEventListener('click', () => {
      const i = Number(b.getAttribute('data-stage-remove'));
      URL.revokeObjectURL(state.stagedPhotos[i].preview);
      state.stagedPhotos.splice(i, 1);
      render();
    }),
  );
  document.getElementById('photo-upload-btn')?.addEventListener('click', async () => {
    const btn = document.getElementById('photo-upload-btn');
    const prog = document.getElementById('photo-upload-progress');
    const batch = [...state.stagedPhotos];
    if (!batch.length) return;
    btn.disabled = true;
    prog.classList.remove('hidden');
    let done = 0;
    prog.textContent = `Uploading 0 / ${batch.length}...`;
    try {
      const results = await Promise.all(
        batch.map(async (item) => {
          const opt = await optimizeImageFile(item.file, 960, 0.78);
          const up = await uploadBlobToFirestore(opt.blob, item.file.name, opt.mimeType, 'portrait');
          const id = await createProfilePhotoDoc({
            title: item.title || 'Portrait',
            url: up.url,
            storagePath: up.storagePath,
            altText: `${state.profile.displayName} — ${item.title || 'Portrait'}`,
            focalPoint: '50% 20%',
            mimeType: opt.mimeType,
            sizeBytes: opt.sizeBytes,
            width: opt.width,
            height: opt.height,
          });
          done += 1;
          prog.textContent = `Uploaded ${done} / ${batch.length}...`;
          return { id, title: item.title || 'Portrait', url: up.url, altText: `${state.profile.displayName} portrait`, focalPoint: '50% 20%' };
        }),
      );
      batch.forEach((b) => URL.revokeObjectURL(b.preview));
      state.stagedPhotos = [];

      // Sync first uploaded as active if none exists, and add to carousel up to 8 (deduplicated)
      const updatedCarousel = [...(state.profile.carouselPhotos || [])];
      results.forEach((r) => {
        if (updatedCarousel.length < 8 && !updatedCarousel.some((c) => c.id === r.id || c.url === r.url)) updatedCarousel.push(r);
      });
      await saveSiteProfile({
        ...state.profile,
        activePhotoId: state.profile.activePhotoId || results[0].id,
        activePhotoUrl: state.profile.activePhotoUrl || results[0].url,
        activePhotoAlt: state.profile.activePhotoAlt || results[0].altText,
        carouselPhotos: updatedCarousel,
      });
      await loadAllData();
      setNotice('success', `Uploaded ${results.length} portrait photo(s).`);
    } catch (err) {
      prog.classList.add('hidden');
      btn.disabled = false;
      setNotice('error', err.message || 'Upload failed.');
    }
  });

  root.querySelectorAll('[data-photo-check]').forEach((cb) =>
    cb.addEventListener('change', () => {
      const id = cb.getAttribute('data-photo-check');
      if (cb.checked) state.selectedPhotoIds.add(id);
      else state.selectedPhotoIds.delete(id);
      render();
    }),
  );
  document.getElementById('photo-select-all')?.addEventListener('click', () => {
    if (state.selectedPhotoIds.size === state.photos.length) state.selectedPhotoIds.clear();
    else state.photos.forEach((p) => state.selectedPhotoIds.add(p.id));
    render();
  });
  document.getElementById('photo-bulk-delete')?.addEventListener('click', () => {
    const ids = Array.from(state.selectedPhotoIds);
    openConfirmModal(
      `Delete ${ids.length} Photo(s)`,
      'This permanently removes the selected portrait(s) from your library and home carousel.',
      `Delete ${ids.length}`,
      async () => {
        const targets = state.photos.filter((p) => ids.includes(p.id));
        await Promise.all(targets.map((p) => deleteProfilePhotoDoc(p)));
        const remCar = (state.profile.carouselPhotos || []).filter((c) => !ids.includes(c.id));
        const activeGone = ids.includes(state.profile.activePhotoId);
        const fallback = remCar[0];
        await saveSiteProfile({
          ...state.profile,
          activePhotoId: activeGone ? fallback?.id || '' : state.profile.activePhotoId,
          activePhotoUrl: activeGone ? fallback?.url || '' : state.profile.activePhotoUrl,
          activePhotoAlt: activeGone ? fallback?.altText || state.profile.displayName : state.profile.activePhotoAlt,
          carouselPhotos: remCar,
        });
        state.selectedPhotoIds.clear();
        await loadAllData();
        setNotice('success', `Deleted ${targets.length} portrait photo(s).`);
      },
    );
  });

  root.querySelectorAll('[data-photo-use]').forEach((b) =>
    b.addEventListener('click', async () => {
      const p = state.photos.find((x) => x.id === b.getAttribute('data-photo-use'));
      if (!p) return;
      await saveSiteProfile({ ...state.profile, activePhotoId: p.id, activePhotoUrl: p.url, activePhotoAlt: p.altText, activePhotoFocus: p.focalPoint || '50% 20%' });
      await loadAllData();
      setNotice('success', 'Active portrait updated.');
    }),
  );
  root.querySelectorAll('[data-photo-car]').forEach((b) =>
    b.addEventListener('click', async () => {
      const p = state.photos.find((x) => x.id === b.getAttribute('data-photo-car'));
      if (!p) return;
      let list = [...(state.profile.carouselPhotos || [])];
      if (list.some((c) => c.id === p.id)) list = list.filter((c) => c.id !== p.id);
      else if (list.length >= 8) return setNotice('error', 'Home carousel holds up to 8 portraits.');
      else list.push({ id: p.id, title: p.title, url: p.url, altText: p.altText, focalPoint: p.focalPoint || '50% 20%' });
      await saveSiteProfile({ ...state.profile, carouselPhotos: list });
      await loadAllData();
      setNotice('success', 'Home portrait carousel updated.');
    }),
  );
  root.querySelectorAll('[data-photo-del]').forEach((b) =>
    b.addEventListener('click', () => {
      const p = state.photos.find((x) => x.id === b.getAttribute('data-photo-del'));
      if (!p) return;
      openConfirmModal('Delete Photo', `Permanently delete "${p.title}"?`, 'Delete Photo', async () => {
        await deleteProfilePhotoDoc(p);
        const remCar = (state.profile.carouselPhotos || []).filter((c) => c.id !== p.id);
        const activeGone = state.profile.activePhotoId === p.id;
        await saveSiteProfile({
          ...state.profile,
          activePhotoId: activeGone ? remCar[0]?.id || '' : state.profile.activePhotoId,
          activePhotoUrl: activeGone ? remCar[0]?.url || '' : state.profile.activePhotoUrl,
          carouselPhotos: remCar,
        });
        state.selectedPhotoIds.delete(p.id);
        await loadAllData();
        setNotice('success', 'Photo deleted.');
      });
    }),
  );
  root.querySelectorAll('[data-photo-edit]').forEach((b) =>
    b.addEventListener('click', () => {
      const p = state.photos.find((x) => x.id === b.getAttribute('data-photo-edit'));
      if (!p) return;
      modalRoot.innerHTML = `
        <div class="modal-backdrop" id="m-back"><form id="edit-photo-form" class="modal-box stack-md">
          <h3 style="font-size:18px;font-weight:700;">Edit Portrait Details</h3>
          <div><label class="admin-label">Title</label><input name="title" required class="admin-input" value="${esc(p.title)}" /></div>
          <div><label class="admin-label">Alt Text</label><input name="altText" required class="admin-input" value="${esc(p.altText)}" /></div>
          <div><label class="admin-label">Focal Point</label>
            <select name="focalPoint" class="admin-select">
              ${['50% 15%', '50% 20%', '50% 35%', '50% 50%'].map((fp) => `<option value="${fp}" ${p.focalPoint === fp ? 'selected' : ''}>${fp}</option>`).join('')}
            </select>
          </div>
          <div class="flex-row" style="justify-content:flex-end;">
            <button type="button" class="admin-btn" id="m-cancel">Cancel</button>
            <button type="submit" class="admin-btn admin-btn-primary">Save</button>
          </div>
        </form></div>`;
      document.getElementById('m-cancel').onclick = closeModal;
      document.getElementById('edit-photo-form').onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const updates = { title: String(fd.get('title')), altText: String(fd.get('altText')), focalPoint: String(fd.get('focalPoint')) };
        await updateProfilePhotoDoc(p.id, updates);
        const remCar = (state.profile.carouselPhotos || []).map((c) => (c.id === p.id ? { ...c, ...updates } : c));
        await saveSiteProfile({ ...state.profile, carouselPhotos: remCar, ...(state.profile.activePhotoId === p.id ? { activePhotoAlt: updates.altText, activePhotoFocus: updates.focalPoint } : {}) });
        closeModal();
        await loadAllData();
        setNotice('success', 'Portrait updated.');
      };
    }),
  );

  // Profile form
  document.getElementById('profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await saveSiteProfile({
        ...state.profile,
        displayName: String(fd.get('displayName') || ''),
        fullName: String(fd.get('fullName') || ''),
        headline: String(fd.get('headline') || ''),
        subheadline: String(fd.get('subheadline') || ''),
        introduction: String(fd.get('introduction') || ''),
        biography: String(fd.get('biography') || ''),
        sammieStudioNote: String(fd.get('sammieStudioNote') || ''),
        availabilityStatus: String(fd.get('availabilityStatus') || 'Available for opportunities'),
        showAvailability: Boolean(fd.get('showAvailability')),
        email: String(fd.get('email') || ''),
        phone: String(fd.get('phone') || ''),
        whatsapp: String(fd.get('whatsapp') || ''),
        location: String(fd.get('location') || ''),
        githubUrl: String(fd.get('githubUrl') || ''),
        linkedinUrl: String(fd.get('linkedinUrl') || ''),
        studioUrl: String(fd.get('studioUrl') || ''),
      });
      await loadAllData();
      setNotice('success', 'Changes saved and updated live on your portfolio.');
    } catch (err) { setNotice('error', err.message); }
  });

  // Projects modal add/edit with direct cover & screenshot uploads
  const openProjectModal = (p = null) => {
    let coverUrl = p?.coverImageUrl || '';
    let stagedCover = null; // { file, preview }
    let existingShots = [...(p?.screenshots || [])].filter((u) => u && isSafeHttpUrl(u));
    let stagedShots = []; // Array<{ file, preview }>

    const cleanupPreviews = () => {
      if (stagedCover?.preview) URL.revokeObjectURL(stagedCover.preview);
      stagedShots.forEach((s) => URL.revokeObjectURL(s.preview));
    };

    modalRoot.innerHTML = `
      <div class="modal-backdrop" id="proj-back"><form id="proj-form" class="modal-box stack-sm">
        <h3 style="font-size:19px;font-weight:700;color:var(--admin-navy);">${p ? 'Edit Project' : 'Add New Project'}</h3>
        <div id="proj-modal-err" class="admin-notice error hidden" style="font-size:12px;"></div>
        <div><label class="admin-label">Title *</label><input name="title" required class="admin-input" value="${esc(p?.title || '')}" /></div>
        <div class="grid-2">
          <div><label class="admin-label">Category</label>
            <select name="category" class="admin-select">
              <option value="Web Development" ${!p || p.category === 'Web Development' ? 'selected' : ''}>Web Development</option>
              <option value="Graphic Design" ${p?.category === 'Graphic Design' ? 'selected' : ''}>Graphic Design</option>
            </select>
          </div>
          <div><label class="admin-label">Status</label>
            <select name="status" class="admin-select">
              <option value="published" ${!p || p.status === 'published' ? 'selected' : ''}>Published</option>
              <option value="draft" ${p?.status === 'draft' ? 'selected' : ''}>Draft</option>
            </select>
          </div>
        </div>
        <div><label class="admin-label">Short Description *</label><textarea name="shortDescription" rows="2" required class="admin-textarea">${esc(p?.shortDescription || '')}</textarea></div>
        <div><label class="admin-label">Overview *</label><textarea name="overview" rows="3" required class="admin-textarea">${esc(p?.overview || '')}</textarea></div>
        <div><label class="admin-label">Technologies (comma separated)</label><input name="technologies" class="admin-input" placeholder="HTML5, CSS3, JavaScript" value="${esc((p?.technologies || []).join(', '))}" /></div>

        <div class="proj-upload-box">
          <div class="flex-between">
            <label class="admin-label" style="margin:0;">Website Cover Picture</label>
            <div class="flex-row" style="gap:6px;">
              <label class="admin-btn admin-btn-xs" style="cursor:pointer;">
                ${icon('image', 14)} Upload Cover
                <input type="file" id="proj-cover-file" accept="image/jpeg,image/png,image/webp" class="hidden" />
              </label>
              <button type="button" class="admin-btn admin-btn-danger admin-btn-xs ${coverUrl ? '' : 'hidden'}" id="proj-cover-clear">Remove</button>
            </div>
          </div>
          <div id="proj-cover-preview-wrap" class="proj-cover-preview ${coverUrl ? '' : 'hidden'}">
            <img id="proj-cover-preview-img" src="${coverUrl ? esc(coverUrl) : ''}" alt="Project cover preview" />
          </div>
          <input name="coverImageUrl" id="proj-cover-url" class="admin-input bg-white" placeholder="Or paste a cover image URL (optional)" value="${esc(coverUrl)}" style="font-size:12px;padding:8px 10px;" />
        </div>

        <div class="proj-upload-box">
          <div class="flex-between">
            <div>
              <label class="admin-label" style="margin:0;">Website Screenshots (<span id="proj-shots-count">${existingShots.length}</span> / 12)</label>
              <p style="font-size:11px;color:var(--admin-muted);">Shown in the project case study gallery.</p>
            </div>
            <label class="admin-btn admin-btn-xs" style="cursor:pointer;">
              ${icon('upload', 14)} Add Screenshots
              <input type="file" id="proj-shots-file" accept="image/jpeg,image/png,image/webp" multiple class="hidden" />
            </label>
          </div>
          <div id="proj-shots-grid" class="proj-shots-grid ${existingShots.length === 0 ? 'hidden' : ''}"></div>
        </div>

        <div class="grid-2">
          <div><label class="admin-label">Live Site URL</label><input name="liveUrl" class="admin-input" placeholder="https://..." value="${esc(p?.liveUrl || '')}" /></div>
          <div><label class="admin-label">GitHub URL</label><input name="githubUrl" class="admin-input" placeholder="https://github.com/..." value="${esc(p?.githubUrl || '')}" /></div>
        </div>
        <div class="grid-2">
          <div><label class="admin-label">Display Order</label><input type="number" name="displayOrder" class="admin-input" value="${p?.displayOrder ?? state.projects.length}" /></div>
          <div><label class="admin-label">Completion Date</label><input name="completionDate" class="admin-input" placeholder="e.g. 2026" value="${esc(p?.completionDate || '')}" /></div>
        </div>
        <div class="flex-row" style="justify-content:flex-end;padding-top:8px;">
          <button type="button" class="admin-btn" id="m-cancel">Cancel</button>
          <button type="submit" class="admin-btn admin-btn-primary" id="proj-save-btn">Save Project</button>
        </div>
      </form></div>`;

    const coverWrap = document.getElementById('proj-cover-preview-wrap');
    const coverImg = document.getElementById('proj-cover-preview-img');
    const coverClear = document.getElementById('proj-cover-clear');
    const coverUrlInput = document.getElementById('proj-cover-url');
    const shotsGrid = document.getElementById('proj-shots-grid');
    const shotsCount = document.getElementById('proj-shots-count');
    const errBox = document.getElementById('proj-modal-err');

    const syncCoverUI = () => {
      const src = stagedCover?.preview || (isSafeHttpUrl(coverUrl) ? coverUrl : '');
      if (src) {
        coverImg.src = src;
        coverWrap.classList.remove('hidden');
        coverClear.classList.remove('hidden');
      } else {
        coverImg.src = '';
        coverWrap.classList.add('hidden');
        coverClear.classList.add('hidden');
      }
    };

    const syncShotsUI = () => {
      const total = existingShots.length + stagedShots.length;
      shotsCount.textContent = String(total);
      shotsGrid.classList.toggle('hidden', total === 0);
      shotsGrid.innerHTML = [
        ...existingShots.map(
          (url, idx) => `
          <div class="proj-shot-thumb">
            <img src="${esc(url)}" alt="Screenshot ${idx + 1}" />
            <button type="button" class="proj-shot-remove" data-rm-exist="${idx}" aria-label="Remove screenshot">×</button>
          </div>`,
        ),
        ...stagedShots.map(
          (s, idx) => `
          <div class="proj-shot-thumb">
            <img src="${s.preview}" alt="New screenshot ${idx + 1}" />
            <button type="button" class="proj-shot-remove" data-rm-stage="${idx}" aria-label="Remove screenshot">×</button>
          </div>`,
        ),
      ].join('');
      shotsGrid.querySelectorAll('[data-rm-exist]').forEach((btn) =>
        btn.addEventListener('click', () => {
          existingShots.splice(Number(btn.getAttribute('data-rm-exist')), 1);
          syncShotsUI();
        }),
      );
      shotsGrid.querySelectorAll('[data-rm-stage]').forEach((btn) =>
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-rm-stage'));
          URL.revokeObjectURL(stagedShots[idx].preview);
          stagedShots.splice(idx, 1);
          syncShotsUI();
        }),
      );
    };

    syncCoverUI();
    syncShotsUI();

    document.getElementById('proj-cover-file')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (stagedCover?.preview) URL.revokeObjectURL(stagedCover.preview);
      stagedCover = { file, preview: URL.createObjectURL(file) };
      e.target.value = '';
      syncCoverUI();
    });
    coverClear?.addEventListener('click', () => {
      if (stagedCover?.preview) URL.revokeObjectURL(stagedCover.preview);
      stagedCover = null;
      coverUrl = '';
      coverUrlInput.value = '';
      syncCoverUI();
    });
    coverUrlInput?.addEventListener('input', () => {
      if (stagedCover?.preview) URL.revokeObjectURL(stagedCover.preview);
      stagedCover = null;
      coverUrl = coverUrlInput.value.trim();
      syncCoverUI();
    });
    document.getElementById('proj-shots-file')?.addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      const remaining = Math.max(0, 12 - existingShots.length - stagedShots.length);
      files.slice(0, remaining).forEach((file) => {
        const dup = stagedShots.some(
          (s) => s.file.name === file.name && s.file.size === file.size && s.file.lastModified === file.lastModified,
        );
        if (!dup) stagedShots.push({ file, preview: URL.createObjectURL(file) });
      });
      e.target.value = '';
      syncShotsUI();
    });

    const cancelModal = () => {
      cleanupPreviews();
      closeModal();
    };
    document.getElementById('m-cancel').onclick = cancelModal;
    document.getElementById('proj-back').onclick = (e) => {
      if (e.target.id === 'proj-back') cancelModal();
    };

    document.getElementById('proj-form').onsubmit = async (e) => {
      e.preventDefault();
      errBox.classList.add('hidden');
      const saveBtn = document.getElementById('proj-save-btn');
      const cancelBtn = document.getElementById('m-cancel');
      saveBtn.disabled = true;
      cancelBtn.disabled = true;
      const fd = new FormData(e.target);
      try {
        let finalCover = coverUrlInput.value.trim();
        if (stagedCover) {
          saveBtn.textContent = 'Uploading cover...';
          const opt = await optimizeImageFile(stagedCover.file, 1280, 0.82);
          const up = await uploadBlobToFirestore(opt.blob, stagedCover.file.name, opt.mimeType, 'project');
          finalCover = up.url;
        }
        let uploadedShots = [];
        if (stagedShots.length > 0) {
          saveBtn.textContent = `Uploading screenshots (0/${stagedShots.length})...`;
          let done = 0;
          uploadedShots = await Promise.all(
            stagedShots.map(async (s) => {
              const opt = await optimizeImageFile(s.file, 1280, 0.8);
              const up = await uploadBlobToFirestore(opt.blob, s.file.name, opt.mimeType, 'shot');
              done += 1;
              saveBtn.textContent = `Uploading screenshots (${done}/${stagedShots.length})...`;
              return up.url;
            }),
          );
        }
        saveBtn.textContent = 'Saving project...';
        const allShots = [...existingShots, ...uploadedShots].filter((u, i, arr) => u && arr.indexOf(u) === i).slice(0, 12);
        await saveProjectAdmin({
          id: p?.id,
          slug: p?.slug,
          title: String(fd.get('title')),
          category: String(fd.get('category')),
          status: String(fd.get('status')),
          shortDescription: String(fd.get('shortDescription')),
          overview: String(fd.get('overview')),
          technologies: String(fd.get('technologies') || '').split(',').map((t) => t.trim()).filter(Boolean),
          coverImageUrl: finalCover,
          screenshots: allShots,
          liveUrl: String(fd.get('liveUrl') || ''),
          githubUrl: String(fd.get('githubUrl') || ''),
          completionDate: String(fd.get('completionDate') || ''),
          displayOrder: Number(fd.get('displayOrder')) || 0,
        });
        cleanupPreviews();
        closeModal();
        await loadAllData();
        setNotice('success', 'Project saved with pictures.');
      } catch (err) {
        errBox.textContent = err?.message || 'Could not save project.';
        errBox.classList.remove('hidden');
        saveBtn.disabled = false;
        cancelBtn.disabled = false;
        saveBtn.textContent = 'Save Project';
      }
    };
  };
  document.getElementById('btn-add-proj')?.addEventListener('click', () => openProjectModal(null));
  root.querySelectorAll('[data-proj-edit]').forEach((b) =>
    b.addEventListener('click', () => openProjectModal(state.projects.find((x) => x.id === b.getAttribute('data-proj-edit')))),
  );
  root.querySelectorAll('[data-proj-del]').forEach((b) =>
    b.addEventListener('click', () => {
      const p = state.projects.find((x) => x.id === b.getAttribute('data-proj-del'));
      if (!p) return;
      openConfirmModal('Delete Project', `Permanently delete "${p.title}"?`, 'Delete', async () => {
        await deleteProjectAdmin(p.id);
        await loadAllData();
        setNotice('success', 'Project deleted.');
      });
    }),
  );

  // Media tab
  document.getElementById('media-cat')?.addEventListener('change', (e) => { state.mediaCategory = e.target.value; });
  document.getElementById('media-file-input')?.addEventListener('change', (e) => {
    Array.from(e.target.files || []).forEach((file) => {
      state.stagedMedia.push({ file, preview: URL.createObjectURL(file), title: file.name.replace(/\.[^.]+$/, '') });
    });
    render();
  });
  root.querySelectorAll('[data-mstage-rm]').forEach((b) =>
    b.addEventListener('click', () => {
      const i = Number(b.getAttribute('data-mstage-rm'));
      URL.revokeObjectURL(state.stagedMedia[i].preview);
      state.stagedMedia.splice(i, 1);
      render();
    }),
  );
  document.getElementById('media-upload-btn')?.addEventListener('click', async () => {
    const batch = [...state.stagedMedia];
    if (!batch.length) return;
    const btn = document.getElementById('media-upload-btn');
    btn.disabled = true;
    btn.textContent = 'Uploading...';
    try {
      await Promise.all(
        batch.map(async (item) => {
          const opt = await optimizeImageFile(item.file, 960, 0.78);
          const up = await uploadBlobToFirestore(opt.blob, item.file.name, opt.mimeType, 'media');
          await createMediaAssetDoc({ title: item.title, category: state.mediaCategory, url: up.url, storagePath: up.storagePath, altText: item.title, mimeType: opt.mimeType, sizeBytes: opt.sizeBytes });
        }),
      );
      batch.forEach((b) => URL.revokeObjectURL(b.preview));
      state.stagedMedia = [];
      await loadAllData();
      setNotice('success', `Uploaded ${batch.length} image(s) to Media Library.`);
    } catch (err) { setNotice('error', err.message); }
  });
  root.querySelectorAll('[data-media-copy]').forEach((b) =>
    b.addEventListener('click', async () => {
      await navigator.clipboard?.writeText(b.getAttribute('data-media-copy')).catch(() => {});
      setNotice('success', 'Asset URL copied to clipboard.');
    }),
  );
  root.querySelectorAll('[data-media-del]').forEach((b) =>
    b.addEventListener('click', () => {
      const m = state.media.find((x) => x.id === b.getAttribute('data-media-del'));
      if (!m) return;
      openConfirmModal('Delete Asset', `Delete "${m.title}" from Media Library?`, 'Delete', async () => {
        await deleteMediaAssetDoc(m);
        await loadAllData();
        setNotice('success', 'Media asset deleted.');
      });
    }),
  );

  // Credentials modals
  const openSkillModal = (s = null) => {
    modalRoot.innerHTML = `<div class="modal-backdrop"><form id="sk-form" class="modal-box stack-sm">
      <h3 style="font-size:18px;font-weight:700;">${s ? 'Edit Skill' : 'Add Skill'}</h3>
      <div><label class="admin-label">Name *</label><input name="name" required class="admin-input" value="${esc(s?.name || '')}" /></div>
      <div><label class="admin-label">Category</label>
        <select name="category" class="admin-select">
          ${['Primary Technical', 'Complementary Creative', 'Professional'].map((c) => `<option value="${c}" ${s?.category === c ? 'selected' : ''}>${c}</option>`).join('')}
        </select>
      </div>
      <div><label class="admin-label">Description *</label><textarea name="description" rows="2" required class="admin-textarea">${esc(s?.description || '')}</textarea></div>
      <div class="flex-row" style="justify-content:flex-end;">
        <button type="button" class="admin-btn" id="m-cancel">Cancel</button>
        <button type="submit" class="admin-btn admin-btn-primary">Save</button>
      </div>
    </form></div>`;
    document.getElementById('m-cancel').onclick = closeModal;
    document.getElementById('sk-form').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      await saveSkillAdmin({ id: s?.id, name: String(fd.get('name')), category: String(fd.get('category')), description: String(fd.get('description')), displayOrder: s?.displayOrder ?? state.skills.length + 1 });
      closeModal();
      await loadAllData();
      setNotice('success', 'Skill saved.');
    };
  };
  document.getElementById('btn-add-skill')?.addEventListener('click', () => openSkillModal(null));
  root.querySelectorAll('[data-skill-edit]').forEach((b) =>
    b.addEventListener('click', () => openSkillModal(state.skills.find((x) => x.id === b.getAttribute('data-skill-edit')))),
  );
  root.querySelectorAll('[data-skill-del]').forEach((b) =>
    b.addEventListener('click', () => {
      const s = state.skills.find((x) => x.id === b.getAttribute('data-skill-del'));
      if (!s) return;
      openConfirmModal('Delete Skill', `Delete "${s.name}"?`, 'Delete', async () => {
        await deleteSkillAdmin(s.id);
        await loadAllData();
        setNotice('success', 'Skill deleted.');
      });
    }),
  );

  const openExpModal = (e = null) => {
    modalRoot.innerHTML = `<div class="modal-backdrop"><form id="exp-form" class="modal-box stack-sm">
      <h3 style="font-size:18px;font-weight:700;">${e ? 'Edit Entry' : 'Add Work or Education Entry'}</h3>
      <div class="grid-2">
        <div><label class="admin-label">Type</label><select name="kind" class="admin-select"><option value="work" ${e?.kind !== 'education' ? 'selected' : ''}>Work</option><option value="education" ${e?.kind === 'education' ? 'selected' : ''}>Education</option></select></div>
        <div><label class="admin-label">Period *</label><input name="period" required class="admin-input" value="${esc(e?.period || '')}" placeholder="2025 – Present" /></div>
      </div>
      <div><label class="admin-label">Title *</label><input name="title" required class="admin-input" value="${esc(e?.title || '')}" /></div>
      <div><label class="admin-label">Organization *</label><input name="organization" required class="admin-input" value="${esc(e?.organization || '')}" /></div>
      <div><label class="admin-label">Highlights (one per line)</label><textarea name="highlights" rows="3" class="admin-textarea">${esc((e?.highlights || []).join('\n'))}</textarea></div>
      <div class="flex-row" style="justify-content:flex-end;">
        <button type="button" class="admin-btn" id="m-cancel">Cancel</button>
        <button type="submit" class="admin-btn admin-btn-primary">Save</button>
      </div>
    </form></div>`;
    document.getElementById('m-cancel').onclick = closeModal;
    document.getElementById('exp-form').onsubmit = async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      await saveExperienceAdmin({
        id: e?.id,
        kind: String(fd.get('kind')),
        title: String(fd.get('title')),
        organization: String(fd.get('organization')),
        period: String(fd.get('period')),
        highlights: String(fd.get('highlights') || '').split('\n').map((h) => h.trim()).filter(Boolean),
        displayOrder: e?.displayOrder ?? state.experiences.length + 1,
      });
      closeModal();
      await loadAllData();
      setNotice('success', 'Entry saved.');
    };
  };
  document.getElementById('btn-add-exp')?.addEventListener('click', () => openExpModal(null));
  root.querySelectorAll('[data-exp-edit]').forEach((b) =>
    b.addEventListener('click', () => openExpModal(state.experiences.find((x) => x.id === b.getAttribute('data-exp-edit')))),
  );
  root.querySelectorAll('[data-exp-del]').forEach((b) =>
    b.addEventListener('click', () => {
      const e = state.experiences.find((x) => x.id === b.getAttribute('data-exp-del'));
      if (!e) return;
      openConfirmModal('Delete Entry', `Delete "${e.title}"?`, 'Delete', async () => {
        await deleteExperienceAdmin(e.id);
        await loadAllData();
        setNotice('success', 'Entry deleted.');
      });
    }),
  );

  // CV tab
  document.getElementById('cv-settings-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await saveCvAdmin({ ...state.cv, title: String(fd.get('title')), allowDownload: Boolean(fd.get('allowDownload')) });
      await loadAllData();
      setNotice('success', 'CV settings saved.');
    } catch (err) { setNotice('error', err.message); }
  });
  document.getElementById('cv-file-input')?.addEventListener('change', (e) => {
    state.stagedCvFile = e.target.files?.[0] || null;
    render();
  });
  document.getElementById('cv-upload-btn')?.addEventListener('click', async () => {
    if (!state.stagedCvFile) return;
    if (state.stagedCvFile.type !== 'application/pdf') return setNotice('error', 'Please select a valid PDF file.');
    const btn = document.getElementById('cv-upload-btn');
    btn.disabled = true;
    btn.textContent = 'Uploading PDF...';
    try {
      const up = await uploadBlobToFirestore(state.stagedCvFile, state.stagedCvFile.name, 'application/pdf', 'cv');
      await saveCvAdmin({
        ...state.cv,
        fileName: state.stagedCvFile.name,
        fileUrl: up.url,
        storagePath: up.storagePath,
        fileSizeBytes: up.sizeBytes,
      });
      state.stagedCvFile = null;
      await loadAllData();
      setNotice('success', 'CV PDF uploaded and saved live.');
    } catch (err) { setNotice('error', err.message); }
  });

  // Messages
  root.querySelectorAll('[data-msg-read]').forEach((b) =>
    b.addEventListener('click', async () => {
      const m = state.messages.find((x) => x.id === b.getAttribute('data-msg-read'));
      if (!m) return;
      await toggleMessageReadAdmin(m);
      await loadAllData();
    }),
  );
  root.querySelectorAll('[data-msg-del]').forEach((b) =>
    b.addEventListener('click', () => {
      const m = state.messages.find((x) => x.id === b.getAttribute('data-msg-del'));
      if (!m) return;
      openConfirmModal('Delete Message', `Delete message from ${m.name}?`, 'Delete', async () => {
        await deleteMessageAdmin(m.id);
        await loadAllData();
        setNotice('success', 'Message deleted.');
      });
    }),
  );
}

// ---------------------------------------------------------------------------
// Bootstrap Auth & Passcode Status
// ---------------------------------------------------------------------------
fetch('/api/auth/status')
  .then((r) => r.json())
  .then((d) => {
    state.authStatus = { loaded: true, envConfigured: Boolean(d.envConfigured), hasPasscodeConfigured: Boolean(d.hasPasscodeConfigured) };
    render();
  })
  .catch(() => {
    state.authStatus = { loaded: true, envConfigured: false, hasPasscodeConfigured: true };
    render();
  });

onAuthStateChanged(auth, (user) => {
  state.firebaseUser = user;
  state.authReady = true;
  if (isOwnerUser(user)) {
    state.authError = '';
    if (state.passcodeToken) loadAllData();
  }
  render();
});

render();
