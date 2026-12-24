// About page controller (pure JavaScript)
import { DEFAULT_CV, DEFAULT_EXPERIENCES, DEFAULT_PROFILE, INTERESTS_LIST } from '../config.js';
import { renderFooter, renderHeader } from '../layout.js';
import { fetchExperiences, fetchPublicCv, fetchSiteProfile, trackEvent } from '../store.js';
import { esc, icon, isSafeHttpUrl } from '../utils.js';

function renderAbout(profile, experiences, cv) {
  const workList = experiences.filter((e) => e.kind === 'work');
  const eduList = experiences.filter((e) => e.kind === 'education');
  const hasPhoto = Boolean(profile.activePhotoUrl && isSafeHttpUrl(profile.activePhotoUrl));

  const app = document.getElementById('app');
  app.innerHTML = `
    <section class="section-border section">
      <div class="container about-grid">
        <div class="stack-md about-portrait-box" style="max-width:420px;width:100%;margin:0 auto;">
          <div class="portrait-frame">
            ${
              hasPhoto
                ? `<img src="${esc(profile.activePhotoUrl)}" alt="${esc(profile.activePhotoAlt || profile.fullName)}" referrerPolicy="no-referrer" style="object-position:${esc(profile.activePhotoFocus || '50% 20%')};" />`
                : `<div class="portrait-fallback">${icon('camera', 36)}<span class="font-mono" style="font-size:12px;">${esc(profile.displayName)}</span></div>`
            }
          </div>
          <div class="card flex-between" style="padding:14px 16px;font-size:12px;">
            <span class="flex-row" style="gap:6px;font-weight:600;">${icon('pin', 15)} ${esc(profile.location)}</span>
            ${profile.showAvailability ? `<span class="font-mono" style="color:var(--sky-bright);">${esc(profile.availabilityStatus)}</span>` : ''}
          </div>
        </div>

        <div class="stack-lg min-w-0">
          <div class="stack-sm">
            <p class="eyebrow">Biography & Verified Credentials</p>
            <h1 class="page-title headline-sky">${esc(profile.fullName)}</h1>
            <p style="font-size:18px;font-weight:600;color:var(--sky-bright);">${esc(profile.headline)}</p>
          </div>

          <div class="stack-md" style="font-size:16px;line-height:1.7;color:var(--ink-soft);">
            ${String(profile.biography || '').split('\n\n').map((p) => `<p>${esc(p)}</p>`).join('')}
          </div>

          ${
            profile.sammieStudioNote
              ? `<div class="card" style="font-size:14px;color:var(--ink-soft);"><strong style="color:var(--ink);">Independent Practice Note:</strong> ${esc(profile.sammieStudioNote)}</div>`
              : ''
          }

          <div class="card flex-between about-cv-card" style="background:rgba(15,37,68,0.88);border-color:rgba(56,189,248,0.28);">
            <div class="stack-sm" style="gap:4px;">
              <p class="eyebrow">Curriculum Vitae</p>
              <h2 style="font-size:18px;font-weight:700;">${esc(cv ? cv.title : 'Curriculum Vitae')}</h2>
              <p style="font-size:12px;color:var(--ink-muted);">
                ${
                  cv && cv.allowDownload
                    ? `PDF Document · ${esc(cv.fileName || 'CV.pdf')}`
                    : 'CV download is currently disabled by the owner.'
                }
              </p>
            </div>
            ${
              cv && cv.allowDownload && cv.fileUrl
                ? `<a href="${esc(cv.fileUrl)}" target="_blank" rel="noopener noreferrer" download="${esc(cv.fileName || 'CV.pdf')}" id="about-cv-btn" class="btn btn-primary btn-sm">${icon('download', 15)} Download PDF</a>`
                : `<a href="/contact" class="btn btn-ghost btn-sm">Request CV</a>`
            }
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container stack-lg">
        <div class="two-col" style="gap:40px;">
          <div>
            <div class="flex-row" style="padding-bottom:12px;border-bottom:1px solid rgba(56,189,248,0.18);">
              <span style="color:var(--sky);">${icon('briefcase', 20)}</span>
              <h2 style="font-size:24px;font-weight:700;">Work Experience</h2>
            </div>
            ${workList
              .map(
                (w) => `
                <div class="timeline-row">
                  <div class="flex-between">
                    <h3 style="font-size:18px;font-weight:700;">${esc(w.title)}</h3>
                    <span class="font-mono" style="font-size:12px;color:var(--sky);">${esc(w.period)}</span>
                  </div>
                  <p style="font-size:14px;font-weight:500;color:var(--sky-bright);margin-top:4px;">${esc(w.organization)}</p>
                  ${w.highlights?.length ? `<ul>${w.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
                </div>`,
              )
              .join('')}
          </div>

          <div>
            <div class="flex-row" style="padding-bottom:12px;border-bottom:1px solid rgba(56,189,248,0.18);">
              <span style="color:var(--sky);">${icon('grad', 20)}</span>
              <h2 style="font-size:24px;font-weight:700;">Education</h2>
            </div>
            ${eduList
              .map(
                (e) => `
                <div class="timeline-row">
                  <div class="flex-between">
                    <h3 style="font-size:18px;font-weight:700;">${esc(e.title)}</h3>
                    <span class="font-mono" style="font-size:12px;color:var(--sky);">${esc(e.period)}</span>
                  </div>
                  <p style="font-size:14px;font-weight:500;color:var(--sky-bright);margin-top:4px;">${esc(e.organization)}</p>
                  ${e.highlights?.length ? `<ul>${e.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
                </div>`,
              )
              .join('')}
          </div>
        </div>

        <div class="cta-banner" style="padding:32px;">
          <div class="stack-sm">
            <p class="eyebrow flex-row" style="gap:6px;">${icon('heart', 15)} Interests & Hobbies</p>
            <h2 style="font-size:24px;font-weight:700;">Beyond the Code Editor</h2>
            <p style="font-size:14px;color:var(--ink-soft);">${esc(INTERESTS_LIST.join(' · '))}</p>
          </div>
          <div class="flex-row">
            <a href="/skills" class="btn btn-ghost btn-sm">View Skills</a>
            <a href="/works" class="btn btn-primary btn-sm">Explore My Works ${icon('arrowRight', 15)}</a>
          </div>
        </div>
      </div>
    </section>
  `;

  document.getElementById('about-cv-btn')?.addEventListener('click', () => trackEvent('cv_download', '/about-cv-card'));
}

renderHeader('about', DEFAULT_PROFILE, DEFAULT_CV);
renderAbout(DEFAULT_PROFILE, DEFAULT_EXPERIENCES, DEFAULT_CV);
renderFooter(DEFAULT_PROFILE, DEFAULT_CV);

Promise.all([fetchSiteProfile(), fetchExperiences(), fetchPublicCv()]).then(([p, exp, cv]) => {
  renderHeader('about', p, cv);
  renderAbout(p, exp, cv);
  renderFooter(p, cv);
});
trackEvent('page_view', '/about');
