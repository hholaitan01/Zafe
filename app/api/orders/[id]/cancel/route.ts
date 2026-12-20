import { handle, requireEmail } from "@/lib/http";
import { cancel } from "@/lib/orders/service";

export const POST = handle<{ id: string }>(async (_req, { id }) => {
  await cancel(id, await requireEmail());
});
