import type {
  FeedbackRecord,
  Insight,
  InsightCategory,
  PriorityLevel,
  Sentiment,
  SourceType,
} from "@/types";

const NEGATIVE_KEYWORDS = [
  "slow",
  "crash",
  "bug",
  "broken",
  "fail",
  "error",
  "confusing",
  "hard",
  "frustrat",
  "timeout",
  "freeze",
  "missing",
  "impossible",
  "stuck",
  "lag",
  "unusable",
  "drop",
  "issue",
  "problem",
  "disappoint",
  "terrible",
  "awful",
  "unable",
  "cannot",
  "can't",
  "doesn't work",
];

const POSITIVE_KEYWORDS = [
  "love",
  "great",
  "fast",
  "clean",
  "easy",
  "intuitive",
  "helpful",
  "smooth",
  "awesome",
  "excellent",
  "works well",
  "saved time",
  "seamless",
  "clear",
  "reliable",
];

const THEME_RULES: {
  theme: string;
  category: string;
  keywords: string[];
  insightCategory: InsightCategory;
  rootCauseHint: string;
  actionHint: string;
}[] = [
  {
    theme: "Onboarding & Setup",
    category: "Activation",
    keywords: ["onboard", "setup", "first time", "tutorial", "import", "sso", "login", "signup", "getting started"],
    insightCategory: "pain_point",
    rootCauseHint: "Multi-step initial configuration lacks guided defaults and inline validation.",
    actionHint: "Introduce a 3-step interactive setup checklist with sample templates and inline validation.",
  },
  {
    theme: "Performance & Latency",
    category: "Reliability",
    keywords: ["slow", "lag", "latency", "timeout", "freeze", "loading", "crash", "performance", "hang"],
    insightCategory: "root_cause",
    rootCauseHint: "Unpaginated dataset queries and synchronous processing block the main render thread.",
    actionHint: "Move heavy aggregation to background workers, add streaming pagination, and cache hot queries.",
  },
  {
    theme: "Reporting & Export",
    category: "Analytics",
    keywords: ["export", "pdf", "csv", "excel", "report", "share", "chart", "download", "deck"],
    insightCategory: "feature_request",
    rootCauseHint: "Stakeholders need executive-ready artifacts outside the app without manual screenshots.",
    actionHint: "Ship one-click branded PDF & Excel exports with customizable executive summaries.",
  },
  {
    theme: "Mobile Experience",
    category: "Usability",
    keywords: ["mobile", "phone", "tablet", "responsive", "small screen", "ios", "android", "scroll", "drawer"],
    insightCategory: "improvement",
    rootCauseHint: "Dense desktop tables and fixed sidebars overflow on viewports under 768px.",
    actionHint: "Adopt responsive card-stack fallbacks for tables and a collapsible mobile navigation drawer.",
  },
  {
    theme: "Integrations & API",
    category: "Ecosystem",
    keywords: ["slack", "jira", "linear", "webhook", "api", "zapier", "hubspot", "zendesk", "intercom", "sync"],
    insightCategory: "feature_request",
    rootCauseHint: "Teams manually copy feedback and insights between their ticketing and roadmap tools.",
    actionHint: "Build two-way webhooks and native connectors for Slack, Linear, and Zendesk.",
  },
  {
    theme: "Search & Filtering",
    category: "Discovery",
    keywords: ["search", "filter", "sort", "find", "tag", "segment", "date range"],
    insightCategory: "improvement",
    rootCauseHint: "Flat list views make it difficult to slice feedback by customer tier or timeframe.",
    actionHint: "Add faceted filtering by sentiment, source, segment, and saved filter views.",
  },
  {
    theme: "Pricing & Billing",
    category: "Commercial",
    keywords: ["price", "pricing", "plan", "billing", "invoice", "seat", "cost", "expensive", "tier"],
    insightCategory: "pain_point",
    rootCauseHint: "Per-seat pricing creates friction for occasional stakeholder viewers.",
    actionHint: "Introduce free read-only stakeholder viewer seats and transparent usage tiers.",
  },
];

export function classifySentiment(text: string): Sentiment {
  const lower = text.toLowerCase();
  let neg = 0;
  let pos = 0;
  for (const kw of NEGATIVE_KEYWORDS) {
    if (lower.includes(kw)) neg++;
  }
  for (const kw of POSITIVE_KEYWORDS) {
    if (lower.includes(kw)) pos++;
  }
  if (neg > pos) return "negative";
  if (pos > neg) return "positive";
  return "neutral";
}

export function classifyTheme(text: string) {
  const lower = text.toLowerCase();
  for (const rule of THEME_RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      return rule;
    }
  }
  return {
    theme: "General Workflow",
    category: "Core UX",
    keywords: [],
    insightCategory: "improvement" as InsightCategory,
    rootCauseHint: "Recurring workflow friction reported across multiple customer touchpoints.",
    actionHint: "Review top verbatim quotes with design and engineering to streamline the core flow.",
  };
}

export function normalizeRawRecords(
  rawItems: { content: string; source_label?: string; user_segment?: string; recorded_at?: string }[],
  projectId: string,
  batchId: string,
  userId: string,
  sourceType: SourceType
): FeedbackRecord[] {
  const now = new Date().toISOString();
  return rawItems
    .map((item) => item.content.trim())
    .filter((text) => text.length > 3)
    .map((text, idx) => {
      const original = rawItems[idx];
      const sentiment = classifySentiment(text);
      const themeInfo = classifyTheme(text);
      return {
        id: crypto.randomUUID(),
        project_id: projectId,
        batch_id: batchId,
        user_id: userId,
        content: text,
        source_type: sourceType,
        source_label: original?.source_label || `${sourceType.replace("_", " ")} upload`,
        sentiment,
        category: themeInfo.category,
        theme: themeInfo.theme,
        user_segment: original?.user_segment || "General",
        recorded_at: original?.recorded_at || now,
        created_at: now,
      };
    });
}

export function synthesizeInsightsFromRecords(
  records: FeedbackRecord[],
  projectId: string,
  userId: string
): Insight[] {
  if (records.length === 0) return [];

  const grouped = new Map<string, FeedbackRecord[]>();
  for (const r of records) {
    const existing = grouped.get(r.theme) || [];
    existing.push(r);
    grouped.set(r.theme, existing);
  }

  const now = new Date().toISOString();
  const insights: Insight[] = [];

  for (const [theme, group] of grouped.entries()) {
    const rule = THEME_RULES.find((r) => r.theme === theme);
    const negCount = group.filter((g) => g.sentiment === "negative").length;
    const freq = group.length;
    const negRatio = negCount / freq;

    let priority: PriorityLevel = "medium";
    if (freq >= 4 && negRatio >= 0.5) priority = "critical";
    else if (freq >= 3 || negRatio >= 0.6) priority = "high";
    else if (freq === 1 && negRatio === 0) priority = "low";

    const impactScore = Math.min(10, Math.max(3, Math.round(4 + freq * 1.1 + negRatio * 2)));
    const severityScore = Math.min(10, Math.max(2, Math.round(3 + negRatio * 6)));
    const confidence = Math.min(96, 62 + freq * 6);

    const category: InsightCategory =
      negRatio >= 0.5
        ? rule?.insightCategory === "root_cause"
          ? "root_cause"
          : "pain_point"
        : rule?.insightCategory || "improvement";

    const sourceCounts = new Map<string, number>();
    for (const item of group) {
      sourceCounts.set(item.source_type, (sourceCounts.get(item.source_type) || 0) + 1);
    }

    insights.push({
      id: crypto.randomUUID(),
      project_id: projectId,
      user_id: userId,
      title: `${theme}: ${
        category === "pain_point"
          ? "Recurring customer friction"
          : category === "root_cause"
            ? "Underlying bottleneck detected"
            : category === "feature_request"
              ? "High-demand capability request"
              : "Workflow enhancement opportunity"
      }`,
      description: `Synthesized from ${freq} feedback ${freq === 1 ? "record" : "records"} (${Math.round(
        negRatio * 100
      )}% negative sentiment) mentioning ${theme.toLowerCase()}.`,
      category,
      priority,
      impact_score: impactScore,
      severity_score: severityScore,
      frequency_count: freq,
      confidence,
      root_cause:
        rule?.rootCauseHint ||
        "Multiple users encountered friction in the same workflow step.",
      recommended_action:
        rule?.actionHint ||
        "Prioritize targeted UX and engineering improvements in the upcoming sprint.",
      prioritization_rationale: `Ranked ${priority.toUpperCase()} based on ${freq} mentions, ${Math.round(
        negRatio * 100
      )}% negative sentiment, Impact ${impactScore}/10, and Severity ${severityScore}/10.`,
      validation_status: "pending",
      evidence_examples: group.slice(0, 4).map((g) => ({
        id: g.id,
        quote: g.content,
        source_type: g.source_type,
        source_label: g.source_label,
        sentiment: g.sentiment,
        recorded_at: g.recorded_at,
        user_segment: g.user_segment || undefined,
      })),
      source_breakdown: Array.from(sourceCounts.entries()).map(([source, count]) => ({
        source,
        count,
      })),
      created_at: now,
      updated_at: now,
    });
  }

  return insights.sort((a, b) => b.impact_score * b.severity_score - a.impact_score * a.severity_score);
}
