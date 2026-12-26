"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Users,
  UserCheck,
  ClipboardList,
  Clock,
  Truck,
  CheckCircle2,
  Scale,
  Recycle,
  DollarSign,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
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
import { formatCurrency, formatDate } from "@/lib/utils";
import { RequestStatusBadge } from "@/components/ui/StatusBadge";
import { CardGridSkeleton, TableSkeleton } from "@/components/ui/Skeletons";
import type { CollectionRequest } from "@/types";

interface AdminDashboardData {
  summary: {
    totalCustomers: number;
    totalOperators: number;
    totalRequests: number;
    pendingRequests: number;
    scheduledPickups: number;
    completedRequests: number;
    totalWasteCollected: number;
    totalRecycledWaste: number;
    totalRevenue: number;
  };
  charts: {
    monthlyRequests: Array<{ month: string; requests: number; collectedWeightKg: number }>;
    monthlyRevenue: Array<{ month: string; revenue: number; transactions: number }>;
    wasteByCategory: Array<{
      category: string;
      collectedKg: number;
      recycledKg: number;
      nonRecycledKg: number;
    }>;
    recycledVsNonRecycled: Array<{ name: string; value: number }>;
    statusDistribution: Array<{ status: string; count: number }>;
    areaWiseStats: Array<{
      area: string;
      totalRequests: number;
      completedRequests: number;
      totalWeightKg: number;
      revenue: number;
    }>;
    recyclingCenterPerformance: Array<{
      center: string;
      itemsProcessed: number;
      recyclableKg: number;
      nonRecyclableKg: number;
    }>;
  };
  recentRequests: CollectionRequest[];
}

const COLORS = ["#059669", "#0ea5e9", "#f59e0b", "#6366f1", "#14b8a6", "#f43f5e", "#8b5cf6"];

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<AdminDashboardData>("/admin/dashboard")
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <CardGridSkeleton count={8} />
        <TableSkeleton rows={5} cols={5} />
      </div>
    );
  }

  const s = data?.summary || {
    totalCustomers: 0,
    totalOperators: 0,
    totalRequests: 0,
    pendingRequests: 0,
    scheduledPickups: 0,
    completedRequests: 0,
    totalWasteCollected: 0,
    totalRecycledWaste: 0,
    totalRevenue: 0,
  };

  const cards = [
    { label: "Total Customers", value: s.totalCustomers, icon: Users, color: "bg-sky-100 text-sky-700" },
    { label: "Total Operators", value: s.totalOperators, icon: UserCheck, color: "bg-indigo-100 text-indigo-700" },
    { label: "Total Requests", value: s.totalRequests, icon: ClipboardList, color: "bg-slate-100 text-slate-700" },
    { label: "Pending Requests", value: s.pendingRequests, icon: Clock, color: "bg-amber-100 text-amber-700" },
    { label: "Scheduled Pickups", value: s.scheduledPickups, icon: Truck, color: "bg-violet-100 text-violet-700" },
    { label: "Completed Requests", value: s.completedRequests, icon: CheckCircle2, color: "bg-emerald-100 text-emerald-700" },
    { label: "Total Waste Collected", value: `${s.totalWasteCollected} kg`, icon: Scale, color: "bg-teal-100 text-teal-700" },
    { label: "Total Recycled Waste", value: `${s.totalRecycledWaste} kg`, icon: Recycle, color: "bg-green-100 text-green-700" },
    { label: "Total Revenue", value: formatCurrency(s.totalRevenue), icon: DollarSign, color: "bg-emerald-100 text-emerald-700" },
  ];

  const hasRecycledData =
    (data?.charts.recycledVsNonRecycled?.[0]?.value || 0) +
      (data?.charts.recycledVsNonRecycled?.[1]?.value || 0) >
    0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">
            Platform Overview & Analytics
          </h2>
          <p className="text-sm text-slate-500">
            Live metrics computed via MongoDB aggregation pipelines.
          </p>
        </div>
        <Link
          href="/admin/requests"
          className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
        >
          Review Requests ({s.pendingRequests})
        </Link>
      </div>

      {/* 9 Summary Cards */}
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

      {/* Charts Row 1 */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900">
            Monthly Collection Requests
          </h3>
          <div className="mt-4 h-72 w-full">
            {data?.charts.monthlyRequests?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.charts.monthlyRequests}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="requests" name="Requests" fill="#059669" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No request data yet.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900">Monthly Revenue</h3>
          <div className="mt-4 h-72 w-full">
            {data?.charts.monthlyRevenue?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.charts.monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue ($)"
                    stroke="#0284c7"
                    fill="#bae6fd"
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No verified revenue data yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900">
            Waste Category Distribution (Collected vs Recycled kg)
          </h3>
          <div className="mt-4 h-72 w-full">
            {data?.charts.wasteByCategory?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.charts.wasteByCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="category" fontSize={11} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="collectedKg" name="Collected (kg)" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="recycledKg" name="Recycled (kg)" fill="#059669" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No category weight statistics yet.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900">
            Recycled vs Non-Recycled Waste
          </h3>
          <div className="mt-4 h-72 w-full">
            {hasRecycledData ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data!.charts.recycledVsNonRecycled}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={80}
                    label
                  >
                    <Cell fill="#059669" />
                    <Cell fill="#f59e0b" />
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No recycling breakdown yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 3: Status Distribution + Area Stats + Recycling Center Performance */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900">
            Collection Request Status Distribution
          </h3>
          <div className="mt-4 h-72 w-full">
            {data?.charts.statusDistribution?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.charts.statusDistribution}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    label
                  >
                    {data.charts.statusDistribution.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No status data yet.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900">
            Area-wise & Recycling Center Performance
          </h3>
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase text-slate-400">
              Top Service Areas
            </p>
            {data?.charts.areaWiseStats?.length ? (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                {data.charts.areaWiseStats.slice(0, 4).map((a) => (
                  <div
                    key={a.area}
                    className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-800">{a.area}</p>
                      <p className="text-slate-500">
                        {a.totalRequests} requests • {a.totalWeightKg} kg
                      </p>
                    </div>
                    <span className="font-bold text-emerald-700">
                      {formatCurrency(a.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">No area stats yet.</p>
            )}

            <p className="pt-2 text-xs font-bold uppercase text-slate-400">
              Recycling Center Output
            </p>
            {data?.charts.recyclingCenterPerformance?.length ? (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                {data.charts.recyclingCenterPerformance.map((c) => (
                  <div
                    key={c.center}
                    className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-800">{c.center}</p>
                      <p className="text-slate-500">{c.itemsProcessed} items processed</p>
                    </div>
                    <span className="font-bold text-emerald-700">
                      {c.recyclableKg} kg recycled
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                No processed recycling center batches yet.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Recent Requests */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h3 className="text-base font-bold text-slate-900">
            Recent Collection Requests
          </h3>
          <Link
            href="/admin/requests"
            className="text-xs font-bold text-emerald-600 hover:underline"
          >
            Manage All →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Request #</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Area</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Fee</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.recentRequests || []).map((req) => (
                <tr key={req._id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-bold text-slate-900">
                    {req.requestNumber}
                  </td>
                  <td className="px-5 py-3 text-slate-700">{req.customerName}</td>
                  <td className="px-5 py-3 text-slate-600">{req.areaName}</td>
                  <td className="px-5 py-3 text-slate-600">{formatDate(req.preferredDate)}</td>
                  <td className="px-5 py-3">
                    <RequestStatusBadge status={req.status} />
                  </td>
                  <td className="px-5 py-3 text-right font-semibold text-slate-800">
                    {formatCurrency(req.finalTotalFee ?? req.estimatedTotalFee)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
