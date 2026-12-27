import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/auth";
import { authLive } from "@/lib/env";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "";
  const safeNext = next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/orders";
  if (authLive()) {
    // A used or expired link, or one opened in a different browser, does not sign anyone in.
    const { error } = code ? await (await supabaseServer()).auth.exchangeCodeForSession(code) : { error: "no code" };
    if (error) return NextResponse.redirect(new URL("/login?link=failed", url.origin));
  }
  return NextResponse.redirect(new URL(safeNext, url.origin));
}
