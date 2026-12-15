export type SourceType =
  | "csv"
  | "excel"
  | "survey"
  | "review"
  | "support_ticket"
  | "interview_transcript"
  | "manual";

export type Sentiment = "positive" | "neutral" | "negative";

export type InsightCategory =
  | "pain_point"
  | "root_cause"
  | "feature_request"
  | "improvement";

export type PriorityLevel = "critical" | "high" | "medium" | "low";

export type ValidationStatus =
  | "pending"
  | "validated"
  | "rejected"
  | "investigate";

export type AnalysisStatus = "queued" | "processing" | "completed" | "failed";

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description: string;
  product_area?: string;
  created_at: string;
  updated_at: string;
  feedback_count?: number;
  insight_count?: number;
}

export interface FeedbackSourceBatch {
  id: string;
  project_id: string;
  user_id: string;
  file_name: string;
  source_type: SourceType;
  record_count: number;
  status: AnalysisStatus;
  error_message?: string | null;
  created_at: string;
}

export interface FeedbackRecord {
  id: string;
  project_id: string;
  batch_id: string | null;
  user_id: string;
  content: string;
  source_type: SourceType;
  source_label: string;
  sentiment: Sentiment;
  category: string;
  theme: string;
  user_segment?: string | null;
  recorded_at: string;
  created_at: string;
}

export interface EvidenceExample {
  id: string;
  quote: string;
  source_type: SourceType;
  source_label: string;
  sentiment: Sentiment;
  recorded_at: string;
  user_segment?: string;
}

export interface Insight {
  id: string;
  project_id: string;
  user_id: string;
  title: string;
  description: string;
  category: InsightCategory;
  priority: PriorityLevel;
  impact_score: number; // 1-10
  severity_score: number; // 1-10
  frequency_count: number;
  confidence: number; // 0-100
  root_cause: string;
  recommended_action: string;
  prioritization_rationale: string;
  validation_status: ValidationStatus;
  pm_notes?: string | null;
  evidence_examples: EvidenceExample[];
  source_breakdown: { source: string; count: number }[];
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string | null;
  workspace_name?: string;
}
