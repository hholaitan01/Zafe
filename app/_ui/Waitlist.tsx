"use client";

import { useState } from "react";
import { post, Spinner, useAction } from "./actions";

export default function Waitlist() {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [result, setResult] = useState<{ position?: number; code?: string } | null>(null);
  const { busy, error, run } = useAction();

  if (result) {
    const link = result.code ? `${window.location.origin}/?ref=${result.code}` : "";
    return (
      <div className="note note-safe stack" style={{ gap: 8 }}>
        <strong>You are on the list{result.position ? ` at number ${result.position}` : ""}.</strong>
        {link && <span>Share your link to move up: {link}</span>}
      </div>
    );
  }

  return (
    <form
      className="stack"
      style={{ gap: 8 }}
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          const ref = new URLSearchParams(window.location.search).get("ref") ?? undefined;
          setResult(await post("/api/waitlist", { email, company, ref }));
        });
      }}
    >
      <div className="row">
        <input className="input" type="email" required placeholder="Your work email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ flex: 1, minWidth: 220 }} aria-label="Email" />
        <input tabIndex={-1} autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} style={{ display: "none" }} aria-hidden />
        <button className="btn btn-primary" disabled={busy}>
          {busy && <Spinner />}
          {busy ? "Joining…" : "Get early access"}
        </button>
      </div>
      {error && <span className="error">{error}</span>}
    </form>
  );
}
