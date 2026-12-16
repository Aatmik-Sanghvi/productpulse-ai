-- ProductPulse AI — Initial Supabase Schema & Row Level Security
-- Uses the `pp_` table prefix so ProductPulse AI can safely share an existing
-- Supabase project without colliding with tables from another app (and without
-- needing to expose a custom Postgres schema in Supabase API settings).
--
-- Run this migration in your Supabase SQL Editor or via `supabase db push`

create extension if not exists "pgcrypto";

-- 1. Projects table (isolated workspaces per product/project)
create table if not exists public.pp_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  product_area text default 'Core Product',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.pp_projects enable row level security;

create policy "pp_projects_select_own"
  on public.pp_projects for select
  using (auth.uid() = user_id);

create policy "pp_projects_insert_own"
  on public.pp_projects for insert
  with check (auth.uid() = user_id);

create policy "pp_projects_update_own"
  on public.pp_projects for update
  using (auth.uid() = user_id);

create policy "pp_projects_delete_own"
  on public.pp_projects for delete
  using (auth.uid() = user_id);

-- 2. Feedback Source Batches (CSV/Excel uploads & manual ingestion history)
create table if not exists public.pp_feedback_batches (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.pp_projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  file_name text not null,
  source_type text not null check (
    source_type in ('csv', 'excel', 'survey', 'review', 'support_ticket', 'interview_transcript', 'manual')
  ),
  record_count integer not null default 0,
  status text not null default 'completed' check (
    status in ('queued', 'processing', 'completed', 'failed')
  ),
  error_message text,
  created_at timestamptz not null default now()
);

alter table public.pp_feedback_batches enable row level security;

create policy "pp_feedback_batches_manage_own"
  on public.pp_feedback_batches for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Feedback Records (individual normalized feedback items)
create table if not exists public.pp_feedback_records (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.pp_projects(id) on delete cascade,
  batch_id uuid references public.pp_feedback_batches(id) on delete set null,
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  source_type text not null,
  source_label text not null default 'Uploaded Dataset',
  sentiment text not null default 'neutral' check (sentiment in ('positive', 'neutral', 'negative')),
  category text not null default 'General',
  theme text not null default 'General Feedback',
  user_segment text,
  recorded_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_pp_feedback_records_project on public.pp_feedback_records(project_id);
create index if not exists idx_pp_feedback_records_sentiment on public.pp_feedback_records(sentiment);

alter table public.pp_feedback_records enable row level security;

create policy "pp_feedback_records_manage_own"
  on public.pp_feedback_records for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. AI-Generated Insights (pain points, root causes, feature requests, improvements)
create table if not exists public.pp_insights (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.pp_projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null,
  category text not null check (
    category in ('pain_point', 'root_cause', 'feature_request', 'improvement')
  ),
  priority text not null default 'medium' check (
    priority in ('critical', 'high', 'medium', 'low')
  ),
  impact_score integer not null default 5 check (impact_score between 1 and 10),
  severity_score integer not null default 5 check (severity_score between 1 and 10),
  frequency_count integer not null default 1,
  confidence integer not null default 75 check (confidence between 0 and 100),
  root_cause text not null default '',
  recommended_action text not null default '',
  prioritization_rationale text not null default '',
  validation_status text not null default 'pending' check (
    validation_status in ('pending', 'validated', 'rejected', 'investigate')
  ),
  pm_notes text,
  evidence_examples jsonb not null default '[]'::jsonb,
  source_breakdown jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_pp_insights_project on public.pp_insights(project_id);
create index if not exists idx_pp_insights_category on public.pp_insights(category);
create index if not exists idx_pp_insights_priority on public.pp_insights(priority);

alter table public.pp_insights enable row level security;

create policy "pp_insights_manage_own"
  on public.pp_insights for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Grant table permissions to Supabase API roles (RLS policies still enforce per-user isolation)
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on table public.pp_projects to authenticated, service_role;
grant select, insert, update, delete on table public.pp_feedback_batches to authenticated, service_role;
grant select, insert, update, delete on table public.pp_feedback_records to authenticated, service_role;
grant select, insert, update, delete on table public.pp_insights to authenticated, service_role;
notify pgrst, 'reload schema';
