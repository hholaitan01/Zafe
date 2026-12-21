"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { post, Spinner, useAction } from "../../_ui/actions";

interface Props {
  token: string;
  accepted: boolean;
  current: { id: string; label: string; labelZh: string; submitted: boolean; billOfLading: boolean; rejected?: string } | null;
  days: number;
}

export default function SupplierActions({ token, accepted, current, days }: Props) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [url, setUrl] = useState("");
  const { busy, error, run } = useAction();
  const send = (payload: object) =>
    run(async () => {
      await post(`/api/supplier/${token}`, payload);
      router.refresh();
    });

  if (!accepted) {
    return (
      <section className="card stack">
        <h2>
          Accept the order
          <span className="muted zh" lang="zh-Hans" style={{ display: "block", fontWeight: 400, fontSize: "0.9em" }}>接受订单</span>
        </h2>
        <p className="muted">By accepting you confirm the goods, the amount and the bank account above. 接受即表示您确认上述货物、金额和收款账户。</p>
        <button className="btn btn-primary btn-block" disabled={busy} onClick={() => send({ action: "accept" })}>
          {busy && <Spinner />}
          {busy ? "Accepting… 处理中" : "Accept order · 接受订单"}
        </button>
        {error && <span className="error">{error}</span>}
      </section>
    );
  }

  if (!current) return null;

  if (current.submitted && current.billOfLading) {
    return (
      <div className="note note-safe">
        Bill of lading submitted. Zafe pays this stage once the bill of lading is accepted and the inspection has passed.
        <span style={{ display: "block" }}>提单已提交。提单核对通过且验货合格后，Zafe 将支付此阶段款项。</span>
      </div>
    );
  }

  if (current.submitted) {
    return (
      <div className="note note-safe">
        Proof submitted for “{current.label}”. The buyer has {days} days to release the payment or raise a dispute.
        <span style={{ display: "block" }}>“{current.labelZh}”的证明已提交。买家有 {days} 天时间放款或提出争议。</span>
      </div>
    );
  }

  return (
    <form
      className="card stack"
      onSubmit={(e) => {
        e.preventDefault();
        send({ action: "proof", milestoneId: current.id, note, url });
      }}
    >
      <h2>
        Submit proof: {current.label}
        <span className="muted zh" lang="zh-Hans" style={{ display: "block", fontWeight: 400, fontSize: "0.9em" }}>提交证明：{current.labelZh}</span>
      </h2>
      {current.rejected && (
        <div className="note note-danger">
          Zafe could not accept the bill of lading: {current.rejected}. Please submit it again.
          <span style={{ display: "block" }}>Zafe 无法接受该提单：{current.rejected}。请重新提交。</span>
        </div>
      )}
      <label className="field">
        <span>What was done · 完成情况说明</span>
        <textarea className="input" required value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Production started on 12 March. Bill of lading number COSU1234567. 例如：3月12日开始生产。提单号 COSU1234567。" />
      </label>
      <label className="field">
        <span>{current.billOfLading ? "Link to the bill of lading · 提单链接" : "Link to photos or documents (optional) · 照片或文件链接（可选）"}</span>
        <input className="input" type="url" required={current.billOfLading} placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />
      </label>
      <button className="btn btn-primary btn-block" disabled={busy}>
        {busy && <Spinner />}
        {busy ? "Submitting… 提交中" : "Submit proof · 提交证明"}
      </button>
      {error && <span className="error">{error}</span>}
    </form>
  );
}
