"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileSpreadsheet,
  Loader2,
  MessageSquarePlus,
  MoreVertical,
  Search,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { useWorkspace } from "@/lib/data/store";
import { parseStructuredFeedback } from "@/lib/format/evidence";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/StateViews";
import type { FeedbackRecord, Sentiment, SourceType } from "@/types";

const RECORDS_PER_PAGE = 8;

const SOURCE_TYPES: { value: SourceType; label: string }[] = [
  { value: "csv", label: "CSV Dataset" },
  { value: "excel", label: "Excel Workbook" },
  { value: "survey", label: "Survey Responses" },
  { value: "support_ticket", label: "Support Tickets" },
  { value: "interview_transcript", label: "Interview Transcripts" },
  { value: "review", label: "Customer Reviews" },
  { value: "manual", label: "Manual Feedback" },
];

function extractFeedbackText(row: Record<string, unknown>): string {
  const preferredKeys = [
    "feedback",
    "content",
    "comment",
    "comments",
    "text",
    "description",
    "transcript",
    "response",
    "review",
    "body",
    "message",
    "notes",
  ];
  for (const key of Object.keys(row)) {
    if (preferredKeys.includes(key.toLowerCase().trim())) {
      const val = row[key];
      if (typeof val === "string" && val.trim().length > 0) return val.trim();
    }
  }
  const values = Object.values(row)
    .map((v) => (v == null ? "" : String(v).trim()))
    .filter((s) => s.length > 5);
  return values.sort((a, b) => b.length - a.length)[0] ?? "";
}

export default function FeedbackSourcesPage() {
  const {
    activeProject,
    isDemoMode,
    feedbackRecords,
    batches,
    ingestFeedback,
    deleteBatch,
  } = useWorkspace();

  const [sourceType, setSourceType] = useState<SourceType>("survey");
  const [manualText, setManualText] = useState("");
  const [manualLabel, setManualLabel] = useState("PM Manual Entry");
  const [manualSegment, setManualSegment] = useState("General");
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [openBatchMenuId, setOpenBatchMenuId] = useState<string | null>(null);
  const [deletingBatchId, setDeletingBatchId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sentimentFilter, setSentimentFilter] = useState<"all" | Sentiment>("all");
  const [themeFilter, setThemeFilter] = useState("all");
  const [previewPage, setPreviewPage] = useState(1);
  const [viewingRecord, setViewingRecord] = useState<FeedbackRecord | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const availableThemes = useMemo(() => {
    const set = new Set<string>();
    for (const r of feedbackRecords) {
      if (r.theme) set.add(r.theme);
    }
    return Array.from(set).sort();
  }, [feedbackRecords]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return feedbackRecords.filter((rec) => {
      if (sentimentFilter !== "all" && rec.sentiment !== sentimentFilter) {
        return false;
      }
      if (themeFilter !== "all" && rec.theme !== themeFilter) {
        return false;
      }
      if (q) {
        const haystack =
          `${rec.content} ${rec.source_label} ${rec.theme} ${rec.user_segment ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [feedbackRecords, searchQuery, sentimentFilter, themeFilter]);

  const totalPreviewPages = Math.max(
    1,
    Math.ceil(filteredRecords.length / RECORDS_PER_PAGE)
  );

  useEffect(() => {
    setPreviewPage(1);
  }, [searchQuery, sentimentFilter, themeFilter, activeProject?.id]);

  useEffect(() => {
    if (previewPage > totalPreviewPages) {
      setPreviewPage(totalPreviewPages);
    }
  }, [previewPage, totalPreviewPages]);

  const paginatedRecords = useMemo(() => {
    const start = (previewPage - 1) * RECORDS_PER_PAGE;
    return filteredRecords.slice(start, start + RECORDS_PER_PAGE);
  }, [filteredRecords, previewPage]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    sentimentFilter !== "all" ||
    themeFilter !== "all";

  const handleDeleteBatch = async (batchId: string, fileName: string) => {
    setOpenBatchMenuId(null);
    setDeletingBatchId(batchId);
    setStatusBanner(null);
    try {
      await deleteBatch(batchId);
      setStatusBanner({
        type: "success",
        message: `Removed "${fileName}" and its associated feedback records.`,
      });
    } catch (err) {
      setStatusBanner({
        type: "error",
        message:
          err instanceof Error ? err.message : "Failed to remove upload batch.",
      });
    } finally {
      setDeletingBatchId(null);
    }
  };

  const processFiles = useCallback(
    async (files: FileList | File[]) => {
      if (!activeProject) return;
      const fileArray = Array.from(files);
      if (fileArray.length === 0) return;

      setStatusBanner(null);
      setUploadProgress(15);

      let totalRecords = 0;
      let totalInsights = 0;

      try {
        for (let i = 0; i < fileArray.length; i++) {
          const file = fileArray[i];
          const ext = file.name.split(".").pop()?.toLowerCase();
          let rows: Record<string, unknown>[] = [];

          if (ext === "csv" || ext === "txt") {
            const text = await file.text();
            const parsed = Papa.parse<Record<string, unknown>>(text, {
              header: true,
              skipEmptyLines: true,
            });
            rows = parsed.data;
          } else if (ext === "xlsx" || ext === "xls") {
            const buf = await file.arrayBuffer();
            const wb = XLSX.read(buf, { type: "array" });
            const sheet = wb.Sheets[wb.SheetNames[0]];
            rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
          } else {
            throw new Error(
              `Unsupported file format "${file.name}". Please upload .csv, .xlsx, or .xls files.`
            );
          }

          setUploadProgress(Math.min(85, 30 + Math.round(((i + 1) / fileArray.length) * 55)));

          const resolvedType: SourceType =
            ext === "xlsx" || ext === "xls" ? "excel" : sourceType;

          // In real workspace, forward the raw file to n8n if N8N_INGEST_WEBHOOK_URL is set
          if (!isDemoMode) {
            const fd = new FormData();
            fd.append("file", file);
            fd.append("project_id", activeProject.id);
            fd.append("file_name", file.name);
            fd.append("source_type", resolvedType);

            const hookRes = await fetch("/api/ingest", {
              method: "POST",
              body: fd,
            });
            const hookJson = await hookRes.json().catch(() => null);
            if (hookJson?.forwarded) {
              setUploadProgress(100);
              setStatusBanner({
                type: "success",
                message: `Sent "${file.name}" to n8n for extraction and AI analysis. Refresh once the workflow finishes.`,
              });
              continue;
            }
          }

          const items = rows
            .map((row) => ({
              content: extractFeedbackText(row),
              source_label:
                (row.source as string) ||
                (row.channel as string) ||
                file.name,
              user_segment:
                (row.segment as string) ||
                (row.plan as string) ||
                (row.tier as string) ||
                "General",
            }))
            .filter((item) => item.content.length > 3);

          if (items.length === 0) {
            throw new Error(
              `No feedback text column detected in "${file.name}". Include a column like "feedback", "comment", or "transcript".`
            );
          }

          const res = await ingestFeedback({
            projectId: activeProject.id,
            fileName: file.name,
            sourceType: ext === "xlsx" || ext === "xls" ? "excel" : sourceType,
            items,
          });
          totalRecords += res.recordsAdded;
          totalInsights += res.insightsGenerated;
        }

        setUploadProgress(100);
        if (totalRecords > 0) {
          setStatusBanner({
            type: "success",
            message: `Successfully ingested ${totalRecords} feedback records from ${fileArray.length} file(s) and synthesized ${totalInsights} insights.`,
          });
        }
      } catch (err) {
        setStatusBanner({
          type: "error",
          message: err instanceof Error ? err.message : "Failed to parse file",
        });
      } finally {
        setTimeout(() => setUploadProgress(null), 900);
      }
    },
    [activeProject, isDemoMode, sourceType, ingestFeedback]
  );

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !manualText.trim()) return;

    const lines = manualText
      .split(/\n+/)
      .map((l) => l.trim())
      .filter((l) => l.length > 3);

    if (lines.length === 0) return;

    setUploadProgress(40);
    setStatusBanner(null);

    try {
      // In real workspace, package manual entries as a CSV file and forward to n8n
      if (!isDemoMode) {
        const csvContent = Papa.unparse(
          lines.map((line) => ({
            feedback: line,
            source: manualLabel || "PM Manual Entry",
            segment: manualSegment || "General",
          }))
        );
        const safeName = `${(manualLabel || "manual-feedback")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "")}.csv`;
        const csvFile = new File([csvContent], safeName, { type: "text/csv" });

        const fd = new FormData();
        fd.append("file", csvFile);
        fd.append("project_id", activeProject.id);
        fd.append("file_name", safeName);
        fd.append("source_type", "manual");

        const hookRes = await fetch("/api/ingest", {
          method: "POST",
          body: fd,
        });
        const hookJson = await hookRes.json().catch(() => null);
        if (hookJson?.forwarded) {
          setManualText("");
          setUploadProgress(100);
          setStatusBanner({
            type: "success",
            message: `Sent ${lines.length} manual ${lines.length === 1 ? "entry" : "entries"} to n8n for AI analysis. Refresh once the workflow finishes.`,
          });
          return;
        }
        if (!hookRes.ok && hookJson?.error) {
          throw new Error(hookJson.error);
        }
      }

      const res = await ingestFeedback({
        projectId: activeProject.id,
        fileName: `${manualLabel} (${lines.length} entries)`,
        sourceType,
        items: lines.map((line) => ({
          content: line,
          source_label: manualLabel,
          user_segment: manualSegment,
        })),
      });
      setManualText("");
      setUploadProgress(100);
      setStatusBanner({
        type: "success",
        message: `Analyzed ${res.recordsAdded} manual entries and generated ${res.insightsGenerated} insight cluster(s).`,
      });
    } catch (err) {
      setStatusBanner({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to ingest text",
      });
    } finally {
      setTimeout(() => setUploadProgress(null), 800);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">
          Feedback Sources & Ingestion
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-0.5">
          Upload multiple CSV/Excel datasets or paste surveys, support tickets,
          and interview transcripts for{" "}
          <span className="font-medium text-[var(--text-primary)]">
            {activeProject?.name ?? "your project"}
          </span>
          .
        </p>
      </div>

      {statusBanner && (
        <div
          className={`p-3.5 rounded-[var(--radius-md)] border text-xs font-medium flex items-center gap-2 ${
            statusBanner.type === "success"
              ? "bg-[var(--sentiment-positive-bg)] border-green-200 text-[var(--sentiment-positive)]"
              : "bg-[var(--sentiment-negative-bg)] border-red-200 text-[var(--sentiment-negative)]"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusBanner.message}</span>
        </div>
      )}

      {/* Upload + Manual Entry Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Drag-and-Drop Multi-File Upload */}
        <div data-tour="sources-upload">
          <Card>
          <CardHeader
            title="Upload CSV or Excel Files"
            subtitle="Supports multiple .csv, .xlsx, or .xls files at once"
          />
          <div className="p-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Source Type Tag
              </label>
              <select
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value as SourceType)}
                className="w-full px-3 py-2 text-sm bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[var(--radius-md)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
              >
                {SOURCE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files.length > 0) {
                  processFiles(e.dataTransfer.files);
                }
              }}
              className={`flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-[var(--radius-lg)] transition-colors cursor-pointer ${
                isDragging
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary-subtle)]/40"
                  : "border-[var(--border-strong)] bg-[var(--bg-surface-subtle)]/50 hover:border-[var(--accent-primary)]"
              }`}
            >
              <UploadCloud className="w-8 h-8 text-[var(--accent-primary)] mb-2" />
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Drag & drop CSV or Excel files here
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                or click to browse from your computer
              </p>
              <input
                type="file"
                multiple
                accept=".csv,.xlsx,.xls"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) processFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>

            {uploadProgress !== null && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-primary)]" />
                    Parsing & running AI theme clustering...
                  </span>
                  <span className="font-mono-num text-[var(--text-primary)]">
                    {uploadProgress}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--bg-surface-subtle)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent-primary)] transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
          </Card>
        </div>

        {/* Manual Feedback / Transcript Input */}
        <div data-tour="sources-manual">
          <Card>
          <CardHeader
            title="Paste Manual Feedback or Transcripts"
            subtitle="One feedback entry or interview quote per line"
          />
          <form onSubmit={handleManualSubmit} className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Source Label
                </label>
                <input
                  type="text"
                  value={manualLabel}
                  onChange={(e) => setManualLabel(e.target.value)}
                  placeholder="e.g., Customer Call #18"
                  className="w-full px-3 py-2 text-sm border border-[var(--border-default)] rounded-[var(--radius-md)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  User Segment
                </label>
                <input
                  type="text"
                  value={manualSegment}
                  onChange={(e) => setManualSegment(e.target.value)}
                  placeholder="e.g., Enterprise"
                  className="w-full px-3 py-2 text-sm border border-[var(--border-default)] rounded-[var(--radius-md)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Feedback / Survey / Call Transcript Lines *
              </label>
              <textarea
                rows={5}
                required
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                placeholder={`Paste lines here, for example:\nThe CSV export fails when filtering by date range.\nWould love a Slack alert when a high-priority bug is detected.`}
                className="w-full px-3 py-2 text-sm border border-[var(--border-default)] rounded-[var(--radius-md)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={!manualText.trim()}>
                <MessageSquarePlus className="w-4 h-4" />
                Analyze & Add Feedback
              </Button>
            </div>
          </form>
          </Card>
        </div>
      </div>

      {/* Upload History */}
      <div data-tour="sources-history">
        <Card>
        <CardHeader
          title="Upload & Ingestion History"
          subtitle={`${batches.length} batch(es) processed for ${activeProject?.name ?? "project"}`}
        />
        {batches.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<FileSpreadsheet className="w-5 h-5" />}
              title="No uploads yet"
              description="Uploaded CSV, Excel, and manual batches will appear here with their analysis status."
            />
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-default)]">
            {batches.map((b) => (
              <div
                key={b.id}
                className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <FileSpreadsheet className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {b.file_name}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {new Date(b.created_at).toLocaleDateString()} ·{" "}
                      {b.source_type.replace("_", " ")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 relative">
                  <span className="text-xs font-mono-num text-[var(--text-secondary)]">
                    {b.record_count} {b.record_count === 1 ? "record" : "records"}
                  </span>
                  <Badge tone="positive">{b.status}</Badge>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenBatchMenuId((prev) => (prev === b.id ? null : b.id))
                    }
                    disabled={deletingBatchId === b.id}
                    aria-label="Batch actions"
                    className="p-1.5 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
                  >
                    <MoreVertical className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                  {openBatchMenuId === b.id && (
                    <div
                      className="absolute right-0 top-9 z-20 w-44 bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[var(--radius-md)] shadow-[var(--shadow-md)] py-1"
                      onMouseLeave={() => setOpenBatchMenuId(null)}
                    >
                      <button
                        type="button"
                        onClick={() => handleDeleteBatch(b.id, b.file_name)}
                        className="w-full px-3 py-2 text-left text-xs font-medium text-[var(--sentiment-negative)] hover:bg-[var(--sentiment-negative-bg)] flex items-center gap-2 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Remove upload
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        </Card>
      </div>

      {/* Dataset Preview Table (Desktop Table + Mobile Card Stack) */}
      <div data-tour="sources-preview">
        <Card>
          <CardHeader
            title="Dataset Preview"
            subtitle={
              filteredRecords.length === feedbackRecords.length
                ? `${feedbackRecords.length} normalized feedback ${feedbackRecords.length === 1 ? "record" : "records"}`
                : `Showing ${filteredRecords.length} of ${feedbackRecords.length} filtered records`
            }
          />
          {feedbackRecords.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="Dataset is empty"
                description="Upload a CSV/Excel file or paste manual feedback above to preview normalized records."
              />
            </div>
          ) : (
            <>
              {/* Filters Bar */}
              <div className="px-5 py-3.5 border-b border-[var(--border-default)] bg-[var(--bg-surface-subtle)]/40 flex flex-col sm:flex-row sm:items-center gap-2.5">
                <div className="relative flex-1 min-w-0">
                  <Search
                    className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={1.5}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search source, theme, segment, or content"
                    className="w-full h-9 pl-9 pr-3 text-xs bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[var(--radius-md)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
              <select
                value={sentimentFilter}
                onChange={(e) =>
                  setSentimentFilter(e.target.value as "all" | Sentiment)
                }
                aria-label="Filter by sentiment"
                className="flex-1 sm:flex-initial min-w-[130px] h-9 px-3 text-xs bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[var(--radius-md)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] cursor-pointer"
              >
                <option value="all">All sentiments</option>
                <option value="positive">Positive</option>
                <option value="neutral">Neutral</option>
                <option value="negative">Negative</option>
              </select>
              <select
                value={themeFilter}
                onChange={(e) => setThemeFilter(e.target.value)}
                aria-label="Filter by theme"
                className="flex-1 sm:flex-initial min-w-[130px] sm:max-w-[180px] h-9 px-3 text-xs bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[var(--radius-md)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] cursor-pointer"
              >
                    <option value="all">All themes</option>
                    {availableThemes.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  {hasActiveFilters && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSearchQuery("");
                        setSentimentFilter("all");
                        setThemeFilter("all");
                      }}
                    >
                      Reset
                    </Button>
                  )}
                </div>
              </div>

              {filteredRecords.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    title="No matching records"
                    description="Try clearing or adjusting your search, sentiment, or theme filters."
                  />
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[var(--border-default)] bg-[var(--bg-surface-subtle)]/60 text-xs font-medium text-[var(--text-muted)]">
                          <th className="py-3 px-4">Source</th>
                          <th className="py-3 px-4">Theme</th>
                          <th className="py-3 px-4">Segment</th>
                          <th className="py-3 px-4">Sentiment</th>
                          <th className="py-3 px-4 text-right">Content</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-default)] text-xs">
                        {paginatedRecords.map((rec) => (
                          <tr
                            key={rec.id}
                            className="hover:bg-[var(--bg-surface-subtle)]/40"
                          >
                            <td className="py-3 px-4 text-[var(--text-primary)] font-medium whitespace-nowrap">
                              {rec.source_label}
                            </td>
                            <td className="py-3 px-4 text-[var(--text-secondary)] whitespace-nowrap">
                              {rec.theme}
                            </td>
                            <td className="py-3 px-4 text-[var(--text-muted)] whitespace-nowrap">
                              {rec.user_segment || "General"}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <Badge
                                tone={
                                  rec.sentiment === "positive"
                                    ? "positive"
                                    : rec.sentiment === "negative"
                                      ? "negative"
                                      : "neutral"
                                }
                              >
                                {rec.sentiment}
                              </Badge>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => setViewingRecord(rec)}
                              >
                                <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                                View
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Card Fallback */}
                  <div className="md:hidden divide-y divide-[var(--border-default)]">
                    {paginatedRecords.map((rec) => (
                      <div
                        key={rec.id}
                        className="p-4 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                              {rec.theme}
                            </span>
                            <Badge
                              tone={
                                rec.sentiment === "positive"
                                  ? "positive"
                                  : rec.sentiment === "negative"
                                    ? "negative"
                                    : "neutral"
                              }
                            >
                              {rec.sentiment}
                            </Badge>
                          </div>
                          <p className="text-[11px] text-[var(--text-muted)] truncate">
                            {rec.source_label} · {rec.user_segment || "General"}
                          </p>
                        </div>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setViewingRecord(rec)}
                          className="shrink-0"
                        >
                          <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                          View
                        </Button>
                      </div>
                    ))}
                  </div>

                  {/* Pagination Footer */}
                  {filteredRecords.length > RECORDS_PER_PAGE && (
                    <div className="px-5 py-3 border-t border-[var(--border-default)] flex items-center justify-between gap-2">
                      <p className="text-xs font-mono-num text-[var(--text-muted)]">
                        Page {previewPage} of {totalPreviewPages} ·{" "}
                        {filteredRecords.length} records
                      </p>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={previewPage === 1}
                          onClick={() =>
                            setPreviewPage((p) => Math.max(1, p - 1))
                          }
                        >
                          <ChevronLeft
                            className="w-3.5 h-3.5"
                            strokeWidth={1.5}
                          />
                          Prev
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={previewPage === totalPreviewPages}
                          onClick={() =>
                            setPreviewPage((p) =>
                              Math.min(totalPreviewPages, p + 1)
                            )
                          }
                        >
                          Next
                          <ChevronRight
                            className="w-3.5 h-3.5"
                            strokeWidth={1.5}
                          />
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </Card>
      </div>

      {/* Feedback Content View Modal */}
      <Modal
        open={viewingRecord !== null}
        onClose={() => setViewingRecord(null)}
        title={viewingRecord?.theme || "Feedback record"}
        subtitle={
          viewingRecord
            ? `${viewingRecord.source_label} · ${viewingRecord.source_type.replace("_", " ")} · ${viewingRecord.user_segment || "General"}`
            : undefined
        }
      >
        {viewingRecord &&
          (() => {
            const fields = parseStructuredFeedback(viewingRecord.content);
            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    tone={
                      viewingRecord.sentiment === "positive"
                        ? "positive"
                        : viewingRecord.sentiment === "negative"
                          ? "negative"
                          : "neutral"
                    }
                  >
                    {viewingRecord.sentiment}
                  </Badge>
                  <Badge tone="neutral">{viewingRecord.category}</Badge>
                  <span className="text-[11px] font-mono-num text-[var(--text-muted)]">
                    {new Date(viewingRecord.recorded_at).toLocaleDateString()}
                  </span>
                </div>

                {fields ? (
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3 p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface-subtle)]/60 border border-[var(--border-default)] max-h-[55vh] overflow-y-auto">
                    {fields.map((field) => (
                      <div key={field.label} className="min-w-0">
                        <dt className="text-[11px] text-[var(--text-muted)]">
                          {field.label}
                        </dt>
                        <dd className="text-xs font-medium text-[var(--text-primary)] break-words mt-0.5">
                          {field.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface-subtle)]/60 border border-[var(--border-default)] text-sm text-[var(--text-primary)] leading-relaxed max-h-[55vh] overflow-y-auto">
                    {viewingRecord.content}
                  </div>
                )}

                <div className="flex justify-end">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setViewingRecord(null)}
                  >
                    Close
                  </Button>
                </div>
              </div>
            );
          })()}
      </Modal>
    </div>
  );
}
