"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, Trash2, User } from "lucide-react";
import { useWorkspace } from "@/lib/data/store";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

export default function SettingsPage() {
  const router = useRouter();
  const { user, isDemoMode, resetDemoData, deleteAccount } =
    useWorkspace();

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);

  const handleDeleteAccount = async () => {
    if (confirmText.trim().toUpperCase() !== "DELETE") return;
    setDeleting(true);
    setDeleteErr(null);
    try {
      await deleteAccount();
      setDeleteOpen(false);
      router.replace("/login");
    } catch (err) {
      setDeleteErr(
        err instanceof Error ? err.message : "Failed to delete account."
      );
    } finally {
      setDeleting(false);
    }
  };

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
              <User className="w-5 h-5" strokeWidth={1.5} />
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
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
              Reset Demo Data
            </Button>
          </div>
        </Card>
      )}

      {/* Danger Zone: Delete Account */}
      <Card data-tour="settings-danger" className="border-red-200">
        <CardHeader
          title="Danger zone"
          subtitle="Permanently delete your account and all ProductPulse AI data"
        />
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[var(--text-secondary)] max-w-md">
            Deleting your account permanently removes all of your projects,
            upload history, feedback records, and insights. This action cannot
            be undone.
          </p>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              setConfirmText("");
              setDeleteErr(null);
              setDeleteOpen(true);
            }}
            className="shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            Delete Account
          </Button>
        </div>
      </Card>

      {/* Delete Account Confirmation Modal */}
      <Modal
        open={deleteOpen}
        onClose={() => {
          if (!deleting) setDeleteOpen(false);
        }}
        title="Delete Account"
        subtitle="This permanently deletes your profile, projects, feedback, and insights."
      >
        <div className="space-y-4">
          {deleteErr && (
            <div className="p-3 rounded-[var(--radius-md)] bg-[var(--sentiment-negative-bg)] border border-red-200 text-xs text-[var(--sentiment-negative)]">
              {deleteErr}
            </div>
          )}

          {!isDemoMode && (
            <p className="text-xs text-[var(--text-secondary)] bg-[var(--bg-surface-subtle)] p-3 rounded-[var(--radius-md)]">
              Note: Because Supabase shares{" "}
              <code className="font-mono-num">auth.users</code> across apps in
              the same project, deleting this account also removes your login
              identity for that Supabase project.
            </p>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Type{" "}
              <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                DELETE
              </span>{" "}
              to confirm
            </label>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              className="w-full px-3 py-2 text-sm border border-[var(--border-default)] rounded-[var(--radius-md)] focus:outline-none focus:ring-2 focus:ring-[var(--sentiment-negative)]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={deleting}
              onClick={() => setDeleteOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={deleting || confirmText.trim().toUpperCase() !== "DELETE"}
              onClick={handleDeleteAccount}
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              {deleting ? "Deleting..." : "Permanently Delete"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
