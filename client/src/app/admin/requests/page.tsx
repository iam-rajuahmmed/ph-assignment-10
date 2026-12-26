"use client";

import { useEffect, useState } from "react";
import {
  Search,
  Eye,
  CheckCircle,
  XCircle,
  Trash2,
  Loader2,
  X,
  UserPlus,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import {
  PaymentStatusBadge,
  RequestStatusBadge,
} from "@/components/ui/StatusBadge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { TableSkeleton } from "@/components/ui/Skeletons";
import { useToast } from "@/components/ui/ToastProvider";
import type { AppUser, CollectionRequest } from "@/types";

const STATUS_OPTIONS = [
  "ALL",
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
];

const PAYMENT_OPTIONS = ["ALL", "UNPAID", "PENDING", "PAID", "FAILED"];

export default function AdminRequestsPage() {
  const { showToast } = useToast();
  const [requests, setRequests] = useState<CollectionRequest[]>([]);
  const [operators, setOperators] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [paymentStatus, setPaymentStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [selected, setSelected] = useState<CollectionRequest | null>(null);
  const [operatorId, setOperatorId] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<CollectionRequest | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });
      if (status !== "ALL") params.set("status", status);
      if (paymentStatus !== "ALL") params.set("paymentStatus", paymentStatus);
      if (search.trim()) params.set("search", search.trim());

      const [reqRes, opRes] = await Promise.all([
        apiFetch<{
          requests: CollectionRequest[];
          pagination: { totalPages: number };
        }>(`/admin/requests?${params.toString()}`),
        apiFetch<AppUser[]>("/admin/operators?status=active"),
      ]);

      setRequests(reqRes.requests);
      setTotalPages(reqRes.pagination.totalPages);
      setOperators(opRes);
      if (opRes.length > 0 && !operatorId) {
        setOperatorId(opRes[0].id);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load requests", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [page, status, paymentStatus]);

  const openDetails = (req: CollectionRequest) => {
    setSelected(req);
    setOperatorId(req.assignedOperatorId || operators[0]?.id || "");
    setRejectReason("");
  };

  const handleApproveOrReassign = async () => {
    if (!selected || !operatorId) {
      showToast("Please select an active operator.", "error");
      return;
    }

    setActionLoading(true);
    try {
      const endpoint =
        selected.status === "REQUESTED"
          ? `/admin/requests/${selected._id}/approve`
          : `/admin/requests/${selected._id}/reassign`;

      const updated = await apiFetch<CollectionRequest>(endpoint, {
        method: "PATCH",
        body: JSON.stringify({ operatorId }),
      });

      showToast(
        selected.status === "REQUESTED"
          ? "Request approved and operator assigned!"
          : "Operator reassigned successfully!",
        "success"
      );
      setSelected(updated);
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Action failed", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selected) return;
    if (rejectReason.trim().length < 5) {
      showToast("Please enter a rejection reason (min 5 characters).", "error");
      return;
    }

    setActionLoading(true);
    try {
      const updated = await apiFetch<CollectionRequest>(
        `/admin/requests/${selected._id}/reject`,
        {
          method: "PATCH",
          body: JSON.stringify({ rejectionReason: rejectReason.trim() }),
        }
      );
      showToast("Collection request rejected.", "success");
      setSelected(updated);
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Rejection failed", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/admin/requests/${deleteTarget._id}`, {
        method: "DELETE",
      });
      showToast("Collection request deleted.", "success");
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Cannot delete request", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">
          Manage Collection Requests
        </h2>
        <p className="text-sm text-slate-500">
          Review requests, assign or reassign active operators, or reject invalid
          requests.
        </p>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:flex-row md:items-center">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadData();
          }}
          className="relative flex-1"
        >
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by request number or customer name..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
          />
        </form>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700"
        >
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st === "ALL" ? "All Request Statuses" : st.replace(/_/g, " ")}
            </option>
          ))}
        </select>

        <select
          value={paymentStatus}
          onChange={(e) => {
            setPaymentStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700"
        >
          {PAYMENT_OPTIONS.map((pt) => (
            <option key={pt} value={pt}>
              {pt === "ALL" ? "All Payment Statuses" : `Pay: ${pt}`}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={7} />
      ) : requests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm font-semibold text-slate-500">
          No collection requests match your filters.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Request #</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Area</th>
                  <th className="px-5 py-3.5">Operator</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Payment</th>
                  <th className="px-5 py-3.5 text-right">Fee</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((req) => (
                  <tr key={req._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-bold text-slate-900">
                      {req.requestNumber}
                      <p className="text-[11px] font-normal text-slate-400">
                        {formatDate(req.preferredDate)}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-800">
                        {req.customerName}
                      </p>
                      <p className="text-xs text-slate-500">{req.customerEmail}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{req.areaName}</td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {req.assignedOperatorName || (
                        <span className="text-xs text-amber-600 font-semibold">
                          Unassigned
                        </span>
                      )}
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
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openDetails(req)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Review
                        </button>
                        {req.paymentStatus === "UNPAID" && !req.collectedAt && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(req)}
                            className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Delete Request"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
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

      {/* Review / Approve / Reassign / Reject Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-xl font-extrabold text-slate-900">
                    {selected.requestNumber}
                  </h3>
                  <RequestStatusBadge status={selected.status} />
                  <PaymentStatusBadge status={selected.paymentStatus} />
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Submitted {formatDateTime(selected.createdAt)} • {selected.areaName},{" "}
                  {selected.city}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2">
              <div>
                <p className="font-bold uppercase text-slate-400">Customer</p>
                <p className="mt-1 font-bold text-slate-900">{selected.customerName}</p>
                <p className="text-slate-600">{selected.customerEmail}</p>
                <p className="text-slate-600">{selected.pickupAddress}</p>
              </div>
              <div>
                <p className="font-bold uppercase text-slate-400">Fee & Schedule</p>
                <p className="mt-1 text-slate-700">
                  Preferred: {formatDate(selected.preferredDate)} ({selected.preferredTimeSlot})
                </p>
                <p className="text-slate-700">
                  Est. Fee: {formatCurrency(selected.estimatedTotalFee)}
                </p>
                <p className="font-bold text-emerald-700">
                  Final Fee:{" "}
                  {selected.finalTotalFee !== null
                    ? formatCurrency(selected.finalTotalFee)
                    : "Pending"}
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-3.5 py-2.5">Category</th>
                    <th className="px-3.5 py-2.5">Est / Actual</th>
                    <th className="px-3.5 py-2.5">Rate</th>
                    <th className="px-3.5 py-2.5">Recycling</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selected.items.map((i) => (
                    <tr key={i._id}>
                      <td className="px-3.5 py-2.5 font-bold text-slate-800">
                        {i.categoryName}
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-600">
                        {i.estimatedWeightKg} kg /{" "}
                        {i.actualWeightKg !== null ? `${i.actualWeightKg} kg` : "—"}
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-600">
                        {formatCurrency(i.unitPrice)}/kg
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-600">
                        {i.processingStatus === "PROCESSED"
                          ? `${i.recyclableWeightKg}kg rec / ${i.nonRecyclableWeightKg}kg non`
                          : "Pending"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Approve / Reassign Operator */}
            {["REQUESTED", "APPROVED", "SCHEDULED"].includes(selected.status) && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                  <UserPlus className="h-4 w-4" />
                  {selected.status === "REQUESTED"
                    ? "Approve Request & Assign Operator"
                    : "Reassign Operator (Before Collection)"}
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <select
                    value={operatorId}
                    onChange={(e) => setOperatorId(e.target.value)}
                    className="flex-1 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm"
                  >
                    {operators.map((op) => (
                      <option key={op.id} value={op.id}>
                        {op.name} ({op.phone || op.email})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleApproveOrReassign}
                    disabled={actionLoading}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {actionLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle className="h-4 w-4" />
                    )}
                    {selected.status === "REQUESTED"
                      ? "Approve & Assign"
                      : "Reassign"}
                  </button>
                </div>
              </div>
            )}

            {/* Reject Before Collection */}
            {["REQUESTED", "APPROVED", "SCHEDULED"].includes(selected.status) && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-rose-900">
                  <XCircle className="h-4 w-4" />
                  Reject Request
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Enter rejection reason (min 5 chars)..."
                    className="flex-1 rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleReject}
                    disabled={actionLoading}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                  >
                    Reject
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Collection Request?"
        description={`Are you sure you want to delete request ${deleteTarget?.requestNumber}? Requests with collection or payment records cannot be deleted.`}
        confirmText="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
