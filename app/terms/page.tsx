import type { Metadata } from "next";
import { env } from "@/lib/env";
import Legal, { type LegalSection } from "../_ui/Legal";

export const metadata: Metadata = { title: "Terms of service (draft)", robots: { index: false, follow: false } };

const sections = (): LegalSection[] => [
  {
    title: "Who we are",
    body: [
      "Zafe is operated by [company name], a company registered in Nigeria with RC number [RC number], at [registered address], Lagos (\"Zafe\", \"we\", \"us\"). These terms apply to everyone who uses Zafe: importers who create and pay for orders, and suppliers who accept orders through the link an importer sends them.",
    ],
  },
  {
    title: "What Zafe does",
    body: [
      "Zafe holds an importer's payment for an order with a supplier and pays the supplier in stages, under the rules in these terms. Zafe is not a bank, is not the seller or buyer of the goods, and is not a party to the sale contract between the importer and the supplier.",
      "Money paid into Zafe is held in a designated account with [partner bank]. Payments to suppliers outside Nigeria are sent through [licensed payout partner]. Zafe does not lend, invest or pay interest on money it holds.",
    ],
  },
  {
    title: "Who can use Zafe",
    body: [
      [
        "You must be at least 18 and able to enter a binding contract.",
        "Importers must be individuals or businesses resident in Nigeria, buying goods for lawful import.",
        "You must give accurate information and keep it up to date, and keep access to your email secure, because it is how you sign in.",
        "[Identity checks: describe the checks Zafe runs on importers and suppliers before money moves, once they are in place.]",
      ],
    ],
  },
  {
    title: "Creating an order",
    body: [
      "The importer enters the supplier's details, the goods, the order value in US dollars, the payment stages and where the goods will be inspected, usually copied from the supplier's proforma invoice. The importer is responsible for these details being correct.",
      "The supplier's bank details are locked once the order is created. Zafe pays only that account. If anyone asks you to change the account after that, treat it as a likely scam and contact us.",
    ],
  },
  {
    title: "Fees and the exchange rate",
    body: [
      "Before you pay, Zafe shows the full amount in naira, made up of:",
      [
        `The order value, converted at the payout partner's rate on the day you pay.`,
        `An exchange margin of ${env.fxMarginBps / 100}% on that rate.`,
        `An escrow fee of ${env.feeBps / 100}% of the order value, at least ₦${env.feeMinNgn.toLocaleString("en-NG")}.`,
        "A flat inspection fee for the location you choose.",
      ],
      "The rate is locked when you pay. Your card or bank may add its own charges. Fees may change for future orders; the fees shown before you pay are the ones that apply to that order.",
    ],
  },
  {
    title: "How money is paid to the supplier",
    body: [
      "Each order is split into stages. The supplier posts proof for each stage through their order link.",
      [
        `Deposit: when the supplier posts proof that production has started, the importer can release the deposit. If the importer neither releases it nor opens a dispute within ${env.autoReleaseDays} days, it is released automatically.`,
        "Balance on shipment: paid only after both of these are on the order: an inspection recorded as passed, and a bill of lading uploaded by the supplier and accepted by Zafe. Neither the importer nor a time limit can release this stage earlier.",
        `Arrival stage, where the order has one: once the balance is unlocked, the importer can release it, or it is released automatically ${env.autoReleaseDays} days after the supplier posts proof of arrival, unless a dispute is opened.`,
      ],
      "Once a stage is released, Zafe sends that amount to the supplier's locked account through the payout partner. If a dispute opens before it is sent, Zafe holds it until the dispute is settled and then sends it. A released payment cannot be recalled.",
    ],
  },
  {
    title: "Inspection",
    body: [
      "Every order includes one inspection. An agent visits the factory or warehouse you chose and checks the goods against the order: description, quantity, and a sample of units, with photos. The report appears on the order.",
      "An inspection is a check of what the agent could see on the day. It is not a guarantee that every unit is free of defects, that the goods meet any standard or regulation, or that they will arrive undamaged.",
      "If the goods fail inspection, a dispute opens and the balance stays frozen. A second inspection, if needed, may carry a further fee. [Set who pays for a re-inspection.] The inspection fee is not refunded once the inspection has taken place.",
    ],
  },
  {
    title: "Disputes",
    body: [
      "The importer can open a dispute at any time before the money is released. Opening a dispute freezes every stage that has not been released.",
      "Zafe reviews the order, the proof, the inspection report and anything either side sends, and settles the dispute for one side:",
      [
        "For the supplier: stages that are already cleared are released. The balance on shipment still needs a passed inspection and an accepted bill of lading.",
        "For the importer: the goods value and exchange margin of every unreleased stage are refunded to the importer's card or account. The escrow fee and a completed inspection fee are not refunded.",
      ],
      "Zafe aims to settle disputes within [number] business days. Zafe's decision settles how the money it holds is paid out. It does not stop either side from taking a claim about the goods to court.",
    ],
  },
  {
    title: "Cancelling an order",
    body: [
      "An order can be cancelled before the supplier accepts it. If it was paid, Zafe refunds the full amount, less the inspection fee if the inspection has already taken place.",
    ],
  },
  {
    title: "Suppliers",
    body: [
      "By accepting an order, the supplier confirms the goods, the amount and the bank account shown, and agrees that Zafe pays only that account, in the stages shown. The supplier agrees to post only genuine proof and a genuine bill of lading. Zafe may report false documents to the relevant authorities.",
    ],
  },
  {
    title: "What Zafe cannot be used for",
    body: [
      [
        "Goods on the Nigeria Customs import prohibition list, or goods that are illegal in Nigeria or China.",
        "Money laundering, terrorist financing, sanctions evasion, or any payment for someone other than the named importer and supplier.",
        "Avoiding Nigerian foreign exchange, customs or tax rules.",
      ],
      "Zafe may refuse an order, freeze money it holds and report activity to the authorities where the law requires it.",
    ],
  },
  {
    title: "Import rules are the importer's responsibility",
    body: [
      "The importer is responsible for Form M, customs duties, levies, permits and any other requirement for bringing the goods into Nigeria. Zafe does not give customs, tax or legal advice.",
    ],
  },
  {
    title: "Our liability",
    body: [
      "Zafe is responsible for holding and paying out money under these terms. Zafe is not responsible for the quality of the goods beyond what the inspection report records, for shipping delays or loss in transit, or for customs decisions.",
      "Except where the law does not allow it, Zafe's total liability for an order is limited to the fees Zafe earned on that order. Nothing in these terms limits liability for fraud or anything else that cannot be limited by law.",
    ],
  },
  {
    title: "Changes, law and contact",
    body: [
      "We may update these terms. The terms in force when you pay for an order apply to that order. These terms are governed by the laws of the Federal Republic of Nigeria, and the courts of Lagos State have jurisdiction.",
      "Questions or complaints: [support email].",
    ],
  },
];

export default function Terms() {
  return (
    <Legal
      title="Terms of service"
      updated="26 December 2026"
      intro="These terms explain how Zafe holds and pays out money for orders between Nigerian importers and their suppliers in China."
      sections={sections()}
    />
  );
}
