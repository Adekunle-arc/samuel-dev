import React from 'react';
import { Link } from 'react-router-dom';
import { usePortfolio } from '../context/PortfolioContext';
import { isSafeHttpUrl, trackAnalyticsEvent } from '../services/portfolioService';

export function Footer() {
  const { profile, cv } = usePortfolio();
  const year = new Date().getFullYear();
  const studioHref = profile.studioUrl?.trim()
    ? profile.studioUrl.trim().startsWith('http')
      ? profile.studioUrl.trim()
      : `https://${profile.studioUrl.trim()}`
    : '';
  const hasValidStudioUrl = Boolean(studioHref && isSafeHttpUrl(studioHref));

  return (
    <footer className="bg-[#061122] text-[#F0F6FC] border-t border-[#38BDF8]/12 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#38BDF8]/12">
          {/* Identity Summary */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-[#0F2544] border border-[#38BDF8]/30 flex items-center justify-center font-mono-tabular text-xs font-semibold text-[#7DD3FC]">
                AS
              </span>
              <h2 className="font-display text-xl font-bold text-[#F0F6FC]">
                {profile.fullName}
              </h2>
            </div>
            <p className="text-sm text-[#94A3B8] leading-relaxed max-w-md">
              {profile.headline}. Focused on responsive front-end web development, user interface implementation, and graphic design.
            </p>
            {profile.sammieStudioNote && (
              <p className="text-xs text-[#64748B] leading-relaxed max-w-md">
                {profile.sammieStudioNote}
              </p>
            )}
          </div>

          {/* Navigation */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-mono-tabular text-[#38BDF8]">Navigation</h3>
            <ul className="space-y-2.5 text-sm text-[#94A3B8]">
              <li>
                <Link to="/" className="hover:text-[#F0F6FC] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#F0F6FC] transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link to="/skills" className="hover:text-[#F0F6FC] transition-colors">
                  Skills
                </Link>
              </li>
              <li>
                <Link to="/works" className="hover:text-[#F0F6FC] transition-colors">
                  Works
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#F0F6FC] transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Direct Channels */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="text-xs font-mono-tabular text-[#38BDF8]">Contact & CV</h3>
            <ul className="space-y-2.5 text-sm text-[#94A3B8]">
              <li>
                <a
                  href={`mailto:${profile.email}`}
                  onClick={() => void trackAnalyticsEvent('contact_click', '/footer-email')}
                  className="hover:text-[#F0F6FC] transition-colors"
                >
                  {profile.email}
                </a>
              </li>
              <li>
                <a
                  href={`tel:${profile.phone}`}
                  onClick={() => void trackAnalyticsEvent('contact_click', '/footer-phone')}
                  className="hover:text-[#F0F6FC] transition-colors"
                >
                  {profile.phone}
                </a>
              </li>
              <li className="text-[#64748B]">{profile.location}</li>
              {hasValidStudioUrl && (
                <li>
                  <a
                    href={studioHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => void trackAnalyticsEvent('project_link_click', '/footer-studio-link', 'sammie-digital-studio')}
                    className="hover:text-[#F0F6FC] transition-colors"
                  >
                    Design Studio: {studioHref.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                  </a>
                </li>
              )}
              {cv && cv.allowDownload && cv.fileUrl && (
                <li className="pt-1">
                  <a
                    href={cv.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={cv.fileName}
                    onClick={() => void trackAnalyticsEvent('cv_download', '/footer-cv')}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#7DD3FC] underline underline-offset-4 decoration-[#38BDF8] hover:text-white transition-colors"
                  >
                    Download CV (PDF)
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Clean Bottom Bar with Discreet Link on Copyright */}
        <div className="pt-6 text-xs text-[#94A3B8]">
          <p>
            <Link
              to="/admin"
              className="text-inherit hover:text-[#CBD5E1] transition-colors focus:outline-none"
              aria-label="Copyright"
            >
              &copy; {year} {profile.fullName}. All rights reserved.
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
