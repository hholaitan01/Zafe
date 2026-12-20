import Link from "next/link";
import { notFound } from "next/navigation";
import { currentEmail, isAdminEmail } from "@/lib/auth";
import { date, ngn, usd } from "@/lib/format";
import { milestoneUsd } from "@/lib/orders/rules";
import { listAll } from "@/lib/orders/store";
import type { Order } from "@/lib/orders/types";
import { ActionButton } from "../_ui/actions";
import Milestones from "../_ui/Milestones";
import { OrderBadge } from "../_ui/Status";
import TopBar from "../_ui/TopBar";
import InspectionForm from "./InspectionForm";
import PayoutForm from "./PayoutForm";

export const metadata = { title: "Admin", robots: { index: false } };

const api = (o: Order) => `/api/admin/orders/${o.id}`;

function Bank({ order }: { order: Order }) {
  const b = order.supplier.bank;
  return (
    <dl className="kv">
      <dt>Supplier</dt>
      <dd>{order.supplier.company} · {order.supplier.contact} · {order.supplier.email}</dd>
      <dt>Account name</dt>
      <dd>{b.beneficiary}</dd>
      <dt>Bank</dt>
      <dd>{b.bankName} · {b.swift}</dd>
      <dt>Account</dt>
      <dd className="mono">{b.account} ({b.currency})</dd>
      <dt>Importer</dt>
      <dd>{order.importerEmail}</dd>
    </dl>
  );
}

function Section({ title, empty, children }: { title: string; empty: string; children: React.ReactNode[] }) {
  return (
    <section className="stack">
      <h2>{title}</h2>
      {children.length ? children : <p className="muted">{empty}</p>}
    </section>
  );
}

export default async function Admin() {
  if (!isAdminEmail(await currentEmail())) notFound();
  const orders = await listAll();
  const live = orders.filter((o) => o.status === "funded" || o.status === "disputed" || o.status === "completed");
  const toCheck = live.filter((o) => o.supplierCheck === "pending");
  const inspections = orders.filter((o) => (o.status === "funded" || o.status === "disputed") && o.inspection && !o.inspection.report);
  const payouts = live.flatMap((o) => o.milestones.filter((m) => m.payout?.status === "queued").map((m) => ({ o, m })));
  const disputes = orders.filter((o) => o.status === "disputed");
  const refunds = orders.filter((o) => o.refund && o.refund.status !== "sent");

  return (
    <>
      <TopBar />
      <main className="page">
        <div className="wrap stack-lg" style={{ maxWidth: 880 }}>
          <h1>Admin</h1>

          <Section title="Verify supplier accounts" empty="Nothing to verify.">
            {toCheck.map((o) => (
              <div key={o.id} className="card stack">
                <Bank order={o} />
                <p className="hint">Confirm the account belongs to the supplier, ideally on a video call with someone at the company. Payouts stay blocked until verified.</p>
                <div className="row">
                  <ActionButton url={api(o)} payload={{ action: "verify" }} label="Verified" busyLabel="Saving…" size="sm" />
                  <ActionButton url={api(o)} payload={{ action: "reject" }} label="Reject" busyLabel="Saving…" size="sm" variant="danger" confirm="Mark this supplier account as rejected?" />
                </div>
              </div>
            ))}
          </Section>

          <Section title="Inspections to arrange" empty="No inspections waiting.">
            {inspections.map((o) => (
              <div key={o.id} className="card stack">
                <div className="row between">
                  <strong>{o.supplier.company}</strong>
                  <span className="small muted">{o.inspection!.city}</span>
                </div>
                <p className="small muted">{o.goods.quantity} · {o.goods.description}</p>
                <InspectionForm orderId={o.id} />
              </div>
            ))}
          </Section>

          <Section title="Payouts to send" empty="No payouts waiting.">
            {payouts.map(({ o, m }) => (
              <div key={`${o.id}-${m.id}`} className="card stack">
                <div className="row between">
                  <strong>{m.label}</strong>
                  <strong className="mono">{usd(milestoneUsd(o, m.id))}</strong>
                </div>
                <Bank order={o} />
                {o.supplierCheck === "verified" ? (
                  <PayoutForm orderId={o.id} milestoneId={m.id} />
                ) : (
                  <div className="note note-gold">Verify the supplier account before sending.</div>
                )}
              </div>
            ))}
          </Section>

          <Section title="Disputes" empty="No open disputes.">
            {disputes.map((o) => (
              <div key={o.id} className="card stack">
                <div className="row between">
                  <strong>{o.supplier.company}</strong>
                  <span className="small muted">Opened {date(o.dispute!.openedAt)}</span>
                </div>
                <div className="note note-danger">{o.dispute!.reason}</div>
                <Milestones order={o} />
                <div className="row">
                  <ActionButton url={api(o)} payload={{ action: "resolve-supplier" }} label="Release the rest to supplier" busyLabel="Resolving…" size="sm" confirm="Release all remaining money to the supplier?" />
                  <ActionButton url={api(o)} payload={{ action: "resolve-importer" }} label="Refund the rest to importer" busyLabel="Resolving…" size="sm" variant="danger" confirm="Refund all unreleased money to the importer?" />
                </div>
              </div>
            ))}
          </Section>

          <Section title="Refunds not sent" empty="No refunds waiting.">
            {refunds.map((o) => (
              <div key={o.id} className="card row between">
                <span>
                  {o.importerEmail} · {ngn(o.refund!.kobo)} · {o.refund!.status}
                </span>
                <ActionButton url={api(o)} payload={{ action: "retry-refund" }} label="Retry refund" busyLabel="Retrying…" size="sm" variant="ghost" />
              </div>
            ))}
          </Section>

          <Section title="All orders" empty="No orders yet.">
            {orders.length
              ? [
                  <div key="all" className="card list">
                    {orders.slice(0, 100).map((o) => (
                      <div key={o.id} className="list-item row between">
                        <span>
                          <strong>{o.supplier.company}</strong>
                          <span className="small muted"> · {o.importerEmail} · {date(o.createdAt)}</span>
                        </span>
                        <span className="row">
                          <span className="mono">{usd(o.amountUsd)}</span>
                          <OrderBadge status={o.status} />
                        </span>
                      </div>
                    ))}
                  </div>,
                ]
              : []}
          </Section>
          <Link href="/orders" className="small muted">Back to orders</Link>
        </div>
      </main>
    </>
  );
}
