import type { MilestoneStatus, OrderStatus } from "@/lib/orders/types";

const ORDER: Record<OrderStatus, [string, string]> = {
  awaiting_payment: ["Awaiting payment", "badge-gold"],
  funded: ["In escrow", "badge-safe"],
  disputed: ["Disputed", "badge-danger"],
  completed: ["Completed", "badge-blue"],
  refunded: ["Refunded", ""],
  cancelled: ["Cancelled", ""],
};

const MILESTONE: Record<MilestoneStatus, [string, string]> = {
  pending: ["Waiting for supplier", ""],
  submitted: ["Proof ready to review", "badge-gold"],
  released: ["Released", "badge-safe"],
  refunded: ["Refunded", ""],
};

export const OrderBadge = ({ status }: { status: OrderStatus }) => <span className={`badge ${ORDER[status][1]}`}>{ORDER[status][0]}</span>;
export const MilestoneBadge = ({ status }: { status: MilestoneStatus }) => <span className={`badge ${MILESTONE[status][1]}`}>{MILESTONE[status][0]}</span>;
