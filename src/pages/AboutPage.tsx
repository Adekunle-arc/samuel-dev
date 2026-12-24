import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, Download, GraduationCap, Heart, MapPin } from 'lucide-react';
import { PortraitFrame } from '../components/PortraitFrame';
import { usePortfolio } from '../context/PortfolioContext';
import { INTERESTS_LIST } from '../data/verifiedCvDefaults';
import { trackAnalyticsEvent } from '../services/portfolioService';

export function AboutPage() {
  const { profile, experiences, cv } = usePortfolio();

  useEffect(() => {
    void trackAnalyticsEvent('page_view', '/about');
  }, []);

  const educationList = experiences.filter((e) => e.kind === 'education');
  const workList = experiences.filter((e) => e.kind === 'work');

  return (
    <div>
      {/* Opening Identity Stage */}
      <section className="border-b border-[#38BDF8]/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5">
              <div className="max-w-sm mx-auto lg:max-w-none space-y-4">
                <PortraitFrame
                  url={profile.activePhotoUrl}
                  alt={profile.activePhotoAlt || `${profile.fullName} portrait`}
                  focalPoint={profile.activePhotoFocus || '50% 20%'}
                  variant="about"
                  className="aspect-[3/4] rounded-2xl shadow-2xl"
                />
                <div className="bg-[#0A1B33] p-4 rounded-xl border border-[#38BDF8]/20 flex items-center justify-between gap-3 text-xs text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#F0F6FC]">
                    <MapPin className="w-3.5 h-3.5 text-[#38BDF8]" />
                    {profile.location}
                  </span>
                  {profile.showAvailability && (
                    <span className="font-mono-tabular text-[#7DD3FC]">{profile.availabilityStatus}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-mono-tabular text-[#38BDF8]">
                  Biography & Verified Credentials
                </p>
                <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold leading-[1.02] text-balance headline-sky-gradient">
                  {profile.fullName}
                </h1>
                <p className="text-lg font-semibold text-[#7DD3FC]">{profile.headline}</p>
              </div>

              <div className="space-y-4 text-base text-[#CBD5E1] leading-relaxed">
                {profile.biography.split('\n\n').map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>

              {profile.sammieStudioNote && (
                <div className="bg-[#0A1B33]/90 border border-[#38BDF8]/20 rounded-xl p-5 text-sm text-[#CBD5E1] leading-relaxed">
                  <strong className="font-semibold text-[#F0F6FC]">Independent Practice Note:</strong>{' '}
                  {profile.sammieStudioNote}
                </div>
              )}

              {/* Active CV Card */}
              <div className="bg-[#0F2544]/85 border border-[#38BDF8]/25 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-mono-tabular text-[#38BDF8]">Curriculum Vitae</p>
                  <h2 className="font-display text-lg font-bold text-[#F0F6FC]">
                    {cv ? cv.title : 'Curriculum Vitae'}
                  </h2>
                  <p className="text-xs text-[#94A3B8]">
                    {cv && cv.allowDownload
                      ? `PDF Document · ${cv.fileName}`
                      : 'CV download is currently disabled by the owner. Use the Contact page to request a copy.'}
                  </p>
                </div>
                {cv && cv.allowDownload && cv.fileUrl ? (
                  <a
                    href={cv.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={cv.fileName}
                    onClick={() => void trackAnalyticsEvent('cv_download', '/about-cv-card')}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-[#38BDF8] text-[#071426] rounded-full hover:bg-[#7DD3FC] transition-colors shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    Download PDF
                  </a>
                ) : (
                  <Link
                    to="/contact"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold border border-[#38BDF8]/30 text-[#F0F6FC] rounded-full hover:bg-[#143056] transition-colors shrink-0"
                  >
                    Request CV
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-20">
        {/* Experience & Education Columns */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div className="space-y-6">
            <div className="flex items-center gap-3 pb-3 border-b border-[#38BDF8]/15">
              <Briefcase className="w-5 h-5 text-[#38BDF8]" />
              <h2 className="font-display text-2xl font-bold text-[#F0F6FC]">Work Experience</h2>
            </div>
            <div className="divide-y divide-[#38BDF8]/12 border-b border-[#38BDF8]/12">
              {workList.map((exp) => (
                <div key={exp.id} className="py-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-[#F0F6FC]">{exp.title}</h3>
                    <span className="text-xs font-mono-tabular text-[#38BDF8]">{exp.period}</span>
                  </div>
                  <p className="text-sm font-medium text-[#7DD3FC]">{exp.organization}</p>
                  {exp.highlights.length > 0 && (
                    <ul className="space-y-1.5 text-sm text-[#94A3B8] list-disc pl-5">
                      {exp.highlights.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex items-center gap-3 pb-3 border-b border-[#38BDF8]/15">
              <GraduationCap className="w-5 h-5 text-[#38BDF8]" />
              <h2 className="font-display text-2xl font-bold text-[#F0F6FC]">Education</h2>
            </div>
            <div className="divide-y divide-[#38BDF8]/12 border-b border-[#38BDF8]/12">
              {educationList.map((edu) => (
                <div key={edu.id} className="py-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-[#F0F6FC]">{edu.title}</h3>
                    <span className="text-xs font-mono-tabular text-[#38BDF8]">{edu.period}</span>
                  </div>
                  <p className="text-sm font-medium text-[#7DD3FC]">{edu.organization}</p>
                  {edu.highlights.length > 0 && (
                    <ul className="space-y-1 text-sm text-[#94A3B8] list-disc pl-5 pt-1">
                      {edu.highlights.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Personal Interests + Next Page Links */}
        <section className="bg-[#0F2544]/85 rounded-2xl p-6 sm:p-10 border border-[#38BDF8]/20 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono-tabular text-[#38BDF8]">
              <Heart className="w-4 h-4" />
              Interests & Hobbies
            </div>
            <h2 className="font-display text-2xl font-bold text-[#F0F6FC]">
              Beyond the Code Editor
            </h2>
            <p className="text-sm text-[#CBD5E1]">{INTERESTS_LIST.join(' · ')}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/skills"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold border border-[#38BDF8]/30 text-[#F0F6FC] rounded-full hover:bg-[#143056] transition-colors"
            >
              View Skills
            </Link>
            <Link
              to="/works"
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#38BDF8] text-[#071426] rounded-full hover:bg-[#7DD3FC] transition-colors"
            >
              Explore My Works
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
