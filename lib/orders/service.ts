import { randomBytes, randomUUID } from "node:crypto";
import { env, paystackLive } from "@/lib/env";
import { sendAlerts } from "@/lib/email";
import { initializePayment, refundPayment, verifyPayment } from "@/lib/paystack";
import { alertsFor } from "./alerts";
import * as rules from "./rules";
import { countUnpaidSince, getByPaymentRef, getByToken, getOrder, insertOrder, listByStatus, saveOrder } from "./store";
import type { Order } from "./types";

const now = () => new Date().toISOString();

export function marketRate(): number {
  if (env.usdNgnRate) return env.usdNgnRate;
  if (paystackLive()) throw new rules.OrderError("The USD to NGN rate is not set. Payments are paused.");
  return 1500;
}

async function update(order: Order, change: (o: Order) => Order): Promise<Order> {
  const next = change(order);
  if (next === order) return order;
  const saved = await saveOrder(next, order.version);
  await sendAlerts(alertsFor(order, saved, { appUrl: env.appUrl, adminEmails: env.adminEmails, autoReleaseDays: env.autoReleaseDays }));
  return saved;
}

async function load(id: string): Promise<Order> {
  const order = await getOrder(id);
  if (!order) throw new rules.OrderError("Order not found.");
  return order;
}

async function ownOrder(id: string, email: string): Promise<Order> {
  const order = await load(id);
  if (order.importerEmail !== email) throw new rules.OrderError("Order not found.");
  return order;
}

async function payRefund(order: Order): Promise<Order> {
  if (!order.refund || order.refund.status === "sent") return order;
  if (!paystackLive()) return update(order, (o) => rules.settleRefund(o, { ok: true, ref: "demo" }));
  try {
    const ref = await refundPayment(order.payment!.ref, order.refund.kobo);
    return update(order, (o) => rules.settleRefund(o, { ok: true, ref }));
  } catch {
    return update(order, (o) => rules.settleRefund(o, { ok: false }));
  }
}

// Enough for a busy importer, too few to fill the database from one account.
const MAX_UNPAID_PER_DAY = 20;

export async function createOrder(email: string, raw: unknown): Promise<Order> {
  const input = rules.cleanInput(raw);
  const dayAgo = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
  if ((await countUnpaidSince(email.toLowerCase(), dayAgo)) >= MAX_UNPAID_PER_DAY) {
    throw new rules.OrderError(`You have ${MAX_UNPAID_PER_DAY} unpaid orders from the last 24 hours. Pay or cancel some before you create another.`);
  }
  const pricing = { escrowBps: env.feeBps, escrowMinNgn: env.feeMinNgn, fxMarginBps: env.fxMarginBps, inspectionFeesUsd: env.inspectionFeesUsd };
  const order = rules.createOrder(input, email, { id: randomUUID(), token: randomBytes(24).toString("hex") }, pricing, now());
  return insertOrder(order);
}

export async function startCheckout(id: string, email: string): Promise<{ url: string }> {
  const order = await ownOrder(id, email);
  const rate = marketRate();
  const ref = `zafe_${order.id.slice(0, 8)}_${Date.now()}`;
  const priced = await update(order, (o) => rules.startPayment(o, ref, rules.quote(o, rate)));
  const back = `${env.appUrl}/orders/${order.id}`;
  if (!paystackLive()) {
    await update(priced, (o) => rules.fund(o, ref, now()));
    return { url: back };
  }
  const { authorization_url } = await initializePayment({ email, kobo: priced.payment!.totalKobo, ref, callbackUrl: back, orderId: order.id });
  return { url: authorization_url };
}

export async function confirmPayment(ref: string): Promise<Order | null> {
  const order = await getByPaymentRef(ref);
  if (!order || order.status !== "awaiting_payment" || !paystackLive()) return order;
  const result = await verifyPayment(ref);
  if (!result.paid || result.currency !== "NGN" || result.kobo !== order.payment!.totalKobo) return order;
  return update(order, (o) => rules.fund(o, ref, now()));
}

export async function supplierView(token: string): Promise<Order> {
  const order = token ? await getByToken(token) : null;
  if (!order) throw new rules.OrderError("This link is not valid.");
  return order;
}

export async function supplierAccept(token: string) {
  return update(await supplierView(token), (o) => rules.acceptOrder(o, now()));
}

export async function supplierProof(token: string, milestoneId: string, proof: { note: string; url: string }) {
  return update(await supplierView(token), (o) => rules.submitProof(o, milestoneId, proof, now()));
}

export async function release(id: string, email: string, milestoneId: string) {
  return update(await ownOrder(id, email), (o) => rules.release(o, milestoneId, now()));
}

export async function dispute(id: string, email: string, reason: string) {
  return update(await ownOrder(id, email), (o) => rules.openDispute(o, reason, now()));
}

export async function cancel(id: string, email: string) {
  return payRefund(await update(await ownOrder(id, email), (o) => rules.cancelOrder(o, now())));
}

export async function adminResolve(id: string, outcome: "supplier" | "importer") {
  return payRefund(await update(await load(id), (o) => rules.resolveDispute(o, outcome, now())));
}

export async function adminRetryRefund(id: string) {
  return payRefund(await load(id));
}

export async function adminCheckSupplier(id: string, verdict: "verified" | "rejected") {
  return update(await load(id), (o) => rules.setSupplierCheck(o, verdict, now()));
}

export async function adminInspection(id: string, report: { result: string; note: string; url: string }) {
  return update(await load(id), (o) => rules.recordInspection(o, report, now()));
}

export async function adminBillOfLading(id: string, milestoneId: string, verdict: "accepted" | "rejected", note: string) {
  return update(await load(id), (o) => rules.reviewBillOfLading(o, milestoneId, verdict, note, now()));
}

export async function adminPayoutSent(id: string, milestoneId: string, ref: string) {
  return update(await load(id), (o) => rules.markPayoutSent(o, milestoneId, ref, now()));
}

export async function autoReleaseAll(): Promise<number> {
  let released = 0;
  for (const order of await listByStatus(["funded"])) {
    const due = rules.dueForAutoRelease(order, now(), env.autoReleaseDays);
    if (!due) continue;
    try {
      await update(order, (o) => rules.release(o, due.id, now(), true));
      released++;
    } catch {
      // Changed by someone else since it was loaded. The next run picks it up.
    }
  }
  return released;
}
