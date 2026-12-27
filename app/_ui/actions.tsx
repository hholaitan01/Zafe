"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export async function post<T = Record<string, unknown>>(url: string, payload?: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload ?? {}) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Something went wrong. Please try again.");
  return json as T;
}

export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async <T,>(fn: () => Promise<T>): Promise<T | undefined> => {
    setBusy(true);
    setError("");
    try {
      return await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

export function Spinner() {
  return <span className="spinner" aria-hidden />;
}

export function ActionButton(props: {
  url: string;
  payload?: unknown;
  label: string;
  busyLabel: string;
  variant?: "primary" | "ghost" | "danger";
  size?: "sm";
  confirm?: string;
  redirect?: boolean;
}) {
  const router = useRouter();
  const { busy, error, run } = useAction();
  const click = () =>
    run(async () => {
      if (props.confirm && !window.confirm(props.confirm)) return;
      const res = await post<{ url?: string }>(props.url, props.payload);
      if (props.redirect && res.url) window.location.href = res.url;
      else router.refresh();
    });
  return (
    <span className="stack" style={{ gap: 8 }}>
      <button className={`btn btn-${props.variant ?? "primary"}${props.size ? " btn-sm" : ""}`} onClick={click} disabled={busy}>
        {busy && <Spinner />}
        {busy ? props.busyLabel : props.label}
      </button>
      {error && <span className="error">{error}</span>}
    </span>
  );
}

export function SignOut() {
  const { busy, run } = useAction();
  return (
    <button
      className="btn btn-ghost btn-sm"
      disabled={busy}
      onClick={() =>
        run(async () => {
          await post("/api/auth/signout");
          window.location.href = "/";
        })
      }
    >
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}

export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="row">
      <input ref={input} className="input" readOnly value={url} onFocus={(e) => e.currentTarget.select()} style={{ flex: 1, minWidth: 200 }} />
      <button
        className="btn btn-ghost"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
          } catch {
            // Some in-app browsers refuse. Select the link so it can be copied by hand.
            input.current?.focus();
            return;
          }
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        }}
      >
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  );
}
