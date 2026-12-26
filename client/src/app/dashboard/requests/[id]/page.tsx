"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  CreditCard,
  Loader2,
  MapPin,
  Recycle,
  UserCheck,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import {
  PaymentStatusBadge,
  ProcessingStatusBadge,
  RequestStatusBadge,
} from "@/components/ui/StatusBadge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PageLoader } from "@/components/ui/Skeletons";
import { useToast } from "@/components/ui/ToastProvider";
import type { CollectionRequest, PaymentRecord } from "@/types";

export default function CustomerRequestDetailsPage() {
  const params = useParams<{ id: string }>();
  const { showToast } = useToast();

  const [request, setRequest] = useState<CollectionRequest | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadDetails = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{
        request: CollectionRequest;
        payments: PaymentRecord[];
      }>(`/customer/requests/${params.id}`);
      setRequest(data.request);
      setPayments(data.payments);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to load request details",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (params.id) loadDetails();
  }, [params.id]);

  const handlePayNow = async () => {
    if (!request) return;
    setPaying(true);
    try {
      const res = await apiFetch<{ sessionId: string; url: string }>(
        "/payments/create-checkout-session",
        {
          method: "POST",
          body: JSON.stringify({ requestId: request._id }),
        }
      );
      if (res.url) {
        window.location.href = res.url;
      } else {
        throw new Error("Stripe Checkout URL was not returned.");
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Unable to start payment session",
        "error"
      );
      setPaying(false);
    }
  };

  const handleCancelRequest = async () => {
    if (!request) return;
    setCancelling(true);
    try {
      const updated = await apiFetch<CollectionRequest>(
        `/customer/requests/${request._id}/cancel`,
        {
          method: "PATCH",
          body: JSON.stringify({ reason: "Cancelled by customer from dashboard" }),
        }
      );
      setRequest(updated);
      setCancelOpen(false);
      showToast("Collection request cancelled.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to cancel request",
        "error"
      );
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <PageLoader label="Loading request details..." />;

  if (!request) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-sm font-semibold text-slate-600">
          Collection request not found.
        </p>
        <Link
          href="/dashboard/requests"
          className="mt-4 inline-block text-sm font-bold text-emerald-600 hover:underline"
        >
          ← Back to My Requests
        </Link>
      </div>
    );
  }

  const canCancel = ["REQUESTED", "APPROVED", "SCHEDULED"].includes(
    request.status
  );
  const canPay =
    request.status === "AWAITING_PAYMENT" && request.paymentStatus !== "PAID";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/requests"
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
              Submitted on {formatDateTime(request.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canCancel && (
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-700 hover:bg-rose-100"
            >
              <XCircle className="h-4 w-4" />
              Cancel Request
            </button>
          )}

          {canPay && (
            <button
              type="button"
              onClick={handlePayNow}
              disabled={paying}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
            >
              {paying ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CreditCard className="h-4 w-4" />
              )}
              {paying
                ? "Redirecting to Stripe..."
                : `Pay Now (${formatCurrency(request.finalTotalFee)})`}
            </button>
          )}
        </div>
      </div>

      {request.status === "REJECTED" && request.rejectionReason && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <span className="font-bold">Rejection Reason: </span>
          {request.rejectionReason}
        </div>
      )}

      {/* Key Info Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-slate-400">
            <MapPin className="h-4 w-4 text-emerald-600" />
            Pickup Address
          </div>
          <p className="mt-2 text-sm font-bold text-slate-900">
            {request.pickupAddress}
          </p>
          <p className="text-xs text-slate-500">
            {request.areaName}, {request.city}
          </p>
          {request.instructions && (
            <p className="mt-2 text-xs text-slate-600 italic">
              Note: {request.instructions}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-slate-400">
            <Calendar className="h-4 w-4 text-emerald-600" />
            Pickup Schedule
          </div>
          <p className="mt-2 text-sm font-bold text-slate-900">
            {request.scheduledDate
              ? formatDate(request.scheduledDate)
              : `${formatDate(request.preferredDate)} (Preferred)`}
          </p>
          <p className="text-xs text-slate-500">
            {request.scheduledTimeSlot || request.preferredTimeSlot}
          </p>
          {request.collectedAt && (
            <p className="mt-2 text-xs font-medium text-teal-700">
              Collected: {formatDateTime(request.collectedAt)}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-slate-400">
            <UserCheck className="h-4 w-4 text-emerald-600" />
            Assigned Operator & Fee
          </div>
          <p className="mt-2 text-sm font-bold text-slate-900">
            {request.assignedOperatorName || "Awaiting Operator Assignment"}
          </p>
          {request.assignedOperatorPhone && (
            <p className="text-xs text-slate-500">
              {request.assignedOperatorPhone}
            </p>
          )}
          <div className="mt-3 flex items-baseline justify-between border-t border-slate-100 pt-2">
            <span className="text-xs text-slate-500">
              Est: {formatCurrency(request.estimatedTotalFee)}
            </span>
            <span className="text-sm font-extrabold text-emerald-700">
              Final:{" "}
              {request.finalTotalFee !== null
                ? formatCurrency(request.finalTotalFee)
                : "Pending weighing"}
            </span>
          </div>
        </div>
      </div>

      {/* Waste Categories & Recycling Summary */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4 flex items-center gap-2">
          <Recycle className="h-5 w-5 text-emerald-600" />
          <h3 className="text-base font-bold text-slate-900">
            Waste Categories & Recycling Summary
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Unit Price</th>
                <th className="px-5 py-3">Est. Weight</th>
                <th className="px-5 py-3">Actual Weight</th>
                <th className="px-5 py-3">Recyclable / Non-Recyclable</th>
                <th className="px-5 py-3">Sorting Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {request.items.map((item) => (
                <tr key={item._id}>
                  <td className="px-5 py-3.5">
                    <p className="font-bold text-slate-900">{item.categoryName}</p>
                    {item.description && (
                      <p className="text-xs text-slate-500">{item.description}</p>
                    )}
                    {item.recyclingCenterName && (
                      <p className="text-[11px] font-medium text-emerald-700">
                        Center: {item.recyclingCenterName}
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {formatCurrency(item.unitPrice)}/kg
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {item.estimatedWeightKg} kg
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-slate-900">
                    {item.actualWeightKg !== null
                      ? `${item.actualWeightKg} kg`
                      : "Pending"}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {item.processingStatus === "PROCESSED" ? (
                      <div>
                        <span className="font-semibold text-emerald-700">
                          {item.recyclableWeightKg} kg recyclable
                        </span>{" "}
                        /{" "}
                        <span className="text-slate-500">
                          {item.nonRecyclableWeightKg} kg non-recyclable
                        </span>
                        {item.processingNotes && (
                          <p className="mt-0.5 italic text-slate-400">
                            {item.processingNotes}
                          </p>
                        )}
                      </div>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <ProcessingStatusBadge status={item.processingStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Collection Notes & Proof + Status Timeline */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900">
            Collection Notes & Proof
          </h3>
          <p className="text-sm text-slate-600">
            {request.collectionNotes || "No operator collection notes recorded yet."}
          </p>
          {request.collectionProofImage && (
            <div>
              <p className="mb-2 text-xs font-bold uppercase text-slate-400">
                Collection Proof Image
              </p>
              <img
                src={request.collectionProofImage}
                alt="Collection proof"
                className="max-h-56 rounded-xl border border-slate-200 object-cover"
              />
            </div>
          )}

          {payments.length > 0 && (
            <div className="pt-3 border-t border-slate-100">
              <p className="mb-2 text-xs font-bold uppercase text-slate-400">
                Payment Attempts
              </p>
              <div className="space-y-2">
                {payments.map((p) => (
                  <div
                    key={p._id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-800">{p.transactionId}</p>
                      <p className="text-slate-500">
                        {formatDateTime(p.paidAt || p.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">
                        {formatCurrency(p.amount)}
                      </span>
                      <PaymentStatusBadge status={p.status} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Status Timeline */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-slate-900">
            Request Status Timeline
          </h3>
          <div className="mt-5 space-y-4">
            {request.statusHistory.map((entry, idx) => (
              <div key={idx} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="h-3 w-3 rounded-full bg-emerald-600 mt-1" />
                  {idx < request.statusHistory.length - 1 && (
                    <div className="w-0.5 flex-1 bg-emerald-200 my-1" />
                  )}
                </div>
                <div className="pb-3">
                  <div className="flex items-center gap-2">
                    <RequestStatusBadge status={entry.status} />
                    <span className="text-[11px] text-slate-400">
                      {formatDateTime(entry.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{entry.note}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel Collection Request?"
        description={`Are you sure you want to cancel request ${request.requestNumber}? This action cannot be undone.`}
        confirmText="Yes, Cancel Request"
        loading={cancelling}
        onConfirm={handleCancelRequest}
        onCancel={() => setCancelOpen(false)}
      />
    </div>
  );
}
