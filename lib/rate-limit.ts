const hits = new Map<string, { n: number; t: number }>();

export function rateLimited(req: Request, bucket: string, max: number, windowMs = 60_000): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const rec = hits.get(key);
  if (!rec || now - rec.t > windowMs) {
    if (hits.size > 10_000) hits.clear();
    hits.set(key, { n: 1, t: now });
    return false;
  }
  return ++rec.n > max;
}
