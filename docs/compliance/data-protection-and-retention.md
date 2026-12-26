# Data protection & retention (draft)

Supports the Nigeria Data Protection Act 2023 (NDPA), the NDPR 2019 framework,
and financial record-keeping law (AML 5 years, tax 6 years).
**Draft for legal review — not legal advice.**

## Registration & roles
- Register with the **NDPC** as a data controller/processor of major importance (processing > 200 data subjects in 6 months, or a commercial ICT service) within the statutory window.
- Appoint a **Data Protection Officer** with a local presence.
- Notify the NDPC of material changes within the required period.

## What we collect and why
| Data | Purpose | Lawful basis (to confirm with counsel) |
|------|---------|----------------------------------------|
| Importer email | Sign-in, communication | Contract / consent |
| Supplier company, contact name, email, phone | Running the order | Contract / legitimate interest |
| Supplier bank details | Paying suppliers | Contract |
| Order details, proof links, pasted supplier messages | Escrow, scam check, disputes | Contract / legitimate interest |
| Waitlist name, email and source | Launch updates | Consent |
| Device / usage | Security, service operation | Legitimate interest |

## Data-subject rights (NDPA)
Access, rectification, erasure, restriction/objection, and portability. Until
self-service is built, each request has to be answered by hand. Erasure is subject to records we must keep by
law (see retention).

## Retention schedule
- **KYC + transaction records:** minimum **5 years** after the relationship/transaction (AML).
- **Financial/tax records:** **6 years** (tax) — use the longer period where both apply.
- **On account closure:** the account is **deactivated** (sign-in blocked) and data is **retained inactive** until the retention date, then **purged**. **To build:** none of this is in the code yet.
- **Settled deal records** remain with the counterparty as shared history.

## Security & processors
- Row-level security with no public policies, orders limited to their own importer, service-role key kept on the server, encryption in transit.
- Processors (payments, email, hosting, AI) engaged under appropriate terms; the minimum data shared for each purpose.

## Consent & disclosure
- Terms and Privacy are linked from the home page. **To build:** acceptance at sign-in, with the version and time stored for each user.
- Fees (escrow fee, exchange rate margin and inspection fee) are shown before payment and fixed on the order.
