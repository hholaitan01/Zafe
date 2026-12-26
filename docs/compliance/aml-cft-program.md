# AML / CFT programme (draft)

Supports the Money Laundering (Prevention & Prohibition) Act 2022, the Terrorism
(Prevention & Prohibition) Act 2022, and CBN AML/CFT/CPF regulations.
**Draft for legal review — not legal advice.**

## 1. Governance
- Appoint a **Compliance Officer** (and a board-level owner) responsible for this programme.
- Register with **SCUML** (EFCC) and onboard with the **NFIU** once incorporated.
- Review this programme at least annually and after any material change.

## 2. Risk-based approach
- Maintain a written **risk assessment** across customer, product, channel, and geography risk.
- Higher-risk customers/relationships get enhanced due diligence and closer monitoring.

## 3. Customer due diligence (CDD)
- **Suppliers:** confirm that the bank account belongs to the company before any payout. Today an admin does this by hand and the code blocks payouts until it is done. **To build:** company registration and beneficial owner checks.
- **Importers:** tiered KYC by transaction value, with more checks above a set threshold (target: the ₦1m review line). **To build.** Today an importer signs in with an email link only.
- **Screening:** sanctions / PEP / watchlist screening at onboarding and on an ongoing basis. **To build:** connect a screening provider before real customer money moves, and stop the order on a match.
- Keep CDD data current; refresh for higher-risk customers.

## 4. Ongoing monitoring
- **To build:** rules that flag orders for review by an admin:
  - single transaction ≥ **₦5m** (individual) / **₦10m** (corporate) → potential currency-transaction report;
  - large transaction ≥ **₦1m** → review parties and source of funds;
  - a high-risk result from the supplier message check, or a dispute settled against the supplier.
- Watch for structuring (amounts split to stay under thresholds) across an importer's orders. **To build.**

## 5. Reporting
- **Suspicious Transaction Reports (STR):** file with the NFIU promptly on reasonable suspicion — no minimum amount.
- **Currency/threshold reports (CTR):** for single transactions at/above the thresholds above, within **7 days**.
- Foreign transfers over **US$10,000** carry additional reporting.
- Keep a log of what was reviewed, the decision, and any filing.

## 6. Record-keeping
- Retain CDD and transaction records a minimum of **5 years** (align to the longer 6-year tax period). **To build:** account closure that keeps the records for that period, then deletes them.

## 7. Training & audit
- Train staff on AML/CFT obligations and red flags.
- Independent periodic testing of the programme.
