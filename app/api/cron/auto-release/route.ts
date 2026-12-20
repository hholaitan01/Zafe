import { env } from "@/lib/env";
import { autoReleaseAll } from "@/lib/orders/service";

export async function GET(req: Request) {
  if (!env.cronSecret || req.headers.get("authorization") !== `Bearer ${env.cronSecret}`) return new Response("unauthorized", { status: 401 });
  return Response.json({ released: await autoReleaseAll() });
}
