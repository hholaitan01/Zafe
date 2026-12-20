# Zafe

Escrow for Nigerian importers buying from Chinese suppliers.

The importer pays in naira. Zafe holds the money and pays the supplier in stages: a deposit when production starts, the balance when the goods ship. Each payment goes out only after the supplier shows proof and the importer releases it. If the goods never ship, the importer gets back what has not been paid out.

## How an order works

1. **Create.** The importer enters the supplier, their bank details (locked once saved), the goods and the payment terms: 30/70, 30/40/30 or 100% on shipment. An optional check reads the supplier's messages for scam signs.
2. **Pay.** The importer pays the dollar amount in naira through Paystack, at a rate locked on the order. Zafe earns three ways, all shown before payment: an escrow fee on the order value with a naira minimum, a margin on the payout partner's exchange rate, and a flat fee per inspection visit, priced by location.
3. **Supplier accepts.** The supplier opens a private bilingual (English and Chinese) link, accepts the order and submits proof for each milestone: photos, a bill of lading, a tracking link.
4. **Release.** The importer releases each milestone. A milestone with proof releases on its own after a set number of days if the importer does nothing.
5. **Pay out.** An admin verifies the supplier's bank account, sends the transfer and records its reference.
6. **Dispute.** The importer can freeze the unreleased money. An admin settles it for one side: release the rest to the supplier or refund the rest to the importer.

## Stack

Next.js 15 (App Router), React 19, TypeScript, Supabase, Paystack, Vercel.

| Path | What it holds |
| --- | --- |
| `lib/orders/rules.ts` | Every order state change and the money maths. Pure functions, no I/O. |
| `lib/orders/service.ts` | Loads and saves orders, calls Paystack, runs auto-release. |
| `lib/orders/store.ts` | Supabase storage with a version check, or memory in demo mode. |
| `lib/risk.ts` | Supplier message check: AI plus fixed rules. |
| `app/orders` | Importer pages. |
| `app/s/[token]` | Supplier page. |
| `app/admin` | Supplier checks, inspection reports, payouts, disputes and refunds. |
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

`npm run check` runs the order rules against every state change and the money maths.
