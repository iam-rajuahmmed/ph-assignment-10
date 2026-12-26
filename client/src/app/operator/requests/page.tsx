"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Search, ArrowRight } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { RequestStatusBadge } from "@/components/ui/StatusBadge";
import { TableSkeleton } from "@/components/ui/Skeletons";
import type { CollectionRequest } from "@/types";

const STATUS_OPTIONS = [
  "ALL",
  "APPROVED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "CANCELLED",
];

export default function OperatorRequestsPage() {
  const [requests, setRequests] = useState<CollectionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });
      if (status !== "ALL") params.set("status", status);
      if (search.trim()) params.set("search", search.trim());

      const data = await apiFetch<{
        requests: CollectionRequest[];
        pagination: { totalPages: number };
      }>(`/operator/requests?${params.toString()}`);

      setRequests(data.requests);
      setTotalPages(data.pagination.totalPages);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, [page, status]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">
          My Assigned Requests
        </h2>
        <p className="text-sm text-slate-500">
          View and manage waste collection pickups assigned to you by Admin.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadRequests();
          }}
          className="relative flex-1"
        >
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by request #, customer name, or address..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
          />
        </form>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 focus:border-emerald-500 focus:outline-none"
        >
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st === "ALL" ? "All Statuses" : st.replace(/_/g, " ")}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={7} />
      ) : requests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm font-semibold text-slate-500">
          No assigned collection requests found.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Request #</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Pickup Address</th>
                  <th className="px-5 py-3.5">Preferred Date</th>
                  <th className="px-5 py-3.5">Waste Categories</th>
                  <th className="px-5 py-3.5">Est. Weight</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((req) => {
                  const estWeight = req.items.reduce(
                    (sum, i) => sum + i.estimatedWeightKg,
                    0
                  );
                  return (
                    <tr key={req._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-bold text-slate-900">
                        {req.requestNumber}
                      </td>
                      <td className="px-5 py-3.5 text-slate-800">
                        {req.customerName}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        <p className="font-medium text-slate-800">
                          {req.pickupAddress}
                        </p>
                        <p className="text-xs text-slate-400">
                          {req.areaName}, {req.city}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {formatDate(req.preferredDate)}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {req.items.map((i) => i.categoryName).join(", ")}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-800">
                        {estWeight.toFixed(1)} kg
                      </td>
                      <td className="px-5 py-3.5">
                        <RequestStatusBadge status={req.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          href={`/operator/requests/${req._id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          Manage
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-600">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-lg border border-slate-200 px-3 py-1 font-semibold disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-slate-200 px-3 py-1 font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
