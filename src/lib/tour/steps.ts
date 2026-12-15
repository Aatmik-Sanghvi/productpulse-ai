export interface TourStep {
  id: string;
  target?: string; // matches data-tour="..."
  title: string;
  description: string;
}

export const PAGE_TOURS: Record<string, { label: string; steps: TourStep[] }> = {
  "/overview": {
    label: "Overview",
    steps: [
      {
        id: "ov-header",
        target: "overview-header",
        title: "Project intelligence overview",
        description:
          "This dashboard summarizes customer feedback, active projects, and high-priority product issues for the currently selected project.",
      },
      {
        id: "ov-kpis",
        target: "overview-kpis",
        title: "Key metrics at a glance",
        description:
          "Track total feedback records, active isolated projects, AI-generated insights, and critical/high severity issues that need attention.",
      },
      {
        id: "ov-charts",
        target: "overview-charts",
        title: "Sentiment and recurring themes",
        description:
          "Quickly spot whether feedback skews positive, neutral, or negative, and see which themes come up most often across your sources.",
      },
      {
        id: "ov-actions",
        target: "overview-actions",
        title: "Prioritized actions and recent activity",
        description:
          "Jump straight into recommended actions ranked by impact and severity, or verify your latest ingested feedback batches.",
      },
    ],
  },
  "/projects": {
    label: "Projects",
    steps: [
      {
        id: "pr-header",
        target: "projects-header",
        title: "Isolated project workspaces",
        description:
          "Every project keeps its own feedback records, analytics, and insights strictly separated so different products never mix.",
      },
      {
        id: "pr-add",
        target: "projects-add-btn",
        title: "Create a new project",
        description:
          "Add a project for each product, feature area, or release cycle you want to analyze independently.",
      },
      {
        id: "pr-grid",
        target: "projects-grid",
        title: "Switch and monitor projects",
        description:
          "Compare feedback volume and insight counts across projects, then click Switch to Project or Open to focus your workspace.",
      },
    ],
  },
  "/sources": {
    label: "Feedback Sources",
    steps: [
      {
        id: "src-upload",
        target: "sources-upload",
        title: "Upload CSV or Excel datasets",
        description:
          "Select a source type tag and drag in one or multiple .csv, .xlsx, or .xls files. Columns like feedback, comment, or transcript are detected automatically.",
      },
      {
        id: "src-manual",
        target: "sources-manual",
        title: "Paste manual feedback or transcripts",
        description:
          "Drop in raw survey responses, support tickets, or interview notes—one entry per line—to analyze them alongside uploaded files.",
      },
      {
        id: "src-history",
        target: "sources-history",
        title: "Ingestion history",
        description:
          "Review every uploaded batch, its source type, record count, and processing status for traceability.",
      },
      {
        id: "src-preview",
        target: "sources-preview",
        title: "Normalized dataset preview",
        description:
          "Inspect individual records with their detected theme, segment, and sentiment. On mobile, rows adapt cleanly to cards.",
      },
    ],
  },
  "/insights": {
    label: "Insights",
    steps: [
      {
        id: "ins-tabs",
        target: "insights-tabs",
        title: "Filter by insight type",
        description:
          "Switch between Customer Pain Points, Root Cause Analysis, Feature Requests, and Product Improvements.",
      },
      {
        id: "ins-list",
        target: "insights-list",
        title: "Prioritized insight queue",
        description:
          "Each card surfaces priority, validation status, impact and severity scores, mention frequency, and confidence. Select any card to inspect it.",
      },
      {
        id: "ins-detail",
        target: "insights-detail",
        title: "Evidence and root cause breakdown",
        description:
          "Inspect the prioritization logic, suspected root cause, recommended action, and verbatim customer quotes tied back to their original source.",
      },
      {
        id: "ins-validate",
        target: "insights-validate",
        title: "PM review and validation",
        description:
          "ProductPulse AI supports your judgment rather than replacing it. Add review notes and mark each insight as Validated, Needs Investigation, or Rejected.",
      },
    ],
  },
  "/analytics": {
    label: "Analytics",
    steps: [
      {
        id: "an-sentiment",
        target: "analytics-sentiment",
        title: "Sentiment breakdown",
        description:
          "See the overall share of positive, neutral, and negative feedback for the active project.",
      },
      {
        id: "an-trends",
        target: "analytics-trends",
        title: "Trends over time",
        description:
          "Monitor how daily feedback volume and sentiment shift across releases or campaigns.",
      },
      {
        id: "an-themes-sources",
        target: "analytics-themes-sources",
        title: "Themes and channel mix",
        description:
          "Identify which product themes dominate feedback and which channels—surveys, tickets, reviews, or interviews—drive the most signal.",
      },
      {
        id: "an-segments",
        target: "analytics-segments",
        title: "User segment comparison",
        description:
          "Compare sentiment across customer tiers and segments to see where friction hits hardest.",
      },
    ],
  },
  "/reports": {
    label: "Reports",
    steps: [
      {
        id: "rep-actions",
        target: "reports-actions",
        title: "Export in multiple formats",
        description:
          "Download structured insights as CSV, export a multi-sheet Excel workbook (insights + raw feedback), or print directly to PDF.",
      },
      {
        id: "rep-preview",
        target: "reports-preview",
        title: "Executive report preview",
        description:
          "Review the formatted executive summary, sentiment totals, prioritized recommendations, and feature opportunities before sharing.",
      },
    ],
  },
  "/settings": {
    label: "Settings",
    steps: [
      {
        id: "set-account",
        target: "settings-account",
        title: "Account and session mode",
        description:
          "Check whether you are signed in via Google SSO through Supabase or exploring in the local Demo Workspace.",
      },
      {
        id: "set-supabase",
        target: "settings-supabase",
        title: "Supabase backend setup",
        description:
          "Verify environment configuration and follow the 3-step checklist to connect Postgres, Row-Level Security, and Google OAuth.",
      },
    ],
  },
};

export function getTourForPath(pathname: string) {
  const exact = PAGE_TOURS[pathname];
  if (exact) return { key: pathname, ...exact };
  const match = Object.keys(PAGE_TOURS).find((k) => pathname.startsWith(`${k}/`));
  if (match) return { key: match, ...PAGE_TOURS[match] };
  return null;
}
