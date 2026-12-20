import { cookies } from "next/headers";
import { DEMO_COOKIE, supabaseServer } from "@/lib/auth";
import { authLive } from "@/lib/env";
import { handle } from "@/lib/http";

export const POST = handle(async () => {
  if (authLive()) await (await supabaseServer()).auth.signOut();
  else (await cookies()).delete(DEMO_COOKIE);
  return { ok: true };
});
