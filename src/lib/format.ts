export function formatViews(views: number | null | undefined): string {
  if (views == null) return "";
  if (views >= 1_000_000) {
    const value = views / 1_000_000;
    return `${value >= 10 ? value.toFixed(1) : value.toFixed(2).replace(/0$/, "")}M views`;
  }
  if (views >= 1000) {
    const value = views / 1000;
    return `${value >= 100 ? Math.round(value) : value.toFixed(1).replace(/\.0$/, "")}K views`;
  }
  return `${views.toLocaleString()} views`;
}

export function isSafeOpenUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
