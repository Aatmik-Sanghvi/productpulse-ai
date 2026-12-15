import React from "react";
import { Card } from "@/components/ui/Card";

interface KpiStatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ReactNode;
  tone?: "neutral" | "accent" | "positive" | "negative" | "warning";
}

export function KpiStatCard({
  label,
  value,
  sublabel,
  icon,
}: KpiStatCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-normal text-[var(--text-muted)]">{label}</p>
          <p className="text-[28px] leading-none font-medium text-[var(--text-primary)] mt-2 font-mono-num">
            {value}
          </p>
          {sublabel && (
            <p className="text-xs text-[var(--text-secondary)] mt-2">
              {sublabel}
            </p>
          )}
        </div>
        <div className="text-[var(--text-muted)] shrink-0 mt-0.5">
          {icon}
        </div>
      </div>
    </Card>
  );
}
