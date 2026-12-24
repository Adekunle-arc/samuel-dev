// Project Case Study detail controller + fullscreen lightbox
import { DEFAULT_CV, DEFAULT_PROFILE } from '../config.js';
import { renderFooter, renderHeader } from '../layout.js';
import { fetchPublicCv, fetchPublishedProjects, fetchSiteProfile, trackEvent } from '../store.js';
import { esc, icon, isSafeHttpUrl } from '../utils.js';

function getSlug() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('slug')) return params.get('slug');
  const m = window.location.pathname.match(/^\/works\/([^/?#]+)/);
  return m ? decodeURIComponent(m[1]) : '';
}

function renderProject(projects) {
  const slug = getSlug();
  const app = document.getElementById('app');
  const project = projects.find((p) => p.slug === slug);

  if (!project) {
    app.innerHTML = `
      <div class="container" style="padding:96px 16px;text-align:center;">
        <h1 class="font-display" style="font-size:32px;font-weight:700;">Case Study Not Found</h1>
        <p style="font-size:14px;color:var(--ink-muted);margin:12px 0 24px;">This project may have been moved, renamed, or saved as a draft.</p>
        <a href="/works" class="btn btn-primary btn-sm">${icon('arrowLeft', 15)} Return to Works Archive</a>
      </div>`;
    return;
  }

  document.title = `${project.title} | Adeniran Samuel`;
  trackEvent('project_view', `/works/${project.slug}`, project.slug);

  const idx = projects.findIndex((p) => p.slug === slug);
  const next = projects.length > 1 ? projects[(idx + 1) % projects.length] : null;
  const gallery = [project.coverImageUrl, ...(project.screenshots || [])].filter(
    (u, i, arr) => Boolean(u) && isSafeHttpUrl(u) && arr.indexOf(u) === i,
  );
  const sections = [
    { label: '01 · Overview', text: project.overview },
    { label: '02 · Problem Solved', text: project.problemSolved },
    { label: '03 · Objectives', text: project.objectives },
    { label: '04 · Role & Contribution', text: project.roleAndContribution },
    { label: '05 · Implementation Details', text: project.implementationDetails },
    { label: '06 · Challenges & Solutions', text: project.challengesAndSolutions },
  ].filter((s) => Boolean(s.text));

  app.innerHTML = `
    <section class="page-hero">
      <div class="container stack-md">
        <a href="/works" class="flex-row font-mono" style="font-size:12px;color:var(--ink-muted);">${icon('arrowLeft', 15)} Back to Works Archive</a>
        <div class="flex-between" style="align-items:flex-end;">
          <div style="max-width:740px;">
            <p class="font-mono" style="font-size:12px;color:var(--sky);">${esc(project.category)}${project.completionDate ? ` · ${esc(project.completionDate)}` : ''}</p>
            <h1 class="page-title headline-sky">${esc(project.title)}</h1>
            <p class="page-lead">${esc(project.shortDescription)}</p>
          </div>
          <div class="flex-row">
            ${
              project.liveUrl && isSafeHttpUrl(project.liveUrl)
                ? `<a href="${esc(project.liveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Visit Live ${icon('external', 15)}</a>`
                : ''
            }
            ${
              project.githubUrl && isSafeHttpUrl(project.githubUrl)
                ? `<a href="${esc(project.githubUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">Source Code ${icon('arrowUpRight', 15)}</a>`
                : ''
            }
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container stack-lg">
        ${
          gallery.length > 0
            ? `<div class="stack-md">
                 <button type="button" data-lb="0" style="padding:0;border:1px solid rgba(56,189,248,0.25);border-radius:16px;overflow:hidden;background:var(--navy-deep);aspect-ratio:16/9;width:100%;cursor:pointer;">
                   <img src="${esc(gallery[0])}" alt="${esc(project.title)}" referrerPolicy="no-referrer" style="width:100%;height:100%;object-fit:cover;" />
                 </button>
                 ${
                   gallery.length > 1
                     ? `<div class="grid-4">${gallery
                         .slice(1)
                         .map(
                           (u, i) => `
                           <button type="button" data-lb="${i + 1}" style="padding:0;border:1px solid rgba(56,189,248,0.2);border-radius:12px;overflow:hidden;aspect-ratio:16/10;cursor:pointer;background:var(--navy-deep);">
                             <img src="${esc(u)}" alt="${esc(project.title)} screenshot ${i + 2}" referrerPolicy="no-referrer" style="width:100%;height:100%;object-fit:cover;" />
                           </button>`,
                         )
                         .join('')}</div>`
                     : ''
                 }
               </div>`
            : ''
        }

        <div class="about-grid">
          <aside class="card stack-sm">
            <h2 style="font-size:18px;font-weight:700;">Technical Stack</h2>
            <ul style="list-style:none;" class="stack-sm">
              ${(project.technologies || [])
                .map((t) => `<li style="padding-bottom:8px;border-bottom:1px solid rgba(56,189,248,0.12);font-size:14px;color:var(--ink-soft);">${esc(t)}</li>`)
                .join('')}
            </ul>
          </aside>

          <div>
            ${sections
              .map(
                (s) => `
                <section class="timeline-row">
                  <h2 style="font-size:20px;font-weight:700;color:var(--sky-bright);">${esc(s.label)}</h2>
                  <p style="font-size:16px;line-height:1.7;color:var(--ink-soft);margin-top:10px;white-space:pre-line;">${esc(s.text)}</p>
                </section>`,
              )
              .join('')}
          </div>
        </div>

        ${
          next && next.slug !== project.slug
            ? `<div class="cta-banner" style="padding:28px 32px;">
                 <div>
                   <p class="eyebrow">Next Case Study</p>
                   <h3 style="font-size:24px;font-weight:700;margin-top:4px;">${esc(next.title)}</h3>
                 </div>
                 <a href="/works/${encodeURIComponent(next.slug)}" class="btn btn-primary btn-sm">Read Next ${icon('arrowRight', 15)}</a>
               </div>`
            : ''
        }
      </div>
    </section>

    <div id="lb-modal" class="lightbox hidden" role="dialog" aria-modal="true" aria-label="Screenshot preview">
      <button type="button" id="lb-close" class="carousel-nav-btn" style="top:18px;right:18px;" aria-label="Close lightbox">${icon('x', 20)}</button>
      ${
        gallery.length > 1
          ? `<button type="button" id="lb-prev" class="carousel-nav-btn carousel-nav-prev" aria-label="Previous image">${icon('chevronLeft', 20)}</button>
             <button type="button" id="lb-next" class="carousel-nav-btn carousel-nav-next" aria-label="Next image">${icon('chevronRight', 20)}</button>`
          : ''
      }
      <img id="lb-img" src="" alt="${esc(project.title)}" referrerPolicy="no-referrer" />
    </div>
  `;

  let lbIdx = null;
  const lb = document.getElementById('lb-modal');
  const lbImg = document.getElementById('lb-img');
  const setLb = (n) => {
    lbIdx = n;
    if (n === null) lb.classList.add('hidden');
    else {
      lbImg.src = gallery[n];
      lb.classList.remove('hidden');
    }
  };
  app.querySelectorAll('[data-lb]').forEach((b) =>
    b.addEventListener('click', () => setLb(Number(b.getAttribute('data-lb')))),
  );
  document.getElementById('lb-close')?.addEventListener('click', () => setLb(null));
  document.getElementById('lb-prev')?.addEventListener('click', () => setLb((lbIdx - 1 + gallery.length) % gallery.length));
  document.getElementById('lb-next')?.addEventListener('click', () => setLb((lbIdx + 1) % gallery.length));
  document.addEventListener('keydown', (e) => {
    if (lbIdx === null) return;
    if (e.key === 'Escape') setLb(null);
    if (e.key === 'ArrowLeft' && gallery.length > 1) setLb((lbIdx - 1 + gallery.length) % gallery.length);
    if (e.key === 'ArrowRight' && gallery.length > 1) setLb((lbIdx + 1) % gallery.length);
  });
}

renderHeader('works', DEFAULT_PROFILE, DEFAULT_CV);
renderFooter(DEFAULT_PROFILE, DEFAULT_CV);

Promise.all([fetchSiteProfile(), fetchPublishedProjects(), fetchPublicCv()]).then(([p, projs, cv]) => {
  renderHeader('works', p, cv);
  renderProject(projs);
  renderFooter(p, cv);
});
