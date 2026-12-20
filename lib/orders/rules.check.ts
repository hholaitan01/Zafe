import assert from "node:assert/strict";
import * as r from "./rules";

const now = "2026-12-20T10:00:00.000Z";
const later = "2026-12-28T10:00:00.000Z";

const input = r.cleanInput({
  supplier: {
    company: "Yiwu Bright Trading Co.",
    contact: "Li Wei",
    email: "SALES@example.cn",
    phone: "+86 579 0000 0000",
    bank: { beneficiary: "Yiwu Bright Trading Co.", bankName: "Bank of China", swift: "bkch cnbj", account: "6217 0000 1234", currency: "USD" },
  },
  goods: { description: "LED bulbs", quantity: "20,000 pcs", incoterm: "fob", port: "Ningbo", invoiceRef: "PI-2291" },
  amountUsd: 10000.005,
  terms: "30-40-30",
  risk: { level: "high", summary: "x", flags: [{ label: "Bank changed", detail: "y" }], source: "ai", extra: 1 },
});
assert.equal(input.supplier.email, "sales@example.cn");
assert.equal(input.supplier.bank.swift, "BKCHCNBJ");
assert.equal(input.amountUsd, 10000.01);
assert.throws(() => r.cleanInput({ ...input, amountUsd: 50 }), r.OrderError);
assert.throws(() => r.cleanInput({ ...input, supplier: { ...input.supplier, bank: { ...input.supplier.bank, swift: "BAD" } } }), r.OrderError);

const q = r.quote(10000.01, 200, 1500);
assert.equal(q.principalKobo, 1_500_001_500);
assert.equal(q.feeKobo, 30_000_030);
assert.equal(q.totalKobo, q.principalKobo + q.feeKobo);

let o = r.createOrder(input, "Ade@Example.com", { id: "o1", token: "t1" }, 200, now);
assert.equal(o.importerEmail, "ade@example.com");
assert.deepEqual(o.milestones.map((m) => m.percent), [30, 40, 30]);
const shares = o.milestones.map((m) => r.milestoneUsd(o, m.id));
assert.equal(Math.round(shares.reduce((a, b) => a + b, 0) * 100), 1_000_001);

assert.throws(() => r.fund(o, "x", now), r.OrderError);
o = r.startPayment(o, { ref: "ref1", fxRate: 1500, ...q });
assert.throws(() => r.fund(o, "wrong", now), r.OrderError);
o = r.fund(o, "ref1", now);
assert.equal(o.status, "funded");

assert.throws(() => r.submitProof(o, "m1", { note: "done", url: "" }, now), r.OrderError);
o = r.acceptOrder(o, now);
assert.throws(() => r.submitProof(o, "m2", { note: "done", url: "" }, now), r.OrderError);
assert.throws(() => r.submitProof(o, "m1", { note: "done", url: "http://x" }, now), r.OrderError);
assert.throws(() => r.cancelOrder(o, now), r.OrderError);
o = r.submitProof(o, "m1", { note: "Production started", url: "https://example.com/p.jpg" }, now);
assert.throws(() => r.release(o, "m2", now), r.OrderError);
assert.equal(r.dueForAutoRelease(o, now, 7), undefined);
assert.equal(r.dueForAutoRelease(o, later, 7)?.id, "m1");
o = r.release(o, "m1", later, true);
assert.equal(o.milestones[0].payout?.status, "queued");
assert.equal(r.remainingPercent(o), 70);

assert.throws(() => r.markPayoutSent(o, "m1", "SWIFT123", now), r.OrderError);
o = r.setSupplierCheck(o, "verified", now);
assert.throws(() => r.markPayoutSent(o, "m1", " ", now), r.OrderError);
o = r.markPayoutSent(o, "m1", "SWIFT123", now);
assert.equal(o.milestones[0].payout?.status, "sent");

assert.throws(() => r.openDispute(o, "bad", now), r.OrderError);
o = r.openDispute(o, "Goods never shipped after deposit.", now);
assert.throws(() => r.release(o, "m2", now), r.OrderError);
const refunded = r.resolveDispute(o, "importer", now);
assert.equal(refunded.status, "refunded");
assert.equal(refunded.refund?.kobo, Math.round((q.principalKobo * 70) / 100));
assert.equal(r.settleRefund(refunded, { ok: false }).refund?.status, "failed");
const paid = r.resolveDispute(o, "supplier", now);
assert.equal(paid.status, "completed");
assert.ok(paid.milestones.every((m) => m.status === "released" && m.payout));

let c = r.createOrder(input, "a@b.co", { id: "o2", token: "t2" }, 200, now);
c = r.fund(r.startPayment(c, { ref: "ref2", fxRate: 1500, ...q }), "ref2", now);
c = r.cancelOrder(c, now);
assert.equal(c.status, "cancelled");
assert.equal(c.refund?.kobo, q.totalKobo);

console.log("Order rules: all checks passed");
