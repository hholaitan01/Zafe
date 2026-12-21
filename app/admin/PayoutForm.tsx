"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { post, Spinner, useAction } from "../_ui/actions";

export default function PayoutForm({ orderId, milestoneId }: { orderId: string; milestoneId: string }) {
  const router = useRouter();
  const [ref, setRef] = useState("");
  const { busy, error, run } = useAction();
  return (
    <form
      className="stack"
      style={{ gap: 8 }}
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          await post(`/api/admin/orders/${orderId}`, { action: "payout-sent", milestoneId, ref });
          router.refresh();
        });
      }}
    >
      <div className="row">
        <input className="input" required placeholder="Transfer reference" value={ref} onChange={(e) => setRef(e.target.value)} style={{ flex: 1, minWidth: 180 }} />
        <button className="btn btn-primary" disabled={busy}>
          {busy && <Spinner />}
          {busy ? "Saving…" : "Mark as sent"}
        </button>
      </div>
      {error && <span className="error">{error}</span>}
    </form>
  );
}
