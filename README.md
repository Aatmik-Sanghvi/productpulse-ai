# ProductPulse AI

An AI-powered product intelligence platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Supabase**.

## Features

- **Google SSO & Demo Workspace:** Sign in via Supabase Google OAuth or explore immediately in the interactive Demo Workspace.
- **Isolated Multi-Project Workspaces:** Create and switch between projects; feedback, analytics, and insights remain strictly isolated per project.
- **Multi-Source Feedback Ingestion:** Drag-and-drop multiple `.csv` and `.xlsx`/`.xls` files or paste manual feedback, surveys, support tickets, and interview transcripts.
- **AI Analysis & Prioritization:** Normalizes feedback, classifies sentiment and themes, and synthesizes evidence-backed Insights (Customer Pain Points, Root Cause Analysis, Feature Requests, Improvements) with Impact, Severity, Frequency, and Confidence scores.
- **PM Validation Workflow:** Inspect verbatim customer quotes and mark insights as `Validated`, `Needs Investigation`, or `Rejected` with PM notes.
- **Analytics & Reports:** Interactive Recharts visualizations (sentiment, trends, themes, sources, segments) plus one-click PDF (print), CSV, and Excel (`.xlsx`) exports.
- **Responsive Design:** Persistent desktop sidebar and collapsible mobile navigation drawer with mobile card fallbacks for data tables.

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure Supabase (optional for Demo Mode):
   - Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and server-only `SUPABASE_SECRET_KEY`.
   - Run `supabase/migrations/001_initial_schema.sql` in your Supabase SQL Editor.
   - Enable Google OAuth in Supabase Auth → Providers and add `http://localhost:3000/auth/callback` to Redirect URLs.
3. Run the development server:
   ```bash
   npm run dev
   ```
