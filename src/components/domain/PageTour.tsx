"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { getTourForPath } from "@/lib/tour/steps";
import { Button } from "@/components/ui/Button";

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

const STORAGE_PREFIX = "productpulse_tour_seen_";

export function PageTour({
  pathname,
  open,
  onClose,
}: {
  pathname: string;
  open: boolean;
  onClose: () => void;
}) {
  const tour = getTourForPath(pathname);
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  const steps = tour?.steps ?? [];
  const currentStep = steps[stepIndex] ?? null;

  const markSeen = useCallback(() => {
    if (!tour) return;
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${tour.key}`, "1");
    } catch {
      // Ignore storage errors
    }
  }, [tour]);

  const finishTour = useCallback(() => {
    markSeen();
    setStepIndex(0);
    setTargetRect(null);
    onClose();
  }, [markSeen, onClose]);

  useEffect(() => {
    setStepIndex(0);
  }, [pathname, open]);

  useEffect(() => {
    const checkViewport = () => setIsMobile(window.innerWidth < 640);
    checkViewport();
    window.addEventListener("resize", checkViewport);
    return () => window.removeEventListener("resize", checkViewport);
  }, []);

  const updateRect = useCallback(() => {
    if (!open || !currentStep?.target) {
      setTargetRect(null);
      return;
    }
    const el = document.querySelector<HTMLElement>(
      `[data-tour="${currentStep.target}"]`
    );
    if (!el) {
      setTargetRect(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    setTargetRect({
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
    });
  }, [open, currentStep]);

  useEffect(() => {
    if (!open || !currentStep) return;

    if (currentStep.target) {
      const el = document.querySelector<HTMLElement>(
        `[data-tour="${currentStep.target}"]`
      );
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }

    const t1 = setTimeout(updateRect, 80);
    const t2 = setTimeout(updateRect, 350);
    window.addEventListener("scroll", updateRect, true);
    window.addEventListener("resize", updateRect);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener("scroll", updateRect, true);
      window.removeEventListener("resize", updateRect);
    };
  }, [open, currentStep, updateRect]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finishTour();
      if (e.key === "ArrowRight") {
        if (stepIndex < steps.length - 1) setStepIndex((s) => s + 1);
        else finishTour();
      }
      if (e.key === "ArrowLeft" && stepIndex > 0) {
        setStepIndex((s) => s - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, stepIndex, steps.length, finishTour]);

  if (!open || !tour || !currentStep) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;
  const progressPct = Math.round(((stepIndex + 1) / steps.length) * 100);

  // Compute desktop popover position relative to target element
  const popoverStyle: React.CSSProperties = {};
  if (!isMobile && targetRect) {
    const gap = 12;
    const popoverWidth = 340;
    const estimatedHeight = 200;
    const fitsBelow =
      targetRect.top + targetRect.height + gap + estimatedHeight <
      window.innerHeight - 16;

    const top = fitsBelow
      ? targetRect.top + targetRect.height + gap
      : Math.max(16, targetRect.top - estimatedHeight - gap);

    const left = Math.min(
      Math.max(16, targetRect.left),
      window.innerWidth - popoverWidth - 16
    );

    popoverStyle.top = `${top}px`;
    popoverStyle.left = `${left}px`;
    popoverStyle.width = `${popoverWidth}px`;
  }

  return (
    <div
      className="fixed inset-0 z-[70]"
      role="dialog"
      aria-modal="true"
      aria-label={`${tour.label} page tour`}
    >
      {/* Dimmed backdrop — clickable to dismiss */}
      <div
        className="absolute inset-0 bg-slate-900/35 transition-opacity duration-150"
        onClick={finishTour}
      />

      {/* Target highlight cutout ring */}
      {targetRect && (
        <div
          className="fixed rounded-[var(--radius-lg)] border-2 border-[var(--accent-primary)] shadow-[0_0_0_4px_rgba(15,118,110,0.18)] pointer-events-none transition-[top,left,width,height] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            top: Math.max(4, targetRect.top - 4),
            left: Math.max(4, targetRect.left - 4),
            width: Math.min(window.innerWidth - 8, targetRect.width + 8),
            height: Math.min(window.innerHeight - 8, targetRect.height + 8),
          }}
        />
      )}

      {/* Tour Card (bottom sheet on mobile, anchored popover on desktop) */}
      <div
        className={
          isMobile || !targetRect
            ? "fixed bottom-4 left-4 right-4 sm:bottom-auto sm:top-1/2 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-[360px] bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[var(--radius-lg)] shadow-[var(--shadow-md)] p-5 z-10"
            : "fixed bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[var(--radius-lg)] shadow-[var(--shadow-md)] p-5 z-10 transition-[top,left] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
        }
        style={!isMobile && targetRect ? popoverStyle : undefined}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[var(--accent-primary)]">
              {tour.label} tour ·{" "}
              <span className="font-mono-num">
                {stepIndex + 1}/{steps.length}
              </span>
            </p>
            <h3 className="text-sm font-medium text-[var(--text-primary)]">
              {currentStep.title}
            </h3>
          </div>
          <button
            onClick={finishTour}
            aria-label="Close tour"
            className="p-1 rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-[var(--text-secondary)] mt-2">
          {currentStep.description}
        </p>

        {/* Progress bar */}
        <div className="h-1 w-full bg-[var(--bg-surface-subtle)] rounded-full overflow-hidden mt-4">
          <div
            className="h-full bg-[var(--accent-primary)] transition-[width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Footer controls */}
        <div className="flex items-center justify-between gap-2 mt-4">
          <button
            onClick={finishTour}
            className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            Skip tour
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setStepIndex((s) => s - 1)}
              >
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
                Back
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                if (isLast) finishTour();
                else setStepIndex((s) => s + 1);
              }}
            >
              {isLast ? "Done" : "Next"}
              {!isLast && (
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function hasSeenTour(pathname: string): boolean {
  const tour = getTourForPath(pathname);
  if (!tour) return true;
  try {
    return localStorage.getItem(`${STORAGE_PREFIX}${tour.key}`) === "1";
  } catch {
    return true;
  }
}
