export type PlatformStat = {
  id: string;
  platform: string;
  handle: string;
  followers: number;
  likes: number;
  weekly_delta: number;
  updated_at: string;
};

export type VideoLog = {
  id: string;
  title: string;
  platform: "ig" | "tiktok" | "shorts";
  views: number;
  likes: number;
  saves: number;
  posted_on: string | null;
  created_at: string;
};

export type Milestone = {
  id: string;
  follower_target: number;
  title: string;
  unlock_action: string;
  done: boolean;
  sort_order: number;
};

export const PLATFORM_LABELS: Record<string, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube Shorts",
};

export const VIDEO_PLATFORM_LABELS: Record<VideoLog["platform"], string> = {
  ig: "IG",
  tiktok: "TikTok",
  shorts: "Shorts",
};

export const SEED_PLATFORMS: Omit<PlatformStat, "updated_at">[] = [
  { id: "instagram", platform: "Instagram", handle: "", followers: 0, likes: 0, weekly_delta: 0 },
  { id: "tiktok", platform: "TikTok", handle: "", followers: 36, likes: 99, weekly_delta: 0 },
  { id: "youtube", platform: "YouTube Shorts", handle: "", followers: 0, likes: 0, weekly_delta: 0 },
];

export const SEED_VIDEOS: Omit<VideoLog, "created_at">[] = [
  {
    id: "video-day-1-intro",
    title: "Day 1 Intro — 90-Day 0 to 1,000 Followers Mission",
    platform: "tiktok",
    views: 1014,
    likes: 0,
    saves: 0,
    posted_on: null,
  },
];

export const SEED_MILESTONES: Milestone[] = [
  {
    id: "milestone-1000",
    follower_target: 1000,
    title: "1,000 Followers",
    unlock_action: "Unlock Trial Reels & link-in-bio funnel",
    done: false,
    sort_order: 1,
  },
  {
    id: "milestone-2500",
    follower_target: 2500,
    title: "2,500 Followers",
    unlock_action: "Launch weekly beehiiv newsletter + first free Cheat Code kit",
    done: false,
    sort_order: 2,
  },
  {
    id: "milestone-5000",
    follower_target: 5000,
    title: "5,000 Followers",
    unlock_action: "Add affiliate tool links & live Tested Scorecard site",
    done: false,
    sort_order: 3,
  },
  {
    id: "milestone-10000",
    follower_target: 10000,
    title: "10,000 Followers",
    unlock_action: "Pitch first AI tool sponsor & launch paid weekend workshop",
    done: false,
    sort_order: 4,
  },
];

export function platformFromUrl(url: string): string {
  const value = url.toLowerCase();
  if (value.includes("tiktok.com")) return "TikTok";
  if (value.includes("youtube.com") || value.includes("youtu.be")) return "YouTube";
  if (value.includes("instagram.com")) return "Instagram";
  return "Other";
}

export function outlierScore(label: string): number {
  const match = label.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : 0;
}
