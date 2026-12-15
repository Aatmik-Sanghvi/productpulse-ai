-- ProductPulse AI — Initial Supabase Schema & Row Level Security
-- Run this migration in your Supabase SQL Editor or via `supabase db push`

create extension if not exists "pgcrypto";

-- 1. Projects table (isolated workspaces per product/project)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  product_area text default 'Core Product',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.projects enable row level security;

create policy "Users can view own projects"
  on public.projects for select
  using (auth.uid() = user_id);

create policy "Users can insert own projects"
  on public.projects for insert
  with check (auth.uid() = user_id);

create policy "Users can update own projects"
  on public.projects for update
  using (auth.uid() = user_id);

create policy "Users can delete own projects"
  on public.projects for delete
  using (auth.uid() = user_id);

-- 2. Feedback Source Batches (CSV/Excel uploads & manual ingestion history)
create table if not exists public.feedback_batches (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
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

alter table public.feedback_batches enable row level security;

create policy "Users can manage own batches"
  on public.feedback_batches for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Feedback Records (individual normalized feedback items)
create table if not exists public.feedback_records (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  batch_id uuid references public.feedback_batches(id) on delete set null,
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

create index if not exists idx_feedback_records_project on public.feedback_records(project_id);
create index if not exists idx_feedback_records_sentiment on public.feedback_records(sentiment);

alter table public.feedback_records enable row level security;

create policy "Users can manage own feedback records"
  on public.feedback_records for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. AI-Generated Insights (pain points, root causes, feature requests, improvements)
create table if not exists public.insights (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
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

create index if not exists idx_insights_project on public.insights(project_id);
create index if not exists idx_insights_category on public.insights(category);
create index if not exists idx_insights_priority on public.insights(priority);

alter table public.insights enable row level security;

create policy "Users can manage own insights"
  on public.insights for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
