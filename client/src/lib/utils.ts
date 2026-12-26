import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { PaymentStatus, RequestStatus, UserRole } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return "$0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getDashboardRoute(role?: string | null): string {
  switch (role as UserRole) {
    case "admin":
      return "/admin/dashboard";
    case "operator":
      return "/operator/dashboard";
    case "customer":
    default:
      return "/dashboard";
  }
}

export function getProfileRoute(role?: string | null): string {
  if (role === "customer") return "/dashboard/profile";
  return getDashboardRoute(role);
}

export const REQUEST_STATUS_STYLES: Record<
  RequestStatus,
  { label: string; className: string }
> = {
  REQUESTED: {
    label: "Requested",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  APPROVED: {
    label: "Approved",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  REJECTED: {
    label: "Rejected",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
  SCHEDULED: {
    label: "Scheduled",
    className: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  COLLECTED: {
    label: "Collected",
    className: "bg-teal-50 text-teal-700 border-teal-200",
  },
  AWAITING_PAYMENT: {
    label: "Awaiting Payment",
    className: "bg-orange-50 text-orange-700 border-orange-200",
  },
  PAID: {
    label: "Paid",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  COMPLETED: {
    label: "Completed",
    className: "bg-green-100 text-green-800 border-green-300",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export const PAYMENT_STATUS_STYLES: Record<
  PaymentStatus | "CANCELLED",
  { label: string; className: string }
> = {
  UNPAID: {
    label: "Unpaid",
    className: "bg-slate-100 text-slate-700 border-slate-200",
  },
  PENDING: {
    label: "Pending",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  PAID: {
    label: "Paid",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  FAILED: {
    label: "Failed",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
};
