import type { Fees, Goods, Milestone, MilestoneKind, Order, OrderEvent, Quote, RiskResult, Supplier } from "./types";

export class OrderError extends Error {}

function fail(message: string): never {
  throw new OrderError(message);
}

type Stage = { kind: MilestoneKind; label: string; zh: string; percent: number };

export const TERMS = {
  "30-70": [
    { kind: "deposit", label: "Deposit: production starts", zh: "定金：开始生产", percent: 30 },
    { kind: "shipment", label: "Balance: goods shipped (bill of lading)", zh: "尾款：货物已发运（提单）", percent: 70 },
  ],
  "30-40-30": [
    { kind: "deposit", label: "Deposit: production starts", zh: "定金：开始生产", percent: 30 },
    { kind: "shipment", label: "Goods shipped (bill of lading)", zh: "货物已发运（提单）", percent: 40 },
    { kind: "arrival", label: "Goods arrive in Nigeria", zh: "货物抵达尼日利亚", percent: 30 },
  ],
  "100": [{ kind: "shipment", label: "Full payment: goods shipped (bill of lading)", zh: "全款：货物已发运（提单）", percent: 100 }],
} as const satisfies Record<string, readonly Stage[]>;

export const LOCKED_BALANCE = "The balance is paid only after a passed inspection and an accepted bill of lading.";

export type TermsKey = keyof typeof TERMS;

export interface NewOrderInput {
  supplier: Supplier;
  goods: Goods;
  amountUsd: number;
  terms: TermsKey;
  inspectionCity: string;
  risk?: RiskResult;
}

export interface Pricing {
  escrowBps: number;
  escrowMinNgn: number;
  fxMarginBps: number;
  inspectionFeesUsd: Record<string, number>;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SWIFT = /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/;

const text = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function cleanInput(raw: unknown): NewOrderInput {
  const r = (raw ?? {}) as Record<string, any>;
  const s = r.supplier ?? {};
  const b = s.bank ?? {};
  const g = r.goods ?? {};
  const supplier: Supplier = {
    company: text(s.company),
    contact: text(s.contact),
    email: text(s.email).toLowerCase(),
    phone: text(s.phone, 40),
    bank: {
      beneficiary: text(b.beneficiary),
      bankName: text(b.bankName),
      swift: text(b.swift, 40).toUpperCase().replace(/\s/g, ""),
      account: text(b.account, 40).replace(/\s/g, ""),
      currency: b.currency === "CNY" ? "CNY" : "USD",
    },
  };
  const goods: Goods = {
    description: text(g.description, 500),
    quantity: text(g.quantity, 80),
    incoterm: text(g.incoterm, 10).toUpperCase(),
    port: text(g.port, 80),
    invoiceRef: text(g.invoiceRef, 80),
  };
  const amountUsd = Math.round(Number(r.amountUsd) * 100) / 100;
  const terms = r.terms as TermsKey;

  if (!supplier.company || !supplier.contact) fail("Add the supplier's company and contact name.");
  if (!EMAIL.test(supplier.email)) fail("Add a valid supplier email.");
  if (!supplier.bank.beneficiary || !supplier.bank.bankName || !supplier.bank.account) fail("Add the supplier's full bank details.");
  if (!SWIFT.test(supplier.bank.swift)) fail("The SWIFT code should be 8 or 11 letters and digits.");
  if (!Object.hasOwn(TERMS, String(terms))) fail("Choose the payment stages from the list.");
  if (!goods.description || !goods.quantity) fail("Describe the goods and the quantity.");
  if (!Number.isFinite(amountUsd) || amountUsd < 100 || amountUsd > 1_000_000) fail("The order value must be between $100 and $1,000,000.");
  const inspectionCity = text(r.inspectionCity, 60);
  if (!inspectionCity) fail("Choose where the goods will be inspected.");

  return { supplier, goods, amountUsd, terms, inspectionCity, risk: cleanRisk(r.risk) };
}

function cleanRisk(raw: unknown): RiskResult | undefined {
  const r = raw as Partial<RiskResult> | undefined;
  if (!r || !["low", "medium", "high"].includes(r.level as string)) return undefined;
  const flags = Array.isArray(r.flags) ? r.flags.slice(0, 8).map((f) => ({ label: text(f?.label, 80), detail: text(f?.detail, 300) })) : [];
  return { level: r.level!, summary: text(r.summary, 300), flags: flags.filter((f) => f.label), source: r.source === "ai" ? "ai" : "rules" };
}

const event = (o: Order, by: OrderEvent["by"], text: string, now: string) => o.events.push({ at: now, by, text });
const clone = (o: Order): Order => structuredClone(o);

export function createOrder(input: NewOrderInput, importerEmail: string, ids: { id: string; token: string }, pricing: Pricing, now: string): Order {
  const city = input.inspectionCity;
  if (!city || !Object.hasOwn(pricing.inspectionFeesUsd, city)) fail("Choose an inspection from the list.");
  const fees: Fees = {
    escrowBps: pricing.escrowBps,
    escrowMinKobo: Math.round(pricing.escrowMinNgn * 100),
    fxMarginBps: pricing.fxMarginBps,
    inspection: { city, usd: pricing.inspectionFeesUsd[city] },
  };
  const order: Order = {
    id: ids.id,
    version: 0,
    importerEmail: importerEmail.toLowerCase(),
    status: "awaiting_payment",
    supplier: input.supplier,
    supplierToken: ids.token,
    supplierCheck: "pending",
    goods: input.goods,
    amountUsd: input.amountUsd,
    fees,
    inspection: { city },
    milestones: TERMS[input.terms].map((t, i): Milestone => ({ id: `m${i + 1}`, kind: t.kind, label: t.label, labelZh: t.zh, percent: t.percent, status: "pending" })),
    risk: input.risk,
    events: [],
    createdAt: now,
  };
  event(order, "importer", "Order created", now);
  return order;
}

export function quote(order: Pick<Order, "amountUsd" | "fees">, marketRate: number): Quote {
  const { escrowBps, escrowMinKobo, fxMarginBps, inspection } = order.fees;
  const rate = Math.round(marketRate * (10_000 + fxMarginBps)) / 10_000;
  const principalKobo = Math.round(order.amountUsd * marketRate * 100);
  const fxMarginKobo = Math.round(order.amountUsd * rate * 100) - principalKobo;
  const feeKobo = Math.max(Math.round((principalKobo * escrowBps) / 10_000), escrowMinKobo ?? 0);
  const inspectionKobo = Math.round(inspection.usd * marketRate * 100);
  return { marketRate, rate, principalKobo, fxMarginKobo, feeKobo, inspectionKobo, totalKobo: principalKobo + fxMarginKobo + feeKobo + inspectionKobo };
}

export function milestoneUsd(order: Order, id: string): number {
  const cents = Math.round(order.amountUsd * 100);
  let given = 0;
  for (let i = 0; i < order.milestones.length; i++) {
    const m = order.milestones[i];
    const share = i === order.milestones.length - 1 ? cents - given : Math.round((cents * m.percent) / 100);
    if (m.id === id) return share / 100;
    given += share;
  }
  return fail("Milestone not found.");
}

const find = (o: Order, id: string): Milestone => o.milestones.find((m) => m.id === id) ?? fail("Milestone not found.");

export function startPayment(order: Order, ref: string, priced: Quote): Order {
  if (order.status !== "awaiting_payment") fail("This order is not waiting for payment.");
  const o = clone(order);
  if (o.payment) o.earlierPayments = [...(o.earlierPayments ?? []), o.payment];
  o.payment = { ref, ...priced };
  return o;
}

// The checkout page this reference belongs to, current or earlier.
export const paymentFor = (order: Order, ref: string) => [order.payment, ...(order.earlierPayments ?? [])].find((p) => p?.ref === ref);

export function fund(order: Order, ref: string, now: string): Order {
  if (order.status !== "awaiting_payment") fail("This order is not waiting for payment.");
  if (!paymentFor(order, ref)) fail("Payment reference does not match this order.");
  const o = clone(order);
  const paid = paymentFor(o, ref)!;
  o.earlierPayments = [o.payment!, ...(o.earlierPayments ?? [])].filter((p) => p !== paid);
  o.payment = { ...paid, paidAt: now };
  o.status = "funded";
  event(o, "system", "Payment received and held in escrow", now);
  return o;
}

export function recordStrayPayment(order: Order, paid: { ref: string; kobo: number; currency: string }, now: string): Order {
  if (order.strayPayments?.some((p) => p.ref === paid.ref)) return order;
  if (order.payment?.ref === paid.ref && order.payment.paidAt) return order;
  const o = clone(order);
  o.strayPayments = [...(o.strayPayments ?? []), { ...paid, at: now }];
  event(o, "system", "A payment arrived that this order could not use. Zafe will return it", now);
  return o;
}

export function markStrayReturned(order: Order, ref: string, now: string): Order {
  const o = clone(order);
  const stray = o.strayPayments?.find((p) => p.ref === ref && !p.returnedAt) ?? fail("There is no payment to return.");
  stray.returnedAt = now;
  event(o, "admin", "The extra payment was returned", now);
  return o;
}

export function acceptOrder(order: Order, now: string): Order {
  if (order.status !== "funded") fail("This order is not funded yet.");
  if (order.supplierAcceptedAt) return order;
  const o = clone(order);
  o.supplierAcceptedAt = now;
  event(o, "supplier", "Supplier accepted the order", now);
  return o;
}

export function submitProof(order: Order, milestoneId: string, proof: { note: string; url: string }, now: string): Order {
  if (order.status !== "funded") fail("Proof can only be added while the order is active.");
  if (!order.supplierAcceptedAt) fail("Accept the order first.");
  const next = order.milestones.find((m) => m.status === "pending" || m.status === "submitted");
  if (!next || next.id !== milestoneId) fail("This is not the current milestone.");
  if (next.status === "submitted") fail("Proof is already waiting for the importer.");
  const note = text(proof.note, 1000);
  const url = text(proof.url, 500);
  if (!note) fail("Describe what was done.");
  if (url && !/^https:\/\//i.test(url)) fail("Links must start with https://");
  if (next.kind === "shipment" && !url) fail("Add a link to the bill of lading.");
  const o = clone(order);
  const m = find(o, milestoneId);
  m.status = "submitted";
  m.proof = { note, url, at: now };
  delete m.billOfLading;
  event(o, "supplier", `Proof submitted: ${m.label}`, now);
  return o;
}

function releaseInto(m: Milestone, now: string) {
  m.status = "released";
  m.releasedAt = now;
  m.payout = { status: "queued" };
}

function closeIfDone(o: Order, now: string) {
  if (o.milestones.every((m) => m.status === "released")) {
    o.status = "completed";
    o.closedAt = now;
    event(o, "system", "All milestones released. Order complete", now);
  }
}

export const inspectionPassed = (order: Order) => order.inspection?.report?.result === "passed";

export const billOfLadingAccepted = (order: Order) =>
  order.milestones.some((m) => m.kind === "shipment" && m.billOfLading?.status === "accepted");

export function balanceUnlocked(order: Order): boolean {
  return inspectionPassed(order) && billOfLadingAccepted(order);
}

export function canRelease(order: Order, m: Milestone): boolean {
  return m.kind === "deposit" || balanceUnlocked(order);
}

function releaseIfCleared(o: Order, now: string) {
  if (o.status !== "funded" || !balanceUnlocked(o)) return;
  const m = o.milestones.find((x) => x.kind === "shipment" && x.status === "submitted" && x.billOfLading?.status === "accepted");
  if (!m) return;
  releaseInto(m, now);
  event(o, "system", `Released: ${m.label}. Inspection passed and bill of lading accepted`, now);
  closeIfDone(o, now);
}

export function release(order: Order, milestoneId: string, now: string, auto = false): Order {
  if (order.status !== "funded") fail("Funds can only be released on an active order.");
  const target = find(order, milestoneId);
  if (target.status !== "submitted") fail("The supplier has not submitted proof for this milestone.");
  if (!canRelease(order, target)) fail(LOCKED_BALANCE);
  const o = clone(order);
  const m = find(o, milestoneId);
  releaseInto(m, now);
  m.autoReleased = auto || undefined;
  event(o, auto ? "system" : "importer", `${auto ? "Auto-released" : "Released"}: ${m.label}`, now);
  closeIfDone(o, now);
  return o;
}

export function dueForAutoRelease(order: Order, now: string, days: number): Milestone | undefined {
  if (order.status !== "funded") return undefined;
  const limit = Date.parse(now) - days * 86_400_000;
  return order.milestones.find((m) => m.kind !== "shipment" && m.status === "submitted" && m.proof && Date.parse(m.proof.at) <= limit && canRelease(order, m));
}

export function openDispute(order: Order, reason: string, now: string): Order {
  if (order.status !== "funded") fail("Only an active order can be disputed.");
  const why = text(reason, 1000);
  if (why.length < 10) fail("Explain what went wrong in a sentence or two.");
  const o = clone(order);
  o.status = "disputed";
  o.dispute = { reason: why, openedAt: now };
  event(o, "importer", "Dispute opened. Remaining funds are frozen", now);
  return o;
}

export function remainingPercent(order: Order): number {
  return order.milestones.filter((m) => m.status !== "released").reduce((sum, m) => sum + m.percent, 0);
}

export function resolveDispute(order: Order, outcome: "supplier" | "importer", now: string): Order {
  if (order.status !== "disputed" || !order.dispute) fail("This order has no open dispute.");
  const o = clone(order);
  o.dispute!.resolvedAt = now;
  o.dispute!.outcome = outcome;
  if (outcome === "supplier") {
    o.status = "funded";
    const open = o.milestones.filter((m) => m.status !== "released");
    const payable = open.filter((m) => m.status === "submitted" && canRelease(o, m));
    payable.forEach((m) => releaseInto(m, now));
    const held = open.length - payable.length;
    event(o, "admin", held ? `Dispute resolved for the supplier. Each remaining stage still needs its proof. ${LOCKED_BALANCE}` : "Dispute resolved for the supplier. Remaining funds released", now);
    closeIfDone(o, now);
  } else {
    const goodsKobo = (o.payment?.principalKobo ?? 0) + (o.payment?.fxMarginKobo ?? 0);
    // The inspection fee goes back too, unless an inspection has taken place.
    const inspectionKobo = o.inspection?.report ? 0 : (o.payment?.inspectionKobo ?? 0);
    const kobo = Math.round((goodsKobo * remainingPercent(o)) / 100) + inspectionKobo;
    if (kobo > 0) o.refund = { kobo, at: now, status: "pending" };
    o.milestones.filter((m) => m.status !== "released").forEach((m) => (m.status = "refunded"));
    o.status = "refunded";
    o.closedAt = now;
    event(o, "admin", "Dispute resolved for the importer. Remaining funds refunded", now);
  }
  return o;
}

export function cancelOrder(order: Order, now: string): Order {
  const unfunded = order.status === "awaiting_payment";
  const unaccepted = order.status === "funded" && !order.supplierAcceptedAt;
  if (!unfunded && !unaccepted) fail("An order can only be cancelled before the supplier accepts it.");
  const o = clone(order);
  o.status = "cancelled";
  o.closedAt = now;
  if (!unfunded && o.payment) {
    const kobo = o.payment.totalKobo - (o.inspection?.report ? o.payment.inspectionKobo : 0);
    o.refund = { kobo, at: now, status: "pending" };
  }
  event(o, "importer", unfunded ? "Order cancelled" : "Order cancelled. Refund started", now);
  return o;
}

// Claims the refund before any money moves, so two requests cannot both send it.
export function startRefund(order: Order, now: string): Order {
  if (!order.refund || order.refund.status === "sent") fail("There is no refund to send.");
  if (refundInFlight(order, now)) fail("This refund is being sent. Try again in a few minutes.");
  const o = clone(order);
  o.refund = { ...o.refund!, status: "sending", startedAt: now };
  return o;
}

const IN_FLIGHT_MS = 10 * 60_000;
export const refundInFlight = (order: Order, now: string) =>
  order.refund?.status === "sending" && Date.parse(now) - Date.parse(order.refund.startedAt ?? now) < IN_FLIGHT_MS;

export function settleRefund(order: Order, result: { ok: boolean; ref?: string }): Order {
  if (!order.refund || order.refund.status === "sent") fail("There is no refund to settle.");
  const o = clone(order);
  o.refund = { ...o.refund!, status: result.ok ? "sent" : "failed", ref: result.ref };
  return o;
}

export function setSupplierCheck(order: Order, verdict: "verified" | "rejected", now: string): Order {
  const o = clone(order);
  o.supplierCheck = verdict;
  event(o, "admin", verdict === "verified" ? "Supplier bank details verified" : "Supplier bank details rejected", now);
  return o;
}

// Released to the supplier but not transferred yet.
export const unsentPayouts = (order: Order) => order.milestones.filter((m) => m.payout?.status === "queued");

// An open dispute holds every payout that has not been sent. Settling it, for either side, lets them go.
export const payoutsHeld = (order: Order) => order.status === "disputed" && unsentPayouts(order).length > 0;

export function markPayoutSent(order: Order, milestoneId: string, ref: string, now: string): Order {
  if (order.supplierCheck !== "verified") fail("Verify the supplier before sending money.");
  if (order.status === "disputed") fail("This order is in dispute. Settle it before sending this payout.");
  const m0 = find(order, milestoneId);
  if (m0.payout?.status !== "queued") fail("This payout is not queued.");
  const reference = text(ref, 120);
  if (!reference) fail("Add the transfer reference.");
  const o = clone(order);
  const m = find(o, milestoneId);
  m.payout = { status: "sent", ref: reference, sentAt: now };
  event(o, "admin", `Paid supplier $${milestoneUsd(o, milestoneId).toLocaleString("en-US")} for: ${m.label}`, now);
  return o;
}

export function recordInspection(order: Order, report: { result: string; note: string; url: string }, now: string): Order {
  if (!order.payment?.paidAt) fail("The inspection fee has not been paid yet.");
  if (order.status !== "funded" && order.status !== "disputed") fail("This order is closed.");
  if (inspectionPassed(order)) fail("This order already has a passed inspection.");
  if (report.result !== "passed" && report.result !== "failed") fail("Choose whether the goods passed or failed.");
  const note = text(report.note, 1000);
  const url = text(report.url, 500);
  if (!note) fail("Write what the agent found.");
  if (url && !/^https:\/\//i.test(url)) fail("Links must start with https://");
  const o = clone(order);
  const passed = report.result === "passed";
  o.inspection.report = { result: passed ? "passed" : "failed", note, url, at: now };
  event(o, "admin", `Inspection ${passed ? "passed" : "failed"} (${o.inspection.city})`, now);
  if (passed) releaseIfCleared(o, now);
  else if (o.status === "funded") {
    o.status = "disputed";
    o.dispute = { reason: `Inspection failed: ${note}`, openedAt: now };
    event(o, "system", "Dispute opened. Remaining funds are frozen", now);
  }
  return o;
}

export function reviewBillOfLading(order: Order, milestoneId: string, verdict: "accepted" | "rejected", note: string, now: string): Order {
  if (order.status !== "funded" && order.status !== "disputed") fail("This order is closed.");
  const m0 = find(order, milestoneId);
  if (m0.kind !== "shipment") fail("This stage has no bill of lading.");
  if (m0.status !== "submitted") fail("The supplier has not submitted a bill of lading for this stage.");
  if (m0.billOfLading?.status === "accepted") fail("This bill of lading is already accepted.");
  const why = text(note, 500);
  if (verdict === "rejected" && !why) fail("Say what is wrong with the bill of lading.");
  const o = clone(order);
  const m = find(o, milestoneId);
  m.billOfLading = { status: verdict, note: why, at: now };
  if (verdict === "rejected") {
    m.status = "pending";
    event(o, "admin", `Bill of lading rejected: ${why}`, now);
  } else {
    event(o, "admin", "Bill of lading accepted", now);
    releaseIfCleared(o, now);
  }
  return o;
}
