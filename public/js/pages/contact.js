// Contact page controller (pure JavaScript)
import { DEFAULT_CV, DEFAULT_PROFILE } from '../config.js';
import { renderFooter, renderHeader } from '../layout.js';
import { fetchPublicCv, fetchSiteProfile, submitContactMessage, trackEvent } from '../store.js';
import { esc, icon, isSafeHttpUrl } from '../utils.js';

function renderContact(profile) {
  const wa = (profile.whatsapp || '+22942502201').replace(/[^\d+]/g, '');
  const waHref = `https://wa.me/${wa.replace(/^\+/, '')}`;

  const app = document.getElementById('app');
  app.innerHTML = `
    <section class="page-hero">
      <div class="container">
        <p class="eyebrow">Direct Inquiries</p>
        <h1 class="page-title headline-sky">Let's Discuss a Role or Project</h1>
        <p class="page-lead">Reach out regarding junior front-end developer roles, freelance website development, or collaborative digital projects.</p>
      </div>
    </section>

    <section class="section">
      <div class="container contact-grid">
        <aside class="stack-md">
          <div class="card stack-md">
            <h2 style="font-size:20px;font-weight:700;">Direct Contact Channels</h2>
            <div class="stack-sm">
              <a href="mailto:${esc(profile.email)}" class="channel-link" data-ev="contact_click:/contact-email">
                <span style="color:var(--sky);">${icon('mail', 20)}</span>
                <div><p class="font-mono" style="font-size:11px;color:var(--ink-muted);">Email</p><p style="font-weight:600;word-break:break-all;">${esc(profile.email)}</p></div>
              </a>
              <a href="tel:${esc(profile.phone)}" class="channel-link" data-ev="contact_click:/contact-phone">
                <span style="color:var(--sky);">${icon('phone', 20)}</span>
                <div><p class="font-mono" style="font-size:11px;color:var(--ink-muted);">Phone Call</p><p style="font-weight:600;">${esc(profile.phone)}</p></div>
              </a>
              <a href="${esc(waHref)}" target="_blank" rel="noopener noreferrer" class="channel-link" data-ev="contact_click:/contact-whatsapp">
                <span style="color:var(--sky);">${icon('whatsapp', 20)}</span>
                <div><p class="font-mono" style="font-size:11px;color:var(--ink-muted);">WhatsApp</p><p style="font-weight:600;">${esc(profile.whatsapp || '+22942502201')}</p></div>
              </a>
              <div class="channel-link">
                <span style="color:var(--sky);">${icon('pin', 20)}</span>
                <div><p class="font-mono" style="font-size:11px;color:var(--ink-muted);">Location</p><p style="font-weight:600;">${esc(profile.location)}</p></div>
              </div>
            </div>
          </div>

          <div class="card stack-sm" style="background:rgba(15,37,68,0.85);">
            <h2 style="font-size:18px;font-weight:700;">Professional Profiles</h2>
            <div class="flex-between" style="padding:10px 0;border-bottom:1px solid rgba(56,189,248,0.12);font-size:14px;">
              <span>GitHub</span>
              ${
                profile.githubUrl && isSafeHttpUrl(profile.githubUrl)
                  ? `<a href="${esc(profile.githubUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--sky-bright);font-weight:600;font-size:12px;">Open Profile</a>`
                  : `<span class="font-mono" style="font-size:12px;color:var(--ink-muted);">Not yet linked</span>`
              }
            </div>
            <div class="flex-between" style="padding:10px 0;font-size:14px;">
              <span>LinkedIn</span>
              ${
                profile.linkedinUrl && isSafeHttpUrl(profile.linkedinUrl)
                  ? `<a href="${esc(profile.linkedinUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--sky-bright);font-weight:600;font-size:12px;">Open Profile</a>`
                  : `<span class="font-mono" style="font-size:12px;color:var(--ink-muted);">Not yet linked</span>`
              }
            </div>
          </div>
        </aside>

        <div class="card stack-md" style="padding:28px;">
          <div>
            <h2 style="font-size:24px;font-weight:700;">Send a Direct Message</h2>
            <p style="font-size:14px;color:var(--ink-muted);margin-top:4px;">All inquiries are saved directly to my private inbox for prompt follow-up.</p>
          </div>
          <div id="contact-status" class="hidden"></div>
          <form id="contact-form" class="stack-md" novalidate>
            <input type="text" name="_gotcha" class="hidden" tabindex="-1" autocomplete="off" aria-hidden="true" />
            <div class="grid-2">
              <div>
                <label class="field-label" for="c-name">Your Name *</label>
                <input id="c-name" name="name" type="text" required maxlength="100" placeholder="Full name or recruiter name" class="input" />
              </div>
              <div>
                <label class="field-label" for="c-email">Email Address *</label>
                <input id="c-email" name="email" type="email" required maxlength="140" placeholder="you@company.com" class="input" />
              </div>
            </div>
            <div>
              <label class="field-label" for="c-subject">Subject *</label>
              <input id="c-subject" name="subject" type="text" required maxlength="160" placeholder="Role inquiry, front-end project, or collaboration" class="input" />
            </div>
            <div>
              <div class="flex-between" style="margin-bottom:6px;">
                <label class="field-label" for="c-msg" style="margin:0;">Message *</label>
                <span id="c-count" class="font-mono" style="font-size:11px;color:var(--ink-dim);">0/3000</span>
              </div>
              <textarea id="c-msg" name="message" rows="5" required maxlength="3000" placeholder="Share details about the opportunity, timeline, or how I can help." class="textarea"></textarea>
            </div>
            <div>
              <button type="submit" id="c-submit" class="btn btn-primary">${icon('send', 16)} Send Message</button>
            </div>
          </form>
        </div>
      </div>
    </section>
  `;

  app.querySelectorAll('[data-ev]').forEach((el) =>
    el.addEventListener('click', () => {
      const [type, path] = (el.getAttribute('data-ev') || '').split(':');
      trackEvent(type, path);
    }),
  );

  const msgEl = document.getElementById('c-msg');
  const countEl = document.getElementById('c-count');
  msgEl?.addEventListener('input', () => { countEl.textContent = `${msgEl.value.length}/3000`; });

  const form = document.getElementById('contact-form');
  const statusEl = document.getElementById('contact-status');
  const submitBtn = document.getElementById('c-submit');

  const showStatus = (type, text) => {
    statusEl.className = `notice ${type === 'error' ? 'error' : ''}`;
    statusEl.innerHTML = `<span class="flex-row" style="gap:8px;">${type === 'success' ? icon('check', 18) : ''}${esc(text)}</span>`;
  };

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const name = String(fd.get('name') || '').trim();
    const email = String(fd.get('email') || '').trim();
    const subject = String(fd.get('subject') || '').trim();
    const message = String(fd.get('message') || '').trim();
    const _gotcha = String(fd.get('_gotcha') || '');

    if (name.length < 2) return showStatus('error', 'Please enter your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showStatus('error', 'Please enter a valid email address.');
    if (subject.length < 2) return showStatus('error', 'Please add a short subject line.');
    if (message.length < 5) return showStatus('error', 'Please write a short message detailing your inquiry.');

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending Message...';
    try {
      await submitContactMessage({ name, email, subject, message, _gotcha });
      trackEvent('contact_submit', '/contact');
      showStatus('success', 'Your message has been delivered securely. Thank you for reaching out — I will respond shortly.');
      form.reset();
      countEl.textContent = '0/3000';
    } catch (err) {
      showStatus('error', err.message || 'Unable to send your message right now.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `${icon('send', 16)} Send Message`;
    }
  });
}

renderHeader('contact', DEFAULT_PROFILE, DEFAULT_CV);
renderContact(DEFAULT_PROFILE);
renderFooter(DEFAULT_PROFILE, DEFAULT_CV);

Promise.all([fetchSiteProfile(), fetchPublicCv()]).then(([p, cv]) => {
  renderHeader('contact', p, cv);
  renderContact(p);
  renderFooter(p, cv);
});
trackEvent('page_view', '/contact');
