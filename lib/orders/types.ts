export type OrderStatus = "awaiting_payment" | "funded" | "disputed" | "completed" | "refunded" | "cancelled";
export type MilestoneStatus = "pending" | "submitted" | "released" | "refunded";
export type SupplierCheck = "pending" | "verified" | "rejected";
export type MilestoneKind = "deposit" | "shipment" | "arrival";

export interface Bank {
  beneficiary: string;
  bankName: string;
  swift: string;
  account: string;
  currency: "USD" | "CNY";
}

export interface Supplier {
  company: string;
  contact: string;
  email: string;
  phone: string;
  bank: Bank;
}

export interface Goods {
  description: string;
  quantity: string;
  incoterm: string;
  port: string;
  invoiceRef: string;
}

export interface Milestone {
  id: string;
  kind: MilestoneKind;
  label: string;
  labelZh: string;
  percent: number;
  status: MilestoneStatus;
  proof?: { note: string; url: string; at: string };
  billOfLading?: { status: "accepted" | "rejected"; note: string; at: string };
  releasedAt?: string;
  autoReleased?: boolean;
  payout?: { status: "queued" | "sent"; ref?: string; sentAt?: string };
}

export interface Fees {
  escrowBps: number;
  escrowMinKobo: number;
  fxMarginBps: number;
  inspection: { city: string; usd: number };
}

export interface Quote {
  marketRate: number;
  rate: number;
  principalKobo: number;
  fxMarginKobo: number;
  feeKobo: number;
  inspectionKobo: number;
  totalKobo: number;
}

export interface Payment extends Quote {
  ref: string;
  paidAt?: string;
}

export interface StrayPayment {
  ref: string;
  kobo: number;
  currency: string;
  at: string;
  returnedAt?: string;
}

export interface Inspection {
  city: string;
  report?: { result: "passed" | "failed"; note: string; url: string; at: string };
}

export interface RiskFlag {
  label: string;
  detail: string;
}

export interface RiskResult {
  level: "low" | "medium" | "high";
  summary: string;
  flags: RiskFlag[];
  source: "ai" | "rules";
}

export interface OrderEvent {
  at: string;
  by: "importer" | "supplier" | "admin" | "system";
  text: string;
}

export interface Order {
  id: string;
  version: number;
  importerEmail: string;
  status: OrderStatus;
  supplier: Supplier;
  supplierToken: string;
  supplierAcceptedAt?: string;
  supplierCheck: SupplierCheck;
  goods: Goods;
  amountUsd: number;
  fees: Fees;
  inspection: Inspection;
  milestones: Milestone[];
  payment?: Payment;
  // Checkout pages opened before the current one. They can still be paid.
  earlierPayments?: Payment[];
  // Money that arrived but could not fund the order. It has to go back to the payer.
  strayPayments?: StrayPayment[];
  dispute?: { reason: string; openedAt: string; resolvedAt?: string; outcome?: "supplier" | "importer" };
  refund?: { kobo: number; at: string; status: "pending" | "sending" | "sent" | "failed"; ref?: string; startedAt?: string };
  risk?: RiskResult;
  events: OrderEvent[];
  createdAt: string;
  closedAt?: string;
}
