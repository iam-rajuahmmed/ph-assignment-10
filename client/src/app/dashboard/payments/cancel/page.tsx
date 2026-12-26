"use client";

import Link from "next/link";
import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { XCircle, RotateCcw } from "lucide-react";
import { apiFetch } from "@/lib/api";

function CancelContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const requestId = searchParams.get("requestId");

  useEffect(() => {
    apiFetch("/payments/mark-cancelled", {
      method: "POST",
      body: JSON.stringify({ sessionId, requestId }),
    }).catch(() => {});
  }, [sessionId, requestId]);

  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600">
        <XCircle className="h-9 w-9" />
      </div>
      <h2 className="mt-4 text-2xl font-extrabold text-slate-900">
        Payment Cancelled
      </h2>
      <p className="mt-2 text-sm text-slate-600">
        Your Stripe payment was cancelled and your request has not been marked
        as paid. You can retry the payment anytime.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href={requestId ? `/dashboard/requests/${requestId}` : "/dashboard/requests"}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
        >
          <RotateCcw className="h-4 w-4" />
          Retry Payment
        </Link>
        <Link
          href="/dashboard"
          className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Dashboard
        </Link>
      </div>
    </div>
  );
}

export default function PaymentCancelPage() {
  return (
    <div className="py-10">
      <Suspense fallback={<div className="p-10 text-center">Loading...</div>}>
        <CancelContent />
      </Suspense>
    </div>
  );
}
