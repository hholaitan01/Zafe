import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

const API = "https://api.paystack.co";

async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: init?.method ?? "GET",
    headers: { Authorization: `Bearer ${env.paystackSecret}`, "Content-Type": "application/json" },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as { status?: boolean; message?: string; data?: T } | null;
  if (!res.ok || !json?.status) throw new Error(json?.message || `Paystack error ${res.status}`);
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

export async function verifyPayment(ref: string): Promise<{ paid: boolean; kobo: number; currency: string }> {
  const data = await call<{ status: string; amount: number; currency: string }>(`/transaction/verify/${encodeURIComponent(ref)}`);
  return { paid: data.status === "success", kobo: data.amount, currency: data.currency };
}

export async function refundPayment(ref: string, kobo: number): Promise<string> {
  const data = await call<{ id?: number }>("/refund", { method: "POST", body: { transaction: ref, amount: kobo } });
  return String(data.id ?? ref);
}

export function validSignature(rawBody: string, signature: string | null): boolean {
  if (!signature || !env.paystackSecret) return false;
  const expected = createHmac("sha512", env.paystackSecret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
