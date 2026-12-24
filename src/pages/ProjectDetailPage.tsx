import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, ExternalLink, Github, Maximize2, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { isSafeHttpUrl, trackAnalyticsEvent } from '../services/portfolioService';

export function ProjectDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { projects } = usePortfolio();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const publishedList = projects.filter((p) => p.status === 'published').sort((a, b) => a.displayOrder - b.displayOrder);
  const currentIdx = publishedList.findIndex((p) => p.slug === slug);
  const project = projects.find((p) => p.slug === slug);
  const nextProject =
    currentIdx >= 0 && publishedList.length > 1
      ? publishedList[(currentIdx + 1) % publishedList.length]
      : null;

  useEffect(() => {
    if (project) {
      void trackAnalyticsEvent('project_view', `/works/${project.slug}`, project.slug);
    }
  }, [project]);

  const galleryImages = project
    ? [project.coverImageUrl, ...(project.screenshots || [])].filter(
        (u, idx, arr): u is string => Boolean(u) && isSafeHttpUrl(u) && arr.indexOf(u) === idx,
      )
    : [];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (lightboxIndex === null) return;
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight' && galleryImages.length > 1) {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % galleryImages.length));
      }
      if (e.key === 'ArrowLeft' && galleryImages.length > 1) {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + galleryImages.length) % galleryImages.length,
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex, galleryImages.length]);

  if (!project) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#F0F6FC]">Case Study Not Found</h1>
        <p className="text-sm text-[#94A3B8]">
          This project may have been moved, renamed, or saved as a draft.
        </p>
        <Link
          to="/works"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#38BDF8] text-[#071426] rounded-full"
        >
          <ArrowLeft className="w-4 h-4" />
          Return to Works Archive
        </Link>
      </div>
    );
  }

  const sections = [
    { label: '01 · Overview', content: project.overview },
    { label: '02 · Problem Solved', content: project.problemSolved },
    { label: '03 · Objectives', content: project.objectives },
    { label: '04 · Role & Contribution', content: project.roleAndContribution },
    { label: '05 · Implementation Details', content: project.implementationDetails },
    { label: '06 · Challenges & Solutions', content: project.challengesAndSolutions },
  ].filter((s) => Boolean(s.content));

  return (
    <div>
      {/* Cover Stage */}
      <section className="border-b border-[#38BDF8]/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-8">
          <Link
            to="/works"
            className="inline-flex items-center gap-2 text-xs font-mono-tabular text-[#94A3B8] hover:text-[#7DD3FC] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Works Archive
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-[#94A3B8]">
                <span className="text-[#38BDF8] font-semibold">{project.category}</span>
                {project.completionDate && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{project.completionDate}</span>
                  </>
                )}
              </div>

              <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold leading-[1.02] text-balance headline-sky-gradient">
                {project.title}
              </h1>

              <p className="text-base sm:text-lg text-[#CBD5E1] leading-relaxed max-w-3xl">
                {project.shortDescription}
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
              {project.liveUrl && isSafeHttpUrl(project.liveUrl) && (
                <a
                  href={project.liveUrl}
                  target={project.liveUrl.startsWith('/') ? undefined : '_blank'}
                  rel={project.liveUrl.startsWith('/') ? undefined : 'noopener noreferrer'}
                  onClick={() => void trackAnalyticsEvent('project_link_click', `/works/${project.slug}`, project.slug)}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold bg-[#38BDF8] text-[#071426] rounded-full hover:bg-[#7DD3FC] transition-colors"
                >
                  Visit Live Project
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
              {project.githubUrl && isSafeHttpUrl(project.githubUrl) && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => void trackAnalyticsEvent('project_link_click', `/works/${project.slug}`, project.slug)}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold border border-[#38BDF8]/30 text-[#F0F6FC] rounded-full hover:bg-[#0F2544] transition-colors"
                >
                  <Github className="w-4 h-4" />
                  Source Code
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Case Study Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-20 space-y-16">
        {galleryImages.length > 0 ? (
          <section className="space-y-4">
            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              className="group relative block w-full aspect-[16/9] rounded-2xl overflow-hidden bg-[#0A1B33] border border-[#38BDF8]/20 text-left"
            >
              <img
                src={galleryImages[0]}
                alt={project.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-500"
              />
              <span className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#071426]/90 text-[#F0F6FC] border border-[#38BDF8]/30 rounded-lg">
                <Maximize2 className="w-3.5 h-3.5 text-[#38BDF8]" />
                Inspect Fullscreen
              </span>
            </button>

            {galleryImages.length > 1 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {galleryImages.slice(1).map((imgUrl, idx) => (
                  <button
                    key={imgUrl}
                    type="button"
                    onClick={() => setLightboxIndex(idx + 1)}
                    className="aspect-[16/10] rounded-xl overflow-hidden border border-[#38BDF8]/20 bg-[#0A1B33] hover:opacity-90 transition-opacity"
                  >
                    <img
                      src={imgUrl}
                      alt={`${project.title} screenshot ${idx + 2}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </section>
        ) : (
          <div className="rounded-2xl bg-[#0A1B33] text-[#F0F6FC] p-8 sm:p-14 border border-[#38BDF8]/20 space-y-2">
            <p className="text-xs font-mono-tabular text-[#38BDF8]">{project.category}</p>
            <p className="font-display text-2xl font-bold">{project.title}</p>
            <p className="text-sm text-[#94A3B8] max-w-xl">
              {project.shortDescription}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <aside className="lg:col-span-4 lg:sticky lg:top-24 self-start space-y-6">
            <div className="bg-[#0A1B33]/90 p-6 rounded-2xl border border-[#38BDF8]/20 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#F0F6FC]">Technical Dossier</h2>
              <ul className="space-y-2.5 text-sm text-[#CBD5E1]">
                {project.technologies.map((tech) => (
                  <li key={tech} className="pb-2 border-b border-[#38BDF8]/12 last:border-b-0 last:pb-0">
                    {tech}
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          <div className="lg:col-span-8 divide-y divide-[#38BDF8]/12 border-t border-[#38BDF8]/12">
            {sections.map((sec) => (
              <section key={sec.label} className="py-8 space-y-3">
                <h2 className="font-display text-xl font-bold text-[#7DD3FC]">{sec.label}</h2>
                <p className="text-base text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                  {sec.content}
                </p>
              </section>
            ))}
          </div>
        </div>

        {nextProject && nextProject.slug !== project.slug && (
          <div className="pt-8 border-t border-[#38BDF8]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1">
              <p className="text-xs font-mono-tabular text-[#38BDF8]">Next Case Study</p>
              <h3 className="font-display text-2xl font-bold text-[#F0F6FC]">{nextProject.title}</h3>
            </div>
            <Link
              to={`/works/${nextProject.slug}`}
              className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold bg-[#38BDF8] text-[#071426] rounded-full hover:bg-[#7DD3FC] transition-colors shrink-0"
            >
              Read Next Case Study
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {lightboxIndex !== null && galleryImages[lightboxIndex] && (
        <div
          className="fixed inset-0 z-50 bg-[#071426]/95 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Project screenshot preview"
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-[#0F2544] border border-[#38BDF8]/30 text-white hover:border-[#38BDF8] flex items-center justify-center"
            aria-label="Close lightbox"
          >
            <X className="w-5 h-5" />
          </button>

          {galleryImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((lightboxIndex - 1 + galleryImages.length) % galleryImages.length)
                }
                className="absolute left-4 w-11 h-11 rounded-full bg-[#0F2544] border border-[#38BDF8]/30 text-white hover:border-[#38BDF8] flex items-center justify-center"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setLightboxIndex((lightboxIndex + 1) % galleryImages.length)}
                className="absolute right-4 w-11 h-11 rounded-full bg-[#0F2544] border border-[#38BDF8]/30 text-white hover:border-[#38BDF8] flex items-center justify-center"
                aria-label="Next image"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <img
            src={galleryImages[lightboxIndex]}
            alt={`${project.title} full view`}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[85vh] object-contain rounded-lg border border-[#38BDF8]/25"
          />
        </div>
      )}
    </div>
  );
}
