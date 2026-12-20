import { handle, requireEmail } from "@/lib/http";
import { startCheckout } from "@/lib/orders/service";

export const POST = handle<{ id: string }>(async (_req, { id }) => startCheckout(id, await requireEmail()));
