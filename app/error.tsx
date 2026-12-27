"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="page">
      <div className="wrap stack" style={{ maxWidth: 480, alignItems: "flex-start" }}>
        <h1>This page did not load</h1>
        <p className="muted">Something failed on our side. Your orders and payments are not affected. Try again in a moment.</p>
        <button className="btn btn-primary" onClick={reset}>Try again</button>
      </div>
    </main>
  );
}
