"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  HelpCircle,
  Layers,
  Lightbulb,
  Loader2,
  MoreVertical,
  Quote,
  RefreshCw,
  Trash2,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { useWorkspace } from "@/lib/data/store";
import { parseStructuredFeedback } from "@/lib/format/evidence";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState, SkeletonCard } from "@/components/ui/StateViews";
import type {
  Insight,
  InsightCategory,
  PriorityLevel,
  ValidationStatus,
} from "@/types";

const CATEGORY_TABS: {
  id: "all" | InsightCategory;
  label: string;
}[] = [
  { id: "all", label: "All Insights" },
  { id: "pain_point", label: "Customer Pain Points" },
  { id: "root_cause", label: "Root Cause Analysis" },
  { id: "feature_request", label: "Feature Requests" },
  { id: "improvement", label: "Improvements" },
];

const CATEGORY_LABELS: Record<InsightCategory, string> = {
  pain_point: "Pain Point",
  root_cause: "Root Cause",
  feature_request: "Feature Request",
  improvement: "Improvement",
};

function CategoryIcon({ category }: { category: InsightCategory }) {
  switch (category) {
    case "pain_point":
      return <AlertTriangle className="w-4 h-4" strokeWidth={1.5} />;
    case "root_cause":
      return <GitBranch className="w-4 h-4" strokeWidth={1.5} />;
    case "feature_request":
      return <Layers className="w-4 h-4" strokeWidth={1.5} />;
    case "improvement":
      return <Lightbulb className="w-4 h-4" strokeWidth={1.5} />;
  }
}

const INSIGHTS_PER_PAGE = 4;

export default function InsightsPage() {
  const {
    isLoading,
    activeProject,
    batches,
    insights,
    updateInsightValidation,
    deleteInsight,
    refreshWorkspace,
  } = useWorkspace();

  const [tab, setTab] = useState<"all" | InsightCategory>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | PriorityLevel>(
    "all"
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pmNoteDraft, setPmNoteDraft] = useState("");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const processingBatches = useMemo(
    () =>
      batches.filter(
        (b) => b.status === "processing" || b.status === "queued"
      ),
    [batches]
  );

  // Auto-poll Supabase every 6s while n8n is processing any batch in background
  useEffect(() => {
    if (processingBatches.length === 0) return;
    const interval = setInterval(() => {
      void refreshWorkspace();
    }, 6000);
    return () => clearInterval(interval);
  }, [processingBatches.length, refreshWorkspace]);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshWorkspace();
    } finally {
      setRefreshing(false);
    }
  };

  const filtered = useMemo(() => {
    return insights.filter((i) => {
      if (tab !== "all" && i.category !== tab) return false;
      if (priorityFilter !== "all" && i.priority !== priorityFilter) {
        return false;
      }
      return true;
    });
  }, [insights, tab, priorityFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / INSIGHTS_PER_PAGE));

  useEffect(() => {
    setCurrentPage(1);
  }, [tab, priorityFilter, activeProject?.id]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedInsights = useMemo(() => {
    const start = (currentPage - 1) * INSIGHTS_PER_PAGE;
    return filtered.slice(start, start + INSIGHTS_PER_PAGE);
  }, [filtered, currentPage]);

  const selectedInsight: Insight | null = useMemo(() => {
    if (filtered.length === 0) return null;
    return (
      paginatedInsights.find((i) => i.id === selectedId) ??
      filtered.find((i) => i.id === selectedId) ??
      paginatedInsights[0] ??
      filtered[0]
    );
  }, [filtered, paginatedInsights, selectedId]);

  const handleSelect = (ins: Insight) => {
    setSelectedId(ins.id);
    setPmNoteDraft(ins.pm_notes ?? "");
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setTimeout(() => {
        document
          .getElementById("insight-detail-pane")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  };

  const handleValidate = async (
    insightId: string,
    status: ValidationStatus
  ) => {
    setActionErr(null);
    try {
      await updateInsightValidation(insightId, status, pmNoteDraft || undefined);
    } catch (err) {
      setActionErr(
        err instanceof Error ? err.message : "Failed to update insight."
      );
    }
  };

  const handleDelete = async (insightId: string) => {
    setOpenMenuId(null);
    setActionErr(null);
    try {
      await deleteInsight(insightId);
      if (selectedId === insightId) {
        setSelectedId(null);
      }
    } catch (err) {
      setActionErr(
        err instanceof Error ? err.message : "Failed to delete insight."
      );
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <SkeletonCard lines={4} />
        <SkeletonCard lines={4} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">
          AI-Generated Insights & Evidence
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-0.5">
          Review, validate, and trace evidence for{" "}
          <span className="font-medium text-[var(--text-primary)]">
            {activeProject?.name}
          </span>
          .
        </p>
      </div>

      {processingBatches.length > 0 && (
        <div className="p-4 rounded-[var(--radius-lg)] border border-teal-200 bg-[var(--accent-primary-subtle)]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-primary)] shrink-0 mt-0.5" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-[var(--text-primary)]">
                  Processing insights in background
                </span>
                <Badge tone="accent">processing</Badge>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Analyzing{" "}
                <span className="font-medium text-[var(--text-primary)]">
                  {processingBatches.map((b) => b.file_name).join(", ")}
                </span>{" "}
                ({processingBatches.length}{" "}
                {processingBatches.length === 1 ? "batch" : "batches"}). This
                page refreshes automatically when ready.
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleManualRefresh}
            disabled={refreshing}
            className="shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
              strokeWidth={1.5}
            />
            Refresh
          </Button>
        </div>
      )}

      {/* Category Filter Tabs & Priority Filter */}
      <div
        data-tour="insights-tabs"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2 overflow-x-auto pb-1 min-w-0">
          {CATEGORY_TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border ${
                  active
                    ? "bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]"
                    : "bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-default)] hover:bg-[var(--bg-surface-subtle)]"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={priorityFilter}
            onChange={(e) =>
              setPriorityFilter(e.target.value as "all" | PriorityLevel)
            }
            aria-label="Filter by priority"
            className="w-full sm:w-auto h-9 px-3 text-xs bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[var(--radius-md)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] cursor-pointer"
          >
            <option value="all">All priorities</option>
            <option value="critical">Critical priority</option>
            <option value="high">High priority</option>
            <option value="medium">Medium priority</option>
            <option value="low">Low priority</option>
          </select>
        </div>
      </div>

      {actionErr && (
        <div className="p-3 rounded-[var(--radius-md)] bg-[var(--sentiment-negative-bg)] border border-red-200 text-xs text-[var(--sentiment-negative)]">
          {actionErr}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Lightbulb className="w-6 h-6" />}
          title="No matching insights"
          description={
            tab !== "all" || priorityFilter !== "all"
              ? "No insights match the selected category or priority filter."
              : "Upload feedback datasets to generate prioritized product insights."
          }
          action={
            tab !== "all" || priorityFilter !== "all" ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setTab("all");
                  setPriorityFilter("all");
                }}
              >
                Reset filters
              </Button>
            ) : (
              <Link href="/sources">
                <Button>
                  <UploadCloud className="w-4 h-4" />
                  Ingest Feedback
                </Button>
              </Link>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Prioritized Insight List */}
          <div data-tour="insights-list" className="lg:col-span-5 space-y-3">
            {paginatedInsights.map((ins) => {
              const isSelected = selectedInsight?.id === ins.id;
              return (
                <Card
                  key={ins.id}
                  onClick={() => handleSelect(ins)}
                  className={`p-5 cursor-pointer transition-colors duration-150 relative ${
                    isSelected
                      ? "border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]"
                      : "hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5">
                      <Badge tone={ins.priority}>{ins.priority}</Badge>
                      <Badge tone="neutral">
                        <CategoryIcon category={ins.category} />
                        {CATEGORY_LABELS[ins.category]}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1.5 relative">
                      <Badge
                        tone={
                          ins.validation_status === "validated"
                            ? "validated"
                            : ins.validation_status === "investigate"
                              ? "investigate"
                              : "neutral"
                        }
                      >
                        {ins.validation_status}
                      </Badge>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId((prev) =>
                            prev === ins.id ? null : ins.id
                          );
                        }}
                        aria-label="Insight actions"
                        className="p-1 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <MoreVertical className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                      {openMenuId === ins.id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          onMouseLeave={() => setOpenMenuId(null)}
                          className="absolute right-0 top-7 z-20 w-40 bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[var(--radius-md)] shadow-[var(--shadow-md)] py-1"
                        >
                          <button
                            type="button"
                            onClick={() => handleDelete(ins.id)}
                            className="w-full px-3 py-2 text-left text-xs font-medium text-[var(--sentiment-negative)] hover:bg-[var(--sentiment-negative-bg)] flex items-center gap-2 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                            Delete insight
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {ins.title}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">
                    {ins.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 mt-3 pt-2.5 border-t border-[var(--border-default)] text-[11px] font-mono-num text-[var(--text-muted)]">
                    <span>Impact {ins.impact_score}/10</span>
                    <span>Severity {ins.severity_score}/10</span>
                    <span>
                      {ins.frequency_count}{" "}
                      {ins.frequency_count === 1 ? "mention" : "mentions"}
                    </span>
                    <span>{ins.confidence}% conf</span>
                  </div>
                </Card>
              );
            })}

            {/* Pagination Controls */}
            {filtered.length > INSIGHTS_PER_PAGE && (
              <div className="flex items-center justify-between gap-2 pt-2">
                <p className="text-xs font-mono-num text-[var(--text-muted)]">
                  Page {currentPage} of {totalPages} · {filtered.length} insights
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Prev
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={currentPage === totalPages}
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Right: Insight Detail & Evidence Pane */}
          {selectedInsight && (
            <Card
              id="insight-detail-pane"
              data-tour="insights-detail"
              className="lg:col-span-7 p-4 sm:p-6 space-y-5 lg:sticky lg:top-20 scroll-mt-20"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={selectedInsight.priority}>
                    {selectedInsight.priority} priority
                  </Badge>
                  <Badge tone="neutral">
                    <CategoryIcon category={selectedInsight.category} />
                    {CATEGORY_LABELS[selectedInsight.category]}
                  </Badge>
                  <span className="text-xs font-mono-num text-[var(--text-muted)]">
                    Confidence: {selectedInsight.confidence}%
                  </span>
                </div>
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  {selectedInsight.title}
                </h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  {selectedInsight.description}
                </p>
              </div>

              {/* Metrics Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-[var(--radius-md)] bg-[var(--bg-surface-subtle)]">
                  <p className="text-[11px] text-[var(--text-muted)]">Impact</p>
                  <p className="text-base font-semibold font-mono-num text-[var(--text-primary)]">
                    {selectedInsight.impact_score}/10
                  </p>
                </div>
                <div className="p-3 rounded-[var(--radius-md)] bg-[var(--bg-surface-subtle)]">
                  <p className="text-[11px] text-[var(--text-muted)]">Severity</p>
                  <p className="text-base font-semibold font-mono-num text-[var(--text-primary)]">
                    {selectedInsight.severity_score}/10
                  </p>
                </div>
                <div className="p-3 rounded-[var(--radius-md)] bg-[var(--bg-surface-subtle)]">
                  <p className="text-[11px] text-[var(--text-muted)]">Mentions</p>
                  <p className="text-base font-semibold font-mono-num text-[var(--text-primary)]">
                    {selectedInsight.frequency_count}
                  </p>
                </div>
                <div className="p-3 rounded-[var(--radius-md)] bg-[var(--bg-surface-subtle)]">
                  <p className="text-[11px] text-[var(--text-muted)]">Confidence</p>
                  <p className="text-base font-semibold font-mono-num text-[var(--text-primary)]">
                    {selectedInsight.confidence}%
                  </p>
                </div>
              </div>

              {/* Root Cause & Recommended Action */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-[var(--radius-md)] border border-[var(--border-default)] space-y-1">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    Potential Root Cause
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {selectedInsight.root_cause}
                  </p>
                </div>
                <div className="p-4 rounded-[var(--radius-md)] border border-teal-200 bg-[var(--accent-primary-subtle)]/30 space-y-1">
                  <p className="text-xs font-semibold text-[var(--accent-primary-text)]">
                    Recommended Product Action
                  </p>
                  <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                    {selectedInsight.recommended_action}
                  </p>
                </div>
              </div>

              {/* Prioritization Logic */}
              <div className="text-xs text-[var(--text-secondary)] bg-[var(--bg-surface-subtle)]/70 p-3 rounded-[var(--radius-md)]">
                <span className="font-semibold text-[var(--text-primary)]">
                  Prioritization Logic:{" "}
                </span>
                {selectedInsight.prioritization_rationale}
              </div>

              {/* Supporting Evidence Quotes */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-[var(--text-muted)]">
                  Supporting customer evidence ({selectedInsight.evidence_examples.length})
                </h4>
                <div className="space-y-2">
                  {selectedInsight.evidence_examples.map((ev, idx) => {
                    const fields = parseStructuredFeedback(ev.quote);
                    return (
                      <div
                        key={ev.id ?? `${ev.source_label}-${idx}`}
                        className="p-3.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] space-y-2.5"
                      >
                        {fields ? (
                          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                            {fields.map((field) => (
                              <div key={field.label} className="min-w-0">
                                <dt className="text-[11px] text-[var(--text-muted)]">
                                  {field.label}
                                </dt>
                                <dd className="text-xs font-medium text-[var(--text-primary)] break-words">
                                  {field.value}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        ) : (
                          <div className="flex items-start gap-2">
                            <Quote
                              className="w-4 h-4 text-[var(--text-muted)] shrink-0 mt-0.5"
                              strokeWidth={1.5}
                            />
                            <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                              &ldquo;{ev.quote}&rdquo;
                            </p>
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-default)] text-[11px] text-[var(--text-muted)]">
                          <span className="font-medium text-[var(--text-secondary)]">
                            {ev.source_label}
                          </span>
                          <span>·</span>
                          <span>{ev.source_type.replace("_", " ")}</span>
                          {ev.user_segment && (
                            <>
                              <span>·</span>
                              <span>{ev.user_segment}</span>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* PM Validation Controls */}
              <div
                data-tour="insights-validate"
                className="pt-4 border-t border-[var(--border-default)] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    PM Decision & Validation
                  </span>
                  <Badge
                    tone={
                      selectedInsight.validation_status === "validated"
                        ? "validated"
                        : selectedInsight.validation_status === "investigate"
                          ? "investigate"
                          : "neutral"
                    }
                  >
                    Status: {selectedInsight.validation_status}
                  </Badge>
                </div>

                <textarea
                  rows={2}
                  value={pmNoteDraft}
                  onChange={(e) => setPmNoteDraft(e.target.value)}
                  placeholder="Add PM review notes or sprint linkage..."
                  className="w-full px-3 py-2 text-xs border border-[var(--border-default)] rounded-[var(--radius-md)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                />

                <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    className="w-full sm:w-auto"
                    onClick={() =>
                      handleValidate(selectedInsight.id, "validated")
                    }
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Validate
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="w-full sm:w-auto"
                    onClick={() =>
                      handleValidate(selectedInsight.id, "investigate")
                    }
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    Needs Investigation
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    className="w-full sm:w-auto"
                    onClick={() =>
                      handleValidate(selectedInsight.id, "rejected")
                    }
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
