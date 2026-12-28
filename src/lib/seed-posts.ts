export type SeedPost = {
  id: string;
  title: string;
  stage: string;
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
  trial_hooks: { variant: "A" | "B" | "C"; hook_text: string }[];
};

export const SEED_POSTS: SeedPost[] = [
  {
    id: "post-boring-ai-side-hustles",
    title: "3 Boring AI Side Hustles",
    stage: "ready_to_post",
    summary: "v7 Scrapbook · 64s · Dec 28",
    target_date: "2026-12-28",
    format_summary: "Scrapbook · 64s · v4 Bright Cover",
    cover_image: "/cover_v4_bright_portrait.png",
    video_drive_url: "https://drive.google.com/file/d/1_YrB1Ksk4uc3_-KiVaRnmOsFhiqDV1PX/view?usp=drivesdk",
    cover_drive_url: "https://drive.google.com/file/d/1qSWrljceCESUxXp2Y0iV_BfEGWNhEWLr/view?usp=drivesdk",
    caption:
      "Boring doesn't mean broke 👀 Which one would you actually try after work — 1, 2, or 3?\n\nComment IDEAS and I'll send you the exact outreach messages + AI prompts to set these up 💌\n\n#sidehustleideas #aisidehustle #9to5life #boringbusiness #aitools #workafterwork #sideincome",
    shorts_title: "3 Boring AI Side Hustles",
    script_hook: "",
    notes: "v7 (64s) + v4 bright portrait cover uploaded to Approved Videos in Google Drive.",
    sort_order: 1,
    trial_hooks: [
      { variant: "A", hook_text: "3 boring AI side hustles that actually pay" },
      { variant: "B", hook_text: "Nobody talks about these 3 boring AI gigs" },
      { variant: "C", hook_text: "Quit chasing viral AI — try these 3 instead" },
    ],
  },
  {
    id: "post-animated-ai-video-cost",
    title: "07 · Animated AI Video Cost Breakdown",
    stage: "ready_to_post",
    summary: "Mon Dec 28 · Approved Video in Drive",
    target_date: "2026-12-28",
    format_summary: "Approved Video in Drive",
    cover_image: "",
    video_drive_url: "https://drive.google.com/drive/folders/1sAy2GqoD48V2r-4KApUrp2dPzdSsdCr9",
    cover_drive_url: "",
    caption: "",
    shorts_title: "",
    script_hook: "",
    notes: "Approved video ready in Google Drive Approved Videos folder.",
    sort_order: 2,
    trial_hooks: [
      { variant: "A", hook_text: "" },
      { variant: "B", hook_text: "" },
      { variant: "C", hook_text: "" },
    ],
  },
  {
    id: "post-day-8-kids-story",
    title: "Day 8 — AI Kids' Story Prompt-to-Video Walkthrough",
    stage: "ready_to_post",
    summary: "Wed Dec 30 · Approved Video in Drive",
    target_date: "2026-12-30",
    format_summary: "Approved Video in Drive",
    cover_image: "",
    video_drive_url: "https://drive.google.com/drive/folders/1sAy2GqoD48V2r-4KApUrp2dPzdSsdCr9",
    cover_drive_url: "",
    caption: "",
    shorts_title: "",
    script_hook: "",
    notes: "Approved video ready in Google Drive Approved Videos folder.",
    sort_order: 3,
    trial_hooks: [
      { variant: "A", hook_text: "" },
      { variant: "B", hook_text: "" },
      { variant: "C", hook_text: "" },
    ],
  },
  {
    id: "post-kids-stories-bs-meter",
    title: 'AI Kids\' Stories — "$470/Day" BS-Meter & Real Math',
    stage: "script_review",
    summary: "Fri Jan 1 · Hook D6 (17.5x outlier)",
    target_date: "2027-01-01",
    format_summary: "Hook D6 (17.5x outlier)",
    cover_image: "",
    video_drive_url: "",
    cover_drive_url: "",
    caption: "",
    shorts_title: "",
    script_hook: "",
    notes: "Pending script approval. Based on Nathan Fleischer's 17.5x outlier ($50–$100/mo real math).",
    sort_order: 4,
    trial_hooks: [
      { variant: "A", hook_text: "" },
      { variant: "B", hook_text: "" },
      { variant: "C", hook_text: "" },
    ],
  },
  {
    id: "post-maya-warning-reel",
    title: "AI Character World · Maya Warning Reel",
    stage: "script_review",
    summary: "Sun Jan 3 · Pending script approval",
    target_date: "2027-01-03",
    format_summary: "",
    cover_image: "",
    video_drive_url: "",
    cover_drive_url: "",
    caption: "",
    shorts_title: "",
    script_hook: "",
    notes: "Pending script approval.",
    sort_order: 5,
    trial_hooks: [
      { variant: "A", hook_text: "" },
      { variant: "B", hook_text: "" },
      { variant: "C", hook_text: "" },
    ],
  },
  {
    id: "post-142k-ai-job-cuts",
    title: "142K AI Job Cuts — What I'm Doing About It",
    stage: "idea",
    summary: "Hook F5 · Draft idea",
    target_date: null,
    format_summary: "",
    cover_image: "",
    video_drive_url: "",
    cover_drive_url: "",
    caption: "",
    shorts_title: "",
    script_hook: "",
    notes: "Year-end 9-to-5 backup plan Reel based on 142,393 AI-cited US job cuts through Nov 2026.",
    sort_order: 6,
    trial_hooks: [
      { variant: "A", hook_text: "" },
      { variant: "B", hook_text: "" },
      { variant: "C", hook_text: "" },
    ],
  },
  {
    id: "post-day-1-intro",
    title: "Day 1 Intro — 90-Day 0 to 1,000 Followers Mission",
    stage: "posted",
    summary: "Posted · 1,014 views on TikTok",
    target_date: null,
    format_summary: "",
    cover_image: "",
    video_drive_url: "",
    cover_drive_url: "",
    caption: "",
    shorts_title: "",
    script_hook: "",
    notes: "Live on TikTok (1,014 views).",
    sort_order: 7,
    trial_hooks: [
      { variant: "A", hook_text: "" },
      { variant: "B", hook_text: "" },
      { variant: "C", hook_text: "" },
    ],
  },
];
