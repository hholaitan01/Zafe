import Link from "next/link";
import { redirect } from "next/navigation";
import { currentEmail } from "@/lib/auth";
import { usd } from "@/lib/format";
import { listForImporter } from "@/lib/orders/store";
import { OrderBadge } from "../_ui/Status";
import TopBar from "../_ui/TopBar";

export const metadata = { title: "Orders" };

export default async function Orders() {
  const email = await currentEmail();
  if (!email) redirect("/login");
  const orders = await listForImporter(email);

  return (
    <>
      <TopBar />
      <main className="page">
        <div className="wrap narrow stack-lg">
          <div className="row between">
            <h1>Orders</h1>
            <Link href="/orders/new" className="btn btn-primary">New order</Link>
          </div>
          {orders.length === 0 ? (
            <div className="card stack" style={{ alignItems: "flex-start" }}>
              <h3>No orders yet</h3>
              <p className="muted">Create an order with your supplier's proforma invoice to hand. You will need their bank details and SWIFT code.</p>
            </div>
          ) : (
            <div className="stack">
              {orders.map((o) => (
                <Link key={o.id} href={`/orders/${o.id}`} className="card card-link">
                  <div className="row between">
                    <div className="stack" style={{ gap: 2 }}>
                      <strong>{o.supplier.company}</strong>
                      <span className="small muted">{o.goods.description}</span>
                    </div>
                    <div className="stack" style={{ gap: 6, alignItems: "flex-end" }}>
                      <strong className="mono">{usd(o.amountUsd)}</strong>
                      <OrderBadge status={o.status} />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
