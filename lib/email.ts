import { env } from "@/lib/env";
import type { Alert } from "@/lib/orders/alerts";

export const emailLive = () => Boolean(env.resendKey && env.emailFrom);

// Sends order alerts through Resend. Never throws: a failed email must not undo or block an order change.
export async function sendAlerts(alerts: Alert[]): Promise<void> {
  if (!alerts.length) return;
  if (!emailLive()) {
    for (const a of alerts) console.info(`[alerts] not sent (email not set up): ${a.subject} -> ${a.to.join(", ")}`);
    return;
  }
  const results = await Promise.allSettled(
    alerts.map(async (a) => {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${env.resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: env.emailFrom, to: a.to, subject: a.subject, text: a.text, ...(env.emailReplyTo ? { reply_to: env.emailReplyTo } : {}) }),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`${res.status} ${await res.text().catch(() => "")}`.slice(0, 300));
    }),
  );
  results.forEach((r, i) => {
    if (r.status === "rejected") console.error(`[alerts] failed: ${alerts[i].subject}`, r.reason);
  });
}
