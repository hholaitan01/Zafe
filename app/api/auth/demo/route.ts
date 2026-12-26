import { cookies } from "next/headers";
import { DEMO_COOKIE } from "@/lib/auth";
import { authLive, demoAllowed } from "@/lib/env";
import { body, handle, HttpError } from "@/lib/http";

export const POST = handle(async (req) => {
  if (authLive() || !demoAllowed()) throw new HttpError(404, "Not found.");
  const { email } = await body<{ email?: string }>(req);
  const clean = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) throw new HttpError(400, "Enter a valid email address.");
  (await cookies()).set(DEMO_COOKIE, encodeURIComponent(clean), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return { ok: true };
});
