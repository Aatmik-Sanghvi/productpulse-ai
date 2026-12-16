"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, UploadCloud } from "lucide-react";
import { useWorkspace } from "@/lib/data/store";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EmptyState, SkeletonCard } from "@/components/ui/StateViews";

const CHART_COLORS = [
  "#0F766E",
  "#0284C7",
  "#D97706",
  "#DC2626",
  "#16A34A",
  "#64748B",
];

export default function AnalyticsPage() {
  const { isLoading, activeProject, feedbackRecords } = useWorkspace();

  const analytics = useMemo(() => {
    const sentimentCounts = {
      positive: 0,
      neutral: 0,
      negative: 0,
    };
    const categoryMap = new Map<string, number>();
    const themeMap = new Map<string, number>();
    const sourceMap = new Map<string, number>();
    const segmentMap = new Map<string, { positive: number; neutral: number; negative: number }>();
    const trendMap = new Map<string, { date: string; positive: number; neutral: number; negative: number }>();

    for (const r of feedbackRecords) {
      sentimentCounts[r.sentiment]++;
      categoryMap.set(r.category, (categoryMap.get(r.category) || 0) + 1);
      themeMap.set(r.theme, (themeMap.get(r.theme) || 0) + 1);

      const src = r.source_type.replace("_", " ");
      sourceMap.set(src, (sourceMap.get(src) || 0) + 1);

      const seg = r.user_segment || "General";
      const segEntry = segmentMap.get(seg) || { positive: 0, neutral: 0, negative: 0 };
      segEntry[r.sentiment]++;
      segmentMap.set(seg, segEntry);

      const day = r.recorded_at.slice(0, 10);
      const tEntry = trendMap.get(day) || { date: day, positive: 0, neutral: 0, negative: 0 };
      tEntry[r.sentiment]++;
      trendMap.set(day, tEntry);
    }

    return {
      sentimentPie: [
        { name: "Positive", value: sentimentCounts.positive, color: "#16A34A" },
        { name: "Neutral", value: sentimentCounts.neutral, color: "#64748B" },
        { name: "Negative", value: sentimentCounts.negative, color: "#DC2626" },
      ].filter((d) => d.value > 0),
      categories: Array.from(categoryMap.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count),
      themes: Array.from(themeMap.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count),
      sources: Array.from(sourceMap.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count),
      segments: Array.from(segmentMap.entries()).map(([segment, counts]) => ({
        segment,
        ...counts,
      })),
      trends: Array.from(trendMap.values()).sort((a, b) =>
        a.date.localeCompare(b.date)
      ),
    };
  }, [feedbackRecords]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SkeletonCard lines={6} />
        <SkeletonCard lines={6} />
        <SkeletonCard lines={6} />
        <SkeletonCard lines={6} />
      </div>
    );
  }

  if (feedbackRecords.length === 0) {
    return (
      <EmptyState
        icon={<BarChart3 className="w-6 h-6" />}
        title="No analytics data available"
        description="Ingest feedback datasets for this project to unlock sentiment, theme, source, and segment visualizations."
        action={
          <Link href="/sources">
            <Button>
              <UploadCloud className="w-4 h-4" />
              Upload Feedback
            </Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">
          Analytics
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-0.5">
          Multi-dimensional feedback distribution and trends for{" "}
          <span className="font-medium text-[var(--text-primary)]">
            {activeProject?.name}
          </span>
          .
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Sentiment Pie */}
        <Card data-tour="analytics-sentiment">
          <CardHeader
            title="Sentiment Breakdown"
            subtitle="Positive, neutral, and negative proportions"
          />
          <div className="p-4 sm:p-5 h-64 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.sentimentPie}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={3}
                >
                  {analytics.sentimentPie.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Trends Over Time */}
        <Card data-tour="analytics-trends">
          <CardHeader
            title="Sentiment Trends Over Time"
            subtitle="Daily feedback volume by sentiment"
          />
          <div className="p-4 sm:p-5 h-64 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={analytics.trends}
                margin={{ top: 8, right: 16, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  tickLine={false}
                />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Line
                  type="monotone"
                  dataKey="positive"
                  stroke="#16A34A"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="neutral"
                  stroke="#64748B"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="negative"
                  stroke="#DC2626"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Recurring Themes */}
        <Card data-tour="analytics-themes-sources">
          <CardHeader
            title="Recurring Feedback Themes"
            subtitle="Frequency by clustered topic"
          />
          <div className="p-4 sm:p-5 h-64 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.themes}
                layout="vertical"
                margin={{ top: 4, right: 12, left: 0, bottom: 0 }}
              >
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={96}
                  tick={{ fontSize: 11, fill: "#0F172A" }}
                />
                <Tooltip />
                <Bar dataKey="count" fill="#0F766E" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Source-wise Distribution */}
        <Card>
          <CardHeader
            title="Source-wise Distribution"
            subtitle="Feedback volume across channels"
          />
          <div className="p-4 sm:p-5 h-64 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.sources}
                margin={{ top: 8, right: 16, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#64748B" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                />
                <Tooltip />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={52}>
                  {analytics.sources.map((s, idx) => (
                    <Cell
                      key={s.name}
                      fill={CHART_COLORS[idx % CHART_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* User Segment Analysis */}
        <Card data-tour="analytics-segments" className="lg:col-span-2">
          <CardHeader
            title="User Segment Sentiment Analysis"
            subtitle="Compare positive, neutral, and negative feedback across customer segments"
          />
          <div className="p-4 sm:p-5 h-64 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.segments}
                margin={{ top: 8, right: 16, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="segment"
                  tick={{ fontSize: 12, fill: "#0F172A" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="positive" stackId="a" fill="#16A34A" />
                <Bar dataKey="neutral" stackId="a" fill="#64748B" />
                <Bar
                  dataKey="negative"
                  stackId="a"
                  fill="#DC2626"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
