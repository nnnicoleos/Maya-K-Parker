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

export const OCCUPATION_STATS = [
  "71% of U.S. adults in Pew’s June 2026 survey expect AI to lead to fewer jobs over the next 20 years.",
  "Pew’s October 2026 analysis: each 1-point rise in AI exposure was associated with 6.3% employment growth for men and 0.2% for women. That pattern does not prove AI caused the gap.",
] as const;

export const OCCUPATIONS = [
  { rank: 1, tier: "Tier 1", role: "Admin / Executive Assistants & Office Clerks", service: "Inbox, calendar, and meeting-notes cleanup for one busy owner", tool: "Weekly admin reset checklist and prompt pack" },
  { rank: 2, tier: "Tier 1", role: "Customer Service / Support Reps", service: "FAQ and reply-template refresh for one small shop", tool: "Support reply bank and tone guide" },
  { rank: 3, tier: "Tier 1", role: "Bookkeepers & Accounting Clerks", service: "Receipt sorting and a monthly expense summary for one local business", tool: "Simple cash-in / cash-out tracker" },
  { rank: 4, tier: "Tier 1", role: "Writers / Editors / Copywriters", service: "Product-page or listing rewrite for one small brand", tool: "Offer-page outline template" },
  { rank: 5, tier: "Tier 1", role: "Marketing / PR / Social Media Coordinators", service: "7-day caption and content pack for one local business", tool: "Content calendar and hook sheet" },
  { rank: 6, tier: "Tier 2", role: "Sales Reps & Account Coordinators", service: "Follow-up email sequence for one small sales desk", tool: "Pipeline tracker and follow-up scripts" },
  { rank: 7, tier: "Tier 2", role: "Teachers & Tutors", service: "Lesson recap and practice-question pack for one subject", tool: "Parent-update template and study checklist" },
  { rank: 8, tier: "Tier 2", role: "Paralegals & Legal / Medical Secretaries", service: "Intake form and appointment-prep packet for one small office, with no legal or medical advice", tool: "Client intake checklist" },
  { rank: 9, tier: "Tier 2", role: "HR / Recruiters & Payroll Admins", service: "Job-post and interview-scorecard refresh for one small employer", tool: "Hiring checklist and interview question bank" },
  { rank: 10, tier: "Tier 2", role: "Data & Reporting Analysts", service: "Weekly KPI one-pager from a spreadsheet the client already has", tool: "Simple reporting template" },
  { rank: 11, tier: "Tier 3", role: "Travel Agents & Event Coordinators", service: "Itinerary or event run-of-show draft for one client", tool: "Vendor checklist and timeline template" },
  { rank: 12, tier: "Tier 3", role: "Bank Clerks / Claims Adjusters / Finance Admins", service: "Document checklist and status-update drafts for one small office, with no financial advice", tool: "Paperwork tracker" },
] as const;

export const SPRINT_BANK = [
  { month: "Month 1", week: "Week 1", theme: "Boring Local Business AI Services" },
  { month: "Month 1", week: "Week 2", theme: "AI Content & UGC Creation" },
  { month: "Month 1", week: "Week 3", theme: "AI Print-on-Demand & Micro-Ecom Reality Check" },
  { month: "Month 1", week: "Week 4", theme: "Micro AI Consulting for 9-to-5 Skills" },
  { month: "Month 2", week: "Week 5", theme: "Tiny No-Code Web Tools & Calculators" },
  { month: "Month 2", week: "Week 6", theme: "Niche AI Newsletters" },
  { month: "Month 2", week: "Week 7", theme: "High-Ticket Notion & Spreadsheet Systems" },
  { month: "Month 2", week: "Week 8", theme: "Personalized AI Gifts" },
  { month: "Month 3", week: "Week 9", theme: "Airbnb & Short-Term Rental Glow-Ups" },
  { month: "Month 3", week: "Week 10", theme: "Real Estate Agent Content Packs" },
  { month: "Month 3", week: "Week 11", theme: "Local Business Google & Review Makeovers" },
  { month: "Month 3", week: "Week 12", theme: "Career & Resume AI Overhauls" },
  { month: "Month 4", week: "Week 13", theme: "AI Product Photography for Small Brands" },
  { month: "Month 4", week: "Week 14", theme: "Podcast & YouTube Repurposing" },
  { month: "Month 4", week: "Week 15", theme: "$29 Live Weekend AI Workshops" },
  { month: "Month 4", week: "Week 16", theme: "Honest AI Tool Review / Affiliate Funnels" },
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
