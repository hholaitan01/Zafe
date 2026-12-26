import { usd } from "../format";
import { LOCKED_BALANCE, milestoneUsd, payoutsHeld, unsentPayouts } from "./rules";
import type { Milestone, Order } from "./types";

export interface Alert {
  to: string[];
  subject: string;
  text: string;
}

export interface AlertContext {
  appUrl: string;
  adminEmails: string[];
  autoReleaseDays: number;
}

const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();

// Works out who to email by comparing an order before and after a change.
// Pure, so it can be checked without sending anything.
export function alertsFor(before: Order, after: Order, ctx: AlertContext): Alert[] {
  const out: Alert[] = [];
  const name = oneLine(`${after.supplier.company}: ${after.goods.description}`);
  const orderUrl = `${ctx.appUrl}/orders/${after.id}`;
  const supplierUrl = `${ctx.appUrl}/s/${after.supplierToken}`;
  const adminUrl = `${ctx.appUrl}/admin`;

  const importer = (subject: string, ...lines: string[]) =>
    out.push({ to: [after.importerEmail], subject: `${subject} | ${name}`, text: [...lines, "", `Open the order: ${orderUrl}`].join("\n") });
  const supplier = (subject: string, subjectZh: string, en: string[], zh: string[]) =>
    out.push({
      to: [after.supplier.email],
      subject: `${subject} / ${subjectZh} | ${oneLine(after.goods.description)}`,
      text: [...en, "", ...zh, "", `Order page / 订单页面: ${supplierUrl}`, "Do not share this link. / 请勿与他人分享此链接。"].join("\n"),
    });
  const admins = (subject: string, ...lines: string[]) => {
    if (ctx.adminEmails.length) out.push({ to: ctx.adminEmails, subject: `[Zafe admin] ${subject} | ${name}`, text: [...lines, "", `Admin: ${adminUrl}`].join("\n") });
  };

  const was = (m: Milestone) => before.milestones.find((x) => x.id === m.id);

  // Payment received.
  if (before.status === "awaiting_payment" && after.status === "funded") {
    importer("Payment received", `Your payment for ${usd(after.amountUsd)} is held in escrow.`, "Send your supplier the link on the order page if you have not already.");
    supplier(
      "Funds are held for your order",
      "订单款项已托管",
      [`${usd(after.amountUsd)} for ${oneLine(after.goods.description)} is held in escrow by Zafe.`, "Open the order page to accept it. You are paid stage by stage as you post proof."],
      [`买家已将 ${usd(after.amountUsd)} 托管在 Zafe。`, "请打开订单页面接受订单。每个阶段提交凭证后即可收款。"],
    );
    admins("New funded order", `Book the inspection in ${after.inspection.city}.`, "Check the supplier's bank details before any payout.");
  }

  // Supplier accepted.
  if (!before.supplierAcceptedAt && after.supplierAcceptedAt) {
    importer("Supplier accepted your order", `${after.supplier.company} accepted the order. You will hear from us when they post proof.`);
  }

  for (const m of after.milestones) {
    const prev = was(m);
    if (!prev) continue;

    // Proof posted.
    if (prev.status !== "submitted" && m.status === "submitted") {
      if (m.kind === "shipment") {
        importer(`Bill of lading posted: ${m.label}`, "The supplier posted the bill of lading. Zafe checks it and the inspection result before the balance is paid.", LOCKED_BALANCE);
        admins(`Bill of lading to check: ${m.label}`, `Note from the supplier: ${m.proof?.note ?? ""}`, `Link: ${m.proof?.url ?? ""}`);
      } else {
        importer(
          `Proof posted: ${m.label}`,
          `Note from the supplier: ${m.proof?.note ?? ""}`,
          `Release ${usd(milestoneUsd(after, m.id))} if it looks right, or open a dispute. If you do nothing, it releases on its own after ${ctx.autoReleaseDays} days.`,
        );
      }
    }

    // Bill of lading reviewed.
    if (prev.billOfLading?.status !== "rejected" && m.billOfLading?.status === "rejected") {
      supplier(
        "Bill of lading rejected",
        "提单未通过审核",
        [`Zafe could not accept the bill of lading for: ${m.label}.`, `Reason: ${m.billOfLading.note}`, "Post a corrected one on the order page."],
        [`Zafe 未能接受以下阶段的提单：${m.labelZh}。`, `原因：${m.billOfLading.note}`, "请在订单页面重新提交正确的提单。"],
      );
    }
    if (prev.billOfLading?.status !== "accepted" && m.billOfLading?.status === "accepted" && m.status !== "released") {
      importer("Bill of lading accepted", `Zafe accepted the bill of lading for: ${m.label}.`, "The balance is paid once the inspection has passed.");
    }

    // Money released.
    if (prev.status !== "released" && m.status === "released") {
      const amount = usd(milestoneUsd(after, m.id));
      importer(`Released ${amount}: ${m.label}`, m.autoReleased ? `This stage released on its own after ${ctx.autoReleaseDays} days with no reply.` : `${amount} is released to the supplier.`);
      supplier(
        `Payment released: ${amount}`,
        `款项已放行：${amount}`,
        [`${amount} is released for: ${m.label}. Zafe is sending it to your bank account.`],
        [`${m.labelZh} 阶段的 ${amount} 已放行，Zafe 正在汇入您的银行账户。`],
      );
      admins(`Payout to send: ${amount}`, `Stage: ${m.label}`, "Send it to the verified bank account and record the reference.");
    }

    // Payout sent.
    if (prev.payout?.status !== "sent" && m.payout?.status === "sent") {
      const amount = usd(milestoneUsd(after, m.id));
      supplier(
        `Payment sent: ${amount}`,
        `款项已汇出：${amount}`,
        [`${amount} for ${m.label} was sent to your bank account.`, `Reference: ${m.payout.ref ?? ""}`],
        [`${m.labelZh} 阶段的 ${amount} 已汇入您的银行账户。`, `参考号：${m.payout.ref ?? ""}`],
      );
    }
  }

  // Inspection recorded.
  const report = after.inspection.report;
  const newReport = Boolean(report && before.inspection.report?.at !== report.at);
  if (report && newReport) {
    if (report.result === "passed") {
      importer("Inspection passed", `The inspection in ${after.inspection.city} passed.`, `Agent's note: ${report.note}`);
    } else {
      importer("Inspection failed", `The inspection in ${after.inspection.city} failed.`, `Agent's note: ${report.note}`, "The remaining funds are frozen while Zafe looks into it.");
      supplier(
        "Inspection failed",
        "验货未通过",
        [`The inspection in ${after.inspection.city} failed.`, `Agent's note: ${report.note}`, "Payments are on hold while Zafe looks into it."],
        ["验货未通过。", `验货员备注：${report.note}`, "Zafe 处理期间，付款暂停。"],
      );
    }
  }

  // Dispute opened. The supplier already heard about a failed inspection above.
  const byInspection = newReport && report?.result === "failed";
  const newDispute = after.dispute && after.dispute.openedAt !== before.dispute?.openedAt;
  // The admin may still have the earlier "Payout to send" email, so say which payouts to stop.
  const doNotSend = payoutsHeld(after) ? unsentPayouts(after).map((m) => `Do not send ${usd(milestoneUsd(after, m.id))} for ${m.label} until the dispute is settled.`) : [];
  if (newDispute && after.dispute && !byInspection) {
    admins("Dispute opened", `Reason: ${after.dispute.reason}`, ...doNotSend);
    supplier(
      "The buyer opened a dispute",
      "买家已发起争议",
      [`Reason: ${after.dispute.reason}`, "Payments are on hold while Zafe looks into it."],
      [`原因：${after.dispute.reason}`, "Zafe 处理期间，付款暂停。"],
    );
  } else if (newDispute && after.dispute) {
    admins("Dispute opened by a failed inspection", `Reason: ${after.dispute.reason}`, ...doNotSend);
  }

  // Dispute settled.
  if (after.dispute?.resolvedAt && after.dispute.resolvedAt !== before.dispute?.resolvedAt) {
    const forSupplier = after.dispute.outcome === "supplier";
    // The supplier was told payments are on hold, so say when that ends.
    const resumed = payoutsHeld(before) && after.supplierCheck !== "rejected";
    importer("Dispute settled", forSupplier ? "Zafe settled the dispute for the supplier." : "Zafe settled the dispute in your favour. The remaining funds are being refunded.");
    supplier(
      "Dispute settled",
      "争议已处理",
      [
        forSupplier ? "Zafe settled the dispute in your favour." : "Zafe settled the dispute for the buyer. The remaining funds go back to the buyer.",
        ...(resumed ? ["Payments released before the dispute are no longer on hold."] : []),
      ],
      [forSupplier ? "Zafe 已判定争议对您有利。" : "Zafe 已判定争议对买家有利，剩余款项将退还买家。", ...(resumed ? ["争议前已放行的款项不再暂停支付。"] : [])],
    );
  }

  // Cancelled after it was paid. The supplier was already told the money is held.
  if (before.status === "funded" && after.status === "cancelled") {
    importer("Order cancelled", "Your order is cancelled and your refund has started.");
    supplier(
      "The buyer cancelled this order",
      "买家已取消订单",
      ["The buyer cancelled this order before you accepted it. Please do not start production or ship."],
      ["买家在您接受订单之前取消了订单。请不要开始生产或发货。"],
    );
    admins("Funded order cancelled", "The refund has started. Cancel any inspection already booked.");
  }

  // Supplier account rejected.
  if (before.supplierCheck !== "rejected" && after.supplierCheck === "rejected") {
    importer("Supplier account not confirmed", "Zafe could not confirm that the bank account belongs to your supplier. No money will be sent to it.", "Do not pay the supplier directly. If you are in doubt, open a dispute on the order page.");
  }

  // A payment the order could not use.
  for (const p of after.strayPayments ?? []) {
    if (before.strayPayments?.some((x) => x.ref === p.ref)) continue;
    const amount = `${p.currency} ${(p.kobo / 100).toLocaleString("en-US")}`;
    importer("Extra payment received", `We received ${amount} that this order could not use. Zafe is returning it to you.`);
    admins("Payment to return", `${amount}, Paystack reference ${p.ref}. Refund it in Paystack, then mark it returned in admin.`);
  }

  // Refund.
  if (before.refund?.status !== "sent" && after.refund?.status === "sent") {
    importer("Refund sent", "Your refund was sent to the card or account you paid with.");
  }
  if (before.refund?.status !== "failed" && after.refund?.status === "failed") {
    admins("Refund failed", "Retry it from admin.");
  }

  // Order complete.
  if (before.status !== "completed" && after.status === "completed") {
    importer("Order complete", "Every stage is released. Thank you for using Zafe.");
  }

  return out;
}
