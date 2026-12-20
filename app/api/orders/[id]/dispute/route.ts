import { body, handle, requireEmail } from "@/lib/http";
import { dispute } from "@/lib/orders/service";

export const POST = handle<{ id: string }>(async (req, { id }) => {
  const { reason } = await body<{ reason?: string }>(req);
  await dispute(id, await requireEmail(), String(reason ?? ""));
});
