"use client";

import React from "react";
import { Database, RotateCcw, ShieldCheck, User } from "lucide-react";
import { useWorkspace } from "@/lib/data/store";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export default function SettingsPage() {
  const { user, isDemoMode, isSupabaseReady, resetDemoData } = useWorkspace();

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">
          Settings
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-0.5">
          Manage your workspace profile, Supabase backend connection, and demo
          data.
        </p>
      </div>

      {/* Account */}
      <Card data-tour="settings-account">
        <CardHeader title="Account & Profile" />
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {user?.full_name || "Alex Rivera (Demo)"}
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                {user?.email || "alex.rivera@productpulse.ai"}
              </p>
            </div>
          </div>
          <Badge tone={isDemoMode ? "neutral" : "positive"}>
            {isDemoMode ? "Demo Session" : "Google SSO"}
          </Badge>
        </div>
      </Card>

      {/* Supabase Backend Status */}
      <Card data-tour="settings-supabase">
        <CardHeader
          title="Supabase Backend & Google SSO"
          subtitle="Database, Auth, and Row-Level Security configuration"
        />
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Database className="w-4 h-4 text-[var(--accent-primary)]" />
              <span className="text-sm font-medium text-[var(--text-primary)]">
                Environment Status
              </span>
            </div>
            <Badge tone={isSupabaseReady ? "positive" : "investigate"}>
              {isSupabaseReady ? "Configured" : "Pending .env.local"}
            </Badge>
          </div>

          <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-surface-subtle)] text-xs text-[var(--text-secondary)] space-y-2">
            <p className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[var(--accent-primary)]" />
              Setup Instructions
            </p>
            <ol className="list-decimal pl-4 space-y-1">
              <li>
                Run the SQL migration in{" "}
                <code className="font-mono-num bg-white px-1 py-0.5 rounded border border-[var(--border-default)]">
                  supabase/migrations/001_initial_schema.sql
                </code>{" "}
                inside your Supabase SQL Editor.
              </li>
              <li>
                Enable <strong>Google</strong> in Supabase Auth → Providers and
                add{" "}
                <code className="font-mono-num bg-white px-1 py-0.5 rounded border border-[var(--border-default)]">
                  http://localhost:3000/auth/callback
                </code>{" "}
                to Redirect URLs.
              </li>
              <li>
                Copy{" "}
                <code className="font-mono-num bg-white px-1 py-0.5 rounded border border-[var(--border-default)]">
                  .env.example
                </code>{" "}
                to{" "}
                <code className="font-mono-num bg-white px-1 py-0.5 rounded border border-[var(--border-default)]">
                  .env.local
                </code>{" "}
                with your Supabase URL and Anon Key.
              </li>
            </ol>
          </div>
        </div>
      </Card>

      {/* Demo Reset */}
      {isDemoMode && (
        <Card>
          <CardHeader
            title="Demo Workspace Data"
            subtitle="Restore the default sample projects, feedback, and insights"
          />
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[var(--text-secondary)]">
              Reset local browser storage back to the initial ProductPulse AI
              sample datasets.
            </p>
            <Button variant="secondary" size="sm" onClick={resetDemoData}>
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo Data
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
