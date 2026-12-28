export type StrategyDay = {
  id: string;
  day: string;
  short: string;
  question: string;
  job: string;
  format: string;
  cheatCode: string;
  detail?: string;
};

export const STRATEGY_DAYS: StrategyDay[] = [
  {
    id: "mon",
    day: "Monday",
    short: "Mon",
    question: "Fear & Job-of-the-Week",
    job: "AI Backup Plan",
    format: "Talking-Head",
    cheatCode: "Role Prompt / Offer Sheet",
    detail:
      "Spotlight one 9-to-5 job, name its AI worry, and give 2 paths from existing skills: 1 quick AI-assisted service and 1 tiny digital tool or template. End with: Comment your 9-to-5 job and I'll build your backup plan next.",
  },
  {
    id: "tue",
    day: "Tuesday",
    short: "Tue",
    question: "Skepticism",
    job: "BS-Meter Teardown",
    format: "2D Cutout Animated",
    cheatCode: "Tested Scorecard",
  },
  {
    id: "wed",
    day: "Wednesday",
    short: "Wed",
    question: "Clarity",
    job: "Non-Etsy Micro-Service",
    format: "Talking-Head + Screen",
    cheatCode: "1-Page Offer Sheet",
  },
  {
    id: "thu",
    day: "Thursday",
    short: "Thu",
    question: "Time & Budget",
    job: "1-Hr System & $20 Stack",
    format: "2D Cutout Animated",
    cheatCode: "Tool/Routine Checklist",
  },
  {
    id: "fri",
    day: "Friday",
    short: "Fri",
    question: "Execution",
    job: "Copy-Paste Prompt Blueprint",
    format: "Saveable Carousel",
    cheatCode: "Prompt Pack",
  },
  {
    id: "sat",
    day: "Saturday",
    short: "Sat",
    question: "First Dollar",
    job: "Finding & Pitching Buyers",
    format: "Talking-Head/Carousel",
    cheatCode: "Pitch DM/Email",
  },
  {
    id: "sun",
    day: "Sunday",
    short: "Sun",
    question: "Proof & Inspiration",
    job: "Weekly Receipts & Now Is the Time",
    format: "2D Cutout Animated",
    cheatCode: "Live Scorecard",
    detail:
      "Raw weekly receipts: hours, dollars, $0 flops and wins. Yes it's scary, AND right now is the easiest window in history for a regular 9-to-5er with zero coding skills to start before everyone else catches on.",
  },
];

export const WEEK_ROTATION = [
  {
    week: "Week 1",
    theme: "Boring Local Business AI Services",
    detail: "Menus, Airbnb listings, Google Business profiles",
  },
  {
    week: "Week 2",
    theme: "AI Content & UGC Creation",
    detail: "What brands actually pay for",
  },
  {
    week: "Week 3",
    theme: "AI Dropshipping / Print-on-Demand BS-Meter",
    detail: "Real math, fees, and whether any dollar is left",
  },
  {
    week: "Week 4",
    theme: "Turning a 9-to-5 Skill into Micro AI Consulting",
    detail: "A day-job skill becomes a small paid service",
  },
] as const;

export const DEFAULT_SPRINT = {
  theme: "Week 1 · Boring Local Business AI Services",
  goal: "Test one local AI service deeply across all 7 daily angles, with real hours, costs, and a Sunday scorecard.",
};

export const LEGACY_POST_IDS = [
  "post-boring-ai-side-hustles",
  "post-animated-ai-video-cost",
  "post-day-8-kids-story",
  "post-kids-stories-bs-meter",
  "post-maya-warning-reel",
  "post-142k-ai-job-cuts",
  "post-day-1-intro",
] as const;
