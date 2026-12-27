import { notFound, redirect } from "next/navigation";
import { currentEmail } from "@/lib/auth";
import { env } from "@/lib/env";
import { date, ngn, usd } from "@/lib/format";
import { canRelease, LOCKED_BALANCE, quote } from "@/lib/orders/rules";
import { confirmPayment, marketRate } from "@/lib/orders/service";
import { getOrder } from "@/lib/orders/store";
import type { Order } from "@/lib/orders/types";
import { ActionButton, CopyLink } from "../../_ui/actions";
import Milestones from "../../_ui/Milestones";
import RiskView from "../../_ui/RiskView";
import { OrderBadge } from "../../_ui/Status";
import Timeline from "../../_ui/Timeline";
import TopBar from "../../_ui/TopBar";
import DisputeForm from "./DisputeForm";

export const metadata = { title: "Order" };

async function load(id: string, email: string, reference?: string): Promise<Order | null> {
  const order = await getOrder(id);
  if (!order || order.importerEmail !== email) return null;
  if (reference && !order.payment?.paidAt) {
    const confirmed = await confirmPayment(reference).catch((err) => {
      console.error("Payment not confirmed on return", reference, err);
      return null;
    });
    if (confirmed?.id === order.id) return confirmed;
  }
  return order;
}

function PayCard({ order, returning }: { order: Order; returning: boolean }) {
  let rate: number;
  try {
    rate = marketRate();
  } catch (err) {
    return <div className="note note-gold">{(err as Error).message}</div>;
  }
  const q = quote(order, rate);
  const { escrowBps, inspection } = order.fees;
  return (
    <section className="card stack">
      <h2>Pay into escrow</h2>
      {returning && <div className="note note-gold">Paystack has not confirmed your payment yet. If you just paid, do not pay again. Reload this page in a minute.</div>}
      <dl className="kv">
        <dt>Your locked rate</dt>
        <dd className="mono">₦{q.rate.toLocaleString("en-NG")} per $1</dd>
        <dt>Order value</dt>
        <dd className="mono">{usd(order.amountUsd)} = {ngn(q.principalKobo)}</dd>
        <dt>Exchange margin</dt>
        <dd className="mono">{ngn(q.fxMarginKobo)}</dd>
        <dt>Escrow fee ({escrowBps / 100}%{order.fees.escrowMinKobo ? `, at least ${ngn(order.fees.escrowMinKobo)}` : ""})</dt>
        <dd className="mono">{ngn(q.feeKobo)}</dd>
        <dt>Inspection ({inspection.city})</dt>
        <dd className="mono">{ngn(q.inspectionKobo)}</dd>
        <dt>Total to pay</dt>
        <dd className="mono" style={{ fontSize: "var(--t-md)" }}>{ngn(q.totalKobo)}</dd>
      </dl>
      <p className="hint">Our payout partner's rate today is ₦{rate.toLocaleString("en-NG")}. Your rate is fixed when you pay. {LOCKED_BALANCE}</p>
      <div className="row">
        <ActionButton url={`/api/orders/${order.id}/pay`} label="Pay now" busyLabel="Opening payment…" redirect />
        <ActionButton url={`/api/orders/${order.id}/cancel`} label="Cancel order" busyLabel="Cancelling…" variant="ghost" confirm="Cancel this order?" />
      </div>
    </section>
  );
}

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ reference?: string; trxref?: string }> }) {
  const email = await currentEmail();
  if (!email) redirect("/login");
  const { id } = await params;
  const sp = await searchParams;
  const order = await load(id, email, sp.reference ?? sp.trxref);
  if (!order) notFound();

  const active = order.status === "funded";
  const supplierLink = `${env.appUrl}/s/${order.supplierToken}`;

  return (
    <>
      <TopBar />
      <main className="page">
        <div className="wrap narrow stack-lg">
          <div className="stack" style={{ gap: 8 }}>
            <div className="row between">
              <h1>{order.supplier.company}</h1>
              <OrderBadge status={order.status} />
            </div>
            <p className="muted">
              {order.goods.quantity} · {order.goods.description}
            </p>
            <strong className="mono" style={{ fontSize: "var(--t-lg)" }}>{usd(order.amountUsd)}</strong>
          </div>

          {order.status === "awaiting_payment" && <PayCard order={order} returning={Boolean(sp.reference ?? sp.trxref)} />}

          {(active || order.status === "disputed") && (
            <section className="card stack">
              <h2>{order.supplierAcceptedAt ? "Supplier link" : "Send this link to your supplier"}</h2>
              <p className="muted">
                {order.supplierAcceptedAt
                  ? `Accepted ${date(order.supplierAcceptedAt)}. The supplier uses this link to post proof at each stage.`
                  : "Your supplier opens it to accept the order and post proof. It is in English and Chinese. Do not share it with anyone else."}
              </p>
              <CopyLink url={supplierLink} />
              {!order.supplierAcceptedAt && active && (
                <div>
                  <ActionButton url={`/api/orders/${order.id}/cancel`} label="Cancel and refund" busyLabel="Cancelling…" variant="ghost" confirm="Cancel this order and refund what you paid? An inspection already done is not refunded." />
                </div>
              )}
            </section>
          )}

          <section className="card stack">
            <h2>Payment stages</h2>
            <Milestones
              order={order}
              action={(mid) => {
                const m = order.milestones.find((x) => x.id === mid);
                if (!active || !m || m.status !== "submitted") return null;
                if (m.kind === "shipment" || !canRelease(order, m)) return <span className="hint">{LOCKED_BALANCE} Zafe releases it once both are in.</span>;
                return (
                  <div className="stack" style={{ gap: 8 }}>
                    <div>
                      <ActionButton url={`/api/orders/${order.id}/release`} payload={{ milestoneId: mid }} label="Release this payment" busyLabel="Releasing…" confirm="Release this payment to the supplier? This cannot be undone." />
                    </div>
                    <span className="hint">Releases automatically after {env.autoReleaseDays} days unless you open a dispute.</span>
                  </div>
                );
              }}
            />
          </section>

          {order.payment?.paidAt && (
            <section className="card stack">
              <h2>Inspection</h2>
              {order.inspection.report ? (
                <>
                  <span className={`badge ${order.inspection.report.result === "passed" ? "badge-safe" : "badge-danger"}`} style={{ alignSelf: "flex-start" }}>
                    {order.inspection.report.result === "passed" ? "Passed" : "Failed"}
                  </span>
                  <p>{order.inspection.report.note}</p>
                  <p className="small muted">
                    {order.inspection.city} · {date(order.inspection.report.at)}
                    {order.inspection.report.url && (
                      <>
                        {" · "}
                        <a href={order.inspection.report.url} target="_blank" rel="noopener noreferrer">Photos and report</a>
                      </>
                    )}
                  </p>
                </>
              ) : (
                <p className="muted">An agent is being booked for your inspection ({order.inspection.city}). The report appears here before the balance can be paid.</p>
              )}
            </section>
          )}

          {order.dispute && (
            <section className="card stack">
              <h2>Dispute</h2>
              <p>{order.dispute.reason}</p>
              <p className="small muted">
                Opened {date(order.dispute.openedAt)}
                {order.dispute.resolvedAt && ` · Resolved ${date(order.dispute.resolvedAt)} for the ${order.dispute.outcome === "importer" ? "importer" : "supplier"}`}
              </p>
            </section>
          )}

          {order.strayPayments?.some((p) => !p.returnedAt) && (
            <div className="note note-gold">We received a payment this order could not use. Zafe is returning it to you.</div>
          )}

          {order.refund && (
            <div className={`note ${order.refund.status === "failed" ? "note-danger" : "note-safe"}`}>
              Refund of {ngn(order.refund.kobo)}: {order.refund.status === "sent" ? "sent to your card or account" : order.refund.status === "failed" ? "could not be sent yet. Zafe will retry" : "being processed"}.
            </div>
          )}

          {active && (
            <section className="card stack">
              <h2>Something wrong?</h2>
              <p className="muted">If the proof does not match your order or the supplier stops responding, open a dispute before releasing.</p>
              <div>
                <DisputeForm id={order.id} />
              </div>
            </section>
          )}

          {order.risk && (
            <section className="card stack">
              <h2>Message check</h2>
              <RiskView risk={order.risk} />
            </section>
          )}

          <section className="card stack">
            <h2>Order details</h2>
            <dl className="kv">
              <dt>Contact</dt>
              <dd>{order.supplier.contact} · {order.supplier.email}{order.supplier.phone && ` · ${order.supplier.phone}`}</dd>
              <dt>Pays to</dt>
              <dd>{order.supplier.bank.beneficiary}</dd>
              <dt>Bank</dt>
              <dd>{order.supplier.bank.bankName} · {order.supplier.bank.swift}</dd>
              <dt>Account</dt>
              <dd className="mono">{order.supplier.bank.account} ({order.supplier.bank.currency})</dd>
              <dt>Incoterm</dt>
              <dd>{order.goods.incoterm}{order.goods.port && ` · ${order.goods.port}`}</dd>
              {order.goods.invoiceRef && (
                <>
                  <dt>Proforma invoice</dt>
                  <dd>{order.goods.invoiceRef}</dd>
                </>
              )}
              {order.payment?.paidAt && (
                <>
                  <dt>Paid</dt>
                  <dd className="mono">{ngn(order.payment.totalKobo)} at ₦{order.payment.rate.toLocaleString("en-NG")} per $1</dd>
                </>
              )}
            </dl>
          </section>

          <section className="card stack">
            <h2>Activity</h2>
            <Timeline events={order.events} />
          </section>
        </div>
      </main>
    </>
  );
}
