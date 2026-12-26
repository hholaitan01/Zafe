import { currentEmail } from "@/lib/auth";
import { body, handle, HttpError } from "@/lib/http";
import { rateLimited } from "@/lib/rate-limit";
import { supplierAccept, supplierProof } from "@/lib/orders/service";
import { getByToken } from "@/lib/orders/store";

export const POST = handle<{ token: string }>(async (req, { token }) => {
  if (rateLimited(req, "supplier", 20)) throw new HttpError(429, "Too many requests. Try again shortly.");
  const order = await getByToken(token);
  if (order && order.importerEmail === (await currentEmail())) throw new HttpError(403, "You are signed in as the buyer. Only the supplier can do this.");
  const b = await body<{ action?: string; milestoneId?: string; note?: string; url?: string }>(req);
  if (b.action === "accept") await supplierAccept(token);
  else if (b.action === "proof") await supplierProof(token, String(b.milestoneId ?? ""), { note: String(b.note ?? ""), url: String(b.url ?? "") });
  else throw new HttpError(400, "Unknown action.");
});
