import { body, handle, requireEmail } from "@/lib/http";
import { createOrder } from "@/lib/orders/service";

export const POST = handle(async (req) => {
  const order = await createOrder(await requireEmail(), await body(req));
  return { id: order.id };
});
