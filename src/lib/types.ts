export const STAGES = [
  "idea",
  "script_review",
  "editing",
  "ready_to_post",
  "trial_reels",
  "posted",
] as const;

export type Stage = (typeof STAGES)[number];

export const STAGE_LABELS: Record<Stage, string> = {
  idea: "Idea",
  script_review: "Script Review",
  editing: "Editing",
  ready_to_post: "Ready to Post",
  trial_reels: "Trial Reels",
  posted: "Posted",
};

export const STAGE_SHORT: Record<Stage, string> = {
  idea: "Idea",
  script_review: "Script",
  editing: "Editing",
  ready_to_post: "Ready",
  trial_reels: "Trials",
  posted: "Posted",
};

export const TRIAL_STATUSES = ["planned", "testing", "winner"] as const;
export type TrialStatus = (typeof TRIAL_STATUSES)[number];

export type TrialHook = {
  id: string;
  post_id: string;
  variant: "A" | "B" | "C";
  hook_text: string;
  view_count: number;
  status: TrialStatus;
  is_winner: boolean;
};

export type Post = {
  id: string;
  title: string;
  stage: Stage;
  production_stage: import("./production").ProductionStage;
  status_note: string;
  summary: string;
  target_date: string | null;
  format_summary: string;
  cover_image: string;
  video_drive_url: string;
  cover_drive_url: string;
  caption: string;
  shorts_title: string;
  script_hook: string;
  notes: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
  trial_hooks: TrialHook[];
};

export type Hook = {
  id: string;
  code: string;
  category: string;
  category_label: string;
  title: string;
  exact_hook: string;
  creator: string;
  source_title: string;
  source_url: string;
  views: number | null;
  outlier: string;
  formula: string;
  beats: string;
  best_format: string;
  viral_lever: string;
  notes: string;
  platform: string;
  created_at: string;
};

export const HOOK_CATEGORIES = [
  { id: "A", label: "9-to-5 income" },
  { id: "B", label: "Boring business" },
  { id: "C", label: "AI hustles" },
  { id: "D", label: "BS-meter" },
  { id: "E", label: "Reselling" },
  { id: "F", label: "Workplace" },
  { id: "G", label: "On-screen lists" },
] as const;
