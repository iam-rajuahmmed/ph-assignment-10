"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Recycle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import {
  ProcessingStatusBadge,
  RequestStatusBadge,
} from "@/components/ui/StatusBadge";
import { PageLoader } from "@/components/ui/Skeletons";
import { useToast } from "@/components/ui/ToastProvider";
import type { CollectionRequest, RecyclingCenter } from "@/types";

interface ItemRecyclingDraft {
  recyclableWeightKg: string;
  nonRecyclableWeightKg: string;
  recyclingCenterId: string;
  processingNotes: string;
}

export default function OperatorRecyclingPage() {
  const { showToast } = useToast();
  const [requests, setRequests] = useState<CollectionRequest[]>([]);
  const [centers, setCenters] = useState<RecyclingCenter[]>([]);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, ItemRecyclingDraft>>({});
  const [savingReqId, setSavingReqId] = useState<string | null>(null);
  const [completingReqId, setCompletingReqId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [reqData, centerList] = await Promise.all([
        apiFetch<{ requests: CollectionRequest[] }>(
          "/operator/requests?processing=NEEDS_RECYCLING&limit=50"
        ),
        apiFetch<RecyclingCenter[]>("/recycling-centers", { requireAuth: false }),
      ]);

      setRequests(reqData.requests);
      setCenters(centerList);

      const nextDrafts: Record<string, ItemRecyclingDraft> = {};
      for (const req of reqData.requests) {
        for (const item of req.items) {
          nextDrafts[item._id] = {
            recyclableWeightKg: String(
              item.processingStatus === "PROCESSED"
                ? item.recyclableWeightKg
                : item.actualWeightKg ?? 0
            ),
            nonRecyclableWeightKg: String(
              item.processingStatus === "PROCESSED" ? item.nonRecyclableWeightKg : 0
            ),
            recyclingCenterId:
              item.recyclingCenterId || (centerList[0]?._id ?? ""),
            processingNotes: item.processingNotes || "",
          };
        }
      }
      setDrafts(nextDrafts);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to load recycling queue",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateDraft = (
    itemId: string,
    field: keyof ItemRecyclingDraft,
    value: string
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        [field]: value,
      },
    }));
  };

  const handleSaveRecycling = async (req: CollectionRequest) => {
    const itemsPayload = req.items.map((item) => {
      const d = drafts[item._id];
      return {
        itemId: item._id,
        recyclableWeightKg: parseFloat(d?.recyclableWeightKg || "0"),
        nonRecyclableWeightKg: parseFloat(d?.nonRecyclableWeightKg || "0"),
        recyclingCenterId: d?.recyclingCenterId || null,
        processingNotes: d?.processingNotes || "",
        actual: item.actualWeightKg ?? 0,
        name: item.categoryName,
      };
    });

    for (const p of itemsPayload) {
      if (p.recyclableWeightKg < 0 || p.nonRecyclableWeightKg < 0) {
        showToast("Weights cannot be negative.", "error");
        return;
      }
      const sum = Number((p.recyclableWeightKg + p.nonRecyclableWeightKg).toFixed(2));
      if (Math.abs(sum - Number(p.actual.toFixed(2))) > 0.01) {
        showToast(
          `For ${p.name}, Recyclable (${p.recyclableWeightKg}) + Non-Recyclable (${p.nonRecyclableWeightKg}) must equal Actual Weight (${p.actual} kg).`,
          "error"
        );
        return;
      }
    }

    setSavingReqId(req._id);
    try {
      const updated = await apiFetch<CollectionRequest>(
        `/operator/requests/${req._id}/recycling`,
        {
          method: "PATCH",
          body: JSON.stringify({
            items: itemsPayload.map(({ actual, name, ...rest }) => rest),
          }),
        }
      );
      setRequests((prev) =>
        prev.map((r) => (r._id === updated._id ? updated : r))
      );
      showToast("Recycling sorting records saved!", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save recycling data",
        "error"
      );
    } finally {
      setSavingReqId(null);
    }
  };

  const handleComplete = async (reqId: string) => {
    setCompletingReqId(reqId);
    try {
      const updated = await apiFetch<CollectionRequest>(
        `/operator/requests/${reqId}/complete`,
        { method: "PATCH" }
      );
      setRequests((prev) =>
        prev.map((r) => (r._id === updated._id ? updated : r))
      );
      showToast("Collection request marked as COMPLETED!", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to complete request",
        "error"
      );
    } finally {
      setCompletingReqId(null);
    }
  };

  if (loading) return <PageLoader label="Loading recycling queue..." />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">
          Waste Sorting & Recycling
        </h2>
        <p className="text-sm text-slate-500">
          Record recyclable and non-recyclable quantities for paid collection
          requests. Recyclable + Non-Recyclable must equal Actual Collected Weight.
        </p>
      </div>

      {requests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Recycle className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-600">
            No paid requests waiting for recycling processing right now.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {requests.map((req) => {
            const isPaid = req.status === "PAID";
            const allProcessed = req.items.every(
              (i) => i.processingStatus === "PROCESSED"
            );

            return (
              <div
                key={req._id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-lg font-extrabold text-slate-900">
                        {req.requestNumber}
                      </h3>
                      <RequestStatusBadge status={req.status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Customer: {req.customerName} • Collected:{" "}
                      {formatDate(req.collectedAt)}
                    </p>
                  </div>

                  {isPaid && allProcessed && (
                    <button
                      type="button"
                      onClick={() => handleComplete(req._id)}
                      disabled={completingReqId === req._id}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {completingReqId === req._id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      Mark Request Completed
                    </button>
                  )}
                </div>

                <div className="space-y-4">
                  {req.items.map((item) => {
                    const d = drafts[item._id] || {
                      recyclableWeightKg: "0",
                      nonRecyclableWeightKg: "0",
                      recyclingCenterId: "",
                      processingNotes: "",
                    };

                    return (
                      <div
                        key={item._id}
                        className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {item.categoryName}
                            </p>
                            <p className="text-xs font-semibold text-emerald-700">
                              Actual Collected Weight: {item.actualWeightKg ?? 0} kg
                            </p>
                          </div>
                          <ProcessingStatusBadge status={item.processingStatus} />
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500">
                              Recyclable (kg)
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="0.1"
                              disabled={!isPaid}
                              value={d.recyclableWeightKg}
                              onChange={(e) =>
                                updateDraft(
                                  item._id,
                                  "recyclableWeightKg",
                                  e.target.value
                                )
                              }
                              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500">
                              Non-Recyclable (kg)
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="0.1"
                              disabled={!isPaid}
                              value={d.nonRecyclableWeightKg}
                              onChange={(e) =>
                                updateDraft(
                                  item._id,
                                  "nonRecyclableWeightKg",
                                  e.target.value
                                )
                              }
                              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500">
                              Recycling Center (Opt.)
                            </label>
                            <select
                              disabled={!isPaid}
                              value={d.recyclingCenterId}
                              onChange={(e) =>
                                updateDraft(
                                  item._id,
                                  "recyclingCenterId",
                                  e.target.value
                                )
                              }
                              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
                            >
                              <option value="">None / Local Sorting</option>
                              {centers.map((c) => (
                                <option key={c._id} value={c._id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500">
                              Processing Notes
                            </label>
                            <input
                              type="text"
                              disabled={!isPaid}
                              value={d.processingNotes}
                              onChange={(e) =>
                                updateDraft(
                                  item._id,
                                  "processingNotes",
                                  e.target.value
                                )
                              }
                              placeholder="Sorting summary..."
                              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {isPaid && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleSaveRecycling(req)}
                      disabled={savingReqId === req._id}
                      className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
                    >
                      {savingReqId === req._id && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                      Save Recycling Records
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
