import { body, handle, HttpError } from "@/lib/http";
import { rateLimited } from "@/lib/rate-limit";
import { joinWaitlist, standing, waitlistCount } from "@/lib/waitlist";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export const GET = handle(async () => ({ count: await waitlistCount() }));

export const POST = handle(async (req) => {
  if (rateLimited(req, "waitlist", 5)) throw new HttpError(429, "Too many requests. Try again shortly.");
  const b = await body(req);
  if (str(b.company, 100)) return { ok: true };
  const email = str(b.email, 254).toLowerCase();
  if (!EMAIL.test(email)) throw new HttpError(400, "Enter a valid email address.");
  const joined = await joinWaitlist({
    email,
    name: str(b.name, 80) || undefined,
    source: str(b.source, 40) || "import-escrow",
    ref: str(b.ref, 64) || undefined,
  });
  if (!joined) throw new HttpError(500, "Could not join the waitlist. Please try again.");
  // Anyone can type any address, so a place and a referral code are shown only when it is first added.
  if (!joined.isNew) return { ok: true };
  return { ok: true, ...(await standing(email)) };
});
