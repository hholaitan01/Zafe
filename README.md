# Zafe

Escrow for Nigerian importers buying from Chinese suppliers.

The importer pays in naira. Zafe holds the money and pays the supplier in stages: a deposit when production starts, and the balance only after the goods pass inspection and Zafe accepts the bill of lading. If the goods never ship or fail inspection, the importer gets back what has not been paid out.

## How an order works

1. **Create.** The importer enters the supplier, their bank details (locked once saved), the goods, the payment terms (30/70, 30/40/30 or 100% on shipment) and where the goods will be inspected. An optional check reads the supplier's messages for scam signs.
2. **Pay.** The importer pays the dollar amount in naira through Paystack, at a rate locked on the order. Zafe earns three ways, all shown before payment: an escrow fee on the order value with a naira minimum, a margin on the payout partner's exchange rate, and a flat fee per inspection visit, priced by location.
3. **Supplier accepts.** The supplier opens a private bilingual (English and Chinese) link, accepts the order and submits proof for each milestone. The shipment milestone needs a link to the bill of lading.
4. **Release.** The importer releases the deposit, or it releases on its own after a set number of days of silence. The shipment milestone releases only when two things are on the order: an inspection recorded as passed and a bill of lading accepted by an admin. Neither the importer nor the timer can release it earlier. A later arrival milestone works like the deposit once the balance is unlocked.
5. **Inspect.** An admin records the agent's report as passed or failed. A failed inspection opens a dispute and freezes the balance.
6. **Pay out.** An admin verifies the supplier's bank account, sends the transfer and records its reference.
7. **Alerts.** Every step emails the people who need to act: the importer, the supplier (in English and Chinese, with their private link) and the admins in `ADMIN_EMAILS`. Admins hear about new funded orders, bills of lading to check, payouts to send, disputes and failed refunds.
8. **Dispute.** The importer can freeze the unreleased money. A payout already released but not yet sent is held too, and goes out once the dispute is settled. An admin settles it for one side. Settling for the supplier releases only stages that are already cleared; the balance still waits for a passed inspection and an accepted bill of lading. Settling for the importer refunds the rest.

## Stack

Next.js 15 (App Router), React 19, TypeScript, Supabase, Paystack, Vercel.

| Path | What it holds |
| --- | --- |
| `lib/orders/rules.ts` | Every order state change and the money maths. Pure functions, no I/O. |
| `lib/orders/service.ts` | Loads and saves orders, calls Paystack, runs auto-release. |
| `lib/orders/alerts.ts` | Who to email after each change, worked out from the order before and after. Pure, no I/O. |
| `lib/email.ts` | Sends alerts through Resend. A failed email never blocks an order change. |
| `lib/orders/store.ts` | Supabase storage with a version check, or memory in demo mode. |
| `lib/risk.ts` | Supplier message check: AI plus fixed rules. |
| `app/orders` | Importer pages. |
| `app/s/[token]` | Supplier page. |
| `app/admin` | Supplier checks, inspection results, bill of lading checks, payouts, disputes and refunds. |
| `app/terms`, `app/privacy` | Draft terms of service and privacy notice. Not yet reviewed by a lawyer. |
| `supabase/schema.sql` | Tables. Run once in the Supabase SQL editor. |

## Run it

```bash
cp .env.example .env.local
npm install
npm run dev
```

With no keys set, everything runs in demo mode: sign-in is one click, payments succeed instantly and orders live in memory. Each service switches to live as soon as its keys are set (see `.env.example`).

```bash
npm run typecheck
npm run check
```

`npm run check` runs the order rules against every state change and the money maths, then checks who gets emailed at each step.
