import React, { useState } from 'react';
import { Code2, LayoutGrid, MessageSquareText, Palette, Sliders } from 'lucide-react';
import type { SkillItem } from '../types/portfolio';

interface CraftWorkbenchProps {
  skills: SkillItem[];
}

type CraftKey = 'html' | 'css' | 'js' | 'design' | 'communication';

const CRAFT_TABS: {
  key: CraftKey;
  index: string;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    key: 'html',
    index: '01',
    label: 'HTML5 & Semantic Structure',
    subtitle: 'Document landmarks, accessibility & clean outlines',
    icon: Code2,
  },
  {
    key: 'css',
    index: '02',
    label: 'CSS3 & Responsive Layouts',
    subtitle: 'Adaptive grid systems across phone, tablet & desktop',
    icon: LayoutGrid,
  },
  {
    key: 'js',
    index: '03',
    label: 'JavaScript Interactivity',
    subtitle: 'State-driven components, validation & DOM logic',
    icon: Sliders,
  },
  {
    key: 'design',
    index: '04',
    label: 'Graphic Design & Branding',
    subtitle: 'Typography scale, colour balance & visual identity',
    icon: Palette,
  },
  {
    key: 'communication',
    index: '05',
    label: 'Requirement & Client Clarity',
    subtitle: 'Practical front-desk & project coordination discipline',
    icon: MessageSquareText,
  },
];

export function CraftWorkbench({ skills }: CraftWorkbenchProps) {
  const [activeCraft, setActiveCraft] = useState<CraftKey>('css');
  const [gridCols, setGridCols] = useState<1 | 2 | 3>(3);
  const [selectedLandmark, setSelectedLandmark] = useState<'header' | 'main' | 'footer'>('main');
  const [jsAccordionOpen, setJsAccordionOpen] = useState<number>(0);

  const designSkills = skills.filter((s) => s.category === 'Complementary Creative');
  const techSkills = skills.filter((s) => s.category === 'Primary Technical');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
      {/* Left: Tactile Discipline Selector Rail */}
      <div className="lg:col-span-5 flex flex-col justify-between gap-2.5">
        {CRAFT_TABS.map((tab) => {
          const active = activeCraft === tab.key;
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveCraft(tab.key)}
              className={`w-full text-left p-4 sm:p-5 rounded-xl border transition-all flex items-start gap-4 ${
                active
                  ? 'bg-[#0F2544] text-[#F0F6FC] border-[#38BDF8]/60 shadow-lg shadow-[#071426]/40'
                  : 'bg-[#0A1B33]/70 text-[#CBD5E1] border-[#38BDF8]/12 hover:border-[#38BDF8]/35 hover:text-[#F0F6FC]'
              }`}
            >
              <span
                className={`font-mono-tabular text-xs font-semibold pt-0.5 ${
                  active ? 'text-[#38BDF8]' : 'text-[#64748B]'
                }`}
              >
                {tab.index}
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#38BDF8]' : 'text-[#7DD3FC]/70'}`} />
                  <span className="font-display font-bold text-base">{tab.label}</span>
                </div>
                <p className={`text-xs leading-relaxed ${active ? 'text-[#CBD5E1]' : 'text-[#94A3B8]'}`}>
                  {tab.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Right: Interactive Live Blueprint Canvas */}
      <div className="lg:col-span-7 bg-[#0A1B33]/90 text-[#F0F6FC] rounded-2xl border border-[#38BDF8]/20 p-6 sm:p-8 flex flex-col justify-between gap-6">
        {activeCraft === 'html' && (
          <div className="space-y-6">
            <div className="space-y-1">
              <p className="text-xs font-mono-tabular text-[#38BDF8]">Interactive Semantic Inspector</p>
              <h3 className="font-display text-2xl font-bold">Accessible HTML5 Document Tree</h3>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                Select a document landmark to inspect how semantic markup guides keyboard navigation and assistive readers cleanly.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {(['header', 'main', 'footer'] as const).map((lm) => (
                <button
                  key={lm}
                  type="button"
                  onClick={() => setSelectedLandmark(lm)}
                  className={`px-3.5 py-1.5 text-xs font-mono-tabular rounded-lg transition-colors ${
                    selectedLandmark === lm
                      ? 'bg-[#38BDF8] text-[#071426] font-semibold'
                      : 'bg-[#0F2544] text-[#CBD5E1] border border-[#38BDF8]/15 hover:text-white'
                  }`}
                >
                  &lt;{lm}&gt;
                </button>
              ))}
            </div>

            <div className="bg-[#071426] border border-[#38BDF8]/15 rounded-xl p-5 space-y-3 font-mono-tabular text-xs">
              <div className={selectedLandmark === 'header' ? 'text-[#7DD3FC]' : 'text-[#64748B]'}>
                &lt;header&gt; AS Monogram · Brand Wordmark · Single-line &lt;nav&gt; · Action &lt;/header&gt;
              </div>
              <div className={selectedLandmark === 'main' ? 'text-[#7DD3FC]' : 'text-[#64748B]'}>
                &lt;main&gt; Hierarchical &lt;h1&gt;–&lt;h3&gt; Headings · Focus-Visible Controls &lt;/main&gt;
              </div>
              <div className={selectedLandmark === 'footer' ? 'text-[#7DD3FC]' : 'text-[#64748B]'}>
                &lt;footer&gt; Direct Contact Anchors · Navigation · Copyright &lt;/footer&gt;
              </div>
            </div>
          </div>
        )}

        {activeCraft === 'css' && (
          <div className="space-y-6">
            <div className="space-y-1">
              <p className="text-xs font-mono-tabular text-[#38BDF8]">Live Grid Reflow Simulator</p>
              <h3 className="font-display text-2xl font-bold">Responsive Multi-Viewport Layouts</h3>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                Switch column density to preview how my CSS3 Grid layouts adapt gracefully from wide desktops down to compact mobile screens without horizontal overflow.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { cols: 3 as const, label: 'Desktop (3 Columns)' },
                { cols: 2 as const, label: 'Tablet (2 Columns)' },
                { cols: 1 as const, label: 'Mobile (1 Column)' },
              ].map((opt) => (
                <button
                  key={opt.cols}
                  type="button"
                  onClick={() => setGridCols(opt.cols)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                    gridCols === opt.cols
                      ? 'bg-[#38BDF8] text-[#071426]'
                      : 'bg-[#0F2544] text-[#CBD5E1] border border-[#38BDF8]/15 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div
              className={`grid gap-3 bg-[#071426] border border-[#38BDF8]/15 rounded-xl p-4 transition-all ${
                gridCols === 3 ? 'grid-cols-3' : gridCols === 2 ? 'grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {['Semantic Header', 'Fluid Card Track', 'Readable Measure'].map((cell, i) => (
                <div key={cell} className="bg-[#0F2544] border border-[#38BDF8]/15 rounded-lg p-3.5 space-y-1">
                  <span className="text-[11px] font-mono-tabular text-[#38BDF8]">0{i + 1}</span>
                  <p className="text-xs font-semibold text-[#F0F6FC]">{cell}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeCraft === 'js' && (
          <div className="space-y-6">
            <div className="space-y-1">
              <p className="text-xs font-mono-tabular text-[#38BDF8]">Interactive State Demonstration</p>
              <h3 className="font-display text-2xl font-bold">Clean Client-Side Logic</h3>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                Predictable JavaScript state transitions make forms, filter tabs, and interactive panels feel immediate and dependable.
              </p>
            </div>

            <div className="space-y-2.5">
              {[
                {
                  q: 'Project Filtering & Search State',
                  a: 'Instant category & technology filtering computed cleanly in memory with zero layout shift.',
                },
                {
                  q: 'Form Validation & Guardrails',
                  a: 'Accessible inline error messaging, character counters, and anti-spam validation prior to submission.',
                },
                {
                  q: 'Media Lightbox & Keyboard Traps',
                  a: 'Full-screen image previews supporting Escape key dismissal and left/right keyboard stepping.',
                },
              ].map((item, idx) => {
                const open = jsAccordionOpen === idx;
                return (
                  <div key={item.q} className="bg-[#071426] border border-[#38BDF8]/15 rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setJsAccordionOpen(idx)}
                      className="w-full px-4 py-3 text-left flex items-center justify-between text-sm font-semibold text-[#F0F6FC]"
                    >
                      <span>{item.q}</span>
                      <span className="font-mono-tabular text-[#38BDF8]">{open ? '−' : '+'}</span>
                    </button>
                    {open && (
                      <div className="px-4 pb-3 text-xs text-[#94A3B8] leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeCraft === 'design' && (
          <div className="space-y-6">
            <div className="space-y-1">
              <p className="text-xs font-mono-tabular text-[#38BDF8]">Complementary Visual Craft</p>
              <h3 className="font-display text-2xl font-bold">Graphic Design & Digital Branding</h3>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                Understanding typographic rhythm, visual hierarchy, and contrast lets me translate brand identity directly into cohesive interfaces.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {designSkills.map((ds) => (
                <div key={ds.id} className="bg-[#071426] border border-[#38BDF8]/15 rounded-xl p-4 space-y-1.5">
                  <p className="text-sm font-semibold text-[#F0F6FC]">{ds.name}</p>
                  <p className="text-xs text-[#94A3B8] leading-relaxed">{ds.description}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="p-3 rounded-lg bg-[#071426] border border-[#38BDF8]/25 text-xs font-mono-tabular">
                <p className="text-[#F0F6FC] font-semibold">Deep Navy</p>
                <p className="text-[#94A3B8]">#071426</p>
              </div>
              <div className="p-3 rounded-lg bg-[#38BDF8] text-[#071426] text-xs font-mono-tabular">
                <p className="font-semibold">Sky Accent</p>
                <p>#38BDF8</p>
              </div>
              <div className="p-3 rounded-lg bg-[#818CF8] text-[#071426] text-xs font-mono-tabular">
                <p className="font-semibold">Orbit Indigo</p>
                <p>#818CF8</p>
              </div>
            </div>
          </div>
        )}

        {activeCraft === 'communication' && (
          <div className="space-y-6">
            <div className="space-y-1">
              <p className="text-xs font-mono-tabular text-[#38BDF8]">Working With Teams & Clients</p>
              <h3 className="font-display text-2xl font-bold">Structured Communication & Reliability</h3>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                Grounded by hands-on experience as a Front Desk Officer at Brightlight Integrated Services alongside freelance front-end delivery.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { step: '01. Inquiry Clarity', desc: 'Listen carefully to user goals and translate non-technical needs into clear technical tasks.' },
                { step: '02. Structured Build', desc: 'Write maintainable HTML, CSS, and JavaScript tailored to project scope.' },
                { step: '03. Cross-Device QA', desc: 'Test navigation, touch targets, and readability across mobile and desktop screens.' },
                { step: '04. Ongoing Care', desc: 'Provide responsive maintenance, timely updates, and dependable communication.' },
              ].map((s) => (
                <div key={s.step} className="bg-[#071426] border border-[#38BDF8]/15 rounded-xl p-4 space-y-1">
                  <p className="text-xs font-mono-tabular text-[#38BDF8]">{s.step}</p>
                  <p className="text-xs text-[#94A3B8] leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Shared verified technical stack footer */}
        <div className="pt-4 border-t border-[#38BDF8]/15 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular text-[#94A3B8]">
          <span>Verified Technical Stack</span>
          <span className="truncate text-[#CBD5E1]">
            {techSkills.slice(0, 5).map((s) => s.name).join(' · ')}
          </span>
        </div>
      </div>
    </div>
  );
}
