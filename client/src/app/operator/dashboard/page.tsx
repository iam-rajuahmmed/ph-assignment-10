"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ClipboardList,
  Sparkles,
  Truck,
  PackageCheck,
  CheckCircle2,
  Scale,
  ArrowRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { RequestStatusBadge } from "@/components/ui/StatusBadge";
import { CardGridSkeleton, TableSkeleton } from "@/components/ui/Skeletons";
import type { CollectionRequest } from "@/types";

interface OperatorDashboardData {
  summary: {
    totalAssigned: number;
    newAssigned: number;
    scheduledPickups: number;
    collectedRequests: number;
    completedRequests: number;
    totalCollectedWeight: number;
    totalRecyclableWeight: number;
  };
  charts: {
    categoryDistribution: Array<{ name: string; weightKg: number; recyclableKg: number }>;
    collectionStatistics: Array<{ month: string; collections: number; weightKg: number }>;
    statusDistribution: Array<{ status: string; count: number }>;
  };
  recentRequests: CollectionRequest[];
}

const PIE_COLORS = ["#059669", "#0ea5e9", "#f59e0b", "#6366f1", "#14b8a6", "#ec4899"];

export default function OperatorDashboardPage() {
  const [data, setData] = useState<OperatorDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<OperatorDashboardData>("/operator/dashboard")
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
    totalAssigned: 0,
    newAssigned: 0,
    scheduledPickups: 0,
    collectedRequests: 0,
    completedRequests: 0,
    totalCollectedWeight: 0,
    totalRecyclableWeight: 0,
  };

  const cards = [
    { label: "Total Assigned", value: s.totalAssigned, icon: ClipboardList, color: "bg-slate-100 text-slate-700" },
    { label: "New Assigned", value: s.newAssigned, icon: Sparkles, color: "bg-sky-100 text-sky-700" },
    { label: "Scheduled Pickups", value: s.scheduledPickups, icon: Truck, color: "bg-indigo-100 text-indigo-700" },
    { label: "Collected / Awaiting", value: s.collectedRequests, icon: PackageCheck, color: "bg-amber-100 text-amber-700" },
    { label: "Completed Requests", value: s.completedRequests, icon: CheckCircle2, color: "bg-emerald-100 text-emerald-700" },
    { label: "Total Waste Collected", value: `${s.totalCollectedWeight} kg`, icon: Scale, color: "bg-teal-100 text-teal-700" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">
            Operator Dashboard
          </h2>
          <p className="text-sm text-slate-500">
            Overview of your assigned routes, collected weights, and recycling tasks.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/operator/requests"
            className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
          >
            Manage Pickups
          </Link>
          <Link
            href="/operator/recycling"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Sorting Queue
          </Link>
        </div>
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

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900">
            Collection Statistics (Weight by Month)
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Total kilograms collected across your assigned pickups
          </p>
          <div className="h-72 w-full">
            {data?.charts.collectionStatistics?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.charts.collectionStatistics}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="weightKg" name="Weight (kg)" fill="#059669" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No collected weight data yet.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900">
            Waste Category Distribution (kg)
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Share of collected waste across categories
          </p>
          <div className="h-72 w-full">
            {data?.charts.categoryDistribution?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.charts.categoryDistribution}
                    dataKey="weightKg"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label
                  >
                    {data.charts.categoryDistribution.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No category breakdown yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Assigned Requests */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h3 className="text-base font-bold text-slate-900">
            Recent Assigned Requests
          </h3>
          <Link
            href="/operator/requests"
            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:underline"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {!data?.recentRequests?.length ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No requests assigned to you yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Request #</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Area</th>
                  <th className="px-5 py-3">Preferred Date</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentRequests.map((req) => (
                  <tr key={req._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-bold text-emerald-700">
                      <Link href={`/operator/requests/${req._id}`} className="hover:underline">
                        {req.requestNumber}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-slate-800">{req.customerName}</td>
                    <td className="px-5 py-3.5 text-slate-600">{req.areaName}</td>
                    <td className="px-5 py-3.5 text-slate-600">{formatDate(req.preferredDate)}</td>
                    <td className="px-5 py-3.5">
                      <RequestStatusBadge status={req.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
