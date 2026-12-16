import React from "react";
import { SkeletonCard } from "@/components/ui/StateViews";

export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      <div className="h-7 w-48 bg-[var(--bg-surface-subtle)] rounded animate-pulse" />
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
