"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Loader2,
  Scale,
  Calculator,
  Recycle,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  PaymentStatusBadge,
  RequestStatusBadge,
} from "@/components/ui/StatusBadge";
import { ImageUploader } from "@/components/ui/ImageUploader";
import { PageLoader } from "@/components/ui/Skeletons";
import { useToast } from "@/components/ui/ToastProvider";
import type { CollectionRequest } from "@/types";

const TIME_SLOTS = [
  "08:00 AM - 11:00 AM",
  "09:00 AM - 12:00 PM",
  "12:00 PM - 03:00 PM",
  "03:00 PM - 06:00 PM",
];

export default function OperatorRequestManagePage() {
  const params = useParams<{ id: string }>();
  const { showToast } = useToast();

  const [request, setRequest] = useState<CollectionRequest | null>(null);
  const [loading, setLoading] = useState(true);

  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTimeSlot, setScheduledTimeSlot] = useState(TIME_SLOTS[1]);
  const [savingSchedule, setSavingSchedule] = useState(false);

  const [weights, setWeights] = useState<Record<string, string>>({});
  const [collectionProofImage, setCollectionProofImage] = useState("");
  const [collectionNotes, setCollectionNotes] = useState("");
  const [savingCollection, setSavingCollection] = useState(false);
  const [confirmingFee, setConfirmingFee] = useState(false);

  const syncFormState = (req: CollectionRequest) => {
    setRequest(req);
    setScheduledDate(
      (req.scheduledDate || req.preferredDate || "").slice(0, 10)
    );
    setScheduledTimeSlot(
      req.scheduledTimeSlot || req.preferredTimeSlot || TIME_SLOTS[1]
    );
    const wMap: Record<string, string> = {};
    for (const item of req.items) {
      wMap[item._id] = String(item.actualWeightKg ?? item.estimatedWeightKg);
    }
    setWeights(wMap);
    setCollectionProofImage(req.collectionProofImage || "");
    setCollectionNotes(req.collectionNotes || "");
  };

  useEffect(() => {
    if (!params.id) return;
    apiFetch<CollectionRequest>(`/operator/requests/${params.id}`)
      .then(syncFormState)
      .catch((err) =>
        showToast(err instanceof Error ? err.message : "Failed to load request", "error")
      )
      .finally(() => setLoading(false));
  }, [params.id, showToast]);

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!request) return;
    setSavingSchedule(true);
    try {
      const updated = await apiFetch<CollectionRequest>(
        `/operator/requests/${request._id}/schedule`,
        {
          method: "PATCH",
          body: JSON.stringify({ scheduledDate, scheduledTimeSlot }),
        }
      );
      syncFormState(updated);
      showToast("Pickup schedule confirmed! Customer has been notified.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save schedule", "error");
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleSaveCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!request) return;

    const itemsPayload = request.items.map((item) => ({
      itemId: item._id,
      actualWeightKg: parseFloat(weights[item._id] || "0"),
    }));

    for (const entry of itemsPayload) {
      if (Number.isNaN(entry.actualWeightKg) || entry.actualWeightKg <= 0) {
        showToast("All actual weights must be positive numbers.", "error");
        return;
      }
    }

    setSavingCollection(true);
    try {
      const updated = await apiFetch<CollectionRequest>(
        `/operator/requests/${request._id}/collect`,
        {
          method: "PATCH",
          body: JSON.stringify({
            items: itemsPayload,
            collectionProofImage,
            collectionNotes,
          }),
        }
      );
      syncFormState(updated);
      showToast("Actual waste collection recorded! Now confirm final fee.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to record collection",
        "error"
      );
    } finally {
      setSavingCollection(false);
    }
  };

  const handleConfirmFinalFee = async () => {
    if (!request) return;
    setConfirmingFee(true);
    try {
      const updated = await apiFetch<CollectionRequest>(
        `/operator/requests/${request._id}/confirm-fee`,
        { method: "PATCH" }
      );
      syncFormState(updated);
      showToast(
        "Final fee confirmed! Customer notified to complete payment.",
        "success"
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to confirm final fee",
        "error"
      );
    } finally {
      setConfirmingFee(false);
    }
  };

  if (loading) return <PageLoader label="Loading assigned request..." />;

  if (!request) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-sm font-semibold text-slate-600">
          Assigned collection request not found.
        </p>
      </div>
    );
  }

  const canSchedule = ["APPROVED", "SCHEDULED"].includes(request.status);
  const canCollect = ["SCHEDULED", "COLLECTED"].includes(request.status);
  const canConfirmFee = request.status === "COLLECTED";

  const computedPreviewFee = request.items.reduce(
    (sum, item) => sum + (item.actualWeightKg ?? 0) * item.unitPrice,
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/operator/requests"
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-2xl font-extrabold text-slate-900">
                {request.requestNumber}
              </h2>
              <RequestStatusBadge status={request.status} />
              <PaymentStatusBadge status={request.paymentStatus} />
            </div>
            <p className="text-xs text-slate-500">
              Customer: {request.customerName} ({request.customerPhone || request.customerEmail})
            </p>
          </div>
        </div>

        {request.status === "PAID" && (
          <Link
            href="/operator/recycling"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
          >
            <Recycle className="h-4 w-4" />
            Proceed to Waste Sorting
          </Link>
        )}
      </div>

      {/* Step 1: Request Information */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900">
          Step 1: Request & Customer Information
        </h3>
        <div className="grid gap-4 sm:grid-cols-3 text-sm">
          <div>
            <p className="text-xs font-bold uppercase text-slate-400">Customer</p>
            <p className="mt-1 font-semibold text-slate-900">{request.customerName}</p>
            <p className="text-xs text-slate-500">{request.customerEmail}</p>
            {request.customerPhone && (
              <p className="text-xs text-slate-500">{request.customerPhone}</p>
            )}
          </div>
          <div>
            <p className="text-xs font-bold uppercase text-slate-400">Pickup Address</p>
            <p className="mt-1 font-semibold text-slate-900">{request.pickupAddress}</p>
            <p className="text-xs text-slate-500">
              {request.areaName}, {request.city}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase text-slate-400">Preferred Window</p>
            <p className="mt-1 font-semibold text-slate-900">
              {formatDate(request.preferredDate)}
            </p>
            <p className="text-xs text-slate-500">{request.preferredTimeSlot}</p>
          </div>
        </div>
        {request.instructions && (
          <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
            <span className="font-bold">Customer Instructions: </span>
            {request.instructions}
          </div>
        )}
      </div>

      {/* Step 2: Confirm Pickup Schedule */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <CalendarCheck className="h-5 w-5 text-emerald-600" />
          <h3 className="text-base font-bold text-slate-900">
            Step 2: Confirm Pickup Schedule
          </h3>
        </div>
        <form onSubmit={handleSaveSchedule} className="grid gap-4 sm:grid-cols-3 items-end">
          <div>
            <label className="block text-xs font-bold text-slate-600">
              Confirmed Pickup Date
            </label>
            <input
              type="date"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              disabled={!canSchedule}
              required
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600">
              Pickup Time Slot
            </label>
            <select
              value={scheduledTimeSlot}
              onChange={(e) => setScheduledTimeSlot(e.target.value)}
              disabled={!canSchedule}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm disabled:bg-slate-100"
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={!canSchedule || savingSchedule}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-40"
          >
            {savingSchedule && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Schedule
          </button>
        </form>
      </div>

      {/* Step 3: Record Waste Collection */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-emerald-600" />
          <h3 className="text-base font-bold text-slate-900">
            Step 3: Record Actual Waste Collection
          </h3>
        </div>

        <form onSubmit={handleSaveCollection} className="space-y-5">
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Saved Rate</th>
                  <th className="px-4 py-3">Est. Weight</th>
                  <th className="px-4 py-3">Actual Weight (kg)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {request.items.map((item) => (
                  <tr key={item._id}>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {item.categoryName}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {formatCurrency(item.unitPrice)} / kg
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {item.estimatedWeightKg} kg
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min="0.1"
                        step="0.1"
                        value={weights[item._id] || ""}
                        onChange={(e) =>
                          setWeights((prev) => ({
                            ...prev,
                            [item._id]: e.target.value,
                          }))
                        }
                        disabled={!canCollect}
                        required
                        className="w-32 rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-semibold disabled:bg-slate-100"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Collection Notes (Optional)
              </label>
              <textarea
                rows={4}
                value={collectionNotes}
                onChange={(e) => setCollectionNotes(e.target.value)}
                disabled={!canCollect}
                placeholder="Notes on waste condition, weighing, or pickup..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm disabled:bg-slate-100"
              />
            </div>
            <div>
              {canCollect ? (
                <ImageUploader
                  label="Collection Proof Image (Optional)"
                  folder="collection-proofs"
                  value={collectionProofImage}
                  onChange={setCollectionProofImage}
                />
              ) : collectionProofImage ? (
                <div>
                  <p className="text-xs font-bold text-slate-700 mb-2">
                    Collection Proof Image
                  </p>
                  <img
                    src={collectionProofImage}
                    alt="Collection proof"
                    className="h-32 rounded-xl border border-slate-200 object-cover"
                  />
                </div>
              ) : null}
            </div>
          </div>

          {canCollect && (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingCollection}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {savingCollection ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Save Collected Quantities
              </button>
            </div>
          )}
        </form>
      </div>

      {/* Step 4: Final Fee Calculation */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-emerald-600" />
          <h3 className="text-base font-bold text-slate-900">
            Step 4: Backend Final Fee Calculation
          </h3>
        </div>
        <p className="text-xs text-slate-500">
          Final Fee = Sum of (Actual Weight × Saved Unit Price per kg). Unit
          prices are locked from the customer&apos;s request creation.
        </p>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-emerald-50 p-4">
          <div>
            <p className="text-xs font-bold uppercase text-emerald-800">
              Calculated Final Fee
            </p>
            <p className="text-2xl font-black text-emerald-700">
              {formatCurrency(request.finalTotalFee ?? computedPreviewFee)}
            </p>
          </div>

          {canConfirmFee && (
            <button
              type="button"
              onClick={handleConfirmFinalFee}
              disabled={confirmingFee}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
            >
              {confirmingFee && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm Final Fee & Notify Customer
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
