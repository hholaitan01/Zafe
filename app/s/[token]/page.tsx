import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { currentEmail } from "@/lib/auth";
import { env } from "@/lib/env";
import { usd } from "@/lib/format";
import { milestoneUsd } from "@/lib/orders/rules";
import { getByToken } from "@/lib/orders/store";
import type { Milestone, MilestoneStatus, Order } from "@/lib/orders/types";
import SupplierActions from "./SupplierActions";

export const metadata: Metadata = { title: "Order for supplier", robots: { index: false, follow: false } };

const STAGE: Record<MilestoneStatus, string> = {
  pending: "Waiting for proof · 等待提交证明",
  submitted: "Waiting for the buyer · 等待买家确认",
  released: "Approved. Zafe is sending the transfer · 已批准，Zafe 正在安排汇款",
  refunded: "Refunded to the buyer · 已退款给买家",
};

// A released stage is approved first and paid by bank transfer after, so the two are worded apart.
function stage(m: Milestone, order: Order) {
  if (m.kind === "shipment" && m.status === "submitted") return "Zafe is checking the bill of lading and inspection · Zafe 正在核对提单和验货结果";
  if (m.status !== "released") return STAGE[m.status];
  if (m.payout?.status === "sent") return `Paid. Transfer reference ${m.payout.ref} · 已汇款，参考号 ${m.payout.ref}`;
  if (order.status === "disputed") return "Approved. The transfer is on hold until the dispute is settled · 已批准，争议处理完毕前暂不汇款";
  if (order.supplierCheck === "rejected") return "Approved. The transfer is on hold until the bank account is confirmed · 已批准，收款账户确认前暂不汇款";
  if (order.supplierCheck === "pending") return "Approved. Zafe confirms the bank account before it sends the transfer · 已批准，Zafe 确认收款账户后汇款";
  return STAGE.released;
}

function Bi({ en, zh }: { en: string; zh: string }) {
  return (
    <>
      {en}
      <span className="muted zh" lang="zh-Hans" style={{ display: "block", fontWeight: 400, fontSize: "0.9em" }}>{zh}</span>
    </>
  );
}

function headline(order: Order) {
  if (order.status === "awaiting_payment") return { en: "The buyer has not paid yet. Do not start production.", zh: "买家尚未付款。请勿开始生产。", tone: "note-gold" };
  if (order.status === "disputed") return { en: "This order is in dispute. Zafe will contact you by email.", zh: "此订单存在争议。Zafe 将通过电子邮件与您联系。", tone: "note-danger" };
  if (order.status === "completed" && order.milestones.every((m) => m.payout?.status !== "queued")) return { en: "Order complete. All payments have been sent to you.", zh: "订单已完成。所有款项均已汇出。", tone: "note-safe" };
  if (order.status === "completed") return { en: "Order complete. The payment stages below show which transfers are still to be sent.", zh: "订单已完成。以下付款阶段显示尚未汇出的款项。", tone: "note-safe" };
  if (order.status === "cancelled" || order.status === "refunded") return { en: "This order is closed.", zh: "此订单已关闭。", tone: "" };
  return { en: "The buyer has paid. Zafe holds the money and pays you stage by stage.", zh: "买家已付款。款项由 Zafe 托管，并按阶段支付给您。", tone: "note-safe" };
}

export default async function SupplierPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const order = await getByToken(token);
  if (!order) notFound();
  const h = headline(order);
  const isBuyer = (await currentEmail()) === order.importerEmail;
  const current = order.milestones.find((m) => m.status === "pending" || m.status === "submitted");

  return (
    <main className="page zh">
      <div className="wrap narrow stack-lg">
        <img src="/brand/zafe-lockup.svg" alt="Zafe" style={{ height: 28, width: "auto" }} />
        <div className="stack" style={{ gap: 8 }}>
          <h1>
            <Bi en={`Order for ${order.supplier.company}`} zh={`${order.supplier.company} 的订单`} />
          </h1>
          <div className={`note ${h.tone}`}>
            <Bi en={h.en} zh={h.zh} />
          </div>
        </div>

        <section className="card stack">
          <h2><Bi en="Order" zh="订单" /></h2>
          <dl className="kv">
            <dt>Goods · 货物</dt>
            <dd>{order.goods.description}</dd>
            <dt>Quantity · 数量</dt>
            <dd>{order.goods.quantity}</dd>
            <dt>Incoterm · 贸易术语</dt>
            <dd>{order.goods.incoterm}{order.goods.port && ` · ${order.goods.port}`}</dd>
            {order.goods.invoiceRef && (
              <>
                <dt>Proforma invoice · 形式发票</dt>
                <dd>{order.goods.invoiceRef}</dd>
              </>
            )}
            <dt>Order value · 订单金额</dt>
            <dd className="mono">{usd(order.amountUsd)}</dd>
          </dl>
        </section>

        <section className="card stack">
          <h2><Bi en="Your bank account" zh="您的收款账户" /></h2>
          <div className="note note-gold">
            <Bi en="Check this is your company's account. Zafe only pays this account and it cannot be changed." zh="请确认这是贵公司的账户。Zafe 只会向此账户付款，且无法更改。" />
          </div>
          {order.supplierCheck === "rejected" && (
            <div className="note note-danger">
              <Bi en="Zafe could not confirm this account, so no payment can be sent to it. Contact the buyer before you produce or ship anything." zh="Zafe 无法确认此账户，因此无法向其付款。在生产或发货前，请先联系买家。" />
            </div>
          )}
          <dl className="kv">
            <dt>Account name · 户名</dt>
            <dd>{order.supplier.bank.beneficiary}</dd>
            <dt>Bank · 银行</dt>
            <dd>{order.supplier.bank.bankName}</dd>
            <dt>SWIFT</dt>
            <dd>{order.supplier.bank.swift}</dd>
            <dt>Account · 账号</dt>
            <dd className="mono">{order.supplier.bank.account} ({order.supplier.bank.currency})</dd>
          </dl>
        </section>

        <section className="card stack">
          <h2><Bi en="Payment stages" zh="付款阶段" /></h2>
          <p className="hint">
            <Bi en="The balance is paid after the goods pass inspection and Zafe accepts the bill of lading." zh="货物验货合格且 Zafe 确认提单后，方支付尾款。" />
          </p>
          <div className="list">
            {order.milestones.map((m, i) => (
              <div key={m.id} className="list-item row between" style={{ alignItems: "flex-start" }}>
                <div className="row" style={{ alignItems: "flex-start" }}>
                  <span className={`step-dot ${m.status === "released" ? "done" : m.status === "submitted" ? "active" : ""}`}>{i + 1}</span>
                  <div className="stack" style={{ gap: 4 }}>
                    <strong><Bi en={m.label} zh={m.labelZh} /></strong>
                    <span className="small muted">{stage(m, order)}</span>
                  </div>
                </div>
                <span className="mono">{usd(milestoneUsd(order, m.id))}</span>
              </div>
            ))}
          </div>
        </section>

        {order.status === "funded" && isBuyer && (
          <div className="note">
            <Bi en="You are signed in as the buyer. Only the supplier can accept the order and post proof here. Send them this link." zh="您目前以买家身份登录。只有供应商可以在此接受订单并提交证明。请将此链接发送给供应商。" />
          </div>
        )}

        {order.status === "funded" && !isBuyer && (
          <SupplierActions
            token={token}
            accepted={Boolean(order.supplierAcceptedAt)}
            current={
              current
                ? {
                    id: current.id,
                    label: current.label,
                    labelZh: current.labelZh,
                    submitted: current.status === "submitted",
                    billOfLading: current.kind === "shipment",
                    rejected: current.billOfLading?.status === "rejected" ? current.billOfLading.note : undefined,
                  }
                : null
            }
            days={env.autoReleaseDays}
          />
        )}

        <p className="small muted">
          <Bi en="Questions about this order? Contact the buyer directly." zh="对订单有疑问？请直接联系买家。" />
        </p>
      </div>
    </main>
  );
}
