# Zafe: compliance docs

Working templates for the compliance programme, kept in the repo so the controls
and the code evolve together. **These are drafts, not legal advice.** A
qualified Nigerian fintech / data-protection lawyer must review them before they
are relied on or before real customer money moves.

The full picture (every applicable law, status, and gap) lives in the
**Regulatory Compliance Register**. These files cover the pieces that are
policy + code rather than registrations:

| Doc | Register items it supports |
|-----|----------------------------|
| [`aml-cft-program.md`](./aml-cft-program.md) | C — AML/CFT programme, CDD, monitoring, NFIU reporting |
| [`incident-response-and-breach.md`](./incident-response-and-breach.md) | E, F — NDPA breach notification, Cybercrimes Act incident response |
| [`data-protection-and-retention.md`](./data-protection-and-retention.md) | A, E — retention, NDPA data rights |

## What the code already enforces

- **Payments:** a payment counts only after Paystack confirms the reference, the amount and the currency (`lib/orders/service.ts`). Webhooks must carry a valid HMAC signature (`app/api/webhooks/paystack`).
- **Supplier bank account:** locked when the order is created. No payout can be recorded until an admin marks the account as confirmed (`lib/orders/rules.ts`).
- **Balance payment:** needs a passed inspection and an accepted bill of lading. It never releases on its own.
- **Fees:** the escrow fee, the exchange rate and the inspection fee are shown before payment and fixed on the order.
- **Access:** row-level security is on with no public policies, so the database answers only to the server. Importers see only their own orders, and `/admin` is limited to `ADMIN_EMAILS`.
- **History:** every order keeps a dated list of events, and a version check stops two changes from overwriting each other.

## What the code does not do yet

These are in the drafts as plans. None of them is built.

- Identity checks (BVN, vNIN, selfie) on importers or suppliers.
- Sanctions, PEP or watchlist screening.
- Transaction monitoring, an AML review queue or report filing.
- Account closure, scheduled deletion and export of a person's data.
- A stored record of which version of the terms each person accepted.

## What is still off-code (registrations / structure)

Incorporation (CAMA) · CBN licensing + partner-bank / trust-account structure ·
SCUML + NFIU onboarding · NDPC registration + a designated DPO. None of these
are code; all gate moving real money.
