import React from "react";

type BadgeTone =
  | "neutral"
  | "accent"
  | "positive"
  | "negative"
  | "critical"
  | "high"
  | "medium"
  | "low"
  | "validated"
  | "investigate";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral:
    "bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] border-[var(--border-default)]",
  accent:
    "bg-[var(--accent-primary-subtle)] text-[var(--accent-primary-text)] border-teal-200",
  positive:
    "bg-[var(--sentiment-positive-bg)] text-[var(--sentiment-positive)] border-green-200",
  negative:
    "bg-[var(--sentiment-negative-bg)] text-[var(--sentiment-negative)] border-red-200",
  critical:
    "bg-[var(--priority-critical-bg)] text-[var(--priority-critical)] border-red-200",
  high: "bg-[var(--priority-high-bg)] text-[var(--priority-high)] border-amber-200",
  medium:
    "bg-[var(--priority-medium-bg)] text-[var(--priority-medium)] border-sky-200",
  low: "bg-[var(--priority-low-bg)] text-[var(--priority-low)] border-[var(--border-default)]",
  validated:
    "bg-[var(--status-validated-bg)] text-[var(--status-validated)] border-green-200",
  investigate:
    "bg-[var(--status-investigate-bg)] text-[var(--status-investigate)] border-amber-200",
};

export function Badge({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full border ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
