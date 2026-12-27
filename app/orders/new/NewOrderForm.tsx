"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { RiskResult } from "@/lib/orders/types";
import { post, Spinner, useAction } from "../../_ui/actions";
import RiskView from "../../_ui/RiskView";

const EMPTY = {
  company: "", contact: "", email: "", phone: "",
  beneficiary: "", bankName: "", swift: "", account: "", currency: "USD",
  description: "", quantity: "", incoterm: "FOB", port: "", invoiceRef: "",
  amountUsd: "", terms: "30-70", inspectionCity: "",
};

type Key = keyof typeof EMPTY;

export default function NewOrderForm({ inspectionFees }: { inspectionFees: Record<string, number> }) {
  const router = useRouter();
  const [f, setF] = useState(EMPTY);
  const [chat, setChat] = useState("");
  const [risk, setRisk] = useState<RiskResult | null>(null);
  const create = useAction();
  const check = useAction();

  const input = (key: Key, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="field">
      <span>{label}</span>
      <input className="input" value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} {...props} />
    </label>
  );

  const select = (key: Key, label: string, options: [string, string][], required = false) => (
    <label className="field">
      <span>{label}</span>
      <select className="input" required={required} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </label>
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    create.run(async () => {
      const { id } = await post<{ id: string }>("/api/orders", {
        supplier: {
          company: f.company, contact: f.contact, email: f.email, phone: f.phone,
          bank: { beneficiary: f.beneficiary, bankName: f.bankName, swift: f.swift, account: f.account, currency: f.currency },
        },
        goods: { description: f.description, quantity: f.quantity, incoterm: f.incoterm, port: f.port, invoiceRef: f.invoiceRef },
        amountUsd: Number(f.amountUsd),
        terms: f.terms,
        inspectionCity: f.inspectionCity,
        risk: risk ?? undefined,
      });
      router.push(`/orders/${id}`);
    });
  };

  return (
    <form className="stack-lg" onSubmit={submit}>
      <section className="card stack">
        <h2>Supplier</h2>
        <div className="grid2">
          {input("company", "Company name", { required: true })}
          {input("contact", "Contact person", { required: true })}
          {input("email", "Email", { required: true, type: "email" })}
          {input("phone", "WeChat or phone")}
        </div>
      </section>

      <section className="card stack">
        <h2>Supplier bank account</h2>
        <div className="note note-gold">These details cannot be changed after you create the order. If the supplier later asks you to pay a different account, treat it as a scam until you confirm on a video call.</div>
        <div className="grid2">
          {input("beneficiary", "Account name", { required: true })}
          {input("bankName", "Bank name", { required: true })}
          {input("swift", "SWIFT code", { required: true, placeholder: "8 or 11 characters" })}
          {input("account", "Account number", { required: true })}
          {select("currency", "Currency the supplier receives", [["USD", "US dollars"], ["CNY", "Chinese yuan"]])}
        </div>
      </section>

      <section className="card stack">
        <h2>Goods</h2>
        <label className="field">
          <span>Description</span>
          <textarea className="input" required value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        </label>
        <div className="grid2">
          {input("quantity", "Quantity", { required: true, placeholder: "e.g. 2 x 40ft containers" })}
          {select("incoterm", "Incoterm", [["FOB", "FOB"], ["CIF", "CIF"], ["CFR", "CFR"], ["EXW", "EXW"], ["DDP", "DDP"]])}
          {input("port", "Port of arrival", { placeholder: "e.g. Apapa, Lagos" })}
          {input("invoiceRef", "Proforma invoice number")}
        </div>
      </section>

      <section className="card stack">
        <h2>Payment</h2>
        <div className="grid2">
          {input("amountUsd", "Order value (USD)", { required: true, type: "number", min: 100, step: "0.01", inputMode: "decimal" })}
          {select("terms", "Payment stages", [
            ["30-70", "30% deposit, 70% on shipment"],
            ["30-40-30", "30% deposit, 40% on shipment, 30% on arrival"],
            ["100", "100% on shipment"],
          ])}
        </div>
        <p className="hint">You pay the naira equivalent into escrow. The rate is fixed when you pay.</p>
      </section>

      <section className="card stack">
        <div className="stack" style={{ gap: 4 }}>
          <h2>Inspection</h2>
          <p className="muted">An agent checks the goods at the factory or warehouse before they ship. The supplier gets the balance only after a passed inspection and the bill of lading. The flat fee is paid with your order.</p>
        </div>
        {select(
          "inspectionCity",
          "Where to inspect",
          [["", "Choose a location"], ...Object.entries(inspectionFees).map(([city, fee]): [string, string] => [city, `${city} · $${fee}`])],
          true,
        )}
      </section>

      <section className="card stack">
        <div className="stack" style={{ gap: 4 }}>
          <h2>Check the supplier's messages</h2>
          <p className="muted">Optional. Paste the chat or invoice text and Zafe will look for common scam signs.</p>
        </div>
        <textarea className="input" value={chat} onChange={(e) => {
            setChat(e.target.value);
            // The result belongs to the text that was checked.
            setRisk(null);
          }} placeholder="Paste messages from WeChat, WhatsApp or email" />
        <div>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={check.busy || chat.trim().length < 20}
            onClick={() => check.run(async () => setRisk(await post<RiskResult>("/api/risk", { text: chat })))}
          >
            {check.busy && <Spinner />}
            {check.busy ? "Checking…" : "Check messages"}
          </button>
        </div>
        {check.error && <span className="error">{check.error}</span>}
        {risk && <RiskView risk={risk} />}
      </section>

      <div className="stack" style={{ gap: 8 }}>
        <button className="btn btn-primary btn-block" disabled={create.busy}>
          {create.busy && <Spinner />}
          {create.busy ? "Creating order…" : "Create order"}
        </button>
        {create.error && <span className="error">{create.error}</span>}
      </div>
    </form>
  );
}
