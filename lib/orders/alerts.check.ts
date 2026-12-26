import assert from "node:assert/strict";
import { alertsFor, type Alert } from "./alerts";
import * as r from "./rules";
import type { Order } from "./types";

const t = (day: number) => `2026-12-${String(day).padStart(2, "0")}T10:00:00.000Z`;
const ctx = { appUrl: "https://zafe.test", adminEmails: ["ops@zafe.test"], autoReleaseDays: 7 };
const IMPORTER = "ade@example.com";
const SUPPLIER = "sales@example.cn";
const ADMIN = "ops@zafe.test";

const input = r.cleanInput({
  supplier: {
    company: "Yiwu Bright Trading Co.",
    contact: "Li Wei",
    email: SUPPLIER,
    phone: "+86 579 0000 0000",
    bank: { beneficiary: "Yiwu Bright Trading Co.", bankName: "Bank of China", swift: "BKCHCNBJ", account: "62170000", currency: "USD" },
  },
  goods: { description: "LED bulbs", quantity: "20,000 pcs", incoterm: "fob", port: "Ningbo", invoiceRef: "PI-2291" },
  amountUsd: 10000,
  terms: "30-40-30",
  inspectionCity: "Yiwu factory",
});
const pricing = { escrowBps: 100, escrowMinNgn: 25_000, fxMarginBps: 100, inspectionFeesUsd: { "Yiwu factory": 200 } };

let o = r.createOrder(input, IMPORTER, { id: "o1", token: "tok1" }, pricing, t(1));
let sent: Alert[] = [];

// Applies a change and records the alerts it causes, as the service does.
function step(change: (x: Order) => Order) {
  const next = change(o);
  sent = alertsFor(o, next, ctx);
  o = next;
}
const to = (who: string) => sent.filter((a) => a.to.includes(who));
const subjects = (who: string) => to(who).map((a) => a.subject.split(" | ")[0]);

step((x) => r.startPayment(x, "ref1", r.quote(x, 1500)));
assert.equal(sent.length, 0, "pricing alone sends nothing");

step((x) => r.fund(x, "ref1", t(1)));
assert.deepEqual(subjects(IMPORTER), ["Payment received"]);
assert.deepEqual(subjects(SUPPLIER), ["Funds are held for your order / 订单款项已托管"]);
assert.ok(to(SUPPLIER)[0].text.split("\n").includes("Order page / 订单页面: https://zafe.test/s/tok1"), "supplier gets their own link");
assert.ok(!to(IMPORTER)[0].text.includes("tok1"), "importer email does not carry the supplier link");
assert.deepEqual(subjects(ADMIN), ["[Zafe admin] New funded order"]);

step((x) => r.acceptOrder(x, t(2)));
assert.deepEqual(subjects(IMPORTER), ["Supplier accepted your order"]);
assert.equal(to(SUPPLIER).length, 0);

step((x) => r.submitProof(x, "m1", { note: "Production started", url: "" }, t(3)));
assert.deepEqual(subjects(IMPORTER), ["Proof posted: Deposit: production starts"]);
assert.ok(to(IMPORTER)[0].text.includes("after 7 days"));

step((x) => r.release(x, "m1", t(4)));
assert.deepEqual(subjects(IMPORTER), ["Released $3,000.00: Deposit: production starts"]);
assert.deepEqual(subjects(SUPPLIER), ["Payment released: $3,000.00 / 款项已放行：$3,000.00"]);
assert.deepEqual(subjects(ADMIN), ["[Zafe admin] Payout to send: $3,000.00"]);

step((x) => r.setSupplierCheck(x, "verified", t(4)));
assert.equal(sent.length, 0);
step((x) => r.markPayoutSent(x, "m1", "TT-001", t(5)));
assert.deepEqual(subjects(SUPPLIER), ["Payment sent: $3,000.00 / 款项已汇出：$3,000.00"]);
assert.ok(to(SUPPLIER)[0].text.includes("TT-001"));

// Bill of lading: rejected, posted again, accepted. The balance waits for the inspection.
step((x) => r.submitProof(x, "m2", { note: "Shipped", url: "https://example.com/bl.pdf" }, t(6)));
assert.deepEqual(subjects(ADMIN), ["[Zafe admin] Bill of lading to check: Goods shipped (bill of lading)"]);
assert.deepEqual(subjects(IMPORTER), ["Bill of lading posted: Goods shipped (bill of lading)"]);
step((x) => r.reviewBillOfLading(x, "m2", "rejected", "Wrong consignee", t(6)));
assert.deepEqual(subjects(SUPPLIER), ["Bill of lading rejected / 提单未通过审核"]);
assert.ok(to(SUPPLIER)[0].text.includes("Wrong consignee"));
step((x) => r.submitProof(x, "m2", { note: "Fixed", url: "https://example.com/bl2.pdf" }, t(7)));
assert.equal(to(ADMIN).length, 1, "admin hears about the new bill of lading");
step((x) => r.reviewBillOfLading(x, "m2", "accepted", "", t(7)));
assert.deepEqual(subjects(IMPORTER), ["Bill of lading accepted"]);
assert.equal(to(SUPPLIER).length, 0, "nothing is released yet");

// Inspection passes: the balance releases in the same change.
step((x) => r.recordInspection(x, { result: "passed", note: "All good", url: "" }, t(8)));
assert.equal(to(IMPORTER).length, 2);
assert.ok(subjects(IMPORTER).includes("Inspection passed"));
assert.ok(subjects(IMPORTER).includes("Released $4,000.00: Goods shipped (bill of lading)"));
assert.deepEqual(subjects(SUPPLIER), ["Payment released: $4,000.00 / 款项已放行：$4,000.00"]);

// Arrival releases on its own, which completes the order.
step((x) => r.submitProof(x, "m3", { note: "Arrived Lagos", url: "" }, t(9)));
const due = r.dueForAutoRelease(o, t(20), 7)!;
step((x) => r.release(x, due.id, t(20), true));
assert.ok(subjects(IMPORTER).includes("Order complete"));
assert.ok(to(IMPORTER).some((a) => a.text.includes("released on its own")));

// A failed inspection tells both sides once and the admin about the dispute.
let f = r.createOrder(input, IMPORTER, { id: "o2", token: "tok2" }, pricing, t(1));
f = r.fund(r.startPayment(f, "ref2", r.quote(f, 1500)), "ref2", t(1));
o = r.acceptOrder(f, t(2));
step((x) => r.recordInspection(x, { result: "failed", note: "Wrong wattage", url: "" }, t(3)));
assert.deepEqual(subjects(SUPPLIER), ["Inspection failed / 验货未通过"]);
assert.deepEqual(subjects(IMPORTER), ["Inspection failed"]);
assert.deepEqual(subjects(ADMIN), ["[Zafe admin] Dispute opened by a failed inspection"]);
step((x) => r.resolveDispute(x, "importer", t(4)));
assert.deepEqual(subjects(IMPORTER), ["Dispute settled"]);
assert.deepEqual(subjects(SUPPLIER), ["Dispute settled / 争议已处理"]);
step((x) => r.settleRefund(x, { ok: true, ref: "R1" }));
assert.deepEqual(subjects(IMPORTER), ["Refund sent"]);

// A dispute the importer opens goes to the supplier and admin.
o = f;
step((x) => r.openDispute(x, "Supplier stopped replying to messages", t(3)));
assert.deepEqual(subjects(SUPPLIER), ["The buyer opened a dispute / 买家已发起争议"]);
assert.deepEqual(subjects(ADMIN), ["[Zafe admin] Dispute opened"]);

// A second dispute is announced like the first.
step((x) => r.resolveDispute(x, "supplier", t(4)));
step((x) => r.openDispute(x, "Supplier stopped replying again", t(5)));
assert.deepEqual(subjects(SUPPLIER), ["The buyer opened a dispute / 买家已发起争议"]);
assert.deepEqual(subjects(ADMIN), ["[Zafe admin] Dispute opened"]);
step((x) => r.resolveDispute(x, "importer", t(6)));
assert.deepEqual(subjects(IMPORTER), ["Dispute settled"]);

// Cancelling a paid order tells everyone who was told about the payment.
o = r.fund(r.startPayment(r.createOrder(input, IMPORTER, { id: "o4", token: "tok4" }, pricing, t(1)), "ref4", r.quote(f, 1500)), "ref4", t(1));
step((x) => r.cancelOrder(x, t(2)));
assert.deepEqual(subjects(IMPORTER), ["Order cancelled"]);
assert.equal(to(SUPPLIER).length, 1);
assert.deepEqual(subjects(ADMIN), ["[Zafe admin] Funded order cancelled"]);

// A released payout caught by a dispute: the admin is told not to send it, and the supplier hears when the hold ends.
o = r.release(r.submitProof(r.acceptOrder(f, t(2)), "m1", { note: "Production started", url: "" }, t(2)), "m1", t(2));
const beforeHold = o;
step((x) => r.openDispute(x, "The photos show a different product", t(3)));
assert.ok(to(ADMIN)[0].text.includes("Do not send $3,000.00 for Deposit: production starts until the dispute is settled."));
step((x) => r.resolveDispute(x, "importer", t(4)));
assert.ok(to(SUPPLIER)[0].text.includes("Payments released before the dispute are no longer on hold."));
o = beforeHold;
step((x) => r.recordInspection(x, { result: "failed", note: "Wrong wattage", url: "" }, t(3)));
assert.ok(to(ADMIN)[0].text.includes("Do not send $3,000.00"));
step((x) => r.setSupplierCheck(x, "rejected", t(4)));
step((x) => r.resolveDispute(x, "supplier", t(5)));
assert.ok(!to(SUPPLIER)[0].text.includes("no longer on hold"), "a rejected account is still not paid");

// No admin list means no admin emails.
assert.equal(alertsFor(f, r.openDispute(f, "Supplier stopped replying to messages", t(3)), { ...ctx, adminEmails: [] }).filter((a) => a.to.includes(ADMIN)).length, 0);

// Subjects stay on one line even when the importer typed new lines.
const messy = r.createOrder({ ...input, goods: { ...input.goods, description: "LED\nbulbs" } }, IMPORTER, { id: "o3", token: "tok3" }, pricing, t(1));
const funded = r.fund(r.startPayment(messy, "ref3", r.quote(messy, 1500)), "ref3", t(1));
for (const a of alertsFor(r.startPayment(messy, "ref3", r.quote(messy, 1500)), funded, ctx)) assert.ok(!/\n/.test(a.subject));

console.log("Order alerts: all checks passed");
