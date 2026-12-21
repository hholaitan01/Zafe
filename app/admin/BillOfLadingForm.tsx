"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { post, Spinner, useAction } from "../_ui/actions";

export default function BillOfLadingForm({ orderId, milestoneId }: { orderId: string; milestoneId: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [pending, setPending] = useState<"" | "bl-accept" | "bl-reject">("");
  const { busy, error, run } = useAction();
  const send = (action: "bl-accept" | "bl-reject") => {
    setPending(action);
    run(async () => {
      await post(`/api/admin/orders/${orderId}`, { action, milestoneId, note });
      router.refresh();
    });
  };
  return (
    <div className="stack" style={{ gap: 6 }}>
      <input className="input" placeholder="What is wrong (needed to reject)" value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="row">
        <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => send("bl-accept")}>
          {busy && pending === "bl-accept" && <Spinner />}
          {busy && pending === "bl-accept" ? "Saving…" : "Accept bill of lading"}
        </button>
        <button className="btn btn-danger btn-sm" disabled={busy || !note.trim()} onClick={() => send("bl-reject")}>
          {busy && pending === "bl-reject" && <Spinner />}
          {busy && pending === "bl-reject" ? "Saving…" : "Reject"}
        </button>
      </div>
      {error && <span className="error">{error}</span>}
    </div>
  );
}
