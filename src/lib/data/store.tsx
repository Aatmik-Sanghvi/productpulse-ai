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
  signInWithGoogle: () => Promise<void>;
  enterDemoWorkspace: () => void;
  signOut: () => Promise<void>;
  resetDemoData: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(
  undefined
);

const STORAGE_KEY = "productpulse_workspace_v1";

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const supabaseReady = isSupabaseConfigured();

  const [user, setUser] = useState<UserProfile | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [projects, setProjects] = useState<Project[]>(DEMO_PROJECTS);
  const [activeProjectId, setActiveProjectIdState] = useState<string>(
    DEMO_PROJECTS[0].id
  );
  const [batches, setBatches] = useState<FeedbackSourceBatch[]>(DEMO_BATCHES);
  const [allFeedback, setAllFeedback] =
    useState<FeedbackRecord[]>(DEMO_FEEDBACK);
  const [allInsights, setAllInsights] = useState<Insight[]>(DEMO_INSIGHTS);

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
      supabase.from("projects").select("*").order("created_at", { ascending: false }),
      supabase
        .from("feedback_batches")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("feedback_records")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("insights")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    if (projRes.error) throw projRes.error;
    const loadedProjects = (projRes.data ?? []) as Project[];
    setProjects(loadedProjects);
    if (loadedProjects.length > 0) {
      setActiveProjectIdState(loadedProjects[0].id);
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
            setIsDemoMode(false);
            await loadSupabaseData(data.user.id);
            setIsLoading(false);
            return;
          }
        }

        // Demo mode initialization from localStorage
        if (mounted) {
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
          }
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
  }, [supabaseReady, loadSupabaseData]);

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
          .from("projects")
          .insert({
            user_id: user.id,
            name: input.name,
            description: input.description,
            product_area: input.product_area || "Core Product",
          })
          .select()
          .single();

        if (insertErr) throw insertErr;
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
          .from("feedback_batches")
          .insert(newBatch);
        if (batchErr) throw batchErr;

        if (normalized.length > 0) {
          const { error: fbErr } = await supabase
            .from("feedback_records")
            .insert(normalized);
          if (fbErr) throw fbErr;
        }

        if (generatedInsights.length > 0) {
          const { error: insErr } = await supabase
            .from("insights")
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
          .from("insights")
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

  const signInWithGoogle = useCallback(async () => {
    if (!supabaseReady) {
      localStorage.setItem("productpulse_demo_authed", "1");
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
  }, [supabaseReady]);

  const enterDemoWorkspace = useCallback(() => {
    localStorage.setItem("productpulse_demo_authed", "1");
    setUser(DEMO_USER);
    setIsDemoMode(true);
  }, []);

  const signOut = useCallback(async () => {
    if (!isDemoMode && supabaseReady) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    localStorage.removeItem("productpulse_demo_authed");
    setUser(null);
  }, [isDemoMode, supabaseReady]);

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
        ingestFeedback,
        updateInsightValidation,
        signInWithGoogle,
        enterDemoWorkspace,
        signOut,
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
