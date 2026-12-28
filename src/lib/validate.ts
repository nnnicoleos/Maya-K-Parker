import { STAGES, TRIAL_STATUSES, type Stage, type TrialStatus } from "./types";

const MAX = {
  title: 200,
  summary: 400,
  format: 400,
  url: 2000,
  caption: 5000,
  shorts: 200,
  script: 8000,
  notes: 8000,
  hook: 4000,
  formula: 4000,
  beats: 8000,
  creator: 200,
  sourceTitle: 400,
  category: 80,
  code: 20,
  outlier: 40,
  cover: 500,
};

export function clip(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\u0000/g, "").slice(0, max);
}

export function optionalDate(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string") return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

export function isStage(value: unknown): value is Stage {
  return typeof value === "string" && (STAGES as readonly string[]).includes(value);
}

export function isTrialStatus(value: unknown): value is TrialStatus {
  return typeof value === "string" && (TRIAL_STATUSES as readonly string[]).includes(value);
}

export function safeHttpUrl(value: unknown): string {
  const raw = clip(value, MAX.url).trim();
  if (!raw) return "";
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    return url.toString();
  } catch {
    return "";
  }
}

export function safeCoverPath(value: unknown): string {
  const raw = clip(value, MAX.cover).trim();
  if (!raw) return "";
  if (raw.startsWith("/") && !raw.startsWith("//") && !raw.includes("..")) return raw;
  return safeHttpUrl(raw);
}

export function asInt(value: unknown, fallback = 0): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1_000_000_000, Math.round(n)));
}

export function isUuidLike(value: string): boolean {
  return /^[a-zA-Z0-9_-]{6,80}$/.test(value);
}

export { MAX };
