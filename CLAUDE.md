# ProductPulse AI — Design System & Figma MCP Rules (`CLAUDE.md`)

> **Workspace Status:** Greenfield specification. At the time of creation, only [`Plan.md`](./Plan.md) and [`Design.md`](./Design.md) exist in this repository. No application source code or Figma file is present yet. The rules below translate the product and UI/UX requirements into a concrete target architecture for Figma design creation and Figma-to-code integration via MCP.

---

## Product Context (from `Plan.md` & `Design.md`)

**ProductPulse AI** is an AI-powered product intelligence platform that transforms unstructured customer feedback (CSV/Excel uploads, manual text, surveys, reviews, support tickets, interview transcripts) into evidence-backed, prioritized product insights.

- **Core principle:** Decision-support system, not an autonomous decision-maker. PMs must be able to inspect evidence, understand prioritization logic (impact, severity, frequency, confidence), and validate/reject/flag insights.
- **11 Required Screens:**
  1. Login (Google SSO)
  2. Overview Dashboard
  3. Project Creation
  4. Project Details (isolated per-project data & insights)
  5. Feedback Ingestion (drag-and-drop CSV/Excel, manual text, source type, progress, history)
  6. Dataset Preview
  7. Analytics (sentiment, categories, themes, frequency, trends, sources, segments)
  8. AI-Generated Insights (Pain Points, Root Cause Analysis, Feature Requests, Improvement Opportunities)
  9. Insight Details & Evidence (examples, source refs, root cause, recommended action, PM validation status)
  10. Reports & Export (PDF preview/download, CSV/Excel export)
  11. Settings
- **Required UI States:** Every screen and data widget must support **loading**, **empty**, **error**, and **successful analysis** states.

---

## Design System Structure

### 1. Token Definitions

Tokens should be defined as **CSS Custom Properties** in `src/styles/tokens.css` and mapped into Tailwind CSS theme variables so Figma Variables (Collections: `Primitives`, `Semantic`, `DataViz`) map 1:1 to code.

#### Visual Direction Rules (Strict)
- **No generic AI purple/blue gradients.** Avoid decorative gradients on cards, headers, buttons, or hero backgrounds.
- **Neutral-first surfaces:** Crisp light-neutral canvas with elevated white cards and subtle 1px borders.
- **Outcome-driven color:** Use a single restrained primary accent for navigation/primary actions, and reserve saturated colors strictly for **semantic meaning** (sentiment, priority, severity, validation status) and **chart series**.

#### Recommended Token Structure (`src/styles/tokens.css`)

```css
:root {
  /* === Neutral Surfaces & Borders === */
  --bg-canvas: #F8FAFC;
  --bg-surface: #FFFFFF;
  --bg-surface-subtle: #F1F5F9;
  --bg-sidebar: #FFFFFF;
  --border-default: #E2E8F0;
  --border-strong: #CBD5E1;

  /* === Typography === */
  --text-primary: #0F172A;
  --text-secondary: #475569;
  --text-muted: #64748B;
  --text-inverse: #FFFFFF;

  /* === Primary Brand Accent (Non-gradient, Professional SaaS) === */
  --accent-primary: #0F766E;       /* Deep Teal */
  --accent-primary-hover: #115E59;
  --accent-primary-subtle: #CCFBF1;

  /* === Semantic: Sentiment === */
  --sentiment-positive: #16A34A;
  --sentiment-positive-bg: #DCFCE7;
  --sentiment-neutral: #64748B;
  --sentiment-neutral-bg: #F1F5F9;
  --sentiment-negative: #DC2626;
  --sentiment-negative-bg: #FEE2E2;

  /* === Semantic: Priority & Severity === */
  --priority-critical: #B91C1C;
  --priority-critical-bg: #FEE2E2;
  --priority-high: #D97706;
  --priority-high-bg: #FEF3C7;
  --priority-medium: #0284C7;
  --priority-medium-bg: #E0F2FE;
  --priority-low: #475569;
  --priority-low-bg: #F1F5F9;

  /* === Semantic: Insight Validation Status === */
  --status-validated: #15803D;
  --status-rejected: #64748B;
  --status-investigate: #B45309;

  /* === Spacing & Radii === */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;
  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 12px;
}
```

#### Figma MCP Integration Rule
- When reading Figma variables via `get_variable_defs`, map Figma color/spacing/typography variables directly to the CSS custom properties above—never hardcode hex values in component files.

---

### 2. Component Library

UI components should live under `src/components/` and follow a **two-tier architecture**:

1. **`src/components/ui/` (Primitives):** Stateless, accessible base components (Button, Card, Badge, Input, Select, Table, Tabs, Modal, Drawer, Skeleton, EmptyState, Alert).
2. **`src/components/domain/` (ProductPulse Domain Components):** Composed components tied to ProductPulse workflows:
   - `AppShell` (Persistent desktop sidebar + mobile collapsible drawer + project switcher)
   - `KpiStatCard` (Metric value, delta, label)
   - `FeedbackDropzone` (Multi-file CSV/Excel drag-and-drop + source type selector + upload progress)
   - `DatasetPreviewTable` (Tabular preview with column mapping & status)
   - `InsightCard` (Title, category tag, priority/severity badges, confidence score, frequency, PM validation controls: Validate / Reject / Investigate)
   - `EvidenceQuoteList` (Supporting feedback snippets with source traceability badges)
   - `ChartCard` (Consistent wrapper for Recharts/Tremor visualizations with loading/empty/error states)
   - `ReportPreviewPane` (Structured PDF/export preview layout)

#### Example Component Pattern (`src/components/domain/InsightCard.tsx`)

```tsx
interface InsightCardProps {
  title: string;
  category: 'pain_point' | 'root_cause' | 'feature_request' | 'improvement';
  priority: 'critical' | 'high' | 'medium' | 'low';
  confidence: number; // 0-100
  mentionsCount: number;
  validationStatus: 'pending' | 'validated' | 'rejected' | 'investigate';
  onValidate: (status: 'validated' | 'rejected' | 'investigate') => void;
}
```

- **Code Connect:** Map Figma component variants (e.g., `InsightCard / Priority=High`, `Badge / Sentiment=Negative`) using `get_code_connect_map` / `add_code_connect_map` as components are built.

---

### 3. Frameworks & Libraries

Recommended stack for implementing the Figma designs:
- **UI Framework:** React 18+ with TypeScript (`strict: true`)
- **Build System:** Vite (`vite.config.ts`)
- **Styling:** Tailwind CSS (configured with CSS variables from `tokens.css`)
- **Charts & Data Visualization:** Recharts (or Tremor) styled with `--sentiment-*` and `--accent-*` tokens — no default rainbow or gradient fills
- **Tables:** `@tanstack/react-table` for Dataset Preview, Upload History, and Insights tables
- **File Parsing / Export:** `papaparse` (CSV), `xlsx` (Excel), `@react-pdf/renderer` or browser print-to-PDF layout for Reports
- **Auth:** Google SSO (`@react-oauth/google` or Firebase/Supabase Auth)

---

### 4. Asset Management

- **Location:** Store static brand assets (ProductPulse AI logo SVG, Google SSO icon, empty-state illustrations) in `src/assets/` (imported as modules) or `public/` (for favicon/manifest).
- **Guidelines:**
  - Prefer crisp inline/imported SVGs for logos and diagrams over raster PNGs.
  - Keep empty-state illustrations minimal and monochrome/neutral-tinted (avoid generic glossy 3D AI blobs).

---

### 5. Icon System

- **Library:** `lucide-react` (consistent 1.5px–2px stroke, clean SaaS aesthetic).
- **Convention:**
  - Navigation icons: `18px` (`w-[18px] h-[18px]`)
  - Inline badge/metadata icons: `14px` (`w-3.5 h-3.5`)
  - Standard semantic mapping:
    - Overview: `LayoutDashboard`
    - Projects / Add Project: `FolderKanban`, `FolderPlus`
    - Feedback Sources: `UploadCloud`, `FileSpreadsheet`, `MessageSquareText`
    - Insights: `Lightbulb`, `AlertTriangle` (Pain Points), `GitBranch` (Root Cause), `Sparkles` (Feature Requests — use sparingly)
    - Analytics: `BarChart3`, `TrendingUp`
    - Reports: `FileText`, `Download`
    - Settings: `Settings`

---

### 6. Styling Approach

- **Methodology:** Tailwind CSS utility classes backed by semantic CSS variables (`tokens.css`).
- **Global Styles (`src/styles/globals.css`):** Base typography (`Inter` for UI, `JetBrains Mono` for metrics/IDs/confidence scores), tabular numerals (`font-variant-numeric: tabular-nums`) on all KPIs, tables, and chart axes.
- **Responsive Breakpoints:**
  - **Mobile (`< 768px`):** Sidebar collapses into a slide-over navigation drawer; multi-column KPI/chart grids stack to 1 column; tables scroll horizontally inside card containers or switch to compact card rows.
  - **Tablet (`768px – 1023px`):** 2-column metric/chart grids; collapsible sidebar.
  - **Desktop (`>= 1024px`):** Persistent left sidebar (`240px–260px` wide) with:
    - Overview
    - Projects (`Add Project` + project list)
    - Feedback Sources
    - Insights
    - Analytics
    - Reports
    - Settings

---

### 7. Project Structure

Recommended feature-based structure matching the navigation and domain boundaries in `Design.md`:

```text
src/
├── assets/                  # Brand logo, Google SSO mark, minimal SVGs
├── components/
│   ├── ui/                  # Reusable primitives (Button, Card, Badge, Table, Drawer)
│   └── domain/              # ProductPulse-specific composites (AppShell, InsightCard, ChartCard)
├── features/
│   ├── auth/                # Google SSO Login screen
│   ├── overview/            # Overview dashboard (KPIs, sentiment, themes, recent activity)
│   ├── projects/            # Project creation, switcher, isolated project details
│   ├── ingestion/           # Multi-CSV/Excel upload, manual text, Dataset Preview, history
│   ├── analytics/           # Sentiment, category, theme, frequency, trend, source, segment charts
│   ├── insights/            # Pain points, root causes, features, improvements + evidence detail
│   ├── reports/             # Report preview, PDF generation, CSV/Excel export
│   └── settings/            # Workspace & account settings
├── styles/
│   ├── tokens.css           # Design tokens (colors, spacing, typography, semantic states)
│   └── globals.css          # Base styles, tabular-nums, scrollbar/focus rules
├── types/                   # Shared TS types (Project, FeedbackRecord, Insight, Report)
├── App.tsx
└── main.tsx
```

---

## Figma MCP Workflow Checklist

When generating or syncing Figma designs with this codebase:
1. **Before designing/coding a screen:** Verify all 4 required states (`loading`, `empty`, `error`, `success`) are accounted for.
2. **Color audit:** Reject any purple/blue gradient fills; ensure all priority, severity, and sentiment indicators use the semantic tokens in `tokens.css`.
3. **Responsive check:** Validate Desktop (`1440px`), Tablet (`768px`), and Mobile (`375px` with drawer navigation) frames.
4. **Data traceability:** Ensure every Insight view includes supporting feedback examples, source references, frequency, confidence score, and PM validation controls.
