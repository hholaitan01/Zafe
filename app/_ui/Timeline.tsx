import { date } from "@/lib/format";
import type { OrderEvent } from "@/lib/orders/types";

const WHO = { importer: "You", supplier: "Supplier", admin: "Zafe", system: "Zafe" } as const;

export default function Timeline({ events, importerLabel = "You" }: { events: OrderEvent[]; importerLabel?: string }) {
  return (
    <ol className="list" style={{ listStyle: "none" }}>
      {[...events].reverse().map((e, i) => (
        <li key={i} className="list-item row between" style={{ padding: "10px 0" }}>
          <span>
            <strong>{e.by === "importer" ? importerLabel : WHO[e.by]}:</strong> {e.text}
          </span>
          <span className="small muted">{date(e.at)}</span>
        </li>
      ))}
    </ol>
  );
}
