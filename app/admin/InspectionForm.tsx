"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { post, Spinner, useAction } from "../_ui/actions";

export default function InspectionForm({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [url, setUrl] = useState("");
  const { busy, error, run } = useAction();
  return (
    <form
      className="stack"
      style={{ gap: 6 }}
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          await post(`/api/admin/orders/${orderId}`, { action: "inspection-done", note, url });
          router.refresh();
        });
      }}
    >
      <textarea className="input" required placeholder="What the agent found" value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="row">
        <input className="input" type="url" placeholder="Link to photos (https://)" value={url} onChange={(e) => setUrl(e.target.value)} style={{ flex: 1, minWidth: 180 }} />
        <button className="btn btn-primary" disabled={busy}>
          {busy && <Spinner />}
          {busy ? "Saving…" : "Save report"}
        </button>
      </div>
      {error && <span className="error">{error}</span>}
    </form>
  );
}
