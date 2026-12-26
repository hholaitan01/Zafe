import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

const API = "https://api.paystack.co";
const TIMEOUT_MS = 20_000;

// Paystack answered and said no. Any other error means the outcome is unknown.
export class PaystackRefused extends Error {}

async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: init?.method ?? "GET",
    headers: { Authorization: `Bearer ${env.paystackSecret}`, "Content-Type": "application/json" },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const json = (await res.json().catch(() => null)) as { status?: boolean; message?: string; data?: T } | null;
  if (!res.ok || !json?.status) {
    const message = json?.message || `Paystack error ${res.status}`;
    throw json && res.status < 500 ? new PaystackRefused(message) : new Error(message);
  }
  return json.data as T;
}

export function initializePayment(input: { email: string; kobo: number; ref: string; callbackUrl: string; orderId: string }) {
  return call<{ authorization_url: string }>("/transaction/initialize", {
    method: "POST",
    body: {
      email: input.email,
      amount: input.kobo,
      currency: "NGN",
      reference: input.ref,
      callback_url: input.callbackUrl,
      metadata: { orderId: input.orderId },
    },
  });
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function verifyPayment(ref: string): Promise<{ id: number; paid: boolean; kobo: number; currency: string; orderId: string | null }> {
  const data = await call<{ id: number; status: string; amount: number; currency: string; metadata?: { orderId?: unknown } | string | null }>(`/transaction/verify/${encodeURIComponent(ref)}`);
  const orderId = typeof data.metadata === "object" ? data.metadata?.orderId : undefined;
  return { id: data.id, paid: data.status === "success", kobo: data.amount, currency: data.currency, orderId: typeof orderId === "string" && UUID.test(orderId) ? orderId : null };
}

export async function refundPayment(ref: string, kobo: number): Promise<string> {
  const data = await call<{ id?: number }>("/refund", { method: "POST", body: { transaction: ref, amount: kobo } });
  return String(data.id ?? ref);
}

// The refund Paystack already holds for this payment, if there is one.
export async function findRefund(ref: string, kobo: number): Promise<string | null> {
  const { id } = await verifyPayment(ref);
  const list = await call<{ id: number; amount: number; status: string }[]>(`/refund?transaction=${id}`);
  const match = list.find((r) => r.amount === kobo && r.status !== "failed");
  return match ? String(match.id) : null;
}

export function validSignature(rawBody: string, signature: string | null): boolean {
  if (!signature || !env.paystackSecret) return false;
  const expected = createHmac("sha512", env.paystackSecret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
