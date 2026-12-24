import React, { useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import type { AnalyticsEvent } from '../../types/portfolio';

interface AnalyticsTabProps {
  events: AnalyticsEvent[];
}

export function AnalyticsTab({ events }: AnalyticsTabProps) {
  const stats = useMemo(() => {
    const pageViews = events.filter((e) => e.eventType === 'page_view');
    const projectViews = events.filter((e) => e.eventType === 'project_view');
    const cvDownloads = events.filter((e) => e.eventType === 'cv_download');
    const contactClicks = events.filter((e) => e.eventType === 'contact_click');
    const contactSubmits = events.filter((e) => e.eventType === 'contact_submit');
    const linkClicks = events.filter((e) => e.eventType === 'project_link_click');

    const countBy = (items: string[]) => {
      const map = new Map<string, number>();
      items.forEach((key) => {
        if (!key) return;
        map.set(key, (map.get(key) || 0) + 1);
      });
      return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
    };

    return {
      totalEvents: events.length,
      pageViewCount: pageViews.length,
      projectViewCount: projectViews.length,
      cvDownloadCount: cvDownloads.length,
      contactInteractions: contactClicks.length + contactSubmits.length,
      linkClickCount: linkClicks.length,
      topPages: countBy(pageViews.map((e) => e.path)).slice(0, 6),
      topProjects: countBy(projectViews.map((e) => e.projectSlug || e.path)).slice(0, 6),
      devices: countBy(events.map((e) => e.deviceCategory)),
      browsers: countBy(events.map((e) => e.browserCategory)),
    };
  }, [events]);

  const maxPageCount = stats.topPages[0]?.[1] || 1;
  const maxProjectCount = stats.topProjects[0]?.[1] || 1;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#0E2340]">Portfolio Analytics</h2>
        <p className="text-sm text-[#52627A]">
          Privacy-conscious aggregate metrics computed strictly from real recorded visitor events (last {events.length} recorded events).
        </p>
      </div>

      {/* Real Recorded KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Page Views', val: stats.pageViewCount },
          { label: 'Project Views', val: stats.projectViewCount },
          { label: 'Outbound Link Clicks', val: stats.linkClickCount },
          { label: 'CV Downloads', val: stats.cvDownloadCount },
          { label: 'Contact Actions', val: stats.contactInteractions },
        ].map((item) => (
          <div key={item.label} className="bg-white p-5 rounded-2xl border border-[#12233B]/10 space-y-2">
            <p className="text-xs font-mono-tabular text-[#52627A]">{item.label}</p>
            <p className="font-display text-3xl font-bold text-[#0E2340]">{item.val}</p>
          </div>
        ))}
      </div>

      {stats.totalEvents === 0 ? (
        <div className="bg-white p-10 rounded-2xl border border-[#12233B]/10 text-center space-y-2">
          <BarChart3 className="w-8 h-8 text-[#C85A17] mx-auto" />
          <p className="font-semibold text-[#0E2340]">No recorded visitor events yet</p>
          <p className="text-sm text-[#52627A]">
            Metrics will populate automatically as real visitors view public pages, open case studies, download your CV, or use contact links.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Pages */}
          <div className="bg-white p-6 rounded-2xl border border-[#12233B]/10 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#0E2340]">Most Visited Pages</h3>
            <div className="space-y-3">
              {stats.topPages.map(([path, count]) => (
                <div key={path} className="space-y-1">
                  <div className="flex justify-between text-xs font-mono-tabular">
                    <span className="text-[#0E2340]">{path}</span>
                    <span className="text-[#52627A]">{count}</span>
                  </div>
                  <div className="h-2 bg-[#F6F4EF] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0E2340] rounded-full"
                      style={{ width: `${Math.round((count / maxPageCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Projects */}
          <div className="bg-white p-6 rounded-2xl border border-[#12233B]/10 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#0E2340]">Most Viewed Case Studies</h3>
            {stats.topProjects.length === 0 ? (
              <p className="text-sm text-[#52627A]">No project views recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {stats.topProjects.map(([slug, count]) => (
                  <div key={slug} className="space-y-1">
                    <div className="flex justify-between text-xs font-mono-tabular">
                      <span className="text-[#0E2340]">{slug}</span>
                      <span className="text-[#52627A]">{count}</span>
                    </div>
                    <div className="h-2 bg-[#F6F4EF] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#C85A17] rounded-full"
                        style={{ width: `${Math.round((count / maxProjectCount) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Device & Browser Breakdown */}
          <div className="bg-white p-6 rounded-2xl border border-[#12233B]/10 space-y-3">
            <h3 className="font-display text-lg font-bold text-[#0E2340]">Device Breakdown</h3>
            <ul className="divide-y divide-[#12233B]/10 text-sm">
              {stats.devices.map(([dev, count]) => (
                <li key={dev} className="py-2 flex justify-between capitalize">
                  <span>{dev}</span>
                  <span className="font-mono-tabular font-semibold">{count}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-[#12233B]/10 space-y-3">
            <h3 className="font-display text-lg font-bold text-[#0E2340]">Browser Breakdown</h3>
            <ul className="divide-y divide-[#12233B]/10 text-sm">
              {stats.browsers.map(([br, count]) => (
                <li key={br} className="py-2 flex justify-between">
                  <span>{br}</span>
                  <span className="font-mono-tabular font-semibold">{count}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
