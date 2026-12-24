import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, FolderKanban, Palette } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { isSafeHttpUrl, trackAnalyticsEvent } from '../services/portfolioService';

type CategoryFilter = 'All' | 'Web Development' | 'Graphic Design';

export function WorksPage() {
  const { projects, profile } = usePortfolio();
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [techFilter, setTechFilter] = useState<string>('All');

  useEffect(() => {
    void trackAnalyticsEvent('page_view', '/works');
  }, []);

  const publishedProjects = useMemo(
    () => projects.filter((p) => p.status === 'published').sort((a, b) => a.displayOrder - b.displayOrder),
    [projects],
  );

  const availableTechnologies = useMemo(() => {
    const set = new Set<string>();
    publishedProjects.forEach((p) => p.technologies.forEach((t) => set.add(t)));
    return ['All', ...Array.from(set)];
  }, [publishedProjects]);

  const filteredProjects = useMemo(() => {
    return publishedProjects.filter((p) => {
      const catOk = category === 'All' || p.category === category;
      const techOk = techFilter === 'All' || p.technologies.includes(techFilter);
      return catOk && techOk;
    });
  }, [publishedProjects, category, techFilter]);

  const hasGraphicProjects = publishedProjects.some((p) => p.category === 'Graphic Design');
  const categories: CategoryFilter[] = hasGraphicProjects
    ? ['All', 'Web Development', 'Graphic Design']
    : ['All', 'Web Development'];
  const studioHref = profile.studioUrl?.trim()
    ? profile.studioUrl.trim().startsWith('http')
      ? profile.studioUrl.trim()
      : `https://${profile.studioUrl.trim()}`
    : '';
  const hasValidStudioUrl = Boolean(studioHref && isSafeHttpUrl(studioHref));

  return (
    <div>
      {/* Header */}
      <section className="border-b border-[#38BDF8]/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-6">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-mono-tabular text-[#38BDF8]">Portfolio Archive</p>
            <h1 className="font-display text-4xl sm:text-6xl font-bold leading-[0.98] text-balance headline-sky-gradient">
              Selected Web Works
            </h1>
            <p className="text-base text-[#94A3B8] leading-relaxed">
              Front-end web development projects and interactive builds. For graphic design and digital branding work, visit my partner studio directly below.
            </p>
          </div>

          {hasGraphicProjects && (
            <div className="flex flex-wrap items-center gap-2 pt-2" role="tablist" aria-label="Filter projects by category">
              {categories.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(cat)}
                    className={`px-4 py-2 text-sm font-semibold rounded-full transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#38BDF8] text-[#071426]'
                        : 'bg-[#0F2544] text-[#CBD5E1] border border-[#38BDF8]/20 hover:border-[#38BDF8]/55 hover:text-white'
                    }`}
                  >
                    {cat === 'All' ? 'All Works' : cat}
                  </button>
                );
              })}
            </div>
          )}

          {availableTechnologies.length > 2 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-mono-tabular text-[#94A3B8] mr-1">Stack:</span>
              {availableTechnologies.map((tech) => {
                const active = techFilter === tech;
                return (
                  <button
                    key={tech}
                    type="button"
                    onClick={() => setTechFilter(tech)}
                    className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                      active
                        ? 'bg-[#F0F6FC] text-[#071426] font-semibold'
                        : 'bg-[#0A1B33] text-[#94A3B8] border border-[#38BDF8]/15 hover:text-white'
                    }`}
                  >
                    {tech}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Alternating Editorial Showcase Spreads */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-12">
        {publishedProjects.length === 0 ? (
          <div className="bg-[#0A1B33] border border-[#38BDF8]/20 rounded-2xl p-10 sm:p-14 text-center space-y-4">
            <FolderKanban className="w-9 h-9 text-[#38BDF8] mx-auto" />
            <h2 className="font-display text-2xl font-bold text-[#F0F6FC]">
              Web projects archive is being curated
            </h2>
            <p className="text-sm sm:text-base text-[#94A3B8] max-w-lg mx-auto leading-relaxed">
              Only verified, completed front-end web builds are published here. Check back soon or reach out to discuss projects and collaborations.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/skills"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold border border-[#38BDF8]/30 text-[#F0F6FC] rounded-full hover:bg-[#0F2544] transition-colors"
              >
                Explore Skills
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#38BDF8] text-[#071426] rounded-full hover:bg-[#7DD3FC] transition-colors"
              >
                Contact Me
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="bg-[#0A1B33] border border-[#38BDF8]/20 rounded-2xl p-12 text-center space-y-3">
            <FolderKanban className="w-8 h-8 text-[#38BDF8] mx-auto" />
            <h2 className="font-display text-xl font-bold text-[#F0F6FC]">No matching works found</h2>
            <p className="text-sm text-[#94A3B8]">
              Reset your category or stack filter to inspect all published portfolio items.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory('All');
                setTechFilter('All');
              }}
              className="inline-flex items-center px-5 py-2.5 text-sm font-semibold bg-[#38BDF8] text-[#071426] rounded-full"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          filteredProjects.map((project, idx) => {
            const isEven = idx % 2 === 0;
            const hasCover = Boolean(project.coverImageUrl && isSafeHttpUrl(project.coverImageUrl));

            return (
              <article
                key={project.id}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pb-16 border-b border-[#38BDF8]/12 last:border-b-0 last:pb-0"
              >
                <Link
                  to={`/works/${project.slug}`}
                  className={`group block overflow-hidden rounded-2xl border border-[#38BDF8]/20 bg-[#0A1B33] shadow-lg shadow-[#050D1A]/40 ${
                    isEven ? 'lg:col-span-7 lg:order-1 aspect-[16/10]' : 'lg:col-span-6 lg:order-2 aspect-[4/3]'
                  }`}
                >
                  {hasCover ? (
                    <img
                      src={project.coverImageUrl}
                      alt={project.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full p-6 sm:p-10 flex flex-col justify-between text-[#F0F6FC] bg-gradient-to-br from-[#0F2544] to-[#071426]">
                      <div className="flex items-center justify-between text-xs font-mono-tabular text-[#94A3B8]">
                        <span>0{idx + 1} · {project.category}</span>
                        <span>{project.completionDate || 'Showcase'}</span>
                      </div>
                      <div className="space-y-2">
                        <p className="font-display text-2xl sm:text-3xl font-bold leading-snug headline-sky-gradient">
                          {project.title}
                        </p>
                      </div>
                      <p className="text-xs font-mono-tabular text-[#94A3B8]">
                        {project.technologies.join(' · ')}
                      </p>
                    </div>
                  )}
                </Link>

                <div className={`${isEven ? 'lg:col-span-5 lg:order-2' : 'lg:col-span-6 lg:order-1'} space-y-4`}>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-[#94A3B8]">
                    <span className="text-[#38BDF8] font-semibold">0{idx + 1}.</span>
                    <span className="text-[#F0F6FC] font-semibold">{project.category}</span>
                    {project.completionDate && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{project.completionDate}</span>
                      </>
                    )}
                  </div>

                  <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#F0F6FC] leading-tight">
                    <Link to={`/works/${project.slug}`} className="hover:text-[#7DD3FC] transition-colors">
                      {project.title}
                    </Link>
                  </h2>

                  <p className="text-base text-[#94A3B8] leading-relaxed">
                    {project.shortDescription}
                  </p>

                  <p className="text-xs font-mono-tabular text-[#7DD3FC]/90">
                    {project.technologies.join(' · ')}
                  </p>

                  <div className="pt-2 flex flex-wrap items-center gap-5">
                    <Link
                      to={`/works/${project.slug}`}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-[#F0F6FC] border-b-2 border-[#38BDF8] pb-1 hover:text-[#7DD3FC] transition-colors"
                    >
                      Open Case Study
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    {project.liveUrl && isSafeHttpUrl(project.liveUrl) && project.liveUrl !== '/' && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          void trackAnalyticsEvent(
                            'project_link_click',
                            `/works/${project.slug}`,
                            project.slug,
                          )
                        }
                        className="inline-flex items-center gap-1 text-sm font-medium text-[#94A3B8] hover:text-[#F0F6FC]"
                      >
                        Live Site
                        <ArrowUpRight className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}

        {/* Graphic Design Partner Studio Card */}
        {hasValidStudioUrl && (
          <section className="rounded-2xl bg-gradient-to-br from-[#0F2544] to-[#0A1B33] border border-[#38BDF8]/25 p-7 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-mono-tabular text-[#38BDF8]">
                <Palette className="w-4 h-4" />
                Graphic Design & Digital Branding
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F0F6FC]">
                Explore our design work at Sammie Digital Studio
              </h2>
              <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed">
                All graphic design, visual identity, and branding projects are showcased on our partner studio website instead of being duplicated here.
              </p>
            </div>
            <a
              href={studioHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void trackAnalyticsEvent('project_link_click', '/works-studio-link', 'sammie-digital-studio')}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold bg-[#38BDF8] text-[#071426] rounded-full hover:bg-[#7DD3FC] transition-colors shrink-0 whitespace-nowrap"
            >
              Visit Sammie Digital Studio
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </section>
        )}
      </div>
    </div>
  );
}
