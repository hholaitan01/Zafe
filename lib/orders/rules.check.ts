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
  amountUsd: 10000.006,
  terms: "30-40-30",
  inspectionCity: "Yiwu factory",
  risk: { level: "high", summary: "x", flags: [{ label: "Bank changed", detail: "y" }], source: "ai", extra: 1 },
});
assert.equal(input.supplier.email, "sales@example.cn");
assert.equal(input.supplier.bank.swift, "BKCHCNBJ");
assert.equal(input.amountUsd, 10000.01);
assert.throws(() => r.cleanInput({ ...input, amountUsd: 50 }), r.OrderError);
const swift = (code: string) => r.cleanInput({ ...input, supplier: { ...input.supplier, bank: { ...input.supplier.bank, swift: code } } }).supplier.bank.swift;
assert.equal(swift("BKCH CN BJ 110"), "BKCHCNBJ110");
assert.throws(() => swift("BKCHCNBJ1101"), r.OrderError);
for (const terms of ["100%", "toString", undefined]) assert.throws(() => r.cleanInput({ ...input, terms }), r.OrderError);
assert.throws(() => r.cleanInput({ ...input, supplier: { ...input.supplier, bank: { ...input.supplier.bank, swift: "BAD" } } }), r.OrderError);
assert.throws(() => r.cleanInput({ ...input, inspectionCity: "" }), r.OrderError);

const pricing = { escrowBps: 100, escrowMinNgn: 25_000, fxMarginBps: 100, inspectionFeesUsd: { "Yiwu factory": 200 } };
assert.throws(() => r.createOrder({ ...input, inspectionCity: "Atlantis" }, "a@b.co", { id: "x", token: "x" }, pricing, now), r.OrderError);

let o = r.createOrder({ ...input, inspectionCity: "Yiwu factory" }, "Ade@Example.com", { id: "o1", token: "t1" }, pricing, now);
assert.deepEqual(o.fees, { escrowBps: 100, escrowMinKobo: 2_500_000, fxMarginBps: 100, inspection: { city: "Yiwu factory", usd: 200 } });
const q = r.quote(o, 1500);
assert.equal(q.rate, 1515);
assert.equal(q.principalKobo, 1_500_001_500);
assert.equal(q.fxMarginKobo, 15_000_015);
assert.equal(q.feeKobo, 15_000_015);
assert.equal(q.inspectionKobo, 30_000_000);
assert.equal(r.quote({ amountUsd: 100, fees: o.fees }, 1500).feeKobo, 2_500_000);
assert.equal(q.totalKobo, q.principalKobo + q.fxMarginKobo + q.feeKobo + q.inspectionKobo);
assert.equal(o.importerEmail, "ade@example.com");
assert.deepEqual(o.milestones.map((m) => m.percent), [30, 40, 30]);
assert.deepEqual(o.milestones.map((m) => m.kind), ["deposit", "shipment", "arrival"]);
const shares = o.milestones.map((m) => r.milestoneUsd(o, m.id));
assert.equal(Math.round(shares.reduce((a, b) => a + b, 0) * 100), 1_000_001);

assert.throws(() => r.fund(o, "x", now), r.OrderError);
assert.throws(() => r.recordInspection(o, { result: "passed", note: "ok", url: "" }, now), r.OrderError);
o = r.startPayment(o, "ref1", q);
assert.throws(() => r.fund(o, "wrong", now), r.OrderError);

// A second checkout page does not lose the first: either one can be paid, at its own price.
const reopened = r.startPayment(o, "ref1b", r.quote(o, 1600));
const paidFirst = r.fund(reopened, "ref1", now);
assert.equal(paidFirst.payment?.ref, "ref1");
assert.equal(paidFirst.payment?.totalKobo, q.totalKobo);
assert.deepEqual(paidFirst.earlierPayments?.map((p) => p.ref), ["ref1b"]);

// Money that arrives for a closed order is kept on record until it is returned.
let stray = r.recordStrayPayment(r.cancelOrder(o, now), { ref: "ref1", kobo: q.totalKobo, currency: "NGN" }, now);
assert.equal(stray.strayPayments?.length, 1);
assert.equal(r.recordStrayPayment(stray, { ref: "ref1", kobo: q.totalKobo, currency: "NGN" }, now), stray);
stray = r.markStrayReturned(stray, "ref1", now);
assert.throws(() => r.markStrayReturned(stray, "ref1", now), r.OrderError);

o = r.fund(o, "ref1", now);
assert.equal(o.status, "funded");

// Deposit: importer releases, or it releases after days of silence.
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

// Balance: needs a passed inspection and an accepted bill of lading. Nothing else releases it.
const deposited = o;
assert.throws(() => r.submitProof(o, "m2", { note: "Shipped, B/L COSU1234567", url: "" }, now), r.OrderError);
o = r.submitProof(o, "m2", { note: "Shipped, B/L COSU1234567", url: "https://example.com/bl.pdf" }, now);
assert.throws(() => r.release(o, "m2", later), r.OrderError);
assert.equal(r.dueForAutoRelease(o, "2027-02-01T00:00:00.000Z", 7), undefined);
assert.throws(() => r.reviewBillOfLading(o, "m2", "rejected", " ", now), r.OrderError);
assert.throws(() => r.reviewBillOfLading(o, "m1", "accepted", "", now), r.OrderError);

const rejected = r.reviewBillOfLading(o, "m2", "rejected", "Consignee name does not match", now);
assert.equal(rejected.milestones[1].status, "pending");
const resubmitted = r.submitProof(rejected, "m2", { note: "Corrected B/L", url: "https://example.com/bl2.pdf" }, now);
assert.equal(resubmitted.milestones[1].billOfLading, undefined);

o = r.reviewBillOfLading(o, "m2", "accepted", "", now);
assert.equal(o.milestones[1].status, "submitted");
assert.throws(() => r.release(o, "m2", now), r.OrderError);
assert.throws(() => r.recordInspection(o, { result: "maybe", note: "ok", url: "" }, now), r.OrderError);
o = r.recordInspection(o, { result: "passed", note: "Goods match the sample", url: "https://example.com/r" }, now);
assert.equal(o.milestones[1].status, "released");
assert.equal(o.milestones[1].payout?.status, "queued");
assert.equal(o.status, "funded");
assert.throws(() => r.recordInspection(o, { result: "failed", note: "again", url: "" }, now), r.OrderError);

// Inspection first, bill of lading second releases the same way.
let p2 = r.recordInspection(deposited, { result: "passed", note: "Goods match", url: "" }, now);
p2 = r.submitProof(p2, "m2", { note: "Shipped", url: "https://example.com/bl.pdf" }, now);
assert.equal(p2.milestones[1].status, "submitted");
p2 = r.reviewBillOfLading(p2, "m2", "accepted", "", now);
assert.equal(p2.milestones[1].status, "released");

// Arrival stage: released by the importer or after days of silence, once the balance is unlocked.
o = r.submitProof(o, "m3", { note: "Arrived at Apapa", url: "" }, now);
assert.equal(r.dueForAutoRelease(o, later, 7)?.id, "m3");
const done = r.release(o, "m3", now);
assert.equal(done.status, "completed");

// A failed inspection freezes the balance in a dispute.
let f = r.recordInspection(deposited, { result: "failed", note: "Wrong colour on 40% of units", url: "" }, now);
assert.equal(f.status, "disputed");
assert.equal(f.inspection.report?.result, "failed");
assert.throws(() => r.release(f, "m2", now), r.OrderError);
const refunded = r.resolveDispute(f, "importer", now);
assert.equal(refunded.status, "refunded");
assert.equal(refunded.refund?.kobo, Math.round(((q.principalKobo + q.fxMarginKobo) * 70) / 100));
assert.equal(r.settleRefund(refunded, { ok: false }).refund?.status, "failed");

// With no inspection done, the inspection fee goes back with the goods money.
const uninspected = r.resolveDispute(r.openDispute(deposited, "Supplier stopped replying to messages", now), "importer", now);
assert.equal(uninspected.refund?.kobo, Math.round(((q.principalKobo + q.fxMarginKobo) * 70) / 100) + q.inspectionKobo);

// A released payout that has not been sent is held while a dispute is open, then goes out whichever side wins.
let h = r.createOrder(input, "a@b.co", { id: "o6", token: "t6" }, pricing, now);
h = r.setSupplierCheck(r.acceptOrder(r.fund(r.startPayment(h, "ref6", r.quote(h, 1500)), "ref6", now), now), "verified", now);
h = r.release(r.submitProof(h, "m1", { note: "Production started", url: "" }, now), "m1", now);
assert.equal(r.payoutsHeld(h), false);
for (const disputed of [
  r.openDispute(h, "The factory photos show a different product", now),
  r.recordInspection(h, { result: "failed", note: "Wrong wattage", url: "" }, now),
]) {
  assert.equal(r.payoutsHeld(disputed), true);
  assert.throws(() => r.markPayoutSent(disputed, "m1", "SWIFT456", now), /in dispute/);
  for (const side of ["supplier", "importer"] as const) {
    const settled = r.resolveDispute(disputed, side, now);
    assert.equal(r.payoutsHeld(settled), false);
    assert.equal(r.markPayoutSent(settled, "m1", "SWIFT456", now).milestones[0].payout?.status, "sent");
  }
}
assert.equal(r.payoutsHeld(r.openDispute(deposited, "Supplier stopped replying to messages", now)), false, "nothing to hold once it is sent");

// A refund is claimed before it is sent, so it cannot go out twice.
const sending = r.startRefund(refunded, now);
assert.throws(() => r.startRefund(sending, now), r.OrderError);
assert.equal(r.startRefund(sending, later).refund?.status, "sending");
assert.throws(() => r.startRefund(r.settleRefund(sending, { ok: true, ref: "1" }), later), r.OrderError);

// Resolving for the supplier reopens the order but cannot skip the inspection or the bill of lading.
f = r.resolveDispute(f, "supplier", now);
assert.equal(f.status, "funded");
assert.ok(f.milestones.slice(1).every((m) => m.status === "pending"));
f = r.recordInspection(f, { result: "passed", note: "Re-inspection: fixed", url: "" }, now);
f = r.submitProof(f, "m2", { note: "Shipped", url: "https://example.com/bl.pdf" }, now);
f = r.openDispute(f, "Supplier asked for more money before loading.", now);
f = r.reviewBillOfLading(f, "m2", "accepted", "", now);
assert.equal(f.milestones[1].status, "submitted");
f = r.resolveDispute(f, "supplier", now);
assert.equal(f.milestones[1].status, "released");
assert.equal(f.milestones[2].status, "pending", "arrival still needs its proof");
assert.equal(f.status, "funded");

// A supplier who never accepted or posted proof is not paid by winning a dispute.
let idle = r.createOrder(input, "a@b.co", { id: "o5", token: "t5" }, pricing, now);
idle = r.fund(r.startPayment(idle, "ref5", r.quote(idle, 1500)), "ref5", now);
idle = r.resolveDispute(r.openDispute(idle, "Supplier never replied to me", now), "supplier", now);
assert.ok(idle.milestones.every((m) => m.status === "pending"));

let c = r.createOrder(input, "a@b.co", { id: "o2", token: "t2" }, pricing, now);
c = r.fund(r.startPayment(c, "ref2", r.quote(c, 1500)), "ref2", now);
assert.equal(r.cancelOrder(c, now).refund?.kobo, q.totalKobo);
c = r.recordInspection(c, { result: "passed", note: "Seen", url: "" }, now);
c = r.cancelOrder(c, now);
assert.equal(c.status, "cancelled");
assert.equal(c.refund?.kobo, q.totalKobo - q.inspectionKobo);

console.log("Order rules: all checks passed");
