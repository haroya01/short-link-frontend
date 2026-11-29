"use client";

import { useTranslations } from "next-intl";
import type { ProfileStats } from "@/types";
import { StatsCards } from "@/components/links/stats/cards";
import { DailyChart } from "@/components/links/stats/charts/daily-chart";
import { HourChart } from "@/components/links/stats/charts/hour-chart";
import { Heatmap } from "@/components/links/stats/charts/heatmap";
import { CountryTable } from "@/components/links/stats/country-table";
import { BreakdownList } from "@/components/links/stats/breakdown-list";
import { Section } from "@/components/common/section";
import { useStatsLabels } from "@/lib/stats-labels";

/**
 * Renders a {@link ProfileStats} payload as the full chart dashboard. Shared component — now
 * rendered inside blog post/series analytics (the standalone owner readers page was folded into
 * post-detail in #602). The only difference between call sites is the data source + header chrome,
 * the visual breakdown is identical. Extracted to keep the call sites from drifting (and so a
 * public surface doesn't accidentally leak owner-only widgets we add later).
 */
export function ProfileStatsDashboard({ data }: { data: ProfileStats }) {
  const t = useTranslations("settings.profile.stats");
  const labels = useStatsLabels();

  return (
    <div className="space-y-6">
      <StatsCards
        total={data.totalVisits}
        human={data.humanVisits}
        bot={data.botVisits}
        unique={data.uniqueVisits}
        navigationTargets={["section-daily", "section-device", "section-hourly"]}
        unit="visit"
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Section id="section-daily" title={t("daily.title")} description={t("daily.desc")} className="lg:col-span-2">
          <DailyChart data={data.dailyVisits} />
        </Section>
        <Section id="section-hourly" title={t("hourly.title")} description={t("hourly.desc")}>
          <HourChart data={data.hourVisits} />
        </Section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section title={t("heatmap.title")} description={t("heatmap.desc")}>
          <Heatmap data={data.heatmap} />
        </Section>
        <Section title={t("countries.title")} description={t("countries.desc")}>
          <CountryTable data={data.countryVisits} />
        </Section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section id="section-device" title={t("devices.title")} description={t("devices.desc")}>
          <BreakdownList
            items={data.deviceVisits.map((d) => ({
              label: labels.device(d.device),
              count: d.count,
            }))}
          />
        </Section>
        <Section title={t("browsers.title")} description={t("browsers.desc")}>
          <BreakdownList
            items={data.browserVisits.map((b) => ({
              label: labels.browser(b.browser),
              count: b.count,
            }))}
          />
        </Section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section title={t("referrers.title")} description={t("referrers.desc")}>
          <BreakdownList
            items={data.referrerHostVisits.map((r) => ({
              label: r.host || labels.channel("direct"),
              count: r.count,
            }))}
          />
        </Section>
        <Section title={t("channels.title")} description={t("channels.desc")}>
          <BreakdownList
            items={data.sourceChannelVisits.map((s) => ({
              label: s.source ? labels.channel(s.source) : labels.unknown,
              count: s.count,
            }))}
          />
        </Section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section title={t("utmCampaigns.title")} description={t("utmCampaigns.desc")}>
          <BreakdownList
            items={data.utmCampaignVisits.map((u) => ({ label: u.campaign, count: u.count }))}
            total={data.humanVisits}
          />
        </Section>
        <Section title={t("utmSources.title")} description={t("utmSources.desc")}>
          <BreakdownList
            items={data.utmSourceVisits.map((u) => ({ label: u.source, count: u.count }))}
            total={data.humanVisits}
          />
        </Section>
      </div>
    </div>
  );
}
