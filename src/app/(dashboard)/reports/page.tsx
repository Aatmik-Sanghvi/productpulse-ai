"use client";

import React, { useMemo } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { Download, FileSpreadsheet, FileText, Printer } from "lucide-react";
import { useWorkspace } from "@/lib/data/store";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/StateViews";

export default function ReportsPage() {
  const { activeProject, feedbackRecords, insights } = useWorkspace();

  const summary = useMemo(() => {
    const total = feedbackRecords.length;
    const pos = feedbackRecords.filter((f) => f.sentiment === "positive").length;
    const neg = feedbackRecords.filter((f) => f.sentiment === "negative").length;
    const neu = total - pos - neg;
    const validatedCount = insights.filter(
      (i) => i.validation_status === "validated"
    ).length;
    const painPoints = insights.filter((i) => i.category === "pain_point");
    const features = insights.filter((i) => i.category === "feature_request");
    return {
      total,
      posPct: total ? Math.round((pos / total) * 100) : 0,
      neuPct: total ? Math.round((neu / total) * 100) : 0,
      negPct: total ? Math.round((neg / total) * 100) : 0,
      validatedCount,
      painPoints,
      features,
    };
  }, [feedbackRecords, insights]);

  const handleExportCSV = () => {
    const rows = insights.map((i) => ({
      Title: i.title,
      Category: i.category,
      Priority: i.priority,
      Impact_Score: i.impact_score,
      Severity_Score: i.severity_score,
      Mentions: i.frequency_count,
      Confidence_Pct: i.confidence,
      Validation_Status: i.validation_status,
      Root_Cause: i.root_cause,
      Recommended_Action: i.recommended_action,
    }));
    const csv = Papa.unparse(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(activeProject?.name || "productpulse")
      .toLowerCase()
      .replace(/\s+/g, "-")}-insights.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();
    const insightRows = insights.map((i) => ({
      Title: i.title,
      Category: i.category,
      Priority: i.priority,
      Impact: i.impact_score,
      Severity: i.severity_score,
      Mentions: i.frequency_count,
      Confidence: `${i.confidence}%`,
      Status: i.validation_status,
      RootCause: i.root_cause,
      RecommendedAction: i.recommended_action,
    }));
    const fbRows = feedbackRecords.map((f) => ({
      Content: f.content,
      Source: f.source_label,
      Type: f.source_type,
      Theme: f.theme,
      Sentiment: f.sentiment,
      Segment: f.user_segment || "General",
      RecordedAt: f.recorded_at,
    }));
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(insightRows),
      "Prioritized Insights"
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(fbRows),
      "Feedback Records"
    );
    XLSX.writeFile(
      wb,
      `${(activeProject?.name || "productpulse")
        .toLowerCase()
        .replace(/\s+/g, "-")}-report.xlsx`
    );
  };

  const handlePrintPdf = () => {
    window.print();
  };

  if (insights.length === 0 && feedbackRecords.length === 0) {
    return (
      <EmptyState
        icon={<FileText className="w-6 h-6" />}
        title="Nothing to export yet"
        description="Ingest feedback datasets for this project to generate executive PDF, CSV, and Excel reports."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">
            Reports & Export
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Preview the executive intelligence brief and export as PDF, CSV, or
            Excel.
          </p>
        </div>
        <div
          data-tour="reports-actions"
          className="flex flex-wrap items-center gap-2"
        >
          <Button variant="secondary" size="sm" onClick={handleExportCSV}>
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={handleExportExcel}>
            <FileSpreadsheet className="w-4 h-4" />
            Export Excel
          </Button>
          <Button variant="primary" size="sm" onClick={handlePrintPdf}>
            <Printer className="w-4 h-4" />
            Download PDF
          </Button>
        </div>
      </div>

      {/* Report Preview Document */}
      <Card data-tour="reports-preview" className="p-4 sm:p-8 space-y-6 max-w-4xl">
        <div className="border-b border-[var(--border-default)] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[var(--accent-primary)]">
              ProductPulse AI · Executive Intelligence Report
            </p>
            <h2 className="text-2xl font-medium text-[var(--text-primary)] mt-1">
              {activeProject?.name}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              {activeProject?.description}
            </p>
          </div>
          <div className="text-xs text-[var(--text-muted)] font-mono-num shrink-0">
            Generated {new Date().toLocaleDateString()}
          </div>
        </div>

        {/* Executive Summary Metrics */}
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
            1. Executive Summary & Sentiment Overview
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--bg-surface-subtle)]">
              <p className="text-xs text-[var(--text-muted)]">Total Feedback</p>
              <p className="text-xl font-semibold font-mono-num mt-1">
                {summary.total}
              </p>
            </div>
            <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--sentiment-positive-bg)]">
              <p className="text-xs text-[var(--sentiment-positive)]">Positive</p>
              <p className="text-xl font-semibold font-mono-num text-[var(--sentiment-positive)] mt-1">
                {summary.posPct}%
              </p>
            </div>
            <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--sentiment-negative-bg)]">
              <p className="text-xs text-[var(--sentiment-negative)]">Negative</p>
              <p className="text-xl font-semibold font-mono-num text-[var(--sentiment-negative)] mt-1">
                {summary.negPct}%
              </p>
            </div>
            <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--accent-primary-subtle)]">
              <p className="text-xs text-[var(--accent-primary-text)]">
                Validated Insights
              </p>
              <p className="text-xl font-semibold font-mono-num text-[var(--accent-primary-text)] mt-1">
                {summary.validatedCount} / {insights.length}
              </p>
            </div>
          </div>
        </div>

        {/* Prioritized Insights & Recommended Actions */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            2. Prioritized Insights & Recommended Actions
          </h3>
          <div className="divide-y divide-[var(--border-default)] border border-[var(--border-default)] rounded-[var(--radius-md)]">
            {insights.map((ins, idx) => (
              <div key={ins.id} className="p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono-num text-[var(--text-muted)]">
                      #{idx + 1}
                    </span>
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      {ins.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge tone={ins.priority}>{ins.priority}</Badge>
                    <Badge tone="neutral">{ins.confidence}% conf</Badge>
                  </div>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  <strong className="text-[var(--text-primary)]">Root Cause:</strong>{" "}
                  {ins.root_cause}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  <strong className="text-[var(--accent-primary-text)]">
                    Recommended Action:
                  </strong>{" "}
                  {ins.recommended_action}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Feature Opportunities */}
        {summary.features.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              3. Feature Opportunities
            </h3>
            <ul className="list-disc pl-5 text-xs text-[var(--text-secondary)] space-y-1">
              {summary.features.map((f) => (
                <li key={f.id}>
                  <span className="font-medium text-[var(--text-primary)]">
                    {f.title}
                  </span>{" "}
                  — {f.recommended_action}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    </div>
  );
}
