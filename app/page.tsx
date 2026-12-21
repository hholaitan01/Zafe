import Link from "next/link";
import { env } from "@/lib/env";
import TopBar from "./_ui/TopBar";
import Waitlist from "./_ui/Waitlist";

const steps = [
  { title: "Create the order", body: "Enter the supplier, the goods and the bank details from the proforma invoice. The bank details lock once the order exists." },
  { title: "Pay into escrow in naira", body: "You pay by card or bank transfer. The money is held by Zafe, not sent to the supplier." },
  { title: "Inspect, then pay", body: "The deposit starts production. The balance goes to the supplier only after an agent passes the goods and Zafe accepts the bill of lading." },
];

const checks = [
  { title: "Locked bank details", body: "The most common import scam is a late message saying the account has changed. Zafe pays only the account set when the order was created." },
  { title: "Supplier message check", body: "Paste the supplier's chat or invoice before you pay. Zafe flags changed accounts, personal accounts and pressure to pay outside escrow." },
  { title: "Disputes before payout", body: "If proof does not match the order, open a dispute. The money that has not been released stays frozen until it is resolved." },
];

const faqs = () => [
  { q: "What does Zafe cost?", a: `An escrow fee of ${env.feeBps / 100}% of the order value (at least ₦${env.feeMinNgn.toLocaleString("en-NG")}), plus a ${env.fxMarginBps / 100}% margin on the exchange rate. You see both, and the locked rate, before you pay. Creating an order is free.` },
  { q: "Who checks the goods?", a: "Every order includes an inspection. An agent checks the goods at the factory or warehouse before they ship, for a flat fee set by location and paid with your order. If the goods fail, the balance stays frozen while the dispute is settled." },
  { q: "Does my supplier need to sign up?", a: "No. Your supplier gets a private link, in English and Chinese, to accept the order and post proof at each stage." },
  { q: "What if the supplier never ships?", a: "Open a dispute. Any amount not yet released is refunded to you if the supplier cannot show the goods were shipped." },
  { q: "What if I don't respond to the supplier's proof?", a: `Deposit proof that gets no reply for ${env.autoReleaseDays} days is released automatically, so production is not held up. The balance never releases on its own: it needs a passed inspection and an accepted bill of lading.` },
];

function OrderPreview() {
  return (
    <figure className="card preview stack fade-up" aria-label="Example of an order held in Zafe escrow">
      <div className="row between">
        <div className="stack" style={{ gap: 4 }}>
          <span className="small muted">Example order</span>
          <strong>400 office chairs, Foshan factory</strong>
        </div>
        <strong className="mono" style={{ fontSize: "var(--t-md)" }}>$18,400.00</strong>
      </div>
      <div>
        <div className="preview-row">
          <span className="step-dot done">1</span>
          <div className="stack" style={{ gap: 4, flex: 1 }}>
            <span>Deposit: production starts</span>
            <span className="small muted mono">30% · $5,520.00</span>
          </div>
          <span className="badge badge-safe">Released</span>
        </div>
        <div className="preview-row">
          <span className="step-dot active">2</span>
          <div className="stack" style={{ gap: 4, flex: 1 }}>
            <span>Balance: goods shipped</span>
            <span className="small muted mono">70% · $12,880.00</span>
          </div>
          <span className="badge badge-gold">Held</span>
        </div>
      </div>
      <div className="note small stack" style={{ gap: 4 }}>
        <span className="lock">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          Supplier bank details locked when the order was created
        </span>
        <span className="muted">The balance is paid after the factory inspection passes and Zafe accepts the bill of lading</span>
      </div>
    </figure>
  );
}

export default function Home() {
  return (
    <>
      <TopBar />
      <main>
        <section className="section">
          <div className="wrap hero">
            <div className="stack-lg fade-up">
              <div className="stack">
                <h1 className="hero-title">Pay Chinese suppliers without losing your money to a scam</h1>
                <p className="lead">Zafe holds your payment and releases it to the supplier in stages, as production starts and the goods ship. If the supplier does not deliver, what is left comes back to you.</p>
              </div>
              <div className="stack" style={{ maxWidth: 520, gap: 12 }}>
                <Waitlist />
                <Link href="/login" className="small muted">Already invited? Sign in</Link>
              </div>
            </div>
            <OrderPreview />
          </div>
        </section>

        <section className="section" style={{ background: "var(--card)", borderBlock: "1px solid var(--line)" }}>
          <div className="wrap stack-lg">
            <h2>How it works</h2>
            <div className="grid3">
              {steps.map((s, i) => (
                <div key={s.title} className="stack" style={{ gap: 12 }}>
                  <span className="step-dot">{i + 1}</span>
                  <h3>{s.title}</h3>
                  <p className="muted">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap stack-lg">
            <h2>Built around how import payments go wrong</h2>
            <div className="grid3">
              {checks.map((c) => (
                <div key={c.title} className="card stack" style={{ gap: 8 }}>
                  <h3>{c.title}</h3>
                  <p className="muted">{c.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap narrow stack">
            <h2>Questions</h2>
            <div>
              {faqs().map((f) => (
                <details key={f.q} className="faq">
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className="footer">
        <div className="wrap row between">
          <span>© {new Date().getFullYear()} Zafe</span>
          <span className="row">
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
            <span>Lagos, Nigeria</span>
          </span>
        </div>
      </footer>
    </>
  );
}
