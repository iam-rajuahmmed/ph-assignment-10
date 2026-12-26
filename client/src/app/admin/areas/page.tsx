"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Power, Loader2, X, Building } from "lucide-react";
import { apiFetch, apiFetchFull } from "@/lib/api";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { TableSkeleton } from "@/components/ui/Skeletons";
import { useToast } from "@/components/ui/ToastProvider";
import type { RecyclingCenter, ServiceArea } from "@/types";

export default function AdminAreasPage() {
  const { showToast } = useToast();
  const [areas, setAreas] = useState<ServiceArea[]>([]);
  const [centers, setCenters] = useState<RecyclingCenter[]>([]);
  const [loading, setLoading] = useState(true);

  const [areaModalOpen, setAreaModalOpen] = useState(false);
  const [editingArea, setEditingArea] = useState<ServiceArea | null>(null);
  const [areaName, setAreaName] = useState("");
  const [city, setCity] = useState("");
  const [description, setDescription] = useState("");
  const [areaActive, setAreaActive] = useState(true);
  const [savingArea, setSavingArea] = useState(false);

  const [centerModalOpen, setCenterModalOpen] = useState(false);
  const [centerName, setCenterName] = useState("");
  const [centerAddress, setCenterAddress] = useState("");
  const [centerCity, setCenterCity] = useState("");
  const [centerPhone, setCenterPhone] = useState("");
  const [savingCenter, setSavingCenter] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<{
    kind: "area" | "center";
    id: string;
    name: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [areaList, centerList] = await Promise.all([
        apiFetch<ServiceArea[]>("/admin/areas"),
        apiFetch<RecyclingCenter[]>("/admin/recycling-centers"),
      ]);
      setAreas(areaList);
      setCenters(centerList);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load data", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openCreateArea = () => {
    setEditingArea(null);
    setAreaName("");
    setCity("");
    setDescription("");
    setAreaActive(true);
    setAreaModalOpen(true);
  };

  const openEditArea = (a: ServiceArea) => {
    setEditingArea(a);
    setAreaName(a.name);
    setCity(a.city);
    setDescription(a.description || "");
    setAreaActive(a.isActive);
    setAreaModalOpen(true);
  };

  const handleSaveArea = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingArea(true);
    try {
      const payload = {
        name: areaName.trim(),
        city: city.trim(),
        description: description.trim(),
        isActive: areaActive,
      };
      if (editingArea) {
        await apiFetch(`/admin/areas/${editingArea._id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        showToast("Service area updated!", "success");
      } else {
        await apiFetch("/admin/areas", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        showToast("Service area created!", "success");
      }
      setAreaModalOpen(false);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save area", "error");
    } finally {
      setSavingArea(false);
    }
  };

  const toggleAreaActive = async (a: ServiceArea) => {
    try {
      await apiFetch(`/admin/areas/${a._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !a.isActive }),
      });
      showToast(`Area ${a.isActive ? "deactivated" : "activated"}.`, "success");
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update status", "error");
    }
  };

  const handleCreateCenter = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCenter(true);
    try {
      await apiFetch("/admin/recycling-centers", {
        method: "POST",
        body: JSON.stringify({
          name: centerName.trim(),
          address: centerAddress.trim(),
          city: centerCity.trim(),
          phone: centerPhone.trim(),
          isActive: true,
        }),
      });
      showToast("Recycling center created!", "success");
      setCenterModalOpen(false);
      setCenterName("");
      setCenterAddress("");
      setCenterCity("");
      setCenterPhone("");
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to create center", "error");
    } finally {
      setSavingCenter(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const endpoint =
        deleteTarget.kind === "area"
          ? `/admin/areas/${deleteTarget.id}`
          : `/admin/recycling-centers/${deleteTarget.id}`;
      const res = await apiFetchFull(endpoint, { method: "DELETE" });
      showToast(res.message || "Updated.", "success");
      setDeleteTarget(null);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Service Areas */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              Manage Collection Areas
            </h2>
            <p className="text-sm text-slate-500">
              Customers can only request pickups within active service areas.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateArea}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Add Service Area
          </button>
        </div>

        {loading ? (
          <TableSkeleton rows={4} cols={5} />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Area Name</th>
                    <th className="px-5 py-3.5">City / District</th>
                    <th className="px-5 py-3.5">Description</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {areas.map((a) => (
                    <tr key={a._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-bold text-slate-900">
                        {a.name}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">{a.city}</td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {a.description || "—"}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            a.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {a.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleAreaActive(a)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                          >
                            <Power className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditArea(a)}
                            className="rounded-lg border border-slate-200 p-1.5 text-sky-600 hover:bg-sky-50"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                kind: "area",
                                id: a._id,
                                name: a.name,
                              })
                            }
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
      </div>

      {/* Recycling Centers */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-extrabold text-slate-900">
              Recycling Centers
            </h3>
            <p className="text-sm text-slate-500">
              Partner recovery facilities selectable by operators during sorting.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCenterModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <Building className="h-4 w-4 text-emerald-600" />
            Add Recycling Center
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {centers.map((c) => (
            <div
              key={c._id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-bold text-slate-900">{c.name}</h4>
                <button
                  type="button"
                  onClick={() =>
                    setDeleteTarget({ kind: "center", id: c._id, name: c.name })
                  }
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs text-slate-600">
                {c.address}, {c.city}
              </p>
              {c.phone && <p className="text-xs text-slate-500">{c.phone}</p>}
              <span
                className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  c.isActive
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {c.isActive ? "Active" : "Inactive"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Area Modal */}
      {areaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingArea ? "Edit Service Area" : "Add Service Area"}
              </h3>
              <button
                type="button"
                onClick={() => setAreaModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveArea} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Area Name *
                </label>
                <input
                  type="text"
                  required
                  value={areaName}
                  onChange={(e) => setAreaName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  City / District *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Short Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={areaActive}
                  onChange={(e) => setAreaActive(e.target.checked)}
                  className="h-4 w-4 rounded text-emerald-600"
                />
                Active Service Area
              </label>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAreaModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingArea}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {savingArea && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Area
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Center Modal */}
      {centerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                Add Recycling Center
              </h3>
              <button
                type="button"
                onClick={() => setCenterModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateCenter} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Center Name *
                </label>
                <input
                  type="text"
                  required
                  value={centerName}
                  onChange={(e) => setCenterName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Address *
                </label>
                <input
                  type="text"
                  required
                  value={centerAddress}
                  onChange={(e) => setCenterAddress(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={centerCity}
                    onChange={(e) => setCenterCity(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={centerPhone}
                    onChange={(e) => setCenterPhone(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCenterModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCenter}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {savingCenter && <Loader2 className="h-4 w-4 animate-spin" />}
                  Create Center
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name}?`}
        description="If unused, it will be permanently deleted. If referenced by existing collection requests, it will be deactivated safely."
        confirmText="Proceed"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
