"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ChevronDown,
  Compass,
  FileText,
  FolderKanban,
  FolderPlus,
  LayoutDashboard,
  Lightbulb,
  Loader2,
  LogOut,
  Menu,
  Settings,
  UploadCloud,
  X,
} from "lucide-react";
import { useWorkspace } from "@/lib/data/store";
import { ProductPulseLogo } from "@/components/domain/Logo";
import { PageTour, hasSeenTour } from "@/components/domain/PageTour";
import { getTourForPath } from "@/lib/tour/steps";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";

const NAV_ITEMS = [
  { href: "/overview", label: "Overview", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/sources", label: "Feedback Sources", icon: UploadCloud },
  { href: "/insights", label: "Insights", icon: Lightbulb },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/reports", label: "Reports", icon: FileText },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    isDemoMode,
    projects,
    activeProject,
    activeProjectId,
    setActiveProjectId,
    createProject,
    signOut,
  } = useWorkspace();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [newProjOpen, setNewProjOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [navigatingTo, setNavigatingTo] = useState<string | null>(null);
  const [projName, setProjName] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projArea, setProjArea] = useState("Core Product");
  const [creating, setCreating] = useState(false);
  const [createErr, setCreateErr] = useState<string | null>(null);

  const pageTour = getTourForPath(pathname);

  useEffect(() => {
    setNavigatingTo(null);
  }, [pathname]);

  useEffect(() => {
    if (!navigatingTo) return;
    const safety = setTimeout(() => setNavigatingTo(null), 6000);
    return () => clearTimeout(safety);
  }, [navigatingTo]);

  useEffect(() => {
    if (!pageTour) {
      setTourOpen(false);
      return;
    }
    const timer = setTimeout(() => {
      if (!hasSeenTour(pathname)) {
        setTourOpen(true);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [pathname, pageTour]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) return;
    setCreating(true);
    setCreateErr(null);
    try {
      await createProject({
        name: projName.trim(),
        description: projDesc.trim(),
        product_area: projArea.trim() || "Core Product",
      });
      setProjName("");
      setProjDesc("");
      setProjArea("Core Product");
      setNewProjOpen(false);
    } catch (err) {
      setCreateErr(
        err instanceof Error ? err.message : "Failed to create project."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[var(--bg-sidebar)] border-r border-[var(--border-default)]">
      {/* Brand header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-[var(--border-default)] shrink-0">
        <Link href="/overview" onClick={() => setMobileOpen(false)}>
          <ProductPulseLogo />
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)]"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Active Project Switcher + Add Project */}
      <div className="p-4 border-b border-[var(--border-default)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-[var(--text-muted)]">
            Active project
          </span>
          <button
            onClick={() => setNewProjOpen(true)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:text-[var(--accent-primary-hover)] cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" strokeWidth={1.5} />
            Add
          </button>
        </div>
        <div className="relative">
          <select
            value={activeProjectId}
            onChange={(e) => setActiveProjectId(e.target.value)}
            aria-label="Select active project"
            className="w-full appearance-none bg-[var(--bg-surface-subtle)] border border-[var(--border-default)] rounded-[var(--radius-md)] pl-3 pr-8 py-2 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] cursor-pointer"
          >
            {projects.length === 0 ? (
              <option value="">No projects yet</option>
            ) : (
              projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))
            )}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const isPending = navigatingTo === item.href && !active;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => {
                setMobileOpen(false);
                if (!active) setNavigatingTo(item.href);
              }}
              className={`h-9 flex items-center gap-2.5 px-3 rounded-[var(--radius-md)] text-sm font-medium transition-colors duration-150 ${
                active
                  ? "bg-[var(--accent-primary-subtle)] text-[var(--accent-primary-text)]"
                  : isPending
                    ? "bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
              }`}
            >
              {isPending ? (
                <Loader2 className="w-4 h-4 shrink-0 animate-spin text-[var(--accent-primary)]" />
              ) : (
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              )}
              <span>{item.label}</span>
            </Link>
          );
        })}

        {/* Quick Project List */}
        {projects.length > 0 && (
          <div className="pt-6 mt-4 border-t border-[var(--border-default)]">
            <div className="flex items-center justify-between px-3 mb-2">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Projects ({projects.length})
              </span>
            </div>
            <div className="space-y-1">
              {projects.slice(0, 5).map((p) => {
                const isSelected = p.id === activeProject?.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      setActiveProjectId(p.id);
                      setMobileOpen(false);
                    }}
                    className={`w-full h-8 flex items-center justify-between px-3 rounded-[var(--radius-md)] text-xs text-left transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? "bg-[var(--bg-surface-subtle)] text-[var(--text-primary)] font-medium"
                        : "text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <span className="truncate">{p.name}</span>
                    <span className="font-mono-num text-[11px] text-[var(--text-muted)] ml-2">
                      {p.feedback_count ?? 0}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* User Footer */}
      <div className="p-3 border-t border-[var(--border-default)] shrink-0">
        <div className="flex items-center justify-between gap-2 px-2 py-1.5">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
              {user?.full_name || "Product Manager"}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              {user?.email || "Demo Workspace"}
            </p>
          </div>
          <button
            onClick={handleSignOut}
            title="Sign out"
            className="p-1.5 rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-1.5 px-2">
          <Badge tone={isDemoMode ? "neutral" : "accent"} className="text-[10px]">
            {isDemoMode ? "Local Demo Mode" : "Supabase Connected"}
          </Badge>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-dvh overflow-hidden flex bg-[var(--bg-canvas)] print-unclip">
      {/* Global top navigation progress bar */}
      {navigatingTo && (
        <div className="fixed top-0 left-0 right-0 h-0.5 z-[60] bg-[var(--accent-primary-subtle)] overflow-hidden">
          <div className="h-full w-2/5 bg-[var(--accent-primary)] animate-pulse" />
        </div>
      )}

      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-full">
        {SidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden print-unclip">
        {/* Top Bar */}
        <header className="h-14 sm:h-16 bg-[var(--bg-surface)] border-b border-[var(--border-default)] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3 shrink-0 z-30">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {activeProject ? activeProject.name : "Select a Project"}
                </span>
                {activeProject?.product_area && (
                  <Badge tone="neutral" className="hidden sm:inline-flex shrink-0">
                    {activeProject.product_area}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-[var(--text-muted)] truncate hidden sm:block">
                {activeProject?.description ||
                  "Isolated product intelligence workspace"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {pageTour && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setTourOpen(true)}
                className="no-print"
                aria-label={`Start ${pageTour.label} tour`}
              >
                <Compass className="w-4 h-4" strokeWidth={1.5} />
                <span className="hidden md:inline">Tour</span>
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setNewProjOpen(true)}
              className="hidden sm:inline-flex"
            >
              <FolderPlus className="w-4 h-4" strokeWidth={1.5} />
              New Project
            </Button>
            <Link href="/sources">
              <Button variant="primary" size="sm">
                <UploadCloud className="w-4 h-4" strokeWidth={1.5} />
                <span className="hidden sm:inline">Upload Feedback</span>
                <span className="sm:hidden">Upload</span>
              </Button>
            </Link>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 overflow-y-auto print-unclip relative">
          <div className="p-4 sm:p-6 max-w-7xl w-full mx-auto">
            {navigatingTo && (
              <div className="fixed bottom-4 right-4 z-50 inline-flex items-center gap-2 px-3 py-2 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-md)] text-xs font-medium text-[var(--text-secondary)]">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-primary)]" />
                <span>Loading page...</span>
              </div>
            )}
            {children}
          </div>
        </main>
      </div>

      {/* Add Project Modal */}
      <Modal
        open={newProjOpen}
        onClose={() => setNewProjOpen(false)}
        title="Create New Project"
        subtitle="Each project keeps its feedback datasets, analytics, and insights isolated."
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          {createErr && (
            <div className="p-3 rounded-[var(--radius-md)] bg-[var(--sentiment-negative-bg)] border border-red-200 text-xs text-[var(--sentiment-negative)]">
              {createErr}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Project / Product Name *
            </label>
            <input
              type="text"
              required
              value={projName}
              onChange={(e) => setProjName(e.target.value)}
              placeholder="e.g., Onboarding Funnel v2"
              className="w-full px-3 py-2 text-sm bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[var(--radius-md)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Product Area
            </label>
            <input
              type="text"
              value={projArea}
              onChange={(e) => setProjArea(e.target.value)}
              placeholder="e.g., Activation & Retention"
              className="w-full px-3 py-2 text-sm bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[var(--radius-md)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={projDesc}
              onChange={(e) => setProjDesc(e.target.value)}
              placeholder="Describe the product scope or feedback sources for this project..."
              className="w-full px-3 py-2 text-sm bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[var(--radius-md)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setNewProjOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={creating || !projName.trim()}>
              {creating ? "Creating..." : "Create Project"}
            </Button>
          </div>
        </form>
      </Modal>

      <PageTour
        pathname={pathname}
        open={tourOpen}
        onClose={() => setTourOpen(false)}
      />
    </div>
  );
}
