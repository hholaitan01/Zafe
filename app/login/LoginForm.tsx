"use client";

import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { post, Spinner, useAction } from "../_ui/actions";

export default function LoginForm({ live }: { live: boolean }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const { busy, error, run } = useAction();

  if (sent) return <div className="note note-safe">Check {email} for your sign-in link.</div>;

  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          if (!live) {
            await post("/api/auth/demo", { email });
            window.location.href = "/orders";
            return;
          }
          const { error } = await supabaseBrowser().auth.signInWithOtp({
            email,
            options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/orders` },
          });
          if (error) throw new Error(error.message);
          setSent(true);
        });
      }}
    >
      <label className="field">
        <span>Email</span>
        <input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <button className="btn btn-primary btn-block" disabled={busy}>
        {busy && <Spinner />}
        {busy ? "Sending…" : live ? "Email me a link" : "Continue"}
      </button>
      {error && <span className="error">{error}</span>}
    </form>
  );
}
