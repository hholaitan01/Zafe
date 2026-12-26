import { randomBytes } from "node:crypto";
import { db } from "@/lib/orders/store";
import { dbLive } from "@/lib/env";

interface Entry {
  email: string;
  name?: string;
  source?: string;
  code: string;
  referredBy?: string;
  createdAt: string;
}

const g = globalThis as unknown as { __zafeWaitlist?: Map<string, Entry> };
const mem = () => (g.__zafeWaitlist ??= new Map());
const newCode = () => randomBytes(4).toString("hex");

async function allEntries(): Promise<Entry[]> {
  if (!dbLive()) return [...mem().values()];
  const out: Entry[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db()
      .from("waitlist")
      .select("email,name,source,code,referred_by,created_at")
      .order("created_at", { ascending: true })
      .order("email", { ascending: true })
      .range(from, from + 999);
    if (error || !data?.length) break;
    out.push(
      ...data.map((r) => ({
        email: r.email,
        name: r.name ?? undefined,
        source: r.source ?? undefined,
        code: r.code ?? "",
        referredBy: r.referred_by ?? undefined,
        createdAt: r.created_at,
      })),
    );
    if (data.length < 1000) break;
  }
  return out;
}

export async function joinWaitlist(input: { email: string; name?: string; source?: string; ref?: string }): Promise<{ code: string; isNew: boolean } | null> {
  const { email, name, source, ref } = input;

  if (!dbLive()) {
    const existing = mem().get(email);
    if (existing) return { code: existing.code, isNew: false };
    const code = newCode();
    const referredBy = ref && [...mem().values()].some((e) => e.code === ref) ? ref : undefined;
    mem().set(email, { email, name, source, code, referredBy, createdAt: new Date().toISOString() });
    return { code, isNew: true };
  }

  const found = await db().from("waitlist").select("code").eq("email", email).maybeSingle();
  if (found.data) {
    if (found.data.code) return { code: String(found.data.code), isNew: false };
    await db().from("waitlist").update({ code: newCode() }).eq("email", email).is("code", null);
    const after = await db().from("waitlist").select("code").eq("email", email).maybeSingle();
    return after.data?.code ? { code: String(after.data.code), isNew: false } : null;
  }

  let referredBy: string | null = null;
  if (ref) {
    const { data } = await db().from("waitlist").select("email").eq("code", ref).maybeSingle();
    if (data) referredBy = ref;
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    const code = newCode();
    const { error } = await db().from("waitlist").insert({ email, name: name ?? null, source: source ?? null, code, referred_by: referredBy });
    if (!error) return { code, isNew: true };
    const dup = await db().from("waitlist").select("code").eq("email", email).maybeSingle();
    if (dup.data?.code) return { code: String(dup.data.code), isNew: false };
  }
  return null;
}

export async function standing(email: string) {
  const entries = await allEntries();
  const refs = new Map<string, number>();
  for (const e of entries) if (e.referredBy) refs.set(e.referredBy, (refs.get(e.referredBy) ?? 0) + 1);
  entries.sort((a, b) => (refs.get(b.code) ?? 0) - (refs.get(a.code) ?? 0) || a.createdAt.localeCompare(b.createdAt));
  const i = entries.findIndex((e) => e.email === email);
  if (i < 0) return null;
  return { code: entries[i].code, position: i + 1, total: entries.length, referrals: refs.get(entries[i].code) ?? 0 };
}

export async function waitlistCount(): Promise<number> {
  if (!dbLive()) return mem().size;
  const { count } = await db().from("waitlist").select("*", { count: "exact", head: true });
  return count ?? 0;
}
