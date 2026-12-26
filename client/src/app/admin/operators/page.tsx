"use client";

import { useEffect, useState } from "react";
import { Plus, Eye, Pencil, Trash2, Power, Loader2, X } from "lucide-react";
import { apiFetch, apiFetchFull } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { RequestStatusBadge } from "@/components/ui/StatusBadge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { TableSkeleton } from "@/components/ui/Skeletons";
import { useToast } from "@/components/ui/ToastProvider";
import type { AppUser, CollectionRequest } from "@/types";

interface EnrichedOperator extends AppUser {
  stats: {
    totalAssigned: number;
    completedCount: number;
    totalCollectedKg: number;
  };
}

export default function AdminOperatorsPage() {
  const { showToast } = useToast();
  const [operators, setOperators] = useState<EnrichedOperator[]>([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<EnrichedOperator | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  const [detailData, setDetailData] = useState<{
    operator: AppUser;
    stats: { totalAssigned: number; completedCount: number; totalCollectedKg: number };
    assignedRequests: CollectionRequest[];
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<EnrichedOperator | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadOperators = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<EnrichedOperator[]>("/admin/operators");
      setOperators(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load operators", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOperators();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/admin/operators", {
        method: "POST",
        body: JSON.stringify({ name, email, phone, password }),
      });
      showToast("Operator account created successfully!", "success");
      setCreateOpen(false);
      setName("");
      setEmail("");
      setPhone("");
      setPassword("");
      loadOperators();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to create operator", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setSaving(true);
    try {
      await apiFetch(`/admin/operators/${editTarget.id}`, {
        method: "PATCH",
        body: JSON.stringify({ name, phone }),
      });
      showToast("Operator updated successfully!", "success");
      setEditTarget(null);
      loadOperators();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update operator", "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (op: EnrichedOperator) => {
    try {
      await apiFetch(`/admin/operators/${op.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !op.isActive }),
      });
      showToast(
        `${op.name} ${op.isActive ? "deactivated" : "activated"}.`,
        "success"
      );
      loadOperators();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update status", "error");
    }
  };

  const viewDetails = async (id: string) => {
    try {
      const data = await apiFetch<{
        operator: AppUser;
        stats: { totalAssigned: number; completedCount: number; totalCollectedKg: number };
        assignedRequests: CollectionRequest[];
      }>(`/admin/operators/${id}`);
      setDetailData(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load operator details", "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetchFull(`/admin/operators/${deleteTarget.id}`, {
        method: "DELETE",
      });
      showToast(res.message || "Operator updated.", "success");
      setDeleteTarget(null);
      loadOperators();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">
            Manage Operators
          </h2>
          <p className="text-sm text-slate-500">
            Create certified field operator accounts and monitor collection stats.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setName("");
            setEmail("");
            setPhone("");
            setPassword("");
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Create Operator
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={4} cols={6} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Operator</th>
                  <th className="px-5 py-3.5">Phone</th>
                  <th className="px-5 py-3.5">Assigned</th>
                  <th className="px-5 py-3.5">Completed</th>
                  <th className="px-5 py-3.5">Collected</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {operators.map((op) => (
                  <tr key={op.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-900">{op.name}</p>
                      <p className="text-xs text-slate-500">{op.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{op.phone || "—"}</td>
                    <td className="px-5 py-3.5 font-semibold text-slate-800">
                      {op.stats.totalAssigned}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-emerald-700">
                      {op.stats.completedCount}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-800">
                      {op.stats.totalCollectedKg} kg
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          op.isActive !== false
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {op.isActive !== false ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => viewDetails(op.id)}
                          title="View Details"
                          className="rounded-lg border border-slate-200 p-1.5 text-emerald-600 hover:bg-emerald-50"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleActive(op)}
                          title={op.isActive !== false ? "Deactivate" : "Activate"}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Power className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditTarget(op);
                            setName(op.name);
                            setPhone(op.phone || "");
                          }}
                          className="rounded-lg border border-slate-200 p-1.5 text-sky-600 hover:bg-sky-50"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(op)}
                          className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Operator Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                Create Operator Account
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Temporary Password *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Create Operator
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Operator Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                Edit Operator
              </h3>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleUpdate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Operator Details Modal */}
      {detailData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {detailData.operator.name}
                </h3>
                <p className="text-xs text-slate-500">
                  {detailData.operator.email} • {detailData.operator.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailData(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Assigned</p>
                <p className="text-lg font-extrabold text-slate-900">
                  {detailData.stats.totalAssigned}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3">
                <p className="text-xs text-emerald-700">Completed</p>
                <p className="text-lg font-extrabold text-emerald-700">
                  {detailData.stats.completedCount}
                </p>
              </div>
              <div className="rounded-xl bg-sky-50 p-3">
                <p className="text-xs text-sky-700">Collected Weight</p>
                <p className="text-lg font-extrabold text-sky-700">
                  {detailData.stats.totalCollectedKg} kg
                </p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">
                Assigned Collection Requests
              </h4>
              {detailData.assignedRequests.length === 0 ? (
                <p className="text-xs text-slate-400">No requests assigned yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {detailData.assignedRequests.map((r) => (
                    <div
                      key={r._id}
                      className="flex items-center justify-between px-4 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{r.requestNumber}</p>
                        <p className="text-slate-500">
                          {r.customerName} • {r.areaName} • {formatDate(r.preferredDate)}
                        </p>
                      </div>
                      <RequestStatusBadge status={r.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete or Deactivate Operator?"
        description={`If ${deleteTarget?.name} has no collection records, the account will be deleted. Otherwise it will be deactivated safely.`}
        confirmText="Proceed"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
