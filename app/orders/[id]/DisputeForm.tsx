"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { post, Spinner, useAction } from "../../_ui/actions";

export default function DisputeForm({ id }: { id: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const { busy, error, run } = useAction();

  if (!open) {
    return (
      <button className="btn btn-danger" onClick={() => setOpen(true)}>
        Open a dispute
      </button>
    );
  }

  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          await post(`/api/orders/${id}/dispute`, { reason });
          router.refresh();
        });
      }}
    >
      <label className="field">
        <span>What went wrong?</span>
        <textarea className="input" required minLength={10} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. The photos show a different product from the invoice." />
      </label>
      <p className="hint">Money not yet released is frozen until Zafe reviews the evidence from both sides. A released payment that has not been sent yet is held until then too, but still goes to the supplier.</p>
      <div className="row">
        <button className="btn btn-danger" disabled={busy}>
          {busy && <Spinner />}
          {busy ? "Opening…" : "Open dispute"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
          Keep going
        </button>
      </div>
      {error && <span className="error">{error}</span>}
    </form>
  );
}
