import { date, usd } from "@/lib/format";
import { milestoneUsd } from "@/lib/orders/rules";
import type { Order } from "@/lib/orders/types";
import { MilestoneBadge } from "./Status";

export default function Milestones({ order, action }: { order: Order; action?: (id: string) => React.ReactNode }) {
  return (
    <div className="list">
      {order.milestones.map((m, i) => (
        <div key={m.id} className="list-item row" style={{ alignItems: "flex-start", gap: 16 }}>
          <span className={`step-dot ${m.status === "released" ? "done" : m.status === "submitted" ? "active" : ""}`}>{i + 1}</span>
          <div className="stack" style={{ gap: 8, flex: 1, minWidth: 0 }}>
            <div className="row between">
              <strong>{m.label}</strong>
              <span className="mono">
                {m.percent}% · {usd(milestoneUsd(order, m.id))}
              </span>
            </div>
            <div className="row">
              <MilestoneBadge status={m.status} />
              {m.payout && <span className="small muted">{m.payout.status === "sent" ? `Paid to supplier ${date(m.payout.sentAt!)}` : order.status === "disputed" ? "Payout to supplier on hold until the dispute is settled" : "Payout to supplier queued"}</span>}
            </div>
            {m.billOfLading && (
              <span className={`small ${m.billOfLading.status === "rejected" ? "error" : "muted"}`}>
                {m.billOfLading.status === "accepted" ? `Bill of lading accepted ${date(m.billOfLading.at)}` : `Bill of lading rejected: ${m.billOfLading.note}`}
              </span>
            )}
            {m.proof && (
              <div className="note stack" style={{ gap: 4 }}>
                <span>{m.proof.note}</span>
                {m.proof.url && (
                  <a href={m.proof.url} target="_blank" rel="noopener noreferrer nofollow" style={{ fontWeight: 600 }}>
                    View proof
                  </a>
                )}
                <span className="muted">Submitted {date(m.proof.at)}</span>
              </div>
            )}
            {action?.(m.id)}
          </div>
        </div>
      ))}
    </div>
  );
}
