import {
  PAYMENT_STATUS_STYLES,
  REQUEST_STATUS_STYLES,
} from "@/lib/utils";
import type { PaymentStatus, ProcessingStatus, RequestStatus } from "@/types";

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const cfg = REQUEST_STATUS_STYLES[status] || {
    label: status,
    className: "bg-slate-100 text-slate-700 border-slate-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}

export function PaymentStatusBadge({
  status,
}: {
  status: PaymentStatus | "CANCELLED";
}) {
  const cfg = PAYMENT_STATUS_STYLES[status] || {
    label: status,
    className: "bg-slate-100 text-slate-700 border-slate-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}

export function ProcessingStatusBadge({
  status,
}: {
  status: ProcessingStatus;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${
        status === "PROCESSED"
          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
          : "bg-amber-50 text-amber-700 border-amber-200"
      }`}
    >
      {status === "PROCESSED" ? "Processed" : "Pending"}
    </span>
  );
}
