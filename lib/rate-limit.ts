const hits = new Map<string, { n: number; t: number }>();

const ipOf = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

// Counts by address, or by account when the caller is signed in. Each server instance keeps its own count.
export function rateLimited(who: Request | string, bucket: string, max: number, windowMs = 60_000): boolean {
  const key = `${bucket}:${typeof who === "string" ? who : ipOf(who)}`;
  const now = Date.now();
  const rec = hits.get(key);
  if (!rec || now - rec.t > windowMs) {
    if (hits.size > 10_000) hits.clear();
    hits.set(key, { n: 1, t: now });
    return false;
  }
  return ++rec.n > max;
}
