"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ClipboardList,
  Clock,
  Truck,
  CheckCircle2,
  Scale,
  DollarSign,
  PlusCircle,
  ArrowRight,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  RequestStatusBadge,
  PaymentStatusBadge,
} from "@/components/ui/StatusBadge";
import { CardGridSkeleton, TableSkeleton } from "@/components/ui/Skeletons";
import type { CollectionRequest } from "@/types";

interface CustomerDashboardData {
  summary: {
    totalRequests: number;
    pendingRequests: number;
    scheduledPickups: number;
    completedCollections: number;
    totalWasteCollected: number;
    totalRecycledWaste: number;
    totalAmountPaid: number;
  };
  statusOverview: Array<{ status: string; count: number }>;
  recentRequests: CollectionRequest[];
}

export default function CustomerDashboardPage() {
  const [data, setData] = useState<CustomerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<CustomerDashboardData>("/customer/dashboard")
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <CardGridSkeleton count={6} />
        <TableSkeleton rows={5} cols={5} />
      </div>
    );
  }

  const s = data?.summary || {
    totalRequests: 0,
    pendingRequests: 0,
    scheduledPickups: 0,
    completedCollections: 0,
    totalWasteCollected: 0,
    totalRecycledWaste: 0,
    totalAmountPaid: 0,
  };

  const cards = [
    { label: "Total Requests", value: s.totalRequests, icon: ClipboardList, color: "bg-slate-100 text-slate-700" },
    { label: "Pending Requests", value: s.pendingRequests, icon: Clock, color: "bg-amber-100 text-amber-700" },
    { label: "Scheduled Pickups", value: s.scheduledPickups, icon: Truck, color: "bg-indigo-100 text-indigo-700" },
    { label: "Completed Collections", value: s.completedCollections, icon: CheckCircle2, color: "bg-emerald-100 text-emerald-700" },
    { label: "Total Waste Collected", value: `${s.totalWasteCollected} kg`, icon: Scale, color: "bg-teal-100 text-teal-700" },
    { label: "Total Amount Paid", value: formatCurrency(s.totalAmountPaid), icon: DollarSign, color: "bg-sky-100 text-sky-700" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">
            Dashboard Overview
          </h2>
          <p className="text-sm text-slate-500">
            Summary of your personal waste collection requests and payments.
          </p>
        </div>
        <Link
          href="/dashboard/request-pickup"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-emerald-700"
        >
          <PlusCircle className="h-4 w-4" />
          Request Waste Pickup
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {c.label}
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                  {c.value}
                </p>
              </div>
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${c.color}`}>
                <Icon className="h-6 w-6" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Collection Requests */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h3 className="text-base font-bold text-slate-900">
              Recent Collection Requests
            </h3>
            <Link
              href="/dashboard/requests"
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:underline"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {!data?.recentRequests?.length ? (
            <div className="p-10 text-center text-sm text-slate-500">
              You haven&apos;t submitted any waste collection requests yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Request #</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Payment</th>
                    <th className="px-5 py-3 text-right">Fee</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentRequests.map((req) => (
                    <tr key={req._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-semibold text-emerald-700">
                        <Link href={`/dashboard/requests/${req._id}`} className="hover:underline">
                          {req.requestNumber}
                        </Link>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {formatDate(req.preferredDate)}
                      </td>
                      <td className="px-5 py-3.5">
                        <RequestStatusBadge status={req.status} />
                      </td>
                      <td className="px-5 py-3.5">
                        <PaymentStatusBadge status={req.paymentStatus} />
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-slate-800">
                        {formatCurrency(req.finalTotalFee ?? req.estimatedTotalFee)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Status Overview */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900">
            Request Status Overview
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Breakdown of your requests by current workflow stage.
          </p>
          <div className="mt-5 space-y-3">
            {!data?.statusOverview?.length ? (
              <p className="text-sm text-slate-400">No requests yet.</p>
            ) : (
              data.statusOverview.map((item) => {
                const pct =
                  s.totalRequests > 0
                    ? Math.round((item.count / s.totalRequests) * 100)
                    : 0;
                return (
                  <div key={item.status} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-700">
                        {item.status.replace(/_/g, " ")}
                      </span>
                      <span className="text-slate-500">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
