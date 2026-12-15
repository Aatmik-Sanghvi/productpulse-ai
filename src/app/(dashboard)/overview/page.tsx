"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  Lightbulb,
  MessageSquareText,
  UploadCloud,
} from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useWorkspace } from "@/lib/data/store";
import { KpiStatCard } from "@/components/domain/KpiStatCard";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, SkeletonCard } from "@/components/ui/StateViews";

export default function OverviewPage() {
  const {
    isLoading,
    error,
    projects,
    activeProject,
    feedbackRecords,
    insights,
    batches,
  } = useWorkspace();

  const stats = useMemo(() => {
    const totalFeedback = feedbackRecords.length;
    const highPriority = insights.filter(
      (i) => i.priority === "critical" || i.priority === "high"
    ).length;

    const pos = feedbackRecords.filter((f) => f.sentiment === "positive").length;
    const neu = feedbackRecords.filter((f) => f.sentiment === "neutral").length;
    const neg = feedbackRecords.filter((f) => f.sentiment === "negative").length;

    const themeMap = new Map<string, number>();
    for (const r of feedbackRecords) {
      themeMap.set(r.theme, (themeMap.get(r.theme) || 0) + 1);
    }
    const topThemes = Array.from(themeMap.entries())
      .map(([theme, count]) => ({ theme, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      totalFeedback,
      highPriority,
      sentimentData: [
        { name: "Positive", count: pos, color: "#16A34A" },
        { name: "Neutral", count: neu, color: "#64748B" },
        { name: "Negative", count: neg, color: "#DC2626" },
      ],
      topThemes,
    };
  }, [feedbackRecords, insights]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <SkeletonCard lines={5} />
          <SkeletonCard lines={5} />
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} />;
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div
        data-tour="overview-header"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div>
          <h1 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">
            Overview Dashboard
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            {activeProject
              ? `Real-time product intelligence for ${activeProject.name}`
              : "Select or create a project to begin analyzing feedback"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/insights">
            <Button variant="secondary" size="sm">
              Review Insights
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div
        data-tour="overview-kpis"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <KpiStatCard
          label="Total Feedback Records"
          value={stats.totalFeedback}
          sublabel={`${batches.length} ingested ${batches.length === 1 ? "batch" : "batches"}`}
          icon={<MessageSquareText className="w-4 h-4" />}
          tone="accent"
        />
        <KpiStatCard
          label="Active Projects"
          value={projects.length}
          sublabel="Isolated workspaces"
          icon={<FolderKanban className="w-4 h-4" />}
          tone="neutral"
        />
        <KpiStatCard
          label="Insights Generated"
          value={insights.length}
          sublabel={`${insights.filter((i) => i.validation_status === "validated").length} validated by PM`}
          icon={<Lightbulb className="w-4 h-4" />}
          tone="positive"
        />
        <KpiStatCard
          label="High-Priority Issues"
          value={stats.highPriority}
          sublabel="Critical & High severity"
          icon={<AlertTriangle className="w-4 h-4" />}
          tone={stats.highPriority > 0 ? "negative" : "neutral"}
        />
      </div>

      {feedbackRecords.length === 0 ? (
        <EmptyState
          icon={<UploadCloud className="w-6 h-6" />}
          title="No feedback ingested for this project yet"
          description="Upload CSV/Excel files or paste survey responses and interview transcripts to generate prioritized insights."
          action={
            <Link href="/sources">
              <Button variant="primary" size="md">
                <UploadCloud className="w-4 h-4" />
                Upload First Dataset
              </Button>
            </Link>
          }
        />
      ) : (
        <>
          {/* Charts Row */}
          <div
            data-tour="overview-charts"
            className="grid grid-cols-1 lg:grid-cols-2 gap-4"
          >
            <Card>
              <CardHeader
                title="Sentiment Distribution"
                subtitle="Breakdown across all ingested sources"
              />
              <div className="p-5 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats.sentimentData}
                    margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                  >
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12, fill: "#64748B" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: "#64748B" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#E2E8F0",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={56}>
                      {stats.sentimentData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Top Recurring Themes"
                subtitle="Most frequent topics across customer feedback"
                action={
                  <Link
                    href="/analytics"
                    className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
                  >
                    Full Analytics
                  </Link>
                }
              />
              <div className="p-5 space-y-3.5">
                {stats.topThemes.map((item) => {
                  const pct = Math.round(
                    (item.count / Math.max(1, stats.totalFeedback)) * 100
                  );
                  return (
                    <div key={item.theme} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[var(--text-primary)]">
                          {item.theme}
                        </span>
                        <span className="font-mono-num text-[var(--text-muted)]">
                          {item.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--bg-surface-subtle)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--accent-primary)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Bottom Row: Recommended Actions + Recent Activity */}
          <div
            data-tour="overview-actions"
            className="grid grid-cols-1 lg:grid-cols-3 gap-4"
          >
            <Card className="lg:col-span-2">
              <CardHeader
                title="Prioritized Recommended Actions"
                subtitle="Evidence-backed product improvements ranked by impact and severity"
                action={
                  <Link
                    href="/insights"
                    className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
                  >
                    View all {insights.length}
                  </Link>
                }
              />
              <div className="divide-y divide-[var(--border-default)]">
                {insights.slice(0, 4).map((ins) => (
                  <div
                    key={ins.id}
                    className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={ins.priority}>{ins.priority}</Badge>
                        <span className="text-xs font-mono-num text-[var(--text-muted)]">
                          {ins.frequency_count} mentions · {ins.confidence}% conf
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[var(--text-primary)]">
                        {ins.title}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                        {ins.recommended_action}
                      </p>
                    </div>
                    <Link href={`/insights?id=${ins.id}`} className="shrink-0">
                      <Button variant="secondary" size="sm">
                        Inspect
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Recent Ingestion Activity"
                subtitle="Latest uploaded datasets"
              />
              <div className="divide-y divide-[var(--border-default)]">
                {batches.slice(0, 5).map((b) => (
                  <div key={b.id} className="p-4 flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-[var(--sentiment-positive)] shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                        {b.file_name}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        {b.record_count} records · {b.source_type.replace("_", " ")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
