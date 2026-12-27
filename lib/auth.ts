import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import { authLive, demoAllowed, env } from "@/lib/env";

export const DEMO_COOKIE = "zafe_demo";

export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server components cannot set cookies. The middleware refreshes the session instead.
        }
      },
    },
  });
}

// The page and the top bar both ask, so one render checks with Supabase once.
export const currentEmail = cache(async (): Promise<string | null> => {
  if (!authLive()) {
    if (!demoAllowed()) return null;
    const email = (await cookies()).get(DEMO_COOKIE)?.value;
    return email ? decodeURIComponent(email).toLowerCase() : null;
  }
  const { data } = await (await supabaseServer()).auth.getUser();
  return data.user?.email?.toLowerCase() ?? null;
});

export function isAdminEmail(email: string | null): boolean {
  if (!email) return false;
  if (!authLive()) return demoAllowed();
  return env.adminEmails.includes(email);
}
