// Skills & Interactive Craft Workbench controller (pure JavaScript)
import { DEFAULT_CV, DEFAULT_PROFILE, DEFAULT_SKILLS } from '../config.js';
import { renderFooter, renderHeader } from '../layout.js';
import { fetchPublicCv, fetchSiteProfile, fetchSkills, trackEvent } from '../store.js';
import { esc, icon } from '../utils.js';

const CRAFT_TABS = [
  { key: 'html', idx: '01', label: 'HTML5 & Semantic Structure', sub: 'Document landmarks, accessibility & clean outlines', ico: 'code' },
  { key: 'css', idx: '02', label: 'CSS3 & Responsive Layouts', sub: 'Adaptive grid systems across phone, tablet & desktop', ico: 'folder' },
  { key: 'js', idx: '03', label: 'JavaScript Interactivity', sub: 'State-driven components, validation & DOM logic', ico: 'lightbulb' },
  { key: 'design', idx: '04', label: 'Graphic Design & Branding', sub: 'Typography scale, colour balance & visual identity', ico: 'palette' },
  { key: 'communication', idx: '05', label: 'Requirement & Client Clarity', sub: 'Practical front-desk & project coordination discipline', ico: 'whatsapp' },
];

const GROUPS = [
  { title: 'Technical Skills', sub: 'Core front-end web foundations from CV', cat: 'Primary Technical' },
  { title: 'Creative Skills', sub: 'Complementary visual & brand capabilities', cat: 'Complementary Creative' },
  { title: 'Professional Skills', sub: 'Workplace & collaboration strengths', cat: 'Professional' },
];

let activeCraft = 'css';
let gridCols = 3;
let landmark = 'main';
let accordionIdx = 0;

function renderWorkbenchCanvas(skills) {
  const designSkills = skills.filter((s) => s.category === 'Complementary Creative');
  const techSkills = skills.filter((s) => s.category === 'Primary Technical');

  let inner = '';
  if (activeCraft === 'html') {
    inner = `
      <div class="stack-md">
        <div>
          <p class="eyebrow">Interactive Semantic Inspector</p>
          <h3 style="font-size:24px;font-weight:700;margin-top:4px;">Accessible HTML5 Document Tree</h3>
          <p style="font-size:14px;color:var(--ink-muted);margin-top:6px;">Select a document landmark to inspect how semantic markup guides navigation and screen readers.</p>
        </div>
        <div class="flex-row">
          ${['header', 'main', 'footer']
            .map((lm) => `<button type="button" class="chip ${landmark === lm ? 'active' : ''}" data-landmark="${lm}">&lt;${lm}&gt;</button>`)
            .join('')}
        </div>
        <div class="card font-mono stack-sm" style="background:var(--navy-void);font-size:12px;">
          <div style="color:${landmark === 'header' ? 'var(--sky-bright)' : 'var(--ink-dim)'};">&lt;header&gt; AS Monogram · Wordmark · Single-line &lt;nav&gt; · Action &lt;/header&gt;</div>
          <div style="color:${landmark === 'main' ? 'var(--sky-bright)' : 'var(--ink-dim)'};">&lt;main&gt; Hierarchical &lt;h1&gt;–&lt;h3&gt; Headings · Focus-Visible Controls &lt;/main&gt;</div>
          <div style="color:${landmark === 'footer' ? 'var(--sky-bright)' : 'var(--ink-dim)'};">&lt;footer&gt; Direct Contact Anchors · Navigation · Copyright &lt;/footer&gt;</div>
        </div>
      </div>`;
  } else if (activeCraft === 'css') {
    inner = `
      <div class="stack-md">
        <div>
          <p class="eyebrow">Live Grid Reflow Simulator</p>
          <h3 style="font-size:24px;font-weight:700;margin-top:4px;">Responsive Multi-Viewport Layouts</h3>
          <p style="font-size:14px;color:var(--ink-muted);margin-top:6px;">Switch column count to preview how CSS Grid adapts smoothly from desktop down to mobile.</p>
        </div>
        <div class="flex-row">
          ${[
            { c: 3, label: 'Desktop (3 Columns)' },
            { c: 2, label: 'Tablet (2 Columns)' },
            { c: 1, label: 'Mobile (1 Column)' },
          ]
            .map((o) => `<button type="button" class="chip ${gridCols === o.c ? 'active' : ''}" data-cols="${o.c}">${o.label}</button>`)
            .join('')}
        </div>
        <div class="wb-sim-grid" style="display:grid;grid-template-columns:repeat(${gridCols},1fr);gap:12px;background:var(--navy-void);border:1px solid var(--sky-line);border-radius:12px;padding:16px;">
          ${['Semantic Header', 'Fluid Card Track', 'Readable Measure']
            .map(
              (cell, i) => `
              <div class="wb-sim-cell" style="background:var(--navy-surface);border:1px solid var(--sky-line);border-radius:10px;padding:14px;">
                <span class="font-mono" style="font-size:11px;color:var(--sky);">0${i + 1}</span>
                <p style="font-size:13px;font-weight:600;margin-top:4px;">${cell}</p>
              </div>`,
            )
            .join('')}
        </div>
      </div>`;
  } else if (activeCraft === 'js') {
    const items = [
      { q: 'Project Filtering & Search State', a: 'Instant category & technology filtering computed cleanly in memory with zero layout shift.' },
      { q: 'Form Validation & Guardrails', a: 'Accessible inline error messaging, character counters, and anti-spam checks prior to submit.' },
      { q: 'Media Lightbox & Keyboard Support', a: 'Full-screen image previews supporting Escape key dismissal and left/right keyboard stepping.' },
    ];
    inner = `
      <div class="stack-md">
        <div>
          <p class="eyebrow">Interactive State Demonstration</p>
          <h3 style="font-size:24px;font-weight:700;margin-top:4px;">Clean Client-Side Logic</h3>
          <p style="font-size:14px;color:var(--ink-muted);margin-top:6px;">Predictable vanilla JavaScript transitions keep forms, filters, and interactive views responsive.</p>
        </div>
        <div class="stack-sm">
          ${items
            .map(
              (it, i) => `
              <div style="background:var(--navy-void);border:1px solid var(--sky-line);border-radius:12px;overflow:hidden;">
                <button type="button" data-acc="${i}" style="width:100%;padding:13px 16px;background:transparent;border:0;color:var(--ink);display:flex;justify-content:space-between;align-items:center;font-size:14px;font-weight:600;cursor:pointer;text-align:left;">
                  <span>${esc(it.q)}</span>
                  <span class="font-mono" style="color:var(--sky);">${accordionIdx === i ? '−' : '+'}</span>
                </button>
                ${accordionIdx === i ? `<div style="padding:0 16px 14px;font-size:13px;color:var(--ink-muted);">${esc(it.a)}</div>` : ''}
              </div>`,
            )
            .join('')}
        </div>
      </div>`;
  } else if (activeCraft === 'design') {
    inner = `
      <div class="stack-md">
        <div>
          <p class="eyebrow">Complementary Visual Craft</p>
          <h3 style="font-size:24px;font-weight:700;margin-top:4px;">Graphic Design & Digital Branding</h3>
          <p style="font-size:14px;color:var(--ink-muted);margin-top:6px;">Visual hierarchy, contrast, and typographic rhythm support cohesive web interfaces.</p>
        </div>
        <div class="grid-2">
          ${designSkills
            .map(
              (ds) => `
              <div style="background:var(--navy-void);border:1px solid var(--sky-line);border-radius:12px;padding:16px;">
                <p style="font-size:14px;font-weight:600;">${esc(ds.name)}</p>
                <p style="font-size:12px;color:var(--ink-muted);margin-top:4px;">${esc(ds.description)}</p>
              </div>`,
            )
            .join('')}
        </div>
        <div class="wb-swatch-row" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
          <div style="padding:12px;border-radius:10px;background:#071426;border:1px solid rgba(56,189,248,0.28);font-size:11px;" class="font-mono"><strong>Deep Navy</strong><br/>#071426</div>
          <div style="padding:12px;border-radius:10px;background:#38BDF8;color:#071426;font-size:11px;" class="font-mono"><strong>Sky Accent</strong><br/>#38BDF8</div>
          <div style="padding:12px;border-radius:10px;background:#818CF8;color:#071426;font-size:11px;" class="font-mono"><strong>Orbit Indigo</strong><br/>#818CF8</div>
        </div>
      </div>`;
  } else {
    const steps = [
      { s: '01. Inquiry Clarity', d: 'Listen carefully to user goals and translate needs into clear technical steps.' },
      { s: '02. Structured Build', d: 'Write maintainable HTML, CSS, and JavaScript tailored to project scope.' },
      { s: '03. Cross-Device QA', d: 'Test navigation, touch targets, and readability across mobile and desktop.' },
      { s: '04. Ongoing Care', d: 'Provide responsive maintenance, timely updates, and dependable communication.' },
    ];
    inner = `
      <div class="stack-md">
        <div>
          <p class="eyebrow">Working With Teams & Clients</p>
          <h3 style="font-size:24px;font-weight:700;margin-top:4px;">Structured Communication & Reliability</h3>
          <p style="font-size:14px;color:var(--ink-muted);margin-top:6px;">Grounded by experience as a Front Desk Officer at Brightlight Integrated Services alongside freelance builds.</p>
        </div>
        <div class="grid-2">
          ${steps
            .map(
              (st) => `
              <div style="background:var(--navy-void);border:1px solid var(--sky-line);border-radius:12px;padding:16px;">
                <p class="font-mono" style="font-size:12px;color:var(--sky);">${esc(st.s)}</p>
                <p style="font-size:12px;color:var(--ink-muted);margin-top:6px;line-height:1.55;">${esc(st.d)}</p>
              </div>`,
            )
            .join('')}
        </div>
      </div>`;
  }

  return `${inner}
    <div class="flex-between wb-stack-footer" style="padding-top:16px;border-top:1px solid var(--sky-line);font-size:12px;">
      <span class="font-mono" style="color:var(--ink-muted);">Verified Technical Stack</span>
      <span class="font-mono wrap-anywhere" style="color:var(--ink-soft);">${esc(techSkills.slice(0, 5).map((s) => s.name).join(' · '))}</span>
    </div>`;
}

function renderSkills(skills) {
  const app = document.getElementById('app');
  app.innerHTML = `
    <section class="page-hero">
      <div class="container">
        <p class="eyebrow">Skills & Capabilities</p>
        <h1 class="page-title headline-sky">Technical, Creative & Professional Craft</h1>
        <p class="page-lead">Every skill listed here reflects verified hands-on experience in HTML5, CSS3, JavaScript, responsive web design, graphic design, and client communication.</p>
      </div>
    </section>

    <section class="section">
      <div class="container stack-lg">
        <div class="three-col">
          ${GROUPS.map((g) => {
            const items = skills.filter((s) => s.category === g.cat);
            return `
              <div class="card stack-md">
                <div style="padding-bottom:12px;border-bottom:1px solid rgba(56,189,248,0.14);">
                  <h2 style="font-size:20px;font-weight:700;">${esc(g.title)}</h2>
                  <p style="font-size:12px;color:var(--ink-muted);margin-top:4px;">${esc(g.sub)}</p>
                </div>
                <ul style="list-style:none;" class="stack-md">
                  ${items
                    .map(
                      (s) => `<li>
                        <p style="font-size:14px;font-weight:600;color:var(--sky-bright);">${esc(s.name)}</p>
                        <p style="font-size:12px;color:var(--ink-muted);margin-top:2px;line-height:1.55;">${esc(s.description)}</p>
                      </li>`,
                    )
                    .join('')}
                </ul>
              </div>`;
          }).join('')}
        </div>

        <div class="stack-md" style="padding-top:28px;">
          <div>
            <p class="eyebrow">Interactive Preview</p>
            <h2 style="font-size:clamp(1.6rem,3.5vw,2.3rem);font-weight:700;margin-top:6px;">Explore Structure, Layout & Design</h2>
            <p style="font-size:15px;color:var(--ink-muted);margin-top:6px;max-width:620px;">Test semantic HTML5 landmarks, responsive CSS3 grid layouts, JavaScript interactions, graphic design balance, and communication workflow below.</p>
          </div>
          <div class="workbench-grid">
            <div class="stack-sm">
              ${CRAFT_TABS.map(
                (t) => `
                <button type="button" class="wb-tab ${activeCraft === t.key ? 'active' : ''}" data-craft="${t.key}">
                  <span class="font-mono" style="font-size:12px;color:${activeCraft === t.key ? 'var(--sky)' : 'var(--ink-dim)'};">${t.idx}</span>
                  <div>
                    <div class="flex-row" style="gap:8px;font-family:var(--font-display);font-weight:700;font-size:15px;">
                      <span style="color:var(--sky);">${icon(t.ico, 16)}</span> ${esc(t.label)}
                    </div>
                    <p style="font-size:12px;color:var(--ink-muted);margin-top:4px;">${esc(t.sub)}</p>
                  </div>
                </button>`,
              ).join('')}
            </div>
            <div class="card stack-lg" id="wb-canvas">${renderWorkbenchCanvas(skills)}</div>
          </div>
        </div>

        <div class="cta-banner" style="padding:32px;">
          <div>
            <p class="eyebrow">Next Page</p>
            <h2 style="font-size:24px;font-weight:700;margin-top:4px;">View Published Works & Case Studies</h2>
          </div>
          <a href="/works" class="btn btn-primary btn-sm">Go to Works ${icon('arrowRight', 15)}</a>
        </div>
      </div>
    </section>
  `;

  const bindCanvasEvents = () => {
    const canvas = document.getElementById('wb-canvas');
    canvas?.querySelectorAll('[data-landmark]').forEach((b) =>
      b.addEventListener('click', () => {
        landmark = b.getAttribute('data-landmark');
        canvas.innerHTML = renderWorkbenchCanvas(skills);
        bindCanvasEvents();
      }),
    );
    canvas?.querySelectorAll('[data-cols]').forEach((b) =>
      b.addEventListener('click', () => {
        gridCols = Number(b.getAttribute('data-cols'));
        canvas.innerHTML = renderWorkbenchCanvas(skills);
        bindCanvasEvents();
      }),
    );
    canvas?.querySelectorAll('[data-acc]').forEach((b) =>
      b.addEventListener('click', () => {
        accordionIdx = Number(b.getAttribute('data-acc'));
        canvas.innerHTML = renderWorkbenchCanvas(skills);
        bindCanvasEvents();
      }),
    );
  };

  app.querySelectorAll('[data-craft]').forEach((b) =>
    b.addEventListener('click', () => {
      activeCraft = b.getAttribute('data-craft');
      renderSkills(skills);
    }),
  );
  bindCanvasEvents();
}

renderHeader('skills', DEFAULT_PROFILE, DEFAULT_CV);
renderSkills(DEFAULT_SKILLS);
renderFooter(DEFAULT_PROFILE, DEFAULT_CV);

Promise.all([fetchSiteProfile(), fetchSkills(), fetchPublicCv()]).then(([p, sk, cv]) => {
  renderHeader('skills', p, cv);
  renderSkills(sk);
  renderFooter(p, cv);
});
trackEvent('page_view', '/skills');
