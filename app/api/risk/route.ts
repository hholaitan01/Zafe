import { body, handle, HttpError, requireEmail } from "@/lib/http";
import { rateLimited } from "@/lib/rate-limit";
import { checkRisk } from "@/lib/risk";

export const POST = handle(async (req) => {
  const email = await requireEmail();
  if (rateLimited(email, "risk", 10)) throw new HttpError(429, "Too many checks. Try again in a minute.");
  const { text } = await body<{ text?: string }>(req);
  if (typeof text !== "string" || text.trim().length < 20) throw new HttpError(400, "Paste at least a few lines from the supplier.");
  return checkRisk(text);
});
