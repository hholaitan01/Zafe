import type { Metadata } from "next";
import Legal, { type LegalSection } from "../_ui/Legal";

export const metadata: Metadata = { title: "Privacy notice (draft)", robots: { index: false, follow: false } };

const sections: LegalSection[] = [
  {
    title: "Who is responsible for your data",
    body: [
      "[Company name], RC number [RC number], [registered address], Lagos, is the data controller for personal data processed through Zafe. Our data protection officer can be reached at [DPO email]. This notice is written to meet the Nigeria Data Protection Act 2023.",
    ],
  },
  {
    title: "What we collect",
    body: [
      [
        "Importers: email address, used to sign in with a one-time link, and the orders you create.",
        "Waitlist: email address and, if you give it, your name and how you heard about us.",
        "Suppliers: company name, contact name, email, phone number and bank details, as entered by the importer from the proforma invoice.",
        "Orders: goods, quantities, order value, payment stages, proof and documents the supplier posts (including the bill of lading), inspection reports and photos, disputes and the order's activity history.",
        "Payments: the payment reference, amount and status from our payment processor. We do not see or store full card numbers.",
        "Message check: text you paste so we can check it for signs of fraud. We keep the result of the check on your order, not the text itself.",
        "Technical data: a sign-in cookie, and server logs such as IP address and browser type, used to keep the service secure.",
      ],
    ],
  },
  {
    title: "Why we use it",
    body: [
      [
        "To run each order: take payment, hold it, arrange the inspection, check the bill of lading and pay the supplier. Lawful basis: contract.",
        "To prevent fraud and keep accounts secure, including the message check. Lawful basis: legitimate interest.",
        "To keep financial records and meet anti-money-laundering and tax law. Lawful basis: legal obligation.",
        "To tell waitlist members when Zafe opens to them. Lawful basis: consent, which you can withdraw at any time.",
      ],
      "We do not sell personal data, and we do not use it for advertising.",
    ],
  },
  {
    title: "Who we share it with",
    body: [
      [
        "Our payment processor, to take and refund importer payments. [Name.]",
        "Our payout partner and the banks involved, to pay suppliers. [Name.]",
        "Inspection agents in China, who receive the goods details and the supplier's name and address to carry out the inspection. [Name.]",
        "Our hosting, database and email providers, and the AI service that runs the message check. [Names.]",
        "Courts, regulators and law enforcement, where the law requires it.",
      ],
      "Each provider gets only what it needs for its task and is bound by a written agreement.",
    ],
  },
  {
    title: "Sending data outside Nigeria",
    body: [
      "Some of these providers are in China, the United States or the European Union. When we send personal data outside Nigeria we rely on the safeguards the Nigeria Data Protection Act 2023 allows. [Confirm the transfer basis for each provider.]",
    ],
  },
  {
    title: "How long we keep it",
    body: [
      "We keep order and payment records for at least [5] years after an order closes, as Nigerian financial and tax law requires. Waitlist entries are deleted when you ask or when Zafe no longer needs them. Server logs are kept for [number] days.",
    ],
  },
  {
    title: "Your rights",
    body: [
      "You can ask to see the data we hold about you, correct it, delete it, restrict or object to how we use it, receive a copy in a portable format, and withdraw consent. Some records must be kept by law even if you ask us to delete them; we will tell you when that applies.",
      "Write to [DPO email]. We reply within 30 days. You can also complain to the Nigeria Data Protection Commission.",
    ],
  },
  {
    title: "Security",
    body: [
      "Data is encrypted in transit. Order data is stored in a database that only our server can read, and supplier bank details cannot be changed once an order exists. If a breach puts your data at risk, we will tell you and the Nigeria Data Protection Commission as the law requires.",
    ],
  },
  {
    title: "Children",
    body: ["Zafe is for adults running import businesses. We do not knowingly collect data from anyone under 18."],
  },
  {
    title: "Changes",
    body: ["We will post any change to this notice here and, where it matters, tell you by email."],
  },
];

export default function Privacy() {
  return (
    <Legal
      title="Privacy notice"
      updated="21 December 2026"
      intro="This notice explains what personal data Zafe collects, why, who it goes to and the choices you have."
      sections={sections}
    />
  );
}
