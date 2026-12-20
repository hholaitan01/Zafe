import { body, handle, requireEmail } from "@/lib/http";
import { release } from "@/lib/orders/service";

export const POST = handle<{ id: string }>(async (req, { id }) => {
  const { milestoneId } = await body<{ milestoneId?: string }>(req);
  await release(id, await requireEmail(), String(milestoneId ?? ""));
});
