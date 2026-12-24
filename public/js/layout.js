// Shared Header Navbar, Mobile Drawer & Footer (pure HTML/JS)
import { esc, icon, normalizeExternalUrl } from './utils.js';
import { trackEvent } from './store.js';

const NAV_ITEMS = [
  { num: '01', href: '/', key: 'home', label: 'Home' },
  { num: '02', href: '/about', key: 'about', label: 'About' },
  { num: '03', href: '/skills', key: 'skills', label: 'Skills' },
  { num: '04', href: '/works', key: 'works', label: 'Works' },
  { num: '05', href: '/contact', key: 'contact', label: 'Contact' },
];

export function renderHeader(activeKey, profile, cv) {
  const headerMount = document.getElementById('site-header');
  if (!headerMount) return;

  const desktopLinks = NAV_ITEMS.map(
    (item) =>
      `<a href="${item.href}" class="nav-link ${activeKey === item.key ? 'active' : ''}">${item.label}</a>`,
  ).join('');

  const mobileLinks = NAV_ITEMS.map(
    (item) => `
      <a href="${item.href}" class="mobile-nav-item ${activeKey === item.key ? 'active' : ''}">
        <span><span class="idx">${item.num}</span><span class="lbl">${item.label}</span></span>
        <span style="color:var(--sky);">${icon('arrowRight', 20)}</span>
      </a>`,
  ).join('');

  const cvLink =
    cv && cv.allowDownload && cv.fileUrl
      ? `<a href="${esc(cv.fileUrl)}" target="_blank" rel="noopener noreferrer" download="${esc(cv.fileName || 'CV.pdf')}" class="btn btn-surface w-full" data-cv-track="/mobile-menu-cv">${icon('download', 16)} View / Download CV</a>`
      : '';

  headerMount.innerHTML = `
    <header class="site-header">
      <div class="container header-inner">
        <a href="/" class="brand">
          <span class="brand-mark">AS</span>
          <span class="brand-text">${esc(profile.displayName || 'Adeniran Samuel')}</span>
        </a>
        <nav class="nav-desktop" aria-label="Primary Navigation">${desktopLinks}</nav>
        <div class="header-actions">
          <a href="/contact" class="btn btn-primary btn-sm header-cta">Contact Me</a>
          <button type="button" id="mobile-menu-btn" class="menu-toggle" aria-expanded="false" aria-label="Open menu">
            ${icon('menu', 22)}
          </button>
        </div>
      </div>
    </header>
    <div id="mobile-drawer" class="mobile-drawer blueprint-grid hidden" role="dialog" aria-modal="true" aria-label="Mobile Navigation">
      <nav class="mobile-nav-list">${mobileLinks}</nav>
      <div class="stack-sm" style="padding-top:24px;">
        ${cvLink}
        <p class="font-mono" style="font-size:12px;color:var(--ink-muted);text-align:center;">
          ${esc(profile.email)} · ${esc(profile.location)}
        </p>
      </div>
    </div>
  `;

  const btn = document.getElementById('mobile-menu-btn');
  const drawer = document.getElementById('mobile-drawer');
  let open = false;
  const setOpen = (next) => {
    open = next;
    drawer.classList.toggle('hidden', !open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    btn.innerHTML = open ? icon('x', 22) : icon('menu', 22);
    document.body.style.overflow = open ? 'hidden' : '';
  };

  btn?.addEventListener('click', () => setOpen(!open));
  drawer?.addEventListener('click', (e) => {
    if (e.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) setOpen(false);
  });
  drawer?.querySelectorAll('[data-cv-track]').forEach((el) => {
    el.addEventListener('click', () => trackEvent('cv_download', el.getAttribute('data-cv-track')));
  });
}

export function renderFooter(profile, cv) {
  const footerMount = document.getElementById('site-footer');
  if (!footerMount) return;

  const year = new Date().getFullYear();
  const studioUrl = normalizeExternalUrl(profile.studioUrl);
  const studioHost = studioUrl ? studioUrl.replace(/^https?:\/\//i, '').replace(/\/$/, '') : '';

  footerMount.innerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div class="stack-md">
            <div class="flex-row">
              <span class="brand-mark" style="width:32px;height:32px;">AS</span>
              <h2 style="font-size:20px;font-weight:700;">${esc(profile.fullName)}</h2>
            </div>
            <p style="font-size:14px;color:var(--ink-muted);max-width:440px;line-height:1.65;">
              ${esc(profile.headline)}. Focused on responsive front-end web development, user interface implementation, and graphic design.
            </p>
            ${
              profile.sammieStudioNote
                ? `<p style="font-size:12px;color:var(--ink-dim);max-width:440px;">${esc(profile.sammieStudioNote)}</p>`
                : ''
            }
          </div>

          <div class="stack-sm">
            <h3 class="font-mono" style="font-size:12px;color:var(--sky);">Navigation</h3>
            <ul class="footer-list">
              ${NAV_ITEMS.map((i) => `<li><a href="${i.href}">${i.label}</a></li>`).join('')}
            </ul>
          </div>

          <div class="stack-sm">
            <h3 class="font-mono" style="font-size:12px;color:var(--sky);">Contact & CV</h3>
            <ul class="footer-list">
              <li><a href="mailto:${esc(profile.email)}" data-ev="contact_click:/footer-email">${esc(profile.email)}</a></li>
              <li><a href="tel:${esc(profile.phone)}" data-ev="contact_click:/footer-phone">${esc(profile.phone)}</a></li>
              <li style="color:var(--ink-dim);">${esc(profile.location)}</li>
              ${
                studioUrl
                  ? `<li><a href="${esc(studioUrl)}" target="_blank" rel="noopener noreferrer" data-ev="project_link_click:/footer-studio-link">Design Studio: ${esc(studioHost)}</a></li>`
                  : ''
              }
              ${
                cv && cv.allowDownload && cv.fileUrl
                  ? `<li style="padding-top:4px;"><a href="${esc(cv.fileUrl)}" target="_blank" rel="noopener noreferrer" download="${esc(cv.fileName || 'CV.pdf')}" data-ev="cv_download:/footer-cv" style="font-weight:600;color:var(--sky-bright);text-decoration:underline;text-underline-offset:4px;text-decoration-color:var(--sky);">Download CV (PDF)</a></li>`
                  : ''
              }
            </ul>
          </div>
        </div>

        <div class="footer-bottom">
          <p><a href="/admin" aria-label="Copyright">&copy; ${year} ${esc(profile.fullName)}. All rights reserved.</a></p>
        </div>
      </div>
    </footer>
  `;

  footerMount.querySelectorAll('[data-ev]').forEach((el) => {
    el.addEventListener('click', () => {
      const [type, path] = (el.getAttribute('data-ev') || '').split(':');
      if (type) trackEvent(type, path);
    });
  });
}
