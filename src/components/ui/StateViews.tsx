import React from "react";
import { AlertCircle, Inbox, RefreshCw } from "lucide-react";
import { Button } from "./Button";

export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[var(--radius-lg)] p-5 animate-pulse">
      <div className="h-4 w-1/3 bg-[var(--bg-surface-subtle)] rounded mb-3" />
      <div className="space-y-2">
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className="h-3 bg-[var(--bg-surface-subtle)] rounded"
            style={{ width: `${90 - i * 15}%` }}
          />
        ))}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 bg-[var(--bg-surface)] border border-dashed border-[var(--border-strong)] rounded-[var(--radius-lg)]">
      <div className="w-11 h-11 rounded-full bg-[var(--bg-surface-subtle)] flex items-center justify-center text-[var(--text-muted)] mb-3">
        {icon ?? <Inbox className="w-5 h-5" />}
      </div>
      <h4 className="text-sm font-semibold text-[var(--text-primary)]">
        {title}
      </h4>
      <p className="text-xs text-[var(--text-muted)] max-w-sm mt-1 mb-4">
        {description}
      </p>
      {action}
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-[var(--sentiment-negative-bg)] border border-red-200 rounded-[var(--radius-lg)]">
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-[var(--sentiment-negative)] shrink-0 mt-0.5" />
        <div>
          <h4 className="text-sm font-semibold text-[var(--sentiment-negative)]">
            {title}
          </h4>
          <p className="text-xs text-red-700 mt-0.5">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </Button>
      )}
    </div>
  );
}
