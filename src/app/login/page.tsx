"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { useWorkspace } from "@/lib/data/store";
import { ProductPulseLogo } from "@/components/domain/Logo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function LoginPage() {
  const router = useRouter();
  const { signInWithGoogle, enterDemoWorkspace, isSupabaseReady } =
    useWorkspace();
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setErr(null);
    try {
      await signInWithGoogle();
      if (!isSupabaseReady) {
        router.push("/overview");
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to sign in with Google");
      setLoading(false);
    }
  };

  const handleDemo = () => {
    enterDemoWorkspace();
    router.push("/overview");
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <ProductPulseLogo />
          <h1 className="text-xl sm:text-2xl font-semibold text-[var(--text-primary)] mt-5 tracking-tight">
            Sign in to ProductPulse AI
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5 max-w-sm">
            Turn customer feedback, surveys, and transcripts into evidence-backed
            product decisions.
          </p>
        </div>

        <Card className="p-6 sm:p-7 space-y-5">
          {err && (
            <div className="p-3 rounded-[var(--radius-md)] bg-[var(--sentiment-negative-bg)] border border-red-200 text-xs text-[var(--sentiment-negative)]">
              {err}
            </div>
          )}

          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 px-4 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-[var(--radius-md)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors cursor-pointer disabled:opacity-60"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>{loading ? "Redirecting to Google..." : "Continue with Google"}</span>
          </button>

          {!isSupabaseReady && (
            <>
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-[var(--border-default)]" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-[var(--bg-surface)] px-2 text-[var(--text-muted)]">
                    or explore immediately
                  </span>
                </div>
              </div>

              <Button
                variant="primary"
                className="w-full"
                onClick={handleDemo}
              >
                Launch Interactive Demo Workspace
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </Button>
            </>
          )}

          <div className="pt-2 space-y-2 border-t border-[var(--border-default)]">
            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <ShieldCheck className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <span>
                {isSupabaseReady
                  ? "Supabase Auth & Row-Level Security active"
                  : "Configure .env.local to enable live Supabase Google SSO"}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <CheckCircle2 className="w-4 h-4 text-[var(--sentiment-positive)] shrink-0" />
              <span>Isolated per-project datasets, analytics & PDF exports</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
