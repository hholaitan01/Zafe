import { redirect } from "next/navigation";
import { currentEmail } from "@/lib/auth";
import { env } from "@/lib/env";
import TopBar from "../../_ui/TopBar";
import NewOrderForm from "./NewOrderForm";

export const metadata = { title: "New order" };

export default async function NewOrder() {
  if (!(await currentEmail())) redirect("/login");
  return (
    <>
      <TopBar />
      <main className="page">
        <div className="wrap narrow stack-lg">
          <div className="stack" style={{ gap: 8 }}>
            <h1>New order</h1>
            <p className="muted">Copy the details from your supplier's proforma invoice.</p>
          </div>
          <NewOrderForm inspectionFees={env.inspectionFeesUsd} />
        </div>
      </main>
    </>
  );
}
