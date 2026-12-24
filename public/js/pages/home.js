// Home page controller (pure JavaScript)
import { DEFAULT_CV, DEFAULT_PROFILE } from '../config.js';
import { renderFooter, renderHeader } from '../layout.js';
import { fetchPublicCv, fetchSiteProfile, trackEvent } from '../store.js';
import { esc, icon, isAutoFilename, isSafeHttpUrl } from '../utils.js';

const MARQUEE_ITEMS = [
  'HTML5 Semantic Structure',
  'CSS3 Responsive Design',
  'JavaScript Interactivity',
  'Front-End Web Development',
  'User Interface Implementation',
  'Website Maintenance',
  'Graphic Design',
  'Digital Branding',
];

const SNAPSHOT_ITEMS = [
  { num: '01', label: 'Academic Degree', title: 'B.Sc. Computer Science', sub: 'ESTAM University, Cotonou, Benin Republic · 2023–2026', ico: 'grad' },
  { num: '02', label: 'Primary Craft', title: 'Front-End Development', sub: 'HTML5 · CSS3 · JavaScript', ico: 'code' },
  { num: '03', label: 'Creative Skill', title: 'Graphic Design', sub: 'Digital Branding & Visual Clarity', ico: 'palette' },
  { num: '04', label: 'Work Experience', title: 'Brightlight Integrated Services', sub: 'Front Desk Officer · 2026', ico: 'briefcase' },
];

const PAGE_LINKS = [
  { num: '01', href: '/about', title: 'About & Credentials', desc: 'Biography, education timeline, work experience, hobbies, and downloadable CV.', action: 'Read Biography' },
  { num: '02', href: '/skills', title: 'Skills & Interactive Preview', desc: 'Full CV-verified technical, creative, and professional skill matrix with interactive layout tools.', action: 'Explore Skills' },
  { num: '03', href: '/works', title: 'Works Archive', desc: 'Front-end web development builds, plus a direct link to Sammie Digital Studio for graphic design.', action: 'View Works' },
  { num: '04', href: '/contact', title: 'Contact & Inquiries', desc: 'Direct email, phone, WhatsApp, and a validated inquiry form for opportunities.', action: 'Get in Touch' },
];

const GREETINGS = [
  'Hi! Welcome to my portfolio.',
  'Feel free to explore my skills & work.',
  'Looking for a front-end developer? Let’s talk!',
];

const DEFAULT_FACETS = [
  { id: 'f1', title: 'Front-End Developer', subtitle: 'HTML5 · CSS3 · JavaScript', ico: 'code' },
  { id: 'f2', title: 'B.Sc. Computer Science', subtitle: 'ESTAM University, Cotonou', ico: 'grad' },
  { id: 'f3', title: 'Graphic Designer', subtitle: 'Digital Branding & UI Clarity', ico: 'palette' },
  { id: 'f4', title: 'Problem Solver', subtitle: 'Communication & Teamwork', ico: 'lightbulb' },
];

function buildSlides(profile) {
  const seen = new Set();
  const valid = (profile.carouselPhotos || []).filter((p) => {
    if (!p || !p.url || !isSafeHttpUrl(p.url)) return false;
    const key = p.url.trim();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (valid.length > 0) {
    return valid.map((p, idx) => {
      const cleanTitle = isAutoFilename(p.title) ? '' : String(p.title || '').trim();
      return {
        id: p.id || `c-${idx}`,
        title: cleanTitle || profile.displayName,
        hasCustomTitle: Boolean(cleanTitle),
        subtitle: `Portrait ${String(idx + 1).padStart(2, '0')}`,
        url: p.url,
        altText: isAutoFilename(p.altText) ? `${profile.displayName} portrait ${idx + 1}` : (p.altText || `${profile.displayName} portrait ${idx + 1}`),
        focalPoint: p.focalPoint || '50% 20%',
      };
    });
  }
  if (profile.activePhotoUrl && isSafeHttpUrl(profile.activePhotoUrl)) {
    return [
      {
        id: 'active-primary',
        title: profile.displayName,
        hasCustomTitle: false,
        subtitle: 'Front-End Web Developer',
        url: profile.activePhotoUrl,
        altText: isAutoFilename(profile.activePhotoAlt) ? `${profile.displayName} portrait` : (profile.activePhotoAlt || `${profile.displayName} portrait`),
        focalPoint: profile.activePhotoFocus || '50% 20%',
      },
      ...DEFAULT_FACETS.slice(1, 3),
    ];
  }
  return DEFAULT_FACETS;
}

function renderHome(profile, cv) {
  const app = document.getElementById('app');
  const slides = buildSlides(profile);
  const firstName = (profile.displayName || 'Adeniran').split(' ')[0];

  const cvHeroBtn =
    cv && cv.allowDownload && cv.fileUrl
      ? `<a href="${esc(cv.fileUrl)}" target="_blank" rel="noopener noreferrer" download="${esc(cv.fileName || 'CV.pdf')}" id="hero-cv-btn" class="btn btn-surface">${icon('file', 16)} View Resume</a>`
      : '';

  app.innerHTML = `
    <section class="hero section-border">
      <div class="hero-glow" aria-hidden="true"></div>
      <div class="container hero-grid">
        <div>
          <p class="eyebrow">B.Sc. Computer Science · ESTAM University, Cotonou, Benin Republic</p>
          <h1 class="hero-title headline-sky">${esc(profile.displayName)}</h1>
          <p class="hero-sub">Front-End Web Developer · UI Implementation · Graphic Design</p>
          <p class="hero-intro">${esc(profile.introduction)}</p>
          <div class="hero-actions">
            <a href="/works" class="btn btn-primary">Explore Works ${icon('arrowRight', 16)}</a>
            ${cvHeroBtn}
            <a href="/contact" class="btn btn-ghost" data-track="contact_click:/home-hero-cta">${icon('mail', 16)} Contact Me</a>
          </div>
        </div>

        <div class="hero-portrait-col">
          <button type="button" id="greeting-bubble" class="greeting-bubble" aria-label="Cycle welcome message">
            ${esc(GREETINGS[0])}
          </button>

          <div class="carousel-wrap">
            <div class="carousel-stage" id="carousel-stage" role="region" aria-roledescription="carousel" aria-label="Portrait showcase" tabindex="0">
              <div class="carousel-shadow" aria-hidden="true"></div>
              ${slides
                .map(
                  (s, idx) => `
                  <button type="button" class="carousel-slide" data-slide-idx="${idx}" aria-label="${esc(s.title)}">
                    ${
                      s.url
                        ? `<img src="${esc(s.url)}" alt="${esc(s.altText)}" referrerPolicy="no-referrer" style="object-position:${esc(s.focalPoint || '50% 20%')};" />
                           ${
                             s.hasCustomTitle
                               ? `<div class="carousel-slide-overlay">
                                    <div class="carousel-slide-title">${esc(s.title)}</div>
                                    <div class="carousel-slide-sub">${esc(s.subtitle)}</div>
                                  </div>`
                               : ''
                           }`
                        : `<div class="carousel-facet">
                             <div class="carousel-facet-top"><span>0${idx + 1}</span><span>${esc(firstName)}</span></div>
                             <div class="carousel-facet-art">
                               <div class="carousel-facet-circle">${icon(s.ico || 'code', 30)}</div>
                               <div class="carousel-facet-shoulders"></div>
                             </div>
                             <div style="text-align:center;">
                               <div class="font-display" style="font-size:16px;font-weight:700;color:var(--ink);">${esc(s.title)}</div>
                               <div class="font-mono" style="font-size:11px;color:var(--ink-muted);margin-top:2px;">${esc(s.subtitle)}</div>
                             </div>
                           </div>`
                    }
                  </button>`,
                )
                .join('')}
              ${
                slides.length > 1
                  ? `<button type="button" class="carousel-nav-btn carousel-nav-prev" id="car-prev" aria-label="Previous portrait">${icon('chevronLeft', 20)}</button>
                     <button type="button" class="carousel-nav-btn carousel-nav-next" id="car-next" aria-label="Next portrait">${icon('chevronRight', 20)}</button>`
                  : ''
              }
            </div>

            <div class="carousel-meta">
              <p class="font-display" id="car-title" style="font-size:14px;font-weight:700;"></p>
              <p class="font-mono" id="car-sub" style="font-size:11px;color:var(--sky-bright);margin-top:2px;"></p>
              <div class="carousel-dots">
                ${slides.map((s, idx) => `<button type="button" class="carousel-dot" data-dot-idx="${idx}" aria-label="Select ${esc(s.title)}"></button>`).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div class="marquee" aria-hidden="true">
      <div class="marquee-track">
        ${[...MARQUEE_ITEMS, ...MARQUEE_ITEMS]
          .map((item) => `<span class="marquee-item"><span>${esc(item)}</span><span class="marquee-sep">/</span></span>`)
          .join('')}
      </div>
    </div>

    <section class="section">
      <div class="container">
        <div class="snapshot-grid">
          ${SNAPSHOT_ITEMS.map(
            (item) => `
            <div class="card stack-sm">
              <div class="flex-between">
                <span class="font-mono" style="font-size:12px;color:var(--sky);">${item.num}. ${esc(item.label)}</span>
                <span style="color:var(--sky-bright);">${icon(item.ico, 16)}</span>
              </div>
              <p class="font-display" style="font-size:16px;font-weight:700;">${esc(item.title)}</p>
              <p style="font-size:12px;color:var(--ink-muted);line-height:1.6;">${esc(item.sub)}</p>
            </div>`,
          ).join('')}
        </div>
      </div>
    </section>

    <section class="section" style="padding-top:16px;">
      <div class="container stack-lg">
        <div class="flex-between" style="padding-bottom:20px;border-bottom:1px solid rgba(56,189,248,0.12);">
          <div>
            <p class="eyebrow">Navigate Portfolio</p>
            <h2 class="font-display" style="font-size:clamp(1.75rem,3.5vw,2.5rem);font-weight:700;margin-top:6px;">Explore Each Section</h2>
          </div>
          <a href="/works" class="flex-row" style="font-size:14px;font-weight:600;color:var(--sky-bright);">
            ${icon('folder', 16)} Open Works Archive
          </a>
        </div>

        <div class="two-col">
          ${PAGE_LINKS.map(
            (item) => `
            <a href="${item.href}" class="card card-link">
              <div class="stack-sm">
                <div class="flex-between">
                  <span class="font-mono" style="font-size:12px;color:var(--sky);">${item.num}</span>
                  <span style="color:var(--ink-dim);">${icon('arrowRight', 16)}</span>
                </div>
                <h3 class="font-display" style="font-size:22px;font-weight:700;">${esc(item.title)}</h3>
                <p style="font-size:14px;color:var(--ink-muted);line-height:1.6;">${esc(item.desc)}</p>
              </div>
              <span style="font-size:12px;font-weight:600;color:var(--sky-bright);">${esc(item.action)} →</span>
            </a>`,
          ).join('')}
        </div>
      </div>
    </section>

    <section class="section" style="padding-top:16px;">
      <div class="container">
        <div class="cta-banner">
          <div class="stack-sm" style="max-width:600px;">
            <p class="eyebrow">Open for Front-End Developer Roles & Collaborations</p>
            <h2 class="font-display" style="font-size:clamp(1.6rem,3.5vw,2.4rem);font-weight:700;line-height:1.15;">
              Let's build clean, responsive websites together.
            </h2>
            <p style="font-size:15px;color:var(--ink-soft);line-height:1.65;">
              Reach out directly for junior front-end developer roles, internships, freelance websites, or design collaboration.
            </p>
          </div>
          <div class="flex-row">
            <a href="/contact" class="btn btn-primary" data-track="contact_click:/home-bottom-cta">Contact Me ${icon('arrowRight', 16)}</a>
            <a href="mailto:${esc(profile.email)}" class="btn btn-ghost" data-track="contact_click:/home-bottom-email">${esc(profile.email)}</a>
          </div>
        </div>
      </div>
    </section>
  `;

  // Greeting bubble cycle
  let gIdx = 0;
  document.getElementById('greeting-bubble')?.addEventListener('click', (e) => {
    gIdx = (gIdx + 1) % GREETINGS.length;
    e.currentTarget.textContent = GREETINGS[gIdx];
  });

  // Depth-stepped interactive carousel
  let activeIdx = 0;
  const stage = document.getElementById('carousel-stage');
  const slideEls = Array.from(stage.querySelectorAll('[data-slide-idx]'));
  const dotEls = Array.from(document.querySelectorAll('[data-dot-idx]'));
  const titleEl = document.getElementById('car-title');
  const subEl = document.getElementById('car-sub');

  function updateCarousel() {
    const total = slides.length;
    const stageW = stage.clientWidth || window.innerWidth || 360;
    const stepX = stageW < 480 ? Math.max(76, Math.round(stageW * 0.23)) : stageW < 768 ? 106 : 124;
    slideEls.forEach((el) => {
      const idx = Number(el.getAttribute('data-slide-idx'));
      let diff = idx - activeIdx;
      if (diff > total / 2) diff -= total;
      if (diff < -total / 2) diff += total;
      const abs = Math.abs(diff);
      const isActive = diff === 0;
      const tx = diff * stepX;
      const sc = isActive ? 1 : abs === 1 ? (stageW < 480 ? 0.78 : 0.8) : 0.62;
      const op = abs > 2 && total > 3 ? 0 : isActive ? 1 : abs === 1 ? (stageW < 480 ? 0.42 : 0.5) : 0.2;
      const z = isActive ? 30 : abs === 1 ? 20 : 10;
      el.classList.toggle('active', isActive);
      el.style.transform = `translateX(${tx}px) scale(${sc})`;
      el.style.opacity = String(op);
      el.style.zIndex = String(z);
      el.style.pointerEvents = op === 0 ? 'none' : 'auto';
    });
    dotEls.forEach((d) => d.classList.toggle('active', Number(d.getAttribute('data-dot-idx')) === activeIdx));
    const cur = slides[activeIdx];
    titleEl.textContent = cur.title;
    subEl.textContent = `${activeIdx + 1} / ${slides.length} · ${cur.subtitle}`;
  }
  window.addEventListener('resize', updateCarousel);

  const goPrev = () => { activeIdx = (activeIdx - 1 + slides.length) % slides.length; updateCarousel(); };
  const goNext = () => { activeIdx = (activeIdx + 1) % slides.length; updateCarousel(); };

  slideEls.forEach((el) => el.addEventListener('click', () => {
    activeIdx = Number(el.getAttribute('data-slide-idx'));
    updateCarousel();
  }));
  dotEls.forEach((d) => d.addEventListener('click', () => {
    activeIdx = Number(d.getAttribute('data-dot-idx'));
    updateCarousel();
  }));
  document.getElementById('car-prev')?.addEventListener('click', goPrev);
  document.getElementById('car-next')?.addEventListener('click', goNext);

  let startX = null;
  stage.addEventListener('pointerdown', (e) => { startX = e.clientX; });
  stage.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 40) dx < 0 ? goNext() : goPrev();
  });
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') goPrev();
    if (e.key === 'ArrowRight') goNext();
  });
  updateCarousel();

  // Analytics hooks
  document.getElementById('hero-cv-btn')?.addEventListener('click', () => trackEvent('cv_download', '/home-hero-cv'));
  app.querySelectorAll('[data-track]').forEach((el) => {
    el.addEventListener('click', () => {
      const [type, path] = (el.getAttribute('data-track') || '').split(':');
      if (type) trackEvent(type, path);
    });
  });
}

// Render immediately with verified defaults, then refresh live from Firestore
renderHeader('home', DEFAULT_PROFILE, DEFAULT_CV);
renderHome(DEFAULT_PROFILE, DEFAULT_CV);
renderFooter(DEFAULT_PROFILE, DEFAULT_CV);

Promise.all([fetchSiteProfile(), fetchPublicCv()]).then(([profile, cv]) => {
  renderHeader('home', profile, cv);
  renderHome(profile, cv);
  renderFooter(profile, cv);
});
trackEvent('page_view', '/');
