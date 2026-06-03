// Hand-written types for the MVP schema. (For a real build we'd generate these
// with `supabase gen types`, but keeping it manual here avoids extra tooling.)

export type UserRole = "admin" | "freelancer";

export type QuestionType =
  | "mcq"
  | "short_answer"
  | "extended_response"
  | "data_interpretation";

export type DifficultyBand = "foundation" | "intermediate" | "higher";

export type ItemStatus =
  | "draft"
  | "assigned"
  | "submitted"
  | "returned"
  | "approved";

export type ReviewDecision = "approved" | "returned";

export const QUESTION_TYPES: QuestionType[] = [
  "mcq",
  "short_answer",
  "extended_response",
  "data_interpretation",
];

export const DIFFICULTY_BANDS: DifficultyBand[] = [
  "foundation",
  "intermediate",
  "higher",
];

export const ITEM_STATUSES: ItemStatus[] = [
  "draft",
  "assigned",
  "submitted",
  "returned",
  "approved",
];

// Human-readable labels for enums.
export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  mcq: "Multiple choice",
  short_answer: "Short answer",
  extended_response: "Extended response",
  data_interpretation: "Data interpretation",
};

export const DIFFICULTY_LABELS: Record<DifficultyBand, string> = {
  foundation: "Foundation",
  intermediate: "Intermediate",
  higher: "Higher",
};

export const STATUS_LABELS: Record<ItemStatus, string> = {
  draft: "Draft",
  assigned: "Assigned",
  submitted: "Submitted",
  returned: "Returned",
  approved: "Approved",
};

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
};

export type Skill = {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
};

export type Item = {
  id: string;
  title: string;
  question_type: QuestionType;
  required_skill_id: string | null;
  difficulty_band: DifficultyBand;
  spec: string;
  assigned_freelancer_id: string | null;
  status: ItemStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type Submission = {
  id: string;
  item_id: string;
  freelancer_id: string;
  file_path: string;
  file_name: string;
  version: number;
  submitted_at: string;
  created_at: string;
  updated_at: string;
};

export type Review = {
  id: string;
  submission_id: string;
  reviewer_id: string | null;
  decision: ReviewDecision;
  comments: string;
  created_at: string;
  updated_at: string;
};

export type Message = {
  id: string;
  item_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  updated_at: string;
};

export type Question = {
  id: string;
  item_id: string;
  submission_id: string;
  question_type: QuestionType;
  difficulty_band: DifficultyBand;
  skill_id: string | null;
  topic_tags: string[];
  file_path: string;
  file_name: string;
  approved_by: string | null;
  approved_at: string;
  created_at: string;
  updated_at: string;
};
