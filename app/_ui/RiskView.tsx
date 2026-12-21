import type { RiskResult } from "@/lib/orders/types";

const TONE = { low: "note-safe", medium: "note-gold", high: "note-danger" } as const;
const TITLE = { low: "Low risk", medium: "Check before paying", high: "High risk" } as const;

export default function RiskView({ risk }: { risk: RiskResult }) {
  return (
    <div className={`note ${TONE[risk.level]} stack`} style={{ gap: 8 }}>
      <strong>{TITLE[risk.level]}</strong>
      <span>{risk.summary}</span>
      {risk.flags.length > 0 && (
        <ul className="stack" style={{ gap: 8, paddingLeft: 20 }}>
          {risk.flags.map((f) => (
            <li key={f.label}>
              <strong>{f.label}:</strong> {f.detail}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
