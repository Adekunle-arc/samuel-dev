// Works Archive page controller + Sammie Digital Studio link card
import { DEFAULT_CV, DEFAULT_PROFILE } from '../config.js';
import { renderFooter, renderHeader } from '../layout.js';
import { fetchPublicCv, fetchPublishedProjects, fetchSiteProfile, trackEvent } from '../store.js';
import { esc, icon, isSafeHttpUrl, normalizeExternalUrl } from '../utils.js';

let categoryFilter = 'All';
let techFilter = 'All';

function renderWorks(profile, projects) {
  const published = projects.filter((p) => p.status === 'published');
  const hasGraphic = published.some((p) => p.category === 'Graphic Design');
  const categories = hasGraphic ? ['All', 'Web Development', 'Graphic Design'] : ['All', 'Web Development'];
  const techs = ['All', ...new Set(published.flatMap((p) => p.technologies || []))];
  const filtered = published.filter((p) => {
    const cOk = categoryFilter === 'All' || p.category === categoryFilter;
    const tOk = techFilter === 'All' || (p.technologies || []).includes(techFilter);
    return cOk && tOk;
  });

  const studioUrl = normalizeExternalUrl(profile.studioUrl);

  const app = document.getElementById('app');
  app.innerHTML = `
    <section class="page-hero">
      <div class="container stack-md">
        <div>
          <p class="eyebrow">Portfolio Archive</p>
          <h1 class="page-title headline-sky">Selected Web Works</h1>
          <p class="page-lead">Front-end web development projects and interactive builds. For graphic design and digital branding work, visit my partner studio directly below.</p>
        </div>

        ${
          hasGraphic
            ? `<div class="flex-row" role="tablist">${categories
                .map((c) => `<button type="button" class="chip ${categoryFilter === c ? 'active' : ''}" data-cat="${esc(c)}">${c === 'All' ? 'All Works' : esc(c)}</button>`)
                .join('')}</div>`
            : ''
        }

        ${
          techs.length > 2
            ? `<div class="flex-row"><span class="font-mono" style="font-size:12px;color:var(--ink-muted);">Stack:</span>${techs
                .map((t) => `<button type="button" class="chip ${techFilter === t ? 'active' : ''}" data-tech="${esc(t)}">${esc(t)}</button>`)
                .join('')}</div>`
            : ''
        }
      </div>
    </section>

    <section class="section">
      <div class="container stack-lg">
        ${
          published.length === 0
            ? `<div class="card stack-md" style="padding:48px 24px;text-align:center;">
                 <span style="color:var(--sky);margin:0 auto;">${icon('folder', 36)}</span>
                 <h2 style="font-size:24px;font-weight:700;">Web projects archive is being curated</h2>
                 <p style="font-size:15px;color:var(--ink-muted);max-width:520px;margin:0 auto;">Only verified, completed front-end web builds are published here. Check back soon or reach out to discuss projects and collaborations.</p>
                 <div class="flex-row" style="justify-content:center;padding-top:8px;">
                   <a href="/skills" class="btn btn-ghost btn-sm">Explore Skills</a>
                   <a href="/contact" class="btn btn-primary btn-sm">Contact Me ${icon('arrowRight', 15)}</a>
                 </div>
               </div>`
            : filtered.length === 0
              ? `<div class="card stack-sm" style="padding:40px;text-align:center;">
                   <h2 style="font-size:20px;font-weight:700;">No matching works found</h2>
                   <p style="font-size:14px;color:var(--ink-muted);">Reset your filters to inspect all published projects.</p>
                   <div><button type="button" id="reset-filters" class="btn btn-primary btn-sm">Reset Filters</button></div>
                 </div>`
              : filtered
                  .map((p, idx) => {
                    const flip = idx % 2 === 1;
                    const hasCover = Boolean(p.coverImageUrl && isSafeHttpUrl(p.coverImageUrl));
                    const href = `/works/${encodeURIComponent(p.slug)}`;
                    return `
                      <article class="project-spread ${flip ? 'flip' : ''}">
                        <a href="${href}" class="project-cover">
                          ${
                            hasCover
                              ? `<img src="${esc(p.coverImageUrl)}" alt="${esc(p.title)}" referrerPolicy="no-referrer" />`
                              : `<div style="height:100%;padding:28px;display:flex;flex-direction:column;justify-content:space-between;">
                                   <div class="flex-between font-mono" style="font-size:12px;color:var(--ink-muted);"><span>0${idx + 1} · ${esc(p.category)}</span><span>${esc(p.completionDate || 'Showcase')}</span></div>
                                   <p class="font-display headline-sky" style="font-size:28px;font-weight:700;">${esc(p.title)}</p>
                                   <p class="font-mono" style="font-size:12px;color:var(--ink-muted);">${esc((p.technologies || []).join(' · '))}</p>
                                 </div>`
                          }
                        </a>
                        <div class="project-body stack-sm">
                          <p class="font-mono" style="font-size:12px;color:var(--ink-muted);"><span style="color:var(--sky);font-weight:700;">0${idx + 1}.</span> <strong style="color:var(--ink);">${esc(p.category)}</strong>${p.completionDate ? ` · ${esc(p.completionDate)}` : ''}</p>
                          <h2 style="font-size:clamp(1.5rem,3vw,2.2rem);font-weight:700;"><a href="${href}">${esc(p.title)}</a></h2>
                          <p style="font-size:15px;color:var(--ink-muted);line-height:1.65;">${esc(p.shortDescription)}</p>
                          <p class="font-mono" style="font-size:12px;color:var(--sky-bright);">${esc((p.technologies || []).join(' · '))}</p>
                          <div class="flex-row" style="padding-top:8px;gap:20px;">
                            <a href="${href}" style="font-size:14px;font-weight:600;color:var(--ink);border-bottom:2px solid var(--sky);padding-bottom:3px;" class="flex-row">Open Case Study ${icon('arrowRight', 15)}</a>
                            ${
                              p.liveUrl && isSafeHttpUrl(p.liveUrl) && p.liveUrl !== '/'
                                ? `<a href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:14px;color:var(--ink-muted);" class="flex-row">Live Site ${icon('arrowUpRight', 15)}</a>`
                                : ''
                            }
                          </div>
                        </div>
                      </article>`;
                  })
                  .join('')
        }

        ${
          studioUrl
            ? `<section class="cta-banner">
                 <div class="stack-sm" style="max-width:620px;">
                   <p class="eyebrow flex-row" style="gap:6px;">${icon('palette', 15)} Graphic Design & Digital Branding</p>
                   <h2 style="font-size:clamp(1.5rem,3vw,2rem);font-weight:700;">Explore our design work at Sammie Digital Studio</h2>
                   <p style="font-size:15px;color:var(--ink-soft);line-height:1.65;">All graphic design, visual identity, and branding projects are showcased on our partner studio website instead of being duplicated here.</p>
                 </div>
                 <a href="${esc(studioUrl)}" target="_blank" rel="noopener noreferrer" id="studio-cta-link" class="btn btn-primary">
                   Visit Sammie Digital Studio ${icon('arrowUpRight', 16)}
                 </a>
               </section>`
            : ''
        }
      </div>
    </section>
  `;

  app.querySelectorAll('[data-cat]').forEach((b) =>
    b.addEventListener('click', () => {
      categoryFilter = b.getAttribute('data-cat');
      renderWorks(profile, projects);
    }),
  );
  app.querySelectorAll('[data-tech]').forEach((b) =>
    b.addEventListener('click', () => {
      techFilter = b.getAttribute('data-tech');
      renderWorks(profile, projects);
    }),
  );
  document.getElementById('reset-filters')?.addEventListener('click', () => {
    categoryFilter = 'All';
    techFilter = 'All';
    renderWorks(profile, projects);
  });
  document.getElementById('studio-cta-link')?.addEventListener('click', () => {
    trackEvent('project_link_click', '/works-studio-link', 'sammie-digital-studio');
  });
}

renderHeader('works', DEFAULT_PROFILE, DEFAULT_CV);
renderWorks(DEFAULT_PROFILE, []);
renderFooter(DEFAULT_PROFILE, DEFAULT_CV);

Promise.all([fetchSiteProfile(), fetchPublishedProjects(), fetchPublicCv()]).then(([p, projs, cv]) => {
  renderHeader('works', p, cv);
  renderWorks(p, projs);
  renderFooter(p, cv);
});
trackEvent('page_view', '/works');
