import { body, handle, HttpError, requireAdmin } from "@/lib/http";
import { adminCheckSupplier, adminInspection, adminPayoutSent, adminResolve, adminRetryRefund } from "@/lib/orders/service";

export const POST = handle<{ id: string }>(async (req, { id }) => {
  await requireAdmin();
  const b = await body<{ action?: string; milestoneId?: string; ref?: string; note?: string; url?: string }>(req);
  switch (b.action) {
    case "verify":
    case "reject":
      return void (await adminCheckSupplier(id, b.action === "verify" ? "verified" : "rejected"));
    case "resolve-supplier":
    case "resolve-importer":
      return void (await adminResolve(id, b.action === "resolve-supplier" ? "supplier" : "importer"));
    case "payout-sent":
      return void (await adminPayoutSent(id, String(b.milestoneId ?? ""), String(b.ref ?? "")));
    case "inspection-done":
      return void (await adminInspection(id, { note: String(b.note ?? ""), url: String(b.url ?? "") }));
    case "retry-refund":
      return void (await adminRetryRefund(id));
    default:
      throw new HttpError(400, "Unknown action.");
  }
});
