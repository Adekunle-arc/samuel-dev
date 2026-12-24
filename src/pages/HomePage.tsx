import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Briefcase, Code2, FileText, FolderKanban, GraduationCap, Mail, Palette } from 'lucide-react';
import { PortraitFacetCarousel } from '../components/PortraitFacetCarousel';
import { usePortfolio } from '../context/PortfolioContext';
import { trackAnalyticsEvent } from '../services/portfolioService';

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
  {
    num: '01',
    label: 'Academic Degree',
    title: 'B.Sc. Computer Science',
    sub: 'ESTAM University, Cotonou, Benin Republic · 2023–2026',
    icon: GraduationCap,
  },
  {
    num: '02',
    label: 'Primary Craft',
    title: 'Front-End Development',
    sub: 'HTML5 · CSS3 · JavaScript',
    icon: Code2,
  },
  {
    num: '03',
    label: 'Creative Skill',
    title: 'Graphic Design',
    sub: 'Digital Branding & Visual Clarity',
    icon: Palette,
  },
  {
    num: '04',
    label: 'Work Experience',
    title: 'Brightlight Integrated Services',
    sub: 'Front Desk Officer · 2026',
    icon: Briefcase,
  },
];

const PAGE_LINKS = [
  {
    num: '01',
    to: '/about',
    title: 'About & Credentials',
    desc: 'Biography, education timeline, work experience, hobbies, and downloadable CV.',
    action: 'Read Biography',
  },
  {
    num: '02',
    to: '/skills',
    title: 'Skills & Interactive Preview',
    desc: 'Full CV-verified technical, creative, and professional skill matrix with interactive layout tools.',
    action: 'Explore Skills',
  },
  {
    num: '03',
    to: '/works',
    title: 'Works Archive',
    desc: 'Front-end web development builds, plus a direct link to Sammie Digital Studio for graphic design.',
    action: 'View Works',
  },
  {
    num: '04',
    to: '/contact',
    title: 'Contact & Inquiries',
    desc: 'Direct email, phone, WhatsApp, and a validated inquiry form for opportunities.',
    action: 'Get in Touch',
  },
];

const GREETINGS = [
  'Hi! Welcome to my portfolio.',
  'Feel free to explore my skills & work.',
  'Looking for a front-end developer? Let’s talk!',
];

export function HomePage() {
  const { profile, cv } = usePortfolio();
  const [greetingIdx, setGreetingIdx] = React.useState(0);

  useEffect(() => {
    void trackAnalyticsEvent('page_view', '/');
  }, []);

  return (
    <div className="overflow-x-hidden">
      {/* Hero Opening Stage */}
      <section className="relative overflow-hidden border-b border-[#38BDF8]/12">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 75% 42%, rgba(14, 165, 233, 0.14) 0%, rgba(99, 102, 241, 0.06) 35%, rgba(7, 20, 38, 0) 70%)',
          }}
          aria-hidden="true"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-14 sm:pt-16 sm:pb-16 lg:pt-20 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Identity Column */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 space-y-6"
            >
              <p className="text-xs sm:text-sm font-mono-tabular text-[#7DD3FC] tracking-wide">
                B.Sc. Computer Science · ESTAM University, Cotonou, Benin Republic
              </p>

              <div className="space-y-3">
                <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold uppercase tracking-tight leading-[0.98] headline-sky-gradient">
                  {profile.displayName}
                </h1>
                <p className="font-mono-tabular text-sm sm:text-base text-[#7DD3FC] leading-relaxed">
                  Front-End Web Developer · UI Implementation · Graphic Design
                </p>
              </div>

              <p className="text-base sm:text-lg text-[#CBD5E1] leading-relaxed max-w-xl">
                {profile.introduction}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/works"
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold bg-[#38BDF8] text-[#071426] rounded-full hover:bg-[#7DD3FC] transition-colors whitespace-nowrap"
                >
                  Explore Works
                  <ArrowRight className="w-4 h-4" />
                </Link>

                {cv && cv.allowDownload && cv.fileUrl && (
                  <a
                    href={cv.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={cv.fileName}
                    onClick={() => void trackAnalyticsEvent('cv_download', '/home-hero-cv')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold bg-[#0F2544]/85 border border-[#38BDF8]/25 text-[#F0F6FC] rounded-full hover:border-[#38BDF8]/65 hover:bg-[#143056] transition-colors whitespace-nowrap"
                  >
                    <FileText className="w-4 h-4 text-[#38BDF8]" />
                    View Resume
                  </a>
                )}

                <Link
                  to="/contact"
                  onClick={() => void trackAnalyticsEvent('contact_click', '/home-hero-cta')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold bg-transparent border border-[#38BDF8]/25 text-[#CBD5E1] rounded-full hover:text-[#F0F6FC] hover:border-[#38BDF8]/60 transition-colors whitespace-nowrap"
                >
                  <Mail className="w-4 h-4 text-[#7DD3FC]" />
                  Contact Me
                </Link>
              </div>
            </motion.div>

            {/* Interactive Depth-Stepped Portrait Carousel + Friendly Greeting Bubble */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 flex flex-col items-center gap-3"
            >
              <button
                type="button"
                onClick={() => setGreetingIdx((prev) => (prev + 1) % GREETINGS.length)}
                className="relative px-4 py-2 rounded-2xl bg-[#0F2544]/95 border border-[#38BDF8]/35 text-xs sm:text-sm font-medium text-[#F0F6FC] shadow-lg shadow-[#050D1A]/50 hover:border-[#38BDF8] transition-colors"
                aria-label="Cycle welcome message"
              >
                {GREETINGS[greetingIdx]}
                <span
                  className="absolute left-1/2 -bottom-1.5 -translate-x-1/2 w-3 h-3 rotate-45 bg-[#0F2544] border-r border-b border-[#38BDF8]/35"
                  aria-hidden="true"
                />
              </button>

              <PortraitFacetCarousel
                photos={profile.carouselPhotos}
                activePhotoUrl={profile.activePhotoUrl}
                activePhotoAlt={profile.activePhotoAlt || `${profile.displayName} portrait`}
                activePhotoFocus={profile.activePhotoFocus || '50% 20%'}
                displayName={profile.displayName}
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Moving Discipline Marquee Ribbon */}
      <div className="bg-[#0A1B33] text-[#CBD5E1] border-b border-[#38BDF8]/12 overflow-hidden py-3.5">
        <div className="editorial-marquee-track flex items-center gap-8 text-xs font-mono-tabular tracking-wide">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={`${item}-${idx}`} className="inline-flex items-center gap-8 whitespace-nowrap">
              <span>{item}</span>
              <span className="text-[#38BDF8]" aria-hidden="true">/</span>
            </span>
          ))}
        </div>
      </div>

      {/* Verified Foundation Snapshot */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-10 sm:pt-20 sm:pb-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SNAPSHOT_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.num}
                className="p-5 rounded-2xl bg-[#0A1B33]/85 border border-[#38BDF8]/15 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono-tabular text-[#38BDF8]">
                    {item.num}. {item.label}
                  </span>
                  <Icon className="w-4 h-4 text-[#7DD3FC]/80 shrink-0" />
                </div>
                <p className="font-display text-base font-bold text-[#F0F6FC]">{item.title}</p>
                <p className="text-xs text-[#94A3B8] leading-relaxed">{item.sub}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Explore Dedicated Pages */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#38BDF8]/12">
          <div className="space-y-2">
            <p className="text-xs font-mono-tabular text-[#38BDF8]">Navigate Portfolio</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F0F6FC]">
              Explore Each Section
            </h2>
          </div>
          <Link
            to="/works"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#7DD3FC] hover:text-white transition-colors shrink-0"
          >
            <FolderKanban className="w-4 h-4" />
            Open Works Archive
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {PAGE_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group p-6 sm:p-7 rounded-2xl bg-[#0A1B33]/85 border border-[#38BDF8]/16 hover:border-[#38BDF8]/50 hover:bg-[#0F2544]/85 transition-all flex flex-col justify-between gap-5"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono-tabular text-[#38BDF8]">{item.num}</span>
                  <ArrowRight className="w-4 h-4 text-[#64748B] group-hover:text-[#38BDF8] group-hover:translate-x-0.5 transition-all" />
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#F0F6FC] group-hover:text-[#7DD3FC] transition-colors">
                  {item.title}
                </h3>
                <p className="text-sm text-[#94A3B8] leading-relaxed">{item.desc}</p>
              </div>
              <span className="text-xs font-semibold text-[#7DD3FC] group-hover:text-white transition-colors">
                {item.action} →
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Grounded Collaboration CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-16 sm:pt-8 sm:pb-24">
        <div className="bg-gradient-to-br from-[#0F2544] to-[#0A1B33] text-[#F0F6FC] rounded-2xl p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8 border border-[#38BDF8]/25">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-mono-tabular text-[#38BDF8]">
              Open for Front-End Developer Roles & Collaborations
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold leading-tight text-balance">
              Let's build clean, responsive websites together.
            </h2>
            <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed">
              Reach out directly for junior front-end developer roles, internships, freelance websites, or graphic design collaboration.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/contact"
              onClick={() => void trackAnalyticsEvent('contact_click', '/home-bottom-cta')}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold bg-[#38BDF8] text-[#071426] rounded-full hover:bg-[#7DD3FC] transition-colors"
            >
              Contact Me
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href={`mailto:${profile.email}`}
              onClick={() => void trackAnalyticsEvent('contact_click', '/home-bottom-email')}
              className="inline-flex items-center justify-center px-5 py-3.5 text-sm font-semibold border border-[#38BDF8]/30 text-[#F0F6FC] rounded-full hover:bg-[#143056] transition-colors"
            >
              {profile.email}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
