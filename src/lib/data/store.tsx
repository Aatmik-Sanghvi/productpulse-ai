"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  DEMO_BATCHES,
  DEMO_FEEDBACK,
  DEMO_INSIGHTS,
  DEMO_PROJECTS,
  DEMO_USER,
} from "@/lib/data/demo-data";
import {
  normalizeRawRecords,
  synthesizeInsightsFromRecords,
} from "@/lib/analysis/engine";
import type {
  FeedbackRecord,
  FeedbackSourceBatch,
  Insight,
  Project,
  SourceType,
  UserProfile,
  ValidationStatus,
} from "@/types";

interface IngestInput {
  projectId: string;
  fileName: string;
  sourceType: SourceType;
  items: {
    content: string;
    source_label?: string;
    user_segment?: string;
    recorded_at?: string;
  }[];
}

interface WorkspaceContextValue {
  user: UserProfile | null;
  isDemoMode: boolean;
  isSupabaseReady: boolean;
  isLoading: boolean;
  error: string | null;
  projects: Project[];
  activeProjectId: string;
  activeProject: Project | null;
  batches: FeedbackSourceBatch[];
  feedbackRecords: FeedbackRecord[];
  insights: Insight[];
  setActiveProjectId: (id: string) => void;
  createProject: (input: {
    name: string;
    description: string;
    product_area?: string;
  }) => Promise<Project>;
  deleteProject: (projectId: string) => Promise<void>;
  ingestFeedback: (input: IngestInput) => Promise<{
    batch: FeedbackSourceBatch;
    recordsAdded: number;
    insightsGenerated: number;
  }>;
  updateInsightValidation: (
    insightId: string,
    status: ValidationStatus,
    pmNotes?: string
  ) => Promise<void>;
  deleteInsight: (insightId: string) => Promise<void>;
  deleteBatch: (batchId: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  enterDemoWorkspace: () => void;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshWorkspace: () => Promise<void>;
  resetDemoData: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(
  undefined
);

const STORAGE_KEY = "productpulse_workspace_v1";

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const supabaseReady = isSupabaseConfigured();

  const [user, setUser] = useState<UserProfile | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(!supabaseReady);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectIdState] = useState<string>("");
  const [batches, setBatches] = useState<FeedbackSourceBatch[]>([]);
  const [allFeedback, setAllFeedback] = useState<FeedbackRecord[]>([]);
  const [allInsights, setAllInsights] = useState<Insight[]>([]);

  const loadDemoData = useCallback(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setProjects(parsed.projects ?? DEMO_PROJECTS);
        setActiveProjectIdState(
          parsed.activeProjectId ?? DEMO_PROJECTS[0].id
        );
        setBatches(parsed.batches ?? DEMO_BATCHES);
        setAllFeedback(parsed.feedback ?? DEMO_FEEDBACK);
        setAllInsights(parsed.insights ?? DEMO_INSIGHTS);
        return;
      }
    } catch {
      // Fall back to default demo dataset
    }
    setProjects(DEMO_PROJECTS);
    setActiveProjectIdState(DEMO_PROJECTS[0].id);
    setBatches(DEMO_BATCHES);
    setAllFeedback(DEMO_FEEDBACK);
    setAllInsights(DEMO_INSIGHTS);
  }, []);

  const persistDemo = useCallback(
    (next: {
      projects: Project[];
      activeProjectId: string;
      batches: FeedbackSourceBatch[];
      feedback: FeedbackRecord[];
      insights: Insight[];
    }) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
    },
    []
  );

  const loadSupabaseData = useCallback(async (userId: string) => {
    const supabase = createClient();
    const [projRes, batchRes, fbRes, insRes] = await Promise.all([
      supabase.from("pp_projects").select("*").order("created_at", { ascending: false }),
      supabase
        .from("pp_feedback_batches")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("pp_feedback_records")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("pp_insights")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    if (projRes.error) throw projRes.error;
    const loadedProjects = (projRes.data ?? []) as Project[];
    setProjects(loadedProjects);
    if (loadedProjects.length > 0) {
      setActiveProjectIdState((prev) =>
        prev && loadedProjects.some((p) => p.id === prev)
          ? prev
          : loadedProjects[0].id
      );
    } else {
      setActiveProjectIdState("");
    }
    setBatches((batchRes.data ?? []) as FeedbackSourceBatch[]);
    setAllFeedback((fbRes.data ?? []) as FeedbackRecord[]);
    setAllInsights((insRes.data ?? []) as Insight[]);
    void userId;
  }, []);

  useEffect(() => {
    let mounted = true;

    async function init() {
      setIsLoading(true);
      setError(null);

      try {
        if (supabaseReady) {
          setIsDemoMode(false);
          const supabase = createClient();
          const { data } = await supabase.auth.getUser();
          if (data.user && mounted) {
            setUser({
              id: data.user.id,
              email: data.user.email ?? "",
              full_name:
                data.user.user_metadata?.full_name ||
                data.user.email?.split("@")[0] ||
                "Product Manager",
              avatar_url: data.user.user_metadata?.avatar_url ?? null,
              workspace_name: "Supabase Workspace",
            });
            await loadSupabaseData(data.user.id);
          } else if (mounted) {
            setUser(null);
            setProjects([]);
            setActiveProjectIdState("");
            setBatches([]);
            setAllFeedback([]);
            setAllInsights([]);
          }
          return;
        }

        // Demo mode initialization (only when Supabase is not configured)
        if (mounted) {
          loadDemoData();
          const demoFlag = localStorage.getItem("productpulse_demo_authed");
          if (demoFlag === "1") {
            setUser(DEMO_USER);
          }
          setIsDemoMode(true);
        }
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error ? err.message : "Failed to load workspace"
          );
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    init();
    return () => {
      mounted = false;
    };
  }, [supabaseReady, loadSupabaseData, loadDemoData]);

  const setActiveProjectId = useCallback(
    (id: string) => {
      setActiveProjectIdState(id);
      if (isDemoMode) {
        persistDemo({
          projects,
          activeProjectId: id,
          batches,
          feedback: allFeedback,
          insights: allInsights,
        });
      }
    },
    [isDemoMode, projects, batches, allFeedback, allInsights, persistDemo]
  );

  const createProject = useCallback(
    async (input: {
      name: string;
      description: string;
      product_area?: string;
    }) => {
      const now = new Date().toISOString();
      const userId = user?.id ?? DEMO_USER.id;

      if (!isDemoMode && supabaseReady && user) {
        const supabase = createClient();
        const { data, error: insertErr } = await supabase
          .from("pp_projects")
          .insert({
            user_id: user.id,
            name: input.name,
            description: input.description,
            product_area: input.product_area || "Core Product",
          })
          .select()
          .single();

        if (insertErr) {
          const msg = insertErr.message || "Failed to create project in Supabase.";
          if (insertErr.code === "PGRST205" || insertErr.code === "42P01") {
            throw new Error(
              `Table public.pp_projects was not found (${insertErr.code}). Run supabase/migrations/001_initial_schema.sql in Supabase SQL Editor.`
            );
          }
          throw new Error(
            insertErr.code ? `${msg} (${insertErr.code})` : msg
          );
        }
        const created = data as Project;
        setProjects((prev) => [created, ...prev]);
        setActiveProjectIdState(created.id);
        return created;
      }

      const created: Project = {
        id: `proj-${crypto.randomUUID().slice(0, 8)}`,
        user_id: userId,
        name: input.name,
        description: input.description,
        product_area: input.product_area || "Core Product",
        created_at: now,
        updated_at: now,
      };
      const nextProjects = [created, ...projects];
      setProjects(nextProjects);
      setActiveProjectIdState(created.id);
      persistDemo({
        projects: nextProjects,
        activeProjectId: created.id,
        batches,
        feedback: allFeedback,
        insights: allInsights,
      });
      return created;
    },
    [user, isDemoMode, supabaseReady, projects, batches, allFeedback, allInsights, persistDemo]
  );

  const deleteProject = useCallback(
    async (projectId: string) => {
      if (!isDemoMode && supabaseReady && user) {
        const supabase = createClient();
        // Child batches, records, and insights cascade delete via FK
        const { error: delErr } = await supabase
          .from("pp_projects")
          .delete()
          .eq("id", projectId);
        if (delErr) {
          throw new Error(delErr.message || "Failed to delete project.");
        }
      }

      const nextProjects = projects.filter((p) => p.id !== projectId);
      const nextBatches = batches.filter((b) => b.project_id !== projectId);
      const nextFeedback = allFeedback.filter((f) => f.project_id !== projectId);
      const nextInsights = allInsights.filter((i) => i.project_id !== projectId);
      const nextActiveId =
        activeProjectId === projectId
          ? (nextProjects[0]?.id ?? "")
          : activeProjectId;

      setProjects(nextProjects);
      setBatches(nextBatches);
      setAllFeedback(nextFeedback);
      setAllInsights(nextInsights);
      setActiveProjectIdState(nextActiveId);

      if (isDemoMode) {
        persistDemo({
          projects: nextProjects,
          activeProjectId: nextActiveId,
          batches: nextBatches,
          feedback: nextFeedback,
          insights: nextInsights,
        });
      }
    },
    [
      isDemoMode,
      supabaseReady,
      user,
      projects,
      batches,
      allFeedback,
      allInsights,
      activeProjectId,
      persistDemo,
    ]
  );

  const ingestFeedback = useCallback(
    async (input: IngestInput) => {
      const userId = user?.id ?? DEMO_USER.id;
      const batchId = crypto.randomUUID();
      const now = new Date().toISOString();

      const normalized = normalizeRawRecords(
        input.items,
        input.projectId,
        batchId,
        userId,
        input.sourceType
      );

      const newBatch: FeedbackSourceBatch = {
        id: batchId,
        project_id: input.projectId,
        user_id: userId,
        file_name: input.fileName,
        source_type: input.sourceType,
        record_count: normalized.length,
        status: "completed",
        created_at: now,
      };

      const generatedInsights = synthesizeInsightsFromRecords(
        normalized,
        input.projectId,
        userId
      );

      if (!isDemoMode && supabaseReady && user) {
        const supabase = createClient();
        const { error: batchErr } = await supabase
          .from("pp_feedback_batches")
          .insert(newBatch);
        if (batchErr) throw batchErr;

        if (normalized.length > 0) {
          const { error: fbErr } = await supabase
            .from("pp_feedback_records")
            .insert(normalized);
          if (fbErr) throw fbErr;
        }

        if (generatedInsights.length > 0) {
          const { error: insErr } = await supabase
            .from("pp_insights")
            .insert(generatedInsights);
          if (insErr) throw insErr;
        }
      }

      const nextBatches = [newBatch, ...batches];
      const nextFeedback = [...normalized, ...allFeedback];
      const nextInsights = [...generatedInsights, ...allInsights];

      setBatches(nextBatches);
      setAllFeedback(nextFeedback);
      setAllInsights(nextInsights);

      if (isDemoMode) {
        persistDemo({
          projects,
          activeProjectId,
          batches: nextBatches,
          feedback: nextFeedback,
          insights: nextInsights,
        });
      }

      return {
        batch: newBatch,
        recordsAdded: normalized.length,
        insightsGenerated: generatedInsights.length,
      };
    },
    [
      user,
      isDemoMode,
      supabaseReady,
      batches,
      allFeedback,
      allInsights,
      projects,
      activeProjectId,
      persistDemo,
    ]
  );

  const updateInsightValidation = useCallback(
    async (insightId: string, status: ValidationStatus, pmNotes?: string) => {
      const now = new Date().toISOString();

      if (!isDemoMode && supabaseReady && user) {
        const supabase = createClient();
        const updatePayload: Record<string, unknown> = {
          validation_status: status,
          updated_at: now,
        };
        if (pmNotes !== undefined) {
          updatePayload.pm_notes = pmNotes;
        }
        const { error: upErr } = await supabase
          .from("pp_insights")
          .update(updatePayload)
          .eq("id", insightId);
        if (upErr) throw upErr;
      }

      const nextInsights = allInsights.map((ins) =>
        ins.id === insightId
          ? {
              ...ins,
              validation_status: status,
              pm_notes: pmNotes !== undefined ? pmNotes : ins.pm_notes,
              updated_at: now,
            }
          : ins
      );
      setAllInsights(nextInsights);

      if (isDemoMode) {
        persistDemo({
          projects,
          activeProjectId,
          batches,
          feedback: allFeedback,
          insights: nextInsights,
        });
      }
    },
    [
      isDemoMode,
      supabaseReady,
      user,
      allInsights,
      projects,
      activeProjectId,
      batches,
      allFeedback,
      persistDemo,
    ]
  );

  const deleteInsight = useCallback(
    async (insightId: string) => {
      if (!isDemoMode && supabaseReady && user) {
        const supabase = createClient();
        const { error: delErr } = await supabase
          .from("pp_insights")
          .delete()
          .eq("id", insightId);
        if (delErr) {
          throw new Error(delErr.message || "Failed to delete insight.");
        }
      }

      const nextInsights = allInsights.filter((ins) => ins.id !== insightId);
      setAllInsights(nextInsights);

      if (isDemoMode) {
        persistDemo({
          projects,
          activeProjectId,
          batches,
          feedback: allFeedback,
          insights: nextInsights,
        });
      }
    },
    [
      isDemoMode,
      supabaseReady,
      user,
      allInsights,
      projects,
      activeProjectId,
      batches,
      allFeedback,
      persistDemo,
    ]
  );

  const deleteBatch = useCallback(
    async (batchId: string) => {
      if (!isDemoMode && supabaseReady && user) {
        const supabase = createClient();
        // Delete child feedback records for this batch first, then the batch row
        const { error: fbDelErr } = await supabase
          .from("pp_feedback_records")
          .delete()
          .eq("batch_id", batchId);
        if (fbDelErr) {
          throw new Error(
            fbDelErr.message || "Failed to delete batch feedback records."
          );
        }
        const { error: batchDelErr } = await supabase
          .from("pp_feedback_batches")
          .delete()
          .eq("id", batchId);
        if (batchDelErr) {
          throw new Error(
            batchDelErr.message || "Failed to delete upload batch."
          );
        }
      }

      const nextBatches = batches.filter((b) => b.id !== batchId);
      const nextFeedback = allFeedback.filter((f) => f.batch_id !== batchId);
      setBatches(nextBatches);
      setAllFeedback(nextFeedback);

      if (isDemoMode) {
        persistDemo({
          projects,
          activeProjectId,
          batches: nextBatches,
          feedback: nextFeedback,
          insights: allInsights,
        });
      }
    },
    [
      isDemoMode,
      supabaseReady,
      user,
      batches,
      allFeedback,
      allInsights,
      projects,
      activeProjectId,
      persistDemo,
    ]
  );

  const signInWithGoogle = useCallback(async () => {
    if (!supabaseReady) {
      localStorage.setItem("productpulse_demo_authed", "1");
      loadDemoData();
      setUser(DEMO_USER);
      setIsDemoMode(true);
      return;
    }
    const supabase = createClient();
    const { error: authErr } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/overview`,
      },
    });
    if (authErr) throw authErr;
  }, [supabaseReady, loadDemoData]);

  const enterDemoWorkspace = useCallback(() => {
    localStorage.setItem("productpulse_demo_authed", "1");
    loadDemoData();
    setUser(DEMO_USER);
    setIsDemoMode(true);
  }, [loadDemoData]);

  const signOut = useCallback(async () => {
    if (!isDemoMode && supabaseReady) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    localStorage.removeItem("productpulse_demo_authed");
    setUser(null);
    setProjects([]);
    setActiveProjectIdState("");
    setBatches([]);
    setAllFeedback([]);
    setAllInsights([]);
  }, [isDemoMode, supabaseReady]);

  const deleteAccount = useCallback(async () => {
    if (!isDemoMode && supabaseReady) {
      const res = await fetch("/api/account/delete", {
        method: "POST",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete account.");
      }
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
    localStorage.removeItem("productpulse_demo_authed");
    setUser(null);
    setProjects([]);
    setActiveProjectIdState("");
    setBatches([]);
    setAllFeedback([]);
    setAllInsights([]);
  }, [isDemoMode, supabaseReady]);

  const refreshWorkspace = useCallback(async () => {
    if (isDemoMode || !supabaseReady || !user) return;
    try {
      await loadSupabaseData(user.id);
    } catch {
      // Ignore silent background poll failures
    }
  }, [isDemoMode, supabaseReady, user, loadSupabaseData]);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setProjects(DEMO_PROJECTS);
    setActiveProjectIdState(DEMO_PROJECTS[0].id);
    setBatches(DEMO_BATCHES);
    setAllFeedback(DEMO_FEEDBACK);
    setAllInsights(DEMO_INSIGHTS);
  }, []);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null,
    [projects, activeProjectId]
  );

  const projectBatches = useMemo(
    () =>
      activeProject
        ? batches.filter((b) => b.project_id === activeProject.id)
        : [],
    [batches, activeProject]
  );

  const projectFeedback = useMemo(
    () =>
      activeProject
        ? allFeedback.filter((f) => f.project_id === activeProject.id)
        : [],
    [allFeedback, activeProject]
  );

  const projectInsights = useMemo(
    () =>
      activeProject
        ? allInsights.filter((i) => i.project_id === activeProject.id)
        : [],
    [allInsights, activeProject]
  );

  const projectsWithCounts = useMemo(
    () =>
      projects.map((p) => ({
        ...p,
        feedback_count: allFeedback.filter((f) => f.project_id === p.id).length,
        insight_count: allInsights.filter((i) => i.project_id === p.id).length,
      })),
    [projects, allFeedback, allInsights]
  );

  return (
    <WorkspaceContext.Provider
      value={{
        user,
        isDemoMode,
        isSupabaseReady: supabaseReady,
        isLoading,
        error,
        projects: projectsWithCounts,
        activeProjectId: activeProject?.id ?? "",
        activeProject,
        batches: projectBatches,
        feedbackRecords: projectFeedback,
        insights: projectInsights,
        setActiveProjectId,
        createProject,
        deleteProject,
        ingestFeedback,
        updateInsightValidation,
        deleteInsight,
        deleteBatch,
        signInWithGoogle,
        enterDemoWorkspace,
        signOut,
        deleteAccount,
        refreshWorkspace,
        resetDemoData,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used within a WorkspaceProvider");
  }
  return ctx;
}
