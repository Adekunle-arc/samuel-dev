import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { CraftWorkbench } from '../components/CraftWorkbench';
import { usePortfolio } from '../context/PortfolioContext';
import { trackAnalyticsEvent } from '../services/portfolioService';

export function SkillsPage() {
  const { skills } = usePortfolio();

  useEffect(() => {
    void trackAnalyticsEvent('page_view', '/skills');
  }, []);

  const skillGroups: {
    title: string;
    subtitle: string;
    category: 'Primary Technical' | 'Complementary Creative' | 'Professional';
  }[] = [
    {
      title: 'Technical Skills',
      subtitle: 'Core front-end web foundations from CV',
      category: 'Primary Technical',
    },
    {
      title: 'Creative Skills',
      subtitle: 'Complementary visual & brand capabilities',
      category: 'Complementary Creative',
    },
    {
      title: 'Professional Skills',
      subtitle: 'Workplace & collaboration strengths',
      category: 'Professional',
    },
  ];

  return (
    <div>
      {/* Header */}
      <section className="border-b border-[#38BDF8]/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-4">
          <p className="text-xs font-mono-tabular text-[#38BDF8]">Skills & Capabilities</p>
          <h1 className="font-display text-4xl sm:text-6xl font-bold leading-[0.98] text-balance headline-sky-gradient">
            Technical, Creative & Professional Craft
          </h1>
          <p className="text-base text-[#94A3B8] leading-relaxed max-w-2xl">
            Every skill listed here reflects verified hands-on experience in HTML5, CSS3, JavaScript, responsive web design, graphic design, and client communication.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-20">
        {/* Verified Skill Matrix */}
        <section className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {skillGroups.map((group) => {
              const groupSkills = skills.filter((s) => s.category === group.category);
              return (
                <div
                  key={group.category}
                  className="bg-[#0A1B33]/90 p-6 rounded-2xl border border-[#38BDF8]/18 flex flex-col gap-5"
                >
                  <div className="pb-3 border-b border-[#38BDF8]/12 space-y-1">
                    <h2 className="font-display text-xl font-bold text-[#F0F6FC]">{group.title}</h2>
                    <p className="text-xs text-[#94A3B8]">{group.subtitle}</p>
                  </div>
                  <ul className="space-y-4">
                    {groupSkills.map((skill) => (
                      <li key={skill.id} className="space-y-1">
                        <p className="text-sm font-semibold text-[#7DD3FC]">{skill.name}</p>
                        <p className="text-xs text-[#94A3B8] leading-relaxed">{skill.description}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {/* Interactive Craft Workbench */}
        <section className="space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-mono-tabular text-[#38BDF8]">Interactive Preview</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F0F6FC]">
              Explore Structure, Layout & Design
            </h2>
            <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
              Test semantic HTML5 landmarks, responsive CSS3 grid layouts, JavaScript interactions, graphic design balance, and communication workflow below.
            </p>
          </div>

          <CraftWorkbench skills={skills} />
        </section>

        {/* Next Step Navigation */}
        <section className="bg-[#0F2544]/85 rounded-2xl p-6 sm:p-10 border border-[#38BDF8]/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="space-y-1.5">
            <p className="text-xs font-mono-tabular text-[#38BDF8]">Next Page</p>
            <h2 className="font-display text-2xl font-bold text-[#F0F6FC]">
              View Published Works & Case Studies
            </h2>
          </div>
          <Link
            to="/works"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold bg-[#38BDF8] text-[#071426] rounded-full hover:bg-[#7DD3FC] transition-colors shrink-0"
          >
            Go to Works
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>
      </div>
    </div>
  );
}
