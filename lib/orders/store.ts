import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { dbLive, env } from "@/lib/env";
import type { Order, OrderStatus } from "./types";

export class ConflictError extends Error {}

let client: SupabaseClient | null = null;
export function db(): SupabaseClient {
  client ??= createClient(env.supabaseUrl, env.serviceRoleKey, { auth: { persistSession: false } });
  return client;
}

const g = globalThis as unknown as { __zafeOrders?: Map<string, Order> };
const mem = () => (g.__zafeOrders ??= new Map());

const row = (o: Order) => ({
  id: o.id,
  version: o.version,
  importer_email: o.importerEmail,
  status: o.status,
  supplier_token: o.supplierToken,
  payment_ref: o.payment?.ref ?? null,
  data: o,
  updated_at: new Date().toISOString(),
});

async function one(column: string, value: string): Promise<Order | null> {
  if (!dbLive()) return [...mem().values()].find((o) => (row(o) as Record<string, unknown>)[column] === value) ?? null;
  const { data, error } = await db().from("orders").select("data").eq(column, value).maybeSingle();
  if (error) throw error;
  return data ? (data.data as Order) : null;
}

export const getOrder = (id: string) => one("id", id);
export const getByToken = (token: string) => one("supplier_token", token);
export const getByPaymentRef = (ref: string) => one("payment_ref", ref);

async function many(filter: { importerEmail?: string; statuses?: OrderStatus[] }): Promise<Order[]> {
  if (!dbLive()) {
    return [...mem().values()]
      .filter((o) => !filter.importerEmail || o.importerEmail === filter.importerEmail)
      .filter((o) => !filter.statuses || filter.statuses.includes(o.status))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  // Supabase returns a limited number of rows per request, so read page by page until none are left.
  const out = new Map<string, Order>();
  for (let from = 0; ; ) {
    let q = db().from("orders").select("data").order("created_at", { ascending: false }).order("id").range(from, from + 499);
    if (filter.importerEmail) q = q.eq("importer_email", filter.importerEmail);
    if (filter.statuses) q = q.in("status", filter.statuses);
    const { data, error } = await q;
    if (error) throw error;
    if (!data?.length) return [...out.values()];
    for (const r of data) out.set((r.data as Order).id, r.data as Order);
    from += data.length;
  }
}

export const listForImporter = (email: string) => many({ importerEmail: email.toLowerCase() });
export const listByStatus = (statuses: OrderStatus[]) => many({ statuses });
export const listAll = () => many({});

export async function countUnpaidSince(email: string, since: string): Promise<number> {
  if (!dbLive()) return [...mem().values()].filter((o) => o.importerEmail === email && o.status === "awaiting_payment" && o.createdAt >= since).length;
  const { count, error } = await db()
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("importer_email", email)
    .eq("status", "awaiting_payment")
    .gte("created_at", since);
  if (error) throw error;
  return count ?? 0;
}

export async function insertOrder(order: Order): Promise<Order> {
  if (!dbLive()) {
    mem().set(order.id, structuredClone(order));
    return order;
  }
  const { error } = await db().from("orders").insert({ ...row(order), created_at: order.createdAt });
  if (error) throw error;
  return order;
}

export async function saveOrder(next: Order, expectedVersion: number): Promise<Order> {
  const saved = { ...next, version: expectedVersion + 1 };
  if (!dbLive()) {
    if (mem().get(next.id)?.version !== expectedVersion) throw new ConflictError("Order changed. Refresh and try again.");
    mem().set(next.id, structuredClone(saved));
    return saved;
  }
  const { data, error } = await db()
    .from("orders")
    .update(row(saved))
    .eq("id", next.id)
    .eq("version", expectedVersion)
    .select("id");
  if (error) throw error;
  if (!data?.length) throw new ConflictError("Order changed. Refresh and try again.");
  return saved;
}
