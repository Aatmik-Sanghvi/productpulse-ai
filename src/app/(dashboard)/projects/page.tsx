"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  FolderKanban,
  FolderPlus,
  Lightbulb,
  MessageSquareText,
  MoreVertical,
  Trash2,
} from "lucide-react";
import { useWorkspace } from "@/lib/data/store";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, SkeletonCard } from "@/components/ui/StateViews";
import type { Project } from "@/types";

export default function ProjectsPage() {
  const {
    isLoading,
    projects,
    activeProjectId,
    setActiveProjectId,
    createProject,
    deleteProject,
  } = useWorkspace();

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [area, setArea] = useState("Core Product");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);

  const handleDeleteProject = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    setDeleteErr(null);
    try {
      await deleteProject(confirmDelete.id);
      setConfirmDelete(null);
    } catch (err) {
      setDeleteErr(
        err instanceof Error ? err.message : "Failed to delete project."
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setSaveErr(null);
    try {
      await createProject({
        name: name.trim(),
        description: description.trim(),
        product_area: area.trim() || "Core Product",
      });
      setName("");
      setDescription("");
      setArea("Core Product");
      setOpen(false);
    } catch (err) {
      setSaveErr(
        err instanceof Error ? err.message : "Failed to create project."
      );
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SkeletonCard lines={3} />
        <SkeletonCard lines={3} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div
        data-tour="projects-header"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div>
          <h1 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">
            Projects
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Manage isolated product workspaces. Feedback, analytics, and insights
            never leak across projects.
          </p>
        </div>
        <div data-tour="projects-add-btn">
          <Button onClick={() => setOpen(true)}>
            <FolderPlus className="w-4 h-4" strokeWidth={1.5} />
            Add Project
          </Button>
        </div>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="w-6 h-6" />}
          title="No projects created yet"
          description="Create your first project to organize customer feedback, surveys, and interview transcripts."
          action={
            <Button onClick={() => setOpen(true)}>
              <FolderPlus className="w-4 h-4" />
              Create First Project
            </Button>
          }
        />
      ) : (
        <div
          data-tour="projects-grid"
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          {projects.map((project) => {
            const isActive = project.id === activeProjectId;
            return (
              <Card
                key={project.id}
                className={`p-5 flex flex-col justify-between transition-colors ${
                  isActive
                    ? "border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]"
                    : ""
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-semibold text-[var(--text-primary)] break-words">
                          {project.name}
                        </h3>
                        {isActive && <Badge tone="accent">Active</Badge>}
                      </div>
                      {project.product_area && (
                        <p className="text-xs text-[var(--text-muted)]">
                          {project.product_area}
                        </p>
                      )}
                    </div>
                    <div className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMenuId((prev) =>
                            prev === project.id ? null : project.id
                          )
                        }
                        aria-label="Project actions"
                        className="p-1.5 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <MoreVertical className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                      {openMenuId === project.id && (
                        <div
                          onMouseLeave={() => setOpenMenuId(null)}
                          className="absolute right-0 top-8 z-20 w-40 bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[var(--radius-md)] shadow-[var(--shadow-md)] py-1"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              setDeleteErr(null);
                              setConfirmDelete(project);
                            }}
                            className="w-full px-3 py-2 text-left text-xs font-medium text-[var(--sentiment-negative)] hover:bg-[var(--sentiment-negative-bg)] flex items-center gap-2 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                            Delete project
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-[var(--text-secondary)] mt-3">
                    {project.description || "No description provided."}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-[var(--border-default)] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1.5 font-mono-num">
                      <MessageSquareText className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      {project.feedback_count ?? 0} records
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono-num">
                      <Lightbulb className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      {project.insight_count ?? 0} insights
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {!isActive ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setActiveProjectId(project.id)}
                      >
                        Switch to Project
                      </Button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)]">
                        <Check className="w-3.5 h-3.5" /> Selected
                      </span>
                    )}
                    <Link href="/overview">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setActiveProjectId(project.id)}
                      >
                        Open
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={confirmDelete !== null}
        onClose={() => {
          if (!deleting) setConfirmDelete(null);
        }}
        title="Delete Project"
        subtitle={
          confirmDelete
            ? `Permanently delete "${confirmDelete.name}" and all of its data?`
            : undefined
        }
      >
        <div className="space-y-4">
          {deleteErr && (
            <div className="p-3 rounded-[var(--radius-md)] bg-[var(--sentiment-negative-bg)] border border-red-200 text-xs text-[var(--sentiment-negative)]">
              {deleteErr}
            </div>
          )}
          <p className="text-sm text-[var(--text-secondary)]">
            This will permanently remove{" "}
            <span className="font-medium text-[var(--text-primary)]">
              {confirmDelete?.feedback_count ?? 0} feedback records
            </span>
            , all upload batches, and{" "}
            <span className="font-medium text-[var(--text-primary)]">
              {confirmDelete?.insight_count ?? 0} insights
            </span>{" "}
            associated with this project. This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={deleting}
              onClick={() => setConfirmDelete(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={deleting}
              onClick={handleDeleteProject}
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              {deleting ? "Deleting..." : "Delete Project"}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Project"
        subtitle="Create an isolated workspace for a product or initiative."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {saveErr && (
            <div className="p-3 rounded-[var(--radius-md)] bg-[var(--sentiment-negative-bg)] border border-red-200 text-xs text-[var(--sentiment-negative)]">
              {saveErr}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Project Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Enterprise SSO & Admin Portal"
              className="w-full px-3 py-2 text-sm border border-[var(--border-default)] rounded-[var(--radius-md)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Product Area
            </label>
            <input
              type="text"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="e.g., Platform & Security"
              className="w-full px-3 py-2 text-sm border border-[var(--border-default)] rounded-[var(--radius-md)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Outline what customer segments or feedback channels belong to this project."
              className="w-full px-3 py-2 text-sm border border-[var(--border-default)] rounded-[var(--radius-md)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !name.trim()}>
              {saving ? "Creating..." : "Create Project"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
