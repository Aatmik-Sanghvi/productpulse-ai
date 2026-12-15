"use client";

import React, { useCallback, useState } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import {
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  MessageSquarePlus,
  UploadCloud,
} from "lucide-react";
import { useWorkspace } from "@/lib/data/store";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/StateViews";
import type { SourceType } from "@/types";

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
  const { activeProject, feedbackRecords, batches, ingestFeedback } =
    useWorkspace();

  const [sourceType, setSourceType] = useState<SourceType>("survey");
  const [manualText, setManualText] = useState("");
  const [manualLabel, setManualLabel] = useState("PM Manual Entry");
  const [manualSegment, setManualSegment] = useState("General");
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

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
        setStatusBanner({
          type: "success",
          message: `Successfully ingested ${totalRecords} feedback records from ${fileArray.length} file(s) and synthesized ${totalInsights} insights.`,
        });
      } catch (err) {
        setStatusBanner({
          type: "error",
          message: err instanceof Error ? err.message : "Failed to parse file",
        });
      } finally {
        setTimeout(() => setUploadProgress(null), 900);
      }
    },
    [activeProject, sourceType, ingestFeedback]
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
                className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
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
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono-num text-[var(--text-secondary)]">
                    {b.record_count} records
                  </span>
                  <Badge tone="positive">{b.status}</Badge>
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
          subtitle={`Showing ${Math.min(feedbackRecords.length, 25)} of ${feedbackRecords.length} normalized feedback records`}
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
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-default)] bg-[var(--bg-surface-subtle)]/60 text-xs font-medium text-[var(--text-muted)]">
                    <th className="py-3 px-4">Feedback content</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Theme</th>
                    <th className="py-3 px-4">Segment</th>
                    <th className="py-3 px-4">Sentiment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-default)] text-xs">
                  {feedbackRecords.slice(0, 25).map((rec) => (
                    <tr
                      key={rec.id}
                      className="hover:bg-[var(--bg-surface-subtle)]/40"
                    >
                      <td className="py-3 px-4 text-[var(--text-primary)] max-w-md">
                        {rec.content}
                      </td>
                      <td className="py-3 px-4 text-[var(--text-secondary)] whitespace-nowrap">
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Fallback */}
            <div className="md:hidden divide-y divide-[var(--border-default)]">
              {feedbackRecords.slice(0, 25).map((rec) => (
                <div key={rec.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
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
                  <p className="text-sm text-[var(--text-primary)]">
                    {rec.content}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {rec.source_label} · {rec.user_segment || "General"}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}
        </Card>
      </div>
    </div>
  );
}
